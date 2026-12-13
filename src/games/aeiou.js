// ============================================================================
// Module: src/games/aeiou.js — Mini-game 2: Aeiou + 8 Bosses Gauntlet + 8 Unique BGs (v2.5.0)
// ============================================================================

function layoutAeiouStart() {
  const arr = Array.from(HOST.players.values());
  const n = arr.length;
  arr.forEach((p, i) => {
    const rowFrac = n <= 1 ? 0.5 : (i / Math.max(1, n - 1));
    p.x = 0.07 + (i % 3) * 0.028; p.y = 0.295 + rowFrac * 0.56;
    p.vx = 0; p.vy = 0; p.holding = false; p.alive = true; p.finished = false; p.facing = 1;
    p.finishRank = 0; p.pose = 'idle'; p.flyVx = 0; p.flyVy = 0; p.flyAngle = 0; p.flySpin = 0;
    p.stunTimer = 0; p.fallingTimer = 0;
  });
}

function buildAeiouBossHazards(monsterKey) {
  const arr = [];
  if (monsterKey === 'octopus') {
    for (let i = 0; i < 4; i++) {
      arr.push({ x: 0.24 + i * 0.13 + (Math.random() - 0.5) * 0.04, y: 0.35 + (i % 2) * 0.36 + (Math.random() - 0.5) * 0.10, r: 0.055, kind: 'ink' });
    }
  } else if (monsterKey === 'witch') {
    for (let i = 0; i < 4; i++) {
      arr.push({ x: 0.22 + i * 0.13 + (Math.random() - 0.5) * 0.04, y: 0.34 + ((i + 1) % 2) * 0.38 + (Math.random() - 0.5) * 0.10, r: 0.060, kind: 'frost' });
    }
  }
  return arr;
}

function buildShuffledAllBossQueue() {
  const keys = Object.keys(MONSTERS);
  for (let i = keys.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [keys[i], keys[j]] = [keys[j], keys[i]];
  }
  return keys;
}

function previewSelectedAeiouBoss(val) {
  if (HOST.aeiou.active) return;
  if (val && MONSTERS[val]) {
    HOST.aeiou.monsterKey = val;
    broadcastHostState();
    broadcastLiveFrameNow();
  }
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

  const selEl = document.getElementById('monsterSelect');
  const chosen = fromParty ? 'random' : (selEl ? selEl.value : 'all8_random');
  const a = HOST.aeiou;
  if (chosen === 'all8_random') {
    const shuffled = buildShuffledAllBossQueue();
    a.bossQueue = practice ? [shuffled[0]] : shuffled;
  } else if (chosen === 'random' || !MONSTERS[chosen]) {
    const keys = Object.keys(MONSTERS);
    a.bossQueue = [keys[Math.floor(Math.random() * keys.length)]];
  } else {
    a.bossQueue = [chosen];
  }
  a.bossQueueIdx = 0;
  a.active = true;

  PracticeMode.syncButtons('aeiou', true);
  document.getElementById('aeiouBanner').classList.remove('hidden');
  startNextAeiouBoss(practice);
}

function startNextAeiouBoss(isPractice = false) {
  const a = HOST.aeiou;
  if (a.bossQueueIdx >= a.bossQueue.length) { finishAeiouGame(); return; }
  admitSpectatingPlayers();
  layoutAeiouStart();
  const mk = a.bossQueue[a.bossQueueIdx] || 'cat';
  a.monsterKey = mk;
  a.totalTime = (isPractice || HOST.practiceRound) ? 25 : (a.bossQueue.length > 1 ? 35 : 45);
  a.elapsed = 0;
  a.enraged = false;
  a.finishOrder = [];
  a.beamX = 0.74; a.beamDir = -1;
  a.beam2X = 0.20; a.beam2Dir = 1;
  a.windGust = false; a.shockTimer = 0;
  a.hazards = buildAeiouBossHazards(mk);
  setAeiouPhase('green');
  Sound.playHit();
  HOST.players.forEach(p => { if (!p.isBot && !p.isHost) sendPlayerPersonal(p); });
}

