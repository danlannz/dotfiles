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

A repository status check is not a filesystem lock. Avoid concurrent editing, checkout changes or other provisioning while running bootstrap. Existing public repository identity remains fixed; no arbitrary repository URL, credential or source manifest is introduced.

## Download failures and cleanup

Invalid ref characters, invalid/short/non-lowercase revision responses, failed/rate-limited API requests, failed/empty/legacy downloads and bootstrap failures remain nonzero. Native Bash 3.2, curl, grep and standard temporary-file tools suffice before CLT; no jq, Node, Bun, Git or package manager is needed to resolve/download the source. Public GitHub reads require no token. Requests are HTTPS-only, time-bounded and retried for transient failures.

Cleanup removes only its newly created temporary script and empty directory, retaining the child's exit status. It never recursively removes an inherited path or unknown contents. As with other shell cleanup, SIGKILL/power loss can leave temporary files.

## Verification

Public command-boundary tests exercise the exact README command, resolution/download failures, slash-containing branch selection, full-SHA API bypass, legacy rejection, argument forwarding and owned cleanup. Real Git fixtures use isolated HOME/config, file-only transport and a private remote to cover selecting a non-default commit, repeat behavior after upstream advancement, existing branches/edits/untracked files/forks, source-byte mismatch, malformed/unavailable revisions and target-file conflicts. OS, sudo, package and network boundaries are controlled; no host provisioning occurs.

Current host result: **197 pass /58 intentional skips**, 255 tests across 20 files, plus shell/Ruby/ShellCheck/actionlint/whitespace checks. This is not fresh-guest or hosted acceptance for the new checkpoint. Native guest results must be recorded separately after publication.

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
