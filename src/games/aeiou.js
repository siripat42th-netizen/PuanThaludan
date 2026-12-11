// ============================================================================
// Module: src/games/aeiou.js — Mini-game 2: Aeiou + 4 Monster Variants + Skill Bots
// ============================================================================

function layoutAeiouStart() {
  const arr = Array.from(HOST.players.values());
  const n = arr.length;
  arr.forEach((p, i) => {
    const rowFrac = n <= 1 ? 0.5 : (i / Math.max(1, n - 1));
    p.x = 0.07 + (i % 3) * 0.028; p.y = 0.28 + rowFrac * 0.58;
    p.vx = 0; p.vy = 0; p.holding = false; p.alive = true; p.finished = false;
    p.finishRank = 0; p.pose = 'idle'; p.flyVx = 0; p.flyVy = 0; p.flyAngle = 0; p.flySpin = 0;
    p.stunTimer = 0; p.fallingTimer = 0;
  });
}

function startAeiouGame(fromParty = false, isPractice = false) {
  if (HOST.aeiou.active) return;
  const practice = Boolean(isPractice) && !fromParty;
  if (practice && !PracticeMode.canStartPractice()) return;
  if (practice) PracticeMode.begin('aeiou');
  else PracticeMode.end({ silent: true });
  HOST.roundSeq++;
  admitSpectatingPlayers();
  if (HOST.players.size === 0) addBots(15);
  layoutAeiouStart();

  let chosen = document.getElementById('monsterSelect').value;
  if (chosen === 'random' || !MONSTERS[chosen]) {
    const keys = Object.keys(MONSTERS);
    chosen = keys[Math.floor(Math.random() * keys.length)];
  }
  const a = HOST.aeiou;
  a.active = true; a.monsterKey = chosen; a.totalTime = practice ? 25 : 45;
  a.finishOrder = []; a.beamX = 0.78; a.beamDir = -1;
  setAeiouPhase('green');

  PracticeMode.syncButtons('aeiou', true);
  document.getElementById('aeiouBanner').classList.remove('hidden');
  Sound.playHit();
  HOST.players.forEach(p => { if (!p.isBot && !p.isHost) sendPlayerPersonal(p); });
}

function setAeiouPhase(phase) {
  const a = HOST.aeiou;
  const m = MONSTERS[a.monsterKey] || MONSTERS.cat;
  a.phase = phase;
  const banner = document.getElementById('aeiouBanner');
  banner.className = 'top-banner';

  if (phase === 'green') {
    a.phaseTimer = a.monsterKey === 'ghost' ? (1.4 + Math.random() * 2.4) : (2.2 + Math.random() * 2.0);
    banner.classList.add('aeiou-green');
    document.getElementById('aeiouBannerTitle').textContent = `🟢 เดินหน้าได้! (${m.emoji} ${m.name})`;
  } else if (phase === 'warn') {
    a.phaseTimer = a.monsterKey === 'cat' ? 0.85 : (a.monsterKey === 'ghost' ? 0.45 : 0.95);
    banner.classList.add('aeiou-warn');
    document.getElementById('aeiouBannerTitle').textContent =
      a.monsterKey === 'cat' ? '🟡 เมี้ยวขู่!! แมวยักษ์กำลังจะหัน!' :
      a.monsterKey === 'octopus' ? '🟡 ปลาหมึกเปิดไฟฉายแล้ว ระวังแสง!' :
      a.monsterKey === 'dragon' ? '🟡 มังกรขยับตัว... จะหันจริงหรือหลอก?!' :
      '🟡 วูบวาบ... ผีไทยกำลังจะโผล่!';
    if (a.monsterKey === 'cat') Sound.playGrowl(); else Sound.playWarn();
  } else if (phase === 'fake') {
    a.phaseTimer = 0.9;
    banner.classList.add('aeiou-green');
    document.getElementById('aeiouBannerTitle').textContent = '😜 มังกรแกล้งหลอก! ไม่หันจ้า เดินต่อได้!';
    Sound.tone(520, 0.1, 'triangle', 0.12); Sound.tone(390, 0.12, 'triangle', 0.12, 0.1);
  } else if (phase === 'red') {
    a.phaseTimer = a.monsterKey === 'octopus' ? 3.4 : (a.monsterKey === 'ghost' ? 1.7 : 2.3);
    a.redStartedAt = performance.now();
    a.beamX = 0.82; a.beamDir = -1;
    banner.classList.add('aeiou-red');
    document.getElementById('aeiouBannerTitle').textContent =
      a.monsterKey === 'octopus' ? '🔴 แสงไฟฉายกวาดมาแล้ว! โดนแสงห้ามขยับ!' :
      `🔴 หยุดนิ่ง!! ${m.emoji} ${m.name} จ้องอยู่!`;
    Sound.playGrowl();
  }
  MusicEngine.syncForHost();
  broadcastHostState();
}