function setAeiouPhase(phase) {
  const a = HOST.aeiou;
  const mk = a.monsterKey || 'cat';
  const m = MONSTERS[mk] || MONSTERS.cat;
  const isEnraged = Boolean(a.enraged || (a.elapsed || 0) >= 8);
  const catFrenzy = (mk === 'cat' && isEnraged);
  const qTag = (a.bossQueue && a.bossQueue.length > 1) ? ` [${a.bossQueueIdx + 1}/${a.bossQueue.length}]` : '';
  a.phase = phase;
  const banner = document.getElementById('aeiouBanner');
  banner.className = 'top-banner';

  if (phase === 'green') {
    if (catFrenzy) a.phaseTimer = 1.0 + Math.random() * 1.1;
    else if (mk === 'ghost') a.phaseTimer = (isEnraged ? 1.0 : 1.3) + Math.random() * (isEnraged ? 1.6 : 2.2);
    else if (mk === 'owl') a.phaseTimer = Math.random() < 0.5 ? (0.9 + Math.random() * 0.6) : ((isEnraged ? 2.0 : 2.6) + Math.random() * 1.2);
    else a.phaseTimer = (isEnraged ? 1.55 : 2.1) + Math.random() * (isEnraged ? 1.35 : 1.9);
    a.windGust = (mk === 'ghost' && Math.random() < (isEnraged ? 0.72 : 0.55));
    banner.classList.add('aeiou-green');
    const windTag = a.windGust ? ' (ลมเย็นต้าน!)' : (isEnraged ? ' (🔥 โหมดคลั่ง!)' : '');
    document.getElementById('aeiouBannerTitle').textContent = `🟢 เดินได้! ${m.emoji} ${m.name}${qTag}${windTag}`;
  } else if (phase === 'warn') {
    a.windGust = false;
    if (catFrenzy) a.phaseTimer = 0.55;
    else if (mk === 'ghost' || mk === 'owl') a.phaseTimer = isEnraged ? 0.38 : 0.45;
    else if (mk === 'cat') a.phaseTimer = 0.80;
    else a.phaseTimer = isEnraged ? 0.68 : 0.90;
    banner.classList.add('aeiou-warn');
    const warnMap = {
      cat: catFrenzy ? '🟡 แมวคลั่งคำราม!! ระวัง!' : '🟡 เมี้ยวขู่!! แมวกำลังจะหัน!',
      octopus: '🟡 ปลาหมึกเปิดไฟฉาย + พ่นหมึก!',
      dragon: '🟡 มังกรขยับ... หันจริงหรือหลอก?!',
      ghost: '🟡 วูบวาบ... ผีไทยกำลังโผล่!',
      owl: '🟡 ตาไฟนกฮูกสว่างวาบ!',
      robot: '🟡 หุ่นยนต์เปิดเลเซอร์สแกนคู่!',
      witch: '🟡 แม่มดร่ายเวทน้ำแข็ง!',
      cyclops: '🟡 ยักษ์ตาเดียวเงื้อกระบอง!'
    };
    document.getElementById('aeiouBannerTitle').textContent = (warnMap[mk] || '🟡 ระวัง! กำลังจะหัน!') + qTag;
    if (typeof Sound.playBossSfx === 'function') Sound.playBossSfx(mk); else Sound.playWarn();
  } else if (phase === 'fake') {
    a.phaseTimer = 0.85;
    banner.classList.add('aeiou-green');
    document.getElementById('aeiouBannerTitle').textContent = `😜 ${m.name} แกล้งหลอก! เดินต่อได้!${qTag}`;
    Sound.tone(520, 0.1, 'triangle', 0.12); Sound.tone(390, 0.12, 'triangle', 0.12, 0.1);
  } else if (phase === 'red') {
    a.windGust = false;
    if (mk === 'octopus' || mk === 'robot') a.phaseTimer = 3.4;
    else if (mk === 'ghost') a.phaseTimer = 1.65;
    else if (mk === 'owl') a.phaseTimer = Math.random() < 0.5 ? 1.4 : 2.8;
    else a.phaseTimer = 2.25;
    a.redStartedAt = performance.now();
    a.beamX = 0.74; a.beamDir = -1;
    a.beam2X = 0.18; a.beam2Dir = 1;

    if (mk === 'octopus' || mk === 'witch') {
      a.hazards = buildAeiouBossHazards(mk);
    }
    if (mk === 'cyclops' || catFrenzy) {
      a.shockTimer = 0.55;
      if (mk === 'cyclops') {
        HOST.players.forEach(p => {
          if (!p.spectating && p.alive && !p.finished) {
            p.x = Math.max(0.06, p.x - 0.032);
          }
        });
      }
    }

    banner.classList.add('aeiou-red');
    document.getElementById('aeiouBannerTitle').textContent =
      mk === 'octopus' ? `🔴 แสงไฟฉายกวาด! ห้ามขยับ!${qTag}` :
      mk === 'robot' ? `🔴 เลเซอร์คู่สแกน! ห้ามขยับ!${qTag}` :
      `🔴 หยุดนิ่ง!! ${m.emoji} ${m.name} จ้องอยู่!${qTag}`;
    Sound.playGrowl();
  }
  MusicEngine.syncForHost();
  broadcastHostState();
}

