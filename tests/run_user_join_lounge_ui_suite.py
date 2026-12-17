#!/usr/bin/env python3
"""Regression checks for Host-required live joining, reconnect safety, QR routing and mobile UI."""
from pathlib import Path
import hashlib, json, re, sys
ROOT = Path(__file__).resolve().parents[1]
def read(p): return (ROOT / p).read_text(encoding='utf-8')
HOST = read('src/ui/host-ui.js')
MOB = read('src/ui/mobile-controller.js')
NET = read('src/network/peer-adapter.js')
CSS = read('src/styles/main.css')
MAIN = read('src/main.js')
PG = read('src/core/privacy-gate.js')
CFG = json.loads(read('site-config.json'))
DIST = read('index.html')
GRADLE = read('android/app/build.gradle')
CONST = read('src/core/constants.js')
checks=[]
def check(name, cond):
    checks.append((name, bool(cond)))
    print(f"[{'PASS' if cond else 'FAIL'}] {name}")

expected = hashlib.sha256(b'005162').hexdigest()
check('QR contains the exact active room code in its query string', "const suffix = '?room=' + encodeURIComponent(roomCode);" in HOST)
check('Direct room query is routed straight to the Player page', "if (room) return { route: 'player', roomCode: room.toUpperCase(), isApk };" in MAIN)
check('The hostless lounge join CTA and launcher shortcut are absent', 'id="mJoinLoungeBtn"' not in MOB and 'joinLivingLoungeFromLauncher' not in HOST and 'function joinLivingLoungeFromLauncher' not in DIST)
check('Legacy local lounge entry is fail-closed and has no callers', "function startLocalLivingLounge() {\n    state.loungeMode = false;" in MOB and len(re.findall(r'(?<!function )startLocalLivingLounge\s*\(', MOB)) == 0 and 'state.loungeMode = true' not in MOB)
check('User join button queues the real join and only starts PeerJS Host discovery', "state.joinPending = true;" in MOB and "if (state.conn && state.conn.open) {\n      sendJoinRequest();" in MOB and "if (!state.connecting) connectPeer();" in MOB)
check('Initial QR auto-join also waits for a live Host without local fallback', 'const wantsAutoJoin = Boolean(window._ptdLauncherPrefill && window._ptdLauncherPrefill.autoJoin);' in MOB and 'connectPeer();' in MOB[MOB.find('const wantsAutoJoin'):MOB.find('const api = {')])
check('User keeps retrying indefinitely with capped exponential delay while waiting for Host', 'state.reconnectAttempts++;' in MOB and 'Math.min(\n      NETWORK_LIMITS.RECONNECT_MAX_MS' in MOB and 'Keep waiting for Host indefinitely' in MOB and 'ลองครั้งที่ ' in MOB)
check('Stale Peer and Connection callbacks are invalidated before a reconnect attempt', 'state.connectionAttemptId += 1;' in MOB and 'if (state.peer) { try { state.peer.destroy(); } catch (e) {} state.peer = null; }' in MOB)
check('Peer signalling and Host data-channel opening both have bounded timeouts', 'state.peerOpenTimer = setTimeout' in MOB and 'state.connOpenTimer = setTimeout' in MOB and '}, 15000);' in MOB)
check('Join acknowledgement timeout restores the Join button and explains Host status', 'state.joinAckTimer = setTimeout' in MOB and 'Host ยังไม่ยืนยันการเข้าห้อง' in MOB and '}, 9000);' in MOB)
check('Host room_closed returns Player to Join screen and automatically waits for Host to reopen', "state.roomClosed = false;\n      state.joined = false;" in MOB and "if (joinScreen) joinScreen.classList.remove('hidden');" in MOB and "scheduleReconnect('Host ปิดห้องแล้ว" in MOB)
check('Join ACK validates room, player identity, session token and active transport', "ack.roomCode !== state.roomCode" in MOB and "typeof ack.playerId !== 'string'" in MOB and "typeof ack.sessionToken !== 'string'" in MOB and "(isEmbedded ? (simConn && simConn.open) : (state.conn && state.conn.open))" in MOB)
check('Host ACK is privately sent on the exact open connection with room and session data', "type: 'join_ack'" in NET and 'roomCode: HOST.roomCode' in NET and 'sessionToken: activeToken' in NET and 'sendPrivateToConnection(conn' in NET)
check('Host reports online only after PeerJS open and retries failed PeerJS loading/opening', "this.setNetworkState('connected', 'ออนไลน์พร้อมรับมือถือสแกนคิวอาร์" in NET and 'scheduleHostLibraryRetry(roomCode' in NET and 'scheduleHostNetworkRetry(roomCode' in NET and '30000' in NET)
check('Host QR explicitly warns while the room is not online', "HOST.networkState !== 'connected'" in HOST and 'ห้องยังไม่พร้อมรับผู้เล่น' in HOST)
check('Mobile narrow header keeps right-side controls inside the viewport', '@media (max-width: 420px)' in CSS and '.m-head-right { flex: 0 1 auto; min-width: 0; gap: 4px; }' in CSS and '.m-more-btn { width: 64px;' in CSS)
check('Host-only access hash matches requested page password 005162', CFG.get('hostLockEnabled') is True and CFG.get('hostPassHashSha256') == expected and expected in PG and 'if (initialRouteInfo.route === \'host\')' in MAIN)
check('Two-screen embedded test mode remains isolated and functional', "if (isEmbedded) {\n    simConn = {" in MOB and 'handleIncomingMessage(simConn.peer, payload, simConn)' in MOB)
check('Generated index includes current version, Host-required flow and no local lounge CTA', "2.5.9-boss-alpha-measured-post-finish" in DIST and 'การเข้าห้องต้องรอ Host เปิดห้องออนไลน์เท่านั้น' in DIST and 'id="mJoinLoungeBtn"' not in DIST)
check('Android build metadata is advanced consistently for this package', 'versionName "2.5.9"' in GRADLE and 'versionCode 37' in GRADLE and "APP_VERSION = '2.5.9-boss-alpha-measured-post-finish'" in CONST)

passed=sum(1 for _,ok in checks if ok); failed=len(checks)-passed
print(f'\nSUMMARY: {passed} PASS, {failed} FAIL')
sys.exit(1 if failed else 0)
