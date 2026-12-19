## Dotfiles

---

My macOS dotfiles

Run the following command in a terminal to bootstrap a new machine

```sh
/bin/bash -c '
  set -eu
  ref="${DOTFILES_REF-master}"
  case "$ref" in ""|-*|*[!a-zA-Z0-9._/-]*) echo "Invalid DOTFILES_REF." >&2; exit 2 ;; esac
  revision="$ref"
  if ! [[ "$ref" =~ ^[0-9a-f]{40}$ ]]; then
    revision="$(curl -fsSL --retry 2 --max-time 60 --proto "=https" --proto-redir "=https" \
      -H "Accept: application/vnd.github.sha" -H "X-GitHub-Api-Version: 2022-11-28" \
      "https://api.github.com/repos/danlannz/dotfiles/commits/${ref//\//%2F}")"
  fi
  [[ "$revision" =~ ^[0-9a-f]{40}$ ]] || { echo "Could not resolve a full commit SHA." >&2; exit 1; }
  download="$(mktemp -d "${TMPDIR:-/tmp}/dotfiles-bootstrap.XXXXXX")"
  cleanup_download() {
    local status=$?
    trap - EXIT
    /bin/rm -f "$download/bootstrap.sh"
    /bin/rmdir "$download"
    exit "$status"
  }
  trap cleanup_download EXIT
  curl -fsSL --retry 2 --max-time 60 --proto "=https" --proto-redir "=https" \
    "https://raw.githubusercontent.com/danlannz/dotfiles/$revision/bootstrap.sh" --output "$download/bootstrap.sh"
  grep -Fxq "# Supports DOTFILES_REVISION pinning." "$download/bootstrap.sh" || {
    echo "Selected bootstrap predates revision pinning; select the modernisation branch until master is merged." >&2; exit 1;
  }
  DOTFILES_REVISION="$revision" /bin/bash "$download/bootstrap.sh" "$@"
' --
```