function eliminatePlayer(p, reason, extraKnockback = 1.0) {
  if (!p.alive || p.finished) return;
  p.alive = false; p.holding = false;
  p.flyVx = (-0.85 - Math.random() * 0.55) * extraKnockback;
  p.flyVy = (-0.65 - Math.random() * 0.45) * extraKnockback;
  p.flySpin = (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 6);
  spawnParticles(p.x, p.y, extraKnockback > 1.1 ? '#f97316' : '#ff3b5c', extraKnockback > 1.1 ? 24 : 16);
  spawnPopup(p.x, p.y - 0.06, reason, '#ff3b5c');
  Sound.playBlast();
  if (!p.isBot && !p.isHost) sendPlayerPersonal(p, { eliminatedReason: reason });
}

function awardAeiouRoundSurvivors() {
  if (HOST.practiceRound) return;
  const survivors = Array.from(HOST.players.values()).filter(p => p.alive && !p.finished).sort((x, y) => y.x - x.x);
  survivors.forEach((p, idx) => {
    const pts = PracticeMode.awardScore(p, Math.max(20, Math.round(p.x * 120) - idx * 5));
    spawnPopup(p.x, p.y - 0.07, `รอดชีวิต! +${pts}`, '#00e5ff');
    if (!p.isBot && !p.isHost) sendPlayerPersonal(p, { gained: pts });
  });
}

