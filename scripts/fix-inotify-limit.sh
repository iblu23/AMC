#!/usr/bin/env bash
# fix-inotify-limit.sh
#
# Permanently raises Linux inotify watcher limits so Turbopack can watch
# the full node_modules tree without hitting ENOSPC.
#
# Run once: bash scripts/fix-inotify-limit.sh
# Requires sudo (user must be in the sudo group).

set -e

CONF=/etc/sysctl.d/99-amc-inotify.conf
SYSCTL=$(command -v sysctl || echo /sbin/sysctl)

echo "→ Writing $CONF …"
sudo tee "$CONF" > /dev/null <<'EOF'
# Raised for Next.js / Turbopack development on this machine.
# Prevents ENOSPC "OS file watch limit reached" errors.
fs.inotify.max_user_watches=524288
fs.inotify.max_user_instances=1024
fs.inotify.max_queued_events=32768
EOF

echo "→ Applying immediately (no reboot needed) …"
sudo "$SYSCTL" --system

echo ""
echo "✓ inotify limits applied:"
cat /proc/sys/fs/inotify/max_user_watches
cat /proc/sys/fs/inotify/max_user_instances
echo ""
echo "You can now run:  npm run dev"