function eliminatePlayer(p, reason) {
  if (!p.alive || p.finished) return;
  p.alive = false; p.holding = false;
  p.flyVx = -0.85 - Math.random() * 0.55;
  p.flyVy = -0.65 - Math.random() * 0.45;
  p.flySpin = (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 6);
  spawnParticles(p.x, p.y, '#ff3b5c', 16);
  spawnPopup(p.x, p.y - 0.06, reason, '#ff3b5c');
  Sound.playBlast();
  if (!p.isBot && !p.isHost) sendPlayerPersonal(p, { eliminatedReason: reason });
}

function updateAeiou(dt) {
  const a = HOST.aeiou;
  if (!a.active) return;

  const prevT = a.totalTime;
  a.totalTime -= dt; a.phaseTimer -= dt;
  if (prevT > 12 && a.totalTime <= 12) MusicEngine.syncForHost();
  if (a.phaseTimer <= 0) {
    if (a.phase === 'green') setAeiouPhase('warn');
    else if (a.phase === 'warn') {
      if (a.monsterKey === 'dragon' && Math.random() < 0.42) setAeiouPhase('fake');
      else setAeiouPhase('red');
    } else if (a.phase === 'fake' || a.phase === 'red') setAeiouPhase('green');
  }

  if (a.monsterKey === 'octopus' && a.phase === 'red') {
    a.beamX += a.beamDir * 0.42 * dt;
    if (a.beamX < 0.12) { a.beamX = 0.12; a.beamDir = 1; }
    if (a.beamX > 0.80) { a.beamX = 0.80; a.beamDir = -1; }
  }

  const now = performance.now();
  const isPunishing = (a.phase === 'red') && (now - a.redStartedAt > a.graceMs);
  const finishX = 0.82;
  const monsterInfo = MONSTERS[a.monsterKey] || MONSTERS.cat;
  let aliveNotFinished = 0, totalAlive = 0;

  HOST.players.forEach(p => {
    if (p.spectating) return;
    if (!p.alive) {
      p.x += p.flyVx * dt; p.y += p.flyVy * dt; p.flyVy += 1.6 * dt; p.flyAngle += p.flySpin * dt;
      return;
    }
    totalAlive++;
    if (p.finished) return;
    aliveNotFinished++;

    if (p.isBot) {
      const bp = getBotProfile(p);
      const pers = getBotPersona(p);
      const nearFinish = p.x > 0.66;
      const urgentTime = a.totalTime <= 12;
      if (p.botHesitateTimer > 0) p.botHesitateTimer -= dt;

      if (a.phase === 'green') {
        // Human-like micro-hesitation right after red->green or nervous peeks when panicker
        if (p.botHesitateTimer > 0) {
          p.holding = false;
        } else if (pers.key === 'panicker' && !urgentTime && Math.random() < 0.015) {
          p.botHesitateTimer = 0.22 + Math.random() * 0.25;
          p.holding = false;
        } else {
          p.holding = true;
        }
      } else if (a.phase === 'fake') {
        // React playfully to dragon's fake-out!
        if (p.botHesitateTimer <= 0 && Math.random() < 0.04) botEmote(p, 'taunts', '#4ade80', 0.35);
        p.holding = (p.botHesitateTimer <= 0);
      } else if (a.phase === 'warn') {
        const braveExtra = (pers.key === 'rusher' || nearFinish || urgentTime) ? -0.10 : (pers.key === 'panicker' ? 0.18 : 0);
        p.holding = (a.phaseTimer > Math.max(0.03, p.botReactionDelay + braveExtra));
        if (!p.holding && pers.key === 'panicker') botEmote(p, 'panics', '#fde047', 0.18);
      } else if (a.phase === 'red') {
        if (a.monsterKey === 'octopus') {
          const safeMargin = bp.key === 'hard' ? 0.145 : (bp.key === 'easy' ? 0.085 : 0.118);
          p.holding = (Math.abs(p.x - a.beamX) >= safeMargin) && Math.random() < bp.aeiouStopChance;
        } else {
          if (bp.key === 'hard') p.holding = false;
          else {
            const greedyMs = (pers.key === 'rusher' || nearFinish) ? 140 : 0;
            p.holding = (now - a.redStartedAt < p.botReactionDelay * (bp.key === 'easy' ? 1620 : 1180) + greedyMs);
          }
        }
        // Slight realistic start-up delay when green returns
        p.botHesitateTimer = Math.max(p.botHesitateTimer, (bp.key === 'hard' ? 0.04 : 0.12) + Math.random() * 0.16);
      }
    }

    if (p.holding) {
      p.x += 0.078 * dt; p.animPhase += dt * 15;
      if (isPunishing) {
        if (a.monsterKey === 'octopus') {
          if (Math.abs(p.x - a.beamX) < 0.095) { eliminatePlayer(p, monsterInfo.hitText); return; }
        } else { eliminatePlayer(p, monsterInfo.hitText); return; }
      }
      if (p.x >= finishX) {
        p.finished = true; p.holding = false;
        a.finishOrder.push(p.id); p.finishRank = a.finishOrder.length;
        const rawPts = Math.max(80, 320 - (p.finishRank - 1) * 35);
        const pts = PracticeMode.awardScore(p, rawPts);
        p.pose = 'cheer'; p.poseTimer = 3;
        spawnParticles(p.x, p.y, '#ffd43b', 22);
        spawnPopup(p.x, p.y - 0.08, HOST.practiceRound ? `🧪 ทดลอง: เข้าเส้นชัย #${p.finishRank}!` : `เข้าเส้นชัย #${p.finishRank}! +${pts}`, '#22c55e');
        Sound.playPerfect();
        if (!p.isBot && !p.isHost) sendPlayerPersonal(p, { gained: pts, isPractice: Boolean(HOST.practiceRound) });
      }
    }
  });

  document.getElementById('aeiouBannerSub').textContent =
    `เหลือเวลา ${Math.max(0, Math.ceil(a.totalTime))} วิ • เข้าเส้นชัย ${a.finishOrder.length} คน • รอดชีวิต ${totalAlive} คน`;
  if (a.totalTime <= 0 || aliveNotFinished === 0) finishAeiouGame();
}

