// ============================================================================
// Module: src/games/dance.js — Mini-game 1: Audition Rhythm Dance (v2.4.0)
// Arrows (continue on miss) -> Spacebar / Beat Tap Timing Bar (PERFECT/GREAT/GOOD/MISS)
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
  const total = practice ? Math.min(3, Number(selEl ? selEl.value : 3) || 3) : (Number(selEl ? selEl.value : 8) || 8);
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
  // v2.2.7+ scale: 5..8 arrows per round
  const seqLen = Math.min(8, 4 + Math.ceil((r + 1) / 2));
  HOST.dance.seq = [];
  for (let i = 0; i < seqLen; i++) HOST.dance.seq.push(ARROWS[Math.floor(Math.random() * 4)].key);
  // v2.5.0: Extra +15% round duration & +15% slower beat gauge for comfortable Audition timing
  const baseDur = Math.max(3.5, Number(((6.4 - (r - 1) * 0.42) * 0.7).toFixed(2)));
  const v24Dur = baseDur * 1.15;
  HOST.dance.roundDuration = Number((v24Dur * 1.15).toFixed(2));
  HOST.dance.timer = HOST.dance.roundDuration;
  HOST.dance.phase = 'play';
  HOST.dance.beatAccum = 0;
  HOST.dance.beatPos = 0.08;
  HOST.dance.beatTarget = 0.78;
  HOST.dance.beatPeriod = Number((Math.max(1.05, 1.48 - (r - 1) * 0.045) * 1.15).toFixed(3));
  HOST.dance.playerState.clear();

  HOST.players.forEach(p => {
    const bp = getBotProfile(p);
    HOST.dance.playerState.set(p.id, {
      progress: 0, hits: 0, results: [],
      awaitingBeat: false, beatGrade: '',
      failed: false, done: false, roundScore: 0, lastFailIdx: -1
    });
    p.pose = 'idle'; p.poseTimer = 0;
    p.botStepIdx = 0;
    p.botNextPress = (0.26 + Math.random() * 0.32) * bp.danceDelayMult;
  });

  renderDanceBanner();
  MusicEngine.syncForHost();
  Sound.playPerfect();
  broadcastHostState();
  HOST.players.forEach(p => {
    if (!p.isBot && !p.isHost) {
      sendPlayerPersonal(p, { danceReset: true, seqLen, beatTarget: HOST.dance.beatTarget });
    }
  });
}

const DANCE_ORB_MAP = {
  up: 'assets/ui/dance_orb_up.png',
  down: 'assets/ui/dance_orb_down.png',
  left: 'assets/ui/dance_orb_left.png',
  right: 'assets/ui/dance_orb_right.png'
};

function syncHostDanceBeatUi() {
  const d = HOST.dance;
  const ball = document.getElementById('danceBeatBall');
  const zone = document.getElementById('danceBeatZone');
  const barWrap = document.getElementById('danceBeatBarWrap');
  const beatBtn = document.getElementById('hMobaDanceBeatBtn');
  const hp = (typeof HostInputAdapter !== 'undefined') ? HostInputAdapter.getHostPlayer() : null;
  const hst = (hp && d.playerState) ? d.playerState.get(hp.id) : null;
  const ready = Boolean(d.active && d.phase === 'play' && hst && hst.awaitingBeat && !hst.done && !hst.failed);

  if (ball) ball.style.left = Math.max(2, Math.min(98, (d.beatPos || 0) * 100)) + '%';
  if (zone) zone.style.left = ((d.beatTarget || 0.78) * 100) + '%';
  if (barWrap) barWrap.classList.toggle('beat-ready', ready);
  if (beatBtn) beatBtn.classList.toggle('beat-ready', ready);
}

