// ============================================================================
// Module: src/core/state.js
// Unified RoomService, PlayerModel (Mobile + Host + Skill Bots), Bounded Pools
// ============================================================================

const urlParams = new URLSearchParams(window.location.search);
const joinRoomParam = urlParams.get('room');
const isStandaloneMobile = Boolean(joinRoomParam);

const HOST = {
  roomCode: '',
  hostSessionId: '',
  networkState: 'disconnected',
  peer: null,
  conns: new Map(),
  bc: null,
  mode: 'stage',
  players: new Map(),
  particles: [],
  lastChatBanner: null,
  popups: [],
  time: 0,
  initialized: false,
  isLocalLounge: false,
  resizeTimerId: null,
  liveBroadcastAccum: 0,
  botDifficulty: 'medium',
  roundSeq: 0,
  practiceRound: false,
  practiceSnapshot: null,
  sessionTokens: new Map(),
  sessionMeta: new Map(),
  reducedMotion: (function(){ try { const s = localStorage.getItem('ptd_reduced_motion'); if (s !== null) return s === '1'; return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch(e){ return false; } })(),
  hostProfile: {
    participating: true,
    name: 'พิธีกร',
    avatarId: 46
  },
  dance: {
    active: false, round: 0, totalRounds: 8, phase: 'idle',
    seq: [], roundDuration: 5.2, timer: 0, beatAccum: 0,
    beatPos: 0, beatPeriod: 1.35, beatTarget: 0.78,
    playerState: new Map()
  },
  aeiou: {
    active: false, monsterKey: 'cat', phase: 'idle', phaseTimer: 0,
    bossQueue: ['cat'], bossQueueIdx: 0, interTimer: 0,
    totalTime: 45, elapsed: 0, enraged: false, redStartedAt: 0, graceMs: 380,
    beamX: 0.5, beamDir: -1, beam2X: 0.25, beam2Dir: 1,
    hazards: [], windGust: false, shockTimer: 0,
    finishOrder: []
  },
  dash: {
    active: false,
    stageQueue: [1, 2, 3, 4, 5, 6, 7, 8],
    queueIdx: 0,
    stageId: 1,
    stageDuration: 35,
    timer: 35,
    phase: 'idle',
    interTimer: 0,
    transitionToken: 0,
    loadingStageId: 0,
    transitionTimeoutId: null,
    finishOrder: [],
    tiles: [],
    windPhase: 'calm',
    windTimer: 2.5,
    shelters: [],
    windLines: [],
    iceBlocks: [],
    boulders: [],
    bombs: [],
    conveyors: [],
    gears: [],
    quicksands: [],
    lasers: [],
    meteors: [],
    boulderTimer: 0.8,
    bombTimer: 1.1,
    meteorTimer: 0.9
  },
  relic: {
    active: false,
    phase: 'idle',
    duration: 60,
    timer: 60,
    climaxTriggered: false,
    crystals: [],
    portals: [],
    guardians: [],
    spawnTimer: 0,
    nextCrystalId: 1
  },
  trivia: {
    active: false, category: 'all', deck: [], qIndex: 0,
    phase: 'idle', timer: 15, revealMsg: '', endReason: '', startedCount: 0
  },
  fair: {
    active: false,
    phase: 'idle',
    duration: 60,
    timer: 60,
    scenario: null,
    lastScenarioId: '',
    assignedClues: new Map(),
    votes: new Map(),
    topicPings: [],
    revealData: null,
    hostClueVisible: false,
    hostPickChoice: 'A',
    hostPickReason: 'R1',
    lastTickSec: 60
  }
};

function normalizeAvatarId(raw) {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n < 0) return 0;
  return n % AVATARS.length;
}

function normalizeBotSkill(raw) {
  const key = String(raw || HOST.botDifficulty || 'medium').toLowerCase();
  if (key === 'easy' && BOT_DIFFICULTIES.easy) return 'easy';
  return 'medium';
}

function getBotProfile(p) {
  const key = (p && p.botSkill && BOT_DIFFICULTIES[p.botSkill]) ? p.botSkill : 'medium';
  return BOT_DIFFICULTIES[key];
}

