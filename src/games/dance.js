// ============================================================================
// Module: src/games/dance.js — Mini-game 1: Rhythm Dance (Skill-Aware Bots)
// ============================================================================

function layoutDanceStage() {
  const arr = Array.from(HOST.players.values());
  const n = arr.length;
  if (!n) return;
  const cols = Math.min(10, Math.max(4, Math.ceil(Math.sqrt(n * 1.8))));
  const rows = Math.ceil(n / cols);
  arr.forEach((p, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const rowCount = (r === rows - 1) ? (n - r * cols) : cols;
    const xSpan = 0.78;
    const xStart = 0.5 - (rowCount - 1) * (xSpan / Math.max(1, cols - 1)) / 2;
    p.x = rowCount === 1 ? 0.5 : xStart + c * (xSpan / Math.max(1, cols - 1));
    p.y = 0.42 + (rows === 1 ? 0.24 : (r / (rows - 1)) * 0.42);
    p.vx = 0; p.vy = 0; p.alive = true; p.pose = 'idle'; p.flyAngle = 0; p.stunTimer = 0; p.fallingTimer = 0;
  });
}

function startDanceGame(fromParty = false, isPractice = false) {
  if (HOST.dance.active) return;
  const practice = Boolean(isPractice) && !fromParty;
  if (practice && !PracticeMode.canStartPractice()) return;
  if (practice) PracticeMode.begin('dance');
  else PracticeMode.end({ silent: true });
  HOST.roundSeq++;
  admitSpectatingPlayers();
  if (HOST.players.size === 0) addBots(12);
  layoutDanceStage();
  const selEl = document.getElementById('danceRoundsSelect');
  const total = practice ? Math.min(3, Number(selEl ? selEl.value : 3) || 3) : (Number(selEl ? selEl.value : 6) || 6);
  HOST.dance.active = true; HOST.dance.round = 0; HOST.dance.totalRounds = total;
  HOST.players.forEach(p => { p.combo = 0; p.pose = 'idle'; });

  PracticeMode.syncButtons('dance', true);
  document.getElementById('danceBanner').classList.remove('hidden');
  MusicEngine.syncForHost();
  nextDanceRound();
}

function nextDanceRound() {
  HOST.dance.round++;
  if (admitSpectatingPlayers() > 0) layoutDanceStage();
  if (HOST.dance.round > HOST.dance.totalRounds) { finishDanceGame(); return; }
  const r = HOST.dance.round;
  const seqLen = Math.min(6, 4 + Math.floor((r - 1) / 2));
  HOST.dance.seq = [];
  for (let i = 0; i < seqLen; i++) HOST.dance.seq.push(ARROWS[Math.floor(Math.random() * 4)].key);
  HOST.dance.roundDuration = Math.max(3.6, 6.4 - (r - 1) * 0.42);
  HOST.dance.timer = HOST.dance.roundDuration;
  HOST.dance.phase = 'play'; HOST.dance.beatAccum = 0;
  HOST.dance.playerState.clear();

  HOST.players.forEach(p => {
    const bp = getBotProfile(p);
    HOST.dance.playerState.set(p.id, { progress: 0, failed: false, done: false, roundScore: 0 });
    p.pose = 'idle'; p.poseTimer = 0;
    p.botStepIdx = 0;
    p.botNextPress = (0.38 + Math.random() * 0.55) * bp.danceDelayMult;
  });

  renderDanceBanner();
  MusicEngine.syncForHost();
  Sound.playPerfect();
  broadcastHostState();
  HOST.players.forEach(p => { if (!p.isBot && !p.isHost) sendPlayerPersonal(p, { danceReset: true, seqLen }); });
}

const DANCE_ORB_MAP = {
  up: 'assets/ui/dance_orb_up.png',
  down: 'assets/ui/dance_orb_down.png',
  left: 'assets/ui/dance_orb_left.png',
  right: 'assets/ui/dance_orb_right.png'
};

