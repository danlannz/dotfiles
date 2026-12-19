import { afterEach, beforeEach, expect, test } from 'bun:test';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../bootstrap.sh', import.meta.url));
let root: string;
let home: string;
let origin: string;
let downloaded: string;
let revision: string;
let master: string;
function environment(extra: Record<string, string> = {}) {
  return { HOME: home, USER: 'fixture', PATH: `${root}/bin:/usr/bin:/bin:/usr/sbin:/sbin`,
    TMPDIR: `${root}/tmp`, TRACE: `${root}/trace`, CI: '1', GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: `${root}/gitconfig`, GIT_ALLOW_PROTOCOL: 'file', ...extra };
}
function git(args: string[], cwd = root) {
  const result = Bun.spawnSync(['/usr/bin/git', ...args], { cwd, env: environment(), stdout: 'pipe', stderr: 'pipe' });
  expect(result.exitCode, result.stderr.toString()).toBe(0);
  return result.stdout.toString().trim();
}
beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'bootstrap source ')));
  home = join(root, 'home'); origin = join(root, 'origin'); downloaded = join(root, 'downloaded-bootstrap.sh');
  for (const path of [home, origin, join(root, 'bin'), join(root, 'tmp')]) mkdirSync(path);
  writeFileSync(join(root, 'trace'), ''); writeFileSync(join(home, '.Brewfile'), '# private fixture\n');
  writeFileSync(join(root, 'gitconfig'), '[user]\nname = Fixture\nemail = fixture@example.invalid\n');
  git(['config', '--global', `url.file://${origin}.insteadOf`, 'https://github.com/danlannz/dotfiles']);
  git(['init', '-b', 'master'], origin);
  copyFileSync(source, join(origin, 'bootstrap.sh')); copyFileSync(source, downloaded);
  mkdirSync(join(origin, 'script'));
  copyFileSync(fileURLToPath(new URL('../script/memory-askpass.rb', import.meta.url)), join(origin, 'script/memory-askpass.rb'));
  writeFileSync(join(origin, 'selected.txt'), 'master\n');
  git(['add', '.'], origin); git(['commit', '-m', 'baseline'], origin); master = git(['rev-parse', 'HEAD'], origin);
  git(['switch', '-c', 'candidate'], origin); writeFileSync(join(origin, 'selected.txt'), 'candidate\n');
  git(['add', '.'], origin); git(['commit', '-m', 'candidate'], origin); revision = git(['rev-parse', 'HEAD'], origin);
  git(['switch', 'master'], origin);
  writeFileSync(join(root, 'boundaries.sh'), String.raw`
function [() {
  if builtin [ "$1" = -f ] && builtin [ "$2" = /Library/Developer/CommandLineTools/usr/bin/git ]; then return 0; fi
  if builtin [ "$1" = -x ] && builtin [ "$2" = /opt/homebrew/bin/brew ]; then return 0; fi
  builtin [ "$@"
}
function groups() { echo 'staff admin'; }
function uname() { echo arm64; }
function sudo() { printf 'sudo %s\n' "$*" >> "$TRACE"; }
function caffeinate() { :; }
function fdesetup() { echo 'FileVault is On.'; }
function socketfilterfw() { echo 'Firewall is enabled. (State = 1)'; }
function softwareupdate() { echo 'No new software available.'; }
function brew() { printf 'brew %s\n' "$*" >> "$TRACE"; if builtin [ "$1 $2" = 'install mise' ] && builtin [ "$RUN_HOOKS" != 1 ]; then exit 77; fi; }
function git() { if builtin [ "$1" = credential-osxkeychain ]; then return 1; fi; /usr/bin/git "$@"; }
export -f '[' groups uname sudo caffeinate fdesetup socketfilterfw softwareupdate brew git
`);
  for (const name of ['sudo', 'brew', 'curl', 'defaults', 'mise']) {
    writeFileSync(join(root, 'bin', name), '#!/bin/sh\nexit 91\n', { mode: 0o755 });
  }
});
afterEach(() => rmSync(root, { recursive: true, force: true }));
function run(extra: Record<string, string> = {}, script = downloaded, args: string[] = []) {
  return Bun.spawnSync(['/bin/bash', script, ...args], { cwd: root,
    env: environment({ BASH_ENV: join(root, 'boundaries.sh'), DOTFILES_REVISION: revision, ...extra }), stdout: 'pipe', stderr: 'pipe' });
}