function updateAeiou(dt) {
  const a = HOST.aeiou;
  if (!a.active) return;

  if (a.phase === 'intermission') {
    a.interTimer -= dt;
    if (a.interTimer <= 0) {
      a.bossQueueIdx++;
      startNextAeiouBoss(HOST.practiceRound);
    }
    return;
  }

  const prevT = a.totalTime;
  a.totalTime -= dt; a.phaseTimer -= dt;
  a.elapsed = (a.elapsed || 0) + dt;
  if (!a.enraged && a.elapsed >= 8) {
    a.enraged = true;
    a.shockTimer = 0.55;
    if (typeof Sound.playBossSfx === 'function') Sound.playBossSfx(a.monsterKey || 'cat');
    else Sound.playGrowl();
    if (typeof addPopup === 'function') addPopup(0.76, 0.28, '🔥 บอสเข้าสู่โหมดคลั่ง!!', '#ff3b5c');
  }
  if (a.shockTimer > 0) a.shockTimer = Math.max(0, a.shockTimer - dt);
  if (prevT > 12 && a.totalTime <= 12) MusicEngine.syncForHost();
  if (a.phaseTimer <= 0) {
    if (a.phase === 'green') setAeiouPhase('warn');
    else if (a.phase === 'warn') {
      if ((a.monsterKey === 'dragon' || a.monsterKey === 'cyclops') && Math.random() < 0.40) setAeiouPhase('fake');
      else setAeiouPhase('red');
    } else if (a.phase === 'fake' || a.phase === 'red') setAeiouPhase('green');
  }

  if ((a.monsterKey === 'octopus' || a.monsterKey === 'robot') && a.phase === 'red') {
    const spd = (a.monsterKey === 'robot' ? 0.38 : 0.42) * (a.enraged ? 1.25 : 1.0);
    a.beamX += a.beamDir * spd * dt;
    if (a.beamX < 0.12) { a.beamX = 0.12; a.beamDir = 1; }
    if (a.beamX > 0.74) { a.beamX = 0.74; a.beamDir = -1; }
    if (a.monsterKey === 'robot') {
      a.beam2X += a.beam2Dir * 0.34 * dt;
      if (a.beam2X < 0.12) { a.beam2X = 0.12; a.beam2Dir = 1; }
      if (a.beam2X > 0.74) { a.beam2X = 0.74; a.beam2Dir = -1; }
    }
  }

  const now = performance.now();
  const isPunishing = (a.phase === 'red') && (now - a.redStartedAt > a.graceMs);
  const finishX = 0.76;
  const mk = a.monsterKey || 'cat';
  const monsterInfo = MONSTERS[mk] || MONSTERS.cat;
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

    if (mk === 'ghost' && a.phase === 'green' && a.windGust) {
      p.x = Math.max(0.06, p.x - 0.022 * dt);
    }

    if (p.isBot) {
      const bp = getBotProfile(p);
      const pers = getBotPersona(p);
      const nearFinish = p.x > 0.64;
      const urgentTime = a.totalTime <= 12;
      if (p.botHesitateTimer > 0) p.botHesitateTimer -= dt;

      if (a.phase === 'green') {
        if (p.botHesitateTimer > 0) p.holding = false;
        else if (pers.key === 'panicker' && !urgentTime && Math.random() < 0.015) {
          p.botHesitateTimer = 0.22 + Math.random() * 0.25;
          p.holding = false;
        } else p.holding = true;
      } else if (a.phase === 'fake') {
        if (p.botHesitateTimer <= 0 && Math.random() < 0.04) botEmote(p, 'taunts', '#4ade80', 0.35);
        p.holding = (p.botHesitateTimer <= 0);
      } else if (a.phase === 'warn') {
        const braveExtra = (pers.key === 'rusher' || nearFinish || urgentTime) ? -0.10 : (pers.key === 'panicker' ? 0.18 : 0);
        p.holding = (a.phaseTimer > Math.max(0.03, p.botReactionDelay + braveExtra));
        if (!p.holding && pers.key === 'panicker') botEmote(p, 'panics', '#fde047', 0.18);
      } else if (a.phase === 'red') {
        if (mk === 'octopus' || mk === 'robot') {
          const safeMargin = bp.key === 'easy' ? 0.085 : 0.118;
          const hit1 = Math.abs(p.x - a.beamX) < safeMargin;
          const hit2 = (mk === 'robot') && Math.abs(p.x - a.beam2X) < safeMargin;
          p.holding = (!hit1 && !hit2) && Math.random() < bp.aeiouStopChance;
        } else {
          const greedyMs = (pers.key === 'rusher' || nearFinish) ? 140 : 0;
          p.holding = (now - a.redStartedAt < p.botReactionDelay * (bp.key === 'easy' ? 1620 : 1180) + greedyMs);
        }
        p.botHesitateTimer = Math.max(p.botHesitateTimer, 0.12 + Math.random() * 0.16);
      }
    }

    if (p.holding) {
      let spd = 0.078;
      if (Array.isArray(a.hazards) && a.hazards.length) {
        const inHz = a.hazards.find(hz => Math.hypot(p.x - hz.x, p.y - hz.y) < hz.r);
        if (inHz) spd *= (inHz.kind === 'frost' ? 0.38 : 0.50);
      }
      p.x += spd * dt; p.animPhase += dt * (spd > 0.05 ? 15 : 8);
      if (isPunishing) {
        if (mk === 'octopus') {
          if (Math.abs(p.x - a.beamX) < 0.095) { eliminatePlayer(p, monsterInfo.hitText); return; }
        } else if (mk === 'robot') {
          if (Math.abs(p.x - a.beamX) < 0.075 || Math.abs(p.x - a.beam2X) < 0.075) { eliminatePlayer(p, monsterInfo.hitText); return; }
        } else if (mk === 'dragon') {
          eliminatePlayer(p, monsterInfo.hitText, 1.45); return;
        } else {
          eliminatePlayer(p, monsterInfo.hitText); return;
        }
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

  document.getElementById('aeiouBannerSub').textContent = `⏱ ${Math.max(0, Math.ceil(a.totalTime))} วิ`;
  if (a.totalTime <= 0 || aliveNotFinished === 0) {
    awardAeiouRoundSurvivors();
    if (a.bossQueue && a.bossQueueIdx + 1 < a.bossQueue.length) {
      a.phase = 'intermission';
      a.interTimer = 2.5;
      const nextKey = a.bossQueue[a.bossQueueIdx + 1];
      const nextM = MONSTERS[nextKey] || MONSTERS.cat;
      const banner = document.getElementById('aeiouBanner');
      banner.className = 'top-banner aeiou-warn';
      document.getElementById('aeiouBannerTitle').textContent = `✨ บอสต่อไป (${a.bossQueueIdx + 2}/${a.bossQueue.length}): ${nextM.emoji} ${nextM.name}`;
      document.getElementById('aeiouBannerSub').textContent = 'เตรียมตัว!';
      Sound.playHit();
      broadcastHostState();
    } else {
      finishAeiouGame();
    }
  }
}

function finishAeiouGame() {
  const a = HOST.aeiou;
  const wasPractice = PracticeMode.isActive();
  a.active = false; a.phase = 'idle'; a.hazards = []; a.windGust = false; a.shockTimer = 0;
  PracticeMode.syncButtons('aeiou', false);
  document.getElementById('aeiouBanner').classList.add('hidden');
  if (wasPractice) PracticeMode.end({ completed: true, gameName: 'เออีไอโอยู' });
  MusicEngine.syncForHost();
  Sound.playWin(); if (typeof Sound.playCrowdCheer === 'function') Sound.playCrowdCheer(); broadcastHostState();
  if (wasPractice) return;
  if (PartyDirector.isActive()) {
    PartyDirector.onMinigameCompleted('aeiou');
  } else {
    const title = (a.bossQueue && a.bossQueue.length > 1)
      ? `👑 สรุปผลตะลุยครบ ${a.bossQueue.length} บอสเออีไอโอยู!`
      : `${(MONSTERS[a.monsterKey] || MONSTERS.cat).emoji} สรุปผลเออีไอโอยู (${(MONSTERS[a.monsterKey] || MONSTERS.cat).name})`;
    openLeaderboardModal(title);
  }
}

function stopAeiouGame(silent = false) {
  const wasActive = HOST.aeiou.active;
  const wasPractice = PracticeMode.isActive();
  HOST.aeiou.active = false; HOST.aeiou.phase = 'idle'; HOST.aeiou.hazards = []; HOST.aeiou.windGust = false;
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
