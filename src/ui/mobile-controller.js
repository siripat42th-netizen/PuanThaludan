// ============================================================================
// Module: src/ui/mobile-controller.js
// Astral Carnival Mobile Controller (v0.8.0):
// - Preserves Milestone B security (private connection, Web Crypto msgId, seq, roundId)
// - Truthful network status, pending join acknowledgement, manual room-code fallback
// - 110-Character data-driven picker with search & Astral preview card
// - Optional haptic micro-feedback, safe leave guard, safe-area & landscape split
// ============================================================================

function mountMobileController(container, targetRoom, isEmbedded = false) {
  const storageKey = 'ptd_session_' + targetRoom + (isEmbedded ? '_sim' : '');
  const offlineExpireMs = (typeof NETWORK_LIMITS !== 'undefined' && NETWORK_LIMITS.HOST_PLAYER_OFFLINE_EXPIRE_MS) || (10 * 60 * 1000);
  let savedSession = null;
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      const savedAt = Number(parsed && parsed.savedAt) || 0;
      if (savedAt > 0 && (Date.now() - savedAt) >= offlineExpireMs) {
        localStorage.removeItem(storageKey);
      } else {
        savedSession = parsed;
      }
    }
  } catch (e) {}

  const playerId = (savedSession && savedSession.playerId)
    ? String(savedSession.playerId)
    : '';
  const sessionToken = (savedSession && savedSession.sessionToken)
    ? String(savedSession.sessionToken)
    : '';

  function createClientMsgId() {
    return 'm_' + generateSecureHex(8);
  }

  let simConn = null;
  if (isEmbedded) {
    simConn = {
      peer: 'sim_' + generateSecureHex(6),
      open: true,
      isLocalSim: true,
      send(data) { handleServerData(data); }
    };
  }

  const state = {
    playerId, sessionToken, roomCode: targetRoom, joined: false, joinPending: false,
    name: (window._ptdLauncherPrefill && window._ptdLauncherPrefill.name)
      ? window._ptdLauncherPrefill.name
      : ((savedSession && savedSession.name) ? String(savedSession.name).slice(0, 10) : (isEmbedded ? 'คุณทดสอบ' : '')),
    avatarId: (window._ptdLauncherPrefill && Number.isFinite(Number(window._ptdLauncherPrefill.avatarId)))
      ? normalizeAvatarId(window._ptdLauncherPrefill.avatarId)
      : ((savedSession && Number.isFinite(Number(savedSession.avatarId))) ? normalizeAvatarId(savedSession.avatarId) : 48),
    heroFilter: 'ALL',
    heroSearch: '',
    score: 0, partyScore: 0, mode: 'stage', alive: true, finished: false, spectating: false,
    currentRoundId: '', seq: 0,
    danceSeqLen: 5, danceRound: 1, danceProg: 0, danceResults: [], danceAwaitingBeat: false, danceLocked: false, danceFailed: false, danceFailIdx: -1, danceFailAt: 0, danceBeatPos: 0.08, danceBeatPeriod: 1.5, danceBeatLockedPos: -1, danceBeatGrade: '', danceLastRoundKey: '', lastDanceBtnEl: null, triviaQIdx: 0,
    aeiouPhase: 'green', holding: false,
    dashStageId: 1,
    dashPreparedAssetStages: new Set(),
    relicNormal: 0, relicRare: 0, relicDashCdUntil: 0,
    fairData: null, fairPickChoice: '', fairPickReason: '', fairLocked: false, fairPinged: false, fairReveal: null,
    triviaData: null, triviaPicked: -1, triviaLastQKey: '', top3: [], myRank: 0,
    dashTitle: 'ด่าน 1: สะพานไม้ผุ', dashTip: 'ลากจอยสติ๊กบังคับตัวละครหลบสิ่งกีดขวาง!',
    partyState: 'LOBBY', partyPaused: false, practiceRound: false,
    liveExpanded: true,
    mobaMode: false,
    mobaChatOpen: false,
    mobaEmojiOpen: false,
    localMoveX: 0,
    localMoveY: 0,
    lastSentMoveX: 0,
    lastSentMoveY: 0,
    lowFx: false,
    lowFpsAccumMs: 0,
    lastRafTs: 0,
    loungeMode: false,
    loungeConn: null,
    hostOfflineSince: 0,
    loungePracticeUnlocked: false,
    loungePracticeMenuOpen: false,
    loungeTickTimer: null,
    loungeProbeTimer: null,
    loungeFallbackTimer: null,
    loungePracticeRunning: false,
    lastChatTickerText: '',
    mobileMusicOn: !isEmbedded,
    mobileSfxOn: !isEmbedded,
    climaxMode: false,
    hapticOn: (function(){ try { return localStorage.getItem('ptd_haptic') !== '0'; } catch(e){ return true; } })(),
    leaveArmedUntil: 0,
    netState: isEmbedded ? 'connected' : 'connecting',
    roomClosed: false,
    hostSessionId: '',
    lastHostSeenAt: Date.now(),
    rttMs: null,
    reconnectAttempts: 0,
    reconnectTimer: null,
    heartbeatTimer: null,
    watchdogTimer: null,
    peer: null, conn: null, bc: null,
    liveWorld: null,
    smoothPlayers: new Map(),
    liveRafId: null,
    destroyed: false
  };

  function pulseHaptic(pattern) {
    if (!state.hapticOn || HOST.reducedMotion) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(pattern); } catch (e) {}
    }
  }

  function playUserSfx(kind) {
    if (isEmbedded || !state.mobileSfxOn || !Sound.enabled) return;
    Sound.ensure();
    if (kind === 'hit') Sound.playHit();
    else if (kind === 'perfect') Sound.playPerfect();
    else if (kind === 'miss') Sound.playMiss();
    else if (kind === 'warn') Sound.playWarn();
    else if (kind === 'blast') Sound.playBlast();
    else if (kind === 'win') Sound.playWin();
    else if (kind === 'jump') Sound.tone(480, 0.09, 'triangle', 0.13);
    else if (kind === 'tap') Sound.tone(360, 0.05, 'triangle', 0.09);
    else if (kind === 'dash') Sound.tone(560, 0.10, 'triangle', 0.13);
  }

  function persistSession() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        playerId: state.playerId,
        sessionToken: state.sessionToken,
        name: state.name,
        avatarId: state.avatarId,
        savedAt: Date.now()
      }));
    } catch (e) {}
  }

  function clearExpiredSessionToJoin(msgText) {
    try { localStorage.removeItem(storageKey); } catch (e) {}
    state.playerId = '';
    state.sessionToken = '';
    state.joined = false;
    state.joinPending = false;
    state.offlineSinceAt = 0;
    stopClientHeartbeatAndWatchdog();
    clearReconnectTimer();
    if (state.mobaMode) setMobaMode(false, true);
    const jScr = q('#mJoinScreen');
    const cScr = q('#mCtrlScreen');
    if (jScr) jScr.classList.remove('hidden');
    if (cScr) cScr.classList.add('hidden');
    setMobileNetState('failed', msgText || 'ออฟไลน์เกิน 10 นาที ระบบเคลียร์ตัวละครออกแล้ว กรุณาเข้าห้องใหม่');
  }

  function clearReconnectTimer() {
    if (state.reconnectTimer !== null) {
      clearTimeout(state.reconnectTimer);
      state.reconnectTimer = null;
    }
  }

  function stopClientHeartbeatAndWatchdog() {
    if (state.heartbeatTimer !== null) {
      clearInterval(state.heartbeatTimer);
      state.heartbeatTimer = null;
    }
    if (state.watchdogTimer !== null) {
      clearInterval(state.watchdogTimer);
      state.watchdogTimer = null;
    }
  }

  function startClientHeartbeatAndWatchdog() {
    if (isEmbedded || state.destroyed || state.roomClosed) return;
    stopClientHeartbeatAndWatchdog();
    state.lastHostSeenAt = Date.now();
    state.heartbeatTimer = setInterval(() => {
      if (state.destroyed || state.roomClosed) { stopClientHeartbeatAndWatchdog(); return; }
      if (state.conn && state.conn.open) {
        state.offlineSinceAt = 0;
        if (state.joined && state.sessionToken) {
          sendToHost({ type: 'client_heartbeat', clientTs: Date.now() });
          persistSession();
        } else {
          sendToHost({ type: 'ping', clientTs: Date.now() });
        }
      } else if (state.joined && !state.loungeMode) {
        if (!state.offlineSinceAt) state.offlineSinceAt = Date.now();
        if ((Date.now() - state.offlineSinceAt) >= offlineExpireMs) {
          clearExpiredSessionToJoin();
        }
      }
    }, NETWORK_LIMITS.CLIENT_HEARTBEAT_INTERVAL_MS);

    state.watchdogTimer = setInterval(() => {
      if (state.destroyed || state.roomClosed) { stopClientHeartbeatAndWatchdog(); return; }
      if (state.netState === 'connected' && state.conn && state.conn.open) {
        const silentMs = Date.now() - (state.lastHostSeenAt || 0);
        if (silentMs > NETWORK_LIMITS.CLIENT_WATCHDOG_TIMEOUT_MS) {
          try { state.conn.close(); } catch (e) {}
          state.conn = null;
          scheduleReconnect('ไม่ได้รับสัญญาณจากจอใหญ่');
        }
      }
    }, 2000);
  }

  function scheduleReconnect(reasonPrefix = 'สัญญาณหลุด') {
    if (isEmbedded || state.destroyed || state.roomClosed) return;
    // Local lounge is intentionally independent from the Host connection.
    // Ignore stale PeerJS close/error callbacks so they cannot overwrite its UI state.
    if (state.loungeMode) {
      clearReconnectTimer();
      stopClientHeartbeatAndWatchdog();
      setMobileNetState('lounge', '');
      return;
    }
    if (state.joined && !state.loungeMode) {
      if (!state.offlineSinceAt) state.offlineSinceAt = Date.now();
      if ((Date.now() - state.offlineSinceAt) >= offlineExpireMs) {
        clearExpiredSessionToJoin();
        return;
      }
    }
    stopClientHeartbeatAndWatchdog();
    clearReconnectTimer();
    state.reconnectAttempts++;
    const maxAtt = NETWORK_LIMITS.RECONNECT_MAX_ATTEMPTS || 8;
    if (!state.loungeMode && state.reconnectAttempts >= 1) {
      markHostOfflineTimestamp();
      if (state.joined) {
        startLocalLivingLounge();
        return;
      }
      const chip = q('#mJoinNetChip');
      if (chip) {
        chip.textContent = '🎪 โฮสต์ยังไม่เปิดแอป — กดเข้าเดินเล่นคุยกับบอท 8 ตัวได้เลย!';
        chip.style.color = '#67e8f9';
      }
    }
    if (state.reconnectAttempts > maxAtt) {
      if (!state.loungeMode && state.joined) {
        startLocalLivingLounge();
        return;
      }
      setMobileNetState('failed', 'โฮสต์ยังไม่เปิดแอป — กดเข้าห้องเพื่อเดินเล่นคุยกับบอท 8 ตัวรอได้เลย');
      return;
    }
    const delay = Math.min(
      NETWORK_LIMITS.RECONNECT_MAX_MS,
      NETWORK_LIMITS.RECONNECT_BASE_MS * Math.pow(1.55, Math.min(5, state.reconnectAttempts - 1))
    );
    setMobileNetState('reconnecting', `${reasonPrefix} — กำลังเชื่อมใหม่ (${state.reconnectAttempts}/${maxAtt}) ใน ${Math.ceil(delay / 1000)} วิ...`);
    state.reconnectTimer = setTimeout(() => {
      state.reconnectTimer = null;
      connectPeer();
    }, delay);
  }

  function connectPeer() {
    if (isEmbedded || state.destroyed || state.roomClosed || state.loungeMode) return;
    if (typeof window.Peer !== 'function') {
      const fbUrl = (typeof EXTERNAL_DEPS !== 'undefined' && EXTERNAL_DEPS.peerjs) ? EXTERNAL_DEPS.peerjs.fallback : '';
      if (typeof loadExternalScriptOnce === 'function' && fbUrl) {
        setMobileNetState('connecting', 'กำลังโหลดระบบเชื่อมต่อจากช่องทางสำรอง...');
        loadExternalScriptOnce(fbUrl, () => {
          if (typeof window.Peer === 'function' && !state.destroyed) connectPeer();
          else setMobileNetState('fallback', 'ไม่พบระบบออนไลน์ — ตรวจอินเทอร์เน็ตแล้วลองรีเฟรชหน้านี้');
        }, () => {
          setMobileNetState('fallback', 'ไม่พบระบบออนไลน์ (โหลดสคริปต์เชื่อมต่อไม่สำเร็จ) — กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่');
        });
        return;
      }
      setMobileNetState('fallback', 'ไม่พบระบบออนไลน์ — ใช้งานได้เฉพาะบนเครื่องเดียวกัน');
      return;
    }
    try {
      stopClientHeartbeatAndWatchdog();
      if (simConn) { simConn.open = false; if (typeof NetworkAdapter !== 'undefined') NetworkAdapter.onConnDrop(simConn.peer); simConn = null; }
      if (state.conn) { try { state.conn.close(); } catch (e) {} state.conn = null; }
      if (state.peer) { try { state.peer.destroy(); } catch (e) {} state.peer = null; }
      setMobileNetState(state.reconnectAttempts > 0 ? 'reconnecting' : 'connecting', 'กำลังเชื่อมต่อไปยังห้อง ' + targetRoom + '...');
      const peer = new Peer({ config: { iceServers: NETWORK_LIMITS.ICE_SERVERS } });
      state.peer = peer;
      peer.on('open', () => {
        if (state.destroyed || state.roomClosed || state.loungeMode) return;
        const conn = peer.connect('PARTYGAME_' + targetRoom, { reliable: true });
        conn.on('open', () => {
          if (state.destroyed || state.roomClosed) return;
          const wasLounge = Boolean(state.loungeMode);
          if (wasLounge) stopLocalLivingLounge(true);
          try { localStorage.removeItem('ptd_host_offline_since_' + state.roomCode); } catch (e) {}
          state.conn = conn;
          state.reconnectAttempts = 0;
          state.lastHostSeenAt = Date.now();
          stopClientHeartbeatAndWatchdog();
          clearReconnectTimer();
          setMobileNetState('connected', '');
          if (wasLounge && typeof showAstralToast === 'function') {
            showAstralToast('👑 โฮสต์ออนไลน์แล้ว! กำลังพาเข้าห้องจริงอัตโนมัติ...', 3600);
          }
          startClientHeartbeatAndWatchdog();
          sendToHost({ type: 'request_sync' });
          if (state.joined || state.joinPending) {
            sendToHost({ type: 'join', name: state.name, avatarId: state.avatarId });
          }
        });
        conn.on('data', (data) => handleServerData(data));
        conn.on('close', () => {
          state.conn = null;
          if (!state.roomClosed) scheduleReconnect('การเชื่อมต่อหลุด');
        });
        conn.on('error', () => {
          state.conn = null;
          if (!state.roomClosed) scheduleReconnect('สัญญาณขัดข้อง');
        });
      });
      peer.on('error', () => {
        if (!state.roomClosed) scheduleReconnect('ไม่พบสัญญาณห้อง');
      });
    } catch (e) {
      setMobileNetState('failed', 'เชื่อมต่อไม่สำเร็จ กดเชื่อมใหม่เพื่อลองอีกครั้ง');
    }
  }

  function handleServerData(d) {
    if (!d || typeof d !== 'object') return;
    if (d.roomCode && d.roomCode !== state.roomCode) return;
    state.lastHostSeenAt = Date.now();
    if (d.type === 'host_heartbeat') api.onHostHeartbeat(d);
    else if (d.type === 'pong') {
      if (typeof d.echoTs === 'number' && d.echoTs > 0) {
        state.rttMs = Math.max(0, Math.min(9999, Date.now() - d.echoTs));
      }
      if (d.hostSessionId && state.hostSessionId && d.hostSessionId !== state.hostSessionId && state.joined) {
        state.hostSessionId = d.hostSessionId;
        sendToHost({ type: 'join', name: state.name, avatarId: state.avatarId });
      }
    }
    else if (d.type === 'host_state') api.onHostState(d);
    else if (d.type === 'live_frame') api.onLiveFrame(d);
    else if (d.type === 'join_ack') api.onJoinAck(d);
    else if (d.type === 'player_feedback' && d.playerId === state.playerId) api.onPersonalFeedback(d);
    else if (d.type === 'fj_private_clue' && d.playerId === state.playerId) api.onFairPrivateClue(d);
    else if (d.type === 'room_closed') {
      state.roomClosed = true;
      stopClientHeartbeatAndWatchdog();
      clearReconnectTimer();
      if (state.conn) { try { state.conn.close(); } catch (e) {} state.conn = null; }
      setMobileNetState('disconnected', 'ห้องนี้ถูกปิดแล้วโดยพิธีกร — กดเชื่อมใหม่เมื่อพิธีกรเปิดห้อง');
    }
    else if (d.type === 'kicked') {
      state.roomClosed = false;
      state.joined = false;
      state.joinPending = false;
      state.sessionToken = '';
      state.playerId = '';
      state.reconnectAttempts = 0;
      stopClientHeartbeatAndWatchdog();
      clearReconnectTimer();
      if (state.conn) { try { state.conn.close(); } catch (e) {} state.conn = null; }
      setMobaMode(false, true);
      const jb = q('#mJoinBtn');
      if (jb) { jb.disabled = false; jb.textContent = '🚀 เข้าห้องเล่นสด!'; }
      q('#mCtrlScreen').classList.add('hidden');
      q('#mJoinScreen').classList.remove('hidden');
      setMobileNetState('reconnecting', d.reason || 'พิธีกรล้างห้องแล้ว — กำลังเตรียมเชื่อมใหม่...');
      setTimeout(() => { if (!state.destroyed && !state.joined) connectPeer(); }, 650);
    }
  }

  if ('BroadcastChannel' in window) {
    try {
      state.bc = new BroadcastChannel('party_room_' + targetRoom);
      state.bc.onmessage = (ev) => {
        const d = ev && ev.data;
        if (d && d.type === 'live_frame' && state.conn && state.conn.open) return;
        handleServerData(d);
      };
    } catch (e) { state.bc = null; }
  }

  function sendToHost(msg) {
    state.seq++;
    const payload = Object.assign({}, msg, {
      roomCode: state.roomCode,
      playerId: state.playerId,
      sessionToken: state.sessionToken,
      roundId: state.currentRoundId,
      seq: state.seq,
      msgId: createClientMsgId()
    });
    if (isEmbedded) {
      if (simConn && simConn.open) handleIncomingMessage(simConn.peer, payload, simConn);
      return;
    }
    if (state.loungeMode && state.loungeConn && state.loungeConn.open) {
      handleIncomingMessage(state.loungeConn.peer, payload, state.loungeConn);
      return;
    }
    if (state.conn && state.conn.open) {
      try { state.conn.send(payload); } catch (e) {}
    }
  }

  container.innerHTML = `
    <div class="mobile-shell astral-mobile">
      <div class="mobile-header">
        <div class="m-head-id" id="mHeadName">✦ ป่วนทะลุด่าน</div>
        <div class="m-head-right">
          <span class="m-head-score tabular-num" id="mHeadScore">0 แต้ม</span>
          <span class="m-conn-pill" id="mConnPill" title="สถานะการเชื่อมต่อ">
            <span class="status-dot ${isEmbedded ? 'online' : 'warn'}" id="mConnDot"></span>
            <span class="m-conn-text" id="mConnLabel">${isEmbedded ? '2 จอ' : 'เชื่อม...'}</span>
          </span>
          ${isEmbedded ? '' : '<button type="button" class="btn sm m-quick-sound-btn" id="mQuickSoundBtn" aria-label="เปิดปิดเสียงและเพลง">🔊</button>'}
          <div class="m-more-wrap" id="mMoreWrap">
            <button type="button" class="btn sm m-more-btn" id="mMoreMenuBtn" aria-expanded="false" aria-controls="mMoreMenu" aria-label="เมนูเพิ่มเติม">⋯ เพิ่มเติม</button>
            <div class="m-more-menu hidden" id="mMoreMenu">
              <button type="button" class="btn sm" id="mLobbyProfileMenuBtn" aria-label="เปลี่ยนตัวละครและชื่อ">🎭 เปลี่ยนตัวละคร/ชื่อ</button>
              <button type="button" class="btn sm" id="mGuideBtn" aria-label="เปิดกติกาเกม">📖 กติกาเกม</button>
              ${isEmbedded ? '' : '<button type="button" class="btn sm" id="mMusicBtn" aria-label="เปิดปิดเพลง">🎵 เพลง: เปิด</button>'}
              ${isEmbedded ? '' : '<button type="button" class="btn sm" id="mSfxBtn" aria-label="เปิดปิดเสียงเอฟเฟกต์">🔊 เอฟเฟกต์: เปิด</button>'}
              <button type="button" class="btn sm" id="mHapticBtn" title="เปิดปิดการสั่น" aria-label="เปิดปิดการสั่น">${state.hapticOn ? '📳 การสั่น: เปิด' : '📴 การสั่น: ปิด'}</button>
              ${isEmbedded ? '' : '<button type="button" class="btn sm red hidden" id="mLeaveBtn">🚪 ออกจากห้อง</button>'}
            </div>
          </div>
        </div>
      </div>

      <div class="m-net-banner hidden" id="mNetBanner">
        <span id="mNetBannerText">กำลังเชื่อมต่อ...</span>
        <button type="button" class="btn sm cyan" id="mRetryBtn" style="padding:3px 9px;font-size:0.72rem;">เชื่อมใหม่</button>
      </div>

      <div class="join-card" id="mJoinScreen">
        <div class="m-join-mascot-banner">
          <div class="m-join-eyebrow">🌟 แก๊งตัวป่วนทะลุด่าน แตะทักทายก่อนเข้าห้อง</div>
          <div class="start-mascot-stage compact" id="mJoinMascotStage"></div>
          <div class="start-mascot-bubble compact hidden" id="mJoinMascotBubble"></div>
        </div>
        <img src="assets/ui/app_icon_512.png" alt="ป่วนทะลุด่าน" class="m-join-crest hidden" />
        <h3 style="margin:2px 0 4px;font-size:1.12rem;color:var(--warm-ivory);">เข้าร่วมปาร์ตี้ ป่วนทะลุด่าน!</h3>
        <div class="m-join-room-bar">
          <span class="m-room-chip tabular-num">${targetRoom === (typeof DEFAULT_MAIN_ROOM_CODE !== 'undefined' ? DEFAULT_MAIN_ROOM_CODE : 'PTD1') ? '🎪 ห้องหลัก' : ('ห้อง ' + escapeHtml(targetRoom))}</span>
          <span id="mJoinNetChip" style="font-weight:700;color:${isEmbedded ? '#69EBD4' : 'var(--warning-amber)'};">${isEmbedded ? '● พร้อมเข้าเล่น (2 จอ)' : '◌ กำลังติดต่อห้อง...'}</span>
        </div>
        ${isEmbedded ? '' : `
          <div class="m-room-switch-row hidden" id="mManualRoomWrap">
            <input class="input-box" id="mRoomInput" maxlength="6" placeholder="กรอกรหัสห้อง 4 ตัว..." style="margin:0;padding:6px 10px;width:155px;font-size:0.86rem;text-transform:uppercase;" />
            <button type="button" class="btn sm cyan" id="mSwitchRoomBtn">เปลี่ยนห้อง</button>
          </div>
        `}
        <div style="font-size:0.8rem;color:var(--muted-lavender);margin-bottom:2px;">ตั้งชื่อเล่นที่จะแสดงบนสนาม</div>
        <input class="input-box" id="mNameInput" maxlength="10" placeholder="พิมพ์ชื่อเล่นของคุณ..." value="${escapeHtml(state.name)}" />
        <div style="font-size:0.8rem;color:var(--muted-lavender);margin-bottom:4px;">เลือกตัวละครคู่ใจ (ครบ ${AVATARS.length} ตัวละคร)</div>
        <div class="hero-filter-row" id="mHeroFilterRow" style="justify-content:center;">
          <button type="button" class="btn sm active" data-region="ALL">ทั้งหมด (${AVATARS.length})</button>
          <button type="button" class="btn sm" data-region="TROUBLEMAKER">🌟 ตัวป่วน (6)</button>
          <button type="button" class="btn sm" data-region="BEAST">🐾 สัตว์วิเศษ</button>
          <button type="button" class="btn sm" data-region="ANIME">🧭 นักผจญภัย</button>
          <button type="button" class="btn sm" data-region="HERO">🎉 ปาร์ตี้&ไซไฟ</button>
        </div>
        <input class="input-box hero-search-input" id="mHeroSearchInput" type="search" maxlength="24" placeholder="🔍 ค้นหาชื่อตัวละคร..." />
        <div class="avatar-grid hero-grid m-hero-scroll" id="mAvatarGrid"></div>
        <div class="hero-preview-card compact" id="mHeroInfoCard"></div>
        <div class="m-join-sticky-foot">
          <button type="button" class="btn gold m-join-cta" id="mJoinBtn">🚀 เข้าห้องเล่นสด!</button>
          ${isEmbedded ? '' : '<button type="button" class="btn cyan m-join-lounge-cta" id="mJoinLoungeBtn">🎪 เข้าเดินเล่นทันที (ไม่ต้องรอ Host)</button>'}
          <div class="m-privacy-note">ใช้ชื่อเล่นเพื่อแสดงในห้องนี้เท่านั้น ไม่เก็บข้อมูลส่วนตัวอื่น</div>
          <div class="m-privacy-note m-lounge-note">ลานอิสระเล่นและคุยกับบอท 8 ตัวบนเครื่องนี้ได้ โดยไม่ต้องรอ Host</div>
        </div>
      </div>

      <div class="ctrl-area hidden" id="mCtrlScreen">
        <!-- Real-Time Live Stage Viewport -->
        <div class="m-live-wrap" id="mLiveStageWrap">
          <canvas id="mLiveCanvas"></canvas>
          <div class="m-live-hud">
            <span class="m-live-badge" id="mLiveStageBadge">เวทีอิสระ</span>
            <div class="m-live-hud-actions">
              <button type="button" class="m-live-expand-btn m-moba-btn" id="mMobaToggleBtn" aria-label="ขยายเต็มจอ">⛶ เต็มจอ</button>
              <button type="button" class="m-live-expand-btn" id="mLiveToggleBtn">🔭 ขยายจอ</button>
            </div>
          </div>
          <div class="m-moba-topbar hidden" id="mMobaTopbar">
            <div class="m-moba-top-left">
              <span class="m-moba-pill" id="mMobaPlayerPill">ห้อง ${escapeHtml(targetRoom)}</span>
              <span class="m-moba-pill score tabular-num" id="mMobaScorePill">0 แต้ม</span>
              <span class="m-moba-pill live" id="mMobaStagePill">เวทีอิสระ</span>
            </div>
            <div class="m-moba-top-right">
              <button type="button" class="btn sm gold m-moba-lounge-btn hidden" id="mMobaLoungeBtn" aria-label="สถานะรอโฮสต์และทดลองแข่งกับบอท">⏳ รอโฮสต์ 5:00</button>
              <button type="button" class="btn sm gold m-moba-hud-btn" id="mMobaProfileBtn" aria-label="เปลี่ยนตัวละครและชื่อในล็อบบี้">🎭</button>
              <button type="button" class="btn sm violet m-moba-hud-btn" id="mMobaEmojiBtn" aria-label="ส่งอีโมจิด่วน">😊</button>
              <button type="button" class="btn sm cyan m-moba-hud-btn" id="mMobaChatBtn" aria-label="เปิดปิดแชท">💬</button>
              ${isEmbedded ? '' : '<button type="button" class="btn sm m-moba-hud-btn" id="mMobaSoundBtn" aria-label="เปิดปิดเสียง">🔊</button>'}
              <button type="button" class="btn sm red m-moba-hud-btn m-moba-exit-safe" id="mMobaExitBtn" aria-label="ย่อออกจากเต็มจอ">✕ ย่อจอ</button>
            </div>
          </div>
          <div class="m-moba-quick-emojis hidden" id="mMobaQuickEmojiTray">
            <button type="button" class="moba-em-btn" data-moba-emoji="😂">😂</button>
            <button type="button" class="moba-em-btn" data-moba-emoji="🔥">🔥</button>
            <button type="button" class="moba-em-btn" data-moba-emoji="🎉">🎉</button>
            <button type="button" class="moba-em-btn" data-moba-emoji="👍">👍</button>
            <button type="button" class="moba-em-btn" data-moba-emoji="❤️">❤️</button>
            <button type="button" class="moba-em-btn" data-moba-emoji="👏">👏</button>
            <button type="button" class="moba-em-btn" data-moba-emoji="😮">😮</button>
            <button type="button" class="moba-em-btn" data-moba-emoji="🏃">🏃</button>
          </div>
          <div class="m-rotate-hint hidden" id="mRotateHint" role="status">
            <span>📱 หมุนจอนอนเพื่อเล่นเต็มตา</span>
            <button type="button" class="m-rotate-close" id="mRotateHintClose" aria-label="ซ่อนคำแนะนำ">✕</button>
          </div>
          <div class="m-lobby-profile-modal hidden" id="mLobbyProfileModal" role="dialog" aria-label="เปลี่ยนตัวละครและชื่อในล็อบบี้">
            <div class="m-lp-head">
              <span>🎭 เปลี่ยนตัวละคร / ชื่อเล่น (ทำได้ในล็อบบี้)</span>
              <button type="button" class="btn sm" id="mLobbyProfileClose" aria-label="ปิด">✕</button>
            </div>
            <div style="display:flex;gap:6px;margin-bottom:8px;">
              <input class="input-box" id="mLobbyNameInput" maxlength="10" placeholder="ตั้งชื่อใหม่..." style="margin:0;flex:1;padding:6px 10px;font-size:0.86rem;" />
              <button type="button" class="btn sm gold" id="mLobbyProfileSave">💾 บันทึก</button>
            </div>
            <div class="hero-filter-row" id="mLobbyFilterRow" style="justify-content:flex-start;margin-bottom:6px;">
              <button type="button" class="btn sm active" data-lpreg="TROUBLEMAKER">🌟 ตัวป่วน</button>
              <button type="button" class="btn sm" data-lpreg="ALL">ทั้งหมด</button>
              <button type="button" class="btn sm" data-lpreg="BEAST">🐾 สัตว์</button>
              <button type="button" class="btn sm" data-lpreg="ANIME">🧭 ผจญภัย</button>
              <button type="button" class="btn sm" data-lpreg="HERO">🎉 ปาร์ตี้</button>
            </div>
            <div class="m-lobby-avatar-grid" id="mLobbyAvatarGrid"></div>
          </div>
          <div class="m-lounge-chat-toast hidden" id="mLoungeChatToast" role="status" aria-live="polite"></div>
          <div class="m-lounge-practice-menu hidden" id="mLoungePracticeMenu" role="dialog" aria-label="เลือกเกมทดลองแข่งกับบอท">
            <div class="m-lp-head">
              <span>🧪 ทดลองแข่งกับบอท 8 ตัว (ไม่เก็บคะแนน)</span>
              <button type="button" class="btn sm" id="mLpCloseBtn" aria-label="ปิดหน้าต่าง">✕</button>
            </div>
            <div class="m-lp-grid">
              <button type="button" class="btn sm cyan" data-lp-game="dance">🎵 เต้นตามจังหวะ</button>
              <button type="button" class="btn sm cyan" data-lp-game="trivia">❓ รู้มั้ย?</button>
              <button type="button" class="btn sm cyan" data-lp-game="aeiou">🐱 เออีไอโอยู</button>
              <button type="button" class="btn sm cyan" data-lp-game="dash">🏃 วิ่งฝ่าด่าน</button>
              <button type="button" class="btn sm red hidden" id="mLpStopBtn">⏹ หยุดซ้อม / กลับลาน</button>
            </div>
          </div>
        </div>

        <div class="m-chat-bar" id="mChatBar">
          <div class="chat-input-row">
            <input type="text" id="mChatInput" class="chat-text-input" maxlength="48" placeholder="💬 พิมพ์ข้อความหรือส่งอีโมจิ..." autocomplete="off" />
            <button type="button" class="btn sm m-emoji-toggle-btn" id="mChatEmojiToggle" aria-label="เลือกอีโมจิ">😊</button>
            <button type="button" class="btn sm cyan chat-send-btn" id="mChatSendBtn">ส่ง</button>
          </div>
          <div class="chat-emoji-strip hidden" id="mChatEmojiTray">
            <button type="button" class="emoji-chip" data-chat-emoji="👍">👍</button>
            <button type="button" class="emoji-chip" data-chat-emoji="😂">😂</button>
            <button type="button" class="emoji-chip" data-chat-emoji="❤️">❤️</button>
            <button type="button" class="emoji-chip" data-chat-emoji="🔥">🔥</button>
            <button type="button" class="emoji-chip" data-chat-emoji="🎉">🎉</button>
            <button type="button" class="emoji-chip" data-chat-emoji="⚔️">⚔️</button>
            <button type="button" class="emoji-chip" data-chat-emoji="💎">💎</button>
            <button type="button" class="emoji-chip" data-chat-emoji="👏">👏</button>
            <button type="button" class="emoji-chip" data-chat-emoji="😮">😮</button>
            <button type="button" class="emoji-chip" data-chat-emoji="🏃">🏃</button>
          </div>
        </div>

        <div class="m-controls-pane" id="mControlsPane" data-stage-theme="stage">
          <div class="m-stage-theme-banner" id="mStageThemeBanner">
            <span class="m-stage-theme-icon" id="mStageThemeIcon">🎪</span>
            <span class="m-stage-theme-text" id="mStageThemeText">เวทีอิสระ เทศกาลแห่งดวงดาว</span>
          </div>

          <div class="m-party-notice hidden" id="mPartyNotice"></div>

          <div class="m-spectate-card hidden" id="mSpectateBanner">
            ⏳ เกมรอบนี้กำลังแข่งอยู่ — ชมภาพสดด้านบนได้เลย ระบบจะส่งคุณลงสนามอัตโนมัติในรอบถัดไป!
          </div>

          <div id="mModeStage" style="display:flex;flex-direction:column;align-items:center;gap:12px;width:100%;">
            <div class="m-ctrl-hint">✨ ลากวงแหวนรูนเพื่อเดินบนเวทีสด</div>
            <div class="joystick-base m-joy-compact" id="mJoyBase"><div class="joystick-knob" id="mJoyKnob"></div></div>
            <div class="action-row">
              <button type="button" class="big-action cyan fantasy-action-btn" id="mJumpBtn">
                <img class="m-btn-art-ico" src="assets/ui/ui_ico_winged_boot.png" alt="" aria-hidden="true" />
                <span>กระโดด</span>
              </button>
              <button type="button" class="big-action gold fantasy-action-btn" id="mCheerBtn" style="color:#241809;">
                <img class="m-btn-art-ico" src="assets/ui/ui_ico_treasure_chest.png" alt="" aria-hidden="true" />
                <span>เชียร์</span>
              </button>
            </div>
          </div>

          <div id="mModeDance" class="hidden" style="display:flex;flex-direction:column;align-items:center;gap:10px;width:100%;">
            <div style="font-weight:800;font-size:0.92rem;color:var(--sun-gold-bright);text-align:center;" id="mDanceTitle">🎵 รอเริ่มรอบเต้น...</div>
            <div class="dance-progress hidden" id="mDanceProg" aria-hidden="true"></div>
            <button type="button" class="m-dance-beat-btn dance-beat-orb-btn" id="mDanceBeatBtn" aria-label="ตบจังหวะปิดท้าย">
              <img src="assets/ui/dance_beat_orb.png" alt="ตบจังหวะ!" class="beat-orb-art" />
              <span class="beat-orb-label">ตบจังหวะ!</span>
            </button>
            <div class="dance-pad dance-cross-pad m-dance-compact">
              <button type="button" class="dance-btn dance-orb-btn arrow-up" data-arrow="up" aria-label="ขึ้น"><img src="assets/ui/dance_orb_up.png" alt="ขึ้น" /></button>
              <button type="button" class="dance-btn dance-orb-btn arrow-left" data-arrow="left" aria-label="ซ้าย"><img src="assets/ui/dance_orb_left.png" alt="ซ้าย" /></button>
              <button type="button" class="dance-btn dance-orb-btn arrow-right" data-arrow="right" aria-label="ขวา"><img src="assets/ui/dance_orb_right.png" alt="ขวา" /></button>
              <button type="button" class="dance-btn dance-orb-btn arrow-down" data-arrow="down" aria-label="ลง"><img src="assets/ui/dance_orb_down.png" alt="ลง" /></button>
            </div>
          </div>

          <div id="mModeAeiou" class="hidden" style="display:flex;flex-direction:column;align-items:center;gap:10px;width:100%;">
            <div class="aeiou-status-pill aeiou-green" id="mAeiouStatus">🟢 เตรียมตัวที่เส้นสตาร์ท</div>
            <button type="button" class="hold-btn m-hold-compact" id="mHoldBtn">
              <span style="font-size:2rem;">🏃</span>
              <span>กดค้างเพื่อเดิน</span>
              <span style="font-size:0.8rem;opacity:0.92;margin-top:2px;">ปล่อยนิ้วทันทีเมื่อไฟแดง</span>
            </button>
          </div>

          <div id="mModeDash" class="hidden" style="display:flex;flex-direction:column;align-items:center;gap:10px;width:100%;">
            <div style="font-weight:800;font-size:0.94rem;color:var(--sun-gold-bright);text-align:center;" id="mDashTitle">🏃 ด่าน 1: สะพานไม้ผุ</div>
            <div style="font-size:0.78rem;color:var(--muted-lavender);text-align:center;" id="mDashTip">ลากจอยสติ๊กบังคับตัวละครหลบสิ่งกีดขวาง!</div>
            <div class="dash-joy-wrap">
              <div class="joystick-base m-joy-compact" id="mDashJoyBase"><div class="joystick-knob" id="mDashJoyKnob"></div></div>
            </div>
          </div>

          <div id="mModeRelic" class="hidden" style="display:flex;flex-direction:column;align-items:center;gap:10px;width:100%;">
            <div class="m-relic-carry-pill" id="mRelicCarry">💎 ถืออยู่: 0 / 3 เก็บผลึกแล้วนำไปฝากที่แท่น!</div>
            <div class="m-relic-pad">
              <div class="joystick-base m-joy-compact" id="mRelicJoyBase"><div class="joystick-knob" id="mRelicJoyKnob"></div></div>
              <button type="button" class="relic-dash-btn" id="mRelicDashBtn">
                <span style="font-size:1.8rem;">⚡</span>
                <span id="mRelicDashLabel">พุ่งตัว!</span>
              </button>
            </div>
          </div>

          <div id="mModeTrivia" class="hidden m-trivia-wrap">
            <div style="text-align:center;font-size:0.86rem;color:var(--muted-lavender);padding:12px;">❓ รอพิธีกรเริ่มเกม รู้มั้ย?...</div>
          </div>

          <div id="mModeFair" class="hidden m-fj-wrap">
            <div style="text-align:center;font-size:0.86rem;color:var(--muted-lavender);padding:12px;">⚖️ รอเริ่มสถานการณ์จำลองบนจอใหญ่...</div>
          </div>
        </div>
      </div>
    </div>
  `;

  const q = (sel) => container.querySelector(sel);

  function setMobileNetState(st, msg) {
    // Ignore delayed network callbacks while in the device-local lounge.
    // The lounge exits this guard only after a real Host connection is accepted.
    if (state.loungeMode && st !== 'lounge') return;
    state.netState = st;
    const dot = q('#mConnDot');
    if (dot) {
      dot.classList.toggle('online', st === 'connected' || st === 'lounge');
      dot.classList.toggle('warn', st === 'connecting' || st === 'reconnecting' || st === 'fallback');
    }
    const connLbl = q('#mConnLabel');
    if (connLbl) {
      const lblMap = {
        connected: isEmbedded ? '2 จอ' : 'ออนไลน์',
        lounge: 'ลานอิสระ',
        connecting: 'เชื่อม...',
        reconnecting: 'เชื่อมใหม่',
        fallback: 'ออฟไลน์',
        disconnected: 'ปิดห้อง',
        failed: 'ไม่สำเร็จ'
      };
      connLbl.textContent = lblMap[st] || 'เชื่อม...';
    }
    const chip = q('#mJoinNetChip');
    if (chip) {
      const chipMap = {
        connected: ['● เชื่อมต่อห้องแล้ว', '#69EBD4'],
        lounge: ['● ลานอิสระบนเครื่องนี้ (บอท 8 ตัว)', '#67e8f9'],
        connecting: ['◌ กำลังติดต่อห้อง...', 'var(--warning-amber)'],
        reconnecting: ['◌ กำลังเชื่อมใหม่...', 'var(--warning-amber)'],
        fallback: ['⚠️ ไม่พบระบบออนไลน์', 'var(--danger-coral)'],
        disconnected: ['✕ ห้องปิดแล้ว', 'var(--danger-coral)'],
        failed: ['✕ เชื่อมต่อไม่สำเร็จ', 'var(--danger-coral)']
      };
      const pair = chipMap[st] || ['◌ กำลังเชื่อมต่อ...', 'var(--muted-lavender)'];
      chip.textContent = pair[0];
      chip.style.color = pair[1];
    }
    const manualWrap = q('#mManualRoomWrap');
    if (manualWrap) {
      const isMainRoom = targetRoom === (typeof DEFAULT_MAIN_ROOM_CODE !== 'undefined' ? DEFAULT_MAIN_ROOM_CODE : 'PTD1');
      manualWrap.classList.toggle('hidden', isMainRoom || st === 'connected' || st === 'lounge' || st === 'connecting');
    }
    const banner = q('#mNetBanner');
    const txt = q('#mNetBannerText');
    const retryBtn = q('#mRetryBtn');
    if (!banner || !txt) return;
    if (st === 'connected' || st === 'lounge' || !msg) {
      banner.classList.add('hidden');
    } else {
      txt.textContent = msg;
      banner.classList.remove('hidden');
      if (retryBtn) retryBtn.classList.toggle('hidden', state.roomClosed || st === 'fallback');
    }
  }

  const switchRoomBtn = q('#mSwitchRoomBtn');
  if (switchRoomBtn) {
    switchRoomBtn.onclick = () => {
      const inp = q('#mRoomInput');
      const code = (inp ? inp.value : '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (code.length >= 4) {
        const base = window.location.href.split('?')[0].split('#')[0];
        window.location.href = base + '?room=' + encodeURIComponent(code);
      }
    };
  }

  const retryBtn = q('#mRetryBtn');
  if (retryBtn) {
    retryBtn.onclick = () => {
      state.reconnectAttempts = 0;
      clearReconnectTimer();
      connectPeer();
    };
  }

  const moreBtn = q('#mMoreMenuBtn');
  const moreMenu = q('#mMoreMenu');
  function closeMoreMenu() {
    if (moreMenu) moreMenu.classList.add('hidden');
    if (moreBtn) moreBtn.setAttribute('aria-expanded', 'false');
  }
  if (moreBtn && moreMenu) {
    moreBtn.onclick = (e) => {
      e.stopPropagation();
      const willOpen = moreMenu.classList.contains('hidden');
      moreMenu.classList.toggle('hidden', !willOpen);
      moreBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    };
  }
  const onDocClickMore = (e) => {
    const wrap = q('#mMoreWrap');
    if (wrap && moreMenu && !moreMenu.classList.contains('hidden') && !wrap.contains(e.target)) {
      closeMoreMenu();
    }
  };
  document.addEventListener('click', onDocClickMore);

  const hapticBtn = q('#mHapticBtn');
  if (hapticBtn) {
    hapticBtn.onclick = () => {
      state.hapticOn = !state.hapticOn;
      hapticBtn.textContent = state.hapticOn ? '📳 การสั่น: เปิด' : '📴 การสั่น: ปิด';
      try { localStorage.setItem('ptd_haptic', state.hapticOn ? '1' : '0'); } catch (e) {}
      if (state.hapticOn) pulseHaptic(18);
    };
  }

  const leaveBtn = q('#mLeaveBtn');
  if (leaveBtn) {
    leaveBtn.onclick = () => {
      const now = performance.now();
      if (now > state.leaveArmedUntil) {
        state.leaveArmedUntil = now + 3200;
        leaveBtn.textContent = '⚠️ กดอีกครั้งเพื่อออก';
        setTimeout(() => {
          if (leaveBtn && performance.now() >= state.leaveArmedUntil - 50) leaveBtn.textContent = '🚪 ออกจากห้อง';
        }, 3300);
        return;
      }
      state.leaveArmedUntil = 0;
      leaveBtn.textContent = '🚪 ออกจากห้อง';
      closeMoreMenu();
      sendToHost({ type: 'leave' });
      stopLocalLivingLounge(false);
      state.joined = false;
      state.joinPending = false;
      state.spectating = false;
      const jb = q('#mJoinBtn');
      if (jb) { jb.disabled = false; jb.textContent = '🚀 เข้าห้องเล่นสด!'; }
      q('#mCtrlScreen').classList.add('hidden');
      q('#mJoinScreen').classList.remove('hidden');
      leaveBtn.classList.add('hidden');
      MusicEngine.stop();
    };
  }

  const mGuideBtn = q('#mGuideBtn');
  if (mGuideBtn) mGuideBtn.onclick = () => { closeMoreMenu(); openGameGuide('rules'); };

  const rhClose = q('#mRotateHintClose');
  if (rhClose) {
    rhClose.onclick = () => {
      state.rotateHintDismissed = true;
      const rh = q('#mRotateHint');
      if (rh) rh.classList.add('hidden');
    };
  }

  let lobbyProfileRegion = 'TROUBLEMAKER';
  let lobbyPendingAvatarId = state.avatarId;
  function renderLobbyProfileGrid() {
    const grid = q('#mLobbyAvatarGrid');
    if (!grid) return;
    const list = lobbyProfileRegion === 'ALL' ? AVATARS : AVATARS.filter(a => a.region === lobbyProfileRegion);
    grid.innerHTML = '';
    list.forEach(av => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'launcher-char-opt' + (av.id === lobbyPendingAvatarId ? ' selected' : '');
      b.innerHTML = `<img src="${escapeHtml(av.portrait)}" alt="${escapeHtml(av.label)}" loading="lazy" /><span>${escapeHtml(av.nickname || av.label)}</span>`;
      b.onclick = () => {
        lobbyPendingAvatarId = av.id;
        renderLobbyProfileGrid();
      };
      grid.appendChild(b);
    });
  }
  function openLobbyProfileModal() {
    if (state.mode !== 'stage') return;
    closeMoreMenu();
    lobbyPendingAvatarId = state.avatarId;
    const inp = q('#mLobbyNameInput');
    if (inp) inp.value = state.name || '';
    const mod = q('#mLobbyProfileModal');
    if (mod) { mod.classList.remove('hidden'); renderLobbyProfileGrid(); }
  }
  const mLobbyProfileMenuBtn = q('#mLobbyProfileMenuBtn');
  const mMobaProfileBtn = q('#mMobaProfileBtn');
  const mLobbyProfileClose = q('#mLobbyProfileClose');
  const mLobbyProfileSave = q('#mLobbyProfileSave');
  if (mLobbyProfileMenuBtn) mLobbyProfileMenuBtn.onclick = openLobbyProfileModal;
  if (mMobaProfileBtn) mMobaProfileBtn.onclick = openLobbyProfileModal;
  if (mLobbyProfileClose) mLobbyProfileClose.onclick = () => { const m = q('#mLobbyProfileModal'); if (m) m.classList.add('hidden'); };
  container.querySelectorAll('[data-lpreg]').forEach(btn => {
    btn.onclick = () => {
      lobbyProfileRegion = btn.getAttribute('data-lpreg') || 'TROUBLEMAKER';
      container.querySelectorAll('[data-lpreg]').forEach(b => b.classList.toggle('active', b === btn));
      renderLobbyProfileGrid();
    };
  });
  if (mLobbyProfileSave) {
    mLobbyProfileSave.onclick = () => {
      const inp = q('#mLobbyNameInput');
      const nextName = sanitizePlayerName(inp ? inp.value : '', state.name || 'ผู้เล่น');
      state.name = nextName;
      state.avatarId = normalizeAvatarId(lobbyPendingAvatarId);
      const mn = q('#mNameInput');
      if (mn) mn.value = state.name;
      const portUrl = MascotRegistry.getPortraitUrl(state.avatarId);
      const hn = q('#mHeadName');
      if (hn) hn.innerHTML = `<img class="m-head-avatar" src="${escapeHtml(portUrl)}" alt="" /><span>${escapeHtml(state.name)}</span>`;
      const mp = q('#mMobaPlayerPill');
      if (mp) mp.innerHTML = `<img class="m-head-avatar" src="${escapeHtml(portUrl)}" alt="" /><span>${escapeHtml(state.name)}</span>`;
      sendToHost({ type: 'update_profile', name: state.name, avatarId: state.avatarId });
      pulseHaptic(16);
      playUserSfx('hit');
      const m = q('#mLobbyProfileModal');
      if (m) m.classList.add('hidden');
    };
  }

  const mMusicBtn = q('#mMusicBtn');
  const mSfxBtn = q('#mSfxBtn');
  const mQuickSoundBtn = q('#mQuickSoundBtn');
  const mMobaSoundBtn = q('#mMobaSoundBtn');

  function syncMobileSoundButtons() {
    const anyOn = state.mobileMusicOn || state.mobileSfxOn;
    if (mMusicBtn) mMusicBtn.textContent = state.mobileMusicOn ? '🎵 เพลง: เปิด' : '🔇 เพลง: ปิด';
    if (mSfxBtn) mSfxBtn.textContent = state.mobileSfxOn ? '🔊 เอฟเฟกต์: เปิด' : '🔇 เอฟเฟกต์: ปิด';
    const ico = anyOn ? '🔊' : '🔇';
    if (mQuickSoundBtn) {
      mQuickSoundBtn.textContent = ico;
      mQuickSoundBtn.classList.toggle('sound-off', !anyOn);
    }
    if (mMobaSoundBtn) {
      mMobaSoundBtn.textContent = ico;
      mMobaSoundBtn.classList.toggle('sound-off', !anyOn);
    }
  }

  function toggleAllMobileAudio() {
    const currentlyOn = state.mobileMusicOn || state.mobileSfxOn;
    const needUnlockOnly = currentlyOn && (MusicEngine._pendingGestureRetry || (!MusicEngine.usingRealAudio && !MusicEngine.timerId) || (Sound.ctx && Sound.ctx.state !== 'running'));
    if (needUnlockOnly) {
      Sound.enabled = true;
      MusicEngine.enabled = true;
      MusicEngine.unlock();
      playUserSfx('hit');
      syncMobileMusic();
      syncMobileSoundButtons();
      return;
    }
    const next = !currentlyOn;
    state.mobileMusicOn = next;
    state.mobileSfxOn = next;
    Sound.enabled = true;
    if (!next) {
      MusicEngine.stop();
    } else {
      if (Sound.musicVolume < 0.1) setMusicVolume(85);
      if (Sound.sfxVolume < 0.1) setSfxVolume(85);
      MusicEngine.enabled = true;
      MusicEngine.unlock();
      playUserSfx('hit');
      syncMobileMusic();
    }
    syncMobileSoundButtons();
  }

  if (mQuickSoundBtn) mQuickSoundBtn.onclick = toggleAllMobileAudio;
  if (mMobaSoundBtn) mMobaSoundBtn.onclick = toggleAllMobileAudio;

  if (mMusicBtn) {
    mMusicBtn.onclick = () => {
      state.mobileMusicOn = !state.mobileMusicOn;
      if (!state.mobileMusicOn) MusicEngine.stop();
      else {
        Sound.enabled = true;
        MusicEngine.enabled = true;
        MusicEngine.unlock();
        syncMobileMusic();
      }
      syncMobileSoundButtons();
    };
  }

  if (mSfxBtn) {
    mSfxBtn.onclick = () => {
      state.mobileSfxOn = !state.mobileSfxOn;
      if (state.mobileSfxOn) {
        Sound.enabled = true;
        MusicEngine.unlock();
        playUserSfx('hit');
      }
      syncMobileSoundButtons();
    };
  }

  function prepareMobileDashStageAssets(stageId) {
    const sid = Math.floor(Number(stageId) || 0);
    if (sid < 1 || sid > 8 || state.dashPreparedAssetStages.has(sid)) return;
    state.dashPreparedAssetStages.add(sid);
    try {
      if (typeof AssetLoader !== 'undefined' && typeof AssetLoader.prepareDashStage === 'function') {
        AssetLoader.prepareDashStage(sid).catch(() => false);
      }
    } catch (e) {}
    try {
      if (typeof MusicEngine !== 'undefined' && typeof MusicEngine.preloadTrack === 'function') {
        MusicEngine.preloadTrack('dash_' + sid).catch(() => null);
      }
    } catch (e) {}
  }

  function syncMobileMusic() {
    if (isEmbedded) return;
    if (!state.mobileMusicOn || !state.joined || state.partyPaused) {
      if (state.partyPaused || !state.mobileMusicOn) MusicEngine.stop();
      return;
    }
    Sound.enabled = true;
    MusicEngine.enabled = true;
    const key = MusicEngine.resolveTrackKey(state.mode, state.aeiouPhase, state.dashStageId, state.partyState, state.danceRound, state.triviaQIdx);
    MusicEngine.setTrack(key, Boolean(state.climaxMode));
  }

  if (!isEmbedded) {
    MusicEngine.onMobileUnlock = () => {
      if (!state.destroyed && state.joined && state.mobileMusicOn && !state.partyPaused) {
        if (!MusicEngine.currentTrack || (!MusicEngine.usingRealAudio && !MusicEngine.timerId)) {
          syncMobileMusic();
        }
      }
    };
  }

  // Data-driven Character Picker (52 current characters + category filters + instant search)
  const avGrid = q('#mAvatarGrid');
  function renderMobileHeroGrid() {
    avGrid.innerHTML = '';
    const rawList = state.heroFilter === 'ALL' ? AVATARS : AVATARS.filter(av => av.region === state.heroFilter);
    const baseList = state.heroFilter === 'HERO' ? rawList.slice().sort((a, b) => (b.featuredHero ? 1 : 0) - (a.featuredHero ? 1 : 0)) : rawList;
    const term = state.heroSearch.trim().toLowerCase();
    const list = term
      ? baseList.filter(av => (av.label + ' ' + (av.title || '') + ' ' + (av.element || '')).toLowerCase().includes(term))
      : baseList;

    if (list.length === 0) {
      avGrid.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:var(--muted-lavender);padding:14px;font-size:0.82rem;">ไม่พบตัวละครที่ค้นหา</div>';
    } else {
      list.forEach(av => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'avatar-opt hero-opt' + (av.id === state.avatarId ? ' selected' : '');
        btn.innerHTML = `<img src="${escapeHtml(av.portrait)}" alt="${escapeHtml(av.label)}" loading="lazy" /><span class="hero-lbl">${escapeHtml(av.label)}</span>`;
        btn.onclick = () => {
          state.avatarId = av.id;
          pulseHaptic(12);
          renderMobileHeroGrid();
  if (typeof initStartMascotStage === 'function') initStartMascotStage('mJoinMascotStage', 'mJoinMascotBubble');
        };
        avGrid.appendChild(btn);
      });
    }
    const mInfo = q('#mHeroInfoCard');
    if (mInfo && typeof buildHeroPreviewHtml === 'function') {
      mInfo.innerHTML = buildHeroPreviewHtml(MascotRegistry.getByAvatarId(state.avatarId));
    }
  }
  renderMobileHeroGrid();

  const searchInp = q('#mHeroSearchInput');
  if (searchInp) {
    searchInp.addEventListener('input', () => {
      state.heroSearch = searchInp.value || '';
      renderMobileHeroGrid();
    });
  }

  q('#mHeroFilterRow').querySelectorAll('button[data-region]').forEach(btn => {
    btn.onclick = () => {
      state.heroFilter = btn.dataset.region;
      q('#mHeroFilterRow').querySelectorAll('button[data-region]').forEach(b => b.classList.toggle('active', b === btn));
      renderMobileHeroGrid();
    };
  });

  // Live Stage Canvas setup & smooth 60 FPS rendering loop
  const liveWrap = q('#mLiveStageWrap');
  const liveCanvas = q('#mLiveCanvas');
  const liveCtx = liveCanvas ? liveCanvas.getContext('2d') : null;
  let liveW = 360, liveH = 190;

  const mShellEl = q('.mobile-shell');
  const mMobaTopbar = q('#mMobaTopbar');
  const mMobaToggleBtn = q('#mMobaToggleBtn');
  const mMobaExitBtn = q('#mMobaExitBtn');
  const mMobaChatBtn = q('#mMobaChatBtn');
  const mMobaEmojiBtn = q('#mMobaEmojiBtn');
  const mMobaQuickEmojiTray = q('#mMobaQuickEmojiTray');

  let _liveResizeObserver = null;
  let _liveResizeDebounce = null;

  function resizeMobileLiveCanvas() {
    if (!liveCanvas || !liveCtx || !liveWrap) return;
    const rect = liveWrap.getBoundingClientRect();
    const w = Math.round(rect.width || liveWrap.clientWidth || 0);
    const h = Math.round(rect.height || liveWrap.clientHeight || 0);
    if (w < 20 || h < 20) return;
    // v2.0 60 FPS Optimization: cap mobile DPR at 1.25 to cut GPU fill-rate by >60% while staying crisp
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    liveW = w;
    liveH = h;
    liveCanvas.width = Math.round(liveW * dpr);
    liveCanvas.height = Math.round(liveH * dpr);
    liveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function scheduleResizeMobileCanvas(delayMs = 60) {
    if (_liveResizeDebounce !== null) clearTimeout(_liveResizeDebounce);
    _liveResizeDebounce = setTimeout(() => {
      _liveResizeDebounce = null;
      resizeMobileLiveCanvas();
    }, delayMs);
  }

  // Zero-reflow ResizeObserver (eliminates 60x/sec forced synchronous layout inside RAF)
  if (typeof ResizeObserver !== 'undefined' && liveWrap) {
    _liveResizeObserver = new ResizeObserver(() => scheduleResizeMobileCanvas(40));
    _liveResizeObserver.observe(liveWrap);
  }

  function syncMobaOrientation() {
    if (!mShellEl) return;
    // v2.0 Fix: NEVER apply fake CSS rotate(90deg) — always use true responsive native fullscreen
    mShellEl.classList.remove('moba-rotated');
    if (!state.mobaMode) {
      mShellEl.classList.remove('moba-landscape-native', 'moba-sim-modal', 'moba-portrait-native');
      return;
    }
    if (isEmbedded) {
      mShellEl.classList.add('moba-sim-modal');
      mShellEl.classList.remove('moba-landscape-native', 'moba-portrait-native');
    } else {
      const isPortrait = window.innerHeight > window.innerWidth;
      mShellEl.classList.add('moba-landscape-native');
      mShellEl.classList.toggle('moba-portrait-native', isPortrait);
      const rh = q('#mRotateHint');
      if (rh) rh.classList.toggle('hidden', !isPortrait || Boolean(state.rotateHintDismissed));
    }
    scheduleResizeMobileCanvas(40);
    setTimeout(resizeMobileLiveCanvas, 200);
  }

  function setMobaMode(on, silent = false) {
    state.mobaMode = Boolean(on);
    state.mobaChatOpen = false;
    state.mobaEmojiOpen = false;
    if (mShellEl) {
      mShellEl.classList.toggle('moba-mode', state.mobaMode);
      mShellEl.classList.remove('moba-chat-open');
    }
    if (mMobaTopbar) mMobaTopbar.classList.toggle('hidden', !state.mobaMode);
    if (mMobaQuickEmojiTray) mMobaQuickEmojiTray.classList.add('hidden');
    if (mMobaToggleBtn) {
      mMobaToggleBtn.textContent = state.mobaMode ? '🔽 ย่อจอ' : '⛶ เต็มจอ';
    }
    if (!isEmbedded) {
      document.body.classList.toggle('ptd-moba-active', state.mobaMode);
      if (state.mobaMode) {
        const tryLockLand = () => {
          try {
            if (screen.orientation && screen.orientation.lock) {
              const lp = screen.orientation.lock('landscape');
              if (lp && typeof lp.catch === 'function') lp.catch(() => {});
            }
          } catch (e) {}
        };
        try {
          const de = document.documentElement;
          if (de.requestFullscreen && !document.fullscreenElement) {
            const fp = de.requestFullscreen();
            if (fp && typeof fp.then === 'function') fp.then(tryLockLand).catch(tryLockLand);
            else tryLockLand();
          } else {
            tryLockLand();
          }
        } catch (e) { tryLockLand(); }
      } else {
        try {
          if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
        } catch (e) {}
        try {
          if (document.fullscreenElement && document.exitFullscreen) {
            const ep = document.exitFullscreen();
            if (ep && typeof ep.catch === 'function') ep.catch(() => {});
          }
        } catch (e) {}
      }
    }
    syncMobaOrientation();
    if (!silent) {
      pulseHaptic(14);
      if (!isEmbedded) { MusicEngine.unlock(); playUserSfx('hit'); }
    }
  }

  if (mMobaToggleBtn) mMobaToggleBtn.onclick = () => setMobaMode(!state.mobaMode);
  if (mMobaExitBtn) mMobaExitBtn.onclick = () => setMobaMode(false);
  if (mMobaChatBtn) {
    mMobaChatBtn.onclick = () => {
      state.mobaChatOpen = !state.mobaChatOpen;
      state.mobaEmojiOpen = false;
      if (mMobaQuickEmojiTray) mMobaQuickEmojiTray.classList.add('hidden');
      if (mShellEl) mShellEl.classList.toggle('moba-chat-open', state.mobaChatOpen);
      if (state.loungePracticeMenuOpen) {
        state.loungePracticeMenuOpen = false;
        if (mLoungePracticeMenu) mLoungePracticeMenu.classList.add('hidden');
        return true;
      }
      if (state.mobaChatOpen) {
        const inp = q('#mChatInput');
        if (inp) setTimeout(() => inp.focus(), 40);
      }
    };
  }
  if (mMobaEmojiBtn && mMobaQuickEmojiTray) {
    mMobaEmojiBtn.onclick = () => {
      state.mobaEmojiOpen = !state.mobaEmojiOpen;
      mMobaQuickEmojiTray.classList.toggle('hidden', !state.mobaEmojiOpen);
      if (state.mobaEmojiOpen && state.mobaChatOpen) {
        state.mobaChatOpen = false;
        if (mShellEl) mShellEl.classList.remove('moba-chat-open');
      }
    };
    mMobaQuickEmojiTray.querySelectorAll('[data-moba-emoji]').forEach(btn => {
      btn.onclick = () => {
        sendMobileChat(btn.getAttribute('data-moba-emoji'));
        state.mobaEmojiOpen = false;
        mMobaQuickEmojiTray.classList.add('hidden');
      };
    });
  }

  const toggleLiveBtn = q('#mLiveToggleBtn');
  if (toggleLiveBtn) {
    toggleLiveBtn.onclick = () => {
      state.liveExpanded = !state.liveExpanded;
      liveWrap.classList.toggle('expanded', state.liveExpanded);
      toggleLiveBtn.textContent = state.liveExpanded ? '🔽 ย่อจอ' : '🔭 ขยายจอ';
      setTimeout(resizeMobileLiveCanvas, 40);
    };
  }

  function decodeLiveFrame(frame) {
    const chatMap = new Map();
    if (Array.isArray(frame.chats)) {
      frame.chats.forEach(item => { if (Array.isArray(item) && item[0] && item[1]) chatMap.set(item[0], item[1]); });
    }
    const players = [];
    const seen = new Set();
    (frame.players || []).forEach(arr => {
      const id = arr[0];
      seen.add(id);
      const targetX = arr[3], targetY = arr[4];
      let prev = state.smoothPlayers.get(id);
      if (!prev) {
        prev = { x: targetX, y: targetY };
        state.smoothPlayers.set(id, prev);
      }
      prev.tx = targetX;
      prev.ty = targetY;
      players.push({
        id, name: arr[1], avatarId: arr[2],
        x: prev.x, y: prev.y, jumpZ: arr[5],
        facing: arr[6], animPhase: arr[7], pose: arr[8],
        alive: Boolean(arr[9]), finished: Boolean(arr[10]),
        stunTimer: arr[11], fallingTimer: arr[12], flyAngle: arr[13],
        score: arr[14], partyScore: arr[15],
        isHost: Boolean(arr[16]), isBot: Boolean(arr[17]), botSkill: arr[18] || null,
        holding: Boolean(arr[19]),
        relicNormal: arr[20] || 0,
        relicRare: arr[21] || 0,
        relicDashing: Boolean(arr[22]),
        chatText: chatMap.get(id) || '',
        vx: 0, vy: 0, dashVx: 0, dashVy: 0
      });
    });
    for (const k of state.smoothPlayers.keys()) {
      if (!seen.has(k)) state.smoothPlayers.delete(k);
    }

    const popups = (frame.popups || []).map(p => ({ x: p[0], y: p[1], text: p[2], color: p[3], life: p[4] }));

    const world = {
      mode: frame.mode || 'stage',
      time: Number(frame.t) || 0,
      partyActive: Boolean(frame.partyActive),
      partyState: frame.partyState || 'LOBBY',
      partyPaused: Boolean(frame.partyPaused),
      partyOverlayText: frame.overlayText || '',
      partyOverlaySub: frame.overlaySub || '',
      players,
      particles: [],
      popups,
      dance: frame.dance || null,
      aeiou: frame.aeiou ? Object.assign({}, frame.aeiou, {
        hazards: (frame.aeiou.hazards || []).map(hz => ({ x: hz[0], y: hz[1], r: hz[2], kind: hz[3] ? 'frost' : 'ink' }))
      }) : null,
      dash: null,
      relic: null,
      fair: null
    };

    if (frame.dash) {
      const fd = frame.dash;
      world.dash = {
        active: fd.active, stageId: fd.stageId, queueIdx: fd.queueIdx, queueLen: fd.queueLen,
        nextStageId: fd.nextStageId || 0,
        phase: fd.phase, timer: fd.timer, windPhase: fd.windPhase,
        tiles: (fd.tiles || []).map(t => ({ x: t[0], y: t[1], w: t[2], h: t[3], state: t[4] === 2 ? 'broken' : (t[4] === 1 ? 'shaking' : 'solid') })),
        shelters: (fd.shelters || []).map(s => ({ x: s[0], y: s[1], r: s[2] })),
        iceBlocks: (fd.iceBlocks || []).map(ob => ({ x: ob[0], y: ob[1], r: ob[2], kind: ob[3] })),
        boulders: (fd.boulders || []).map(b => ({ x: b[0], y: b[1], r: b[2], rot: b[3] })),
        bombs: (fd.bombs || []).map(bm => ({ x: bm[0], y: bm[1], r: bm[2], fuse: bm[3], exploded: Boolean(bm[4]), boomLife: bm[5] })),
        conveyors: (fd.conveyors || []).map(cv => ({ y: cv[0], h: cv[1], vx: cv[2] })),
        gears: (fd.gears || []).map(g => ({ x: g[0], y: g[1], r: g[2], rot: g[3] })),
        quicksands: (fd.quicksands || []).map(qs => ({ x: qs[0], y: qs[1], r: qs[2] })),
        lasers: (fd.lasers || []).map(ls => ({ x: ls[0], y1: ls[1], y2: ls[2], state: ls[3] === 2 ? 'on' : (ls[3] === 1 ? 'warn' : 'off') })),
        meteors: (fd.meteors || []).map(mt => ({ x: mt[0], y: mt[1], r: mt[2], vx: mt[3], vy: mt[4] })),
        windLines: []
      };
    }

    if (frame.relic) {
      const fr = frame.relic;
      world.relic = {
        active: fr.active, phase: fr.phase, timer: fr.timer, climax: Boolean(fr.climax),
        portals: (fr.portals || []).map(pt => ({ x: pt[0], y: pt[1], rad: pt[2], label: pt[3] })),
        crystals: (fr.crystals || []).map(cr => ({ x: cr[0], y: cr[1], kind: cr[2] ? 'rare' : 'normal', pickupDelay: cr[3] ? 0.3 : 0 })),
        guardians: (fr.guardians || []).map(g => ({ x: g[0], y: g[1], r: g[2] }))
      };
    }

    if (frame.fair) {
      world.fair = frame.fair;
    }

    return world;
  }

  function updateLiveStageBadge(w) {
    const badge = q('#mLiveStageBadge');
    if (!badge || !w) return;
    if (w.mode === 'stage') {
      badge.textContent = `เวทีอิสระ (${w.players.length} คน)`;
    } else if (w.mode === 'dance') {
      const d = w.dance || {};
      badge.textContent = d.active
        ? `🎵 เต้นรอบ ${d.round}/${d.totalRounds}`
        : '🎵 เวทีเต้นตามจังหวะ';
    } else if (w.mode === 'aeiou') {
      const a = w.aeiou || {};
      const m = MONSTERS[a.monsterKey] || MONSTERS.cat;
      const light = a.phase === 'red' ? 'หยุด!' : (a.phase === 'warn' ? 'ระวัง!' : 'เดินได้');
      const bq = (a.bossQueueLen && a.bossQueueLen > 1) ? ` (${(a.bossQueueIdx || 0) + 1}/${a.bossQueueLen})` : '';
      badge.textContent = a.active
        ? `${m.emoji} ${light}${bq} ${a.totalTime || 0} วิ`
        : `${m.emoji} ${m.name}`;
    } else if (w.mode === 'dash') {
      const d = w.dash || {};
      const ds = DASH_STAGES[(d.stageId || 1) - 1] || DASH_STAGES[0];
      const qTot = d.queueLen || 4;
      const qCur = (d.queueIdx || 0) + 1;
      badge.textContent = d.active
        ? `${ds.emoji} ${ds.title} (${qCur}/${qTot}) ${d.timer || 0} วิ`
        : `${ds.emoji} ${ds.title}`;
    } else if (w.mode === 'relic_rush') {
      const r = w.relic || {};
      badge.textContent = r.active
        ? `💎 ชิงผลึก${r.climax ? ' ⚡10 วิท้าย!' : ''} (${r.timer || 0} วิ)`
        : '💎 ลานชิงผลึกข้ามมิติ';
    } else if (w.mode === 'trivia') {
      const tr = w.trivia || {};
      badge.textContent = tr.active
        ? `❓ รู้มั้ย? ข้อ ${(tr.qIndex || 0) + 1}/${tr.total || 10} (${tr.timer || 0} วิ)`
        : '❓ รู้มั้ย?';
    } else if (w.mode === 'fair_judgment') {
      const f = w.fair || {};
      badge.textContent = f.active
        ? `⚖️ ตัดสินอย่างเป็นธรรม (${f.timer || 0} วิ)`
        : '⚖️ ศาลาตราชั่งดาราจักร';
    }
    const msb = q('#mMobaStagePill');
    if (msb) msb.textContent = badge.textContent;
  }

  function startMobileLiveLoop() {
    if (state.liveRafId !== null) return;
    state.lastRafTs = performance.now();
    const renderTick = (nowTs) => {
      if (state.destroyed) return;
      state.liveRafId = requestAnimationFrame(renderTick);
      try {
        const rawDtMs = Math.max(4, Math.min(80, (nowTs || performance.now()) - (state.lastRafTs || nowTs || performance.now())));
        state.lastRafTs = nowTs || performance.now();
        const dt = rawDtMs / 1000;

        // Auto frame-pacing: enable lowFx if frame time exceeds 28.5ms (<35 FPS) for >2s
        if (rawDtMs > 28.5) {
          state.lowFpsAccumMs += rawDtMs;
          if (state.lowFpsAccumMs > 2000) state.lowFx = true;
        } else {
          state.lowFpsAccumMs = Math.max(0, state.lowFpsAccumMs - rawDtMs * 0.5);
        }

        if (state.joined && liveCtx) {
          if (liveWrap) {
            const curW = Math.round(liveWrap.clientWidth || 0);
            const curH = Math.round(liveWrap.clientHeight || 0);
            if (liveCanvas.width === 0 || (curW >= 20 && curH >= 20 && (Math.abs(curW - liveW) > 2 || Math.abs(curH - liveH) > 2))) {
              resizeMobileLiveCanvas();
            }
          }
          if (state.liveWorld) {
            const remoteAlpha = 1 - Math.exp(-14 * dt);
            const predMode = (state.liveWorld.mode === 'stage' || state.liveWorld.mode === 'relic_rush' || state.liveWorld.mode === 'dash');
            const predSpeed = state.liveWorld.mode === 'relic_rush' ? 0.24 : (state.liveWorld.mode === 'dash' ? 0.195 : 0.22);
            const hasLocalMove = predMode && !state.spectating && Math.hypot(state.localMoveX, state.localMoveY) > 0.04;

            state.liveWorld.players.forEach(p => {
              const sp = state.smoothPlayers.get(p.id);
              if (sp && typeof sp.tx === 'number') {
                if (p.id === state.playerId && predMode) {
                  // v2.0 Client-Side Prediction + Soft Reconciliation for 0ms local feel
                  if (hasLocalMove) {
                    sp.x = Math.max(0.05, Math.min(0.95, sp.x + state.localMoveX * predSpeed * dt));
                    const pMinY = state.liveWorld.mode === 'dash' ? 0.295 : 0.24;
                    const pMaxY = state.liveWorld.mode === 'dash' ? 0.865 : 0.90;
                    sp.y = Math.max(pMinY, Math.min(pMaxY, sp.y + state.localMoveY * predSpeed * dt));
                    if (Math.abs(state.localMoveX) > 0.08) p.facing = state.localMoveX > 0 ? 1 : -1;
                    p.animPhase = (p.animPhase || 0) + dt * 13;
                  }
                  const err = Math.hypot(sp.tx - sp.x, sp.ty - sp.y);
                  if (err > 0.22) {
                    sp.x = sp.tx; sp.y = sp.ty;
                  } else if (hasLocalMove) {
                    const soft = 1 - Math.exp(-4.5 * dt);
                    sp.x += (sp.tx - sp.x) * soft;
                    sp.y += (sp.ty - sp.y) * soft;
                  } else {
                    sp.x += (sp.tx - sp.x) * remoteAlpha;
                    sp.y += (sp.ty - sp.y) * remoteAlpha;
                  }
                } else {
                  const dist = Math.hypot(sp.tx - sp.x, sp.ty - sp.y);
                  if (dist > 0.28) { sp.x = sp.tx; sp.y = sp.ty; }
                  else { sp.x += (sp.tx - sp.x) * remoteAlpha; sp.y += (sp.ty - sp.y) * remoteAlpha; }
                }
                p.x = sp.x; p.y = sp.y;
              }
            });
            state.liveWorld.time += dt;
            if (state.liveWorld.mode === 'dance' && state.liveWorld.dance && state.liveWorld.dance.active && state.liveWorld.dance.phase === 'play' && state.danceBeatLockedPos < 0) {
              const per = (state.danceBeatPeriod > 0.5) ? state.danceBeatPeriod : (Math.max(1.05, 1.48 - ((state.liveWorld.dance.round || 1) - 1) * 0.045) * 1.15);
              state.danceBeatPos = ((state.danceBeatPos || 0) + dt / per) % 1.0;
            }
            state.liveWorld.localDanceProg = state.mode === 'dance' ? state.danceProg : -1;
            state.liveWorld.localDanceResults = state.mode === 'dance' ? state.danceResults : [];
            state.liveWorld.localDanceAwaitBeat = state.mode === 'dance' ? Boolean(state.danceAwaitingBeat && !state.danceLocked) : false;
            state.liveWorld.localDanceBeatPos = state.danceBeatLockedPos >= 0 ? state.danceBeatLockedPos : state.danceBeatPos;
            state.liveWorld.localDanceBeatLocked = state.danceBeatLockedPos >= 0;
            state.liveWorld.localDanceBeatGrade = state.danceBeatGrade || '';
            state.liveWorld.localDanceFailed = state.mode === 'dance' ? Boolean(state.danceFailed) : false;
            state.liveWorld.localDanceFailIdx = state.mode === 'dance' ? state.danceFailIdx : -1;
            state.liveWorld.localDanceFailAt = state.mode === 'dance' ? state.danceFailAt : 0;
            renderWorldToCanvas(liveCtx, liveW, liveH, state.liveWorld, {
              isMobileView: true,
              isMobaMode: Boolean(state.mobaMode),
              highlightPlayerId: state.playerId,
              lowFx: state.lowFx
            });
          } else {
            liveCtx.fillStyle = '#080D20';
            liveCtx.fillRect(0, 0, liveW, liveH);
            liveCtx.fillStyle = '#AAB5D1';
            liveCtx.font = '700 13px Kanit, sans-serif';
            liveCtx.textAlign = 'center'; liveCtx.textBaseline = 'middle';
            liveCtx.fillText('กำลังเชื่อมภาพสดจากจอใหญ่...', liveW / 2, liveH / 2);
          }
        }
      } catch (err) {}
    };
    state.liveRafId = requestAnimationFrame(renderTick);
  }

  function enterControllerScreen() {
    state.joined = true;
    state.joinPending = false;
    persistSession();
    const portUrl = MascotRegistry.getPortraitUrl(state.avatarId);
    q('#mHeadName').innerHTML = `<img class="m-head-avatar" src="${escapeHtml(portUrl)}" alt="" /><span>${escapeHtml(state.name)}</span>`;
    const mp = q('#mMobaPlayerPill');
    if (mp) mp.innerHTML = `<img class="m-head-avatar" src="${escapeHtml(portUrl)}" alt="" /><span>${escapeHtml(state.name)}</span>`;
    q('#mJoinScreen').classList.add('hidden');
    q('#mCtrlScreen').classList.remove('hidden');
    if (leaveBtn) leaveBtn.classList.remove('hidden');
    if (!isEmbedded && state.mobileMusicOn) {
      MusicEngine.unlock();
      syncMobileMusic();
    }
    // v2.0 Default Full Screen MOBA experience as soon as User joins a room!
    if (!isEmbedded) {
      setMobaMode(true, true);
    } else if (liveWrap) {
      liveWrap.classList.add('expanded');
    }
    scheduleResizeMobileCanvas(40);
    startMobileLiveLoop();
    syncControllerUi();
  }

  const mJoinLoungeBtn = q('#mJoinLoungeBtn');
  if (mJoinLoungeBtn) {
    mJoinLoungeBtn.onclick = () => {
      const raw = q('#mNameInput').value.trim();
      state.name = raw || ('ผู้เล่น ' + Math.floor(10 + Math.random() * 89));
      state.joinPending = true;
      if (!isEmbedded) { MusicEngine.unlock(); playUserSfx('hit'); }
      pulseHaptic(18);
      startLocalLivingLounge();
    };
  }

  q('#mJoinBtn').onclick = () => {
    const raw = q('#mNameInput').value.trim();
    state.name = raw || ('ผู้เล่น ' + Math.floor(10 + Math.random() * 89));
    state.joinPending = true;
    if (!isEmbedded) { MusicEngine.unlock(); playUserSfx('hit'); }
    pulseHaptic(18);
    const jb = q('#mJoinBtn');
    if (!isEmbedded && !state.loungeMode && (!state.conn || !state.conn.open)) {
      // v2.1: If Host hasn't opened the app yet, immediately enter Hostless Living Lounge with 8 lifelike bots!
      startLocalLivingLounge();
      return;
    }
    if (jb) { jb.disabled = true; jb.textContent = '⏳ กำลังยืนยันเข้าห้อง...'; }
    sendToHost({ type: 'join', name: state.name, avatarId: state.avatarId });
    sendToHost({ type: 'request_sync' });
    // Safety release if ack takes > 4s over slow mobile network
    if (!isEmbedded) {
      setTimeout(() => {
        if (state.joinPending && !state.joined && !state.destroyed) {
          state.joinPending = false;
          if (jb) { jb.disabled = false; jb.textContent = '🚀 เข้าห้องเล่นสด!'; }
          setMobileNetState('reconnecting', 'ยังไม่ได้รับการยืนยันจากห้อง — กดลองเข้าห้องอีกครั้ง');
        }
      }, 4500);
    }
  };

  const joyBase = q('#mJoyBase'), joyKnob = q('#mJoyKnob');
  let joyActive = false, lastMoveSent = 0;
  function getLocalJoyDelta(baseEl, clientX, clientY) {
    const rect = baseEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    const rotated = Boolean(mShellEl && mShellEl.classList.contains('moba-rotated'));
    const baseSize = baseEl.clientWidth || (rotated ? rect.height : rect.width) || 140;
    const maxR = baseSize * 0.36;
    let dx = rotated ? rawDy : rawDx;
    let dy = rotated ? -rawDx : rawDy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
    return { dx, dy, maxR };
  }
  function updateJoy(clientX, clientY) {
    const { dx, dy, maxR } = getLocalJoyDelta(joyBase, clientX, clientY);
    joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    const nx = dx / maxR;
    const ny = dy / maxR;
    state.localMoveX = nx;
    state.localMoveY = ny;
    const now = performance.now();
    const delta = Math.hypot(nx - state.lastSentMoveX, ny - state.lastSentMoveY);
    if (now - lastMoveSent > 48 && delta > 0.04) {
      lastMoveSent = now;
      state.lastSentMoveX = nx;
      state.lastSentMoveY = ny;
      sendToHost({ type: 'move', dx: nx, dy: ny });
    }
  }
  function releaseJoy() {
    if (!joyActive) return;
    joyActive = false;
    state.localMoveX = 0; state.localMoveY = 0;
    state.lastSentMoveX = 0; state.lastSentMoveY = 0;
    joyKnob.style.transform = 'translate(-50%, -50%)';
    sendToHost({ type: 'move', dx: 0, dy: 0 });
  }
  joyBase.addEventListener('pointerdown', (e) => { joyActive = true; try { joyBase.setPointerCapture(e.pointerId); } catch (err) {} updateJoy(e.clientX, e.clientY); });
  joyBase.addEventListener('pointermove', (e) => { if (joyActive) updateJoy(e.clientX, e.clientY); });
  joyBase.addEventListener('pointerup', releaseJoy);
  joyBase.addEventListener('pointercancel', releaseJoy);
  joyBase.addEventListener('lostpointercapture', releaseJoy);
  q('#mJumpBtn').onclick = () => { pulseHaptic(14); playUserSfx('jump'); sendToHost({ type: 'jump' }); };
  q('#mCheerBtn').onclick = () => { pulseHaptic(18); playUserSfx('perfect'); sendToHost({ type: 'cheer' }); };

  const mChatInput = q('#mChatInput');
  const mChatSendBtn = q('#mChatSendBtn');
  const mChatEmojiToggle = q('#mChatEmojiToggle');
  const mChatEmojiTray = q('#mChatEmojiTray');
  let lastMobileChatAt = 0;
  function sendMobileChat(rawText) {
    const clean = sanitizeChatText(rawText);
    if (!clean) return;
    const now = performance.now();
    if (now - lastMobileChatAt < 380) return;
    lastMobileChatAt = now;
    pulseHaptic(12);
    playUserSfx('hit');
    sendToHost({ type: 'chat_msg', text: clean });
  }
  if (mChatSendBtn && mChatInput) {
    mChatSendBtn.onclick = () => {
      sendMobileChat(mChatInput.value);
      mChatInput.value = '';
      if (state.mobaMode && state.mobaChatOpen) {
        state.mobaChatOpen = false;
        if (mShellEl) mShellEl.classList.remove('moba-chat-open');
      }
    };
    mChatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        sendMobileChat(mChatInput.value);
        mChatInput.value = '';
        if (state.mobaMode && state.mobaChatOpen) {
          state.mobaChatOpen = false;
          if (mShellEl) mShellEl.classList.remove('moba-chat-open');
        }
      }
    });
  }
  if (mChatEmojiToggle && mChatEmojiTray) {
    mChatEmojiToggle.onclick = () => {
      mChatEmojiTray.classList.toggle('hidden');
    };
    mChatEmojiTray.querySelectorAll('[data-chat-emoji]').forEach(btn => {
      btn.onclick = () => {
        sendMobileChat(btn.getAttribute('data-chat-emoji'));
      };
    });
  }

  container.querySelectorAll('.dance-btn').forEach(btn => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (state.danceLocked || state.danceAwaitingBeat || state.spectating) return;
      state.lastDanceBtnEl = btn;
      pulseHaptic(12);
      playUserSfx('hit');
      sendToHost({ type: 'dance_input', arrow: btn.dataset.arrow });
    });
  });

  const mBeatBtn = q('#mDanceBeatBtn');
  if (mBeatBtn) {
    mBeatBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (state.danceLocked || !state.danceAwaitingBeat || state.spectating) return;
      const tappedPos = Math.max(0, Math.min(1, Number(state.danceBeatPos) || 0));
      // Instant local lock so the bar freezes cleanly right where the user tapped (zero lag/stuck jitter!)
      state.danceBeatLockedPos = tappedPos;
      state.danceAwaitingBeat = false;
      state.danceLocked = true;
      syncControllerUi();
      pulseHaptic(22);
      sendToHost({ type: 'dance_beat', beatPos: Number(tappedPos.toFixed(3)) });
    });
  }

  function pulseDanceOrbButton(kind) {
    const b = state.lastDanceBtnEl;
    if (!b) return;
    b.classList.remove('orb-hit-glow', 'orb-miss-dim');
    void b.offsetWidth;
    b.classList.add(kind === 'miss' ? 'orb-miss-dim' : 'orb-hit-glow');
    setTimeout(() => { if (b) b.classList.remove('orb-hit-glow', 'orb-miss-dim'); }, 320);
  }

  function renderDanceProgress() {
    // Removed 1-4 boxes & ✓/✕ checkmarks — arrow orbs light up warm or dim directly on stage
    const box = q('#mDanceProg');
    if (box) { box.innerHTML = ''; box.classList.add('hidden'); }
  }

  const holdBtn = q('#mHoldBtn');
  function setHolding(val) {
    if (!state.alive || state.finished || state.spectating) val = false;
    if (state.holding === val) return;
    state.holding = val;
    holdBtn.classList.toggle('holding', val);
    if (val) pulseHaptic(12);
    sendToHost({ type: 'aeiou_hold', holding: val });
  }
  holdBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); try { holdBtn.setPointerCapture(e.pointerId); } catch (err) {} setHolding(true); });
  holdBtn.addEventListener('pointerup', () => setHolding(false));
  holdBtn.addEventListener('pointercancel', () => setHolding(false));
  holdBtn.addEventListener('lostpointercapture', () => setHolding(false));

  const dJoyBase = q('#mDashJoyBase'), dJoyKnob = q('#mDashJoyKnob');
  let dJoyActive = false, lastDashMoveSent = 0;
  function updateDashJoy(clientX, clientY) {
    if (!dJoyBase || !dJoyKnob) return;
    const { dx, dy, maxR } = getLocalJoyDelta(dJoyBase, clientX, clientY);
    dJoyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    const nx = dx / maxR;
    const ny = dy / maxR;
    state.localMoveX = nx;
    state.localMoveY = ny;
    const now = performance.now();
    const delta = Math.hypot(nx - state.lastSentMoveX, ny - state.lastSentMoveY);
    if (now - lastDashMoveSent > 45 && delta > 0.035) {
      lastDashMoveSent = now;
      state.lastSentMoveX = nx;
      state.lastSentMoveY = ny;
      if (!state.spectating) sendToHost({ type: 'dash_move', dx: nx, dy: ny });
    }
  }
  function releaseDashJoy() {
    if (!dJoyActive) return;
    dJoyActive = false;
    state.localMoveX = 0; state.localMoveY = 0;
    state.lastSentMoveX = 0; state.lastSentMoveY = 0;
    if (dJoyKnob) dJoyKnob.style.transform = 'translate(-50%, -50%)';
    if (!state.spectating) sendToHost({ type: 'dash_move', dx: 0, dy: 0 });
  }
  if (dJoyBase) {
    dJoyBase.addEventListener('pointerdown', (e) => { e.preventDefault(); dJoyActive = true; playUserSfx('tap'); try { dJoyBase.setPointerCapture(e.pointerId); } catch (err) {} updateDashJoy(e.clientX, e.clientY); });
    dJoyBase.addEventListener('pointermove', (e) => { if (dJoyActive) updateDashJoy(e.clientX, e.clientY); });
    dJoyBase.addEventListener('pointerup', releaseDashJoy);
    dJoyBase.addEventListener('pointercancel', releaseDashJoy);
    dJoyBase.addEventListener('lostpointercapture', releaseDashJoy);
  }

  const rJoyBase = q('#mRelicJoyBase'), rJoyKnob = q('#mRelicJoyKnob'), rDashBtn = q('#mRelicDashBtn');
  let rJoyActive = false, lastRelicMoveSent = 0, relicCdTimer = null;
  function updateRelicJoy(clientX, clientY) {
    const { dx, dy, maxR } = getLocalJoyDelta(rJoyBase, clientX, clientY);
    rJoyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    const nx = dx / maxR;
    const ny = dy / maxR;
    state.localMoveX = nx;
    state.localMoveY = ny;
    const now = performance.now();
    const delta = Math.hypot(nx - state.lastSentMoveX, ny - state.lastSentMoveY);
    if (now - lastRelicMoveSent > 48 && delta > 0.04) {
      lastRelicMoveSent = now;
      state.lastSentMoveX = nx;
      state.lastSentMoveY = ny;
      if (!state.spectating) sendToHost({ type: 'relic_move', dx: nx, dy: ny });
    }
  }
  function releaseRelicJoy() {
    if (!rJoyActive) return;
    rJoyActive = false;
    state.localMoveX = 0; state.localMoveY = 0;
    state.lastSentMoveX = 0; state.lastSentMoveY = 0;
    rJoyKnob.style.transform = 'translate(-50%, -50%)';
    if (!state.spectating) sendToHost({ type: 'relic_move', dx: 0, dy: 0 });
  }
  rJoyBase.addEventListener('pointerdown', (e) => { rJoyActive = true; try { rJoyBase.setPointerCapture(e.pointerId); } catch (err) {} updateRelicJoy(e.clientX, e.clientY); });
  rJoyBase.addEventListener('pointermove', (e) => { if (rJoyActive) updateRelicJoy(e.clientX, e.clientY); });
  rJoyBase.addEventListener('pointerup', releaseRelicJoy);
  rJoyBase.addEventListener('pointercancel', releaseRelicJoy);
  rJoyBase.addEventListener('lostpointercapture', releaseRelicJoy);

  function syncRelicDashCooldownUi() {
    const lbl = q('#mRelicDashLabel');
    const rem = Math.max(0, (state.relicDashCdUntil - performance.now()) / 1000);
    if (rem > 0.05) {
      rDashBtn.classList.add('cooling');
      if (lbl) lbl.textContent = rem.toFixed(1) + ' วิ';
    } else {
      rDashBtn.classList.remove('cooling');
      if (lbl) lbl.textContent = 'พุ่งตัว!';
      if (relicCdTimer !== null) { clearInterval(relicCdTimer); relicCdTimer = null; }
    }
  }

  rDashBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (state.spectating) return;
    if (performance.now() < state.relicDashCdUntil) return;
    state.relicDashCdUntil = performance.now() + 2200;
    pulseHaptic(22);
    playUserSfx('dash');
    sendToHost({ type: 'relic_dash' });
    syncRelicDashCooldownUi();
    if (relicCdTimer !== null) clearInterval(relicCdTimer);
    relicCdTimer = setInterval(syncRelicDashCooldownUi, 120);
  });

  const onWindowBlur = () => { releaseJoy(); releaseDashJoy(); releaseRelicJoy(); setHolding(false); };
  const onVisChange = () => { if (document.hidden) onWindowBlur(); };
  const onWindowResize = () => { if (state.mobaMode) syncMobaOrientation(); if (state.joined) setTimeout(resizeMobileLiveCanvas, 60); };
  const onBeforeUnload = () => { if (state.joined) sendToHost({ type: 'leave' }); };
  window.addEventListener('blur', onWindowBlur);
  document.addEventListener('visibilitychange', onVisChange);
  window.addEventListener('resize', onWindowResize);
  window.addEventListener('orientationchange', onWindowResize);
  window.addEventListener('beforeunload', onBeforeUnload);

  function syncControllerUi() {
    const specBanner = q('#mSpectateBanner');
    if (specBanner) specBanner.classList.toggle('hidden', !state.spectating);

    const pNotice = q('#mPartyNotice');
    if (pNotice) {
      let msg = '';
      if (state.partyPaused) msg = '⏸ พิธีกรพักเกมชั่วคราว — รอเล่นต่อสักครู่';
      else if (state.practiceRound) msg = '🧪 โหมดทดลองเล่น — ซ้อมมือได้เลย รอบนี้ไม่เก็บคะแนน!';
      else if (state.partyState === 'READY_CHECK') msg = '🚀 ปาร์ตี้กำลังจะเริ่ม — เตรียมตัวให้พร้อม!';
      else if (state.partyState === 'COUNTDOWN') msg = '⏳ กำลังนับถอยหลังเริ่มเกม!';
      else if (state.partyState === 'ROUND_RESULTS') msg = `🏆 จบรอบนี้แล้ว คะแนนรวมของคุณ: ${state.partyScore || state.score} แต้ม`;
      else if (state.partyState === 'INTERMISSION') msg = '✨ พักสั้นๆ กำลังเตรียมลุยเกมถัดไป!';
      else if (state.partyState === 'FINAL_RESULTS') msg = `🎉 จบปาร์ตี้แล้ว! คะแนนรวมของคุณ: ${state.partyScore || state.score} แต้ม`;
      pNotice.textContent = msg;
      pNotice.classList.toggle('hidden', !msg);
    }

    q('#mModeStage').classList.toggle('hidden', state.spectating || state.mode !== 'stage');
    const profBtnTop = q('#mMobaProfileBtn');
    if (profBtnTop) profBtnTop.classList.toggle('hidden', state.mode !== 'stage');
    if (state.mode !== 'stage') { const lpm = q('#mLobbyProfileModal'); if (lpm) lpm.classList.add('hidden'); }
    q('#mModeDance').classList.toggle('hidden', state.spectating || state.mode !== 'dance');
    q('#mModeAeiou').classList.toggle('hidden', state.spectating || state.mode !== 'aeiou');
    q('#mModeDash').classList.toggle('hidden', state.spectating || state.mode !== 'dash');
    q('#mModeRelic').classList.toggle('hidden', state.spectating || state.mode !== 'relic_rush');
    const mTr = q('#mModeTrivia'); if (mTr) mTr.classList.toggle('hidden', state.spectating || state.mode !== 'trivia');
    q('#mModeFair').classList.toggle('hidden', state.spectating || state.mode !== 'fair_judgment');

    // Dynamic per-stage fantasy theme on mobile controller & simulator
    let stageTheme = state.mode || 'stage';
    let themeIcon = '🎪';
    let themeText = 'เวทีอิสระ เทศกาลแห่งดวงดาว';
    if (state.mode === 'dance') {
      stageTheme = 'dance';
      themeIcon = '🎵';
      themeText = 'เวทีเต้นเวทมนตร์ กดอัญมณีตามจังหวะ!';
    } else if (state.mode === 'relic_rush') {
      stageTheme = 'relic_rush';
      themeIcon = '💎';
      themeText = 'ลานผลึกเกาะลอยฟ้า เก็บและพุ่งชิงผลึก!';
    } else if (state.mode === 'fair_judgment') {
      stageTheme = 'fair_judgment';
      themeIcon = '⚖️';
      themeText = 'ศาลาสภาดาราจักร แลกเปลี่ยนข้อมูลแล้วตัดสิน!';
    } else if (state.mode === 'aeiou') {
      if (state.aeiouPhase === 'red') {
        stageTheme = 'aeiou_red';
        themeIcon = '🔥';
        themeText = 'บอสกำลังจ้อง! ปล่อยนิ้วหยุดนิ่งทันที!';
      } else if (state.aeiouPhase === 'warn') {
        stageTheme = 'aeiou_warn';
        themeIcon = '⚠️';
        themeText = 'ระวัง! สัตว์ประหลาดกำลังจะหันมา!';
      } else {
        stageTheme = 'aeiou_green';
        themeIcon = '🌿';
        themeText = 'ลานโบราณสถาน กดค้างย่องเข้าเส้นชัย!';
      }
    } else if (state.mode === 'dash') {
      const sid = Math.max(1, Math.min(8, Number(state.dashStageId) || 1));
      stageTheme = 'dash_' + ((sid - 1) % 4 + 1);
      const dashThemes = {
        1: ['🌉', 'ด่าน 1 สะพานไม้ผุ'],
        2: ['🌪️', 'ด่าน 2 พายุสายฟ้า'],
        3: ['🧊', 'ด่าน 3 ลานน้ำแข็งลื่น'],
        4: ['🌋', 'ด่าน 4 ภูเขาไฟลาวา'],
        5: ['⚙️', 'ด่าน 5 โรงงานสายพาน'],
        6: ['🏜️', 'ด่าน 6 ทะเลทรายทรายดูด'],
        7: ['⚡', 'ด่าน 7 ปราสาทเลเซอร์'],
        8: ['🌌', 'ด่าน 8 สะพานอวกาศ']
      };
      themeIcon = (dashThemes[sid] || dashThemes[1])[0];
      themeText = (dashThemes[sid] || dashThemes[1])[1];
    }
    const mShell = q('.mobile-shell');
    const cPane = q('#mControlsPane');
    if (mShell) mShell.dataset.stageTheme = stageTheme;
    if (cPane) cPane.dataset.stageTheme = stageTheme;
    const tIcoEl = q('#mStageThemeIcon');
    const tTxtEl = q('#mStageThemeText');
    if (tIcoEl) tIcoEl.textContent = themeIcon;
    if (tTxtEl) tTxtEl.textContent = themeText;

    if (state.mode === 'aeiou') {
      const pill = q('#mAeiouStatus');
      pill.className = 'aeiou-status-pill';
      holdBtn.classList.toggle('dead', !state.alive || state.finished);
      holdBtn.classList.toggle('is-warn', state.alive && !state.finished && state.aeiouPhase === 'warn');
      holdBtn.classList.toggle('is-red', state.alive && !state.finished && state.aeiouPhase === 'red');
      if (!state.alive) { pill.classList.add('aeiou-red'); pill.textContent = '💥 ตกรอบแล้ว! รอรอบถัดไปนะ'; }
      else if (state.finished) { pill.classList.add('aeiou-green'); pill.textContent = '🏁 เข้าเส้นชัยแล้ว! สุดยอด!'; }
      else if (state.aeiouPhase === 'red') { pill.classList.add('aeiou-red'); pill.textContent = '🚨 หยุดนิ่ง! ปล่อยนิ้วทันที!'; }
      else if (state.aeiouPhase === 'intermission') { pill.classList.add('aeiou-warn'); pill.textContent = '✨ เตรียมเจอบอสตัวต่อไป!'; }
      else if (state.aeiouPhase === 'warn') { pill.classList.add('aeiou-warn'); pill.textContent = '🟡 ระวัง! เตรียมปล่อยนิ้ว!'; }
      else { pill.classList.add('aeiou-green'); pill.textContent = '🟢 กดค้างเพื่อเดินหน้าเลย!'; }
    }
    if (state.mode === 'dash') {
      const sid = Math.max(1, Math.min(8, Number(state.dashStageId) || 1));
      q('#mDashTitle').textContent = state.finished ? '🏁 เข้าเส้นชัยด่านนี้แล้ว!' : ('🏃 ' + state.dashTitle);
      q('#mDashTip').textContent = state.finished ? 'รอเพื่อนๆ หรือเตรียมลุยด่านต่อไป!' : state.dashTip;
      const dJoyEl = q('#mDashJoyBase');
      if (dJoyEl) dJoyEl.dataset.dashStage = String(sid);
    }
    if (state.mode === 'dance') {
      const bb = q('#mDanceBeatBtn');
      if (bb) bb.classList.toggle('beat-ready', Boolean(state.danceAwaitingBeat && !state.danceLocked));
    }
    if (state.mode === 'relic_rush') {
      const pill = q('#mRelicCarry');
      const total = (state.relicNormal || 0) + (state.relicRare || 0);
      if (pill) {
        pill.classList.toggle('has-rare', (state.relicRare || 0) > 0);
        if (total >= 3) pill.textContent = `🎒 เต็มแล้ว! (${total}/3${state.relicRare ? ' มีผลึกทอง!' : ''}) รีบไปฝากที่แท่นซ้าย–ขวา!`;
        else if (state.relicRare > 0) pill.textContent = `🌟 ถือผลึกทองอยู่! (${total}/3) ระวังโดนชน รีบฝากเลย!`;
        else if (total > 0) pill.textContent = `💎 ถืออยู่: ${total} / 3 ชิ้น นำไปฝากที่แท่นเพื่อรับแต้ม`;
        else pill.textContent = '💎 ถืออยู่: 0 / 3 เก็บผลึกแล้วนำไปฝากที่แท่น!';
      }
    }
    if (state.mode === 'trivia') renderMobileTriviaUi();
    if (state.mode === 'fair_judgment') renderMobileFairUi();
  }


  function pulseSoftDanceFlash(kind) {
    if (!mShellEl) return;
    mShellEl.classList.remove('dance-soft-ok', 'dance-soft-miss');
    void mShellEl.offsetWidth;
    mShellEl.classList.add(kind === 'miss' ? 'dance-soft-miss' : 'dance-soft-ok');
    setTimeout(() => { if (mShellEl) mShellEl.classList.remove('dance-soft-ok', 'dance-soft-miss'); }, 340);
  }

  function renderMiniScoreDash() {
    // Removed per user request to keep player stage uncluttered
  }

  function renderMobileTriviaUi() {
    const box = q('#mModeTrivia');
    if (!box) return;
    const tr = state.triviaData;
    if (!tr || !tr.active || !tr.question) {
      box.innerHTML = '<div class="m-trivia-wait">❓ รอพิธีกรเริ่มเกม รู้มั้ย?...</div>';
      return;
    }
    const qObj = tr.question;
    const isReveal = tr.phase === 'reveal';
    const letters = ['A', 'B', 'C', 'D'];
    const diffLbl = qObj.diff === 'easy' ? 'ง่าย' : (qObj.diff === 'medium' ? 'ปานกลาง' : 'ยาก');

    const statusInline = !state.alive
      ? '<span class="m-trivia-elim-inline">💥 ตกรอบแล้ว (ชมสด)</span>'
      : (isReveal
          ? `<span class="m-trivia-reveal-inline">${escapeHtml(tr.revealMsg || '✨ เฉลยแล้ว!')}</span>`
          : `<span class="m-trivia-timer-inline">⏱ ${tr.timer || 0} วิ</span>`);

    const btnsHtml = (qObj.choices || []).map((txt, idx) => {
      const picked = state.triviaPicked === idx;
      const isCorr = isReveal && qObj.answerIdx === idx;
      const isWrong = isReveal && qObj.answerIdx !== idx;
      const cls = ['m-trivia-btn', 'tc-' + letters[idx].toLowerCase(), picked ? 'picked' : '', isCorr ? 'is-correct' : '', isWrong ? 'is-wrong' : ''].filter(Boolean).join(' ');
      const disabled = (!state.alive || isReveal || state.spectating) ? 'disabled' : '';
      return `<button type="button" class="${cls}" data-tr-idx="${idx}" ${disabled}><span class="tc-badge">${letters[idx]}</span><span class="tc-text">${escapeHtml(txt)}</span></button>`;
    }).join('');

    box.innerHTML = `
      <div class="m-trivia-head">
        <span>ข้อ ${(tr.qIndex || 0) + 1}/${tr.total || 10}</span>
        ${statusInline}
      </div>
      <div class="m-trivia-q">${escapeHtml(qObj.q)}</div>
      <div class="m-trivia-grid">${btnsHtml}</div>
    `;

    box.querySelectorAll('[data-tr-idx]').forEach(btn => {
      btn.onclick = () => {
        if (!state.alive || isReveal || state.spectating) return;
        const idx = Number(btn.getAttribute('data-tr-idx'));
        state.triviaPicked = idx;
        pulseHaptic(14);
        playUserSfx('hit');
        sendToHost({ type: 'trivia_answer', choiceIdx: idx });
        renderMobileTriviaUi();
      };
    });
  }

  function renderMobileFairUi() {
    const box = q('#mModeFair');
    if (!box) return;
    if (state.fairReveal) {
      const rv = state.fairReveal;
      box.innerHTML = `
        <div class="m-fj-locked-card">
          <div style="font-size:1.2rem;margin-bottom:4px;">${rv.isPractice ? '🧪 จบรอบทดลองแล้ว! (ไม่เก็บคะแนน)' : ('⚖️ เฉลยผลแล้ว! +' + (rv.gained || 0) + ' แต้ม')}</div>
          <div style="color:var(--warm-ivory);margin-bottom:6px;">มติทีม: ${escapeHtml(rv.verdictLabel || '')}</div>
          <div style="font-size:0.78rem;color:var(--sun-gold-bright);">คะแนนทีม: ${rv.teamTotal || 0} ${escapeHtml(rv.explanation || '')}</div>
        </div>
      `;
      return;
    }
    const fd = state.fairData;
    if (!fd || !fd.clue) {
      box.innerHTML = '<div style="text-align:center;font-size:0.86rem;color:var(--muted-lavender);padding:12px;">⚖️ รอรับข้อมูลลับเฉพาะของคุณเมื่อเริ่มเกม...</div>';
      return;
    }
    const choicesHtml = (fd.choices || []).map((c, idx) => `
      <button type="button" class="m-fj-choice-btn ${state.fairPickChoice === c.id ? 'selected' : ''}" data-fj-choice="${escapeHtml(c.id)}" ${state.fairLocked ? 'disabled' : ''}>
        <span class="fj-choice-key">${idx + 1}</span>
        <span>${escapeHtml(c.label)}</span>
      </button>
    `).join('');
    const reasonsHtml = (fd.reasons || []).map(r => `
      <button type="button" class="m-fj-reason-btn ${state.fairPickReason === r.id ? 'selected' : ''}" data-fj-reason="${escapeHtml(r.id)}" ${state.fairLocked ? 'disabled' : ''}>
        ${escapeHtml(r.label)}
      </button>
    `).join('');
    const actionBlock = state.fairLocked
      ? `<div class="m-fj-locked-card">✓ ยืนยันคำตัดสินแล้ว! รอเพื่อนในห้องครบหรือหมดเวลา 1 นาที</div>`
      : `<button type="button" class="btn gold" id="mFairConfirmBtn" style="width:100%;min-height:48px;font-size:0.98rem;" ${(!state.fairPickChoice || !state.fairPickReason) ? 'disabled' : ''}>⚖️ ยืนยันคำตัดสิน</button>`;

    box.innerHTML = `
      <div class="m-fj-clue-card">
        <div class="m-fj-clue-head">
          <span>🔍 ข้อมูลเฉพาะคุณ (${escapeHtml(fd.clue.tag)})</span>
          <button type="button" class="btn sm cyan" id="mFairPingBtn" style="padding:2px 8px;font-size:0.7rem;" ${state.fairPinged ? 'disabled' : ''}>${state.fairPinged ? '✓ แชร์หัวข้อแล้ว' : '💬 แชร์หัวข้อ'}</button>
        </div>
        <div class="m-fj-clue-text">${escapeHtml(fd.clue.text)}</div>
      </div>
      <div class="m-fj-section-lbl">1) เลือกทางออกที่เป็นธรรมที่สุด</div>
      ${choicesHtml}
      <div class="m-fj-section-lbl">2) เลือกเหตุผลสนับสนุนหลัก</div>
      ${reasonsHtml}
      ${actionBlock}
    `;

    const pingBtn = box.querySelector('#mFairPingBtn');
    if (pingBtn) {
      pingBtn.onclick = () => {
        if (state.fairPinged || state.spectating) return;
        state.fairPinged = true;
        pulseHaptic(14);
        sendToHost({ type: 'fj_ping_topic' });
        renderMobileFairUi();
      };
    }
    box.querySelectorAll('[data-fj-choice]').forEach(btn => {
      btn.onclick = () => {
        if (state.fairLocked) return;
        state.fairPickChoice = btn.getAttribute('data-fj-choice');
        pulseHaptic(12);
        renderMobileFairUi();
      };
    });
    box.querySelectorAll('[data-fj-reason]').forEach(btn => {
      btn.onclick = () => {
        if (state.fairLocked) return;
        state.fairPickReason = btn.getAttribute('data-fj-reason');
        pulseHaptic(12);
        renderMobileFairUi();
      };
    });
    const confBtn = box.querySelector('#mFairConfirmBtn');
    if (confBtn) {
      confBtn.onclick = () => {
        if (state.fairLocked || !state.fairPickChoice || !state.fairPickReason || state.spectating) return;
        state.fairLocked = true;
        pulseHaptic([25, 20, 35]);
        playUserSfx('perfect');
        sendToHost({ type: 'fj_vote', choiceId: state.fairPickChoice, reasonId: state.fairPickReason });
        renderMobileFairUi();
      };
    }
  }


  // ============================================================================
  // v2.1 Hostless 24/7 Living Lounge Engine (8 Lifelike Bots + 5-Min Practice Unlock)
  // ============================================================================
  const offlineStorageKey = 'ptd_host_offline_since_' + targetRoom;

  function markHostOfflineTimestamp() {
    if (state.hostOfflineSince > 0) return state.hostOfflineSince;
    let savedTs = 0;
    try { savedTs = Number(localStorage.getItem(offlineStorageKey)) || 0; } catch (e) {}
    const now = Date.now();
    // Reuse recent offline timestamp (within 6 hours) so accidental page refresh keeps countdown accurate
    if (savedTs > 0 && (now - savedTs) >= 0 && (now - savedTs) < 6 * 60 * 60 * 1000) {
      state.hostOfflineSince = savedTs;
    } else {
      state.hostOfflineSince = now;
      try { localStorage.setItem(offlineStorageKey, String(now)); } catch (e) {}
    }
    return state.hostOfflineSince;
  }

  function formatCountdownMs(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const mm = Math.floor(totalSec / 60);
    const ss = totalSec % 60;
    return mm + ':' + String(ss).padStart(2, '0');
  }

  function syncLoungeCountdownUi() {
    const btn = q('#mMobaLoungeBtn');
    const stopBtn = q('#mLpStopBtn');
    if (stopBtn) stopBtn.classList.toggle('hidden', !state.loungePracticeRunning);
    if (!btn) return;
    if (!state.loungeMode) {
      btn.classList.add('hidden');
      return;
    }
    btn.classList.remove('hidden');
    if (state.loungePracticeRunning) {
      btn.textContent = '⏹ หยุดซ้อม';
      btn.classList.add('red');
      btn.classList.remove('gold', 'cyan');
      return;
    }
    const delayMs = (typeof HOST_OFFLINE_PRACTICE_DELAY_MS === 'number') ? HOST_OFFLINE_PRACTICE_DELAY_MS : 300000;
    const elapsed = Date.now() - (state.hostOfflineSince || Date.now());
    const rem = Math.max(0, delayMs - elapsed);
    if (rem <= 0) {
      const justUnlocked = !state.loungePracticeUnlocked;
      state.loungePracticeUnlocked = true;
      btn.textContent = '🧪 แข่งกับบอท';
      btn.classList.remove('red', 'gold');
      btn.classList.add('cyan');
      if (justUnlocked) {
        if (typeof showAstralToast === 'function') {
          showAstralToast('🧪 โฮสต์ไม่ออนเกิน 5 นาทีแล้ว! แตะปุ่ม "🧪 แข่งกับบอท" เพื่อทดลองแข่งได้เลย', 4800);
        }
        if (typeof BotDialogueEngine !== 'undefined') BotDialogueEngine.announcePracticeUnlocked();
      }
    } else {
      state.loungePracticeUnlocked = false;
      btn.textContent = '⏳ รอโฮสต์ ' + formatCountdownMs(rem);
      btn.classList.remove('red', 'cyan');
      btn.classList.add('gold');
    }
  }

  function startLoungePracticeGame(gameKey) {
    if (!state.loungeMode || !state.loungePracticeUnlocked) return;
    state.loungePracticeMenuOpen = false;
    const menu = q('#mLoungePracticeMenu');
    if (menu) menu.classList.add('hidden');

    // Ensure at least 8 easy-medium bots are present for the practice match
    let botCount = 0;
    HOST.players.forEach(p => { if (p && p.isBot) botCount++; });
    if (botCount < 8) spawnLivingLoungeBots(8 - botCount);

    state.loungePracticeRunning = true;
    switchMode(gameKey, false);
    if (gameKey === 'dance') startDanceGame(false, true);
    else if (gameKey === 'aeiou') startAeiouGame(false, true);
    else if (gameKey === 'dash') startDashGame(false, true);
    else if (gameKey === 'relic_rush') startRelicRushGame(false, true);
    else if (gameKey === 'trivia') startTriviaGame(false, true);
    else if (gameKey === 'fair_judgment') startFairJudgmentGame(false, true);
    syncLoungeCountdownUi();
  }

  function stopLoungePracticeGame() {
    if (!state.loungeMode) return;
    state.loungePracticeRunning = false;
    GameRegistry.stopAll(true);
    switchMode('stage', false);
    syncLoungeCountdownUi();
  }

  function spawnLivingLoungeBots(countNeeded = 8) {
    const mascotPool = [46, 47, 48, 49, 50, 51, 0, 1, 2, 12, 24, 36];
    const startIdx = HOST.players.size;
    for (let i = 0; i < countNeeded; i++) {
      const idx = startIdx + i;
      const id = 'lounge_bot_' + Date.now() + '_' + i + '_' + Math.floor(Math.random() * 999);
      const name = BOT_NAMES[idx % BOT_NAMES.length];
      const avId = mascotPool[idx % mascotPool.length] % AVATARS.length;
      const skill = (i % 2 === 0) ? 'easy' : 'medium';
      const bot = createPlayer(id, name, avId, true, skill);
      if (bot) {
        bot.x = 0.14 + ((i + 0.5) / Math.max(1, countNeeded)) * 0.72;
        bot.y = 0.38 + (i % 3) * 0.16;
      }
    }
  }

  function stopLocalLivingLounge(keepSession = false) {
    if (!state.loungeMode) return;
    state.loungeMode = false;
    state.loungePracticeRunning = false;
    state.loungePracticeMenuOpen = false;
    if (state.loungeTickTimer !== null) { clearInterval(state.loungeTickTimer); state.loungeTickTimer = null; }
    if (state.loungeProbeTimer !== null) { clearInterval(state.loungeProbeTimer); state.loungeProbeTimer = null; }
    if (state.loungeFallbackTimer !== null) { clearTimeout(state.loungeFallbackTimer); state.loungeFallbackTimer = null; }
    const menu = q('#mLoungePracticeMenu');
    if (menu) menu.classList.add('hidden');
    if (state.loungeConn) {
      state.loungeConn.open = false;
      if (HOST.conns) HOST.conns.delete(state.loungeConn);
      if (typeof NetworkAdapter !== 'undefined') NetworkAdapter.onConnDrop(state.loungeConn.peer);
      state.loungeConn = null;
    }
    if (HOST.isLocalLounge) {
      LoopController.stop();
      GameRegistry.stopAll(true);
      HOST.players.clear();
      HOST.isLocalLounge = false;
    }
    if (window.onLocalLoungePracticeEnded) window.onLocalLoungePracticeEnded = null;
    syncLoungeCountdownUi();
  }

  function startLocalLivingLounge() {
    if (isEmbedded || state.destroyed || state.loungeMode) return;
    clearReconnectTimer();
    stopClientHeartbeatAndWatchdog();
    state.loungeMode = true;
    // Close an already-open Host data channel: this choice is a local lounge,
    // not a parallel live-room session. Keep PeerJS signalling alive for probes.
    if (state.conn) { try { state.conn.close(); } catch (e) {} state.conn = null; }
    markHostOfflineTimestamp();

    // Cleanly boot isolated local world on player's device (never touches HostPersistence or Host PeerJS ID)
    HOST.isLocalLounge = true;
    HOST.roomCode = state.roomCode;
    HOST.mode = 'stage';
    HOST.players.clear();
    if (typeof BotDialogueEngine !== 'undefined') BotDialogueEngine.reset();

    const lc = {
      peer: 'lounge_' + generateSecureHex(6),
      open: true,
      isLocalSim: true,
      send(data) { handleServerData(data); }
    };
    state.loungeConn = lc;
    if (HOST.conns) HOST.conns.add(lc);

    // Spawn 8 lifelike human-like bots (easy-medium only)
    const botTotal = (typeof LOUNGE_DEFAULT_BOT_COUNT === 'number') ? LOUNGE_DEFAULT_BOT_COUNT : 8;
    spawnLivingLoungeBots(botTotal);

    LoopController.start();

    // Register local human player via standard Milestone B join handler
    if (!state.name) state.name = 'ผู้เล่น ' + Math.floor(10 + Math.random() * 89);
    sendToHost({ type: 'join', name: state.name, avatarId: state.avatarId });
    sendToHost({ type: 'request_sync' });

    // Trigger warm bot greetings to the newly arrived player
    setTimeout(() => {
      if (!state.loungeMode || state.destroyed) return;
      const hp = HOST.players.get(state.playerId);
      if (hp && typeof BotDialogueEngine !== 'undefined') BotDialogueEngine.greetHumanPlayer(hp);
    }, 350);

    setMobileNetState('lounge', '');

    window.onLocalLoungePracticeEnded = (opts) => {
      if (!state.loungeMode || state.destroyed) return;
      state.loungePracticeRunning = false;
      setTimeout(() => {
        if (!state.loungeMode || state.destroyed || state.loungePracticeRunning) return;
        switchMode('stage', false);
        syncLoungeCountdownUi();
        if (typeof BotDialogueEngine !== 'undefined') BotDialogueEngine.announcePracticeUnlocked();
      }, opts && opts.completed ? 2600 : 200);
    };

    syncLoungeCountdownUi();
    if (state.loungeTickTimer !== null) clearInterval(state.loungeTickTimer);
    state.loungeTickTimer = setInterval(syncLoungeCountdownUi, 1000);

    // Quietly probe for real Host every 14s (unless this is pure public LOUNGE or mid-practice)
    if (state.roomCode !== 'LOUNGE') {
      if (state.loungeProbeTimer !== null) clearInterval(state.loungeProbeTimer);
      state.loungeProbeTimer = setInterval(() => {
        if (!state.loungeMode || state.destroyed || state.roomClosed || state.loungePracticeRunning) return;
        if (state.conn && state.conn.open) return;
        if (typeof window.Peer !== 'function') return;
        try {
          if (state.peer && !state.peer.destroyed && state.peer.open) {
            const probe = state.peer.connect('PARTYGAME_' + state.roomCode, { reliable: true });
            probe.on('open', () => {
              if (state.destroyed || state.roomClosed) { try { probe.close(); } catch (e) {} return; }
              stopLocalLivingLounge(true);
              try { localStorage.removeItem(offlineStorageKey); } catch (e) {}
              state.conn = probe;
              state.reconnectAttempts = 0;
              state.lastHostSeenAt = Date.now();
              setMobileNetState('connected', '');
              startClientHeartbeatAndWatchdog();
              sendToHost({ type: 'request_sync' });
              sendToHost({ type: 'join', name: state.name, avatarId: state.avatarId });
              if (typeof showAstralToast === 'function') {
                showAstralToast('👑 โฮสต์ออนไลน์แล้ว! พาเข้าห้องจริงเรียบร้อย', 3800);
              }
            });
            probe.on('data', (data) => handleServerData(data));
            probe.on('close', () => {
              if (state.conn === probe) {
                state.conn = null;
                if (!state.roomClosed) scheduleReconnect('การเชื่อมต่อหลุด');
              }
            });
            probe.on('error', () => { try { probe.close(); } catch (e) {} });
          }
        } catch (e) {}
      }, 14000);
    }

    if (typeof showAstralToast === 'function') {
      showAstralToast('🎪 เข้าลานรอโฮสต์พร้อมบอท 8 ตัวแล้ว! เดินเล่นและพิมพ์คุยได้เลย', 3600);
    }
  }

  const mMobaLoungeBtn = q('#mMobaLoungeBtn');
  const mLoungePracticeMenu = q('#mLoungePracticeMenu');
  const mLpCloseBtn = q('#mLpCloseBtn');
  const mLpStopBtn = q('#mLpStopBtn');

  if (mMobaLoungeBtn) {
    mMobaLoungeBtn.onclick = () => {
      if (!state.loungeMode) return;
      if (state.loungePracticeRunning) {
        stopLoungePracticeGame();
        return;
      }
      if (!state.loungePracticeUnlocked) {
        const delayMs = (typeof HOST_OFFLINE_PRACTICE_DELAY_MS === 'number') ? HOST_OFFLINE_PRACTICE_DELAY_MS : 300000;
        const rem = Math.max(0, delayMs - (Date.now() - (state.hostOfflineSince || Date.now())));
        if (typeof showAstralToast === 'function') {
          showAstralToast('⏳ โฮสต์ยังไม่ออน — รออีก ' + formatCountdownMs(rem) + ' นาที จะปลดล็อกทดลองแข่งกับบอทได้', 3200);
        }
        return;
      }
      state.loungePracticeMenuOpen = !state.loungePracticeMenuOpen;
      if (mLoungePracticeMenu) mLoungePracticeMenu.classList.toggle('hidden', !state.loungePracticeMenuOpen);
    };
  }
  if (mLpCloseBtn && mLoungePracticeMenu) {
    mLpCloseBtn.onclick = () => {
      state.loungePracticeMenuOpen = false;
      mLoungePracticeMenu.classList.add('hidden');
    };
  }
  if (mLpStopBtn) mLpStopBtn.onclick = stopLoungePracticeGame;
  if (mLoungePracticeMenu) {
    mLoungePracticeMenu.querySelectorAll('[data-lp-game]').forEach(btn => {
      btn.onclick = () => startLoungePracticeGame(btn.getAttribute('data-lp-game'));
    });
  }

  if (!isEmbedded) {
    if (targetRoom === 'LOUNGE') {
      markHostOfflineTimestamp();
      const chip = q('#mJoinNetChip');
      if (chip) { chip.textContent = '🎪 ลานรอโฮสต์พร้อมบอท 8 ตัว — กดเข้าเล่นได้เลย!'; chip.style.color = '#67e8f9'; }
      if (window._ptdLauncherPrefill && window._ptdLauncherPrefill.autoJoin) {
        window._ptdLauncherPrefill = null;
        setTimeout(() => { if (!state.destroyed && !state.joined) startLocalLivingLounge(); }, 60);
      }
    } else {
      const wantsAutoJoin = Boolean(window._ptdLauncherPrefill && window._ptdLauncherPrefill.autoJoin);
      window._ptdLauncherPrefill = null;
      connectPeer();
      if (wantsAutoJoin) {
        let tries = 0;
        const autoJoinPoll = setInterval(() => {
          tries++;
          if (state.destroyed || state.joined) { clearInterval(autoJoinPoll); return; }
          if (state.conn && state.conn.open) {
            clearInterval(autoJoinPoll);
            const jb = q('#mJoinBtn');
            if (jb) jb.click();
          } else if (tries >= 14) {
            clearInterval(autoJoinPoll);
            markHostOfflineTimestamp();
            startLocalLivingLounge();
          }
        }, 180);
      }
      state.loungeFallbackTimer = setTimeout(() => {
        if (!state.destroyed && !state.joined && (!state.conn || !state.conn.open)) {
          markHostOfflineTimestamp();
          const chip = q('#mJoinNetChip');
          if (chip) {
            chip.textContent = '🎪 โฮสต์ยังไม่เปิดแอป — กดเข้าเดินเล่นคุยกับบอท 8 ตัวได้เลย!';
            chip.style.color = '#67e8f9';
          }
        }
      }, 3500);
    }
  }

  const api = {
    playerId: state.playerId,
    handleBackKey() {
      if (state.mobaChatOpen) {
        state.mobaChatOpen = false;
        if (mShellEl) mShellEl.classList.remove('moba-chat-open');
        return true;
      }
      if (state.mobaEmojiOpen) {
        state.mobaEmojiOpen = false;
        if (mMobaQuickEmojiTray) mMobaQuickEmojiTray.classList.add('hidden');
        return true;
      }
      if (state.mobaMode) {
        setMobaMode(false);
        return true;
      }
      return false;
    },
    onFairPrivateClue(pkg) {
      if (!pkg || !pkg.clue) return;
      state.fairData = pkg;
      state.fairReveal = null;
      state.fairPinged = false;
      if (pkg.lockedVote) {
        state.fairPickChoice = pkg.lockedVote.choiceId || '';
        state.fairPickReason = pkg.lockedVote.reasonId || '';
        state.fairLocked = true;
      } else {
        state.fairPickChoice = '';
        state.fairPickReason = '';
        state.fairLocked = false;
      }
      if (pkg.roundId) state.currentRoundId = pkg.roundId;
      pulseHaptic(22);
      playUserSfx('hit');
      syncControllerUi();
    },
    onHostHeartbeat(hb) {
      if (!hb) return;
      state.lastHostSeenAt = Date.now();
      if (hb.roundId) state.currentRoundId = hb.roundId;
      if (hb.hostSessionId) {
        if (state.hostSessionId && state.hostSessionId !== hb.hostSessionId && state.joined) {
          state.hostSessionId = hb.hostSessionId;
          sendToHost({ type: 'join', name: state.name, avatarId: state.avatarId });
        } else {
          state.hostSessionId = hb.hostSessionId;
        }
      }
      const chip = q('#mJoinNetChip');
      if (chip && state.netState === 'connected' && !state.joined) {
        chip.textContent = state.rttMs !== null ? `● เชื่อมต่อแล้ว (${state.rttMs} ms)` : '● เชื่อมต่อห้องแล้ว';
      }
    },
    onJoinAck(ack) {
      if (!ack) return;
      state.lastHostSeenAt = Date.now();
      if (ack.hostSessionId) state.hostSessionId = ack.hostSessionId;
      if (ack.playerId) { state.playerId = ack.playerId; api.playerId = ack.playerId; }
      if (ack.sessionToken) state.sessionToken = ack.sessionToken;
      if (typeof ack.score === 'number') {
        state.score = ack.score;
        q('#mHeadScore').textContent = ack.score + ' แต้ม';
        const ms = q('#mMobaScorePill');
        if (ms) ms.textContent = ack.score + ' แต้ม';
      }
      if (typeof ack.partyScore === 'number') state.partyScore = ack.partyScore;
      if (typeof ack.relicNormal === 'number') state.relicNormal = ack.relicNormal;
      if (typeof ack.relicRare === 'number') state.relicRare = ack.relicRare;
      if (ack.roundId) state.currentRoundId = ack.roundId;
      state.spectating = Boolean(ack.spectating);
      const jb = q('#mJoinBtn');
      if (jb) { jb.disabled = false; jb.textContent = '🚀 เข้าห้องเล่นสด!'; }
      enterControllerScreen();
    },
    onHostState(data) {
      state.mode = data.mode;
      if (data.roundId) state.currentRoundId = data.roundId;
      if (typeof data.climax === 'boolean') state.climaxMode = data.climax;
      if (typeof data.practice === 'boolean') state.practiceRound = data.practice;
      if (data.party) {
        state.partyState = data.party.state || 'LOBBY';
        state.partyPaused = Boolean(data.party.paused);
      }
      if (data.dance) {
        state.danceSeqLen = data.dance.seqLen || 5;
        state.danceRound = data.dance.round || 1;
        q('#mDanceTitle').textContent = (data.dance.active && data.dance.phase === 'play')
          ? `🎵 รอบ ${data.dance.round}/${data.dance.totalRounds} — กดลูกศรตามจอด้านบนเลย!`
          : '🎵 รอเริ่มรอบเต้น...';
        if (!data.dance.active) state.spectating = false;
      }
      if (data.aeiou) {
        const prevPhase = state.aeiouPhase;
        state.aeiouPhase = data.aeiou.phase;
        if (prevPhase !== 'red' && state.aeiouPhase === 'red') { pulseHaptic([35, 30, 35]); playUserSfx('warn'); }
        if (!data.aeiou.active) { state.alive = true; state.finished = false; state.spectating = false; }
      }
      if (data.dash) {
        state.dashStageId = data.dash.stageId || 1;
        state.dashTitle = data.dash.stageTitle || state.dashTitle;
        state.dashTip = data.dash.stageTip || state.dashTip;
        prepareMobileDashStageAssets(state.dashStageId);
        prepareMobileDashStageAssets(data.dash.nextStageId);
        if (!data.dash.active) { state.alive = true; state.finished = false; state.spectating = false; }
      }
      if (data.relic && !data.relic.active) {
        state.relicNormal = 0; state.relicRare = 0; state.spectating = false;
      }
      if (data.trivia) {
        state.triviaQIdx = Number(data.trivia.qIndex) || 0;
        const prevKey = state.triviaLastQKey;
        const qKey = data.trivia.active ? (data.trivia.qIndex + '_' + data.trivia.phase) : 'idle';
        state.triviaData = data.trivia;
        if (!data.trivia.active) { state.alive = true; state.finished = false; state.spectating = false; state.triviaPicked = -1; }
        else if (qKey !== prevKey && data.trivia.phase === 'question') { state.triviaPicked = -1; }
        state.triviaLastQKey = qKey;
      }
      if (data.fair && !data.fair.active) {
        state.fairData = null; state.fairReveal = null; state.fairLocked = false; state.spectating = false;
      }
      if (state.mode === 'stage') state.spectating = false;
      syncMobileMusic();
      syncControllerUi();
    },
    onLiveFrame(frame) {
      if (!frame || typeof frame !== 'object') return;
      if (frame.roundId) state.currentRoundId = frame.roundId;
      state.liveWorld = decodeLiveFrame(frame);
      if (frame.dash) {
        prepareMobileDashStageAssets(frame.dash.stageId);
        prepareMobileDashStageAssets(frame.dash.nextStageId);
      }
      let uiDirty = false;
      let audioDirty = false;
      if (state.spectating && state.liveWorld.players.some(p => p.id === state.playerId)) {
        state.spectating = false;
        uiDirty = true;
      }
      if (frame.mode && frame.mode !== state.mode) {
        state.mode = frame.mode;
        uiDirty = true;
        audioDirty = true;
      }
      if (frame.dash && frame.dash.stageId && frame.dash.stageId !== state.dashStageId) {
        state.dashStageId = frame.dash.stageId;
        uiDirty = true;
        audioDirty = true;
      }
      if (frame.aeiou && frame.aeiou.phase && frame.aeiou.phase !== state.aeiouPhase) {
        if (state.aeiouPhase !== 'red' && frame.aeiou.phase === 'red') { pulseHaptic([35, 30, 35]); playUserSfx('warn'); }
        state.aeiouPhase = frame.aeiou.phase;
        uiDirty = true;
        audioDirty = true;
      }
      if (frame.partyState && frame.partyState !== state.partyState) {
        state.partyState = frame.partyState;
        uiDirty = true;
        audioDirty = true;
      }
      if (typeof frame.partyPaused === 'boolean' && frame.partyPaused !== state.partyPaused) {
        state.partyPaused = frame.partyPaused;
        uiDirty = true;
        audioDirty = true;
      }
      if (typeof frame.practice === 'boolean' && frame.practice !== state.practiceRound) {
        state.practiceRound = frame.practice;
        uiDirty = true;
      }
      if (frame.dance) {
        if (frame.dance.beatPeriod && frame.dance.beatPeriod > 0.5) {
          state.danceBeatPeriod = Number(frame.dance.beatPeriod);
        }
        if (frame.dance.round && frame.dance.round !== state.danceRound) {
          state.danceRound = frame.dance.round;
          audioDirty = true;
        }
        const rk = String(frame.dance.round || 0) + '_' + String(frame.dance.phase || 'idle');
        if (frame.dance.phase === 'play') {
          const hostPos = Number(frame.dance.beatPos);
          if (rk !== state.danceLastRoundKey) {
            state.danceLastRoundKey = rk;
            if (Number.isFinite(hostPos)) state.danceBeatPos = hostPos;
            state.danceBeatLockedPos = -1;
            state.danceBeatGrade = '';
            // Safety reset in case unicast danceReset arrived after first frame
            if (state.danceLocked || state.danceFailed) {
              state.danceProg = 0; state.danceResults = []; state.danceAwaitingBeat = false;
              state.danceLocked = false; state.danceFailed = false; state.danceFailIdx = -1;
              uiDirty = true;
            }
          } else if (state.danceBeatLockedPos < 0 && Number.isFinite(hostPos)) {
            // Smooth forward-friendly phase sync without backward snapping jitter
            let diff = hostPos - state.danceBeatPos;
            if (diff > 0.5) diff -= 1;
            if (diff < -0.5) diff += 1;
            if (Math.abs(diff) > 0.16) state.danceBeatPos = hostPos;
            else if (Math.abs(diff) > 0.02) state.danceBeatPos = (state.danceBeatPos + diff * 0.22 + 1) % 1;
          }
        } else {
          state.danceLastRoundKey = rk;
        }
      }
      if (frame.trivia) {
        const tqi = Number(frame.trivia.qIndex) || 0;
        if (tqi !== state.triviaQIdx) { state.triviaQIdx = tqi; audioDirty = true; }
        const qKey = frame.trivia.active ? (frame.trivia.qIndex + '_' + frame.trivia.phase) : 'idle';
        if (qKey !== state.triviaLastQKey) {
          if (frame.trivia.phase === 'question') state.triviaPicked = -1;
          state.triviaLastQKey = qKey;
          uiDirty = true;
        }
        state.triviaData = frame.trivia;
        if (state.mode === 'trivia') renderMobileTriviaUi();
      }
      if (Array.isArray(frame.top3)) {
        state.top3 = frame.top3;
        if (Array.isArray(frame.rankIds)) {
          const rIdx = frame.rankIds.indexOf(state.playerId);
          state.myRank = rIdx >= 0 ? (rIdx + 1) : 0;
        }
        renderMiniScoreDash();
      }
      if (typeof frame.climax === 'boolean' && frame.climax !== state.climaxMode) {
        state.climaxMode = frame.climax;
        audioDirty = true;
      }
      updateLiveStageBadge(state.liveWorld);
      const chatToast = q('#mLoungeChatToast');
      if (chatToast) {
        const hideChatInMode = (state.mode === 'dance' || state.mode === 'trivia');
        if (!hideChatInMode && Array.isArray(frame.lastChat) && frame.lastChat[0] && frame.lastChat[1]) {
          const line = frame.lastChat[0] + ': ' + frame.lastChat[1];
          if (line !== state.lastChatTickerText) {
            state.lastChatTickerText = line;
            chatToast.textContent = '💬 ' + line;
          }
          chatToast.classList.remove('hidden');
        } else {
          chatToast.classList.add('hidden');
        }
      }
      if (uiDirty) syncControllerUi();
      if (audioDirty) syncMobileMusic();
    },
    onPersonalFeedback(fb) {
      if (typeof fb.score === 'number') { state.score = fb.score; q('#mHeadScore').textContent = fb.score + ' แต้ม'; const ms = q('#mMobaScorePill'); if (ms) ms.textContent = fb.score + ' แต้ม'; }
      if (typeof fb.partyScore === 'number') state.partyScore = fb.partyScore;
      if (typeof fb.alive === 'boolean') {
        if (state.alive && !fb.alive) { pulseHaptic([60, 40, 60]); playUserSfx('blast'); }
        state.alive = fb.alive;
      }
      if (typeof fb.finished === 'boolean') {
        if (!state.finished && fb.finished) { pulseHaptic([30, 25, 50]); playUserSfx('win'); }
        state.finished = fb.finished;
      }
      if (typeof fb.spectating === 'boolean') state.spectating = fb.spectating;
      if (typeof fb.relicNormal === 'number') state.relicNormal = fb.relicNormal;
      if (typeof fb.relicRare === 'number') state.relicRare = fb.relicRare;
      if (fb.relicEvent === 'pickup') playUserSfx('hit');
      else if (fb.relicEvent === 'deposit') { pulseHaptic([30, 20, 45]); playUserSfx('perfect'); }
      else if (fb.relicEvent === 'dropped') { pulseHaptic([55, 30, 55]); playUserSfx('miss'); }
      if (typeof fb.triviaPicked === 'number') state.triviaPicked = fb.triviaPicked;
      if (fb.triviaResult === 'correct' || fb.triviaResult === 'winner') { pulseHaptic([20, 20, 35]); playUserSfx('perfect'); }
      else if (fb.triviaResult === 'wrong') { pulseHaptic([55, 30, 55]); playUserSfx('blast'); }
      if (fb.fjVoteLocked) { state.fairLocked = true; }
      if (fb.fjRevealSummary) { state.fairReveal = fb.fjRevealSummary; pulseHaptic([35, 25, 45]); playUserSfx('win'); }
      if (fb.roundId) state.currentRoundId = fb.roundId;
      if (fb.danceReset) { state.danceSeqLen = fb.seqLen || 5; state.danceProg = 0; state.danceResults = []; state.danceAwaitingBeat = false; state.danceLocked = false; state.danceFailed = false; state.danceFailIdx = -1; state.danceFailAt = 0; state.danceBeatLockedPos = -1; state.danceBeatGrade = ''; renderDanceProgress(); }
      if (Array.isArray(fb.danceResults)) state.danceResults = fb.danceResults.slice();
      if (fb.danceResult === 'step') {
        state.danceProg = fb.danceProgress;
        pulseDanceOrbButton('ok');
        pulseSoftDanceFlash('ok');
      } else if (fb.danceResult === 'miss_step') {
        state.danceProg = fb.danceProgress;
        state.danceFailIdx = typeof fb.failIdx === 'number' ? fb.failIdx : (fb.danceProgress - 1);
        state.danceFailAt = performance.now();
        pulseDanceOrbButton('miss');
        pulseSoftDanceFlash('miss');
        pulseHaptic([30, 20, 30]);
        playUserSfx('miss');
      } else if (fb.danceResult === 'beat_ready') {
        state.danceProg = fb.danceProgress;
        state.danceAwaitingBeat = true;
        const isLastMiss = Boolean(fb.lastWasMiss);
        if (isLastMiss) {
          state.danceFailIdx = typeof fb.failIdx === 'number' ? fb.failIdx : (fb.danceProgress - 1);
          state.danceFailAt = performance.now();
        }
        pulseDanceOrbButton(isLastMiss ? 'miss' : 'ok');
        pulseSoftDanceFlash(isLastMiss ? 'miss' : 'ok');
        q('#mDanceTitle').textContent = '⚡ กดปุ่ม "ตบจังหวะ!" ให้ตรงจุดสว่าง!';
      } else if (fb.danceResult === 'ok') {
        state.danceProg = fb.danceProgress;
        state.danceAwaitingBeat = false;
        state.danceLocked = true;
        if (fb.beatGrade) state.danceBeatGrade = fb.beatGrade;
        if (state.danceBeatLockedPos < 0) state.danceBeatLockedPos = state.danceBeatPos;
        const isLastMiss = Boolean(fb.lastWasMiss);
        if (isLastMiss) {
          state.danceFailIdx = typeof fb.failIdx === 'number' ? fb.failIdx : (fb.danceProgress - 1);
          state.danceFailAt = performance.now();
        }
        const beatBtnEl = q('#mDanceBeatBtn');
        if (beatBtnEl) {
          beatBtnEl.classList.remove('beat-flash-ok', 'beat-flash-miss');
          void beatBtnEl.offsetWidth;
          beatBtnEl.classList.add(isLastMiss ? 'beat-flash-miss' : 'beat-flash-ok');
          setTimeout(() => { if (beatBtnEl) beatBtnEl.classList.remove('beat-flash-ok', 'beat-flash-miss'); }, 320);
        }
        pulseSoftDanceFlash(isLastMiss ? 'miss' : 'ok');
        const hits = typeof fb.hits === 'number' ? fb.hits : state.danceSeqLen;
        const total = typeof fb.total === 'number' ? fb.total : state.danceSeqLen;
        const allPerf = Boolean(fb.allPerfect);
        if (allPerf) { pulseHaptic([25, 20, 40]); playUserSfx('perfect'); }
        else if (hits > 0) { pulseHaptic(18); playUserSfx('hit'); }
        else { pulseHaptic([45, 25, 45]); playUserSfx('miss'); }
        const gLbl = fb.beatGrade ? (fb.beatGrade + ' ') : '';
        if (fb.isPractice || state.practiceRound) {
          q('#mDanceTitle').textContent = `🧪 ${gLbl}(ถูก ${hits}/${total} ปุ่ม)`;
        } else if (fb.gained > 0) {
          q('#mDanceTitle').textContent = `✨ ${gLbl}+${fb.gained} แต้ม (ถูก ${hits}/${total})`;
        } else {
          q('#mDanceTitle').textContent = '💥 MISS! รอบนี้ 0 แต้ม';
        }
      } else if (fb.danceResult === 'fail') {
        state.danceAwaitingBeat = false; state.danceLocked = true; state.danceFailed = true;
        state.danceFailIdx = state.danceProg; state.danceFailAt = performance.now();
        pulseDanceOrbButton('miss'); pulseSoftDanceFlash('miss'); pulseHaptic([50, 30, 50]); playUserSfx('miss');
        q('#mDanceTitle').textContent = '💥 กดผิด! รอบนี้ 0 แต้ม';
      } else if (fb.danceResult === 'timeout') {
        state.danceAwaitingBeat = false; state.danceLocked = true; state.danceFailed = true;
        const gained = Number(fb.gained) || 0;
        const hits = typeof fb.hits === 'number' ? fb.hits : 0;
        const total = typeof fb.total === 'number' ? fb.total : state.danceSeqLen;
        q('#mDanceTitle').textContent = gained > 0
          ? `⏰ หมดเวลา! ถูก ${hits}/${total} (+${gained} แต้ม)`
          : '⏰ หมดเวลา! รอบนี้ 0 แต้ม';
      }
      syncControllerUi();
    },
    destroy() {
      state.destroyed = true;
      clearReconnectTimer();
      if (_liveResizeObserver) { try { _liveResizeObserver.disconnect(); } catch (e) {} _liveResizeObserver = null; }
      if (_liveResizeDebounce !== null) { clearTimeout(_liveResizeDebounce); _liveResizeDebounce = null; }
      if (state.liveRafId !== null) { cancelAnimationFrame(state.liveRafId); state.liveRafId = null; }
      if (relicCdTimer !== null) { clearInterval(relicCdTimer); relicCdTimer = null; }
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('resize', onWindowResize);
      window.removeEventListener('orientationchange', onWindowResize);
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onDocClickMore);
      if (state.conn) { try { state.conn.close(); } catch (e) {} state.conn = null; }
      if (state.peer) { try { state.peer.destroy(); } catch (e) {} state.peer = null; }
      if (state.bc) { try { state.bc.close(); } catch (e) {} state.bc = null; }
      stopLocalLivingLounge(false);
      if (state.mobaMode) setMobaMode(false);
      if (!isEmbedded) { MusicEngine.onMobileUnlock = null; MusicEngine.stop(); }
    }
  };
  return api;
}
