// ============================================================================
// Module: src/ui/host-ui.js
// Astral Carnival Host UI: Collapsible Roster Rail, Tabbed Settings, Fullscreen QR,
// Toast Feedback, Character Search (110 Roster), Skill Bots & Podium
// ============================================================================

let pendingConfirmAction = null;
let hostHeroFilterRegion = 'ALL';
let diagRefreshTimerId = null;
let astralToastTimerId = null;
let activeSettingsTab = 'profile';
let hostRosterOpen = false;

function showAstralToast(msg, durationMs = 2400) {
  const el = document.getElementById('astralToast');
  if (!el) return;
  el.textContent = String(msg || '');
  el.classList.remove('hidden');
  if (astralToastTimerId !== null) clearTimeout(astralToastTimerId);
  astralToastTimerId = setTimeout(() => {
    astralToastTimerId = null;
    el.classList.add('hidden');
  }, Math.max(800, Number(durationMs) || 2400));
}

const HOST_CUSTOM_WEB_BASE_KEY = 'ptd_custom_web_base_v1';

function normalizePartyWebBase(rawUrl) {
  const trimmed = String(rawUrl == null ? '' : rawUrl).trim();
  if (!trimmed) return '';
  let parsed = null;
  try {
    parsed = new URL(trimmed);
  } catch (e) {
    return '';
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
  if (parsed.username || parsed.password) return '';
  let path = parsed.pathname || '/';
  path = path.replace(/\/(index|player|mc)\.html$/i, '/');
  if (!path.endsWith('/')) {
    path = path + '/';
  }
  return parsed.origin + path;
}

function getSavedCustomWebBase() {
  try {
    return normalizePartyWebBase(localStorage.getItem(HOST_CUSTOM_WEB_BASE_KEY) || '');
  } catch (e) {
    return '';
  }
}

function setSavedCustomWebBase(rawUrl) {
  const trimmed = String(rawUrl == null ? '' : rawUrl).trim();
  if (!trimmed) {
    try { localStorage.removeItem(HOST_CUSTOM_WEB_BASE_KEY); } catch (e) {}
    return { ok: true, value: '' };
  }
  const normalized = normalizePartyWebBase(trimmed);
  if (!normalized) return { ok: false, value: '' };
  try { localStorage.setItem(HOST_CUSTOM_WEB_BASE_KEY, normalized); } catch (e) {}
  return { ok: true, value: normalized };
}

const DEFAULT_PUBLIC_PAGES_BASE = 'https://puanthaludan.oatlnwza.workers.dev/';

function getJoinUrl() {
  const mainRoom = (typeof DEFAULT_MAIN_ROOM_CODE !== 'undefined') ? DEFAULT_MAIN_ROOM_CODE : 'PTD1';
  const roomCode = String(HOST.roomCode || mainRoom).trim().toUpperCase();
  const suffix = '?room=' + encodeURIComponent(roomCode);
  const customBase = getSavedCustomWebBase();
  if (customBase) return customBase + suffix;
  if (Boolean(window.PTD_ANDROID_APK)) return DEFAULT_PUBLIC_PAGES_BASE + suffix;
  const currentNorm = normalizePartyWebBase(window.location.href);
  if (currentNorm) return currentNorm + suffix;
  return DEFAULT_PUBLIC_PAGES_BASE + suffix;
}

function renderQrBoxContent(box, url) {
  if (!box) return;
  box.innerHTML = '';
  if (typeof window.QRCode === 'function') {
    try {
      new window.QRCode(box, { text: url, width: 210, height: 210, colorDark: '#080D20', colorLight: '#ffffff' });
      return;
    } catch (e) {}
  }
  box.innerHTML = `
    <div class="qr-fallback-card">
      <div style="font-size:0.78rem;color:#475569;margin-bottom:4px;">ไม่พบระบบสร้างภาพคิวอาร์ (ออฟไลน์/CDN)</div>
      <div style="font-size:0.84rem;color:#0f172a;font-weight:700;">ให้เพื่อนเปิดลิงก์ด้านล่างแล้วกรอกรหัสห้อง</div>
      <div class="tabular-num" style="font-size:2rem;font-weight:800;letter-spacing:4px;color:#080D20;margin-top:6px;">${escapeHtml(HOST.roomCode)}</div>
    </div>
  `;
}

function openQrModal() {
  const url = getJoinUrl();
  document.getElementById('qrUrlText').textContent = url;
  const warnEl = document.getElementById('qrEnvWarning');
  if (warnEl) {
    const isHttp = /^https?:\/\//i.test(url);
    const isApkHost = Boolean(window.PTD_ANDROID_APK) && !getSavedCustomWebBase();
    if (isApkHost) {
      warnEl.textContent = '📱 เปิดจากแอป Android — คิวอาร์นี้ชี้ไปที่เว็บ ' + DEFAULT_PUBLIC_PAGES_BASE + ' หรือให้เพื่อนกรอกรหัสห้อง ' + HOST.roomCode + ' ในแอปได้ทันที';
      warnEl.classList.remove('hidden');
    } else if (!isHttp) {
      warnEl.textContent = '⚠️ กำลังเปิดจากไฟล์ในเครื่อง — หากต้องการให้เพื่อนสแกนจากมือถือเครื่องอื่น กรุณาอัปขึ้นเว็บ (HTTPS) หรือตั้งค่าลิงก์เว็บในหน้าตั้งค่า';
      warnEl.classList.remove('hidden');
    } else if (HOST.networkState === 'fallback' || HOST.networkState === 'failed') {
      warnEl.textContent = '⚠️ ขณะนี้เชื่อมต่อระบบออนไลน์ไม่สำเร็จ — มือถือเครื่องอื่นอาจยังเข้าห้องไม่ได้จนกว่าอินเทอร์เน็ตจะพร้อม (ใช้โหมด 2 จอบนเครื่องนี้ได้ทันที)';
      warnEl.classList.remove('hidden');
    } else {
      warnEl.classList.add('hidden');
    }
  }
  const box = document.getElementById('qrCanvasBox');
  renderQrBoxContent(box, url);
  if (typeof window.QRCode !== 'function' && typeof loadExternalScriptOnce === 'function' && typeof EXTERNAL_DEPS !== 'undefined' && EXTERNAL_DEPS.qrcodejs) {
    loadExternalScriptOnce(EXTERNAL_DEPS.qrcodejs.fallback, () => {
      if (typeof window.QRCode === 'function') {
        Diagnostics.log('CDN', 'โหลด QRCode.js จากช่องทางสำรองสำเร็จ');
        renderQrBoxContent(document.getElementById('qrCanvasBox'), getJoinUrl());
      }
    }, () => {
      Diagnostics.log('CDN', 'ไม่สามารถโหลด QRCode.js ได้ — แสดงรหัสห้องแบบข้อความแทน');
    });
  }
  const modalBox = document.getElementById('qrModalBox');
  const fsBtn = document.getElementById('btnQrFullscreen');
  if (modalBox) modalBox.classList.remove('qr-large');
  if (fsBtn) fsBtn.textContent = '🔍 ขยายคิวอาร์เต็มจอ';
  document.getElementById('qrModal').classList.add('open');
}

function toggleQrLargeMode() {
  const modalBox = document.getElementById('qrModalBox');
  const fsBtn = document.getElementById('btnQrFullscreen');
  if (!modalBox) return;
  const isLarge = modalBox.classList.toggle('qr-large');
  if (fsBtn) fsBtn.textContent = isLarge ? '🔽 ย่อขนาดปกติ' : '🔍 ขยายคิวอาร์เต็มจอ';
}

function copyJoinUrl() {
  const url = getJoinUrl();
  const fallbackCopy = () => {
    try {
      const ta = document.createElement('textarea');
      ta.value = url; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand && document.execCommand('copy');
      document.body.removeChild(ta);
      const msg = ok ? 'คัดลอกลิงก์ห้องแล้ว' : 'คัดลอกอัตโนมัติไม่สำเร็จ — กรุณาคัดลอกลิงก์จากหน้าต่างคิวอาร์ด้วยตนเอง';
      setHostLog(msg);
      showAstralToast(ok ? '📋 คัดลอกลิงก์เชิญเข้าห้องแล้ว' : '⚠️ คัดลอกอัตโนมัติไม่สำเร็จ');
    } catch (e) {
      setHostLog('คัดลอกอัตโนมัติไม่สำเร็จ — กรุณาคัดลอกลิงก์ด้วยตนเอง');
      showAstralToast('⚠️ คัดลอกอัตโนมัติไม่สำเร็จ');
    }
  };
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function' && window.isSecureContext) {
    navigator.clipboard.writeText(url).then(() => {
      setHostLog('คัดลอกลิงก์ห้องแล้ว');
      showAstralToast('📋 คัดลอกลิงก์เชิญเข้าห้องแล้ว');
    }).catch(() => fallbackCopy());
  } else {
    fallbackCopy();
  }
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
  if (id === 'diagModal' && diagRefreshTimerId !== null) {
    clearInterval(diagRefreshTimerId);
    diagRefreshTimerId = null;
  }
}

