# Opt-in memory-backed bootstrap authorization

On this checkout (not yet published/accepted end-to-end):

```sh
/bin/bash ~/.dotfiles/bootstrap.sh --memory-askpass
# --debug and --app-store remain separate optional flags.
```

For a published revision containing this implementation, append `--memory-askpass` after the README download command's final `--`. Older revisions reject the flag. **Do not run provisioning on the host to test a branch.**

## Contract

- **Default unchanged:** without the flag, native sudo owns password entry and bootstrap only keeps/refreshes its cache. The flag is restricted to development bootstrap, outside CI, from a foreground macOS terminal as a non-root user; it cannot accompany standalone security/update actions.
- **Explicit retention:** the launcher collects the password once with terminal echo disabled and discloses a maximum **7200 seconds (two hours), including entry time**. Exit/interruption ends retention earlier. Platform/account/Accessibility consent is still manual.
- Standard `SUDO_ASKPASS` permits native sudo and Homebrew to request reauthorization during that run. Bootstrap's own privileged calls and foreground checks use `sudo --askpass`; the competing cache-refresher worker is disabled only in this mode.
- `sudo -k` alone does **not** revoke a live provider's ability to reauthorize. Cancel the launcher/command to end the run. Any code inside the authorized command tree is trusted.
- No password argument, environment variable or password-bearing helper file is created. A private directory contains helper **code** and a mode-0600 Unix socket. Password bytes necessarily cross local process memory, socket buffers and native sudo's askpass pipe.
- The controller uses macOS's bundled Ruby/socket/Fiddle/io-console libraries, before CLT/Homebrew exist. Ruby options/load-path injection and RubyGems are disabled in launcher/client invocations. Missing/unsupported runtime/native facilities fail closed; no runtime installer or sudo-policy weakening is used as a fallback.

## Source delivery and ownership

Published bootstrap downloads `script/memory-askpass.rb` from **the same full immutable `DOTFILES_REVISION` SHA**, using HTTPS-only bounded/retried curl into its own private temporary code directory. Download failure occurs before authorization. Once Git/CLT/Homebrew prerequisites exist, the usual clean-revision/origin checks compare both downloaded bootstrap bytes and authorization-code bytes with the selected checkout **before deployment**. This is not an assertion that comparison precedes those prerequisites.

Explicit local invocation uses the existing local script without fetching/updating it. The Bash launcher removes only its own downloaded code; the Ruby controller removes only its own recorded IPC entries. Inherited caller helpers/directories are not removed. Internal non-secret hand-off variables are not an independent security barrier against the invoking user, who already controls the launcher/source.

## Focused security review and fixes

| Finding in the throwaway implementation | Integrated handling |
| --- | --- |
| Prompt published before echo was disabled | Publish it inside the native noecho scope. |
| Background command lacked terminal ownership | Give its process group the terminal, resume a stopped reader, restore ownership during cleanup. |
| PID-only ancestry susceptible to reuse | Check kernel UID/PID and start-time identities for provider, launcher, client and command wrapper; recheck ancestry. |
| macOS withholds full libproc stats for setuid sudo | Use native read-only `ps` metadata for protected ancestors, plus actual `/usr/bin/sudo` executable identity; never elevate to inspect processes. A non-root wrapper keeps the command's precise identity stable. |
| Launcher disappears while provider remains | Check launcher identity before replies and in a lease monitor; stop supplying credentials on loss. OS hard-kill remains a qualified limit below. |
| Filesystem cleanup error skips later cleanup | Independently attempt socket/thread shutdown, best-effort wiping, owned-command stop, terminal restore, owned-file cleanup and native session-cache invalidation; incomplete cleanup cannot return success. |

This is a focused implementation review and regression exercise, **not an independent security audit**. Parent/ancestry inspection is not an atomic kernel authorization primitive. Protected-process `ps` start-time metadata is coarser than the directly available identities. No claim of resistance to root, same-user memory/source modification or every PID/process race is made.

Ruby string wiping is best effort, not verified secure erasure. Interpreter copies, OS swap/hibernation and native sudo's memory are outside a no-persistence guarantee. Core dumps are disabled for the owned process tree. SIGKILL/SSH hard-kill cannot run cleanup and may leave **non-secret** helper/socket entries; loss of a live provider does not universally revoke native policy/session tickets or already-authorized operations. Native per-session invalidation is attempted, not `sudo -K` for every session. Nonstandard sudo cache policies remain their own acceptance gate.

## Verification and remaining gates

The ordinary suite passed **212 tests /58 skips**, with equivalent configured syntax, error-level ShellCheck and whitespace checks. `mise` was unavailable in the host PATH and was not installed/activated. Host tests exercise the public CLI/PTY/socket/lifecycle with a narrowly scoped **sudo OS-command adapter**; no actual host sudo/cache/package/configuration action is permitted. Bash OS/package/network fixtures cover explicit opt-in, default preservation, vendor loss/reauthorization, download status/cleanup and immutable helper-byte mismatch. Native regression can be run **manually in an approved disposable VirtualMac**, never by ordinary CI:

```sh
/usr/bin/env -u RUBYOPT -u RUBYLIB /usr/bin/ruby --disable-gems \
  script/memory-askpass.rb --timeout 60 -- /bin/bash tests/fixtures/memory-askpass-native.sh
```

The checked-in native regression passed in clone `C7170BD7-1809-4599-81A2-CF836E529645`: one entry, actual native sudo, exact pinned Homebrew capability reset, native reauthorization. Additional native checks passed for interactive foreground input, direct sudo commands, deadline/interrupt, outside-tree refusal, failure-path cache invalidation and launcher loss. Killing the launcher under SSH destroyed the provider but left non-secret IPC, removed explicitly by the test after verifying connection refusal; do not claim automatic SIGKILL cleanup.

The **real public bootstrap flag** also reached a controlled package boundary after vendor revocation with native sudo intact. Its deliberate **77** stop replaced package/Git/security-query interfaces; this is not whole-bootstrap or actual security-setting acceptance. Conservative redaction of that fixture's diagnostic names is not treated as a zero-secret-output assertion. CLT/Homebrew and live-home dotfiles were not installed by the experiment.

Private current evidence is under `~/Library/Caches/dotfiles-vm/askpass-prototype-20261123/` (`integration-*`), with the earlier [prototype](memory-askpass-prototype.md) retained separately. Both VMs were stopped after testing. Publication/hosted CI, a new isolated clone with capacity monitoring, untouched published bootstrap and host activation/merge remain separate gates.