test('pinned bootstrap resumes interrupted skills, repeats cleanly and refuses later edits', () => {
  // Keep the real Git/source checks and agent module; replace deployment and downloads.
  git(['switch', 'candidate'], origin);
  mkdirSync(join(origin, 'agents'));
  for (const file of ['agents/setup.ts', 'agents/instructions.md', '.gitignore']) {
    copyFileSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), join(origin, file));
  }
  const skills = Object.fromEntries(['first', 'second'].map(name => [name, {
    sourceType: 'github', sourceUrl: 'https://github.com/example/skills.git', skillPath: `skills/${name}/SKILL.md`,
  }]));
  writeFileSync(join(origin, 'agents/.skill-lock.json'), JSON.stringify({ version: 3, skills }));
  writeFileSync(join(origin, '.Brewfile'), '# Fixture only\n');
  rmSync(join(home, '.Brewfile'));
  writeFileSync(join(origin, 'script/setup'), `#!/bin/bash
[ "$HOME/.Brewfile" -ef "$PWD/.Brewfile" ] || ln -s "$PWD/.Brewfile" "$HOME/.Brewfile"
`, { mode: 0o755 });
  writeFileSync(join(origin, 'script/after-setup'), '#!/bin/bash\nexport PATH="$FIXTURE_BIN:/usr/bin:/bin"\nexec "$FIXTURE_BUN" agents/setup.ts\n', { mode: 0o755 });
  writeFileSync(join(root, 'bin/bunx'), `#!/bin/bash
set -eu
while [ "$1" != --skill ]; do shift; done
name=$2
echo "download $name" >> "$TRACE"
if [ "$name" = second ] && [ "$INTERRUPT" = yes ]; then echo 'interrupted download' >&2; exit 17; fi
folder="$HOME/.agents/skills/$name"
mkdir "$folder"
printf '%s\\n' '---' "name: $name" '---' > "$folder/SKILL.md"
printf '\\n' >> "$XDG_STATE_HOME/skills/.skill-lock.json"
`, { mode: 0o755 });
  git(['add', '.'], origin);
  git(['commit', '-m', 'Hook recovery fixture'], origin);
  revision = git(['rev-parse', 'HEAD'], origin);
  const checkout = join(home, '.dotfiles');
  const env = { RUN_HOOKS: '1', FIXTURE_BIN: join(root, 'bin'), FIXTURE_BUN: process.execPath, INTERRUPT: 'no' };
  const failed = run({ ...env, INTERRUPT: 'yes' });
  expect(failed.exitCode, failed.stderr.toString()).toBe(17);
  expect(failed.stderr.toString()).toContain('interrupted download');
  expect(failed.stdout.toString()).not.toContain('Development setup complete');
  expect(git(['status', '--porcelain'], checkout)).toBe('');
  const override = join(home, '.zshrc.local');
  writeFileSync(override, '# machine-owned');
  for (let i = 0; i < 2; i++) {
    const result = run(env);
    expect(result.exitCode, result.stderr.toString()).toBe(0);
    expect(result.stdout.toString()).toContain('Development setup complete');
    expect(git(['status', '--porcelain'], checkout)).toBe('');
    expect(readFileSync(override, 'utf8')).toBe('# machine-owned');
  }
  const trace = readFileSync(join(root, 'trace'), 'utf8');
  expect(trace.match(/download \w+/g)).toEqual(['download first', 'download second', 'download second']);
  expect(trace).not.toContain('brew bundle install');
  const lock = join(checkout, 'agents/.skill-lock.json');
  writeFileSync(lock, 'manual edit');
  const refused = run(env);
  expect(refused.exitCode).toBe(1);
  expect(refused.stderr.toString()).toContain('local changes');
  expect(readFileSync(lock, 'utf8')).toBe('manual edit');
  expect(readFileSync(join(root, 'trace'), 'utf8').slice(trace.length)).not.toMatch(/brew install mise|brew bundle|download /);
}, 20_000);

test('explicit local bootstrap works offline without updating or stashing local edits', () => {
  const checkout = join(home, '.dotfiles');
  git(['clone', 'https://github.com/danlannz/dotfiles', checkout]);
  writeFileSync(join(checkout, 'selected.txt'), 'my local edits\n');
  git(['remote', 'set-url', 'origin', 'file:///missing/offline-origin'], checkout);
  const result = run({ DOTFILES_REVISION: '' }, join(checkout, 'bootstrap.sh'));
  expect(result.exitCode, result.stderr.toString()).toBe(77);
  expect(readFileSync(join(checkout, 'selected.txt'), 'utf8')).toBe('my local edits\n');
  expect(git(['rev-parse', 'HEAD'], checkout)).toBe(master);
});

test('an unpinned downloaded script refuses before authorization or package work', () => {
  const result = run({ DOTFILES_REVISION: '' });
  expect(result.exitCode).toBe(2);
  expect(readFileSync(join(root, 'trace'), 'utf8')).toBe('');
});

test('repeat bootstrap preserves an existing clean revision and branch even when the remote advances', () => {
  expect(run().exitCode).toBe(77);
  const checkout = join(home, '.dotfiles');
  git(['switch', '-c', 'personal'], checkout);
  writeFileSync(join(origin, 'later.txt'), 'later upstream commit\n');
  git(['add', '.'], origin); git(['commit', '-m', 'advance master'], origin);
  const result = run();
  expect(result.exitCode, result.stderr.toString()).toBe(77);
  expect(git(['rev-parse', 'HEAD'], checkout)).toBe(revision);
  expect(git(['branch', '--show-current'], checkout)).toBe('personal');
  expect(existsSync(join(checkout, 'later.txt'))).toBe(false);
});

