// ============================================================================
// Module: src/network/peer-adapter.js
// Milestone B Hardened Transport:
// - Web Crypto credential generation (no Math.random fallback)
// - Authoritative conn.peer <-> playerId <-> sessionToken binding
// - Fail-closed private unicast (no broadcast fallback for join_ack / personal)
// - Strict per-type schema, payload bounds, roomCode, phase, required roundId
// - Monotonic seq guard, msgId deduplication, transport + player rate limits
// ============================================================================

const _attemptedExternalScripts = new Set();

function loadExternalScriptOnce(url, onSuccess, onFail) {
  if (!url || typeof document === 'undefined' || _attemptedExternalScripts.has(url)) {
    if (typeof onFail === 'function') onFail();
    return false;
  }
  _attemptedExternalScripts.add(url);
  let settled = false;
  const done = (ok) => {
    if (settled) return;
    settled = true;
    if (timerId !== null) { clearTimeout(timerId); timerId = null; }
    if (ok) { if (typeof onSuccess === 'function') onSuccess(); }
    else { _attemptedExternalScripts.delete(url); if (typeof onFail === 'function') onFail(); }
  };
  let timerId = setTimeout(() => done(false), 6000);
  try {
    const s = document.createElement('script');
    s.src = url;
    s.async = true;
    s.onload = () => done(true);
    s.onerror = () => done(false);
    (document.head || document.documentElement).appendChild(s);
    return true;
  } catch (e) {
    done(false);
    return false;
  }
}

const ALLOWED_MSG_TYPES = new Set([
  'join', 'leave', 'ping', 'client_heartbeat', 'request_sync',
  'move', 'jump', 'cheer', 'update_profile',
  'dance_input', 'dance_beat', 'aeiou_hold', 'dash_tap', 'dash_steer', 'dash_move',
  'relic_move', 'relic_dash', 'fj_vote', 'fj_ping_topic', 'trivia_answer', 'chat_msg'
]);

const CONTROL_MSG_TYPES = new Set(['ping', 'client_heartbeat', 'request_sync']);
const STAGE_MSG_TYPES = new Set(['move', 'jump', 'cheer', 'update_profile']);
const GAMEPLAY_MSG_TYPES = new Set(['dance_input', 'dance_beat', 'aeiou_hold', 'dash_tap', 'dash_steer', 'dash_move', 'relic_move', 'relic_dash', 'fj_vote', 'fj_ping_topic', 'trivia_answer']);
const ONE_SHOT_MSG_TYPES = new Set(['join', 'leave', 'jump', 'cheer', 'update_profile', 'dance_input', 'dance_beat', 'dash_tap', 'relic_dash', 'fj_vote', 'fj_ping_topic', 'trivia_answer', 'chat_msg']);
const MSG_ID_PATTERN = /^[A-Za-z0-9_-]{4,64}$/;

function generateSecureHex(byteLen) {
  const cryptoObj = (typeof globalThis !== 'undefined' && globalThis.crypto)
    ? globalThis.crypto
    : ((typeof window !== 'undefined' && window.crypto) ? window.crypto : null);
  if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
    throw new Error('Web Crypto crypto.getRandomValues is required');
  }
  const bytes = new Uint8Array(byteLen);
  cryptoObj.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function generateSecureToken() {
  return 'tok_' + generateSecureHex(NETWORK_LIMITS.SESSION_TOKEN_BYTES);
}

function generateSecurePlayerId() {
  return 'p_' + generateSecureHex(8);
}

function estimatePayloadBytes(rawMsg) {
  try {
    const serialized = JSON.stringify(rawMsg);
    if (typeof serialized !== 'string') return Infinity;
    return serialized.length * 2;
  } catch (e) {
    return Infinity;
  }
}

const RateLimiter = {
  buckets: new Map(),        // transport connKey -> { winStart, count, controlCount, dashTaps, cheers }
  playerBuckets: new Map(),  // authenticated playerId -> { winStart, count, controlCount, dashTaps, cheers }

  _allowInMap(map, key, msgType) {
    const now = performance.now();
    let b = map.get(key);
    if (!b || (now - b.winStart) >= NETWORK_LIMITS.RATE_WINDOW_MS) {
      b = { winStart: now, count: 0, controlCount: 0, dashTaps: 0, cheers: 0, relicDashes: 0, chats: 0 };
      map.set(key, b);
    }
    if (CONTROL_MSG_TYPES.has(msgType)) {
      b.controlCount++;
      return b.controlCount <= NETWORK_LIMITS.MAX_CONTROL_MSGS_PER_SEC;
    }
    b.count++;
    if (b.count > NETWORK_LIMITS.MAX_MSGS_PER_SEC) return false;
    if (msgType === 'dash_tap') {
      b.dashTaps++;
      if (b.dashTaps > NETWORK_LIMITS.MAX_DASH_TAPS_PER_SEC) return false;
    }
    if (msgType === 'cheer') {
      b.cheers++;
      if (b.cheers > NETWORK_LIMITS.MAX_CHEERS_PER_SEC) return false;
    }
    if (msgType === 'relic_dash') {
      b.relicDashes++;
      if (b.relicDashes > NETWORK_LIMITS.MAX_RELIC_DASHES_PER_SEC) return false;
    }
    if (msgType === 'chat_msg') {
      b.chats++;
      if (b.chats > (NETWORK_LIMITS.MAX_CHAT_MSGS_PER_SEC || 3)) return false;
    }
    return true;
  },

  allow(senderId, msgType) {
    return this._allowInMap(this.buckets, String(senderId || 'anon'), msgType);
  },

  allowTransport(connKey, msgType) {
    return this._allowInMap(this.buckets, String(connKey || 'anon'), msgType);
  },

  allowPlayer(playerId, msgType) {
    return this._allowInMap(this.playerBuckets, String(playerId || ''), msgType);
  },

  deleteTransport(connKey) {
    this.buckets.delete(String(connKey || ''));
  },

  clear() {
    this.buckets.clear();
    this.playerBuckets.clear();
  }
};

const SequenceGuard = {
  lastSeqByConn: new Map(), // connKey -> highest accepted seq

  accept(connKey, seq) {
    if (!connKey || !Number.isInteger(seq) || seq < 1) return false;
    const prev = this.lastSeqByConn.get(connKey) || 0;
    if (seq <= prev) return false;
    this.lastSeqByConn.set(connKey, seq);
    return true;
  },

  resetConn(connKey) {
    this.lastSeqByConn.delete(connKey);
  },

  clear() {
    this.lastSeqByConn.clear();
  }
};

const MsgIdDeduper = {
  seen: new Map(), // scopedKey -> timestampMs

  _prune(now) {
    for (const [k, ts] of this.seen.entries()) {
      if ((now - ts) > NETWORK_LIMITS.MSG_ID_TTL_MS) this.seen.delete(k);
    }
    while (this.seen.size > NETWORK_LIMITS.MSG_ID_MAX_ENTRIES) {
      const oldestKey = this.seen.keys().next().value;
      this.seen.delete(oldestKey);
    }
  },

  seenOrRecord(scopeKey, msgId) {
    if (!scopeKey || !msgId) return true;
    const now = Date.now();
    if (this.seen.size >= NETWORK_LIMITS.MSG_ID_MAX_ENTRIES) this._prune(now);
    const key = scopeKey + ':' + msgId;
    const prev = this.seen.get(key);
    if (prev !== undefined && (now - prev) <= NETWORK_LIMITS.MSG_ID_TTL_MS) {
      return true;
    }
    this.seen.set(key, now);
    return false;
  },

  clear() {
    this.seen.clear();
  }
};