function toggleHostRoster() {
  const rail = document.getElementById('hostRosterRail');
  const btn = document.getElementById('btnToggleRoster');
  const bd = document.getElementById('rosterBackdrop');
  if (!rail) return;
  const narrow = window.innerWidth <= 960;
  if (narrow) {
    const open = !rail.classList.contains('force-open');
    rail.classList.toggle('force-open', open);
    rail.classList.remove('collapsed');
    if (bd) bd.classList.toggle('hidden', !open);
    hostRosterOpen = open;
  } else {
    hostRosterOpen = rail.classList.contains('collapsed');
    rail.classList.toggle('collapsed', !hostRosterOpen);
    rail.classList.remove('force-open');
    if (bd) bd.classList.add('hidden');
  }
  if (btn) btn.classList.toggle('active', hostRosterOpen);
  if (hostRosterOpen) renderHostRosterRail();
  if (HOST.resizeTimerId !== null) clearTimeout(HOST.resizeTimerId);
  HOST.resizeTimerId = setTimeout(() => { HOST.resizeTimerId = null; resizeStage(); }, 60);
}

function renderHostRosterRail() {
  const box = document.getElementById('rosterListBox');
  const badge = document.getElementById('rosterCountBadge');
  const hint = document.getElementById('rosterPlaylistHint');
  if (!box) return;

  const all = Array.from(HOST.players.values());
  if (badge) badge.textContent = String(all.length);

  if (hint && typeof PartyDirector !== 'undefined') {
    const list = PartyDirector.getActivePlaylist();
    const names = list.map(x => (GAME_CATALOG[x.key] ? GAME_CATALOG[x.key].icon + ' ' + GAME_CATALOG[x.key].title.replace(/^เกม/, '') : x.key)).join(' → ');
    hint.textContent = 'รายการปาร์ตี้: ' + names;
  }

  if (all.length === 0) {
    box.innerHTML = `
      <div class="roster-empty" id="rosterEmptyState">
        <strong>✨ เวทีพร้อมต้อนรับแล้ว!</strong>
        ยังไม่มีผู้เล่นในห้อง — เปิดคิวอาร์ชวนเพื่อน หรือเพิ่มบอทด้านล่างเพื่อทดลองเล่นได้ทันที
      </div>
    `;
    return;
  }

  const showParty = PartyDirector.isActive() && ScoringService.history.length > 0;
  all.sort((a, b) => {
    if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
    if (a.isBot !== b.isBot) return a.isBot ? 1 : -1;
    return ScoringService.comparePlayers(a, b, showParty);
  });

  const shown = all.slice(0, 30);
  const html = shown.map(p => {
    const pts = showParty ? (p.partyScore || 0) : (p.score || 0);
    const botTag = (p.isBot && p.botSkill && BOT_DIFFICULTIES[p.botSkill]) ? BOT_DIFFICULTIES[p.botSkill].badge : '';
    const statusHtml = p.spectating
      ? '<span class="st-wait">● รอรอบถัดไป</span>'
      : (!p.connected && !p.isBot && !p.isHost
        ? '<span class="st-wait">◌ รอเชื่อมใหม่</span>'
        : '<span class="st-live">● พร้อมลุย</span>');
    const roleLabel = p.isHost ? '👑 พิธีกร' : (p.isBot ? `${botTag} บอท` : '📱 มือถือ');
    return `
      <div class="roster-card ${p.isHost ? 'is-host' : ''} ${(!p.connected && !p.isBot && !p.isHost) ? 'is-disconnected' : ''}">
        <img src="${escapeHtml(MascotRegistry.getPortraitUrl(p.avatarId))}" alt="" loading="lazy" />
        <div class="roster-meta">
          <div class="roster-name">${escapeHtml(p.name)}</div>
          <div class="roster-sub"><span>${roleLabel}</span> ${statusHtml}</div>
        </div>
        <div class="roster-score tabular-num">${pts}</div>
      </div>
    `;
  }).join('');

  const extra = all.length > shown.length
    ? `<div style="text-align:center;font-size:0.74rem;color:var(--muted-lavender);padding:4px;">+ อีก ${all.length - shown.length} คนในสนาม</div>`
    : '';
  box.innerHTML = html + extra;
}

function setBotDifficulty(level) {
  HOST.botDifficulty = normalizeBotSkill(level);
  const prof = BOT_DIFFICULTIES[HOST.botDifficulty];
  setHostLog(`ตั้งระดับความเก่งบอทเป็น: ${prof.badge} ${prof.label}`);
}

function addConfiguredBots() {
  const countEl = document.getElementById('botCountSelect');
  const diffEl = document.getElementById('botDifficultySelect');
  const count = Math.max(1, Math.min(50, Number(countEl ? countEl.value : 5) || 5));
  const diff = normalizeBotSkill(diffEl ? diffEl.value : HOST.botDifficulty);
  HOST.botDifficulty = diff;
  addBots(count, diff);
}

function addBots(n, skill = null) {
  const diff = normalizeBotSkill(skill || HOST.botDifficulty);
  const prof = BOT_DIFFICULTIES[diff];
  const existing = HOST.players.size;
  for (let i = 0; i < n; i++) {
    const idx = existing + i;
    const id = 'bot_' + Date.now() + '_' + i + '_' + Math.floor(Math.random() * 999);
    const name = BOT_NAMES[idx % BOT_NAMES.length] + (idx >= BOT_NAMES.length ? (Math.floor(idx / BOT_NAMES.length) + 1) : '');
    createPlayer(id, name, idx % AVATARS.length, true, diff);
  }
  if (HOST.mode === 'dance') layoutDanceStage();
  if (HOST.mode === 'aeiou') layoutAeiouStart();
  if (HOST.mode === 'dash' && !HOST.dash.active) layoutDashStart();
  renderHostRosterRail();
  broadcastLiveFrameNow();
  setHostLog(`เพิ่มบอท (${prof.badge} ${prof.label}) +${n} ตัว (รวม ${HOST.players.size} คน)`);
  showAstralToast(`🤖 เพิ่มบอท +${n} ตัวแล้ว (รวม ${HOST.players.size} คน)`);
}

function setBotTarget(target) {
  const need = Math.max(0, target - HOST.players.size);
  if (need > 0) addBots(need);
  else setHostLog('มีผู้เล่นในห้องแล้ว ' + HOST.players.size + ' คน');
}

function clearBots() {
  RoomService.clearBots();
  renderHostRosterRail();
  broadcastLiveFrameNow();
  setHostLog('ล้างผู้เล่นจำลองเรียบร้อย');
  showAstralToast('🧹 ล้างบอททั้งหมดเรียบร้อย');
}

function resetAllScores() {
  ScoringService.resetPartyScoring();
  renderHostRosterRail();
  broadcastHostState();
  broadcastLiveFrameNow();
  setHostLog('รีเซ็ตคะแนนทุกคนเป็น 0 แล้ว');
  showAstralToast('🔄 รีเซ็ตคะแนนทุกคนเป็น 0 แล้ว');
}

function confirmClearAllPlayers() {
  pendingConfirmAction = { type: 'clear_all_players' };
  document.getElementById('confirmTitle').textContent = '🧹 เคลียร์ผู้เล่นและบอททั้งหมด?';
  document.getElementById('confirmDesc').textContent = 'ลบผู้เล่นและบอททุกคนออกจากห้อง (เหลือเฉพาะพิธีกร) และรีเซ็ตคะแนนเริ่มรอบใหม่';
  document.getElementById('confirmModal').classList.add('open');
}

function clearAllPlayersNow() {
  PartyDirector.returnToLobby();
  GameRegistry.stopAll(true);
  const removed = RoomService.clearAllNonHostPlayers();
  ScoringService.resetPartyScoring();
  RoomService.ensureHostPlayer();
  renderHostRosterRail();
  broadcastHostState();
  broadcastLiveFrameNow();
  if (typeof HostPersistence !== 'undefined') HostPersistence.save(true);
  setHostLog(`เคลียร์ผู้เล่นและบอททั้งหมดเรียบร้อย (${removed} คน)`);
  showAstralToast(`🧹 เคลียร์คนทั้งหมดออกแล้ว (${removed} คน)`, 2600);
}

// Guard against accidental tab click during active automated Party
function requestSwitchMode(newMode) {
  if (PartyDirector.isActive() && PartyDirector.state !== 'FINAL_RESULTS') {
    pendingConfirmAction = { type: 'switch_mode', targetMode: newMode };
    document.getElementById('confirmTitle').textContent = 'กำลังอยู่ในโหมดปาร์ตี้อัตโนมัติ';
    document.getElementById('confirmDesc').textContent = 'การสลับโหมดเองจะหยุดลำดับปาร์ตี้อัตโนมัติปัจจุบัน ยืนยันหรือไม่?';
    document.getElementById('confirmModal').classList.add('open');
    return;
  }
  if (PartyDirector.state === 'FINAL_RESULTS') PartyDirector.returnToLobby();
  switchMode(newMode);
}

