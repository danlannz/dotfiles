# Published-source bootstrap (M07)

## Contract

The README's Bash entry point uses `DOTFILES_REF` (default **master**) to resolve one immutable commit through GitHub's SHA-only REST media type. A full lowercase 40-character commit skips that lookup. The raw bootstrap download and subsequent Git checkout use that same SHA, never a later branch tip.

The downloaded script is a private temporary file, not a pipe or `bash -c` payload. A capability header rejects legacy bootstrap revisions **before executing them**; this is a trusted-repository compatibility check, not a cryptographic signature or a sandbox for arbitrary code. HTTPS transport, a commit-specific raw URL, verified checkout HEAD/working-tree status, and a byte-for-byte comparison of downloaded versus checked-out `bootstrap.sh` establish the selected-source contract. No independent code signing/provenance assertion is made.

## Before merge

`master` still contains the older bootstrap. The new README command therefore refuses it before provisioning until this branch is merged. For pre-merge acceptance, use the same documented command with **`DOTFILES_REF=chore/mise-deployment`**, or set it to a reviewed published commit SHA. Do not silently fall back to master when the API, ref or download fails.

A new guest must fetch production code from GitHub; transferring a local bundle, source archive or modified checkout would not prove this acceptance path. Host-side transport/test helpers may be transferred separately, without host credentials or private home mounts.

## Checkout preservation

- **Absent `~/.dotfiles`:** clone without checking out a default branch, fetch the selected SHA, then check out that immutable commit detached. Partial failures remain for inspection; bootstrap does not recursively delete or overwrite them.
- **Existing target:** require a working-tree root, one recognised origin URL for this repository, the exact selected HEAD, no tracked modifications/nonignored untracked files, and matching bootstrap bytes. Preserve its branch name and ignored user/cache files. There is no checkout switch, pull, rebase, reset, autostash or force operation on existing checkouts.
- **Another revision/fork/local changes/non-repository target:** fail before dotfile deployment/Bundle/agent hooks. Source validation occurs after prerequisite OS/Homebrew/Git preparation, so failure does not imply that earlier prerequisite stages made no changes. Review and update the checkout manually rather than having provisioning reinterpret local work.
- **Explicit local invocation:** `bash ~/.dotfiles/bootstrap.sh` without `DOTFILES_REVISION` uses that file's checkout as-is, including intentional local edits, with no GitHub source probe or automatic update. It does not claim immutable/published-source acceptance. A standalone unpinned downloaded/copied script refuses normal provisioning before sudo; standalone security/update actions retain their separate contracts.