function validateIncomingMessage(msg) {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return null;
  if (estimatePayloadBytes(msg) > NETWORK_LIMITS.MAX_PAYLOAD_BYTES) return null;
  if (typeof msg.type !== 'string' || !ALLOWED_MSG_TYPES.has(msg.type)) return null;

  const roomCode = typeof msg.roomCode === 'string' ? msg.roomCode.trim().toUpperCase().slice(0, 16) : '';
  if (!roomCode) return null;
  if (HOST.roomCode && roomCode !== HOST.roomCode) return null;

  const seqNum = Number(msg.seq);
  if (!Number.isInteger(seqNum) || seqNum < 1 || seqNum > Number.MAX_SAFE_INTEGER) return null;

  let msgId = '';
  if (msg.msgId !== undefined && msg.msgId !== null && msg.msgId !== '') {
    if (typeof msg.msgId !== 'string' || msg.msgId.length > NETWORK_LIMITS.MAX_MSG_ID_LEN || !MSG_ID_PATTERN.test(msg.msgId)) {
      return null;
    }
    msgId = msg.msgId;
  }
  if (ONE_SHOT_MSG_TYPES.has(msg.type) && !msgId) return null;

  if (msg.playerId !== undefined && typeof msg.playerId !== 'string') return null;
  if (msg.sessionToken !== undefined && typeof msg.sessionToken !== 'string') return null;
  if (msg.roundId !== undefined && typeof msg.roundId !== 'string') return null;

  const clean = {
    type: msg.type,
    roomCode,
    playerId: typeof msg.playerId === 'string' ? msg.playerId.trim().slice(0, 64) : '',
    sessionToken: typeof msg.sessionToken === 'string' ? msg.sessionToken.trim().slice(0, 128) : '',
    roundId: typeof msg.roundId === 'string' ? msg.roundId.trim().slice(0, 48) : '',
    seq: seqNum,
    msgId
  };

  if (msg.type === 'join' || msg.type === 'update_profile') {
    if (msg.name !== undefined && typeof msg.name !== 'string') return null;
    if (msg.avatarId !== undefined && !Number.isFinite(Number(msg.avatarId))) return null;
    clean.name = sanitizePlayerName(msg.name, 'ผู้เล่น');
    clean.avatarId = normalizeAvatarId(msg.avatarId);
  } else if (msg.type === 'move') {
    if (typeof msg.dx !== 'number' || typeof msg.dy !== 'number') return null;
    if (!Number.isFinite(msg.dx) || !Number.isFinite(msg.dy)) return null;
    clean.dx = Math.max(-1, Math.min(1, msg.dx));
    clean.dy = Math.max(-1, Math.min(1, msg.dy));
  } else if (msg.type === 'dance_input') {
    if (typeof msg.arrow !== 'string') return null;
    if (!ARROWS.some(a => a.key === msg.arrow)) return null;
    clean.arrow = msg.arrow;
  } else if (msg.type === 'dance_beat') {
    if (msg.beatPos !== undefined) {
      if (typeof msg.beatPos !== 'number' || !Number.isFinite(msg.beatPos)) return null;
      clean.beatPos = Math.max(0, Math.min(1, msg.beatPos));
    }
  } else if (msg.type === 'aeiou_hold') {
    if (typeof msg.holding !== 'boolean') return null;
    clean.holding = msg.holding;
  } else if (msg.type === 'dash_steer') {
    if (typeof msg.dirY !== 'number' || !Number.isFinite(msg.dirY)) return null;
    clean.dirY = Math.max(-1, Math.min(1, msg.dirY));
  } else if (msg.type === 'dash_move') {
    if (typeof msg.dx !== 'number' || typeof msg.dy !== 'number') return null;
    if (!Number.isFinite(msg.dx) || !Number.isFinite(msg.dy)) return null;
    clean.dx = Math.max(-1, Math.min(1, msg.dx));
    clean.dy = Math.max(-1, Math.min(1, msg.dy));
  } else if (msg.type === 'relic_move') {
    if (typeof msg.dx !== 'number' || typeof msg.dy !== 'number') return null;
    if (!Number.isFinite(msg.dx) || !Number.isFinite(msg.dy)) return null;
    clean.dx = Math.max(-1, Math.min(1, msg.dx));
    clean.dy = Math.max(-1, Math.min(1, msg.dy));
  } else if (msg.type === 'fj_vote') {
    if (typeof msg.choiceId !== 'string' || typeof msg.reasonId !== 'string') return null;
    const cid = msg.choiceId.trim().slice(0, 16);
    const rid = msg.reasonId.trim().slice(0, 16);
    if (!/^[A-D]$/.test(cid) || !/^R[1-3]$/.test(rid)) return null;
    clean.choiceId = cid;
    clean.reasonId = rid;
  } else if (msg.type === 'trivia_answer') {
    const ci = Number(msg.choiceIdx);
    if (!Number.isInteger(ci) || ci < 0 || ci > 3) return null;
    clean.choiceIdx = ci;
  } else if (msg.type === 'chat_msg') {
    if (typeof msg.text !== 'string') return null;
    const cleanTxt = sanitizeChatText(msg.text);
    if (!cleanTxt) return null;
    clean.text = cleanTxt;
  } else if (msg.type === 'client_heartbeat' || msg.type === 'ping') {
    if (msg.clientTs !== undefined) {
      if (typeof msg.clientTs !== 'number' || !Number.isFinite(msg.clientTs)) return null;
      clean.clientTs = Math.max(0, Math.floor(msg.clientTs));
    }
  }

  return clean;
}

function isActionAllowedInCurrentPhase(msgType) {
  if (STAGE_MSG_TYPES.has(msgType)) return HOST.mode === 'stage';
  if (msgType === 'dance_input' || msgType === 'dance_beat') return HOST.mode === 'dance' && HOST.dance.active && HOST.dance.phase === 'play';
  if (msgType === 'aeiou_hold') return HOST.mode === 'aeiou' && HOST.aeiou.active;
  if (msgType === 'dash_tap' || msgType === 'dash_steer' || msgType === 'dash_move') return HOST.mode === 'dash' && HOST.dash.active && HOST.dash.phase === 'play';
  if (msgType === 'relic_move' || msgType === 'relic_dash') return HOST.mode === 'relic_rush' && HOST.relic.active && HOST.relic.phase === 'play';
  if (msgType === 'trivia_answer') return HOST.mode === 'trivia' && HOST.trivia && HOST.trivia.active && HOST.trivia.phase === 'question';
  if (msgType === 'fj_vote' || msgType === 'fj_ping_topic') return HOST.mode === 'fair_judgment' && HOST.fair.active && HOST.fair.phase === 'deliberate';
  return false;
}

function sendPrivateToConnection(conn, payload) {
  if (!conn || !conn.open || typeof conn.send !== 'function') {
    Diagnostics.recordDrop('private_fail_closed');
    Diagnostics.log('SEC', 'ปิดกั้นการส่งข้อมูลส่วนตัวเมื่อไม่พบการเชื่อมต่อปลายทาง');
    return false;
  }
  Diagnostics.recordOut();
  try {
    conn.send(payload);
    return true;
  } catch (e) {
    Diagnostics.recordDrop('private_fail_closed');
    Diagnostics.log('SEC', 'ส่งข้อมูลส่วนตัวไม่สำเร็จ (fail-closed)');
    return false;
  }
}