function finishAeiouGame() {
  const a = HOST.aeiou;
  const wasPractice = PracticeMode.isActive();
  if (!wasPractice) {
    const survivors = Array.from(HOST.players.values()).filter(p => p.alive && !p.finished).sort((x, y) => y.x - x.x);
    survivors.forEach((p, idx) => {
      const pts = PracticeMode.awardScore(p, Math.max(20, Math.round(p.x * 120) - idx * 5));
      spawnPopup(p.x, p.y - 0.07, `รอดชีวิต! +${pts}`, '#00e5ff');
      if (!p.isBot && !p.isHost) sendPlayerPersonal(p, { gained: pts });
    });
  }

  a.active = false; a.phase = 'idle';
  PracticeMode.syncButtons('aeiou', false);
  document.getElementById('aeiouBanner').classList.add('hidden');
  if (wasPractice) PracticeMode.end({ completed: true, gameName: 'เออีไอโอยู' });
  MusicEngine.syncForHost();
  Sound.playWin(); broadcastHostState();
  if (wasPractice) return;
  if (PartyDirector.isActive()) {
    PartyDirector.onMinigameCompleted('aeiou');
  } else {
    openLeaderboardModal(`🐱 สรุปผลเออีไอโอยู (${MONSTERS[a.monsterKey].name})`);
  }
}

function stopAeiouGame(silent = false) {
  const wasActive = HOST.aeiou.active;
  const wasPractice = PracticeMode.isActive();
  HOST.aeiou.active = false; HOST.aeiou.phase = 'idle';
  HOST.players.forEach(p => { p.holding = false; });
  PracticeMode.syncButtons('aeiou', false);
  document.getElementById('aeiouBanner').classList.add('hidden');
  if (wasActive && wasPractice) PracticeMode.end({ silent: Boolean(silent) });
  MusicEngine.syncForHost();
  if (!silent && wasActive) broadcastHostState();
}

GameRegistry.register('aeiou', {
  setup() { layoutAeiouStart(); },
  start(fromParty = false) { startAeiouGame(fromParty); },
  update(dt) { updateAeiou(dt); },
  handleInput(p, msg) { if (!p.spectating && msg.type === 'aeiou_hold') p.holding = Boolean(msg.holding); },
  stop(silent = false) { stopAeiouGame(silent); },
  reset() { stopAeiouGame(true); HOST.aeiou.finishOrder = []; },
  getScore(p) { return p ? p.score : 0; }
});
