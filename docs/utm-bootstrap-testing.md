# Bootstrap testing with UTM

## Isolation and target

- Host: Apple Silicon, macOS 15.7.9; UTM 5.0.8.
- Guest target: Sequoia 15.6.1 (24G90), using Apple's available Sequoia restore IPSW. This is not the host's exact patch level or the latest macOS release.
- Protected stopped baseline: `dotfiles-sequoia-baseline-128`; the old baseline is retired.
- Apple Virtualization backend, 4 vCPUs, 8 GiB RAM, **128 GiB sparse virtual disk from creation**, NAT networking.
- No shared host directories or credentials. Disable clipboard sharing and unnecessary microphone/audio devices before the first guest boot.
- VM files and installers stay outside this repository. The restore download is cached under `~/Library/Caches/dotfiles-vm/`.

The guest is for bootstrap/provisioning smoke tests. Neither its 128 GiB virtual capacity nor a clean baseline guarantees enough physical host space for every application, staging/cache copy or retained clone. Review scope and monitor both filesystems before a full run.

## Current published first-run target

**Later resumed result (`ec024b8`): exit 0, 118 seconds, one credential entry.** After approved SwiftLint deferral and successful [hosted CI](https://github.com/danlannz/dotfiles/actions/runs/46322277324), the clean detached existing test checkout was explicitly advanced without reset/rebase/stash. The exact new published README command plus `--memory-askpass` reused installed packages; the source/resource checks passed before post-install runtimes, agents/Pi, terminal and missing-key-only defaults completed. Guest ordinary tests **215 pass /58 skip** and lint passed with `/opt/homebrew/bin` supplied to the noninteractive SSH PATH. All selected managed executable paths/versions and preference preview were checked. This is a **resumed success**, not a replacement for the failed untouched run below.

Post-install native skills CLI writes **30 updated timestamps and four changed upstream folder hashes** into tracked `agents/.skill-lock.json`. Its diff and generated lock are archived privately; no extra/missing skill names, reset or automatic commit. A repeat revision-pinned entry will correctly refuse that dirty checkout until a deliberate ownership/content-review decision resolves it. Restoration was structure-verified, not a claim of matching old upstream content hashes. Keep this M07/M17 gate open. The separate focused M02 compiler-readiness change passed host fixtures and a native controlled-boundary probe; actual license action and another untouched published run remain unverified.

**Result: failed, source `af8f03b`, not whole-bootstrap acceptance.** After manual desktop login, the fresh full published command ran **999 seconds**, collected **one** credential entry with no unexpected plain/repeated prompt, passed native CLT/Homebrew/source-byte/deployment stages, and installed **185 formulae/dependencies /34 casks**. Brewfile then returned **1** solely for SwiftLint **0.65.1**: a matching Sequoia bottle exists but its Homebrew requirement unconditionally requires full Xcode. Standalone native `brew install swiftlint` reproduced the failure with CLT 16.4, no full Xcode or build override. Xcode remains manual/optional; do not force-bottle, bypass requirements or install/accept licenses silently. Post-install hooks were not reached; mise trust warnings during linking are not runtime acceptance. No owned auth IPC remained after exit. The target was shut down normally when host space continued falling after exit; **both VMs are stopped, host last observed 36 GiB /guest 54 GiB free**. Preserve the failed first-run evidence and distinguish any future scoped/resumed validation from a new untouched run. The user subsequently approved visible SwiftLint deferral when full Xcode is absent, retaining it for Xcode-equipped machines. Native evaluation of the candidate Brewfile satisfies the existing guest's dependencies without Xcode. Any follow-up is a resumed run, not a replacement for this failed first-run result.

Published `af8f03b39d150943e7554e887569f2dc09e6d767` passed [hosted CI](https://github.com/danlannz/dotfiles/actions/runs/46315676115). The user approved replacing only the stopped prototype clone `C7170BD7-1809-4599-81A2-CF836E529645`; native UTM deletion reclaimed about **25 GiB** and preserved baseline, IPSW and private evidence. That clone's transports are now retired.

Fresh target: **dotfiles-published-askpass**, UUID **C9E95E02-4057-4FA2-8859-4E140AD36932**, MAC **02:af:8f:03:b0:01**, current guarded lease **192.168.64.9**. SSH preflight verified Sequoia 15.6.1/24G90, **131.5 GB APFS /103 GiB free**, absence of CLT/Homebrew/dotfiles/OMZ/mise installs and no audio devices. The clone inherits the protected baseline's isolation; native configuration has no shared directories. An extra host-side raw-config read was blocked by AppData consent and cancelled; do not claim a new independent flag/hash verification or bypass that policy.

Only owned `/tmp` staging files were added before bootstrap. The private detached driver in `~/Library/Caches/dotfiles-vm/published-askpass-af8f03b/` executes the **exact byte-verified published README command**, appends only documented `--memory-askpass`, and selects the **full SHA** through `DOTFILES_REF`. It waits for manual GUI login (casks require a desktop), rechecks clean state, and requires **80 GiB host space at start**. During work it monitors host/guest space, interrupting the owned run below **20/16 GiB**, with no automatic cleanup/deletion or universal cancellation promise for already-authorized installers. Inspect `run-state.json`, `first-bootstrap-result.json` and the redacted log; never launch a duplicate driver. Desktop-wait/staging is not provisioning success. Baseline remains stopped; no package run has been accepted at this checkpoint.

## Current protected baseline

The user removed all previously registered VMs after host space dropped below 1 GiB. Both the old 64 GiB baseline (`D951A492-967F-4FB6-A6DA-0C831D2B4759`) and failed M07 test (`F4AFC941-5274-48EF-A645-8DB49A1E626D`) are gone; their transports are retired. Cached IPSW and private evidence remain. Empty inventory and approximately **101 GiB free** were verified before rebuilding.

**Ready, protected and stopped:** **dotfiles-sequoia-baseline-128**, UUID **5861AEF3-971E-47B3-B8CE-83A7605658E9**, MAC **02:12:80:ba:5e:01**. Native creation specified **131072 MiB from the outset**, with verified raw size **137438953472 bytes**. The private installer timed out before writes; the user completed native UTM GUI installation and Setup Assistant/Remote Login.

Authenticated read-only preflight verified Sequoia **15.6.1 (24G90)**, local admin/console user **bootstrap**, a **131.5 GB APFS container /103 GiB available**, and absent Homebrew, CLT, dotfiles, Oh My Zsh and mise installs. No bootstrap/provisioning ran on this baseline. Virtual power-button requests did not complete; a tightly scoped native authenticated guest shutdown stopped it normally (no force-stop).

While stopped, native plist editing disabled **audio, microphone and clipboard sharing**, verified no directory shares, preserved unrelated opaque configuration and file mode, backed up the prior config privately, then reloaded UTM's cached configuration. Protected config SHA-256: **2180390d4cc7348a4e60110295345e2e3a1cea04caa7d88c6eaa9737efbaeda5**. A later restart was caught by the clone guard; it was shut down again before copying. Keep its display closed/powered off and never run experiments on it.

Earlier prototype clone (now deleted with explicit approval): **dotfiles-askpass-test**, UUID **C7170BD7-1809-4599-81A2-CF836E529645**, MAC **02:c7:17:0b:d7:02**, same 128 GiB raw capacity. Baseline config hash was unchanged across cloning/configuring the test copy. This clone has now been used for the [memory-backed `SUDO_ASKPASS` native feasibility experiment](memory-askpass-prototype.md): **11 checks passed**, without CLT/Homebrew/dotfiles installation. It was shut down normally after testing, then deleted as described above. It was a prototype-used clone, not an untouched published-bootstrap acceptance target. Preserve evidence, then use a newly approved disposable clone for that acceptance run. Baseline native isolation is verified; a redundant per-key `plutil` recheck encountered AppData denial, so do not bypass privacy policy or confuse that extra check with undoing the earlier verified configuration.

Private current evidence/role-guarded read-only transport: `~/Library/Caches/dotfiles-vm/baseline-128/`. The private baseline installer was made non-executable/renamed `.RETIRED`, with a protected-baseline sentinel and source guard against accidental reinstall. Native snapshot support is unavailable as explained below; protection here means a designated stopped clean baseline, not an immutable filesystem flag. A post-prototype baseline file rehash hit AppData protection and was cancelled without bypass; the earlier fingerprint is not a fresh post-test file verification. Host free space reached **64 GiB** during testing and was **68 GiB** after shutdown; last checked guest free space was **81 GiB**; monitor/review headroom before bulk packages.

**Snapshot limitation:** inspected installed-version UTM 5.0.8 source gates Apple-backend snapshots on **macOS 27**; the host is **15.7.9**. Do not promise native snapshot/reset support here. Use a stopped clean baseline and one disposable clone, preserving evidence outside the guest before an approved reset. [Exact availability gate](https://github.com/utmapp/UTM/blob/v5.0.8/Services/UTMSnapshotService.swift#L41-L52).

A 128 GiB guest disk is sparse, not a promise of sufficient host capacity. Monitor actual host free space throughout tests and while VMs remain running; guest deletion/cache cleanup need not immediately return allocated raw-image blocks to the host. Avoid retaining multiple grown clones or assuming snapshots reclaim their changed blocks.

## Historical test status

On 2026-11-02, the Sequoia IPSW was downloaded and matched the recorded size and SHA-1. UTM created `dotfiles-sequoia-baseline` (UUID `D951A492-967F-4FB6-A6DA-0C831D2B4759`), completed installation (`query install`: `installing=false`, `progress=1.0`), and started the guest. Its configuration has no host directory shares; clipboard, microphone, and audio sharing are disabled.

Setup Assistant and Remote Login are complete with the disposable local administrator `bootstrap`. The baseline was shut down cleanly and cloned as `dotfiles-bootstrap-test` (`8071F59D-5684-41C0-8504-D912B27DDA82`). Initial CI-mode testing exposed the incorrect Intel Homebrew prefix on ARM.

That bug is now fixed. A new clean clone, `dotfiles-bootstrap-arm64-fix` (`4065E9DB-3A6F-4625-8D8D-199238CC1C59`), successfully installed native Homebrew at `/opt/homebrew`, ran `brew update`, and reused the installation on subsequent runs. The obsolete tap declarations exposed by that test are also removed. A follow-up guarded smoke test reached the main Brewfile dependency check and deliberately stopped before bulk application installation.

On 2026-11-03, the first package-enabled run exposed missing Bun tap trust, a Tailscale post-install launch failure without a desktop login, and stalled App Store operations. A follow-up added scoped Bun trust and split App Store apps into an opt-in, independently resumable stage. The regular manifest now passes native dependency checks twice in the reused guest, registering 192 formulas/dependencies and all 33 casks; Bun runs, and Tailscale is registered with a desktop user logged in. All 60 tests pass on host and guest.

That follow-up reached `script/after-setup` without any App Store install attempt and exposed the legacy Oh My Zsh `.zshrc` overwrite prompt. The hook now uses `--unattended --keep-zshrc`, repairs missing plugins, and preserves existing configuration. A focused fresh native installation plus a rerun verified the fix and completed Node/agent setup; all 69 tests now pass on host and guest, including later interactive-startup coverage.

The user's iTerm check exposed a separate hardcoded framework path in `.zshrc`. Home-relative rc/tool paths now load the real Agnoster prompt in a guest interactive login shell with a PTY. Installer preservation alone is not a shell-startup test. The user's running test VM was left open after that investigation; no baseline changes or iTerm preference writes were made.

Full end-to-end bootstrap has **not** passed: separate full reruns encountered Homebrew update/connectivity trouble before reaching the hook, and the focused hook still reports an ignored Mackup restore failure because the guest has no iCloud Drive. Actual signed-in App Store installation remains unverified by choice. See [captured results, source hashes, and regression coverage](utm-bootstrap-results.md). Test credentials are deliberately not recorded in this repository.

## Storage and cleanup

**Earlier cleanup (superseded by the baseline replacement above):** after explicit approval, native UTM deletion removed the stopped `dotfiles-bootstrap-arm64-fix` (`4065E9DB-3A6F-4625-8D8D-199238CC1C59`), `dotfiles-sequoia-fresh-default` (`3AD6EBF5-8D76-490C-864D-1AD33FD87AD3`) and `dotfiles-desktop-fresh` (`0650CBAE-667D-470A-A260-12456F57743D`) clones. Only stopped baseline `D951A492-967F-4FB6-A6DA-0C831D2B4759` remains registered; its config SHA-256 is unchanged (`500374e95f180f48f0f6ab296d5c6330a67f1753128c1d7ffb9b592042d145d7`). No snapshots were listed. The cached IPSW and host-side test evidence were retained. Host free space increased from about **14 GiB to 86 GiB**, not the sum of clone `du` sizes, due to APFS sharing. Installed apps/guest permissions/local state in those clones are gone; earlier test results are historical. Do not reuse their SSH transports: new tests require a new clone UUID/MAC and guarded transport. No new VM was created or started during cleanup.

These test instances are VM clones, not lightweight Git branches. Their sparse disks grow as data is written; a 64 GiB virtual capacity is not an immediate 64 GiB allocation. APFS may share unchanged clone extents, so `du` totals can count shared data repeatedly and are not a guarantee of space reclaimed by deletion. Actual behaviour also depends on the clone/copy mechanism.

On 2026-11-03, before the full package attempt, `du` reported approximately 22 GiB for the baseline and 24 GiB for each diagnostic clone, plus 16 GiB for the cached macOS restore image. After the attempt, the active test clone reported 53 GiB and host free space was about 59 GiB. The guest had only 6.3 GiB free. Monitor both filesystems independently: deleting another VM frees host space, but does not enlarge this guest's virtual disk.

The owner subsequently authorised removing unused earlier test VMs if more host space is needed; the baseline and current test clone remain protected. No VM deletion was needed: cleaning only the disposable guest's Homebrew download caches reclaimed about 8 GB before the opt-in-stage retest. Afterward, the guest had about 12 GiB free and host about 63 GiB free. The cached restore image was retained; ask separately before deleting it, because a future OS reinstall would require downloading it again. Always shut VMs down and verify UUIDs before any authorised deletion.

## Installation

UTM's CLI can control existing VMs; its AppleScript API can also create an Apple-backend macOS VM and install from an IPSW. The scripting dictionary shipped with the installed app is the authoritative API for this version (`sdef /Applications/UTM.app`).

1. Download the Sequoia IPSW from Apple's CDN and check its size/checksum. The restore image is also validated by Apple's Virtualization framework when creating/installing the guest.
2. Create a **new** VM; never call `install` on an existing VM with useful data. UTM's install command erases the VM's primary drive without another confirmation.
3. Verify the new VM's identity, resource allocation, and lack of directory/clipboard sharing; disable microphone/audio devices before boot.
4. Install macOS, following `query install` progress.
5. Start the VM and complete macOS Setup Assistant manually. Use a disposable local administrator account, e.g. `bootstrap`. Skip Apple ID, iCloud, Migration Assistant, and importing host data; don't reuse your normal account password.

UTM's unattended macOS account-provisioning flags require macOS 27+ on both host and guest. They cannot replace Setup Assistant on this Sequoia host/guest. A full bootstrap test is **not complete** until the guest is installed, configured, and the script has actually run inside it.

## Baseline and test clone

After guest setup, enable Remote Login if remote execution is wanted. On Sequoia this may require using the guest's System Settings, not only a terminal command. Keep this test account isolated from real credentials.

After the **new baseline is verified ready**, shut it down normally, then clone it:

```sh
utmctl list
utmctl clone dotfiles-sequoia-baseline-128 --name dotfiles-bootstrap-test
utmctl start dotfiles-bootstrap-test
```

Run all experiments on `dotfiles-bootstrap-test`, not the baseline. A stopped clean clone is a straightforward reset point; do not assume snapshots restore every host-side or network-side effect. Confirm snapshot functionality on this UTM/backend before relying on it. This UTM clone retained the baseline's MAC address: do not run both simultaneously without changing one VM's network address.

## Published-source acceptance (M07)

The next fresh run follows [published-source bootstrap](published-bootstrap.md): resolve/download an explicitly selected published feature ref or commit through the **exact README command**, then verify that checkout HEAD and bootstrap bytes match. Use non-CI mode to exercise the normal seed-only defaults stage. `master` remains unmerged; the new downloader refuses its legacy bootstrap before execution. No production bundle/overlay, inherited Homebrew cache or preinstalled dependencies should be introduced into an untouched-run claim.

The older local-bundle procedure below remains useful for offline fixtures and historical reproduction, but is not published-source acceptance. Previously used guest UUIDs/transports are retired after the approved cleanup; create a new isolated clone/transport. Account/GUI login and native consent remain manual gates. The old 64 GiB guest hit package staging limits; verify suitable new-guest disk capacity and host headroom before a full run.

## Test the exact local branch

The published `master` currently predates the agent changes. Do not use the README's remote bootstrap command and assume it tests the cleanup branch.

A Git bundle transfers local commits without pushing or exposing host credentials:

```sh
git -C ~/.dotfiles bundle create /tmp/dotfiles-test.bundle chore/dotfiles-cleanup
```

Transfer the bundle through a deliberate file transfer (e.g. SSH after guest setup), not a broad host-home mount, and clone it inside the guest:

```sh
git clone --branch chore/dotfiles-cleanup /path/to/dotfiles-test.bundle ~/.dotfiles
git -C ~/.dotfiles rev-parse HEAD
```

Use an explicit branch: a bundle containing only the cleanup branch may not supply the default `master` HEAD, leaving a plain clone without a checkout. Verify the expected commit and setup hooks before provisioning.

The bundle includes committed history only. Copy explicitly selected uncommitted changes separately if they are part of the experiment, and record the commit and changed files in test results. Don't copy the host's `.git` directory wholesale, SSH keys, cloud backups, Homebrew state, or downloaded host skills.

For a truly fresh guest without Command Line Tools, even `/usr/bin/git` may trigger an installer. The first test used a new, sanitised clone made from the bundle on the host, overlaid the selected working Brewfile, then transferred that clone through SSH. Its Git configuration was generated without host global/system settings and its origin was set to the bundle's guest-local path. This transfers usable repository metadata without copying host credentials or requiring Git before bootstrap installs the tools.

## Test sequence

1. Record guest version, disk space, username, shell, and source commit. Capture a clean stopped baseline/clone before making changes.
2. Test file linking against a fixture home first. Verify conflicts preserve original content and a second run is idempotent. The audit already demonstrates a data-loss bug in the legacy linker; don't put valuable data in its target home.
3. Run the unmodified bootstrap only inside a disposable test guest and capture its first actual failure. System updates, encryption, app restores, and package installs are real operations even in a VM; review those stages before enabling them.
4. For unattended runs use a real Bash invocation and preserve the script exit status, e.g. `bash -o pipefail -c 'bash ~/.dotfiles/bootstrap.sh --debug 2>&1 | tee ~/bootstrap.log'`. Review logs before sharing them: existing debug/authentication code can include sensitive information.
5. Fix one reproducible failure at a time, restore a clean test clone when required, and test two consecutive runs. Installers that prompt or request sudo must not be mistaken for a hung agent.
6. The regular `.Brewfile` deliberately contains no App Store apps. Keep the default bootstrap invocation for unattended VM testing. For real initial device setup, sign in through App Store and explicitly add `--app-store`; later `script/setup-app-store` retries only that stage from `Brewfile.app-store`. Native manifest parsing/checks and command-boundary tests can validate the split without supplying Apple ID credentials; actual signed-in installation is a separate manual validation.
7. For focused shell-hook testing, preserve `.zshrc` and record its checksum/symlink target. Rename any existing disposable Oh My Zsh framework to a backup rather than deleting it to exercise the fresh installer. Test a second invocation for plugin repair/no recloning. Installer flags must preserve config and disable shell changes/interactive launches even with a PTY; failed downloads/clones must stop later steps.
8. Test a real interactive login shell under the disposable account, not only the installer. Verify that the framework and configured prompt load from that account's home. Use a PTY for terminal/ZLE behaviour; keep update checks disabled for deterministic startup probes. Check terminal profile font separately rather than assuming font installation selects it.
9. After provisioning succeeds, separately validate optional app/config restoration. Don't introduce real Apple ID/cloud credentials just to make an automated test pass.

Success means the intended guest setup completes, a second run is safe, required-stage failures propagate, and existing configuration survives conflicts. Passing the Bun agent tests or installing UTM alone is not a successful full-bootstrap test.

## Sources

- [UTM macOS guests](https://docs.getutm.app/guest-support/macos/)
- [UTM scripting examples](https://docs.getutm.app/scripting/cheat-sheet/)
- [Installed-version VM creation implementation](https://github.com/utmapp/UTM/blob/v5.0.8/Scripting/UTMScriptingCreateCommand.swift)
- [Apple Sequoia restore image](https://updates.cdn-apple.com/2025SummerFCS/fullrestores/093-10809/CFD6DD38-DAF0-40DA-854F-31AAD1294C6F/UniversalMac_15.6.1_24G90_Restore.ipsw)

IPSW metadata used for download verification: 16,814,137,790 bytes; SHA-1 `a19ba56bb931769580060647a466c5b2d09da761` (from the IPSW catalog). The download itself is from Apple's CDN; checksum matching is an integrity check, not independent authentication.