const NetworkAdapter = {
  connToPlayerId: new Map(),
  connToToken: new Map(),
  playerIdToConn: new Map(),
  hostHeartbeatTimer: null,
  hostIdRetryTimer: null,
  hostIdRetryCount: 0,
  hostNetworkRetryTimer: null,
  hostPeerOpenTimer: null,
  hostPeerRecoveryTimer: null,
  hostNetworkRetryCount: 0,
  hostAttemptId: 0,

  clearHostNetworkTimers() {
    if (this.hostNetworkRetryTimer !== null) { clearTimeout(this.hostNetworkRetryTimer); this.hostNetworkRetryTimer = null; }
    if (this.hostPeerOpenTimer !== null) { clearTimeout(this.hostPeerOpenTimer); this.hostPeerOpenTimer = null; }
    if (this.hostPeerRecoveryTimer !== null) { clearTimeout(this.hostPeerRecoveryTimer); this.hostPeerRecoveryTimer = null; }
  },

  scheduleHostNetworkRetry(roomCode, reason) {
    if (!HOST.initialized || this.hostNetworkRetryTimer !== null) return;
    this.hostNetworkRetryCount = Math.min(1000000, this.hostNetworkRetryCount + 1);
    const maxAttempts = 8;
    const delay = this.hostNetworkRetryCount <= maxAttempts
      ? Math.min(15000, Math.round(1200 * Math.pow(1.7, this.hostNetworkRetryCount - 1)))
      : 30000;
    this.setNetworkState('reconnecting', 'ช่องทางออนไลน์ขัดข้อง — กำลังเปิดห้อง ' + roomCode + ' ใหม่ (ลองครั้งที่ ' + this.hostNetworkRetryCount + ') ใน ' + Math.ceil(delay / 1000) + ' วินาที');
    Diagnostics.log('HOST_RETRY', String(reason || 'network') + ' attempt=' + this.hostNetworkRetryCount);
    this.hostNetworkRetryTimer = setTimeout(() => {
      this.hostNetworkRetryTimer = null;
      if (!HOST.initialized) return;
      this._openPeer(roomCode);
    }, delay);
  },

  scheduleHostLibraryRetry(roomCode, reason) {
    if (!HOST.initialized || this.hostNetworkRetryTimer !== null) return;
    this.hostNetworkRetryCount = Math.min(1000000, this.hostNetworkRetryCount + 1);
    const delay = this.hostNetworkRetryCount <= 5 ? 5000 * this.hostNetworkRetryCount : 30000;
    this.setNetworkState('reconnecting', 'โหลดระบบออนไลน์ไม่สำเร็จ — จะลองอีกครั้งอัตโนมัติใน ' + Math.ceil(delay / 1000) + ' วินาที');
    Diagnostics.log('HOST_PEERJS_RETRY', String(reason || 'peerjs-load') + ' attempt=' + this.hostNetworkRetryCount);
    this.hostNetworkRetryTimer = setTimeout(() => {
      this.hostNetworkRetryTimer = null;
      if (!HOST.initialized) return;
      if (typeof window.Peer === 'function') {
        this._openPeer(HOST.roomCode || roomCode);
        return;
      }
      const fbUrl = (typeof EXTERNAL_DEPS !== 'undefined' && EXTERNAL_DEPS.peerjs) ? EXTERNAL_DEPS.peerjs.fallback : '';
      if (!fbUrl) { this.scheduleHostLibraryRetry(roomCode, 'peerjs-url-missing'); return; }
      loadExternalScriptOnce(fbUrl, () => {
        if (typeof window.Peer === 'function') this._openPeer(HOST.roomCode || roomCode);
        else this.scheduleHostLibraryRetry(roomCode, 'peerjs-global-missing');
      }, () => this.scheduleHostLibraryRetry(roomCode, 'peerjs-cdn-failed'));
    }, delay);
  },

  clearHostRetryTimer() {
    if (this.hostIdRetryTimer !== null) {
      clearTimeout(this.hostIdRetryTimer);
      this.hostIdRetryTimer = null;
    }
  },

  stopHostHeartbeatLoop() {
    if (this.hostHeartbeatTimer !== null) {
      clearInterval(this.hostHeartbeatTimer);
      this.hostHeartbeatTimer = null;
    }
  },

  startHostHeartbeatLoop() {
    this.stopHostHeartbeatLoop();
    this.hostHeartbeatTimer = setInterval(() => {
      const now = Date.now();
      const hb = {
        type: 'host_heartbeat',
        roomCode: HOST.roomCode,
        hostSessionId: HOST.hostSessionId,
        ts: now,
        mode: HOST.mode,
    climax: (typeof MusicEngine !== 'undefined') ? Boolean(MusicEngine.resolveClimaxForHost()) : false,
        roundId: getCurrentRoundId(),
        partyState: (typeof PartyDirector !== 'undefined') ? PartyDirector.state : 'LOBBY'
      };
      let sentAny = false;
      if (HOST.conns && HOST.conns.size) {
        HOST.conns.forEach(c => {
          if (c && c.open) {
            try { c.send(hb); sentAny = true; } catch (e) {}
          }
        });
      }
      if (HOST.bc) { try { HOST.bc.postMessage(hb); } catch (e) {} }
      if (window.MOBILE_SIM && typeof window.MOBILE_SIM.onHostHeartbeat === 'function') {
        window.MOBILE_SIM.onHostHeartbeat(hb);
      }
      if (sentAny || HOST.networkState === 'connected') {
        Diagnostics.heartbeatsSent++;
        Diagnostics.lastHeartbeatAt = now;
      }

      // Host-side silent-drop detection & 10-minute offline auto-purge for remote players
      let changedRoster = false;
      const expireMs = NETWORK_LIMITS.HOST_PLAYER_OFFLINE_EXPIRE_MS || (10 * 60 * 1000);
      const expiredIds = [];
      HOST.players.forEach(p => {
        if (p.isBot || p.isHost) return;
        if (p.connected) {
          const lastSeen = p.lastSeenAt || 0;
          if (lastSeen > 0 && (now - lastSeen) > NETWORK_LIMITS.HOST_PLAYER_SILENT_TIMEOUT_MS) {
            p.connected = false;
            if (!p.disconnectedAt) p.disconnectedAt = now;
            p.vx = 0; p.vy = 0; p.holding = false; p.dashDirX = 0; p.dashDirY = 0;
            Diagnostics.silentDropCount++;
            Diagnostics.log('SILENT_DROP', p.name + ' ขาดการตอบสนองเกิน 12 วิ (รอเชื่อมใหม่)');
            changedRoster = true;
          }
        } else {
          if (!p.disconnectedAt) p.disconnectedAt = p.lastSeenAt || now;
          if ((now - p.disconnectedAt) >= expireMs) {
            expiredIds.push(p.id);
          }
        }
      });
      if (expiredIds.length > 0) {
        this.purgeExpiredOfflinePlayers(expiredIds);
        changedRoster = true;
      }
      if (changedRoster && typeof renderHostRosterRail === 'function') renderHostRosterRail();
    }, NETWORK_LIMITS.HOST_HEARTBEAT_INTERVAL_MS);
  },

  purgeExpiredOfflinePlayers(expiredIds) {
    if (!Array.isArray(expiredIds) || !expiredIds.length) return;
    expiredIds.forEach(pid => {
      const ep = HOST.players.get(pid);
      if (!ep) return;
      if (ep.sessionToken) {
        HOST.sessionTokens.delete(ep.sessionToken);
        HOST.sessionMeta.delete(ep.sessionToken);
      }
      if (typeof RateLimiter !== 'undefined' && RateLimiter.playerBuckets) {
        RateLimiter.playerBuckets.delete(pid);
      }
      HOST.players.delete(pid);
      Diagnostics.log('OFFLINE_EXPIRE', ep.name + ' ออฟไลน์เกิน 10 นาที — เคลียร์ออกจากระบบแล้ว (ต้องเข้าห้องใหม่)');
    });
    if (typeof HostPersistence !== 'undefined') HostPersistence.save(true);
    if (typeof broadcastHostState === 'function') broadcastHostState();
    if (typeof broadcastLiveFrameNow === 'function') broadcastLiveFrameNow();
  },

  handleHostPeerConflict(roomCode) {
    Diagnostics.peerConflictCount++;
    this.clearHostRetryTimer();
    if (this.hostIdRetryCount < NETWORK_LIMITS.HOST_ID_RETRY_MAX) {
      this.hostIdRetryCount++;
      const attempt = this.hostIdRetryCount;
      const maxAtt = NETWORK_LIMITS.HOST_ID_RETRY_MAX;
      this.setNetworkState('reconnecting', `รหัสห้อง ${roomCode} ยังค้างจากรอบก่อน — กำลังลองเปิดห้องเดิมอีกครั้ง (${attempt}/${maxAtt})...`);
      Diagnostics.log('PEER_CONFLICT', `unavailable-id ห้อง ${roomCode} ลองใหม่ครั้งที่ ${attempt}/${maxAtt}`);
      this.hostIdRetryTimer = setTimeout(() => {
        this.hostIdRetryTimer = null;
        this._openPeer(roomCode);
      }, NETWORK_LIMITS.HOST_ID_RETRY_DELAY_MS);
      return;
    }

    // Exhausted retries -> rotate room code cleanly and notify Host & QR
    this.hostIdRetryCount = 0;
    const oldCode = roomCode;
    const newCode = genRoomCode();
    HOST.roomCode = newCode;
    const rcEl = document.getElementById('roomCodeText');
    const qrEl = document.getElementById('qrRoomCode');
    if (rcEl) rcEl.textContent = newCode;
    if (qrEl) qrEl.textContent = newCode;
    if (typeof HostPersistence !== 'undefined') HostPersistence.save(true);
    const qrModal = document.getElementById('qrModal');
    if (qrModal && qrModal.classList.contains('open') && typeof openQrModal === 'function') {
      openQrModal();
    }
    const msg = `รหัสห้องเดิม (${oldCode}) ยังถูกใช้งานอยู่ — เปลี่ยนเป็นรหัสห้องใหม่ ${newCode} แล้ว กรุณาให้เพื่อนสแกนคิวอาร์ใหม่`;
    this.setNetworkState('connecting', msg);
    if (typeof showAstralToast === 'function') showAstralToast('🔄 เปลี่ยนรหัสห้องใหม่เป็น ' + newCode + ' แล้ว', 4000);
    Diagnostics.log('ROOM_ROTATE', `${oldCode} -> ${newCode} (หลังลองซ้ำครบ ${NETWORK_LIMITS.HOST_ID_RETRY_MAX} ครั้ง)`);
    this._openPeer(newCode);
  },

  setNetworkState(st, logMsg) {
    HOST.networkState = st;
    const dot = document.getElementById('hostStatusDot');
    if (dot) {
      dot.classList.toggle('online', st === 'connected');
      dot.classList.toggle('warn', st === 'connecting' || st === 'reconnecting' || st === 'fallback');
    }
    if (logMsg) setHostLog(logMsg);
    Diagnostics.log('NET', st + (logMsg ? ': ' + logMsg : ''));
  },

  bindConnection(conn, playerId, sessionToken) {
    if (!conn || !conn.peer) return;
    const prevConn = this.playerIdToConn.get(playerId);
    if (prevConn && prevConn.peer && prevConn.peer !== conn.peer) {
      this.connToPlayerId.delete(prevConn.peer);
      this.connToToken.delete(prevConn.peer);
      SequenceGuard.resetConn(prevConn.peer);
      if (!prevConn.isLocalSim && typeof prevConn.close === 'function') {
        try { prevConn.close(); } catch (e) {}
      }
    }
    this.connToPlayerId.set(conn.peer, playerId);
    this.connToToken.set(conn.peer, sessionToken);
    this.playerIdToConn.set(playerId, conn);
  },

  unbindConnection(peerId) {
    if (!peerId) return null;
    const pid = this.connToPlayerId.get(peerId) || null;
    this.connToPlayerId.delete(peerId);
    this.connToToken.delete(peerId);
    SequenceGuard.resetConn(peerId);
    RateLimiter.deleteTransport(peerId);
    if (pid) {
      const current = this.playerIdToConn.get(pid);
      if (current && current.peer === peerId) {
        this.playerIdToConn.delete(pid);
      }
    }
    return pid;
  },

  init(roomCode, preserveSessions = false) {
    this.cleanup(false, !preserveSessions);
    this.hostIdRetryCount = 0;
    this.hostNetworkRetryCount = 0;
    try {
      HOST.hostSessionId = 'hs_' + generateSecureHex(6);
    } catch (e) {
      HOST.hostSessionId = 'hs_' + String(Date.now());
    }
    this.setNetworkState('connecting', 'กำลังเปิดห้อง ' + roomCode + '...');
    this._openBroadcastChannel(roomCode);
    this.startHostHeartbeatLoop();

    if (typeof window.Peer !== 'function') {
      this.setNetworkState('connecting', 'กำลังลองโหลดระบบเชื่อมต่อออนไลน์จากช่องทางสำรอง...');
      const fbUrl = (typeof EXTERNAL_DEPS !== 'undefined' && EXTERNAL_DEPS.peerjs) ? EXTERNAL_DEPS.peerjs.fallback : '';
      loadExternalScriptOnce(fbUrl, () => {
        if (typeof window.Peer === 'function') {
          Diagnostics.log('CDN', 'โหลด PeerJS จากช่องทางสำรองสำเร็จ');
          this._openPeer(HOST.roomCode || roomCode);
        } else {
          this.scheduleHostLibraryRetry(roomCode, 'peerjs-global-missing');
        }
      }, () => {
        Diagnostics.log('CDN', 'ไม่สามารถโหลด PeerJS ได้ (ออฟไลน์หรือถูกบล็อก CDN)');
        this.scheduleHostLibraryRetry(roomCode, 'peerjs-cdn-failed');
      });
      return;
    }
    this._openPeer(roomCode);
  },

  _openBroadcastChannel(roomCode) {
    if (HOST.bc) { try { HOST.bc.close(); } catch (e) {} HOST.bc = null; }
    if ('BroadcastChannel' in window) {
      try {
        HOST.bc = new BroadcastChannel('party_room_' + roomCode);
        HOST.bc.onmessage = (ev) => {
          const data = ev && ev.data;
          if (!data || typeof data !== 'object') return;
          handleIncomingMessage('bc_' + String(data.senderId || 'anon'), data, null);
        };
      } catch (e) { HOST.bc = null; }
    }
  },

  _openPeer(roomCode) {
    this.clearHostNetworkTimers();
    const attemptId = ++this.hostAttemptId;
    if (HOST.peer) { try { HOST.peer.destroy(); } catch (e) {} HOST.peer = null; }
    this._openBroadcastChannel(roomCode);
    try {
      const peer = new Peer('PARTYGAME_' + roomCode, {
        config: { iceServers: NETWORK_LIMITS.ICE_SERVERS }
      });
      HOST.peer = peer;
      this.hostPeerOpenTimer = setTimeout(() => {
        if (HOST.peer !== peer || attemptId !== this.hostAttemptId) return;
        this.hostPeerOpenTimer = null;
        try { peer.destroy(); } catch (e) {}
        if (HOST.peer === peer) HOST.peer = null;
        this.scheduleHostNetworkRetry(roomCode, 'host-open-timeout');
      }, 15000);
      peer.on('open', () => {
        if (HOST.peer !== peer || attemptId !== this.hostAttemptId) return;
        if (this.hostPeerOpenTimer !== null) { clearTimeout(this.hostPeerOpenTimer); this.hostPeerOpenTimer = null; }
        if (this.hostPeerRecoveryTimer !== null) { clearTimeout(this.hostPeerRecoveryTimer); this.hostPeerRecoveryTimer = null; }
        this.hostIdRetryCount = 0;
        this.hostNetworkRetryCount = 0;
        this.clearHostRetryTimer();
        if (this.hostNetworkRetryTimer !== null) { clearTimeout(this.hostNetworkRetryTimer); this.hostNetworkRetryTimer = null; }
        this.setNetworkState('connected', 'ออนไลน์พร้อมรับมือถือสแกนคิวอาร์ (ห้อง ' + roomCode + ')');
        if (typeof HostPersistence !== 'undefined') HostPersistence.save(true);
      });
      peer.on('connection', (conn) => {
        if (HOST.peer !== peer || attemptId !== this.hostAttemptId) { try { conn.close(); } catch (e) {} return; }
        conn.on('open', () => {
          if (HOST.peer !== peer || attemptId !== this.hostAttemptId) { try { conn.close(); } catch (e) {} return; }
          HOST.conns.set(conn.peer, conn);
          Diagnostics.log('PEER', 'เชื่อมต่อใหม่จาก ' + String(conn.peer || '').slice(0, 12));
          sendStateToSingle(conn);
          sendLiveFrameToSingle(conn);
        });
        conn.on('data', (data) => {
          if (HOST.peer !== peer || attemptId !== this.hostAttemptId) return;
          handleIncomingMessage(conn.peer, data, conn);
        });
        conn.on('close', () => this.onConnDrop(conn.peer));
        conn.on('error', () => this.onConnDrop(conn.peer));
      });
      peer.on('disconnected', () => {
        if (HOST.peer !== peer || attemptId !== this.hostAttemptId) return;
        this.setNetworkState('reconnecting', 'สัญญาณเซิร์ฟเวอร์กลางหลุด — กำลังเชื่อมช่องทาง Host กลับ');
        try { if (!peer.destroyed) peer.reconnect(); } catch (e) {}
        if (this.hostPeerRecoveryTimer !== null) clearTimeout(this.hostPeerRecoveryTimer);
        this.hostPeerRecoveryTimer = setTimeout(() => {
          this.hostPeerRecoveryTimer = null;
          if (HOST.peer !== peer || attemptId !== this.hostAttemptId) return;
          if (!peer.disconnected) {
            this.setNetworkState('connected', 'ช่องทาง Host กลับมาออนไลน์แล้ว — พร้อมรับผู้เล่นห้อง ' + roomCode);
            return;
          }
          try { peer.destroy(); } catch (e) {}
          if (HOST.peer === peer) HOST.peer = null;
          this.scheduleHostNetworkRetry(roomCode, 'host-signaling-disconnected');
        }, 9000);
      });
      peer.on('error', (err) => {
        if (HOST.peer !== peer || attemptId !== this.hostAttemptId) return;
        const errType = (err && err.type) ? String(err.type) : 'network';
        if (this.hostPeerOpenTimer !== null) { clearTimeout(this.hostPeerOpenTimer); this.hostPeerOpenTimer = null; }
        if (errType === 'unavailable-id') {
          this.handleHostPeerConflict(roomCode);
          return;
        }
        Diagnostics.log('HOST_PEER_ERROR', errType + (err && err.message ? ': ' + String(err.message).slice(0, 180) : ''));
        try { peer.destroy(); } catch (e) {}
        if (HOST.peer === peer) HOST.peer = null;
        this.scheduleHostNetworkRetry(roomCode, errType);
      });
      peer.on('close', () => {
        if (HOST.peer !== peer || attemptId !== this.hostAttemptId) return;
        if (this.hostPeerOpenTimer !== null) { clearTimeout(this.hostPeerOpenTimer); this.hostPeerOpenTimer = null; }
        HOST.peer = null;
        this.scheduleHostNetworkRetry(roomCode, 'host-peer-closed');
      });
    } catch (e) {
      this.scheduleHostNetworkRetry(roomCode, e && e.message ? e.message : 'host-peer-init');
    }
  },

  onConnDrop(peerId) {
    HOST.conns.delete(peerId);
    const pid = this.unbindConnection(peerId);
    if (pid) {
      const p = HOST.players.get(pid);
      if (p) {
        p.connected = false;
        if (!p.disconnectedAt) p.disconnectedAt = Date.now();
        p.vx = 0; p.vy = 0; p.holding = false; p.dashDirX = 0; p.dashDirY = 0;
        Diagnostics.log('LEAVE', p.name + ' หลุดการเชื่อมต่อ (รอเชื่อมใหม่ไม่เกิน 10 นาที)');
        if (typeof HostPersistence !== 'undefined') HostPersistence.save(true);
        if (typeof renderHostRosterRail === 'function') renderHostRosterRail();
      }
    }
  },

  cleanup(notifyClients = true, clearSessions = true) {
    this.stopHostHeartbeatLoop();
    this.clearHostRetryTimer();
    this.clearHostNetworkTimers();
    this.hostAttemptId += 1;
    if (notifyClients) {
      const closeMsg = {
        type: 'room_closed',
        roomCode: HOST.roomCode,
        hostSessionId: HOST.hostSessionId,
        reason: 'พิธีกรปิดห้องแล้ว'
      };
      if (HOST.conns && HOST.conns.size) {
        HOST.conns.forEach(c => { if (c && c.open) { try { c.send(closeMsg); } catch (e) {} } });
      }
      if (HOST.bc) { try { HOST.bc.postMessage(closeMsg); } catch (e) {} }
    }
    if (HOST.conns && HOST.conns.size) {
      HOST.conns.forEach(c => { try { c.close(); } catch (e) {} });
      HOST.conns.clear();
    }
    if (HOST.peer) { try { HOST.peer.destroy(); } catch (e) {} HOST.peer = null; }
    if (HOST.bc) { try { HOST.bc.close(); } catch (e) {} HOST.bc = null; }
    this.connToPlayerId.clear();
    this.connToToken.clear();
    this.playerIdToConn.clear();
    RateLimiter.clear();
    SequenceGuard.clear();
    MsgIdDeduper.clear();
    if (clearSessions) {
      if (HOST.sessionTokens) HOST.sessionTokens.clear();
      if (HOST.sessionMeta) HOST.sessionMeta.clear();
    }
    HOST.networkState = 'disconnected';
  }
};