function switchMode(newMode, fromParty = false) {
  if (!GameRegistry.get(newMode)) return;
  GameRegistry.stopAll(true);
  HostInputAdapter.releaseAllKeys();

  HOST.mode = newMode;
  const modeMap = [
    ['Stage', 'stage'],
    ['Dance', 'dance'],
    ['Aeiou', 'aeiou'],
    ['Dash', 'dash'],
    ['Relic', 'relic_rush'],
    ['Trivia', 'trivia'],
    ['Fair', 'fair_judgment']
  ];
  modeMap.forEach(([cap, key]) => {
    const tEl = document.getElementById('tab' + cap);
    const cEl = document.getElementById('ctrl' + cap);
    if (tEl) tEl.classList.toggle('active', key === newMode);
    if (cEl) cEl.classList.toggle('hidden', key !== newMode);
  });

  document.getElementById('danceBanner').classList.add('hidden');
  document.getElementById('aeiouBanner').classList.add('hidden');
  document.getElementById('dashBanner').classList.add('hidden');
  const rb = document.getElementById('relicBanner');
  if (rb) rb.classList.add('hidden');
  const tb = document.getElementById('triviaBoard');
  if (tb) tb.classList.add('hidden');
  const fb = document.getElementById('fairBoard');
  if (fb) fb.classList.add('hidden');

  const kbdBar = document.getElementById('hostKbdHint');
  if (newMode === 'stage') {
    document.getElementById('modeHintHud').textContent = 'โหมดเวทีอิสระ — สแกนเข้าห้อง หรือกด "เริ่มปาร์ตี้!" เพื่อแข่งครบทุกเกมอัตโนมัติ';
    if (kbdBar) kbdBar.textContent = '⌨️ พิธีกรเล่นได้ทันที: ลูกศร/WASD เดิน • Space กระโดด • E เชียร์ • Esc พักเกม';
  } else if (newMode === 'dance') {
    document.getElementById('modeHintHud').textContent = 'เกม 1: เต้นตามจังหวะ — กดลูกศรให้ครบและไวก่อนหมดเวลา!';
    if (kbdBar) kbdBar.textContent = GAME_CATALOG.dance.hostKeys;
  } else if (newMode === 'aeiou') {
    document.getElementById('modeHintHud').textContent = 'เกม 2: เออีไอโอยู — กดค้างเพื่อย่องเข้าเส้นชัย อย่าขยับตอนสัตว์ประหลาดหันมา!';
    if (kbdBar) kbdBar.textContent = GAME_CATALOG.aeiou.hostKeys;
  } else if (newMode === 'dash') {
    document.getElementById('modeHintHud').textContent = 'เกม 3: วิ่งฝ่าด่าน 8 ด่าน — กดรัวเพื่อเร่งความเร็ว และหลบขึ้น–ลง!';
    if (kbdBar) kbdBar.textContent = GAME_CATALOG.dash.hostKeys;
  } else if (newMode === 'relic_rush') {
    document.getElementById('modeHintHud').textContent = 'เกม 4: ชิงผลึกข้ามมิติ (60 วิ) — เก็บผลึกแล้วนำกลับแท่นฝากซ้าย–ขวา พุ่งชนแย่งผลึกทองได้!';
    if (kbdBar) kbdBar.textContent = GAME_CATALOG.relic_rush.hostKeys;
  } else if (newMode === 'trivia') {
    document.getElementById('modeHintHud').textContent = 'เกม รู้มั้ย? — ตอบคำถามคัดออก 10 ข้อ ข้อละ 15 วิ ผิดคัดออกทันที!';
    if (kbdBar) kbdBar.textContent = GAME_CATALOG.trivia.hostKeys;
  } else if (newMode === 'fair_judgment') {
    document.getElementById('modeHintHud').textContent = 'เกม 5: ตัดสินอย่างเป็นธรรม (1 นาที) — ทุกคนเห็นข้อมูลคนละส่วน คุยแลกเปลี่ยนแล้วร่วมกันตัดสิน!';
    if (kbdBar) kbdBar.textContent = GAME_CATALOG.fair_judgment.hostKeys;
  }

  if (typeof document !== 'undefined' && document.body) {
    document.body.dataset.hostMode = newMode;
  }
  const adapter = GameRegistry.get(newMode);
  if (adapter && typeof adapter.setup === 'function') adapter.setup();
  if (typeof resizeStage === 'function') resizeStage();
  if (typeof drawScene === 'function') drawScene();
  if (typeof renderHostChatBanner === 'function') renderHostChatBanner();
  MusicEngine.syncForHost();
  renderHostRosterRail();
  if (typeof syncHostQuickStartBtn === 'function') syncHostQuickStartBtn();
  if (typeof closeHostNavDrawer === 'function' && !fromParty && window.innerWidth <= 1180) closeHostNavDrawer();
  if (!fromParty) {
    broadcastHostState();
    broadcastLiveFrameNow();
  }
}

function startPartyFlow() {
  PartyDirector.startParty();
}

function togglePartyPause() {
  PartyDirector.togglePause();
}

function confirmPartyAction(action) {
  pendingConfirmAction = { type: action };
  const titleEl = document.getElementById('confirmTitle');
  const descEl = document.getElementById('confirmDesc');
  if (action === 'skip') {
    titleEl.textContent = '⏭ ข้ามรอบปัจจุบัน?';
    descEl.textContent = 'ระบบจะข้ามไปยังขั้นตอนถัดไปในรายการปาร์ตี้ทันที';
  } else if (action === 'restart_round') {
    titleEl.textContent = '🔄 เริ่มเกมนี้ใหม่?';
    descEl.textContent = 'เริ่มนับถอยหลังและเล่นเกมปัจจุบันใหม่อีกครั้ง';
  } else if (action === 'end') {
    titleEl.textContent = '⏹ จบปาร์ตี้ทันที?';
    descEl.textContent = 'ระบบจะหยุดปาร์ตี้และสรุปผลคะแนนที่แข่งขันไปแล้ว';
  }
  document.getElementById('confirmModal').classList.add('open');
}

function executeConfirmedAction() {
  const act = pendingConfirmAction;
  pendingConfirmAction = null;
  closeModal('confirmModal');
  if (!act) return;
  if (act.type === 'skip') PartyDirector.skipCurrentRound();
  else if (act.type === 'restart_round') PartyDirector.restartCurrentRound();
  else if (act.type === 'end') PartyDirector.endParty(true);
  else if (act.type === 'switch_mode') {
    PartyDirector.returnToLobby();
    switchMode(act.targetMode);
  }
  else if (act.type === 'new_room') {
    startFreshRoom();
  }
  else if (act.type === 'clear_all_players') {
    clearAllPlayersNow();
  }
}

function syncHostProfilePill() {
  const prof = HOST.hostProfile;
  const img = document.getElementById('hostPillAvatar');
  const lbl = document.getElementById('hostPillName');
  if (img) img.src = MascotRegistry.getPortraitUrl(prof.avatarId);
  if (lbl) lbl.textContent = prof.participating ? ('👑 ' + prof.name) : '🎤 พิธีกร (คุมจอ)';
  const mnt = document.getElementById('hostMiniNameText');
  if (mnt) mnt.textContent = prof.name;
}

function setHostHeroFilter(region) {
  hostHeroFilterRegion = region || 'ALL';
  const row = document.getElementById('hostHeroFilterRow');
  if (row) {
    row.querySelectorAll('button[data-region]').forEach(b => {
      b.classList.toggle('active', b.dataset.region === hostHeroFilterRegion);
    });
  }
  renderHostHeroPicker();
}

function switchSettingsTab(tabKey) {
  activeSettingsTab = tabKey || 'profile';
  const bar = document.getElementById('settingsTabBar');
  if (bar) {
    bar.querySelectorAll('button[data-stab]').forEach(b => {
      b.classList.toggle('active', b.dataset.stab === activeSettingsTab);
    });
  }
  const map = {
    profile: 'settingsTabProfile',
    playlist: 'settingsTabPlaylist',
    rules: 'settingsTabRules',
    security: 'settingsTabSecurity'
  };
  Object.entries(map).forEach(([k, id]) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('hidden', k !== activeSettingsTab);
  });
}

function openPartySettingsModal(initialTab = 'profile') {
  const chkHost = document.getElementById('chkHostParticipate');
  const inpName = document.getElementById('hostNameInput');
  const readySel = document.getElementById('readyTimerSelect');
  const chkBots = document.getElementById('chkExcludeBotsScore');
  const searchInp = document.getElementById('hostHeroSearchInput');
  if (chkHost) chkHost.checked = HOST.hostProfile.participating;
  if (inpName) inpName.value = HOST.hostProfile.name;
  if (readySel) readySel.value = String(PartyDirector.config.readyDuration);
  if (chkBots) chkBots.checked = ScoringService.excludeBotsInParty;
  if (searchInp) searchInp.value = '';
  const chkRm = document.getElementById('chkReducedMotion');
  if (chkRm) chkRm.checked = HOST.reducedMotion;
  const mv = document.getElementById('musicVolSlider');
  const sv = document.getElementById('sfxVolSlider');
  if (mv) { mv.value = String(Math.round(Sound.musicVolume * 100)); setMusicVolume(mv.value); }
  if (sv) { sv.value = String(Math.round(Sound.sfxVolume * 100)); setSfxVolume(sv.value); }
  const wbInp = document.getElementById('customWebBaseInput');
  if (wbInp) wbInp.value = getSavedCustomWebBase();

  switchSettingsTab(initialTab || 'profile');
  renderHostHeroPicker();
  renderPlaylistConfig();
  document.getElementById('partySettingsModal').classList.add('open');
}