Bootstrap requires Bash (including macOS's system `/bin/bash`), not POSIX `sh`. The command resolves `DOTFILES_REF` (default `master`) once through GitHub's SHA-only API, or accepts a full lowercase 40-character commit SHA directly. It downloads that immutable revision into a private temporary file and passes the same SHA to bootstrap; failed resolution/download or a legacy bootstrap stops before execution. The temporary file is removed on exit, preserving the child status. Optional `--debug` / `--app-store` / `--memory-askpass` flags go after the final `--` (the selected published revision must support them). Standalone security/update action modes are described below; they do not run full provisioning.

### App Store apps

Sign in to the **App Store** during new-device setup if you want to install these apps immediately. With this version checked out, opt in during bootstrap:

```sh
/bin/bash ~/.dotfiles/bootstrap.sh --app-store
# Add --debug if needed; option order does not matter.
```

Without `--app-store`, bootstrap installs the regular `.Brewfile` and defers App Store apps. After signing in, retry **only** those apps:

```sh
~/.dotfiles/script/setup-app-store
```

The retry uses the separate native `Brewfile.app-store`, checks for missing apps, and does not upgrade existing apps or rerun security settings, linking, or post-install hooks. Failed installs return a failure status; rerunning after sign-in retries missing apps, while a satisfied manifest is a no-op. Current `mas` cannot reliably report account status, so neither command attempts to detect login or handle credentials. Xcode remains conditional on the host macOS version.

SwiftLint is selected only when Homebrew detects **full Xcode**, not CLT alone. Otherwise Bundle visibly defers it. After manually installing/selecting a compatible Xcode (including a nonstandard location), rerun `brew bundle --global`; no Xcode install, license acceptance or removal of an existing SwiftLint is automated.

The remote command above uses published `master`. Modernisation work is now published on [`chore/mise-deployment`](https://github.com/danlannz/dotfiles/tree/chore/mise-deployment), but is **not merged into `master`**; the command now refuses that older bootstrap before provisioning. Until merge, prefix the command with `DOTFILES_REF=chore/mise-deployment` (or an explicitly reviewed published commit SHA). Existing checkouts at another revision are preserved and require manual review, not automatic rebasing/stashing. Branch publication/green CI is not a host rollout or published-master bootstrap acceptance. See [published-source bootstrap](docs/published-bootstrap.md) for source verification, conflict handling and the fresh-guest acceptance gate. Explicit `bash ~/.dotfiles/bootstrap.sh` without a revision uses that local checkout as-is, without fetching/updating it.

### Deployment and runtime ownership

The migration branch replaces the destructive linker with explicit native mise declarations. It requires **mise >= 2026.11.2**; bootstrap installs that prerequisite before linking the Brewfile. Existing files/directories cause a visible conflict rather than being deleted. Native symlinks can be repointed without deleting their old targets.

See [safe deployment and runtime cutover](docs/mise-deployment.md) for preview/apply commands, rollback considerations and VM evidence. Those commands apply the invoking checkout to the user's HOME: do not run them on the host just to test a branch.

Mise owns pinned **Node/Bun/Java/Kotlin/Python** defaults and project Node/pnpm selection. Native shims supplement full interactive activation; early mise policy preserves but ignores retired global asdf selectors. The asdf provisioning/activation declarations are retired, without uninstalling existing tools. Legacy Node/Yarn compatibility is no longer a maintenance requirement. No installed runtimes or project files are deleted; Go/Rust/uv remain Brew-owned. See [language cutover](docs/language-runtime-cutover.md) for the migration/upgrade checkpoints and limits. npm stays bundled with the pinned Node.

### Bootstrap security and authorization

Bootstrap-owned privileged stages use **one native sudo authorization**, refreshed only while that run is active and invalidated on exit. **Known fresh-run blocker:** Homebrew 7.0.15 revokes that cache and requests its own authorization; the current whole bootstrap fails closed rather than bypassing this policy. See the [native integration limit](docs/provisioning-security.md#current-native-integration-limit). It never saves your sudo password in a script/file. Subsequent privileged commands fail rather than prompt again if authorization is lost; platform/account consent can still require separate manual steps.

**Explicit opt-in on this checkout:** `bootstrap.sh --memory-askpass` uses a run-scoped in-memory provider so native sudo/Homebrew can reauthorize after cache revocation. It collects the password once with echo disabled and retains it for at most **two hours**, ending sooner on exit/interruption. This is **not the default**, not passwordless sudo, and does not automate platform consent. No password-bearing file/argument/environment variable is created; memory inspection/swap, hard-kill cleanup and native cache policies remain qualified limits. See [authorization contract, security review and native evidence](docs/memory-askpass.md). Integration tests passed at controlled package seams; published whole-bootstrap acceptance remains open. Do not use a flag against an older published source expecting it to have this implementation.

Security settings and macOS updates are **not changed by default**. Bootstrap reports FileVault/firewall status and lists updates; FileVault setup/recovery and screen-lock choices stay in System Settings. `mise run security-check` is read-only (exit 2 means attention, 1 means unknown/error). `mise run security-apply` explicitly enables only the native firewall; `mise run macos-updates` explicitly requests updates without an automatic restart flag. The equivalent standalone bootstrap flags work before mise exists. Changing stages are separate opt-ins, not host-safe branch checks. See [provisioning security](docs/provisioning-security.md) for scope, headless limitations, legacy recovery files and tested behavior.

Before switching devices, [review shared changes and device-local settings](docs/provisioning-security.md#before-syncing-another-device). Bootstrap preserves existing Git helpers and does not import `GITHUB_TOKEN` into Keychain. Sign in on each device separately.

### Shell setup

The Oh My Zsh installer runs with `--unattended --keep-zshrc`: it preserves existing `.zshrc` files/symlinks, does not change the login shell, and does not launch an interactive shell. Missing custom plugins are repaired on reruns; existing plugin directories are left alone. Oh My Zsh download/installer and plugin-clone failures stop the hook.

Shell/framework, Bun completion, Docker completion, and per-user tool paths use `$HOME`, not a machine-specific account directory. Open a new terminal tab (or run `exec zsh -l`) after updating shell configuration. The managed **Dotfiles** iTerm profile uses 12-point Meslo Nerd Font Mono and the existing dark palette. A new profile-less installation gets a usable default; existing profiles/default choices are preserved. See [terminal setup](docs/terminal-setup.md) for selection, editing and verification limits.

Managed paths and existing Docker completion directories are available before Oh My Zsh's single completion initialization. GPG agents start on demand, command correction initializes only when used, and optional `~/.zshrc.local` supplies user-owned overrides before final mise activation. SDK/library settings are no longer injected into every shell. See [shell startup and PATH ownership](docs/shell-setup.md) for scope, compatibility and measured guest startup results.

### Reviewed macOS defaults

Normal bootstrap now seeds **only missing** reviewed Dock, Finder, mouse/repeat and Simulator preferences. This includes stable Spaces ordering, filename extensions/path bar/list view, and desktop hard-disk/server visibility. Existing values—including false/zero—are preserved. CI skips preference writes; no apps or services restart.

`mise -C ~/.dotfiles run macos-defaults` previews the selection; `macos-defaults-apply` explicitly runs the same seed-only stage outside bootstrap. Do not apply it on the host just to test this branch. See [selected values, preservation and verification limits](docs/macos-defaults.md).

### iTerm profile

The maintained font cask is in `.Brewfile`; mise seeds native, editable iTerm JSON without replacing custom files or neighbouring profiles. There is no iCloud dependency or unchecked font download. Newly seeded profiles map Option–Left/Right to shell word navigation and Cmd–Backspace to Control–U (line clearing at the default Zsh prompt). Existing editable copies are preserved and need an explicit user edit to adopt those mappings.

On an existing installation, select **Dotfiles** in iTerm Settings and set it as default if desired. Or, with iTerm quit, explicitly run `mise -C ~/.dotfiles run terminal-default` from another terminal. Normal setup never changes an existing default or restarts iTerm. These are deployment commands, not commands to run on the host merely to test the worktree.

### Coding agents

See [agents/README.md](agents/README.md) for the shared Pi/Claude Code configuration. Custom `local-*` skills are tracked in `agents/skills/`; upstream skills are ignored and restored from the native lockfile. Bootstrap's native mise tasks strictly install the locked runtime defaults before running the existing agent module through managed Bun. The module links both agents, restores missing skills, and validates the collection. Mise also supplies pinned standalone **Pi 1.5.0**; the agents task registers the [native Pi package](agents/pi/README.md) for shared extensions, prompts and themes, while preserving machine-local preferences, credentials and sessions. Add resources using Pi conventions and `/reload`; no second skill inventory or custom settings format is introduced.

### Optional desktop and Git tools

After regular bootstrap, explicitly select `mise -C ~/.dotfiles run desktop` for missing Yabai/skhd binaries or `mise -C ~/.dotfiles run git-fuzzy` for the pinned Git helper. Neither runs by default or changes desktop configuration, starts services, grants permissions or replaces existing checkouts. These are provisioning commands, not host-safe branch checks. See [optional tools](docs/optional-tools.md) for preservation rules and [fresh desktop acceptance](docs/desktop-fresh-acceptance.md) for native config/service setup, the required manual Accessibility step and tested Option–Shift–0/Option–T behavior. Use `skhd --reload` after changing its linked config; mise cannot silently grant macOS Accessibility consent.

### Cloud settings

Default setup defers Mackup restoration so an old backup cannot silently undo the deployed shell settings. After signing in and reviewing the backup, run `mise -C ~/.dotfiles run restore-settings` explicitly. Failures are reported; real account-dependent restoration is not tested in credential-free guests.

### Verification

With existing tooling, `mise run verify` runs host-safe tests and lint without provisioning or enabling VM/GUI tests. `mise run lint` runs only syntax/lint checks. `bun test` remains available without mise.

Native integrations use the separate `mise run verify:vm` task in a prepared disposable macOS guest; GUI launch acceptance is a further explicit opt-in. See [testing](docs/testing.md) for prerequisites and isolation. The original pilot task/config/lock are retired, not production setup dependencies.

### Modernisation

The [living backlog](docs/modernisation-backlog.md) tracks the original audit, completed fixes, remaining safety/UX work and the mise adoption sequence. The VS Code extension list still needs a device-by-device review before adding a restore step.

See the [original audit](docs/dotfiles-audit.md), [mise fit review](docs/mise-fit-review.md), and [VM results](docs/utm-bootstrap-results.md) for evidence and limits. The [remaining runtime/package ownership inventory](docs/runtime-package-ownership.md) records local requirements, global CLI gaps and proposed optional boundaries without changing installed tools.

The [original isolated pilot](mise/pilot/README.md) and its [results](docs/mise-pilot-results.md) record the first Node/Bun/task experiment. The subsequent [deployment implementation](docs/mise-deployment.md) adds native file deployment and runtime cutover on an isolated worktree. Neither has been applied to the host merely by editing/testing the branch.