function handleIncomingMessage(senderId, rawMsg, conn) {
  Diagnostics.recordIn();
  const transportKey = (conn && conn.peer) ? String(conn.peer) : String(senderId || 'anon');
  const rawType = (rawMsg && typeof rawMsg === 'object' && typeof rawMsg.type === 'string') ? rawMsg.type : 'unknown';

  if (!RateLimiter.allowTransport(transportKey, rawType)) {
    Diagnostics.recordDrop('rate_limit');
    return;
  }

  const msg = validateIncomingMessage(rawMsg);
  if (!msg) {
    Diagnostics.recordDrop('schema');
    return;
  }

  if (msg.type === 'ping') {
    if (!conn || !conn.open) {
      Diagnostics.recordDrop('private_fail_closed');
      return;
    }
    sendPrivateToConnection(conn, { type: 'pong', roomCode: HOST.roomCode, hostSessionId: HOST.hostSessionId, ts: Date.now(), echoTs: msg.clientTs || 0 });
    return;
  }

  if (msg.type === 'request_sync') {
    if (conn && conn.open) {
      sendStateToSingle(conn);
      sendLiveFrameToSingle(conn);
    }
    return;
  }

  if (!conn || !conn.peer || !conn.open) {
    Diagnostics.recordDrop('auth');
    return;
  }

  const connPeer = String(conn.peer);

  if (msg.type === 'join') {
    if (MsgIdDeduper.seenOrRecord('join:' + connPeer, msg.msgId)) {
      Diagnostics.recordDrop('duplicate_msg');
      return;
    }
    if (!SequenceGuard.accept(connPeer, msg.seq)) {
      Diagnostics.recordDrop('replay_seq');
      return;
    }

    const now = Date.now();
    let p = null;
    let activeToken = '';
    let reconnected = false;

    if (msg.sessionToken && HOST.sessionTokens.has(msg.sessionToken)) {
      const meta = HOST.sessionMeta.get(msg.sessionToken);
      const tokenPid = HOST.sessionTokens.get(msg.sessionToken);
      if (meta && meta.expiresAt > now && tokenPid && tokenPid !== HOST_PLAYER_ID) {
        if (msg.playerId && msg.playerId !== tokenPid) {
          Diagnostics.recordDrop('auth');
          Diagnostics.log('SEC', 'ปฏิเสธการเชื่อมใหม่: รหัสผู้เล่นไม่ตรงกับรหัสเซสชัน');
          return;
        }
        const candidate = HOST.players.get(tokenPid);
        if (candidate && !candidate.isHost && !candidate.isBot) {
          p = candidate;
          activeToken = msg.sessionToken;
          reconnected = true;
          p.connected = true;
          p.disconnectedAt = 0;
          p.lastSeenAt = now;
          p.name = sanitizePlayerName(msg.name, p.name);
          p.avatarId = normalizeAvatarId(msg.avatarId);
          p.mascotId = MascotRegistry.getByAvatarId(p.avatarId).mascotId;
          meta.expiresAt = now + NETWORK_LIMITS.SESSION_TOKEN_TTL_MS;
          meta.connPeer = connPeer;
          Diagnostics.reconnectCount++;
          Diagnostics.log('RECONNECT', p.name + ' กลับเข้าห้องเดิมสำเร็จ');
        }
      } else if (meta && meta.expiresAt <= now) {
        HOST.sessionTokens.delete(msg.sessionToken);
        HOST.sessionMeta.delete(msg.sessionToken);
      }
    }

    if (!p) {
      let newPid = '';
      try {
        newPid = generateSecurePlayerId();
        activeToken = generateSecureToken();
      } catch (e) {
        Diagnostics.recordDrop('auth');
        Diagnostics.log('SEC', 'ไม่สามารถสร้างรหัสเซสชันแบบปลอดภัยได้ (Web Crypto ไม่พร้อมใช้งาน)');
        return;
      }

      p = createPlayer(newPid, msg.name, msg.avatarId, false);
      p.sessionToken = activeToken;
      p.connected = true;
      p.disconnectedAt = 0;
      p.lastSeenAt = now;
      HOST.sessionTokens.set(activeToken, p.id);
      HOST.sessionMeta.set(activeToken, {
        playerId: p.id,
        issuedAt: now,
        expiresAt: now + NETWORK_LIMITS.SESSION_TOKEN_TTL_MS,
        connPeer
      });

      if (isAnyMinigameRunning()) {
        p.spectating = true;
        p.alive = false;
        p.finished = true;
        Diagnostics.lateJoinCount++;
        Diagnostics.log('LATE_JOIN', p.name + ' เข้ากลางรอบ — ชมภาพสดและรอเข้ารอบถัดไป');
      } else {
        if (HOST.mode === 'dance') layoutDanceStage();
        if (HOST.mode === 'aeiou') { p.x = 0.08 + Math.random() * 0.05; p.alive = true; p.finished = false; }
        if (HOST.mode === 'dash') { p.x = 0.07 + Math.random() * 0.04; p.y = 0.34 + Math.random() * 0.5; p.alive = true; p.finished = false; }
        if (HOST.mode === 'relic_rush') { p.x = 0.35 + Math.random() * 0.3; p.y = 0.40 + Math.random() * 0.32; p.alive = true; p.finished = false; }
        Diagnostics.log('JOIN', p.name + ' เข้าห้อง');
      }
    }

    NetworkAdapter.bindConnection(conn, p.id, activeToken);

    const ackOk = sendPrivateToConnection(conn, {
      type: 'join_ack',
      roomCode: HOST.roomCode,
      hostSessionId: HOST.hostSessionId,
      playerId: p.id,
      sessionToken: activeToken,
      reconnected,
      spectating: Boolean(p.spectating),
      score: p.score || 0,
      partyScore: p.partyScore || 0,
      relicNormal: p.relicNormal || 0,
      relicRare: p.relicRare || 0,
      roundId: getCurrentRoundId()
    });
    if (!ackOk) {
      NetworkAdapter.unbindConnection(connPeer);
      return;
    }

    if (reconnected && !p.spectating) {
      if (HOST.mode === 'fair_judgment' && HOST.fair.active && typeof sendFairClueToPlayer === 'function') {
        sendFairClueToPlayer(p);
      } else if (HOST.mode === 'relic_rush' && HOST.relic.active && typeof sendRelicCarryFeedback === 'function') {
        sendRelicCarryFeedback(p);
      } else if (HOST.mode === 'dance' && HOST.dance.active) {
        const dst = HOST.dance.playerState.get(p.id);
        if (dst) sendPlayerPersonal(p, { danceProgress: dst.progress, danceResults: Array.isArray(dst.results) ? dst.results.slice() : [], danceResult: dst.done ? 'ok' : (dst.failed ? 'timeout' : (dst.awaitingBeat ? 'beat_ready' : 'step')) });
      }
    }

    if (typeof HostPersistence !== 'undefined') HostPersistence.save(true);
    if (typeof renderHostRosterRail === 'function') renderHostRosterRail();
    broadcastHostState();
    broadcastLiveFrameNow();
    return;
  }

  const boundPid = NetworkAdapter.connToPlayerId.get(connPeer);
  const boundToken = NetworkAdapter.connToToken.get(connPeer);
  if (!boundPid || !boundToken) {
    Diagnostics.recordDrop('auth');
    return;
  }

  if (!msg.sessionToken || msg.sessionToken !== boundToken || HOST.sessionTokens.get(msg.sessionToken) !== boundPid) {
    Diagnostics.recordDrop('auth');
    return;
  }

  const meta = HOST.sessionMeta.get(boundToken);
  if (!meta || meta.expiresAt <= Date.now()) {
    Diagnostics.recordDrop('auth');
    return;
  }

  if (msg.playerId && msg.playerId !== boundPid) {
    Diagnostics.recordDrop('auth');
    return;
  }

  if (!SequenceGuard.accept(connPeer, msg.seq)) {
    Diagnostics.recordDrop('replay_seq');
    return;
  }

  if (ONE_SHOT_MSG_TYPES.has(msg.type) && MsgIdDeduper.seenOrRecord(boundPid, msg.msgId)) {
    Diagnostics.recordDrop('duplicate_msg');
    return;
  }

  if (!RateLimiter.allowPlayer(boundPid, msg.type)) {
    Diagnostics.recordDrop('rate_limit');
    return;
  }

  const p = HOST.players.get(boundPid);
  if (!p || p.isHost) {
    Diagnostics.recordDrop('auth');
    return;
  }

  if (msg.type === 'client_heartbeat') {
    const wasOffline = !p.connected;
    p.lastSeenAt = Date.now();
    p.connected = true;
    p.disconnectedAt = 0;
    Diagnostics.heartbeatsIn++;
    sendPrivateToConnection(conn, {
      type: 'pong',
      roomCode: HOST.roomCode,
      hostSessionId: HOST.hostSessionId,
      ts: Date.now(),
      echoTs: msg.clientTs || 0
    });
    if (wasOffline && typeof renderHostRosterRail === 'function') renderHostRosterRail();
    return;
  }

  if (msg.type === 'chat_msg') {
    p.lastSeenAt = Date.now();
    p.connected = true;
    p.disconnectedAt = 0;
    showPlayerChatBubble(p, msg.text);
    return;
  }

  if (msg.type === 'update_profile') {
    if (HOST.mode !== 'stage') return;
    p.lastSeenAt = Date.now();
    p.connected = true;
    p.disconnectedAt = 0;
    if (msg.name) p.name = sanitizePlayerName(msg.name, p.name);
    if (Number.isFinite(Number(msg.avatarId))) {
      p.avatarId = normalizeAvatarId(msg.avatarId);
      p.mascotId = MascotRegistry.getByAvatarId(p.avatarId).mascotId;
    }
    if (typeof renderHostRosterRail === 'function') renderHostRosterRail();
    if (typeof HostPersistence !== 'undefined') HostPersistence.save(true);
    broadcastLiveFrameNow();
    sendPlayerPersonal(p, { profileUpdated: true, name: p.name, avatarId: p.avatarId });
    return;
  }

  if (msg.type === 'leave') {
    p.connected = false;
    if (!p.disconnectedAt) p.disconnectedAt = Date.now();
    p.vx = 0; p.vy = 0; p.holding = false; p.dashDirX = 0; p.dashDirY = 0;
    NetworkAdapter.unbindConnection(connPeer);
    Diagnostics.log('LEAVE', p.name + ' ออกจากห้อง');
    broadcastLiveFrameNow();
    return;
  }

  if (PartyDirector.isInputLocked()) return;
  if (p.spectating) return;

  if (!isActionAllowedInCurrentPhase(msg.type)) {
    Diagnostics.recordDrop('phase');
    return;
  }

  if (GAMEPLAY_MSG_TYPES.has(msg.type)) {
    const activeRid = getCurrentRoundId();
    if (!msg.roundId) {
      Diagnostics.recordDrop('missing_round');
      return;
    }
    if (msg.roundId !== activeRid) {
      Diagnostics.recordDrop('stale_round');
      return;
    }
  }

  p.lastSeenAt = Date.now();
  p.connected = true;
  p.disconnectedAt = 0;

  const adapter = GameRegistry.get(HOST.mode);
  if (adapter && typeof adapter.handleInput === 'function') adapter.handleInput(p, msg);
}

