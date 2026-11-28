#!/bin/bash
# Manual native auth regression only in a disposable Apple Virtualization VM.
# Run through script/memory-askpass.rb; ordinary host/CI tests NEVER execute this.
set -eu
case "$(/usr/sbin/sysctl -n hw.model)" in VirtualMac*) ;; *) echo 'Disposable VirtualMac required.' >&2; exit 2 ;; esac
[ "$(/usr/bin/id -u)" != 0 ] || exit 2
[ -n "${SUDO_ASKPASS:-}" ] || exit 2
directory="$(/usr/bin/mktemp -d /tmp/dotfiles-vendor-proof.XXXXXX)"
cleanup() {
  local result=$?
  trap - EXIT
  /bin/rm -f "$directory/sudo.sh"
  /bin/rmdir "$directory" || result=1
  exit "$result"
}
trap cleanup EXIT
/usr/bin/curl -fsSL --max-time 30 --proto '=https' --proto-redir '=https' \
  https://raw.githubusercontent.com/Homebrew/brew/3e47189a707c739ee1278a28a3b845f5834574e6/Library/Homebrew/utils/sudo.sh --output "$directory/sudo.sh"
unset HOMEBREW_SUDO_CHECKED HOMEBREW_NO_SUDO
/usr/bin/sudo --reset-timestamp
/usr/bin/sudo --askpass --validate
/usr/bin/sudo --non-interactive --validate
/bin/bash "$directory/sudo.sh"
if /usr/bin/sudo --non-interactive --validate >/dev/null 2>&1; then
  echo 'Vendor did not revoke the active ticket.' >&2
  exit 1
fi
[ "$(/usr/bin/sudo --askpass /usr/bin/id -u)" = 0 ]
printf 'NATIVE_VENDOR_RESET_AND_REAUTHORIZATION_OK=1\n'