function renderDanceBanner() {
  const d = HOST.dance;
  const hp = (typeof HostInputAdapter !== 'undefined') ? HostInputAdapter.getHostPlayer() : null;
  const hst = (hp && d.playerState) ? d.playerState.get(hp.id) : null;
  const prog = hst ? (hst.progress || 0) : 0;
  const resArr = (hst && Array.isArray(hst.results)) ? hst.results : [];
  const timedOut = hst ? Boolean(hst.failed) : false;
  const done = hst ? Boolean(hst.done) : false;
  const awaitingBeat = hst ? Boolean(hst.awaitingBeat) : false;
  const lastFailIdx = hst ? hst.lastFailIdx : -1;

  const lbl = document.getElementById('danceRoundLabel');
  if (lbl) {
    if (awaitingBeat && !done && !timedOut) {
      lbl.textContent = `⚡ รอบ ${d.round}/${d.totalRounds} — กด SPACE / ตบจังหวะให้ตรงจุดสว่าง!`;
    } else if (done && hst && hst.beatGrade) {
      lbl.textContent = `🎵 รอบ ${d.round}/${d.totalRounds} — ${hst.beatGrade}!`;
    } else {
      lbl.textContent = `🎵 รอบ ${d.round}/${d.totalRounds} — กดลูกศร ${d.seq.length} ปุ่ม แล้วตบจังหวะ!`;
    }
  }

  const box = document.getElementById('danceArrowSeq');
  if (!box) return;
  box.innerHTML = '';
  d.seq.forEach((k, idx) => {
    const info = ARROWS.find(a => a.key === k);
    if (!info) return;
    const el = document.createElement('div');
    let stateCls = '';
    if (idx < prog) {
      if (resArr[idx] === 'miss') {
        stateCls = (idx === lastFailIdx && idx === prog - 1) ? ' is-miss is-miss-shake' : ' is-miss';
      } else {
        stateCls = ' is-done';
      }
    } else if (timedOut && idx >= prog) {
      stateCls = ' is-dim';
    } else if (idx === prog && !done && !timedOut) {
      stateCls = ' is-next';
    }
    el.className = 'arrow-chip audition-orb ' + info.cls + stateCls;
    const imgSrc = DANCE_ORB_MAP[k] || '';
    el.innerHTML = imgSrc ? `<img src="${imgSrc}" alt="${info.label || k}" />` : info.symbol;
    box.appendChild(el);
  });
  syncHostDanceBeatUi();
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
  if (!st || st.done || st.failed || st.awaitingBeat) return;

  const idx = st.progress;
  const isCorrect = (arrowKey === d.seq[idx]);
  if (!Array.isArray(st.results)) st.results = [];

  if (isCorrect) {
    st.results[idx] = 'ok';
    st.hits = (st.hits || 0) + 1;
    st.progress++;
    p.pose = arrowKey; p.poseTimer = 0.38; p.jumpV = 0.24;
    spawnParticles(p.x, p.y - 0.04, '#fde047', 6);
  } else {
    st.results[idx] = 'miss';
    st.lastFailIdx = idx;
    st.progress++;
    p.pose = 'fall'; p.poseTimer = 0.25;
  }

  if (st.progress >= d.seq.length) {
    // Arrows finished -> enter Audition Beat-Timing phase (press Spacebar / ตบจังหวะ!)
    st.awaitingBeat = true;
    if (!p.isBot) {
      if (isCorrect) Sound.playHit(); else Sound.playMiss();
    }
    if (p.isHost) { renderDanceBanner(); pulseHostDanceFlash(isCorrect ? 'ok' : 'miss'); }
    if (!p.isHost) {
      sendPlayerPersonal(p, {
        danceProgress: st.progress,
        danceResults: st.results.slice(),
        danceResult: 'beat_ready',
        lastWasMiss: !isCorrect,
        failIdx: isCorrect ? -1 : idx
      });
    }
  } else if (isCorrect) {
    if (!p.isBot) Sound.playHit();
    if (p.isHost) { renderDanceBanner(); pulseHostDanceFlash('ok'); }
    if (!p.isHost) {
      sendPlayerPersonal(p, {
        danceProgress: st.progress,
        danceResults: st.results.slice(),
        danceResult: 'step'
      });
    }
  } else {
    if (!p.isBot) Sound.playMiss();
    if (p.isHost) { renderDanceBanner(); pulseHostDanceFlash('miss'); }
    if (!p.isHost) {
      sendPlayerPersonal(p, {
        danceProgress: st.progress,
        danceResults: st.results.slice(),
        danceResult: 'miss_step',
        failIdx: idx
      });
    }
  }
}