function renderHostHeroPicker() {
  const box = document.getElementById('hostHeroPicker');
  if (!box) return;
  box.innerHTML = '';
  const searchEl = document.getElementById('hostHeroSearchInput');
  const qStr = searchEl ? searchEl.value.trim().toLowerCase() : '';
  const baseList = hostHeroFilterRegion === 'ALL'
    ? AVATARS
    : AVATARS.filter(av => av.region === hostHeroFilterRegion);
  const list = qStr
    ? baseList.filter(av => (av.label + ' ' + (av.title || '') + ' ' + (av.element || '')).toLowerCase().includes(qStr))
    : baseList;

  if (list.length === 0) {
    box.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:var(--muted-lavender);padding:16px;font-size:0.84rem;">ไม่พบตัวละครที่ตรงกับคำค้นหา</div>';
  } else {
    list.forEach(av => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'host-hero-btn' + (av.id === HOST.hostProfile.avatarId ? ' selected' : '');
      btn.innerHTML = `<img src="${escapeHtml(av.portrait)}" alt="${escapeHtml(av.label)}" loading="lazy" /><span>${escapeHtml(av.label)}</span>`;
      btn.onclick = () => {
        HOST.hostProfile.avatarId = av.id;
        applyHostPlayerSettings();
        renderHostHeroPicker();
      };
      box.appendChild(btn);
    });
  }
  const infoCard = document.getElementById('hostHeroInfoCard');
  if (infoCard && typeof buildHeroPreviewHtml === 'function') {
    infoCard.innerHTML = buildHeroPreviewHtml(MascotRegistry.getByAvatarId(HOST.hostProfile.avatarId));
  }
}

function applyHostPlayerSettings() {
  const chk = document.getElementById('chkHostParticipate');
  const inp = document.getElementById('hostNameInput');
  if (chk) HOST.hostProfile.participating = Boolean(chk.checked);
  if (inp) HOST.hostProfile.name = sanitizePlayerName(inp.value, 'พิธีกร');
  RoomService.ensureHostPlayer();
  syncHostProfilePill();
  renderHostRosterRail();
  broadcastLiveFrameNow();
}

function renderPlaylistConfig() {
  const box = document.getElementById('playlistConfigBox');
  if (!box) return;
  box.innerHTML = '';
  PartyDirector.config.playlist.forEach((item, idx) => {
    const meta = GAME_CATALOG[item.key];
    if (!meta) return;
    const row = document.createElement('div');
    row.className = 'playlist-item';
    row.innerHTML = `
      <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:700;font-size:0.9rem;">
        <input type="checkbox" ${item.enabled ? 'checked' : ''} onchange="togglePlaylistItem(${idx}, this.checked)" />
        <span>${idx + 1}. ${meta.icon} ${meta.title}</span>
      </label>
      <div style="display:flex;gap:4px;">
        <button class="btn sm" type="button" onclick="movePlaylistItem(${idx}, -1)" ${idx === 0 ? 'disabled' : ''}>▲</button>
        <button class="btn sm" type="button" onclick="movePlaylistItem(${idx}, 1)" ${idx === PartyDirector.config.playlist.length - 1 ? 'disabled' : ''}>▼</button>
      </div>
    `;
    box.appendChild(row);
  });
}

function togglePlaylistItem(idx, checked) {
  const list = PartyDirector.config.playlist;
  if (!list[idx]) return;
  list[idx].enabled = Boolean(checked);
  if (!list.some(x => x.enabled)) {
    list[idx].enabled = true;
    setHostLog('ต้องเปิดไว้อย่างน้อย 1 เกมในรายการปาร์ตี้');
    showAstralToast('⚠️ ต้องเปิดเกมไว้อย่างน้อย 1 เกม');
  }
  renderPlaylistConfig();
  renderHostRosterRail();
}

function movePlaylistItem(idx, dir) {
  const list = PartyDirector.config.playlist;
  const target = idx + dir;
  if (target < 0 || target >= list.length) return;
  const tmp = list[idx];
  list[idx] = list[target];
  list[target] = tmp;
  renderPlaylistConfig();
  renderHostRosterRail();
}

function savePartySettingsAndClose() {
  applyHostPlayerSettings();
  const readySel = document.getElementById('readyTimerSelect');
  const chkBots = document.getElementById('chkExcludeBotsScore');
  if (readySel) PartyDirector.config.readyDuration = Number(readySel.value) || 0;
  if (chkBots) ScoringService.excludeBotsInParty = Boolean(chkBots.checked);
  const wbInp = document.getElementById('customWebBaseInput');
  if (wbInp) {
    const res = setSavedCustomWebBase(wbInp.value);
    if (!res.ok) {
      showAstralToast('⚠️ ลิงก์เว็บไม่ถูกต้อง (ต้องขึ้นต้นด้วย https:// หรือ http:// และห้ามใส่รหัสผ่านในลิงก์)', 3800);
      return;
    }
    wbInp.value = res.value;
  }
  renderHostRosterRail();
  closeModal('partySettingsModal');
  setHostLog('บันทึกการตั้งค่าพิธีกรและรายการเกมแล้ว');
  showAstralToast('💾 บันทึกการตั้งค่าแล้ว');
}

function openLeaderboardModal(customTitle, usePartyScore = false) {
  const showParty = usePartyScore || (PartyDirector.isActive() && ScoringService.history.length > 0);
  document.getElementById('leaderTitle').textContent = customTitle || (showParty ? '🏆 ตารางคะแนนรวมปาร์ตี้' : '🏆 ตารางคะแนนรวมงานเลี้ยง');
  document.getElementById('leaderSub').textContent = showParty
    ? 'คะแนนมาตรฐานรวมทุกเกม (ปรับฐานเท่ากัน 1,000 แต้ม/เกม)'
    : 'รวมคะแนนสะสมจากทุกโหมดเกม';

  const sorted = ScoringService.getSortedLeaderboard(showParty);
  const podium = document.getElementById('podiumRow');
  const list = document.getElementById('rankList');
  podium.innerHTML = ''; list.innerHTML = '';

  if (sorted.length === 0) {
    podium.innerHTML = '<div style="color:var(--muted);padding:20px;">ยังไม่มีผู้เล่นในห้อง</div>';
  } else {
    [1, 0, 2].forEach(idx => {
      const p = sorted[idx];
      if (!p) return;
      const pts = showParty ? (p.partyScore || 0) : p.score;
      const cls = idx === 0 ? 'podium-1' : (idx === 1 ? 'podium-2' : 'podium-3');
      const medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : '🥉');
      const botTag = (p.isBot && p.botSkill && BOT_DIFFICULTIES[p.botSkill]) ? (' ' + BOT_DIFFICULTIES[p.botSkill].badge) : '';
      const col = document.createElement('div');
      col.className = 'podium-col ' + cls;
      col.innerHTML = `
        <img class="podium-avatar" src="${escapeHtml(MascotRegistry.getPortraitUrl(p.avatarId))}" alt="" />
        <div style="font-weight:800;font-size:0.96rem;">${medal} ${p.isHost ? '👑 ' : ''}${escapeHtml(p.name)}${botTag}</div>
        <div class="tabular-num" style="font-weight:800;font-size:1.12rem;">${pts} แต้ม</div>
      `;
      podium.appendChild(col);
    });

    sorted.slice(0, 25).forEach((p, idx) => {
      const pts = showParty ? (p.partyScore || 0) : p.score;
      const botTag = (p.isBot && p.botSkill && BOT_DIFFICULTIES[p.botSkill]) ? (' ' + BOT_DIFFICULTIES[p.botSkill].badge) : '';
      const row = document.createElement('div');
      row.className = 'rank-item';
      row.innerHTML = `
        <span><strong>#${idx + 1}</strong> <img class="rank-avatar" src="${escapeHtml(MascotRegistry.getPortraitUrl(p.avatarId))}" alt="" />${p.isHost ? '👑 ' : ''}${escapeHtml(p.name)}${botTag}</span>
        <span class="tabular-num" style="color:var(--gold);font-weight:700;">${pts} คะแนน</span>
      `;
      list.appendChild(row);
    });
  }
  document.getElementById('leaderModal').classList.add('open');
}

function toggleSplitSim() {
  const pane = document.getElementById('simPane');
  const open = !pane.classList.contains('open');
  pane.classList.toggle('open', open);
  document.getElementById('btnToggleSplit').classList.toggle('active', open);
  // Auto-collapse side roster rail while 2-screen sim is open so stage stays spacious
  const rail = document.getElementById('hostRosterRail');
  if (open && rail && !rail.classList.contains('collapsed')) {
    rail.classList.add('collapsed');
    hostRosterOpen = false;
    const rbtn = document.getElementById('btnToggleRoster');
    if (rbtn) rbtn.classList.remove('active');
  }
  if (open && !window.MOBILE_SIM) {
    window.MOBILE_SIM = mountMobileController(document.getElementById('embeddedMobileMount'), HOST.roomCode, true);
    window.MOBILE_SIM.onHostState(buildStatePayload());
    window.MOBILE_SIM.onLiveFrame(buildLiveFramePayload());
  }
  if (HOST.resizeTimerId !== null) clearTimeout(HOST.resizeTimerId);
  HOST.resizeTimerId = setTimeout(() => { HOST.resizeTimerId = null; resizeStage(); }, 60);
}