Automatic [skill restoration](../agents/README.md#new-device) now scopes the native CLI's mutable metadata to a private per-run `XDG_STATE_HOME`, seeded from the tracked native inventory and retained at the printed path for review. It does not update or reset the tracked lock. Explicit skills-maintenance commands still write through the existing global link deliberately. This prevents routine restore timestamps from dirtying a clean source checkout; it does **not** repair the already-dirty resumed guest, adopt its metadata, or prove a full-bootstrap repeat. Skill content remains unpinned unless an explicit upstream ref is recorded, and setup checks structure rather than upstream integrity.

A repository status check is not a filesystem lock. Avoid concurrent editing, checkout changes or other provisioning while running bootstrap. Existing public repository identity remains fixed; no arbitrary repository URL, credential or source manifest is introduced.

## Download failures and cleanup

Invalid ref characters, invalid/short/non-lowercase revision responses, failed/rate-limited API requests, failed/empty/legacy downloads and bootstrap failures remain nonzero. Native Bash 3.2, curl, grep and standard temporary-file tools suffice before CLT; no jq, Node, Bun, Git or package manager is needed to resolve/download the source. Public GitHub reads require no token. Requests are HTTPS-only, time-bounded and retried for transient failures.

Cleanup removes only its newly created temporary script and empty directory, retaining the child's exit status. It never recursively removes an inherited path or unknown contents. As with other shell cleanup, SIGKILL/power loss can leave temporary files.

## Verification

Public command-boundary tests exercise the exact README command, resolution/download failures, slash-containing branch selection, full-SHA API bypass, legacy rejection, argument forwarding and owned cleanup. Real Git fixtures use isolated HOME/config, file-only transport and a private remote to cover selecting a non-default commit, repeat behavior after upstream advancement, existing branches/edits/untracked files/forks, source-byte mismatch, malformed/unavailable revisions and target-file conflicts. OS, sudo, package and network boundaries are controlled; no host provisioning occurs.

Current host result: **197 pass /58 intentional skips**, 255 tests across 20 files, plus shell/Ruby/ShellCheck/actionlint/whitespace checks. The implementation is now published as `cd59c288c5e4be1b8e2837043703b95e403340e2` and its [hosted run passed](https://github.com/danlannz/dotfiles/actions/runs/45068872476). Native guest bootstrap acceptance remains separate and pending.

### Native guest preparation

The new test VM is `dotfiles-published-bootstrap` (`F4AFC941-5274-48EF-A645-8DB49A1E626D`, MAC `02:f4:af:c9:41:07`). Before reinstall, guarded SSH at `192.168.64.6` confirmed no Homebrew/CLT/dotfiles and no desktop login. Although the user enlarged the raw disk to **128 GiB**, the old 62.8 GB APFS container could not grow: the separate 5.4 GB Recovery partition blocked the trailing space, confirmed by native read-only resize limits. Recovery was not manually removed/moved.

The user explicitly approved reinstalling **only this clone** from the cached Sequoia 15.6.1 IPSW. A normal shutdown request was ignored, then this approved clone was force-stopped. UTM 5.0.8 clears the remembered installer after successful installation/cloning, and its update API ignores `macRecoveryIpsw`; this is an in-memory property, not an invented plist setting.

A private, ad-hoc-signed Apple `VZMacOSInstaller` helper (only the Virtualization entitlement) used the same clone's platform data, 128 GiB raw disk and auxiliary storage. Preflight checked UUID/name/backend, stopped state, native configuration validity, cached IPSW size, contained paths and independent file inodes. Scoped logs pinpointed a preflight stall at config reading to native SystemPolicyAppData prompting for iTerm. The user resolved native consent; no TCC/SIP policy was changed programmatically.

Apple installation reached **100%**, completed in **225 seconds**, stopped natively and exited **0** (`native-reinstall-result.json`, `native-install-exit.json`). Only then was the test VM started in UTM for **Setup Assistant**. The user completed disposable-account setup and Remote Login. UUID/MAC-bound SSH identity was re-established with the newly generated host key, preserving the previous known-hosts file. Native preflight confirmed console user `bootstrap`, a **131.5 GB APFS container /103 GiB available**, and absent Homebrew/CLT/dotfiles. The baseline remains stopped and 64 GiB. The first published bootstrap attempt below is a failure, not an untouched provisioning pass. No host home/credentials are shared.

Private installer, source-reference, consent, progress and CI evidence: `~/Library/Caches/dotfiles-vm/m07-published-bootstrap/`.

## First published attempt: native authorization hand-off blocked

The exact README command from published **`cd59c28`** ran in a guest PTY with full-SHA selection and **CI unset**. Production bootstrap/repository code came from GitHub, not a source bundle/overlay. The caller's existing isolated test credential provider answered the initial native sudo prompt transiently; bootstrap generated no password file/provider.

- CLT, Homebrew **7.0.15**, immutable source download/checkout/byte verification and native dotfile deployment passed. Checkout remained clean at the selected SHA.
- Brewfile installation stopped after **185 formulae/dependencies and 10 casks** were installed. Post-install shell/runtime/agent/terminal/defaults hooks were not reached. Existing installed packages/files remain; the guest is no longer untouched.
- Homebrew's actual `utils/sudo.sh` explicitly calls **`sudo --reset-timestamp`** and `sudo -n -k -l` during its capability check. Bootstrap's refresher consequently detected revoked authorization and queued termination. Homebrew later waited at a separate plain `Password:` prompt; no credential was sent to that prompt.
- The marked-prompt driver counted one answered bootstrap prompt; that is **not** the total prompt count. The final log confirms a second, unanswered vendor prompt. After confirming no privileged installer was active (only Ruby and waiting sudo), a scoped interrupt released the wait. Bootstrap's queued termination/cleanup then returned **143**, propagated through the exact downloader/SSH exit marker.
- A separate one-second native authorization-only probe confirmed causality on this guest: validation **before=0**, official Homebrew helper **=0**, validation **after=1**. This is immediate vendor invalidation, not a five-minute expiry or inferred TTY mismatch. The probe used its own terminal/session and cleaned its authorization; no package/security-policy changes occurred.

**Remediation decision pending:** respect Homebrew's security check and design an explicit native authorization hand-off, accepting additional vendor prompts when required. Do not spoof internal `HOMEBREW_SUDO_CHECKED` state, store a password or weaken sudoers/cache policy to preserve a one-prompt claim. The existing 75-second controlled sudo fixture never established this full vendor-composition behavior. A resumed run after a fix must not be labelled untouched first-run acceptance.

Evidence: `first-bootstrap.log`/`first-bootstrap-result.json`, `first-attempt-final-state.log`, captured `homebrew-sudo.sh`, `sudo-reset-probe.log`/result in the private M07 evidence directory. [Exact Homebrew source](https://github.com/Homebrew/brew/blob/3e47189a707c739ee1278a28a3b845f5834574e6/Library/Homebrew/utils/sudo.sh).

## Fresh guest acceptance plan

1. Create a new UUID/MAC-isolated disposable clone from the preserved stopped baseline. Never provision the baseline; retired transports point at deleted UUIDs and must not be reused.
2. Record host/guest space, OS, absence of Homebrew/CLT/dotfiles, GUI-login state, source ref and resolved commit. Verify no host directory shares or credentials.
3. Execute the exact published README command with the explicit feature ref/SHA and non-CI mode. No source bundle/overlay, preinstalled packages, password script generated by bootstrap, App Store/cloud login, security-policy weakening or broad OS-update install.
4. Observe native authorization and package/hooks completion. Account/GUI/platform consent remains manual; fail/report rather than bypass it.
5. Verify final revision, tools, deployment, defaults' preservation, terminal/agent state and source cleanliness. Repeat at the same SHA and exercise conflict/failure preservation separately.
6. Keep untouched one-shot, resumed provisioning, host-safe CI, native preference persistence, GUI synthesis, physical keyboard, signed-in restore and published-master acceptance distinct.

An older full Bundle run exceeded the 64 GiB guest's space guard during staging. Provision sufficient new-guest storage or report that failure; do not disguise preinstallation/cache preparation as an untouched one-shot pass. No merge or host activation is authorised by a successful guest test.

## Primary references

- [GitHub Get a commit: SHA-only media type and public access](https://docs.github.com/en/rest/commits/commits#get-a-commit).
- [Git clone](https://git-scm.com/docs/git-clone), [fetch](https://git-scm.com/docs/git-fetch), [checkout](https://git-scm.com/docs/git-checkout), [status](https://git-scm.com/docs/git-status).
- [UTM testing and preserved baseline](utm-bootstrap-testing.md).
- [Apple: installing macOS in a VM](https://developer.apple.com/documentation/virtualization/installing-macos-on-a-virtual-machine) and [VZMacOSInstaller](https://developer.apple.com/documentation/virtualization/vzmacosinstaller).
- [UTM 5.0.8 install implementation](https://github.com/utmapp/UTM/blob/v5.0.8/Scripting/UTMScriptingVirtualMachineImpl.swift) and [non-persisted IPSW reference](https://github.com/utmapp/UTM/blob/v5.0.8/Configuration/UTMAppleConfigurationBoot.swift).