function broadcastHostState() {
  const payload = buildStatePayload();
  Diagnostics.recordOut();
  HOST.conns.forEach(conn => { if (conn && conn.open) { try { conn.send(payload); } catch (e) {} } });
  if (HOST.bc) { try { HOST.bc.postMessage(payload); } catch (e) {} }
  if (window.MOBILE_SIM) window.MOBILE_SIM.onHostState(payload);
}

function sendStateToSingle(conn) {
  if (conn && conn.open) {
    Diagnostics.recordOut();
    try { conn.send(buildStatePayload()); } catch (e) {}
  }
}

function sendLiveFrameToSingle(conn) {
  if (conn && conn.open) {
    Diagnostics.recordOut();
    try { conn.send(buildLiveFramePayload()); } catch (e) {}
  }
}

function sendPlayerPersonal(p, extra = {}) {
  if (!p || !p.id) return false;
  const conn = NetworkAdapter.playerIdToConn.get(p.id);
  const payload = {
    type: 'player_feedback',
    roomCode: HOST.roomCode,
    playerId: p.id,
    score: p.score,
    partyScore: p.partyScore || 0,
    combo: p.combo,
    alive: p.alive,
    finished: p.finished,
    spectating: Boolean(p.spectating),
    roundId: getCurrentRoundId(),
    ...extra
  };
  return sendPrivateToConnection(conn, payload);
}