function openDiagModal() {
  refreshDiagModal();
  document.getElementById('diagModal').classList.add('open');
  if (diagRefreshTimerId !== null) clearInterval(diagRefreshTimerId);
  diagRefreshTimerId = setInterval(refreshDiagModal, 1000);
}

function refreshDiagModal() {
  const grid = document.getElementById('diagStatsGrid');
  const logBox = document.getElementById('diagEventLog');
  if (!grid || !logBox) return;
  const s = Diagnostics.getSnapshot();
  grid.innerHTML = `
    <div class="diag-tile"><span>สถานะเครือข่าย</span><strong>${escapeHtml(s.networkLabel)}</strong></div>
    <div class="diag-tile"><span>เฟรมเรต / เวลาเฟรม</span><strong class="tabular-num">${s.fps} FPS (${s.avgFrameMs} ms)</strong></div>
    <div class="diag-tile"><span>มือถือออนไลน์ / ผู้เล่นรวม</span><strong class="tabular-num">${s.remoteConns} เครื่อง / ${s.totalPlayers} คน</strong></div>
    <div class="diag-tile"><span>บอท / รอเข้ารอบถัดไป</span><strong class="tabular-num">${s.bots} บอท / ${s.spectating} คน</strong></div>
    <div class="diag-tile"><span>เชื่อมใหม่สำเร็จ / เข้ากลางรอบ</span><strong class="tabular-num">${s.reconnectCount} / ${s.lateJoinCount} ครั้ง</strong></div>
    <div class="diag-tile"><span>กันสแปม / รูปแบบผิด / ผิดรอบ</span><strong class="tabular-num">${s.droppedRateLimit} / ${s.droppedSchema} / ${s.droppedStaleRound}</strong></div>
    <div class="diag-tile"><span>กันสวมสิทธิ์ / ส่งซ้ำ / ผิดจังหวะ</span><strong class="tabular-num">${s.droppedAuth} / ${s.droppedReplay} / ${s.droppedPhase}</strong></div>
    <div class="diag-tile"><span>สัญญาณชีพจร (ส่ง/รับ) / หลุดเงียบ</span><strong class="tabular-num">${s.heartbeatsSent} / ${s.heartbeatsIn} • หลุดเงียบ ${s.silentDropCount}</strong></div>
    <div class="diag-tile"><span>ชนรหัสห้อง / กู้ห้องตอนรีเฟรช</span><strong class="tabular-num">${s.peerConflictCount} ครั้ง • ${s.hostRecovered ? 'กู้ห้องเดิมแล้ว' : 'ห้องใหม่'}</strong></div>
  `;
  logBox.innerHTML = s.events.length
    ? s.events.map(ev => `<div class="diag-log-row"><span class="diag-ts">[${escapeHtml(ev.ts)}]</span> <strong>${escapeHtml(ev.category)}</strong> ${escapeHtml(ev.message)}</div>`).join('')
    : '<div style="color:var(--muted);font-size:0.82rem;">ยังไม่มีเหตุการณ์บันทึก</div>';
}

function confirmStartNewRoom() {
  closeModal('diagModal');
  pendingConfirmAction = { type: 'new_room' };
  document.getElementById('confirmTitle').textContent = '🆕 ปิดห้องเดิมและเปิดห้องใหม่?';
  document.getElementById('confirmDesc').textContent = 'มือถือที่เชื่อมต่ออยู่จะได้รับแจ้งว่าห้องปิดแล้ว ล้างคะแนนและรายชื่อเดิมทั้งหมด แล้วสร้างรหัสห้องใหม่';
  document.getElementById('confirmModal').classList.add('open');
}

function startFreshRoom() {
  PartyDirector.returnToLobby();
  GameRegistry.stopAll(true);
  if (typeof HostPersistence !== 'undefined') HostPersistence.clear();
  NetworkAdapter.cleanup(true, true);
  HOST.players.clear();
  ScoringService.resetPartyScoring();
  HOST.roomCode = (typeof DEFAULT_MAIN_ROOM_CODE !== 'undefined') ? DEFAULT_MAIN_ROOM_CODE : genRoomCode();
  const rcEl = document.getElementById('roomCodeText');
  const qrEl = document.getElementById('qrRoomCode');
  if (rcEl) rcEl.textContent = HOST.roomCode;
  if (qrEl) qrEl.textContent = HOST.roomCode;
  RoomService.ensureHostPlayer();
  syncHostProfilePill();
  renderHostRosterRail();
  NetworkAdapter.init(HOST.roomCode, false);
  if (typeof HostPersistence !== 'undefined') HostPersistence.save(true);
  setHostLog('เปิดห้องใหม่รหัส ' + HOST.roomCode + ' เรียบร้อยแล้ว');
  showAstralToast('🆕 เปิดห้องใหม่รหัส ' + HOST.roomCode + ' แล้ว!', 3200);
}

function toggleUtilityMenu() {
  const wrap = document.getElementById('utilityMenuWrap');
  const btn = document.getElementById('btnUtilityMenu');
  if (!wrap) return;
  const isOpen = wrap.classList.toggle('open');
  if (btn) btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
}

function closeUtilityMenu() {
  const wrap = document.getElementById('utilityMenuWrap');
  const btn = document.getElementById('btnUtilityMenu');
  if (wrap) wrap.classList.remove('open');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

document.addEventListener('click', (e) => {
  const wrap = document.getElementById('utilityMenuWrap');
  if (wrap && wrap.classList.contains('open') && !wrap.contains(e.target)) {
    closeUtilityMenu();
  }
});

let _launcherPickedAvatarId = 46; // Default Oat (นักธนูเอลฟ์)
let _launcherCharFilter = 'TROUBLEMAKER';

function openQuickHostRename() {
  const cur = (HOST && HOST.hostProfile && HOST.hostProfile.name) ? HOST.hostProfile.name : 'พิธีกร';
  const next = window.prompt('เปลี่ยนชื่อพิธีกร (ไม่เกิน 10 ตัวอักษร):', cur);
  if (next === null) return;
  const clean = sanitizePlayerName(next, 'พิธีกร');
  HOST.hostProfile.name = clean;
  const inp = document.getElementById('hostNameInput');
  if (inp) inp.value = clean;
  applyHostPlayerSettings();
  showAstralToast('👑 เปลี่ยนชื่อพิธีกรเป็น "' + clean + '" แล้ว');
}

function toggleLauncherCharDrawer(forceState) {
  const dr = document.getElementById('launcherCharDrawer');
  if (!dr) return;
  const show = typeof forceState === 'boolean' ? forceState : dr.classList.contains('hidden');
  dr.classList.toggle('hidden', !show);
  if (show) renderLauncherCharGrid();
}

function setLauncherCharFilter(reg) {
  _launcherCharFilter = reg || 'TROUBLEMAKER';
  const row = document.getElementById('launcherCharFilterRow');
  if (row) row.querySelectorAll('button[data-lreg]').forEach(b => b.classList.toggle('active', b.dataset.lreg === _launcherCharFilter));
  renderLauncherCharGrid();
}

function syncLauncherPickedPreview() {
  const av = MascotRegistry.getByAvatarId(_launcherPickedAvatarId);
  const img = document.getElementById('launcherPickedAvatarImg');
  const nm = document.getElementById('launcherPickedAvatarName');
  if (img && av) img.src = av.portrait;
  if (nm && av) nm.textContent = av.nickname || av.label;
}

function renderLauncherCharGrid() {
  const box = document.getElementById('launcherCharGrid');
  if (!box || typeof AVATARS === 'undefined') return;
  const list = _launcherCharFilter === 'ALL' ? AVATARS : AVATARS.filter(a => a.region === _launcherCharFilter);
  box.innerHTML = '';
  list.forEach(av => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'launcher-char-opt' + (av.id === _launcherPickedAvatarId ? ' selected' : '');
    b.innerHTML = `<img src="${escapeHtml(av.portrait)}" alt="${escapeHtml(av.label)}" loading="lazy" /><span>${escapeHtml(av.nickname || av.label)}</span>`;
    b.onclick = () => {
      _launcherPickedAvatarId = av.id;
      syncLauncherPickedPreview();
      renderLauncherCharGrid();
    };
    box.appendChild(b);
  });
}