function renderDanceBanner() {
  const d = HOST.dance;
  document.getElementById('danceRoundLabel').textContent = `🎵 รอบที่ ${d.round} / ${d.totalRounds} — กดลูกศรให้ครบ ${d.seq.length} ปุ่ม!`;
  const box = document.getElementById('danceArrowSeq');
  if (!box) return;
  const hp = (typeof HostInputAdapter !== 'undefined') ? HostInputAdapter.getHostPlayer() : null;
  const hst = (hp && d.playerState) ? d.playerState.get(hp.id) : null;
  const prog = hst ? (hst.progress || 0) : 0;
  const failed = hst ? Boolean(hst.failed) : false;

  box.innerHTML = '';
  d.seq.forEach((k, idx) => {
    const info = ARROWS.find(a => a.key === k);
    if (!info) return;
    const el = document.createElement('div');
    let stateCls = '';
    if (idx < prog) stateCls = ' is-done';
    else if (failed && idx === prog) stateCls = ' is-miss';
    else if (failed && idx > prog) stateCls = ' is-dim';
    else if (idx === prog && !failed) stateCls = ' is-next';
    el.className = 'arrow-chip audition-orb ' + info.cls + stateCls;
    const imgSrc = DANCE_ORB_MAP[k] || '';
    el.innerHTML = imgSrc ? `<img src="${imgSrc}" alt="${info.label || k}" />` : info.symbol;
    box.appendChild(el);
  });
}

function pulseHostDanceFlash(kind) {
  const wrap = document.querySelector('#hostApp .stage-wrap');
  if (!wrap) return;
  wrap.classList.remove('dance-soft-ok', 'dance-soft-miss');
  void wrap.offsetWidth;
  wrap.classList.add(kind === 'miss' ? 'dance-soft-miss' : 'dance-soft-ok');
  setTimeout(() => wrap.classList.remove('dance-soft-ok', 'dance-soft-miss'), 340);
}

function handleDancePress(p, arrowKey) {
  const d = HOST.dance;
  if (!d.active || d.phase !== 'play' || p.spectating) return;
  if (!ARROWS.some(a => a.key === arrowKey)) return;
  const st = d.playerState.get(p.id);
  if (!st || st.done || st.failed) return;

  if (arrowKey === d.seq[st.progress]) {
    st.progress++;
    p.pose = arrowKey; p.poseTimer = 0.45; p.jumpV = 0.25;
    spawnParticles(p.x, p.y - 0.04, '#00e5ff', 6);
    if (st.progress >= d.seq.length) {
      st.done = true; p.combo = (p.combo || 0) + 1;
      const speedBonus = Math.round((d.timer / d.roundDuration) * 80);
      const rawPts = 100 + speedBonus + (p.combo - 1) * 25;
      const pts = PracticeMode.awardScore(p, rawPts);
      st.roundScore = pts; p.pose = 'cheer'; p.poseTimer = 1.6;
      spawnParticles(p.x, p.y - 0.05, '#ffd43b', 18);
      const praise = HOST.practiceRound
        ? '🧪 ทดลอง: เยี่ยม!'
        : (p.combo >= 3 ? `คอมโบ x${p.combo}! +${pts}` : (speedBonus > 45 ? `สุดยอด! +${pts}` : `เยี่ยม! +${pts}`));
      spawnPopup(p.x, p.y - 0.09, praise, '#ffd43b');
      if (!p.isBot) Sound.playPerfect();
      if (p.isHost) { renderDanceBanner(); pulseHostDanceFlash('ok'); }
      if (!p.isHost) sendPlayerPersonal(p, { danceProgress: st.progress, danceResult: 'ok', gained: pts, isPractice: Boolean(HOST.practiceRound) });
    } else {
      if (!p.isBot) Sound.playHit();
      if (p.isHost) { renderDanceBanner(); pulseHostDanceFlash('ok'); }
      if (!p.isHost) sendPlayerPersonal(p, { danceProgress: st.progress, danceResult: 'step' });
    }
  } else {
    st.failed = true; p.combo = 0; p.pose = 'fall'; p.poseTimer = 1.8;
    spawnPopup(p.x, p.y - 0.08, 'สะดุด! 0', '#ff3b5c');
    if (!p.isBot) Sound.playMiss();
    if (p.isHost) { renderDanceBanner(); pulseHostDanceFlash('miss'); }
    if (!p.isHost) sendPlayerPersonal(p, { danceProgress: st.progress, danceResult: 'fail' });
  }
}

