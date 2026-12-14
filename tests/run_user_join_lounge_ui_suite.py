#!/usr/bin/env python3
"""Regression checks for direct QR join, local lounge state, narrow header and Host page code."""
from pathlib import Path
import hashlib, json, re, sys
ROOT = Path(__file__).resolve().parents[1]
def read(p): return (ROOT / p).read_text(encoding='utf-8')
HOST = read('src/ui/host-ui.js')
MOB = read('src/ui/mobile-controller.js')
CSS = read('src/styles/main.css')
MAIN = read('src/main.js')
PG = read('src/core/privacy-gate.js')
CFG = json.loads(read('site-config.json'))
checks=[]
def check(name, cond):
    checks.append((name, bool(cond)))
    print(f"[{'PASS' if cond else 'FAIL'}] {name}")

expected = hashlib.sha256(b'005162').hexdigest()
check('QR encodes room parameter even for the default room', "const suffix = '?room=' + encodeURIComponent(roomCode);" in HOST)
check('Direct room query resolves to player route', "if (room) return { route: 'player', roomCode: room.toUpperCase(), isApk };" in MAIN)
check('Hostless lounge CTA is present on standalone player join screen', 'id="mJoinLoungeBtn"' in MOB)
check('Lounge CTA directly starts local lounge without awaiting Host', "mJoinLoungeBtn.onclick" in MOB and 'startLocalLivingLounge();' in MOB[MOB.find('mJoinLoungeBtn.onclick'):MOB.find("q('#mJoinBtn').onclick")])
check('Local lounge sends chat and movement through local simulation adapter', "if (state.loungeMode && state.loungeConn && state.loungeConn.open)" in MOB and "sendToHost({ type: 'join'" in MOB)
check('Lounge state is explicitly distinguished from Host-online state', "lounge: 'ลานอิสระ'" in MOB and "lounge: ['● ลานอิสระบนเครื่องนี้ (บอท 8 ตัว)'" in MOB)
check('Delayed reconnect callbacks cannot overwrite local lounge state', "if (state.loungeMode && st !== 'lounge') return;" in MOB and "if (state.loungeMode) {\n      clearReconnectTimer();" in MOB)
check('Local lounge stops stale retry and heartbeat timers', "function startLocalLivingLounge() {\n    if (isEmbedded || state.destroyed || state.loungeMode) return;\n    clearReconnectTimer();\n    stopClientHeartbeatAndWatchdog();" in MOB)
check('Lounge entry closes live Host channel and ignores pending Peer open callback', "state.loungeMode = true;\n    // Close an already-open Host data channel" in MOB and "if (state.destroyed || state.roomClosed || state.loungeMode) return;\n        const conn = peer.connect('PARTYGAME_' + targetRoom" in MOB)
check('Small-screen header styles constrain all right-side controls', '@media (max-width: 420px)' in CSS and '.m-head-right { flex: 0 1 auto; min-width: 0; gap: 4px; }' in CSS and '.m-more-btn { width: 64px;' in CSS)
check('Host code is SHA-256 005162 in config and PrivacyGate default', CFG.get('hostLockEnabled') is True and CFG.get('hostPassHashSha256') == expected and expected in PG)
check('Host access gate is only requested for host route', "if (initialRouteInfo.route === 'host')" in MAIN and 'PrivacyGate.requireHostAccess(() => initHost())' in MAIN)

passed=sum(1 for _,ok in checks if ok); failed=len(checks)-passed
print(f'\nSUMMARY: {passed} PASS, {failed} FAIL')
sys.exit(1 if failed else 0)
