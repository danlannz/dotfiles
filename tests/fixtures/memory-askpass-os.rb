# Host-safe OS-command adapter for synthetic CLI tests. Never load for real runs.
module Kernel
  def system(*arguments)
    unless arguments[0, 2] == ['/usr/bin/sudo', '--reset-timestamp']
      raise 'Unexpected external command in credential-holder fixture'
    end
    File.open(ENV.fetch('AUTH_TRACE'), 'a') { |file| file.puts 'native cache invalidation requested' }
    ENV.fetch('AUTH_RESET_FAILURE', '') != '1'
  end
end
