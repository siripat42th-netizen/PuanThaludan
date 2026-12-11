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
  let savedSession = null;
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) savedSession = JSON.parse(raw);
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
    name: (savedSession && savedSession.name) ? String(savedSession.name) : (isEmbedded ? 'คุณ (ทดสอบ)' : ''),
    avatarId: (savedSession && Number.isFinite(Number(savedSession.avatarId)))
      ? normalizeAvatarId(savedSession.avatarId)
      : Math.floor(Math.random() * AVATARS.length),
    heroFilter: 'ALL',
    heroSearch: '',
    score: 0, partyScore: 0, mode: 'stage', alive: true, finished: false, spectating: false,
    currentRoundId: '', seq: 0,
    danceSeqLen: 4, danceProg: 0, danceLocked: false,
    aeiouPhase: 'green', holding: false,
    dashStageId: 1,
    relicNormal: 0, relicRare: 0, relicDashCdUntil: 0,
    fairData: null, fairPickChoice: '', fairPickReason: '', fairLocked: false, fairPinged: false, fairReveal: null,
    dashTitle: 'ด่าน 1: สะพานไม้ผุ', dashTip: 'กดรัวเพื่อวิ่ง และกดขึ้น–ลงเพื่อหลบ!',
    partyState: 'LOBBY', partyPaused: false, practiceRound: false,
    liveExpanded: false,
    mobaMode: false,
    mobaChatOpen: false,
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
        avatarId: state.avatarId
      }));
    } catch (e) {}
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
        if (state.joined && state.sessionToken) {
          sendToHost({ type: 'client_heartbeat', clientTs: Date.now() });
        } else {
          sendToHost({ type: 'ping', clientTs: Date.now() });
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
    stopClientHeartbeatAndWatchdog();
    clearReconnectTimer();
    state.reconnectAttempts++;
    const maxAtt = NETWORK_LIMITS.RECONNECT_MAX_ATTEMPTS || 8;
    if (state.reconnectAttempts > maxAtt) {
      setMobileNetState('failed', `เชื่อมต่อไม่สำเร็จครบ ${maxAtt} ครั้ง — ตรวจสัญญาณแล้วกด "เชื่อมใหม่" หรือเปลี่ยนรหัสห้อง`);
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
    if (isEmbedded || state.destroyed || state.roomClosed) return;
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
        if (state.destroyed || state.roomClosed) return;
        const conn = peer.connect('PARTYGAME_' + targetRoom, { reliable: true });
        conn.on('open', () => {
          if (state.destroyed || state.roomClosed) return;
          state.conn = conn;
          state.reconnectAttempts = 0;
          state.lastHostSeenAt = Date.now();
          stopClientHeartbeatAndWatchdog();
      clearReconnectTimer();
          setMobileNetState('connected', '');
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
      setMobileNetState('disconnected', 'ห้องนี้ถูกปิดแล้วโดยพิธีกร — สแกนคิวอาร์ห้องใหม่เพื่อเข้าเล่น');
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
    if (state.conn && state.conn.open) {
      try { state.conn.send(payload); } catch (e) {}
    }
  }

  container.innerHTML = `
    <div class="mobile-shell astral-mobile">
      <div class="mobile-header">
        <div class="m-head-id" id="mHeadName">✦ ห้อง ${escapeHtml(targetRoom)}</div>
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
        <img src="assets/ui/app_icon_512.png" alt="ป่วนทะลุด่าน" class="m-join-crest" />
        <div class="m-join-eyebrow">ASTRAL CARNIVAL • WELCOME</div>
        <h3 style="margin:0 0 4px;font-size:1.2rem;color:var(--warm-ivory);">เข้าร่วมปาร์ตี้ ป่วนทะลุด่าน!</h3>
        <div class="m-join-room-bar">
          <span class="m-room-chip tabular-num">ห้อง ${escapeHtml(targetRoom)}</span>
          <span id="mJoinNetChip" style="font-weight:700;color:${isEmbedded ? '#69EBD4' : 'var(--warning-amber)'};">${isEmbedded ? '● พร้อมเข้าเล่น (2 จอ)' : '◌ กำลังติดต่อห้อง...'}</span>
        </div>
        ${isEmbedded ? '' : `
          <div class="m-room-switch-row hidden" id="mManualRoomWrap">
            <input class="input-box" id="mRoomInput" maxlength="6" placeholder="กรอกรหัสห้อง 4 ตัว..." style="margin:0;padding:6px 10px;width:155px;font-size:0.86rem;text-transform:uppercase;" />
            <button type="button" class="btn sm cyan" id="mSwitchRoomBtn">เปลี่ยนห้อง</button>
          </div>
        `}
        <div style="font-size:0.8rem;color:var(--muted-lavender);margin-bottom:2px;">ตั้งชื่อเล่นที่จะแสดงบนสนาม</div>
        <input class="input-box" id="mNameInput" maxlength="12" placeholder="พิมพ์ชื่อเล่นของคุณ..." value="${escapeHtml(state.name)}" />
        <div style="font-size:0.8rem;color:var(--muted-lavender);margin-bottom:4px;">เลือกตัวละครคู่ใจ (ครบ ${AVATARS.length} ตัวละคร)</div>
        <div class="hero-filter-row" id="mHeroFilterRow" style="justify-content:center;">
          <button type="button" class="btn sm active" data-region="ALL">ทั้งหมด (${AVATARS.length})</button>
          <button type="button" class="btn sm" data-region="BEAST">🐾 สัตว์วิเศษ</button>
          <button type="button" class="btn sm" data-region="ANIME">✨ อนิเมะ</button>
          <button type="button" class="btn sm" data-region="HERO">🦸 ผู้กล้า</button>
        </div>
        <input class="input-box hero-search-input" id="mHeroSearchInput" type="search" maxlength="24" placeholder="🔍 ค้นหาชื่อตัวละคร..." />
        <div class="avatar-grid hero-grid m-hero-scroll" id="mAvatarGrid"></div>
        <div class="hero-preview-card compact" id="mHeroInfoCard"></div>
        <div class="m-join-sticky-foot">
          <button type="button" class="btn gold m-join-cta" id="mJoinBtn">🚀 เข้าห้องเล่นสด!</button>
          <div class="m-privacy-note">ใช้ชื่อเล่นเพื่อแสดงในห้องนี้เท่านั้น ไม่เก็บข้อมูลส่วนตัวอื่น</div>
        </div>
      </div>

      <div class="ctrl-area hidden" id="mCtrlScreen">
        <!-- Real-Time Live Stage Viewport -->
        <div class="m-live-wrap" id="mLiveStageWrap">
          <canvas id="mLiveCanvas"></canvas>
          <div class="m-live-hud">
            <span class="m-live-badge" id="mLiveStageBadge">🔴 LIVE • เวทีอิสระ</span>
            <div class="m-live-hud-actions">
              <button type="button" class="m-live-expand-btn m-moba-btn" id="mMobaToggleBtn" aria-label="ขยายเต็มจอแนวนอนแบบเกม MOBA">🎮 แนวนอน MOBA</button>
              <button type="button" class="m-live-expand-btn" id="mLiveToggleBtn">🔭 ขยายจอ</button>
            </div>
          </div>
          <div class="m-moba-topbar hidden" id="mMobaTopbar">
            <div class="m-moba-top-left">
              <span class="m-moba-pill" id="mMobaPlayerPill">✦ ห้อง ${escapeHtml(targetRoom)}</span>
              <span class="m-moba-pill score tabular-num" id="mMobaScorePill">0 แต้ม</span>
              <span class="m-moba-pill live" id="mMobaStagePill">🔴 เวทีอิสระ</span>
            </div>
            <div class="m-moba-top-right">
              <button type="button" class="btn sm cyan m-moba-hud-btn" id="mMobaChatBtn" aria-label="เปิดปิดแชท">💬</button>
              ${isEmbedded ? '' : '<button type="button" class="btn sm m-moba-hud-btn" id="mMobaSoundBtn" aria-label="เปิดปิดเสียง">🔊</button>'}
              <button type="button" class="btn sm red m-moba-hud-btn" id="mMobaExitBtn" aria-label="ออกจากโหมดแนวนอน">✕ ออกแนวนอน</button>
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
            <span class="m-stage-theme-text" id="mStageThemeText">เวทีอิสระ • เทศกาลแห่งดวงดาว</span>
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
                <span>เชียร์ +10</span>
              </button>
            </div>
          </div>

          <div id="mModeDance" class="hidden" style="display:flex;flex-direction:column;align-items:center;gap:10px;width:100%;">
            <div style="font-weight:800;font-size:0.92rem;color:var(--sun-gold-bright);text-align:center;" id="mDanceTitle">🎵 รอเริ่มรอบเต้น...</div>
            <div class="dance-progress" id="mDanceProg"></div>
            <div class="dance-pad m-dance-compact">
              <button type="button" class="dance-btn arrow-up" data-arrow="up">▲<span>ขึ้น</span></button>
              <button type="button" class="dance-btn arrow-down" data-arrow="down">▼<span>ลง</span></button>
              <button type="button" class="dance-btn arrow-left" data-arrow="left">◄<span>ซ้าย</span></button>
              <button type="button" class="dance-btn arrow-right" data-arrow="right">►<span>ขวา</span></button>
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
            <div style="font-size:0.78rem;color:var(--muted-lavender);text-align:center;" id="mDashTip">กดรัวปุ่มทองเพื่อวิ่ง • กดขึ้น–ลงเพื่อหลบ</div>
            <div class="dash-pad m-dash-compact">
              <div class="dash-ud-col">
                <button type="button" class="dash-ud-btn" id="mDashUp">▲<span>หลบขึ้น</span></button>
                <button type="button" class="dash-ud-btn" id="mDashDown">▼<span>หลบลง</span></button>
              </div>
              <button type="button" class="dash-run-btn" id="mDashRun">
                <span style="font-size:2.1rem;">🏃💨</span>
                <span>กดรัวเดินหน้า!</span>
              </button>
            </div>
          </div>

          <div id="mModeRelic" class="hidden" style="display:flex;flex-direction:column;align-items:center;gap:10px;width:100%;">
            <div class="m-relic-carry-pill" id="mRelicCarry">💎 ถืออยู่: 0 / 3 • เก็บผลึกแล้วนำไปฝากที่แท่น!</div>
            <div class="m-relic-pad">
              <div class="joystick-base m-joy-compact" id="mRelicJoyBase"><div class="joystick-knob" id="mRelicJoyKnob"></div></div>
              <button type="button" class="relic-dash-btn" id="mRelicDashBtn">
                <span style="font-size:1.8rem;">⚡</span>
                <span id="mRelicDashLabel">พุ่งตัว!</span>
              </button>
            </div>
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
    state.netState = st;
    const dot = q('#mConnDot');
    if (dot) {
      dot.classList.toggle('online', st === 'connected');
      dot.classList.toggle('warn', st === 'connecting' || st === 'reconnecting' || st === 'fallback');
    }
    const connLbl = q('#mConnLabel');
    if (connLbl) {
      const lblMap = {
        connected: isEmbedded ? '2 จอ' : 'ออนไลน์',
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
      manualWrap.classList.toggle('hidden', st === 'connected' || st === 'connecting');
    }
    const banner = q('#mNetBanner');
    const txt = q('#mNetBannerText');
    const retryBtn = q('#mRetryBtn');
    if (!banner || !txt) return;
    if (st === 'connected' || !msg) {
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

  function syncMobileMusic() {
    if (isEmbedded) return;
    if (!state.mobileMusicOn || !state.joined || state.partyPaused) {
      if (state.partyPaused || !state.mobileMusicOn) MusicEngine.stop();
      return;
    }
    Sound.enabled = true;
    MusicEngine.enabled = true;
    const key = MusicEngine.resolveTrackKey(state.mode, state.aeiouPhase, state.dashStageId, state.partyState);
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

  // Data-driven Character Picker (110 characters + category filters + instant search)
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

  function resizeMobileLiveCanvas() {
    if (!liveCanvas || !liveCtx || !liveWrap) return;
    let w = liveWrap.clientWidth;
    let h = liveWrap.clientHeight;
    if (w < 20 || h < 20) {
      const rect = liveWrap.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
    }
    if (w < 20 || h < 20) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    liveW = Math.round(w);
    liveH = Math.round(h);
    liveCanvas.width = liveW * dpr;
    liveCanvas.height = liveH * dpr;
    liveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function syncMobaOrientation() {
    if (!mShellEl) return;
    if (!state.mobaMode) {
      mShellEl.classList.remove('moba-rotated', 'moba-landscape-native', 'moba-sim-modal');
      return;
    }
    if (isEmbedded) {
      mShellEl.classList.add('moba-sim-modal');
      mShellEl.classList.remove('moba-rotated', 'moba-landscape-native');
    } else {
      const isPortrait = window.innerHeight > window.innerWidth;
      mShellEl.classList.toggle('moba-rotated', isPortrait);
      mShellEl.classList.toggle('moba-landscape-native', !isPortrait);
    }
    setTimeout(resizeMobileLiveCanvas, 50);
    setTimeout(resizeMobileLiveCanvas, 220);
  }

  function setMobaMode(on) {
    state.mobaMode = Boolean(on);
    state.mobaChatOpen = false;
    if (mShellEl) {
      mShellEl.classList.toggle('moba-mode', state.mobaMode);
      mShellEl.classList.remove('moba-chat-open');
    }
    if (mMobaTopbar) mMobaTopbar.classList.toggle('hidden', !state.mobaMode);
    if (mMobaToggleBtn) {
      mMobaToggleBtn.textContent = state.mobaMode ? '📱 กลับแนวตั้ง' : '🎮 แนวนอน MOBA';
    }
    if (!isEmbedded) {
      document.body.classList.toggle('ptd-moba-active', state.mobaMode);
      if (state.mobaMode) {
        try {
          const de = document.documentElement;
          if (de.requestFullscreen && !document.fullscreenElement) {
            const fp = de.requestFullscreen();
            if (fp && typeof fp.catch === 'function') fp.catch(() => {});
          }
        } catch (e) {}
        try {
          if (screen.orientation && screen.orientation.lock) {
            const lp = screen.orientation.lock('landscape');
            if (lp && typeof lp.catch === 'function') lp.catch(() => {});
          }
        } catch (e) {}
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
    pulseHaptic(14);
    if (!isEmbedded) { MusicEngine.unlock(); playUserSfx('hit'); }
  }

  if (mMobaToggleBtn) mMobaToggleBtn.onclick = () => setMobaMode(!state.mobaMode);
  if (mMobaExitBtn) mMobaExitBtn.onclick = () => setMobaMode(false);
  if (mMobaChatBtn) {
    mMobaChatBtn.onclick = () => {
      state.mobaChatOpen = !state.mobaChatOpen;
      if (mShellEl) mShellEl.classList.toggle('moba-chat-open', state.mobaChatOpen);
      if (state.mobaChatOpen) {
        const inp = q('#mChatInput');
        if (inp) setTimeout(() => inp.focus(), 40);
      }
    };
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
      aeiou: frame.aeiou || null,
      dash: null,
      relic: null,
      fair: null
    };

    if (frame.dash) {
      const fd = frame.dash;
      world.dash = {
        active: fd.active, stageId: fd.stageId, queueIdx: fd.queueIdx, queueLen: fd.queueLen,
        phase: fd.phase, timer: fd.timer, windPhase: fd.windPhase,
        tiles: (fd.tiles || []).map(t => ({ x: t[0], y: t[1], w: t[2], h: t[3], state: t[4] === 2 ? 'broken' : (t[4] === 1 ? 'shaking' : 'solid') })),
        shelters: (fd.shelters || []).map(s => ({ x: s[0], y: s[1], r: s[2] })),
        iceBlocks: (fd.iceBlocks || []).map(ob => ({ x: ob[0], y: ob[1], r: ob[2], kind: ob[3] })),
        boulders: (fd.boulders || []).map(b => ({ x: b[0], y: b[1], r: b[2], rot: b[3] })),
        bombs: (fd.bombs || []).map(bm => ({ x: bm[0], y: bm[1], r: bm[2], fuse: bm[3], exploded: Boolean(bm[4]), boomLife: bm[5] })),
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
      badge.textContent = `🔴 LIVE • เวทีอิสระ (${w.players.length} คน)`;
    } else if (w.mode === 'dance') {
      const d = w.dance || {};
      badge.textContent = d.active
        ? `🔴 LIVE • 🎵 เต้นรอบ ${d.round}/${d.totalRounds}`
        : '🔴 LIVE • 🎵 เวทีเต้นตามจังหวะ';
    } else if (w.mode === 'aeiou') {
      const a = w.aeiou || {};
      const m = MONSTERS[a.monsterKey] || MONSTERS.cat;
      const light = a.phase === 'red' ? '🔴 หยุด!' : (a.phase === 'warn' ? '🟡 ระวัง!' : '🟢 เดินได้');
      badge.textContent = a.active
        ? `🔴 LIVE • ${m.emoji} ${light} • ${a.totalTime || 0} วิ`
        : `🔴 LIVE • ${m.emoji} เออีไอโอยู`;
    } else if (w.mode === 'dash') {
      const d = w.dash || {};
      const ds = DASH_STAGES[(d.stageId || 1) - 1] || DASH_STAGES[0];
      badge.textContent = d.active
        ? `🔴 LIVE • ${ds.emoji} ด่าน ${ds.id}/4 • ${d.timer || 0} วิ`
        : `🔴 LIVE • ${ds.emoji} ${ds.title}`;
    } else if (w.mode === 'relic_rush') {
      const r = w.relic || {};
      badge.textContent = r.active
        ? `🔴 LIVE • 💎 ชิงผลึก${r.climax ? ' ⚡10 วิท้าย!' : ''} • ${r.timer || 0} วิ`
        : '🔴 LIVE • 💎 ลานชิงผลึกข้ามมิติ';
    } else if (w.mode === 'fair_judgment') {
      const f = w.fair || {};
      badge.textContent = f.active
        ? `🔴 LIVE • ⚖️ ตัดสินอย่างเป็นธรรม • ${f.timer || 0} วิ`
        : '🔴 LIVE • ⚖️ ศาลาตราชั่งดาราจักร';
    }
    const msb = q('#mMobaStagePill');
    if (msb) msb.textContent = badge.textContent;
  }

  function startMobileLiveLoop() {
    if (state.liveRafId !== null) return;
    const renderTick = () => {
      if (state.destroyed) return;
      state.liveRafId = requestAnimationFrame(renderTick);
      try {
        if (state.joined && liveCtx) {
          if (liveCanvas.width === 0 || Math.abs(liveW - (liveWrap.clientWidth || 0)) > 6 || Math.abs(liveH - (liveWrap.clientHeight || 0)) > 6) {
            resizeMobileLiveCanvas();
          }
          if (state.liveWorld) {
            state.liveWorld.players.forEach(p => {
              const sp = state.smoothPlayers.get(p.id);
              if (sp && typeof sp.tx === 'number') {
                const dist = Math.hypot(sp.tx - sp.x, sp.ty - sp.y);
                if (dist > 0.28) { sp.x = sp.tx; sp.y = sp.ty; }
                else { sp.x += (sp.tx - sp.x) * 0.48; sp.y += (sp.ty - sp.y) * 0.48; }
                p.x = sp.x; p.y = sp.y;
              }
            });
            state.liveWorld.time += 1 / 60;
            renderWorldToCanvas(liveCtx, liveW, liveH, state.liveWorld, {
              isMobileView: true,
              highlightPlayerId: state.playerId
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
    setTimeout(resizeMobileLiveCanvas, 40);
    startMobileLiveLoop();
    syncControllerUi();
  }

  q('#mJoinBtn').onclick = () => {
    const raw = q('#mNameInput').value.trim();
    state.name = raw || ('ผู้เล่น ' + Math.floor(10 + Math.random() * 89));
    state.joinPending = true;
    if (!isEmbedded) { MusicEngine.unlock(); playUserSfx('hit'); }
    pulseHaptic(18);
    const jb = q('#mJoinBtn');
    if (!isEmbedded && (!state.conn || !state.conn.open)) {
      if (jb) jb.textContent = '⏳ กำลังเชื่อมต่อห้อง...';
      connectPeer();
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
    const now = performance.now();
    if (now - lastMoveSent > 48) { lastMoveSent = now; sendToHost({ type: 'move', dx: dx / maxR, dy: dy / maxR }); }
  }
  function releaseJoy() {
    if (!joyActive) return;
    joyActive = false; joyKnob.style.transform = 'translate(-50%, -50%)';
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
      if (state.danceLocked || state.spectating) return;
      pulseHaptic(12);
      playUserSfx('hit');
      sendToHost({ type: 'dance_input', arrow: btn.dataset.arrow });
    });
  });

  function renderDanceProgress(status) {
    const box = q('#mDanceProg');
    box.innerHTML = '';
    for (let i = 0; i < state.danceSeqLen; i++) {
      const dot = document.createElement('div');
      dot.className = 'prog-dot';
      if (i < state.danceProg) { dot.classList.add('ok'); dot.textContent = '✓'; }
      else if (status === 'fail' && i === state.danceProg) { dot.classList.add('bad'); dot.textContent = '✕'; }
      else dot.textContent = i + 1;
      box.appendChild(dot);
    }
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

  const btnUp = q('#mDashUp'), btnDown = q('#mDashDown'), btnRun = q('#mDashRun');
  let lastTapAt = 0;
  const sendSteer = (d) => { if (!state.spectating) sendToHost({ type: 'dash_steer', dirY: d }); };
  btnUp.addEventListener('pointerdown', (e) => { e.preventDefault(); try { btnUp.setPointerCapture(e.pointerId); } catch (err) {} sendSteer(-1); });
  btnUp.addEventListener('pointerup', () => sendSteer(0));
  btnUp.addEventListener('pointercancel', () => sendSteer(0));
  btnUp.addEventListener('lostpointercapture', () => sendSteer(0));
  btnDown.addEventListener('pointerdown', (e) => { e.preventDefault(); try { btnDown.setPointerCapture(e.pointerId); } catch (err) {} sendSteer(1); });
  btnDown.addEventListener('pointerup', () => sendSteer(0));
  btnDown.addEventListener('pointercancel', () => sendSteer(0));
  btnDown.addEventListener('lostpointercapture', () => sendSteer(0));
  btnRun.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (state.spectating) return;
    const now = performance.now();
    if (now - lastTapAt < 55) return;
    lastTapAt = now;
    pulseHaptic(10);
    playUserSfx('tap');
    sendToHost({ type: 'dash_tap' });
  });

  const rJoyBase = q('#mRelicJoyBase'), rJoyKnob = q('#mRelicJoyKnob'), rDashBtn = q('#mRelicDashBtn');
  let rJoyActive = false, lastRelicMoveSent = 0, relicCdTimer = null;
  function updateRelicJoy(clientX, clientY) {
    const { dx, dy, maxR } = getLocalJoyDelta(rJoyBase, clientX, clientY);
    rJoyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    const now = performance.now();
    if (now - lastRelicMoveSent > 48) {
      lastRelicMoveSent = now;
      if (!state.spectating) sendToHost({ type: 'relic_move', dx: dx / maxR, dy: dy / maxR });
    }
  }
  function releaseRelicJoy() {
    if (!rJoyActive) return;
    rJoyActive = false;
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

  const onWindowBlur = () => { releaseJoy(); releaseRelicJoy(); setHolding(false); sendSteer(0); };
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
      else if (state.partyState === 'ROUND_RESULTS') msg = `🏆 จบรอบนี้แล้ว • คะแนนรวมของคุณ: ${state.partyScore || state.score} แต้ม`;
      else if (state.partyState === 'INTERMISSION') msg = '✨ พักสั้นๆ กำลังเตรียมลุยเกมถัดไป!';
      else if (state.partyState === 'FINAL_RESULTS') msg = `🎉 จบปาร์ตี้แล้ว! คะแนนรวมของคุณ: ${state.partyScore || state.score} แต้ม`;
      pNotice.textContent = msg;
      pNotice.classList.toggle('hidden', !msg);
    }

    q('#mModeStage').classList.toggle('hidden', state.spectating || state.mode !== 'stage');
    q('#mModeDance').classList.toggle('hidden', state.spectating || state.mode !== 'dance');
    q('#mModeAeiou').classList.toggle('hidden', state.spectating || state.mode !== 'aeiou');
    q('#mModeDash').classList.toggle('hidden', state.spectating || state.mode !== 'dash');
    q('#mModeRelic').classList.toggle('hidden', state.spectating || state.mode !== 'relic_rush');
    q('#mModeFair').classList.toggle('hidden', state.spectating || state.mode !== 'fair_judgment');

    // Dynamic per-stage fantasy theme on mobile controller & simulator
    let stageTheme = state.mode || 'stage';
    let themeIcon = '🎪';
    let themeText = 'เวทีอิสระ • เทศกาลแห่งดวงดาว';
    if (state.mode === 'dance') {
      stageTheme = 'dance';
      themeIcon = '🎵';
      themeText = 'เวทีเต้นเวทมนตร์ • กดอัญมณีตามจังหวะ!';
    } else if (state.mode === 'relic_rush') {
      stageTheme = 'relic_rush';
      themeIcon = '💎';
      themeText = 'ลานผลึกเกาะลอยฟ้า • เก็บและพุ่งชิงผลึก!';
    } else if (state.mode === 'fair_judgment') {
      stageTheme = 'fair_judgment';
      themeIcon = '⚖️';
      themeText = 'ศาลาสภาดาราจักร • แลกเปลี่ยนข้อมูลแล้วตัดสิน!';
    } else if (state.mode === 'aeiou') {
      if (state.aeiouPhase === 'red') {
        stageTheme = 'aeiou_red';
        themeIcon = '🔥';
        themeText = 'บอสกำลังจ้อง! • ปล่อยนิ้วหยุดนิ่งทันที!';
      } else if (state.aeiouPhase === 'warn') {
        stageTheme = 'aeiou_warn';
        themeIcon = '⚠️';
        themeText = 'ระวัง! สัตว์ประหลาดกำลังจะหันมา!';
      } else {
        stageTheme = 'aeiou_green';
        themeIcon = '🌿';
        themeText = 'ลานโบราณสถาน • กดค้างย่องเข้าเส้นชัย!';
      }
    } else if (state.mode === 'dash') {
      const sid = Math.max(1, Math.min(4, Number(state.dashStageId) || 1));
      stageTheme = 'dash_' + sid;
      const dashThemes = {
        1: ['🌉', 'ด่าน 1 สะพานไม้ผุ • ระวังแผ่นไม้พัง!'],
        2: ['🌪️', 'ด่าน 2 พายุสายฟ้า • ต้านลมหรือหลบหลังหิน!'],
        3: ['🧊', 'ด่าน 3 ถ้ำน้ำแข็งลื่น • หลบผลึกน้ำแข็ง!'],
        4: ['🌋', 'ด่าน 4 ภูเขาไฟลาวา • หนีหินกลิ้งและระเบิด!']
      };
      themeIcon = dashThemes[sid][0];
      themeText = dashThemes[sid][1];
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
      else if (state.aeiouPhase === 'red') { pill.classList.add('aeiou-red'); pill.textContent = '🔴 หยุดนิ่ง! ปล่อยนิ้วทันที!'; }
      else if (state.aeiouPhase === 'warn') { pill.classList.add('aeiou-warn'); pill.textContent = '🟡 ระวัง! เตรียมปล่อยนิ้ว!'; }
      else { pill.classList.add('aeiou-green'); pill.textContent = '🟢 กดค้างเพื่อเดินหน้าเลย!'; }
    }
    if (state.mode === 'dash') {
      const sid = Math.max(1, Math.min(4, Number(state.dashStageId) || 1));
      q('#mDashTitle').textContent = state.finished ? '🏁 เข้าเส้นชัยด่านนี้แล้ว!' : ('🏃 ' + state.dashTitle);
      q('#mDashTip').textContent = state.finished ? 'รอเพื่อนๆ หรือเตรียมลุยด่านต่อไป!' : state.dashTip;
      const runBtnEl = q('#mDashRun');
      if (runBtnEl) {
        runBtnEl.dataset.dashStage = String(sid);
        const runMeta = {
          1: ['🌉💨', 'วิ่งข้ามสะพาน!'],
          2: ['⚡💨', 'พุ่งฝ่าพายุ!'],
          3: ['❄️💨', 'สไลด์น้ำแข็ง!'],
          4: ['🔥💨', 'ซิ่งหนีระเบิด!']
        };
        const pair = runMeta[sid] || ['🏃💨', 'กดรัวเดินหน้า!'];
        runBtnEl.innerHTML = `<span style="font-size:2.1rem;">${pair[0]}</span><span>${pair[1]}</span>`;
      }
    }
    if (state.mode === 'relic_rush') {
      const pill = q('#mRelicCarry');
      const total = (state.relicNormal || 0) + (state.relicRare || 0);
      if (pill) {
        pill.classList.toggle('has-rare', (state.relicRare || 0) > 0);
        if (total >= 3) pill.textContent = `🎒 เต็มแล้ว! (${total}/3${state.relicRare ? ' มีผลึกทอง!' : ''}) รีบไปฝากที่แท่นซ้าย–ขวา!`;
        else if (state.relicRare > 0) pill.textContent = `🌟 ถือผลึกทองอยู่! (${total}/3) ระวังโดนชน รีบฝากเลย!`;
        else if (total > 0) pill.textContent = `💎 ถืออยู่: ${total} / 3 ชิ้น • นำไปฝากที่แท่นเพื่อรับแต้ม`;
        else pill.textContent = '💎 ถืออยู่: 0 / 3 • เก็บผลึกแล้วนำไปฝากที่แท่น!';
      }
    }
    if (state.mode === 'fair_judgment') renderMobileFairUi();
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
          <div style="font-size:0.78rem;color:var(--sun-gold-bright);">คะแนนทีม: ${rv.teamTotal || 0} • ${escapeHtml(rv.explanation || '')}</div>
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

  if (!isEmbedded) connectPeer();

  const api = {
    playerId: state.playerId,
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
        state.danceSeqLen = data.dance.seqLen || 4;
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
        if (!data.dash.active) { state.alive = true; state.finished = false; state.spectating = false; }
      }
      if (data.relic && !data.relic.active) {
        state.relicNormal = 0; state.relicRare = 0; state.spectating = false;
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
      if (typeof frame.climax === 'boolean' && frame.climax !== state.climaxMode) {
        state.climaxMode = frame.climax;
        audioDirty = true;
      }
      updateLiveStageBadge(state.liveWorld);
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
      if (fb.fjVoteLocked) { state.fairLocked = true; }
      if (fb.fjRevealSummary) { state.fairReveal = fb.fjRevealSummary; pulseHaptic([35, 25, 45]); playUserSfx('win'); }
      if (fb.roundId) state.currentRoundId = fb.roundId;
      if (fb.danceReset) { state.danceSeqLen = fb.seqLen || 4; state.danceProg = 0; state.danceLocked = false; renderDanceProgress(); }
      if (fb.danceResult === 'step') { state.danceProg = fb.danceProgress; renderDanceProgress(); }
      else if (fb.danceResult === 'ok') { state.danceProg = fb.danceProgress; state.danceLocked = true; renderDanceProgress(); pulseHaptic([25, 20, 40]); playUserSfx('perfect'); q('#mDanceTitle').textContent = (fb.isPractice || state.practiceRound) ? '🧪 ทดลอง: เยี่ยมมาก! (ไม่เก็บคะแนน)' : `✨ เยี่ยมมาก! +${fb.gained} แต้ม`; }
      else if (fb.danceResult === 'fail') { state.danceLocked = true; renderDanceProgress('fail'); pulseHaptic([50, 30, 50]); playUserSfx('miss'); q('#mDanceTitle').textContent = '💥 กดผิด! ล้มขำๆ รอบนี้ 0 แต้ม'; }
      else if (fb.danceResult === 'timeout') { state.danceLocked = true; q('#mDanceTitle').textContent = '⏰ หมดเวลา! รอบนี้ 0 แต้ม'; }
      syncControllerUi();
    },
    destroy() {
      state.destroyed = true;
      clearReconnectTimer();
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
      if (state.mobaMode) setMobaMode(false);
      if (!isEmbedded) { MusicEngine.onMobileUnlock = null; MusicEngine.stop(); }
    }
  };
  return api;
}
