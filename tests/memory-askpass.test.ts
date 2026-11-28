import {afterEach, beforeEach, expect, test} from 'bun:test';
import {chmodSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

// Real CLI/PTY/Unix-socket/process lifecycle; only the sudo OS-command seam is
// replaced. No real sudo, credential, package or configuration writes on host.
const macTest = process.platform === 'darwin' ? test : test.skip;
const source = fileURLToPath(new URL('../script/memory-askpass.rb', import.meta.url));
const osAdapter = fileURLToPath(new URL('./fixtures/memory-askpass-os.rb', import.meta.url));
const secret = 'SYNTHETIC_ONLY_MEMORY_CLI_47dc831b';
let directory: string;
let lease: string | undefined;
beforeEach(() => { directory = realpathSync(mkdtempSync(join(tmpdir(), 'memory cli '))); });
afterEach(() => {
  // Only an exact path emitted by our synthetic child; never prune a glob.
  if (lease && /^\/tmp\/dotfiles-auth-[^/]+$/.test(lease) && existsSync(lease)) {
    chmodSync(lease, 0o700);
    for (const name of ['askpass', 'socket']) rmSync(join(lease, name), {force: true});
    rmdirSync(lease);
  }
  lease = undefined;
  rmSync(directory, {recursive: true, force: true});
});
async function run(body: string, options: {timeout?: number; interrupt?: boolean; resetFailure?: boolean} = {}) {
  const childScript = join(directory, 'command.sh');
  writeFileSync(childScript, '#!/bin/bash\nset -eu\n' + body + '\n');
  let output = '', entries = 0, interrupted = false;
  const child = Bun.spawn(['/usr/bin/ruby', '--disable-gems', '-r', osAdapter, source,
    '--timeout', String(options.timeout ?? 5), '--', '/bin/bash', childScript], {
    env: {HOME: directory, PATH: '/usr/bin:/bin:/usr/sbin:/sbin', AUTH_TRACE: join(directory, 'trace'), AUTH_RESET_FAILURE: options.resetFailure ? '1' : ''},
    terminal: {cols: 120, rows: 30, data(terminal, bytes) {
      output += Buffer.from(bytes).toString();
      if (!entries && output.includes('DOTFILES_MEMORY_ASKPASS_PASSWORD:')) { entries++; terminal.write(secret + '\n'); }
      if (!interrupted && options.interrupt && output.includes('COMMAND_READY')) { interrupted = true; terminal.write('\x03'); }
      if (output.includes('READ_READY') && !output.includes('INPUT_SENT')) { output += 'INPUT_SENT'; terminal.write('non-secret-input\n'); }
    }},
  });
  const deadline = setTimeout(() => child.kill('SIGTERM'), 8000);
  try {
    const exitCode = await child.exited;
    lease = output.match(/LEASE=(\/tmp\/dotfiles-auth-[^\s]+)/)?.[1];
    return {exitCode, output, entries, trace: existsSync(join(directory, 'trace')) ? readFileSync(join(directory, 'trace'), 'utf8') : ''};
  } finally { clearTimeout(deadline); child.kill(); await child.exited; child.terminal!.close(); }
}

macTest('one synthetic entry stays out of helper/environment/arguments; direct helper calls fail closed', async () => {
  const result = await run(`
helper="$SUDO_ASKPASS"; root="$(dirname "$helper")"
printf 'LEASE=%s\\n' "$root"
[ "$(stat -f %Lp "$root")" = 700 ]; [ "$(stat -f %Lp "$helper")" = 700 ]; [ "$(stat -f %Lp "$root/socket")" = 600 ]
[ "$(ulimit -c)" = 0 ]
if env | grep -q '${secret}'; then exit 90; fi
if grep -q '${secret}' "$helper"; then exit 91; fi
if ps -p "$PPID" -o command= | grep -q '${secret}'; then exit 92; fi
if "$helper" ignored > "$HOME/denied-output"; then exit 93; fi
[ ! -s "$HOME/denied-output" ]
echo PRIVACY_AND_DENIAL_OK
`);
  expect(result.exitCode, result.output).toBe(0);
  expect(result.entries).toBe(1);
  expect(result.output).not.toContain(secret);
  expect(result.output).toContain('PRIVACY_AND_DENIAL_OK');
  expect(result.trace).toContain('native cache invalidation requested');
  expect(lease && existsSync(lease)).toBe(false);
});

macTest('the supervised command owns the foreground terminal for explicit interactive input', async () => {
  const result = await run('echo READ_READY; read -r input; [ "$input" = non-secret-input ]; echo READ_OK');
  expect(result.exitCode, result.output).toBe(0);
  expect(result.output).toContain('READ_OK');
  expect(result.output).not.toContain(secret);
});

for (const scenario of ['failure', 'interrupt', 'expiry'] as const) {
  macTest(`${scenario} preserves failure semantics and removes owned authorization resources`, async () => {
    const body = 'printf "LEASE=%s\\n" "$(dirname "$SUDO_ASKPASS")"; ' + (scenario === 'failure' ? 'exit 77' : 'echo COMMAND_READY; exec sleep 20');
    const result = await run(body, {timeout: scenario === 'expiry' ? 1 : 5, interrupt: scenario === 'interrupt'});
    expect(result.exitCode, result.output).toBe(scenario === 'failure' ? 77 : scenario === 'interrupt' ? 130 : 143);
    expect(result.entries).toBe(1);
    expect(result.output).not.toContain(secret);
    expect(result.trace).toContain('native cache invalidation requested');
    expect(lease && existsSync(lease)).toBe(false);
  });
}

macTest('filesystem cleanup failure is visible without skipping the native cache invalidation attempt', async () => {
  const result = await run('root="$(dirname "$SUDO_ASKPASS")"; printf "LEASE=%s\\n" "$root"; chmod 000 "$root"');
  expect(result.exitCode, result.output).toBe(1);
  expect(result.output).toContain('Authorization cleanup incomplete');
  expect(result.trace).toContain('native cache invalidation requested');
  expect(result.output).not.toContain(secret);
});

macTest('native invalidation failure cannot return overall success', async () => {
  const result = await run('exit 0', {resetFailure: true});
  expect(result.exitCode, result.output).toBe(1);
  expect(result.output).toContain('Authorization cleanup incomplete');
});

macTest('nonterminal invocation refuses before credential input or OS commands', () => {
  const result = Bun.spawnSync(['/usr/bin/ruby', '--disable-gems', '-r', osAdapter, source, '--', '/bin/true'], {
    env: {HOME: directory, PATH: '/usr/bin:/bin', AUTH_TRACE: join(directory, 'trace')}, stdout: 'pipe', stderr: 'pipe',
  });
  expect(result.exitCode).toBe(1);
  expect(result.stderr.toString()).not.toContain('DOTFILES_MEMORY_ASKPASS_PASSWORD:');
  expect(existsSync(join(directory, 'trace'))).toBe(false);
});