function getBotPersona(p) {
  const key = (p && p.botPersona && BOT_PERSONAS[p.botPersona]) ? p.botPersona : 'steady';
  return BOT_PERSONAS[key];
}

function botEmote(p, kind = 'taunts', color = '#fde047', chance = 0.28) {
  if (!p || !p.isBot) return;
  const now = HOST.time || 0;
  if (now < (p.botNextEmoteAt || 0)) return;
  if (Math.random() > chance) return;
  const pers = getBotPersona(p);
  const pool = pers[kind] || pers.taunts || [];
  if (!pool.length) return;
  const line = pool[Math.floor(Math.random() * pool.length)];
  p.botNextEmoteAt = now + 4.5 + Math.random() * 6.5;
  spawnPopup(p.x, p.y - 0.11, `${pers.badge} ${line}`, color);
}

function sanitizeChatText(raw) {
  const cleaned = String(raw == null ? '' : raw).replace(/[\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned.slice(0, (typeof LIMITS !== 'undefined' && LIMITS.MAX_CHAT_LEN) ? LIMITS.MAX_CHAT_LEN : 48);
}

function showPlayerChatBubble(p, rawText) {
  const text = sanitizeChatText(rawText);
  if (!text) return false;
  if (p) {
    p.chatText = text;
    p.chatTimer = 4.6;
  }
  // v2.5.0: Center-screen announcement banner triggers ONLY when the Host speaks!
  if (!p || p.isHost) {
    HOST.lastChatBanner = {
      sender: p ? ('👑 ' + p.name) : '👑 พิธีกร',
      text,
      timer: 4.8
    };
    if (typeof renderHostChatBanner === 'function') renderHostChatBanner();
  }
  if (typeof Sound !== 'undefined' && Sound.enabled) Sound.tone(640, 0.06, 'sine', 0.07);
  if (typeof broadcastLiveFrameNow === 'function') broadcastLiveFrameNow();
  if (p && !p.isBot && typeof BotDialogueEngine !== 'undefined' && typeof BotDialogueEngine.onHumanChat === 'function') {
    BotDialogueEngine.onHumanChat(p, text);
  }
  return true;
}

function sanitizePlayerName(raw, fallback = 'ผู้เล่น') {
  const cleaned = String(raw == null ? '' : raw).replace(/[\r\n\t]/g, ' ').trim();
  return (cleaned || fallback).slice(0, LIMITS.MAX_NAME_LEN);
}

function escapeHtml(s) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(s).split('').map(c => map[c] || c).join('');
}

function setHostLog(msg) {
  const el = document.getElementById('hostLogText');
  if (el) el.textContent = String(msg);
}

function updatePlayerCount() {
  const el = document.getElementById('playerCountNum');
  if (el) el.textContent = HOST.players.size;
  if (typeof renderHostRosterRail === 'function') renderHostRosterRail();
}

function spawnParticles(x, y, color, count = 10) {
  const raw = HOST.reducedMotion ? Math.min(3, Math.floor((Number(count) || 0) / 4)) : (Number(count) || 0);
  const safeCount = Math.max(0, Math.min(40, Math.floor(raw)));
  for (let i = 0; i < safeCount; i++) {
    if (HOST.particles.length >= LIMITS.MAX_PARTICLES) HOST.particles.shift();
    const ang = Math.random() * Math.PI * 2;
    const spd = 0.06 + Math.random() * 0.16;
    HOST.particles.push({
      x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.05,
      color, size: 3 + Math.random() * 4, life: 0.6 + Math.random() * 0.4, maxLife: 1.0
    });
  }
}

function spawnPopup(x, y, text, color = '#ffd43b') {
  if (HOST.popups.length >= LIMITS.MAX_POPUPS) HOST.popups.shift();
  HOST.popups.push({ x, y, text, color, life: 1.35, maxLife: 1.35 });
}

const RoomService = {
  genRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  },
  createPlayer(id, name, avatarId, isBot = false, isHost = false, botSkill = null) {
    const safeId = String(id || ('p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)));
    const safeAvId = normalizeAvatarId(avatarId);
    const av = AVATARS[safeAvId] || AVATARS[0];
    const skillKey = isBot ? normalizeBotSkill(botSkill) : null;
    const prof = isBot ? BOT_DIFFICULTIES[skillKey] : BOT_DIFFICULTIES.medium;
    const reactDelay = prof.aeiouReactMin + Math.random() * (prof.aeiouReactMax - prof.aeiouReactMin);
    const dashTap = prof.dashTapMin + Math.random() * (prof.dashTapMax - prof.dashTapMin);

    const p = {
      id: safeId,
      name: sanitizePlayerName(name, isHost ? 'พิธีกร' : 'ผู้เล่น'),
      avatarId: av.id,
      mascotId: av.mascotId,
      isBot: Boolean(isBot),
      botSkill: skillKey,
      botPersona: isBot ? BOT_PERSONA_KEYS[Math.floor(Math.random() * BOT_PERSONA_KEYS.length)] : null,
      botStamina: 1.0,
      botBurstTimer: 0,
      botHesitateTimer: 0,
      botNextEmoteAt: 2 + Math.random() * 5,
      botSocialTargetId: null,
      isHost: Boolean(isHost),
      connected: true,
      disconnectedAt: 0,
      spectating: false,
      sessionToken: null,
      lastSeenAt: Date.now(),
      score: 0,
      partyScore: 0,
      wins: 0,
      bestGameScore: 0,
      gameRawScores: {},
      gameNormScores: {},
      x: isHost ? 0.5 : (0.15 + Math.random() * 0.7),
      y: isHost ? 0.62 : (0.35 + Math.random() * 0.48),
      vx: 0, vy: 0, jumpZ: 0, jumpV: 0, facing: 1, animPhase: Math.random() * 6.28,
      pose: 'idle', poseTimer: 0, combo: 0,
      chatText: '', chatTimer: 0,
      holding: false, alive: true, finished: false, finishRank: 0,
      flyVx: 0, flyVy: 0, flySpin: 0, flyAngle: 0,
      dashVx: 0, dashVy: 0, dashDirX: 0, dashDirY: 0, stunTimer: 0, fallingTimer: 0,
      botTimer: Math.random() * 2, botTargetX: 0.5, botTargetY: 0.6,
      botStepIdx: 0, botNextPress: 0, botReactionDelay: reactDelay,
      botDashTapTimer: dashTap,
      relicNormal: 0, relicRare: 0, relicStreak: 0,
      relicDashCd: 0, relicDashTimer: 0, relicDashVx: 0, relicDashVy: 0,
      relicStealCd: 0, relicDeposits: 0
    };
    HOST.players.set(safeId, p);
    updatePlayerCount();
    spawnParticles(p.x, p.y, av.body, 14);
    const persObj = isBot ? getBotPersona(p) : null;
    const joinText = isHost
      ? '👑 พิธีกรพร้อมลุย!'
      : (isBot ? `${prof.badge}${persObj ? persObj.badge : ''} ${persObj ? persObj.label : prof.shortLabel}` : 'เข้าห้องแล้ว!');
    spawnPopup(p.x, p.y - 0.06, joinText, isHost ? '#ffd43b' : (isBot ? prof.color : '#00e5ff'));
    return p;
  },
  ensureHostPlayer() {
    const prof = HOST.hostProfile;
    if (!prof.participating) {
      HOST.players.delete(HOST_PLAYER_ID);
      updatePlayerCount();
      return null;
    }
    let hp = HOST.players.get(HOST_PLAYER_ID);
    if (!hp) {
      hp = this.createPlayer(HOST_PLAYER_ID, prof.name, prof.avatarId, false, true);
    } else {
      hp.name = sanitizePlayerName(prof.name, 'พิธีกร');
      hp.avatarId = normalizeAvatarId(prof.avatarId);
      hp.mascotId = MascotRegistry.getByAvatarId(hp.avatarId).mascotId;
      hp.isHost = true;
      hp.isBot = false;
    }
    return hp;
  },
  getRealPlayers() {
    return Array.from(HOST.players.values()).filter(p => !p.isBot);
  },
  resetScores() {
    HOST.players.forEach(p => {
      p.score = 0; p.combo = 0; p.partyScore = 0; p.wins = 0; p.bestGameScore = 0;
      p.gameRawScores = {}; p.gameNormScores = {};
    });
  },
  clearBots() {
    for (const [id, p] of HOST.players.entries()) {
      if (p.isBot) HOST.players.delete(id);
    }
    updatePlayerCount();
  },
  clearAllNonHostPlayers() {
    let removed = 0;
    for (const [id, p] of Array.from(HOST.players.entries())) {
      if (!p.isHost) {
        HOST.players.delete(id);
        removed++;
      }
    }
    if (HOST.sessionTokens) HOST.sessionTokens.clear();
    if (HOST.sessionMeta) HOST.sessionMeta.clear();
    if (typeof NetworkAdapter !== 'undefined' && NetworkAdapter.connToPlayerId) {
      HOST.conns.forEach(conn => {
        if (conn && conn.open) {
          try { conn.send({ type: 'kicked', reason: 'พิธีกรล้างรายชื่อผู้เล่นในห้องแล้ว' }); } catch (e) {}
          try { conn.close(); } catch (e) {}
        }
      });
      HOST.conns.clear();
      NetworkAdapter.connToPlayerId.clear();
      NetworkAdapter.connToToken.clear();
    }
    updatePlayerCount();
    return removed;
  }
};

function genRoomCode() { return RoomService.genRoomCode(); }
function createPlayer(id, name, avatarId, isBot = false, botSkill = null) {
  return RoomService.createPlayer(id, name, avatarId, isBot, false, botSkill);
}

function getCurrentRoundId() {
  if (HOST.mode === 'dance' && HOST.dance.active) return 'dance_' + HOST.roundSeq + '_r' + HOST.dance.round;
  if (HOST.mode === 'aeiou' && HOST.aeiou.active) return 'aeiou_' + HOST.roundSeq;
  if (HOST.mode === 'dash' && HOST.dash.active) return 'dash_' + HOST.roundSeq + '_s' + HOST.dash.stageId;
  if (HOST.mode === 'relic_rush' && HOST.relic.active) return 'relic_' + HOST.roundSeq;
  if (HOST.mode === 'fair_judgment' && HOST.fair.active) return 'fair_' + HOST.roundSeq;
  return 'stage_' + HOST.roundSeq;
}

function isAnyMinigameRunning() {
  return Boolean(
    (HOST.mode === 'dance' && HOST.dance.active) ||
    (HOST.mode === 'aeiou' && HOST.aeiou.active) ||
    (HOST.mode === 'dash' && HOST.dash.active) ||
    (HOST.mode === 'relic_rush' && HOST.relic.active) ||
    (HOST.mode === 'fair_judgment' && HOST.fair.active)
  );
}

function admitSpectatingPlayers() {
  let admitted = 0;
  HOST.players.forEach(p => {
    if (p.spectating) {
      p.spectating = false;
      p.alive = true;
      p.finished = false;
      admitted++;
    }
  });
  return admitted;
}

function setReducedMotion(enabled) {
  HOST.reducedMotion = Boolean(enabled);
  try { localStorage.setItem('ptd_reduced_motion', HOST.reducedMotion ? '1' : '0'); } catch (e) {}
  document.body.classList.toggle('reduced-motion', HOST.reducedMotion);
}

// Milestone C: Versioned Host Reload Recovery (Option B — 30-minute TTL local persistence)
const HOST_RECOVERY_STORAGE_KEY = 'ptd_host_recovery_v1';
const HOST_RECOVERY_SCHEMA_VERSION = 1;

const HostPersistence = {
  _lastSaveAt: 0,

  save(force = false) {
    if (isStandaloneMobile || HOST.isLocalLounge || !HOST.roomCode) return false;
    const now = Date.now();
    if (!force && (now - this._lastSaveAt) < 1200) return false;
    this._lastSaveAt = now;
    try {
      const savedPlayers = [];
      HOST.players.forEach(p => {
        if (p.isBot || p.isHost) return;
        savedPlayers.push({
          id: p.id,
          name: p.name,
          avatarId: p.avatarId,
          score: (HOST.practiceRound && HOST.practiceSnapshot && HOST.practiceSnapshot.has(p.id)) ? HOST.practiceSnapshot.get(p.id).score : (p.score || 0),
          partyScore: (HOST.practiceRound && HOST.practiceSnapshot && HOST.practiceSnapshot.has(p.id)) ? HOST.practiceSnapshot.get(p.id).partyScore : (p.partyScore || 0),
          wins: (HOST.practiceRound && HOST.practiceSnapshot && HOST.practiceSnapshot.has(p.id)) ? HOST.practiceSnapshot.get(p.id).wins : (p.wins || 0),
          bestGameScore: (HOST.practiceRound && HOST.practiceSnapshot && HOST.practiceSnapshot.has(p.id)) ? HOST.practiceSnapshot.get(p.id).bestGameScore : (p.bestGameScore || 0),
          sessionToken: p.sessionToken || '',
          disconnectedAt: p.connected ? 0 : (p.disconnectedAt || now),
          gameRawScores: p.gameRawScores || {},
          gameNormScores: p.gameNormScores || {}
        });
      });
      const savedSessions = [];
      if (HOST.sessionMeta) {
        HOST.sessionMeta.forEach((meta, tok) => {
          if (meta && meta.expiresAt > now) {
            savedSessions.push({
              token: tok,
              playerId: meta.playerId,
              issuedAt: meta.issuedAt,
              expiresAt: meta.expiresAt
            });
          }
        });
      }
      const payload = {
        v: HOST_RECOVERY_SCHEMA_VERSION,
        savedAt: now,
        roomCode: HOST.roomCode,
        hostSessionId: HOST.hostSessionId,
        hostProfile: {
          participating: Boolean(HOST.hostProfile.participating),
          name: HOST.hostProfile.name,
          avatarId: HOST.hostProfile.avatarId
        },
        botDifficulty: HOST.botDifficulty,
        playlist: (typeof PartyDirector !== 'undefined' && PartyDirector.config) ? PartyDirector.config.playlist : [],
        excludeBotsInParty: (typeof ScoringService !== 'undefined') ? Boolean(ScoringService.excludeBotsInParty) : true,
        players: savedPlayers,
        sessions: savedSessions
      };
      localStorage.setItem(HOST_RECOVERY_STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (e) {
      return false;
    }
  },

  load() {
    if (isStandaloneMobile) return null;
    try {
      const raw = localStorage.getItem(HOST_RECOVERY_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.v !== HOST_RECOVERY_SCHEMA_VERSION) return null;
      const now = Date.now();
      if (!parsed.savedAt || (now - parsed.savedAt) > NETWORK_LIMITS.HOST_SESSION_PERSIST_TTL_MS) {
        this.clear();
        return null;
      }
      if (typeof parsed.roomCode !== 'string' || !/^[A-Z0-9]{4,6}$/.test(parsed.roomCode)) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  },

  restore(snapshot) {
    if (!snapshot) return false;
    const mainRoom = (typeof DEFAULT_MAIN_ROOM_CODE !== 'undefined') ? DEFAULT_MAIN_ROOM_CODE : 'PTD1';
    HOST.roomCode = mainRoom;
    if (snapshot.hostProfile) {
      HOST.hostProfile.participating = Boolean(snapshot.hostProfile.participating);
      HOST.hostProfile.name = sanitizePlayerName(snapshot.hostProfile.name, 'พิธีกร');
      HOST.hostProfile.avatarId = normalizeAvatarId(snapshot.hostProfile.avatarId);
    }
    if (snapshot.botDifficulty) HOST.botDifficulty = normalizeBotSkill(snapshot.botDifficulty);
    if (Array.isArray(snapshot.playlist) && snapshot.playlist.length && typeof PartyDirector !== 'undefined') {
      const valid = snapshot.playlist.filter(item => item && GAME_CATALOG[item.key]);
      if (valid.length) PartyDirector.config.playlist = valid.map(x => ({ key: x.key, enabled: Boolean(x.enabled) }));
    }
    if (typeof ScoringService !== 'undefined' && typeof snapshot.excludeBotsInParty === 'boolean') {
      ScoringService.excludeBotsInParty = snapshot.excludeBotsInParty;
    }

    const now = Date.now();
    let restoredPlayers = 0;
    const expireMs = (typeof NETWORK_LIMITS !== 'undefined' && NETWORK_LIMITS.HOST_PLAYER_OFFLINE_EXPIRE_MS) || (10 * 60 * 1000);
    if (Array.isArray(snapshot.players)) {
      snapshot.players.forEach(sp => {
        if (!sp || !sp.id || sp.id === HOST_PLAYER_ID) return;
        const discAt = Number(sp.disconnectedAt) || 0;
        if (discAt > 0 && (now - discAt) >= expireMs) return;
        const p = RoomService.createPlayer(sp.id, sp.name, sp.avatarId, false, false);
        p.connected = false; // Truthful: offline until mobile reconnects
        p.disconnectedAt = discAt || now;
        p.score = Number(sp.score) || 0;
        p.partyScore = Number(sp.partyScore) || 0;
        p.wins = Number(sp.wins) || 0;
        p.bestGameScore = Number(sp.bestGameScore) || 0;
        p.sessionToken = typeof sp.sessionToken === 'string' ? sp.sessionToken : null;
        p.gameRawScores = (sp.gameRawScores && typeof sp.gameRawScores === 'object') ? sp.gameRawScores : {};
        p.gameNormScores = (sp.gameNormScores && typeof sp.gameNormScores === 'object') ? sp.gameNormScores : {};
        restoredPlayers++;
      });
    }
    if (Array.isArray(snapshot.sessions)) {
      snapshot.sessions.forEach(sm => {
        if (!sm || !sm.token || !sm.playerId || sm.expiresAt <= now) return;
        if (!HOST.players.has(sm.playerId)) return;
        HOST.sessionTokens.set(sm.token, sm.playerId);
        HOST.sessionMeta.set(sm.token, {
          playerId: sm.playerId,
          issuedAt: sm.issuedAt || now,
          expiresAt: sm.expiresAt,
          connPeer: ''
        });
      });
    }
    if (typeof Diagnostics !== 'undefined') {
      Diagnostics.hostRecovered = true;
      Diagnostics.log('RECOVERY', `กู้ห้องเดิม ${HOST.roomCode} สำเร็จ (ผู้เล่น ${restoredPlayers} คนรอเชื่อมกลับ)`);
    }
    return true;
  },

  clear() {
    try { localStorage.removeItem(HOST_RECOVERY_STORAGE_KEY); } catch (e) {}
  }
};

const PracticeMode = {
  isActive() {
    return Boolean(HOST.practiceRound);
  },

  canStartPractice() {
    if (typeof PartyDirector !== 'undefined' && PartyDirector.isActive() && PartyDirector.state !== 'FINAL_RESULTS') {
      if (typeof showAstralToast === 'function') {
        showAstralToast('⚠️ กำลังอยู่ในโหมดปาร์ตี้อัตโนมัติ — กดจบปาร์ตี้ก่อนจึงจะเปิดรอบทดลองได้', 3200);
      }
      return false;
    }
    return true;
  },

  begin(modeKey) {
    const snap = new Map();
    HOST.players.forEach(p => {
      snap.set(p.id, {
        score: p.score || 0,
        partyScore: p.partyScore || 0,
        wins: p.wins || 0,
        bestGameScore: p.bestGameScore || 0,
        combo: p.combo || 0
      });
    });
    HOST.practiceSnapshot = snap;
    HOST.practiceRound = true;
    this.syncBadge();
    if (typeof setHostLog === 'function') {
      setHostLog('🧪 เริ่มรอบทดลองเล่นแล้ว — รอบนี้ไม่เก็บคะแนน (คะแนนจริงของทุกคนไม่เปลี่ยนแปลง)');
    }
    if (typeof showAstralToast === 'function') {
      showAstralToast('🧪 โหมดทดลองเล่น — รอบนี้ไม่เก็บคะแนน!', 2800);
    }
  },

  awardScore(p, pts) {
    const val = Math.max(0, Number(pts) || 0);
    if (!p || val <= 0) return 0;
    if (HOST.practiceRound) return 0;
    p.score = (p.score || 0) + val;
    return val;
  },

  end(options = {}) {
    const wasPractice = Boolean(HOST.practiceRound || HOST.practiceSnapshot);
    if (!wasPractice) {
      this.syncBadge();
      return false;
    }
    const snap = HOST.practiceSnapshot;
    HOST.players.forEach(p => {
      if (snap && snap.has(p.id)) {
        const s = snap.get(p.id);
        p.score = s.score;
        p.partyScore = s.partyScore;
        p.wins = s.wins;
        p.bestGameScore = s.bestGameScore;
        p.combo = s.combo;
      } else {
        p.score = 0;
        p.combo = 0;
      }
    });
    // v2.0/v2.1: Real Host auto-clears bots after practice; Hostless Living Lounge keeps its 8 social bots alive
    let clearedBotsCount = 0;
    if (!HOST.isLocalLounge && typeof RoomService !== 'undefined' && typeof RoomService.clearBots === 'function') {
      HOST.players.forEach(p => { if (p && p.isBot) clearedBotsCount++; });
      if (clearedBotsCount > 0) RoomService.clearBots();
    }
    HOST.practiceRound = false;
    HOST.practiceSnapshot = null;
    this.syncBadge();
    if (typeof renderHostRosterRail === 'function') renderHostRosterRail();
    if (typeof broadcastLiveFrameNow === 'function') broadcastLiveFrameNow();
    if (!options.silent && typeof sendPlayerPersonal === 'function') {
      HOST.players.forEach(p => {
        if (!p.isBot && !p.isHost) sendPlayerPersonal(p);
      });
    }
    if (options.completed) {
      const gName = options.gameName ? (' (' + options.gameName + ')') : '';
      const botNote = clearedBotsCount > 0 ? (' และล้างบอทออก ' + clearedBotsCount + ' ตัวแล้ว') : ' (ล้างบอทเรียบร้อย)';
      const msg = '🧪 จบรอบทดลองเล่น' + gName + ' แล้ว — ไม่เก็บคะแนน' + botNote + ' พร้อมแข่งจริงได้เลย!';
      if (typeof setHostLog === 'function') setHostLog(msg);
      if (typeof showAstralToast === 'function') showAstralToast(msg, 4500);
    }
    if (HOST.isLocalLounge && typeof window !== 'undefined' && typeof window.onLocalLoungePracticeEnded === 'function') {
      window.onLocalLoungePracticeEnded(options);
    }
    return true;
  },

  syncBadge() {
    if (typeof document === 'undefined') return;
    const badge = document.getElementById('practiceModeBadge');
    if (badge) badge.classList.toggle('hidden', !HOST.practiceRound);
    if (document.body) document.body.classList.toggle('is-practice-round', Boolean(HOST.practiceRound));
  },

  syncButtons(modeKey, isRunning) {
    if (typeof document === 'undefined') return;
    const map = {
      dance: ['btnStartDance', 'btnPracticeDance', 'btnStopDance'],
      aeiou: ['btnStartAeiou', 'btnPracticeAeiou', 'btnStopAeiou'],
      dash: ['btnStartDash', 'btnPracticeDash', 'btnStopDash'],
      relic_rush: ['btnStartRelic', 'btnPracticeRelic', 'btnStopRelic'],
      trivia: ['btnStartTrivia', 'btnPracticeTrivia', 'btnStopTrivia'],
      fair_judgment: ['btnStartFair', 'btnPracticeFair', 'btnStopFair']
    };
    const ids = map[modeKey];
    if (!ids) return;
    const startBtn = document.getElementById(ids[0]);
    const pracBtn = document.getElementById(ids[1]);
    const stopBtn = document.getElementById(ids[2]);
    if (startBtn) startBtn.classList.toggle('hidden', Boolean(isRunning));
    if (pracBtn) pracBtn.classList.toggle('hidden', Boolean(isRunning));
    if (stopBtn) stopBtn.classList.toggle('hidden', !isRunning);
    if (typeof syncHostQuickStartBtn === 'function') syncHostQuickStartBtn();
  }
};
