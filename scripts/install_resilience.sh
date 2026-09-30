#!/usr/bin/env bash
# Install vault-coordinator resilience layer (D037-B, 2026-09-28).
# Lesson from the Sep 20 remediation that was staged in /tmp and lost:
# everything lives in the repo; this script only copies into ~/.config.
# Idempotent — safe to re-run.
set -eu

REPO="$(cd "$(dirname "$0")/.." && pwd)"
UNIT_DIR="$HOME/.config/systemd/user"
SVC_DROPIN="$UNIT_DIR/vault-coordinator.service.d"

chmod +x "$REPO/scripts/coordinator_probe.sh"

# 1. Restart=always drop-in (defends the unit itself)
mkdir -p "$SVC_DROPIN"
cat > "$SVC_DROPIN/resilience.conf" <<'EOF'
[Unit]
# D037-B (2026-09-28): survive external SIGTERM.
# 2nd 40h+ silent outage from this exact class (Sep 19, Sep 26):
# outside TERM -> clean exit -> Restart=on-failure never fires.
[Service]
Restart=always
# RestartSec=60 stays from restart-guard.conf (design §10 slice-0: no tight-loop)
EOF

# 2. Probe timer + service (detects what Restart can't cover: manual stops, hangs)
cp -f "$REPO/scripts/systemd/vault-coordinator-probe.service" "$UNIT_DIR/"
cp -f "$REPO/scripts/systemd/vault-coordinator-probe.timer" "$UNIT_DIR/"

# 3. Activate
systemctl --user daemon-reload
systemctl --user enable --now vault-coordinator-probe.timer

# 4. Verify
echo "== verification =="
systemctl --user show vault-coordinator -p Restart -p RestartSec
systemctl --user list-timers vault-coordinator-probe.timer --no-pager | head -3
bash "$REPO/scripts/coordinator_probe.sh"
echo "== install complete =="
