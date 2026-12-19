import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const text = readFileSync(new URL('../.Brewfile', import.meta.url), 'utf8');
const storeText = readFileSync(new URL('../Brewfile.app-store', import.meta.url), 'utf8');
const declarations = [text, storeText].flatMap(source => source.split('\n')).flatMap(line => {
  const match = line.match(/^\s*(#\s*)?(tap|brew|cask|mas)\s+"([^"]+)"/);
  return match ? [{ line, commented: Boolean(match[1]), kind: match[2], name: match[3] }] : [];
});
const active = declarations.filter(item => !item.commented);

test('the default bundle defers App Store apps to their own native manifest', () => {
  expect(text).not.toMatch(/^\s*mas\s+/m);
  expect(storeText).toMatch(/^\s*mas\s+/m);
  expect(storeText).not.toMatch(/^\s*(brew|cask|tap)\s+/m);
});

test('laptop packages use current Homebrew names once, without Harvest or the old VisiData tap', () => {
  for (const name of ['redis', 'visidata', 'notion', 'notion-calendar', 'redis-insight', 'raycast']) {
    const entries = active.filter(item => item.name === name);
    expect(entries.map(item => item.kind)).toEqual([['redis', 'visidata'].includes(name) ? 'brew' : 'cask']);
  }
  expect(active.some(item => ['redisinsight', 'saulpw/vd', 'saulpw/vd/visidata', 'Harvest'].includes(item.name))).toBe(false);
});

test('the Brewfile does not explicitly tap built-in or retired Homebrew sources', () => {
  const names = active.filter(item => item.kind === 'tap').map(item => item.name);
  for (const name of ['homebrew/bundle', 'homebrew/cask', 'homebrew/core', 'homebrew/services', 'homebrew/cask-versions']) {
    expect(names).not.toContain(name);
  }
});

test('mise owns the reviewed runtimes without duplicate bootstrap managers', () => {
  const formulas = active.filter(item => item.kind === 'brew').map(item => item.name);
  expect(formulas).toContain('mise');
  for (const name of ['nvm', 'oven-sh/bun/bun', 'rbenv', 'ruby-build', 'asdf']) expect(formulas).not.toContain(name);
  expect(active.some(item => item.kind === 'tap' && item.name === 'oven-sh/bun')).toBe(false);
});

test('every tool, including optional declarations, has an inline description', () => {
  for (const item of declarations) {
    // Exclude only the optional leading comment marker, not the actual description.
    expect(item.line.replace(/^\s*#\s*/, '')).toMatch(/\s+#\s+\S/);
  }
});

test('reviewed obsolete packages may be removed or annotated, but cannot be active', () => {
  const retired = [
    ['brew', 'container-diff'], ['brew', 'exa'], ['brew', 'hyperscan'],
    ['brew', 'openssl@1.1'], ['brew', 'tldr'],
    ['cask', 'adoptopenjdk8'], ['cask', 'barrier'], ['cask', 'hyperdock'], ['cask', 'skype'],
  ];
  for (const [kind, name] of retired) {
    expect(active.some(item => item.kind === kind && item.name === name)).toBe(false);
    for (const item of declarations.filter(item => item.kind === kind && item.name === name)) {
      expect(item.line).toContain('NOTE:');
    }
  }
});

test.each(['absent', 'installed', 'query-error'])('SwiftLint follows full Xcode availability visibly and fails closed on query errors: %s', xcode => {
  const fixture = String.raw`
require 'json'
module OS; def self.mac?; true; end; end
module Hardware; module CPU; def self.arm?; false; end; end; end
module MacOS
  module Xcode
    def self.installed?
      raise 'Xcode query failed' if ENV.fetch('FIXTURE_XCODE') == 'query-error'
      ENV.fetch('FIXTURE_XCODE') == 'installed'
    end
  end
end
$selected = []
def brew(name, *); $selected << name; end
def cask(*); end
def tap(*); end
load ARGV.fetch(0)
puts JSON.generate($selected)
`;
  const result = Bun.spawnSync(['/usr/bin/ruby', '--disable-gems', '-e', fixture, fileURLToPath(new URL('../.Brewfile', import.meta.url))], {
    env: { PATH: '/usr/bin:/bin', FIXTURE_XCODE: xcode }, stdout: 'pipe', stderr: 'pipe',
  });
  if (xcode === 'query-error') {
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr.toString()).toContain('Xcode query failed');
  } else {
    expect(result.exitCode, result.stderr.toString()).toBe(0);
    const selected = JSON.parse(result.stdout.toString());
    expect(selected.includes('swiftlint')).toBe(xcode === 'installed');
    expect(result.stderr.toString().includes('SwiftLint deferred')).toBe(xcode === 'absent');
    expect(selected).toContain('mise');
  }
});

test('rolling aliases retain their warnings whether enabled or optional', () => {
  // Package selection is personal: neither alias has to remain declared or enabled.
  for (const item of declarations.filter(item => item.kind === 'brew' && ['postgres', 'openssl'].includes(item.name))) {
    expect(text).toContain(`# NOTE: ${item.name} is a valid rolling alias,`);
  }
});