function updateDance(dt) {
  const d = HOST.dance;
  if (!d.active) return;

  if (d.phase === 'play') {
    d.timer -= dt; d.beatAccum += dt;
    const beatInterval = Math.max(0.32, 0.56 - (d.round - 1) * 0.035);
    if (d.beatAccum >= beatInterval) {
      d.beatAccum -= beatInterval;
      Sound.playBeat(Math.floor(d.timer * 2) % 2 === 0);
    }

    const isFinalStretch = d.round >= d.totalRounds || d.timer < 2.2;
    HOST.players.forEach(p => {
      if (!p.isBot) return;
      const st = d.playerState.get(p.id);
      if (!st || st.done || st.failed) return;
      const bp = getBotProfile(p);
      const pers = getBotPersona(p);
      p.botNextPress -= dt;
      if (p.botNextPress <= 0) {
        const clutchBonus = isFinalStretch ? pers.clutchBoost : 0;
        const mistakeChance = Math.max(0.005, Math.min(0.38, bp.danceMistakeBase + pers.mistakeMod + d.round * 0.011 - clutchBonus * 0.12));
        let key = d.seq[st.progress];
        if (Math.random() < mistakeChance) {
          const wrongs = ARROWS.filter(a => a.key !== key);
          key = wrongs[Math.floor(Math.random() * wrongs.length)].key;
          botEmote(p, 'panics', '#fda4af', 0.45);
        }
        handleDancePress(p, key);
        if (st.done && p.combo >= 2) botEmote(p, 'taunts', '#fde047', 0.35);
        const baseInterval = Math.max(0.18, 0.64 - d.round * 0.042);
        const flowSpeed = Math.max(0.76, 1.0 - st.progress * 0.05) * (1 - clutchBonus * 0.35);
        const humanPause = Math.random() < pers.hesitateChance ? (0.16 + Math.random() * 0.22) : 0;
        p.botNextPress = baseInterval * bp.danceDelayMult * pers.tapBurstMult * flowSpeed * (0.72 + Math.random() * 0.56) + humanPause;
      }
    });

    document.getElementById('danceTimerFill').style.width = Math.max(0, (d.timer / d.roundDuration) * 100) + '%';
    let allDone = true;
    d.playerState.forEach(st => { if (!st.done && !st.failed) allDone = false; });

    if (d.timer <= 0 || allDone) {
      HOST.players.forEach(p => {
        const st = d.playerState.get(p.id);
        if (st && !st.done && !st.failed) {
          st.failed = true; p.combo = 0; p.pose = 'fall'; p.poseTimer = 1.6;
          spawnPopup(p.x, p.y - 0.08, 'ไม่ทัน! 0', '#ff3b5c');
          if (!p.isBot && !p.isHost) sendPlayerPersonal(p, { danceResult: 'timeout' });
        }
      });
      d.phase = 'result'; d.timer = 1.8;
      document.getElementById('danceRoundLabel').textContent =
        d.round < d.totalRounds ? '✨ จบรอบ! เตรียมรับจังหวะถัดไป...' : '🏆 จบครบทุกรอบแล้ว!';
    }
  } else if (d.phase === 'result') {
    d.timer -= dt;
    if (d.timer <= 0) nextDanceRound();
  }
}

function finishDanceGame() {
  const wasPractice = PracticeMode.isActive();
  HOST.dance.active = false; HOST.dance.phase = 'idle';
  PracticeMode.syncButtons('dance', false);
  document.getElementById('danceBanner').classList.add('hidden');
  if (wasPractice) PracticeMode.end({ completed: true, gameName: 'เต้นตามจังหวะ' });
  Sound.playWin(); broadcastHostState();
  if (wasPractice) return;
  if (PartyDirector.isActive()) {
    PartyDirector.onMinigameCompleted('dance');
  } else {
    openLeaderboardModal('🎵 สรุปผลเกมเต้นตามจังหวะ!');
  }
}

function stopDanceGame(silent = false) {
  const wasActive = HOST.dance.active;
  const wasPractice = PracticeMode.isActive();
  HOST.dance.active = false; HOST.dance.phase = 'idle';
  HOST.dance.playerState.clear();
  PracticeMode.syncButtons('dance', false);
  document.getElementById('danceBanner').classList.add('hidden');
  if (wasActive && wasPractice) PracticeMode.end({ silent: Boolean(silent) });
  if (!silent && wasActive) broadcastHostState();
}

GameRegistry.register('dance', {
  setup() { layoutDanceStage(); },
  start(fromParty = false) { startDanceGame(fromParty); },
  update(dt) { updateDance(dt); },
  handleInput(p, msg) { if (msg.type === 'dance_input') handleDancePress(p, msg.arrow); },
  stop(silent = false) { stopDanceGame(silent); },
  reset() { stopDanceGame(true); HOST.dance.round = 0; HOST.dance.seq = []; },
  getScore(p) { return p ? p.score : 0; }
});