function q3(n) { return Math.round((Number(n) || 0) * 1000) / 1000; }

function buildLiveFramePayload() {
  const mode = HOST.mode;
  const players = [];
  HOST.players.forEach(p => {
    if (p.spectating) return;
    players.push([
      p.id, p.name, p.avatarId,
      q3(p.x), q3(p.y), q3(p.jumpZ),
      p.facing < 0 ? -1 : 1,
      q3(p.animPhase), p.pose || 'idle',
      p.alive ? 1 : 0, p.finished ? 1 : 0,
      q3(p.stunTimer), q3(p.fallingTimer), q3(p.flyAngle),
      p.score || 0, p.partyScore || 0,
      p.isHost ? 1 : 0, p.isBot ? 1 : 0, p.botSkill || '',
      p.holding ? 1 : 0,
      p.relicNormal || 0, p.relicRare || 0, (p.relicDashTimer || 0) > 0 ? 1 : 0
    ]);
  });

  const chats = [];
  HOST.players.forEach(pl => {
    if (pl.chatText && pl.chatTimer > 0) chats.push([pl.id, pl.chatText]);
  });

  const popups = HOST.popups.slice(-10).map(pop => [
    q3(pop.x), q3(pop.y), pop.text, pop.color, q3(pop.life)
  ]);

  let overlayText = '';
  let overlaySub = '';
  if (PartyDirector.paused) {
    overlayText = '⏸ พักเกมชั่วคราว';
    overlaySub = 'รอพิธีกรกดเล่นต่อ';
  } else if (PartyDirector.isActive()) {
    const st = PartyDirector.state;
    const item = PartyDirector.getCurrentItem();
    const meta = item ? GAME_CATALOG[item.key] : null;
    if (st === 'READY_CHECK') { overlayText = '🚀 เตรียมพร้อมปาร์ตี้!'; overlaySub = `กำลังเริ่มใน ${Math.max(0, Math.ceil(PartyDirector.stateTimer))} วิ`; }
    else if (st === 'COUNTDOWN') { overlayText = String(Math.max(1, Math.ceil(PartyDirector.stateTimer))); overlaySub = meta ? `${meta.icon} ${meta.title}` : ''; }
    else if (st === 'GAME_INTRO') { overlayText = meta ? `${meta.icon} ${meta.title}` : 'เริ่มเลย!'; overlaySub = meta ? meta.desc : ''; }
    else if (st === 'ROUND_RESULTS') { overlayText = '🏆 จบเกมนี้แล้ว!'; overlaySub = 'สรุปคะแนนบนจอใหญ่'; }
    else if (st === 'INTERMISSION') { overlayText = '✨ เตรียมลุยเกมถัดไป!'; overlaySub = meta ? `${meta.icon} ${meta.title}` : ''; }
    else if (st === 'FINAL_RESULTS') { overlayText = '🎉 จบปาร์ตี้ครบทุกเกม!'; overlaySub = 'ดูแชมป์บนจอใหญ่'; }
  }

  const usePartyPts = PartyDirector.isActive() && ScoringService.history.length > 0;
  const rankedAll = Array.from(HOST.players.values()).slice().sort((a, b) => ScoringService.comparePlayers(a, b, usePartyPts));
  const top3 = rankedAll.slice(0, 3).map(pl => [pl.id, pl.name, usePartyPts ? (pl.partyScore || 0) : (pl.score || 0), pl.avatarId]);
  const rankIds = rankedAll.map(pl => pl.id);

  const frame = {
    type: 'live_frame',
    top3,
    rankIds,
    mode,
    roundId: getCurrentRoundId(),
    t: q3(HOST.time),
    partyActive: PartyDirector.isActive(),
    partyState: PartyDirector.state,
    partyPaused: PartyDirector.paused,
    practice: Boolean(HOST.practiceRound),
    climax: (typeof MusicEngine !== 'undefined') ? Boolean(MusicEngine.resolveClimaxForHost()) : false,
    overlayText,
    overlaySub,
    players,
    popups,
    chats,
    lastChat: (HOST.lastChatBanner && HOST.lastChatBanner.timer > 0) ? [HOST.lastChatBanner.sender, HOST.lastChatBanner.text] : null
  };

  if (mode === 'dance') {
    const d = HOST.dance;
    frame.dance = {
      active: d.active, phase: d.phase, round: d.round, totalRounds: d.totalRounds,
      seq: d.seq.slice(),
      timerFrac: (d.phase === 'play' && d.roundDuration > 0) ? q3(Math.max(0, d.timer / d.roundDuration)) : 0,
      beatPos: q3(d.beatPos || 0),
      beatPeriod: q3(d.beatPeriod || 1.5),
      beatTarget: q3(d.beatTarget || 0.78)
    };
  } else if (mode === 'aeiou') {
    const a = HOST.aeiou;
    frame.aeiou = {
      active: a.active, monsterKey: a.monsterKey, phase: a.phase,
      bossQueueIdx: a.bossQueueIdx || 0,
      bossQueueLen: (a.bossQueue && a.bossQueue.length) ? a.bossQueue.length : 1,
      beamX: q3(a.beamX), beam2X: q3(a.beam2X || 0.25),
      windGust: Boolean(a.windGust), shock: (a.shockTimer || 0) > 0 ? 1 : 0,
      enraged: Boolean(a.enraged),
      hazards: (a.hazards || []).map(hz => [q3(hz.x), q3(hz.y), q3(hz.r), hz.kind === 'frost' ? 1 : 0]),
      totalTime: Math.max(0, Math.ceil(a.totalTime))
    };
  } else if (mode === 'dash') {
    const d = HOST.dash;
    const sid = d.stageId || 1;
    const dashData = {
      active: d.active, stageId: sid, queueIdx: d.queueIdx, queueLen: d.stageQueue.length,
      nextStageId: Number(d.stageQueue[d.queueIdx + 1]) || 0,
      phase: d.phase, timer: Math.max(0, Math.ceil(d.timer)), windPhase: d.windPhase
    };
    if (sid === 1) {
      dashData.tiles = d.tiles.map(t => [q3(t.x), q3(t.y), q3(t.w), q3(t.h), t.state === 'broken' ? 2 : (t.state === 'shaking' ? 1 : 0)]);
    } else if (sid === 2) {
      dashData.shelters = d.shelters.map(s => [q3(s.x), q3(s.y), q3(s.r)]);
    } else if (sid === 3) {
      dashData.iceBlocks = d.iceBlocks.map(ob => [q3(ob.x), q3(ob.y), q3(ob.r), ob.kind]);
    } else if (sid === 4) {
      dashData.boulders = d.boulders.map(b => [q3(b.x), q3(b.y), q3(b.r), q3(b.rot)]);
      dashData.bombs = d.bombs.map(bm => [q3(bm.x), q3(bm.y), q3(bm.r), q3(bm.fuse), bm.exploded ? 1 : 0, q3(bm.boomLife)]);
    } else if (sid === 5) {
      dashData.conveyors = (d.conveyors || []).map(cv => [q3(cv.y), q3(cv.h), q3(cv.vx)]);
      dashData.gears = (d.gears || []).map(g => [q3(g.x), q3(g.y), q3(g.r), q3(g.rot)]);
    } else if (sid === 6) {
      dashData.quicksands = (d.quicksands || []).map(qs => [q3(qs.x), q3(qs.y), q3(qs.r)]);
    } else if (sid === 7) {
      dashData.lasers = (d.lasers || []).map(ls => [q3(ls.x), q3(ls.y1), q3(ls.y2), ls.state === 'on' ? 2 : (ls.state === 'warn' ? 1 : 0)]);
    } else if (sid === 8) {
      dashData.meteors = (d.meteors || []).map(mt => [q3(mt.x), q3(mt.y), q3(mt.r), q3(mt.vx), q3(mt.vy)]);
    }
    frame.dash = dashData;
  } else if (mode === 'relic_rush') {
    const r = HOST.relic;
    frame.relic = {
      active: r.active,
      phase: r.phase,
      timer: Math.max(0, Math.ceil(r.timer)),
      climax: Boolean(r.climaxTriggered),
      portals: r.portals.map(pt => [q3(pt.x), q3(pt.y), q3(pt.rad), pt.label]),
      crystals: r.crystals.map(c => [q3(c.x), q3(c.y), c.kind === 'rare' ? 1 : 0, c.pickupDelay > 0 ? 1 : 0]),
      guardians: r.guardians.map(g => [q3(g.x), q3(g.y), q3(g.r)])
    };
  } else if (mode === 'trivia') {
    const tr = HOST.trivia;
    const q = (tr.deck && tr.deck[tr.qIndex]) ? tr.deck[tr.qIndex] : null;
    frame.trivia = {
      active: Boolean(tr.active), phase: tr.phase || 'idle', qIndex: tr.qIndex || 0,
      total: tr.deck ? tr.deck.length : 10, timer: Math.max(0, Math.ceil(tr.timer || 0)),
      revealMsg: tr.revealMsg || '',
      question: q ? { num: q.num, cat: q.cat, diff: q.diff, q: q.q, choices: q.choices, answerIdx: tr.phase === 'reveal' ? q.answerIdx : -1 } : null
    };
  } else if (mode === 'fair_judgment') {
    const f = HOST.fair;
    frame.fair = {
      active: f.active,
      phase: f.phase,
      timer: Math.max(0, Math.ceil(f.timer)),
      votedCount: f.votes.size,
      totalVoters: Array.from(HOST.players.values()).filter(pl => !pl.spectating).length
    };
  }

  return frame;
}