function handleDanceBeat(p, clientBeatPos = null) {
  const d = HOST.dance;
  if (!d.active || d.phase !== 'play' || p.spectating) return;
  const st = d.playerState.get(p.id);
  if (!st || st.done || st.failed || !st.awaitingBeat) return;

  st.awaitingBeat = false;
  st.done = true;

  const total = d.seq.length || 1;
  const hits = st.hits || 0;
  const allArrowsOk = (hits === total);
  const target = d.beatTarget || 0.78;
  let evalPos = d.beatPos || 0;
  if (!p.isHost && !p.isBot && typeof clientBeatPos === 'number' && Number.isFinite(clientBeatPos)) {
    // Allow up to ~0.24 wrap-around lag compensation so mobile users are judged fairly on what they saw
    const behind = (evalPos - clientBeatPos + 1) % 1;
    const ahead = (clientBeatPos - evalPos + 1) % 1;
    if (behind <= 0.24 || ahead <= 0.08) evalPos = clientBeatPos;
  }
  const rawDist = Math.abs(evalPos - target);
  const dist = Math.min(rawDist, 1 - rawDist);

  let grade = 'MISS';
  let gradeBonus = 0;
  let gradeColor = '#f87171';
  if (dist <= 0.075) {
    grade = 'PERFECT!';
    gradeBonus = 100;
    gradeColor = '#fde047';
  } else if (dist <= 0.145) {
    grade = 'GREAT!';
    gradeBonus = 60;
    gradeColor = '#38bdf8';
  } else if (dist <= 0.23) {
    grade = 'GOOD';
    gradeBonus = 30;
    gradeColor = '#4ade80';
  }

  st.beatGrade = grade;
  const arrowBase = Math.round((hits / total) * 100);
  let rawPts = 0;
  if (hits > 0 || gradeBonus > 0) {
    if (grade === 'PERFECT!' && allArrowsOk) {
      p.combo = (p.combo || 0) + 1;
      rawPts = arrowBase + gradeBonus + (p.combo - 1) * 25;
      p.pose = 'cheer'; p.poseTimer = 1.7;
      spawnParticles(p.x, p.y - 0.05, '#fde047', 22);
    } else if (gradeBonus > 0) {
      p.combo = allArrowsOk ? (p.combo || 0) + 1 : 0;
      rawPts = arrowBase + gradeBonus + (allArrowsOk ? (p.combo - 1) * 15 : 0);
      p.pose = 'cheer'; p.poseTimer = 1.3;
      spawnParticles(p.x, p.y - 0.05, gradeColor, 14);
    } else {
      p.combo = 0;
      rawPts = Math.round(arrowBase * 0.7);
      p.pose = 'fall'; p.poseTimer = 0.8;
    }
  } else {
    p.combo = 0;
    p.pose = 'fall'; p.poseTimer = 1.1;
  }

  const pts = rawPts > 0 ? PracticeMode.awardScore(p, rawPts) : 0;
  st.roundScore = pts;
  const popupTxt = HOST.practiceRound
    ? `🧪 ${grade} (${hits}/${total})`
    : (p.combo >= 3 && grade === 'PERFECT!'
        ? `PERFECT x${p.combo}! +${pts}`
        : `${grade} +${pts}`);
  spawnPopup(p.x, p.y - 0.09, popupTxt, gradeColor);

  if (!p.isBot) {
    if (grade === 'PERFECT!') Sound.playPerfect();
    else if (gradeBonus > 0) Sound.playHit();
    else Sound.playMiss();
  }
  if (p.isHost) { renderDanceBanner(); pulseHostDanceFlash(gradeBonus > 0 ? 'ok' : 'miss'); }
  if (!p.isHost) {
    sendPlayerPersonal(p, {
      danceProgress: st.progress,
      danceResults: st.results.slice(),
      danceResult: 'ok',
      beatGrade: grade,
      gained: pts,
      hits,
      total,
      allPerfect: (grade === 'PERFECT!' && allArrowsOk),
      lastWasMiss: (grade === 'MISS'),
      isPractice: Boolean(HOST.practiceRound)
    });
  }
}