function joinRoomFromLauncher() {
  if (typeof MusicEngine !== 'undefined') MusicEngine.unlock();
  const inp = document.getElementById('launcherRoomInput');
  const nameInp = document.getElementById('launcherNameInput');
  const typedCode = (inp ? inp.value : '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  // v2.5.0: Roomless direct URL join! Always connect straight to the main room (PTD1) unless a custom code is entered.
  const mainRoom = (typeof DEFAULT_MAIN_ROOM_CODE !== 'undefined') ? DEFAULT_MAIN_ROOM_CODE : 'PTD1';
  const code = typedCode.length >= 4 ? typedCode : mainRoom;
  const rawName = (nameInp ? nameInp.value : '').trim();
  const avPick = (typeof MascotRegistry !== 'undefined') ? MascotRegistry.getByAvatarId(_launcherPickedAvatarId) : null;
  const fallbackName = (avPick && avPick.nickname) ? avPick.nickname : ('ผู้เล่น ' + Math.floor(10 + Math.random() * 89));
  const pickedName = sanitizePlayerName(rawName, fallbackName);
  window._ptdLauncherPrefill = { name: pickedName, avatarId: _launcherPickedAvatarId, autoJoin: true };

  const hub = document.getElementById('mobileEntryHub');
  if (hub) hub.classList.add('hidden');
  document.getElementById('hostApp').classList.add('hidden');
  const mRoot = document.getElementById('mobileStandalone');
  mRoot.classList.remove('hidden');
  setReducedMotion(HOST.reducedMotion);
  AssetLoader.preloadAll();
  if (typeof initVisualViewportChatFix === 'function') initVisualViewportChatFix();
  if (window.MOBILE_STANDALONE && typeof window.MOBILE_STANDALONE.destroy === 'function') {
    window.MOBILE_STANDALONE.destroy();
  }
  window.MOBILE_STANDALONE = mountMobileController(mRoot, code, false);
}

function applyHostLauncherSelection() {
  const pick = window._ptdHostLauncherPick;
  if (!pick) return;
  if (Number.isFinite(Number(pick.avatarId))) {
    HOST.hostProfile.avatarId = normalizeAvatarId(pick.avatarId);
  }
  if (pick.name) {
    HOST.hostProfile.name = sanitizePlayerName(pick.name, HOST.hostProfile.name || 'พิธีกร');
  }
  const nameInp = document.getElementById('hostNameInput');
  if (nameInp && HOST.hostProfile.name) nameInp.value = HOST.hostProfile.name;
  RoomService.ensureHostPlayer();
  syncHostProfilePill();
  renderHostRosterRail();
  if (typeof HostPersistence !== 'undefined') HostPersistence.save(true);
  if (typeof broadcastHostState === 'function') broadcastHostState();
}

function openHostFromLauncher() {
  if (typeof MusicEngine !== 'undefined') MusicEngine.unlock();
  const nameInp = document.getElementById('launcherNameInput');
  const typedName = sanitizePlayerName(nameInp ? nameInp.value : '', '');
  window._ptdHostLauncherPick = {
    avatarId: normalizeAvatarId(_launcherPickedAvatarId),
    name: typedName
  };
  HOST.hostProfile.avatarId = window._ptdHostLauncherPick.avatarId;
  if (typedName) HOST.hostProfile.name = typedName;

  const hub = document.getElementById('mobileEntryHub');
  if (hub) hub.classList.add('hidden');
  const startFn = () => {
    document.getElementById('hostApp').classList.remove('hidden');
    if (!HOST.initialized) initHost();
    else resizeStage();
    applyHostLauncherSelection();
  };
  if (typeof PrivacyGate !== 'undefined') {
    PrivacyGate.loadConfig().then(() => {
      if (!PrivacyGate.config.siteEnabled) { PrivacyGate.showMaintenanceScreen(); return; }
      PrivacyGate.requireHostAccess(startFn, {
        allowCancel: true,
        revealHost: true,
        onCancel: () => { if (hub) hub.classList.remove('hidden'); }
      });
    });
  } else {
    startFn();
  }
}

function toggleHostControlSheet() {
  const sheet = document.getElementById('hostControlsSheet');
  const bd = document.getElementById('hostSheetBackdrop');
  const btn = document.getElementById('btnToggleHostSheet');
  if (!sheet) return;
  const open = sheet.classList.toggle('open');
  if (bd) bd.classList.toggle('hidden', !open);
  if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function closeHostControlSheet() {
  const sheet = document.getElementById('hostControlsSheet');
  const bd = document.getElementById('hostSheetBackdrop');
  const btn = document.getElementById('btnToggleHostSheet');
  if (sheet) sheet.classList.remove('open');
  if (bd) bd.classList.add('hidden');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function toggleBotToolbar() {
  const bar = document.getElementById('botToolbar');
  const btn = document.getElementById('btnToggleBotPanel');
  if (!bar) return;
  const open = bar.classList.toggle('expanded');
  if (btn) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.textContent = open ? '🤖 ซ่อนบอท ▴' : '🤖 จัดการบอท ▾';
  }
}

function syncHostQuickStartBtn() {
  const btn = document.getElementById('btnHostQuickStart');
  const pBtn = document.getElementById('btnHostQuickPractice');
  const miniBtn = document.getElementById('btnHostMiniStart');
  const miniPBtn = document.getElementById('btnHostMiniPractice');
  const miniModeEl = document.getElementById('hostMiniModeName');
  const isRunning = Boolean(
    (HOST.mode === 'dance' && HOST.dance.active) ||
    (HOST.mode === 'aeiou' && HOST.aeiou.active) ||
    (HOST.mode === 'dash' && HOST.dash.active) ||
    (HOST.mode === 'relic_rush' && HOST.relic.active) ||
    (HOST.mode === 'trivia' && HOST.trivia && HOST.trivia.active) ||
    (HOST.mode === 'fair_judgment' && HOST.fair.active)
  );
  const map = {
    stage: '🚀 เริ่มปาร์ตี้!',
    dance: '▶ เริ่มเต้น',
    aeiou: '▶ เริ่มเออีไอโอยู',
    dash: '▶ เริ่มวิ่งฝ่าด่าน',
    relic_rush: '▶ เริ่มชิงผลึก',
    trivia: '▶ เริ่ม รู้มั้ย?',
    fair_judgment: '▶ เริ่มตัดสิน'
  };
  const modeNames = {
    stage: '🎤 เวทีอิสระ',
    dance: '🎵 เต้นตามจังหวะ',
    aeiou: '🐱 เออีไอโอยู',
    dash: '🏃 วิ่งฝ่าด่าน',
    relic_rush: '💎 ชิงผลึกข้ามมิติ',
    trivia: '❓ รู้มั้ย?',
    fair_judgment: '⚖️ ตัดสินอย่างเป็นธรรม'
  };
  const label = isRunning ? '⏹ หยุดรอบ' : (map[HOST.mode] || '🚀 เริ่มปาร์ตี้!');
  if (btn) btn.textContent = label;
  if (miniBtn) {
    miniBtn.textContent = label;
    miniBtn.classList.toggle('red', isRunning);
    miniBtn.classList.toggle('gold', !isRunning);
  }
  const showPrac = HOST.mode !== 'stage' && !isRunning && !PartyDirector.isActive();
  if (pBtn) pBtn.classList.toggle('hidden', !showPrac);
  if (miniPBtn) miniPBtn.classList.toggle('hidden', !showPrac);
  if (miniModeEl) miniModeEl.textContent = modeNames[HOST.mode] || '🎤 เวทีอิสระ';
  if (typeof syncHostTouchPadMode === 'function') syncHostTouchPadMode();
}

function triggerHostQuickStart() {
  closeHostControlSheet();
  if (HOST.mode === 'stage') startPartyFlow();
  else if (HOST.mode === 'dance') { if (HOST.dance.active) stopDanceGame(); else startDanceGame(); }
  else if (HOST.mode === 'aeiou') { if (HOST.aeiou.active) stopAeiouGame(); else startAeiouGame(); }
  else if (HOST.mode === 'dash') { if (HOST.dash.active) stopDashGame(); else startDashGame(); }
  else if (HOST.mode === 'relic_rush') { if (HOST.relic.active) stopRelicRushGame(); else startRelicRushGame(); }
  else if (HOST.mode === 'trivia') { if (HOST.trivia.active) stopTriviaGame(); else startTriviaGame(); }
  else if (HOST.mode === 'fair_judgment') { if (HOST.fair.active) stopFairJudgmentGame(); else startFairJudgmentGame(); }
}

function triggerHostQuickPractice() {
  closeHostControlSheet();
  if (HOST.mode === 'dance') startDanceGame(false, true);
  else if (HOST.mode === 'aeiou') startAeiouGame(false, true);
  else if (HOST.mode === 'dash') startDashGame(false, true);
  else if (HOST.mode === 'relic_rush') startRelicRushGame(false, true);
  else if (HOST.mode === 'trivia') startTriviaGame(false, true);
  else if (HOST.mode === 'fair_judgment') startFairJudgmentGame(false, true);
}

function toggleHostChatBar() {
  const bar = document.getElementById('hostChatBar');
  const btn = document.getElementById('btnHostChat');
  if (!bar) return;
  const open = bar.classList.toggle('hidden') === false;
  if (btn) btn.classList.toggle('active', open);
  if (open) {
    const inp = document.getElementById('hostChatInput');
    if (inp) setTimeout(() => inp.focus(), 40);
  }
}

function sendHostChat() {
  const inp = document.getElementById('hostChatInput');
  if (!inp) return;
  const text = sanitizeChatText(inp.value);
  if (!text) return;
  inp.value = '';
  const hp = (typeof HostInputAdapter !== 'undefined') ? HostInputAdapter.getHostPlayer() : null;
  showPlayerChatBubble(hp, text);
}

function sendHostEmoji(em) {
  const text = sanitizeChatText(em);
  if (!text) return;
  const hp = (typeof HostInputAdapter !== 'undefined') ? HostInputAdapter.getHostPlayer() : null;
  showPlayerChatBubble(hp, text);
}

function renderHostChatBanner() {
  const el = document.getElementById('hostChatBanner');
  if (!el) return;
  const b = HOST.lastChatBanner;
  if (!b || !b.text || b.timer <= 0 || HOST.mode !== 'stage') {
    el.classList.add('hidden');
    return;
  }
  el.textContent = b.sender + ': ' + b.text;
  el.classList.remove('hidden');
}

function toggleHostQuickAudio() {
  if (typeof MusicEngine === 'undefined' || typeof Sound === 'undefined') return;
  const currentlyOn = Boolean(MusicEngine.enabled && Sound.enabled);
  const needsResumeOnly = currentlyOn && (MusicEngine._pendingGestureRetry || (!MusicEngine.usingRealAudio && !MusicEngine.timerId) || (Sound.ctx && Sound.ctx.state !== 'running'));
  if (needsResumeOnly) {
    Sound.enabled = true;
    MusicEngine.enabled = true;
    MusicEngine.unlock();
    MusicEngine.syncForHost();
    if (typeof syncHostMiniSoundBtn === 'function') syncHostMiniSoundBtn();
    showAstralToast('🔊 เปิดเสียงและเพลงประกอบแล้ว', 1800);
    return;
  }
  const next = !currentlyOn;
  Sound.enabled = next;
  MusicEngine.enabled = next;
  if (!next) {
    MusicEngine.stop();
  } else {
    if (Sound.musicVolume < 0.1) setMusicVolume(85);
    if (Sound.sfxVolume < 0.1) setSfxVolume(85);
    MusicEngine.unlock();
    MusicEngine.syncForHost();
    Sound.playHit();
  }
  const mBtn = document.getElementById('btnMusic');
  if (mBtn) mBtn.textContent = MusicEngine.enabled ? '🎵 เพลง: เปิด' : '🔇 เพลง: ปิด';
  const sBtn = document.getElementById('btnSound');
  if (sBtn) sBtn.textContent = Sound.enabled ? '🔊 เสียง: เปิด' : '🔇 เสียง: ปิด';
  if (typeof syncHostMiniSoundBtn === 'function') syncHostMiniSoundBtn();
}


// ============================================================================
// v2.0 Rebuild: Hide Navigator Drawer, 6-Mascot Start Gimmick,
// Host MOBA Touch Controller (All 6 Modes) & VisualViewport Keyboard Guard
// ============================================================================

let hostNavDrawerOpen = false;
let hostTouchPadEnabled = false;
let hostTouchBound = false;
let _hostJoyActive = false;
let _hostRelicCdUntil = 0;

function toggleHostNavDrawer(forceState) {
  const drawer = document.getElementById('hostNavDrawer');
  const bd = document.getElementById('hostNavBackdrop');
  const btn = document.getElementById('btnHostNavToggle');
  if (!drawer) return;
  const next = typeof forceState === 'boolean' ? forceState : !drawer.classList.contains('open');
  hostNavDrawerOpen = next;
  drawer.classList.toggle('open', next);
  if (bd) bd.classList.toggle('hidden', !next);
  if (btn) {
    btn.setAttribute('aria-expanded', next ? 'true' : 'false');
    btn.classList.toggle('active', next);
  }
}

function closeHostNavDrawer() {
  toggleHostNavDrawer(false);
}

function initStartMascotStage(stageId, bubbleId) {
  const stage = document.getElementById(stageId);
  if (!stage || typeof AVATARS === 'undefined') return;
  const mascots = AVATARS.filter(a => a.region === 'TROUBLEMAKER');
  if (!mascots.length) return;
  stage.innerHTML = '';
  mascots.forEach((m, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'start-mascot-actor';
    btn.style.setProperty('--mascot-delay', (idx * 0.16) + 's');
    btn.style.setProperty('--mascot-accent', m.accent || '#fde047');
    btn.setAttribute('aria-label', m.label + ' — ' + (m.mascotNick || 'แก๊งตัวป่วน'));
    btn.innerHTML = `
      <img src="${escapeHtml(m.sprite)}" alt="${escapeHtml(m.label)}" class="start-mascot-img" />
      <span class="start-mascot-name">${m.emoji} ${escapeHtml(m.label)}</span>
    `;
    if ((stageId === 'launcherMascotStage' && m.id === _launcherPickedAvatarId) || (stageId === 'hostStartMascotStage' && HOST && HOST.hostProfile && m.id === HOST.hostProfile.avatarId)) {
      btn.classList.add('selected-mascot');
    }
    btn.onclick = () => {
      if (stageId === 'launcherMascotStage') {
        _launcherPickedAvatarId = m.id;
        syncLauncherPickedPreview();
        stage.querySelectorAll('.start-mascot-actor').forEach(el => el.classList.remove('selected-mascot'));
        btn.classList.add('selected-mascot');
      } else if (stageId === 'hostStartMascotStage') {
        HOST.hostProfile.avatarId = normalizeAvatarId(m.id);
        window._ptdHostLauncherPick = Object.assign({}, window._ptdHostLauncherPick || {}, { avatarId: HOST.hostProfile.avatarId });
        stage.querySelectorAll('.start-mascot-actor').forEach(el => el.classList.remove('selected-mascot'));
        btn.classList.add('selected-mascot');
        RoomService.ensureHostPlayer();
        syncHostProfilePill();
        renderHostRosterRail();
        if (typeof HostPersistence !== 'undefined') HostPersistence.save(true);
        if (typeof broadcastHostState === 'function') broadcastHostState();
      }
      if (typeof Sound !== 'undefined' && Sound.enabled) {
        try { Sound.ensure(); Sound.tone(440 + idx * 55, 0.09, 'triangle', 0.12); } catch (e) {}
      }
      btn.classList.remove('hop');
      void btn.offsetWidth;
      btn.classList.add('hop');
      const bub = document.getElementById(bubbleId);
      if (bub) {
        const quote = m.mascotQuote || 'พร้อมป่วนด่านแล้วหรือยัง!';
        bub.innerHTML = `<strong>${m.emoji} ${escapeHtml(m.label)}:</strong> "${escapeHtml(quote)}"`;
        bub.classList.remove('hidden');
      }
    };
    stage.appendChild(btn);
  });
}

function dismissHostStartOverlay() {
  const ov = document.getElementById('hostStartOverlay');
  if (ov) ov.classList.add('hidden');
  if (typeof MusicEngine !== 'undefined') {
    MusicEngine.unlock();
    MusicEngine.syncForHost();
  }
  if (typeof resizeStage === 'function') resizeStage();
}

function isTouchDeviceForHost() {
  if (typeof window === 'undefined') return false;
  if (Boolean(window.PTD_ANDROID_APK)) return true;
  const hasTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  return hasTouch && window.innerWidth <= 1180;
}

function toggleHostTouchPad(forceState) {
  const pad = document.getElementById('hostTouchPad');
  const btn = document.getElementById('btnHostTouchToggle');
  if (!pad) return;
  const next = typeof forceState === 'boolean' ? forceState : !hostTouchPadEnabled;
  hostTouchPadEnabled = next;
  pad.classList.toggle('hidden', !next);
  if (btn) btn.classList.toggle('active', next);
  if (document.body) document.body.classList.toggle('host-touch-on', next);
  if (next) syncHostTouchPadMode();
}

function syncHostTouchPadMode() {
  const pad = document.getElementById('hostTouchPad');
  if (!pad) return;
  const mode = HOST.mode || 'stage';
  pad.dataset.mode = mode;

  const joyWrap = document.getElementById('hMobaJoyWrap');
  const dashUd = document.getElementById('hMobaDashUd');
  const danceLr = document.getElementById('hMobaDanceLr');
  const danceUd = document.getElementById('hMobaDanceUd');

  const jumpBtn = document.getElementById('hMobaJumpBtn');
  const cheerBtn = document.getElementById('hMobaCheerBtn');
  const emojiBtn = document.getElementById('hMobaEmojiBtn');
  const chatBtn = document.getElementById('hMobaChatQuickBtn');
  const emojiTray = document.getElementById('hQuickEmojiTray');
  const relicBtn = document.getElementById('hMobaRelicDashBtn');
  const aeiouBtn = document.getElementById('hMobaAeiouHoldBtn');
  const dashRunBtn = document.getElementById('hMobaDashRunBtn');
  const fairBtn = document.getElementById('hMobaFairVoteBtn');

  if (joyWrap) joyWrap.classList.toggle('hidden', !(mode === 'stage' || mode === 'relic_rush' || mode === 'dash'));
  if (dashUd) dashUd.classList.add('hidden');
  if (danceLr) danceLr.classList.toggle('hidden', mode !== 'dance');
  if (danceUd) danceUd.classList.toggle('hidden', mode !== 'dance');

  if (jumpBtn) jumpBtn.classList.toggle('hidden', mode !== 'stage');
  if (cheerBtn) cheerBtn.classList.toggle('hidden', mode !== 'stage');
  if (emojiBtn) emojiBtn.classList.toggle('hidden', mode !== 'stage');
  if (chatBtn) chatBtn.classList.toggle('hidden', mode !== 'stage');
  if (emojiTray && mode !== 'stage') emojiTray.classList.add('hidden');
  if (relicBtn) relicBtn.classList.toggle('hidden', mode !== 'relic_rush');
  if (aeiouBtn) aeiouBtn.classList.toggle('hidden', mode !== 'aeiou');
  if (dashRunBtn) dashRunBtn.classList.add('hidden');
  if (fairBtn) fairBtn.classList.toggle('hidden', mode !== 'fair_judgment');
}

function toggleHostQuickEmoji() {
  const tray = document.getElementById('hQuickEmojiTray');
  if (tray) tray.classList.toggle('hidden');
}

function sendHostQuickEmoji(em) {
  sendHostEmoji(em);
  const tray = document.getElementById('hQuickEmojiTray');
  if (tray) tray.classList.add('hidden');
}

function hostTouchCheer() {
  if (typeof HostInputAdapter !== 'undefined') HostInputAdapter.dispatch({ type: 'cheer' });
}

function openHostFairVoteQuick() {
  const fb = document.getElementById('fairBoard');
  if (fb) fb.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const pickBtn = document.querySelector('#fairBoard button[onclick*="selectHostFairChoice"]');
  if (pickBtn) pickBtn.focus();
}

function initHostTouchController() {
  if (hostTouchBound) {
    syncHostTouchPadMode();
    return;
  }
  hostTouchBound = true;

  const joyBase = document.getElementById('hMobaJoyBase');
  const joyKnob = document.getElementById('hMobaJoyKnob');
  const updateHostJoy = (cx, cy) => {
    if (!joyBase || !joyKnob) return;
    const rect = joyBase.getBoundingClientRect();
    const maxR = (rect.width || 120) * 0.36;
    let dx = cx - (rect.left + rect.width / 2);
    let dy = cy - (rect.top + rect.height / 2);
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
    joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    const nx = dx / maxR;
    const ny = dy / maxR;
    if (typeof HostInputAdapter !== 'undefined') {
      if (HOST.mode === 'relic_rush') HostInputAdapter.dispatch({ type: 'relic_move', dx: nx, dy: ny });
      else if (HOST.mode === 'dash') HostInputAdapter.dispatch({ type: 'dash_move', dx: nx, dy: ny });
      else HostInputAdapter.dispatch({ type: 'move', dx: nx, dy: ny });
    }
  };
  const releaseHostJoy = () => {
    if (!_hostJoyActive) return;
    _hostJoyActive = false;
    if (joyKnob) joyKnob.style.transform = 'translate(-50%, -50%)';
    if (typeof HostInputAdapter !== 'undefined') {
      if (HOST.mode === 'relic_rush') HostInputAdapter.dispatch({ type: 'relic_move', dx: 0, dy: 0 });
      else if (HOST.mode === 'dash') HostInputAdapter.dispatch({ type: 'dash_move', dx: 0, dy: 0 });
      else HostInputAdapter.dispatch({ type: 'move', dx: 0, dy: 0 });
    }
  };
  if (joyBase) {
    joyBase.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      _hostJoyActive = true;
      try { joyBase.setPointerCapture(e.pointerId); } catch (err) {}
      updateHostJoy(e.clientX, e.clientY);
    });
    joyBase.addEventListener('pointermove', (e) => { if (_hostJoyActive) updateHostJoy(e.clientX, e.clientY); });
    joyBase.addEventListener('pointerup', releaseHostJoy);
    joyBase.addEventListener('pointercancel', releaseHostJoy);
    joyBase.addEventListener('lostpointercapture', releaseHostJoy);
  }

  const jumpBtn = document.getElementById('hMobaJumpBtn');
  if (jumpBtn) {
    jumpBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (typeof HostInputAdapter !== 'undefined') HostInputAdapter.dispatch({ type: 'jump' });
    });
  }

  const relicBtn = document.getElementById('hMobaRelicDashBtn');
  if (relicBtn) {
    relicBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const now = performance.now();
      if (now < _hostRelicCdUntil) return;
      _hostRelicCdUntil = now + 2200;
      if (typeof HostInputAdapter !== 'undefined') HostInputAdapter.dispatch({ type: 'relic_dash' });
      relicBtn.classList.add('cooling');
      setTimeout(() => relicBtn.classList.remove('cooling'), 2200);
    });
  }

  const aeiouBtn = document.getElementById('hMobaAeiouHoldBtn');
  if (aeiouBtn) {
    const setHostHold = (v) => {
      aeiouBtn.classList.toggle('holding', Boolean(v));
      if (typeof HostInputAdapter !== 'undefined') HostInputAdapter.dispatch({ type: 'aeiou_hold', holding: Boolean(v) });
    };
    aeiouBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); try { aeiouBtn.setPointerCapture(e.pointerId); } catch (err) {} setHostHold(true); });
    aeiouBtn.addEventListener('pointerup', () => setHostHold(false));
    aeiouBtn.addEventListener('pointercancel', () => setHostHold(false));
    aeiouBtn.addEventListener('lostpointercapture', () => setHostHold(false));
  }

  const dashUp = document.getElementById('hDashUpBtn');
  const dashDown = document.getElementById('hDashDownBtn');
  const dashRun = document.getElementById('hMobaDashRunBtn');
  const sendHostSteer = (d) => { if (typeof HostInputAdapter !== 'undefined') HostInputAdapter.dispatch({ type: 'dash_steer', dirY: d }); };
  if (dashUp) {
    dashUp.addEventListener('pointerdown', (e) => { e.preventDefault(); try { dashUp.setPointerCapture(e.pointerId); } catch (err) {} sendHostSteer(-1); });
    dashUp.addEventListener('pointerup', () => sendHostSteer(0));
    dashUp.addEventListener('pointercancel', () => sendHostSteer(0));
    dashUp.addEventListener('lostpointercapture', () => sendHostSteer(0));
  }
  if (dashDown) {
    dashDown.addEventListener('pointerdown', (e) => { e.preventDefault(); try { dashDown.setPointerCapture(e.pointerId); } catch (err) {} sendHostSteer(1); });
    dashDown.addEventListener('pointerup', () => sendHostSteer(0));
    dashDown.addEventListener('pointercancel', () => sendHostSteer(0));
    dashDown.addEventListener('lostpointercapture', () => sendHostSteer(0));
  }
  if (dashRun) {
    dashRun.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (typeof HostInputAdapter !== 'undefined') HostInputAdapter.dispatch({ type: 'dash_tap' });
    });
  }

  document.querySelectorAll('[data-hdance]').forEach(btn => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (typeof HostInputAdapter !== 'undefined') HostInputAdapter.dispatch({ type: 'dance_input', arrow: btn.getAttribute('data-hdance') });
    });
  });

  const hBeatBtn = document.getElementById('hMobaDanceBeatBtn');
  if (hBeatBtn) {
    hBeatBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (typeof HostInputAdapter !== 'undefined') HostInputAdapter.dispatch({ type: 'dance_beat' });
    });
  }

  if (isTouchDeviceForHost()) toggleHostTouchPad(true);
  else syncHostTouchPadMode();
}