function broadcastLiveFrameNow() {
  const hasClients = (HOST.conns && HOST.conns.size > 0) || Boolean(HOST.bc) || Boolean(window.MOBILE_SIM);
  if (!hasClients) return;
  const payload = buildLiveFramePayload();
  Diagnostics.recordOut();
  HOST.conns.forEach(conn => {
    if (!conn || !conn.open) return;
    // Drop stale live_frame if WebRTC send buffer is congested to keep latency zero-queue real-time
    if (conn.dataChannel && typeof conn.dataChannel.bufferedAmount === 'number' && conn.dataChannel.bufferedAmount > 65536) {
      return;
    }
    try { conn.send(payload); } catch (e) {}
  });
  if (HOST.bc) { try { HOST.bc.postMessage(payload); } catch (e) {} }
  if (window.MOBILE_SIM && typeof window.MOBILE_SIM.onLiveFrame === 'function') {
    window.MOBILE_SIM.onLiveFrame(payload);
  }
}

function broadcastLiveFrameTick(dt) {
  HOST.liveBroadcastAccum += dt;
  if (HOST.liveBroadcastAccum < 0.05) return;
  HOST.liveBroadcastAccum = 0;
  broadcastLiveFrameNow();
}

function buildStatePayload() {
  const m = MONSTERS[HOST.aeiou.monsterKey] || MONSTERS.cat;
  const ds = DASH_STAGES[(HOST.dash.stageId || 1) - 1] || DASH_STAGES[0];
  return {
    type: 'host_state',
    roomCode: HOST.roomCode,
    hostSessionId: HOST.hostSessionId,
    mode: HOST.mode,
    roundId: getCurrentRoundId(),
    practice: Boolean(HOST.practiceRound),
    party: {
      active: PartyDirector.isActive(),
      state: PartyDirector.state,
      paused: PartyDirector.paused
    },
    dance: {
      active: HOST.dance.active, phase: HOST.dance.phase,
      round: HOST.dance.round, totalRounds: HOST.dance.totalRounds,
      seqLen: HOST.dance.seq.length, seq: HOST.dance.seq.slice()
    },
    aeiou: {
      active: HOST.aeiou.active, phase: HOST.aeiou.phase,
      monsterKey: HOST.aeiou.monsterKey, monsterName: m.name, monsterEmoji: m.emoji,
      bossQueueIdx: HOST.aeiou.bossQueueIdx || 0,
      bossQueueLen: (HOST.aeiou.bossQueue && HOST.aeiou.bossQueue.length) ? HOST.aeiou.bossQueue.length : 1
    },
    dash: {
      active: HOST.dash.active, phase: HOST.dash.phase,
      stageId: ds.id, stageTitle: ds.title, stageTip: ds.tip,
      nextStageId: Number(HOST.dash.stageQueue[HOST.dash.queueIdx + 1]) || 0
    },
    relic: {
      active: HOST.relic.active,
      phase: HOST.relic.phase,
      timer: Math.max(0, Math.ceil(HOST.relic.timer)),
      duration: HOST.relic.duration
    },
    trivia: (function(){
      const tr = HOST.trivia || {};
      const q = (tr.deck && tr.deck[tr.qIndex]) ? tr.deck[tr.qIndex] : null;
      return {
        active: Boolean(tr.active), phase: tr.phase || 'idle', qIndex: tr.qIndex || 0,
        total: tr.deck ? tr.deck.length : 10, timer: Math.max(0, Math.ceil(tr.timer || 0)),
        category: tr.category || 'all', revealMsg: tr.revealMsg || '',
        question: q ? { num: q.num, cat: q.cat, diff: q.diff, q: q.q, choices: q.choices, answerIdx: tr.phase === 'reveal' ? q.answerIdx : -1 } : null
      };
    })(),
    fair: (typeof getFairPublicSnapshot === 'function') ? getFairPublicSnapshot() : null
  };
}
