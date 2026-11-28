#!/usr/bin/ruby
# Explicit per-command credential retention. Never run as an always-on agent.
abort 'Memory askpass requires macOS.' unless RUBY_PLATFORM.include?('darwin')
require 'io/console'
require 'socket'
require 'tmpdir'
require 'shellwords'
require 'fiddle/import'

module NativeProcess
  extend Fiddle::Importer
  dlload '/usr/lib/libproc.dylib', '/usr/lib/libSystem.B.dylib'
  extern 'int proc_pidpath(int, void*, unsigned int)'
  extern 'int proc_pidinfo(int, int, unsigned long long, void*, int)'
  extern 'int tcgetpgrp(int)'
  extern 'int tcsetpgrp(int, int)'

  def self.info(pid)
    # Darwin proc_bsdinfo: 136 bytes on supported 64-bit macOS; SDK sys/proc_info.h.
    buffer = Fiddle::Pointer.malloc(136)
    return nil unless pid && pid > 0 && proc_pidinfo(pid, 3, 0, buffer, 136) == 136
    bytes = buffer[0, 136]
    {pid: bytes[12, 4].unpack1('L'), parent: bytes[16, 4].unpack1('L'),
     start: bytes[120, 16].unpack('Q2')}
  end

  def self.same?(identity)
    identity && info(identity[:pid]) == identity
  end

  def self.path(pid)
    buffer = Fiddle::Pointer.malloc(4096)
    return nil unless proc_pidpath(pid, buffer, 4096) > 0
    buffer.to_s
  end

  def self.ancestry_info(pid)
    precise = info(pid)
    return precise if precise
    # macOS withholds full libproc statistics for setuid sudo. Its public ps
    # metadata remains available; never elevate to inspect another process.
    text = IO.popen({'LC_ALL' => 'C'}, ['/bin/ps', '-p', Integer(pid).to_s, '-o', 'pid=,ppid=,lstart='], err: File::NULL) { |io| io.read }
    match = text.match(/\A\s*(\d+)\s+(\d+)\s+(.+?)\s*\z/)
    match && {pid: match[1].to_i, parent: match[2].to_i, start: ['ps', match[3]]}
  end

  def self.authorized?(connection, root)
    return false unless root && connection.getpeereid.first == Process.uid
    # Darwin sys/un.h: SOL_LOCAL=0, LOCAL_PEERPID=0x002.
    peer = info(connection.getsockopt(0, 2).int)
    return false unless peer
    sudo = ancestry_info(peer[:parent])
    return false unless sudo && path(sudo[:pid]) == '/usr/bin/sudo'
    chain = [peer]
    current = sudo
    64.times do
      return false unless current
      chain << current
      if current == root
        return chain.all? { |entry| ancestry_info(entry[:pid]) == entry } && same?(root) && path(sudo[:pid]) == '/usr/bin/sudo'
      end
      current = ancestry_info(current[:parent])
    end
    false
  rescue StandardError
    false
  end
end