let _vvBound = false;
function initVisualViewportChatFix() {
  if (_vvBound || typeof window === 'undefined' || !window.visualViewport) return;
  _vvBound = true;
  const syncVV = () => {
    const vv = window.visualViewport;
    if (!vv) return;
    const kbHeight = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    document.documentElement.style.setProperty('--vv-kb-offset', kbHeight + 'px');
    document.documentElement.classList.toggle('kb-open', kbHeight > 80);
  };
  window.visualViewport.addEventListener('resize', syncVV);
  window.visualViewport.addEventListener('scroll', syncVV);
  syncVV();
}

window.handleAndroidBackKey = function () {
  const modalIds = ['guideModal', 'diagModal', 'confirmModal', 'partySettingsModal', 'leaderModal', 'qrModal'];
  for (const id of modalIds) {
    const el = document.getElementById(id);
    if (el && el.classList.contains('open')) {
      if (typeof closeModal === 'function') closeModal(id);
      return true;
    }
  }
  const hChat = document.getElementById('hostChatBar');
  if (hChat && !hChat.classList.contains('hidden')) {
    toggleHostChatBar();
    return true;
  }
  if (hostNavDrawerOpen) {
    closeHostNavDrawer();
    return true;
  }
  const rail = document.getElementById('hostRosterRail');
  if (rail && !rail.classList.contains('collapsed') && hostRosterOpen) {
    toggleHostRoster();
    return true;
  }
  if (window.MOBILE_STANDALONE && typeof window.MOBILE_STANDALONE.handleBackKey === 'function') {
    if (window.MOBILE_STANDALONE.handleBackKey()) return true;
  }
  return false;
};


function joinLivingLoungeFromLauncher() {
  if (typeof MusicEngine !== 'undefined') MusicEngine.unlock();
  const inp = document.getElementById('launcherRoomInput');
  const typed = (inp ? inp.value : '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const code = typed.length >= 4 ? typed : 'LOUNGE';
  const hub = document.getElementById('mobileEntryHub');
  if (hub) hub.classList.add('hidden');
  document.getElementById('hostApp').classList.add('hidden');
  const mRoot = document.getElementById('mobileStandalone');
  mRoot.classList.remove('hidden');
  setReducedMotion(HOST.reducedMotion);
  AssetLoader.preloadAll();
  if (typeof initVisualViewportChatFix === 'function') initVisualViewportChatFix();
  if (window.MOBILE_STANDALONE && typeof window.MOBILE_STANDALONE.destroy === 'function') {
    window.MOBILE_STANDALONE.destroy();
  }
  window.MOBILE_STANDALONE = mountMobileController(mRoot, code, false);
}