test.each(['tracked edit', 'untracked file', 'different revision', 'different origin'])('conflicting existing checkout is preserved: %s', conflict => {
  expect(run().exitCode).toBe(77);
  const checkout = join(home, '.dotfiles');
  if (conflict === 'tracked edit') writeFileSync(join(checkout, 'selected.txt'), 'keep my edit\n');
  if (conflict === 'untracked file') writeFileSync(join(checkout, 'personal.txt'), 'keep my file\n');
  if (conflict === 'different revision') git(['checkout', '--detach', master], checkout);
  if (conflict === 'different origin') git(['remote', 'set-url', 'origin', 'https://example.invalid/fork'], checkout);
  const before = { head: git(['rev-parse', 'HEAD'], checkout), status: git(['status', '--porcelain'], checkout), origin: git(['config', '--get-all', 'remote.origin.url'], checkout) };
  writeFileSync(join(root, 'trace'), '');
  const result = run();
  expect(result.exitCode).toBe(1);
  expect(readFileSync(join(root, 'trace'), 'utf8')).not.toContain('brew install mise');
  expect({ head: git(['rev-parse', 'HEAD'], checkout), status: git(['status', '--porcelain'], checkout), origin: git(['config', '--get-all', 'remote.origin.url'], checkout) }).toEqual(before);
  if (conflict === 'tracked edit') expect(readFileSync(join(checkout, 'selected.txt'), 'utf8')).toBe('keep my edit\n');
  if (conflict === 'untracked file') expect(readFileSync(join(checkout, 'personal.txt'), 'utf8')).toBe('keep my file\n');
});

test('downloaded script bytes must match the selected clean checkout before deployment', () => {
  writeFileSync(downloaded, readFileSync(downloaded, 'utf8') + '\n# unexpected downloaded bytes\n');
  const result = run();
  expect(result.exitCode).toBe(1);
  expect(result.stderr.toString()).toContain('does not match');
  expect(readFileSync(join(root, 'trace'), 'utf8')).not.toContain('brew install mise');
});

test.each([false, true])('pinned memory-authorization code is byte-checked before deployment (mismatch=%s)', mismatch => {
  const helper = join(root, 'fixture-askpass');
  const code = join(root, 'downloaded-memory.rb');
  writeFileSync(helper, '#!/bin/sh\nexit 0\n', { mode: 0o700 });
  copyFileSync(join(origin, 'script/memory-askpass.rb'), code);
  if (mismatch) writeFileSync(code, readFileSync(code, 'utf8') + '\n# altered resource\n');
  const result = run({ CI: '', DOTFILES_MEMORY_ASKPASS_ACTIVE: '1', DOTFILES_MEMORY_ASKPASS_SOURCE: code, SUDO_ASKPASS: helper }, downloaded, ['--memory-askpass']);
  expect(result.exitCode, result.stderr.toString()).toBe(mismatch ? 1 : 77);
  if (mismatch) {
    expect(result.stderr.toString()).toContain('authorization code does not match');
    expect(readFileSync(join(root, 'trace'), 'utf8')).not.toContain('brew install mise');
  }
  expect(git(['rev-parse', 'HEAD'], join(home, '.dotfiles'))).toBe(revision);
});

test.each(['short', '-option', 'A'.repeat(40), 'a'.repeat(39) + ';'])('invalid revision fails before authorization: %s', value => {
  expect(run({ DOTFILES_REVISION: value }).exitCode).toBe(2);
  expect(readFileSync(join(root, 'trace'), 'utf8')).toBe('');
});

test('an unavailable revision fails without running deployment or silently selecting master', () => {
  const result = run({ DOTFILES_REVISION: 'a'.repeat(40) });
  expect(result.exitCode).not.toBe(0);
  expect(readFileSync(join(root, 'trace'), 'utf8')).not.toContain('brew install mise');
  expect(existsSync(join(home, '.dotfiles/.git'))).toBe(true); // partial clone retained for review
});

test('a non-repository target file is never replaced', () => {
  writeFileSync(join(home, '.dotfiles'), 'keep this file\n');
  expect(run().exitCode).toBe(1);
  expect(readFileSync(join(home, '.dotfiles'), 'utf8')).toBe('keep this file\n');
});

test('a published revision selects the checkout rather than the remote default branch', () => {
  const result = run();
  expect(result.exitCode, result.stderr.toString()).toBe(77); // deliberate package-boundary stop
  const checkout = join(home, '.dotfiles');
  expect(git(['rev-parse', 'HEAD'], checkout)).toBe(revision);
  expect(readFileSync(join(checkout, 'selected.txt'), 'utf8')).toBe('candidate\n');
  expect(git(['status', '--porcelain'], checkout)).toBe('');
});