module MemoryAskpass
  MAX_SECONDS = 7200
  MAX_PASSWORD_BYTES = 1024

  def self.client(socket_path, parent_pid, parent_start)
    reply = ''.b
    connection = UNIXSocket.new(socket_path)
    peer_pid = connection.getsockopt(0, 2).int
    identity = NativeProcess.info(peer_pid)
    return 1 unless connection.getpeereid.first == Process.uid && peer_pid == Integer(parent_pid) && identity && identity[:start].join(':') == parent_start
    connection.write('?')
    deadline = Process.clock_gettime(Process::CLOCK_MONOTONIC) + 3
    until reply.end_with?("\n")
      remaining = deadline - Process.clock_gettime(Process::CLOCK_MONOTONIC)
      return 1 unless remaining > 0 && IO.select([connection], nil, nil, remaining)
      reply << connection.read_nonblock(MAX_PASSWORD_BYTES + 2)
      return 1 if reply.bytesize > MAX_PASSWORD_BYTES + 1
    end
    STDOUT.write(reply)
    0
  rescue StandardError
    1
  ensure
    reply.replace("\0" * reply.bytesize) if reply
    connection.close if connection && !connection.closed?
  end

  def self.run(command, seconds)
    raise 'Run as yourself, not root.' if Process.uid == 0
    raise 'Memory-backed authorization is not allowed in CI.' unless ENV.fetch('CI', '').empty?
    raise 'Password entry requires a foreground terminal.' unless STDIN.tty? && NativeProcess.tcgetpgrp(STDIN.fileno) == Process.getpgrp
    password = lease = server = worker = watchdog = child = nil
    owned = {}
    state = {root: nil, closing: false}
    lock = Mutex.new
    result = 1
    reaped = false
    signal = nil
    owner = NativeProcess.info(Process.ppid)
    raise 'Cannot establish launcher identity.' unless owner
    foreground = Process.getpgrp
    old_ttou = Signal.trap('TTOU', 'IGNORE')
    Signal.trap('INT') { raise Interrupt }
    ['TERM', 'HUP'].each { |name| Signal.trap(name) { raise SignalException.new(name) } }
    begin
      deadline = Process.clock_gettime(Process::CLOCK_MONOTONIC) + seconds
      watchdog = Thread.new do
        loop do
          sleep 0.2
          if !NativeProcess.same?(owner) || Process.clock_gettime(Process::CLOCK_MONOTONIC) >= deadline
            Process.kill('TERM', Process.pid)
            break
          end
        end
      end
      STDERR.puts "Opt-in: retain your password in process memory for this command, at most #{seconds} seconds. Ctrl-C cancels."
      password = STDIN.noecho do
        # Publish the prompt only AFTER disabling terminal echo.
        STDERR.print 'DOTFILES_MEMORY_ASKPASS_PASSWORD:'
        STDERR.flush
        STDIN.gets(MAX_PASSWORD_BYTES + 2)
      end
      STDERR.puts
      raise 'Invalid password input.' unless password && password.end_with?("\n")
      password.chomp!
      raise 'Invalid password input.' if password.empty? || password.bytesize > MAX_PASSWORD_BYTES || password.match?(/[\r\n\0]/)
      lease = Dir.mktmpdir('dotfiles-auth-', '/tmp')
      directory_identity = File.lstat(lease)
      socket_path = File.join(lease, 'socket')
      helper = File.join(lease, 'askpass')
      server = UNIXServer.new(socket_path)
      File.chmod(0600, socket_path)
      owned[socket_path] = File.lstat(socket_path)
      self_identity = NativeProcess.info(Process.pid)
      raise 'Cannot establish provider identity.' unless self_identity
      invocation = ['/usr/bin/env', '-u', 'RUBYOPT', '-u', 'RUBYLIB', '/usr/bin/ruby', '--disable-gems', File.realpath(__FILE__), '--client', socket_path, Process.pid.to_s, self_identity[:start].join(':')].map { |arg| Shellwords.escape(arg) }.join(' ')
      File.open(helper, File::WRONLY | File::CREAT | File::EXCL, 0700) { |file| file.write("#!/bin/sh\nexec #{invocation} \"$@\"\n") }
      owned[helper] = File.lstat(helper)
      worker = Thread.new do
        loop do
          connection = server.accept
          begin
            next unless IO.select([connection], nil, nil, 1) && connection.read_nonblock(1) == '?'
            root = lock.synchronize { state[:root] }
            authorized = NativeProcess.authorized?(connection, root)
            lock.synchronize do
              if authorized && !state[:closing] && state[:root] == root && NativeProcess.same?(owner) && Process.clock_gettime(Process::CLOCK_MONOTONIC) < deadline
                response = password + "\n"
                begin
                  until response.empty?
                    raise 'Provider stopped.' if state[:closing] || Process.clock_gettime(Process::CLOCK_MONOTONIC) >= deadline
                    written = connection.write_nonblock(response, exception: false)
                    if written == :wait_writable
                      raise 'Unresponsive client.' unless IO.select(nil, [connection], nil, 1)
                    else
                      response.slice!(0, written)
                    end
                  end
                ensure
                  response.replace("\0" * response.bytesize)
                end
              end
            end
          rescue StandardError
            # Fail closed without logging request/credential data.
          ensure
            connection.close unless connection.closed?
          end
        end
      rescue IOError, Errno::EBADF
        # Listener closed by owned cleanup.
      end
      worker.report_on_exception = false
      child = lock.synchronize do
        child = Process.spawn({'SUDO_ASKPASS' => helper, 'DOTFILES_MEMORY_ASKPASS_ACTIVE' => '1', 'DOTFILES_MEMORY_ASKPASS_SOURCE' => File.realpath(__FILE__)}, '/bin/bash', '-c', '"$@"; result=$?; exit "$result"', 'memory-askpass-command', *command, pgroup: true)
        state[:root] = NativeProcess.info(child)
        raise 'Cannot establish command identity.' unless state[:root]
        child
      end
      raise 'Cannot give command the terminal.' unless NativeProcess.tcsetpgrp(STDIN.fileno, child) == 0
      begin
        Process.kill('CONT', -child) # A fast reader may have stopped before foreground transfer.
      rescue Errno::ESRCH
        # A fast command may already have exited; wait2 still owns/reaps it below.
      end
      _, status = Process.wait2(child)
      reaped = true
      result = status.exitstatus || 128 + status.termsig
    rescue Interrupt
      signal = 'INT'
      result = 130
    rescue SignalException => exception
      signal = exception.signm
      result = 128 + exception.signo
    rescue StandardError
      STDERR.puts 'Memory-backed authorization failed; no further credentials will be supplied.'
      result = 1
    ensure
      state[:closing] = true
      ['INT', 'TERM', 'HUP'].each { |name| Signal.trap(name, 'IGNORE') }
      watchdog.kill.join if watchdog
      # Each cleanup stage must run even if another fails. Never log exception data.
      actions = [
        proc { password.replace("\0" * password.bytesize) if password },
        proc { server.close if server && !server.closed? },
        proc {
          if worker
            worker.join(1)
            worker.kill if worker.alive?
            worker.join(1)
            raise 'Provider worker did not stop.' if worker.alive?
          end
        },
        proc {
          if child && !reaped
            Process.kill(signal || 'TERM', -child)
            stop_at = Process.clock_gettime(Process::CLOCK_MONOTONIC) + 3
            until reaped || Process.clock_gettime(Process::CLOCK_MONOTONIC) >= stop_at
              reaped = !!Process.waitpid(child, Process::WNOHANG)
              sleep 0.05 unless reaped
            end
            raise 'Command may still be running.' unless reaped
          end
        },
        proc { raise 'Cannot restore terminal.' unless NativeProcess.tcsetpgrp(STDIN.fileno, foreground) == 0 },
        proc {
          if lease
            current = File.lstat(lease)
            raise 'Owned directory replaced.' unless current.directory? && current.ino == directory_identity.ino && current.dev == directory_identity.dev
            owned.each do |path, original|
              next unless File.exist?(path) || File.symlink?(path)
              entry = File.lstat(path)
              raise 'Owned entry replaced.' unless entry.ino == original.ino && entry.dev == original.dev && entry.uid == Process.uid
              File.unlink(path)
            end
            Dir.rmdir(lease)
          end
        },
        proc { raise 'Native cache invalidation failed.' unless system('/usr/bin/sudo', '--reset-timestamp', out: File::NULL, err: File::NULL) }
      ]
      actions.each do |action|
        begin
          action.call
        rescue Errno::ECHILD, Errno::ESRCH
          # The owned command already exited.
        rescue StandardError
          STDERR.puts 'Authorization cleanup incomplete; inspect owned resources and run sudo -k manually.'
          result = 1
        end
      end
      Signal.trap('TTOU', old_ttou)
    end
    result
  end
end

Process.setrlimit(Process::RLIMIT_CORE, 0, 0)
if ARGV.first == '--client'
  exit MemoryAskpass.client(ARGV[1], ARGV[2], ARGV[3])
end
seconds = MemoryAskpass::MAX_SECONDS
if ARGV.first == '--timeout'
  ARGV.shift
  value = ARGV.shift
  abort 'Timeout must be 1..7200 seconds.' unless value && value.match?(/\A[0-9]+\z/) && (1..MemoryAskpass::MAX_SECONDS).cover?(value.to_i)
  seconds = value.to_i
end
abort 'Usage: memory-askpass.rb [--timeout seconds] -- command [args...]' unless ARGV.shift == '--' && !ARGV.empty?
begin
  exit MemoryAskpass.run(ARGV, seconds)
rescue StandardError
  abort 'Cannot start memory-backed authorization; use a foreground macOS terminal outside CI.'
end