function updateDance(dt) {
  const d = HOST.dance;
  if (!d.active) return;

  if (d.phase === 'play') {
    d.timer -= dt;
    d.beatAccum += dt;
    const period = d.beatPeriod || 1.35;
    d.beatPos = ((d.beatPos || 0) + dt / period) % 1.0;

    const beatInterval = period * 0.5;
    if (d.beatAccum >= beatInterval) {
      d.beatAccum -= beatInterval;
      Sound.playBeat(Math.abs(d.beatPos - (d.beatTarget || 0.78)) < 0.25);
    }

    const isFinalStretch = d.round >= d.totalRounds || d.timer < 2.0;
    HOST.players.forEach(p => {
      if (!p.isBot) return;
      const st = d.playerState.get(p.id);
      if (!st || st.done || st.failed) return;
      const bp = getBotProfile(p);
      const pers = getBotPersona(p);

      if (st.awaitingBeat) {
        const dist = Math.abs(d.beatPos - (d.beatTarget || 0.78));
        const aimTol = bp.key === 'easy' ? 0.14 : 0.065;
        if (dist <= aimTol || d.timer <= 0.35) {
          handleDanceBeat(p);
          if (st.done && p.combo >= 2) botEmote(p, 'taunts', '#fde047', 0.35);
        }
        return;
      }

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
        const baseInterval = Math.max(0.14, 0.44 - d.round * 0.026);
        const flowSpeed = Math.max(0.74, 1.0 - st.progress * 0.04) * (1 - clutchBonus * 0.35);
        const humanPause = Math.random() < pers.hesitateChance ? (0.09 + Math.random() * 0.14) : 0;
        p.botNextPress = baseInterval * bp.danceDelayMult * pers.tapBurstMult * flowSpeed * (0.72 + Math.random() * 0.50) + humanPause;
      }
    });

    document.getElementById('danceTimerFill').style.width = Math.max(0, (d.timer / d.roundDuration) * 100) + '%';
    syncHostDanceBeatUi();

    let allDone = true;
    d.playerState.forEach(st => { if (!st.done && !st.failed) allDone = false; });

    if (d.timer <= 0 || allDone) {
      let hostTimedOut = false;
      HOST.players.forEach(p => {
        const st = d.playerState.get(p.id);
        if (st && !st.done && !st.failed) {
          st.failed = true; st.awaitingBeat = false; p.combo = 0;
          const total = d.seq.length || 1;
          const hits = st.hits || 0;
          const rawPts = hits > 0 ? Math.round((hits / total) * 65) : 0;
          const pts = rawPts > 0 ? PracticeMode.awardScore(p, rawPts) : 0;
          st.roundScore = pts;
          p.pose = hits > 0 ? 'idle' : 'fall'; p.poseTimer = 1.2;
          spawnPopup(p.x, p.y - 0.08, pts > 0 ? `หมดเวลา! +${pts}` : 'ไม่ทัน! 0', pts > 0 ? '#7dd3fc' : '#ff3b5c');
          if (p.isHost) hostTimedOut = true;
          if (!p.isBot && !p.isHost) {
            sendPlayerPersonal(p, {
              danceProgress: st.progress,
              danceResults: Array.isArray(st.results) ? st.results.slice() : [],
              danceResult: 'timeout',
              gained: pts,
              hits,
              total,
              isPractice: Boolean(HOST.practiceRound)
            });
          }
        }
      });
      if (hostTimedOut) renderDanceBanner();
      d.phase = 'result'; d.timer = 1.8;
      const tfEl = document.getElementById('danceTimerFill');
      if (tfEl) tfEl.style.width = '0%';
      syncHostDanceBeatUi();
      document.getElementById('danceRoundLabel').textContent =
        d.round < d.totalRounds ? '✨ จบรอบ! เตรียมรับจังหวะถัดไป...' : '🏆 จบครบทุกรอบแล้ว!';
      if (typeof broadcastLiveFrameNow === 'function') broadcastLiveFrameNow();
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
  handleInput(p, msg) {
    if (msg.type === 'dance_input') handleDancePress(p, msg.arrow);
    else if (msg.type === 'dance_beat') handleDanceBeat(p, msg.beatPos);
  },
  stop(silent = false) { stopDanceGame(silent); },
  reset() { stopDanceGame(true); HOST.dance.round = 0; HOST.dance.seq = []; },
  getScore(p) { return p ? p.score : 0; }
});
