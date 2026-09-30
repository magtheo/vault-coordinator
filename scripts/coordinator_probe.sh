#!/usr/bin/env bash
# vault-coordinator liveness probe (D037-B, 2026-09-28)
#
# Runs from user systemd timer vault-coordinator-probe.timer (every 15 min):
#   - unit inactive           -> start it, alert with outcome
#   - /v1/status unreachable  -> restart it, alert with outcome
#   - healthy                 -> silent (state file only)
# Alert channel: Telegram (bot token read at runtime from ~/.hermes/config.yaml,
# never embedded here). Auto-fix runs BEFORE alerting so the message reports the
# outcome, not just the failure.
set -u

UNIT=vault-coordinator
URL=http://127.0.0.1:8650/v1/status
STATE_FILE=${XDG_STATE_HOME:-$HOME/.local/state}/vault-coordinator/probe_state
mkdir -p "$(dirname "$STATE_FILE")"

send_telegram() {  # $1 = text
  python3 - "$1" <<'PY'
import sys, yaml, urllib.request, urllib.parse
text = sys.argv[1]
cfg = yaml.safe_load(open('/home/theo/.hermes/config.yaml'))['telegram']
token = cfg['bot_token']
chat = cfg['allowed_chat_ids'][0]
data = urllib.parse.urlencode({'chat_id': chat, 'text': text}).encode()
urllib.request.urlopen(urllib.request.Request(
    f'https://api.telegram.org/bot{token}/sendMessage', data=data), timeout=20)
PY
}

probe_code() {
  curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$URL" || echo 000
}

healthy() {
  systemctl --user is-active --quiet "$UNIT" || return 1
  [ "$(probe_code)" != "000" ]
}

verdict=ok; action=none
if ! healthy; then
  if systemctl --user is-active --quiet "$UNIT"; then
    action=restart
    systemctl --user restart "$UNIT" || true
  else
    action=start
    systemctl --user start "$UNIT" || true
  fi
  sleep 8
  if healthy; then verdict=fixed; else verdict=down; fi
fi

echo "$(date '+%F %T') $verdict $action" >> "$STATE_FILE"

if [ "${1:-}" = "--test" ]; then
  send_telegram "🧪 vault-coordinator probe: TEST alert (D037-B armed). live=$verdict action=$action — $(date '+%F %T')"
  echo "test alert sent (verdict=$verdict action=$action)"
  exit 0
fi

case "$verdict" in
  fixed) send_telegram "🟡 vault-coordinator was down; probe auto-fixed via systemctl --user $action — $(date '+%F %T'). If this repeats, root-cause it." ;;
  down)  send_telegram "🔴 vault-coordinator DOWN, auto-fix ($action) FAILED — $(date '+%F %T'). Needs hands." ;;
esac
# verdict=ok -> silent by design
