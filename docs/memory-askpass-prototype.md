# Memory-backed askpass: native feasibility result

**Historical feasibility result.** A later [reviewed explicit opt-in implementation](memory-askpass.md) now exists locally; the throwaway code/evidence below remains separate from that integration and from full-bootstrap acceptance.

**At this prototype checkpoint: feasible, not integrated.** A disposable Sequoia 15.6.1 ARM64 guest accepted one password entry, authorized native sudo, ran the exact Homebrew 7.0.15 cache-revocation helper, then reauthorized through standard `SUDO_ASKPASS`/`sudo -A` without another entry. No vendor capability checks were spoofed and no sudo policy was weakened.

The existing bootstrap still uses M11's native cache-only terminal path; its whole-bootstrap vendor-composition limit remains open. This result is not untouched published-bootstrap acceptance.

## Captured primary source

Throwaway local branch **`prototype/memory-askpass`**, commit **`51c7d9b77de52d30163d07849526caa2f18af2b5`**:

```sh
git show prototype/memory-askpass:prototype/README.md
git show prototype/memory-askpass:prototype/memory-askpass.rb
```

Do not run the prototype on the host. Its code is intentionally absent from the production branch. The branch README captures the interface, native commands, primary platform/vendor references and remaining limitations. Neither branch has been published as part of this checkpoint.

## What was verified

The CLI/native-sudo seams were exercised in **dotfiles-askpass-test**, UUID **C7170BD7-1809-4599-81A2-CF836E529645**, MAC **02:c7:17:0b:d7:02**. The protected baseline was not used as a test target.

**Eleven checks passed:**

- Owner-only helper/directory, mode-0600 socket, core dumps disabled, direct helper calls denied; synthetic secret absent from helper code, environment and inspected process arguments.
- One real entry / **two native password responses** across the official vendor cache reset.
- INT, TERM and HUP stop the owned command, close the provider, remove IPC and successfully request native session-cache invalidation.
- A separate SSH session using real native sudo cannot retrieve the live credential.
- Child failure **77** is preserved with cleanup.
- Actual **120-second** lease expiry stops the command and performs cleanup.
- Caller-owned helper remains byte-for-byte unchanged.
- SIGKILL destroys the provider; subsequent askpass authorization fails. The test explicitly removed leftover non-secret helper/socket entries.
- Nonterminal invocation fails before password entry.

In the 11 accepted checks, no raw credential byte sequence was observed in the bounded PTY logs. The separate native shutdown broadcast was redacted and is not included in that output assertion. Native Ruby **2.6.10**, socket/Fiddle/io-console support and kernel peer-PID lookup were available without installing developer tools. CLT, Homebrew and dotfiles remained absent. The clone was then stopped by native authenticated shutdown launched through the prototype; SSH disconnected as the OS shut down. **Both VMs are stopped**.

Private evidence: `~/Library/Caches/dotfiles-vm/last-askpass-prototype.path` → `askpass-prototype-20261123/`, including `result.json`, `verify-proof.ts`, red/green evidence, native capability checks and sanitized case logs. The 11-check verifier checks actual results and expected failures, not zero exits alone.

## Retention and trust contract

The supervisor owns terminal input with echo disabled and holds the password in bounded process memory. Only helper code and a Unix socket pathname are deliberately stored in its temporary directory. The server checks the caller's kernel UID/PID, actual native sudo parent executable, and membership in the supervised command tree. The client checks its server's kernel UID/PID. Password bytes necessarily cross the local socket and sudo's askpass pipe.

This trusts code inside the authorized command tree. It does not protect against root, same-user memory inspection/source modification or all process/PID races. Ruby overwriting is **best effort**, not verified secure erasure; no guarantee is made against interpreter copies, OS swap or hibernation.

While the provider is live, `sudo -k` clears a ticket but **does not revoke the run's permission to reauthorize**. Stop the supervisor to stop supplying credentials. SIGKILL cannot run cleanup, and native cached privilege remains policy/session scoped. Previously authorized operations are not universally revocable.

## Integration is a separate step

Before production wiring: review the credential-holder implementation, failure cleanup and PID/ancestry races; resolve bundled-Ruby/version support and foreground-terminal management; define an **explicit opt-in** retention contract and appropriate lease; preserve immutable published-source pinning; adapt bootstrap's initial/refresh/privileged calls without changing the default native-sudo behavior silently. Then rerun fixtures and a fresh published bootstrap in a new disposable clone.

Host free space changed approximately **95→64 GiB**, then **68 GiB** after shutdown; guest free space was **103→81 GiB** during this session. Cause was not diagnosed. Stop/reset planning and continuous capacity monitoring remain necessary before bulk packages. Do not attribute this growth to installed development tools: none were installed.

The protected baseline's pre-test config fingerprint remains recorded in the UTM guide. A redundant post-test hash read hit AppData protection and was cancelled without a bypass; no fresh post-test file-hash claim is made. Final native VM status was verified instead. Source/permission/account/GUI consent, hosted CI, production source publication and whole-bootstrap success remain distinct acceptance gates.
