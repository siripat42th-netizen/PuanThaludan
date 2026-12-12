// ============================================================================
// Module: src/games/dash.js — Mini-game 3: Dash Course (All 4 Stages + Skill Bots)
// ============================================================================

function layoutDashStart() {
  const arr = Array.from(HOST.players.values());
  const n = arr.length;
  arr.forEach((p, i) => {
    const rowFrac = n <= 1 ? 0.5 : (i / Math.max(1, n - 1));
    p.x = 0.06 + (i % 3) * 0.022;
    p.y = 0.30 + rowFrac * 0.56;
    p.vx = 0; p.vy = 0; p.dashVx = 0; p.dashVy = 0; p.dashDirX = 0; p.dashDirY = 0; p.facing = 1;
    p.alive = true; p.finished = false; p.finishRank = 0;
    p.stunTimer = 0; p.fallingTimer = 0; p.pose = 'idle'; p.flyAngle = 0;
  });
}

function buildDashStageEnv(stageId) {
  const d = HOST.dash;
  d.tiles = []; d.shelters = []; d.windLines = []; d.iceBlocks = []; d.boulders = []; d.bombs = [];
  d.windPhase = 'calm'; d.windTimer = 2.6;
  d.boulderTimer = 0.7; d.bombTimer = 1.0;

  if (stageId === 1) {
    const cols = 6, rows = 4;
    const x0 = 0.18, xSpan = 0.64, y0 = 0.28, ySpan = 0.60;
    const tw = xSpan / cols, th = ySpan / rows;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        d.tiles.push({
          x: x0 + c * tw, y: y0 + r * th, w: tw, h: th,
          state: 'solid', timer: 1.5 + Math.random() * 5.0
        });
      }
    }
  } else if (stageId === 2) {
    const spots = [
      { x: 0.26, y: 0.38 }, { x: 0.28, y: 0.72 },
      { x: 0.48, y: 0.52 }, { x: 0.52, y: 0.80 },
      { x: 0.68, y: 0.36 }, { x: 0.71, y: 0.66 }
    ];
    spots.forEach(s => d.shelters.push({ x: s.x, y: s.y, r: 0.042 }));
    for (let i = 0; i < 24; i++) {
      d.windLines.push({ x: Math.random(), y: 0.26 + Math.random() * 0.64, len: 0.06 + Math.random() * 0.08 });
    }
  } else if (stageId === 3) {
    const cols = [0.26, 0.40, 0.54, 0.68, 0.78];
    cols.forEach((cx, ci) => {
      const count = ci % 2 === 0 ? 2 : 3;
      for (let k = 0; k < count; k++) {
        const cy = 0.33 + (k + 0.5) * (0.54 / count) + (Math.random() - 0.5) * 0.05;
        d.iceBlocks.push({ x: cx, y: cy, r: 0.032, kind: k % 2 === 0 ? '⛄' : '🧊' });
      }
    });
  }
}

function startDashGame(fromParty = false, isPractice = false) {
  if (HOST.dash.active) return;
  const practice = Boolean(isPractice) && !fromParty;
  if (practice && !PracticeMode.canStartPractice()) return;
  if (practice) PracticeMode.begin('dash');
  else PracticeMode.end({ silent: true });
  HOST.roundSeq++;
  admitSpectatingPlayers();
  if (HOST.players.size === 0) addBots(15);
  const sel = fromParty ? 'all' : document.getElementById('dashStageSelect').value;
  const dur = practice ? 22 : (Number(document.getElementById('dashTimeSelect').value) || 35);
  const d = HOST.dash;
  d.stageQueue = sel === 'all' ? [1, 2, 3, 4] : [Number(sel)];
  if (practice && sel === 'all') d.stageQueue = [1];
  d.queueIdx = 0; d.stageDuration = dur; d.active = true;

  PracticeMode.syncButtons('dash', true);
  document.getElementById('dashBanner').classList.remove('hidden');
  startNextDashStage();
}

function startNextDashStage() {
  const d = HOST.dash;
  if (d.queueIdx >= d.stageQueue.length) { finishDashGame(); return; }
  admitSpectatingPlayers();
  d.stageId = d.stageQueue[d.queueIdx];
  d.timer = d.stageDuration;
  d.phase = 'play';
  d.finishOrder = [];
  buildDashStageEnv(d.stageId);
  layoutDashStart();

  const info = DASH_STAGES[d.stageId - 1] || DASH_STAGES[0];
  document.getElementById('dashBannerTitle').textContent =
    `${info.emoji} ${info.title} (${d.queueIdx + 1}/${d.stageQueue.length}) — ${info.tip}`;
  Sound.playPerfect();
  MusicEngine.syncForHost();
  broadcastHostState();
  HOST.players.forEach(p => { if (!p.isBot && !p.isHost) sendPlayerPersonal(p); });
}

function handleDashTap(p) {
  const d = HOST.dash;
  if (!d.active || d.phase !== 'play' || p.spectating || p.finished || p.stunTimer > 0 || p.fallingTimer > 0) return;
  const boost = d.stageId === 3 ? 0.075 : 0.088;
  const maxSpd = d.stageId === 3 ? 0.25 : 0.21;
  p.dashVx = Math.min(maxSpd, p.dashVx + boost);
  p.animPhase += 0.9;
  if (!p.isBot && Math.random() < 0.35) Sound.tone(360 + Math.random() * 140, 0.04, 'triangle', 0.05);
}

function updateDash(dt) {
  const d = HOST.dash;
  if (!d.active) return;

  if (d.phase === 'intermission') {
    d.interTimer -= dt;
    if (d.interTimer <= 0) { d.queueIdx++; startNextDashStage(); }
    return;
  }

  const prevDashT = d.timer;
  d.timer -= dt;
  if (prevDashT > 10 && d.timer <= 10) MusicEngine.syncForHost();
  const sid = d.stageId;

  if (sid === 1) {
    d.tiles.forEach(t => {
      t.timer -= dt;
      if (t.timer <= 0) {
        if (t.state === 'solid') {
          if (Math.random() < 0.45) { t.state = 'shaking'; t.timer = 1.15; }
          else { t.timer = 1.4 + Math.random() * 2.5; }
        } else if (t.state === 'shaking') { t.state = 'broken'; t.timer = 2.6; }
        else if (t.state === 'broken') { t.state = 'solid'; t.timer = 2.2 + Math.random() * 3.0; }
      }
    });
  }

  if (sid === 2) {
    d.windTimer -= dt;
    if (d.windTimer <= 0) {
      if (d.windPhase === 'calm') { d.windPhase = 'warn'; d.windTimer = 1.2; Sound.playWarn(); }
      else if (d.windPhase === 'warn') { d.windPhase = 'gust'; d.windTimer = 2.7; Sound.playGrowl(); }
      else { d.windPhase = 'calm'; d.windTimer = 2.4 + Math.random() * 1.4; }
    }
    const windSpd = d.windPhase === 'gust' ? 1.55 : (d.windPhase === 'warn' ? 0.55 : 0.12);
    d.windLines.forEach(wl => {
      wl.x -= windSpd * dt;
      if (wl.x < -0.1) { wl.x = 1.05; wl.y = 0.26 + Math.random() * 0.64; }
    });
  }

  if (sid === 4) {
    d.boulderTimer -= dt;
    if (d.boulderTimer <= 0) {
      d.boulderTimer = 0.72 + Math.random() * 0.55;
      d.boulders.push({ x: 0.96, y: 0.30 + Math.random() * 0.56, vx: -0.22 - Math.random() * 0.14, r: 0.026, rot: 0 });
    }
    for (let i = d.boulders.length - 1; i >= 0; i--) {
      const b = d.boulders[i];
      b.x += b.vx * dt; b.rot -= 8 * dt;
      if (b.x < -0.05) d.boulders.splice(i, 1);
    }

    d.bombTimer -= dt;
    if (d.bombTimer <= 0) {
      d.bombTimer = 1.05 + Math.random() * 0.65;
      d.bombs.push({ x: 0.22 + Math.random() * 0.62, y: 0.30 + Math.random() * 0.56, r: 0.048, fuse: 1.35, exploded: false, boomLife: 0.45 });
    }
    for (let i = d.bombs.length - 1; i >= 0; i--) {
      const bm = d.bombs[i];
      if (!bm.exploded) {
        bm.fuse -= dt;
        if (bm.fuse <= 0) {
          bm.exploded = true;
          spawnParticles(bm.x, bm.y, '#ff5722', 18);
          Sound.playBlast();
          HOST.players.forEach(p => {
            if (!p.finished && p.stunTimer <= 0 && Math.hypot(p.x - bm.x, p.y - bm.y) < bm.r + 0.022) {
              p.stunTimer = 0.95; p.dashVx = -0.14; p.pose = 'fall'; p.poseTimer = 0.95;
              spawnPopup(p.x, p.y - 0.07, 'ตูม! กระเด็น!', '#ff3b5c');
            }
          });
        }
      } else {
        bm.boomLife -= dt;
        if (bm.boomLife <= 0) d.bombs.splice(i, 1);
      }
    }
  }

  const finishX = 0.88;
  let remainingRunners = 0;

  HOST.players.forEach(p => {
    if (p.spectating || p.finished) return;
    remainingRunners++;

    if (p.fallingTimer > 0) {
      p.fallingTimer -= dt; p.flyAngle += 9 * dt;
      if (p.fallingTimer <= 0) { p.x = Math.max(0.07, p.x - 0.09); p.flyAngle = 0; p.pose = 'idle'; p.dashVx = 0; }
      return;
    }

    if (p.stunTimer > 0) {
      p.stunTimer -= dt;
      p.x = Math.max(0.05, p.x + p.dashVx * dt);
      p.dashVx *= Math.pow(0.08, dt);
      return;
    }

    if (p.isBot) {
      const bp = getBotProfile(p);
      const pers = getBotPersona(p);
      const isFinalStretch = d.timer <= 10 || p.x > 0.62;

      // Human stamina / burst rhythm: sprint hard in bursts, brief finger fatigue, then clutch kick!
      p.botStamina = Math.max(0.25, Math.min(1.0, (p.botStamina || 1.0) + (p.botBurstTimer > 0 ? -0.18 : 0.14) * dt));
      if (p.botBurstTimer > 0) p.botBurstTimer -= dt;
      else if (Math.random() < (isFinalStretch ? 0.04 : 0.014)) {
        p.botBurstTimer = 1.1 + Math.random() * 1.4;
        if (isFinalStretch) botEmote(p, 'taunts', '#fde047', 0.28);
      }

      // Rival persona speeds up slightly when behind the pack
      let leadX = p.x;
      HOST.players.forEach(op => { if (!op.spectating && op.x > leadX) leadX = op.x; });
      const behindBoost = (pers.key === 'rival' && (leadX - p.x) > 0.14) ? 0.86 : 1.0;

      const shelteredNow = (sid === 2 && d.windPhase === 'gust') && d.shelters.some(s => (p.x >= s.x - 0.08 && p.x <= s.x + 0.03 && Math.abs(p.y - s.y) < s.r + 0.016));
      const burstBoost = p.botBurstTimer > 0 ? 1.08 : (p.botStamina < 0.45 ? 0.76 : 0.90);
      const clutchBoost = isFinalStretch ? (1 + pers.clutchBoost * 0.18) : 1.0;
      const rivalBoost = behindBoost < 1 ? 1.08 : 1.0;
      let desiredDirX = shelteredNow ? 0 : Math.min(0.98, 0.78 * burstBoost * clutchBoost * rivalBoost);
      let desiredDirY = 0;

      const willDodge = Math.random() < Math.min(0.99, bp.dashDodgeChance + (isFinalStretch ? pers.clutchBoost * 0.15 : 0));
      if (willDodge) {
        if (sid === 1) {
          const ahead = d.tiles.find(t => (p.x + 0.05) >= t.x && (p.x + 0.05) <= t.x + t.w && p.y >= t.y && p.y <= t.y + t.h);
          if (ahead && ahead.state !== 'solid') {
            desiredDirY = p.y > 0.58 ? -1 : 1;
            desiredDirX = 0.28;
            if (ahead.state === 'broken') botEmote(p, 'panics', '#fda4af', 0.12);
          }
        } else if (sid === 2 && (d.windPhase === 'warn' || d.windPhase === 'gust')) {
          let bestS = null, bestD = 99;
          d.shelters.forEach(s => {
            const dist = Math.hypot((s.x - 0.03) - p.x, s.y - p.y);
            if (dist < bestD && s.x >= p.x - 0.06) { bestD = dist; bestS = s; }
          });
          if (bestS && bestD < 0.26) desiredDirY = Math.abs(bestS.y - p.y) > 0.018 ? Math.sign(bestS.y - p.y) : 0;
        } else if (sid === 3) {
          const obs = d.iceBlocks.find(ob => ob.x > p.x - 0.01 && ob.x - p.x < 0.18 && Math.abs(ob.y - p.y) < 0.062);
          if (obs) { desiredDirY = p.y < obs.y ? -1 : 1; desiredDirX = 0.45; }
        } else if (sid === 4) {
          const b = d.boulders.find(bl => bl.x > p.x && bl.x - p.x < 0.22 && Math.abs(bl.y - p.y) < 0.062);
          if (b) { desiredDirY = p.y < b.y ? -1 : 1; desiredDirX = 0.45; }
          const bm = d.bombs.find(bm => !bm.exploded && Math.hypot(bm.x - p.x, bm.y - p.y) < bm.r + 0.055);
          if (bm) {
            desiredDirY = p.y < bm.y ? -1 : 1;
            desiredDirX = p.x < bm.x ? -0.35 : 0.75;
            if (bm.fuse < 0.55) botEmote(p, 'panics', '#fb923c', 0.16);
          }
        }
      }
      if (desiredDirY === 0 && pers.key === 'joker' && Math.random() < 0.06) {
        desiredDirY = Math.random() < 0.5 ? -0.5 : 0.5;
      }
      p.dashDirX = desiredDirX;
      p.dashDirY = desiredDirY;
    }

    const dirX = Math.max(-1, Math.min(1, Number(p.dashDirX) || 0));
    const dirY = Math.max(-1, Math.min(1, Number(p.dashDirY) || 0));
    if (Math.abs(dirX) > 0.08) p.facing = dirX > 0 ? 1 : -1;

    if (sid === 3) {
      p.dashVx += dirX * 0.44 * dt;
      p.dashVx *= Math.pow(0.28, dt);
      p.dashVx = Math.max(-0.22, Math.min(0.24, p.dashVx));
      p.dashVy += dirY * 0.44 * dt;
      p.dashVy *= Math.pow(0.28, dt);
      p.dashVy = Math.max(-0.24, Math.min(0.24, p.dashVy));
    } else {
      if (Math.abs(dirX) > 0.02) {
        p.dashVx = dirX * 0.195;
      } else {
        p.dashVx *= Math.pow(0.06, dt);
      }
      p.dashVy = dirY * 0.21;
    }

    if (sid === 2 && d.windPhase === 'gust') {
      const sheltered = d.shelters.some(s => (p.x >= s.x - 0.08 && p.x <= s.x + 0.03 && Math.abs(p.y - s.y) < s.r + 0.018));
      if (!sheltered) p.x -= 0.115 * dt;
    }

    p.x = Math.max(0.04, Math.min(0.95, p.x + p.dashVx * dt));
    const minY = sid === 1 ? 0.295 : 0.28;
    const maxY = sid === 1 ? 0.865 : 0.88;
    p.y = Math.max(minY, Math.min(maxY, p.y + p.dashVy * dt));
    if (Math.abs(p.dashVx) > 0.02 || Math.abs(p.dashVy) > 0.02) p.animPhase += dt * 16;

    if (sid === 1 && p.x > 0.184 && p.x < 0.816) {
      // Anti-exploit check: feet must be supported by an intact plank (blocks bottom/top edge & seam exploits)
      const footPad = 0.006;
      const onSolidPlank = d.tiles.some(t =>
        t.state !== 'broken' &&
        p.x >= t.x - footPad && p.x <= t.x + t.w + footPad &&
        p.y >= t.y - footPad && p.y <= t.y + t.h + footPad
      );
      if (!onSolidPlank) {
        p.fallingTimer = 0.95; p.dashVx = 0; p.dashVy = 0; p.pose = 'fall'; p.poseTimer = 1.0;
        spawnPopup(p.x, p.y - 0.06, 'ตกหลุม! อ๊าก!', '#ff3b5c');
        Sound.playFall();
        return;
      }
    }

    if (sid === 3) {
      for (const ob of d.iceBlocks) {
        if (Math.hypot(p.x - ob.x, p.y - ob.y) < ob.r + 0.016) {
          p.stunTimer = 0.6; p.dashVx = -0.14; p.dashVy = (p.y < ob.y ? -0.16 : 0.16);
          p.pose = 'fall'; p.poseTimer = 0.65;
          spawnParticles(p.x, p.y, '#67e8f9', 10);
          spawnPopup(p.x, p.y - 0.06, 'ลื่นชนน้ำแข็ง!', '#67e8f9');
          if (!p.isBot) Sound.playMiss();
          break;
        }
      }
    }

    if (sid === 4) {
      for (const b of d.boulders) {
        if (Math.hypot(p.x - b.x, p.y - b.y) < b.r + 0.018) {
          p.stunTimer = 0.85; p.dashVx = -0.16; p.pose = 'fall'; p.poseTimer = 0.85;
          spawnParticles(p.x, p.y, '#f59e0b', 12);
          spawnPopup(p.x, p.y - 0.06, 'โดนหินทับ!', '#f59e0b');
          if (!p.isBot) Sound.playMiss();
          break;
        }
      }
    }

    if (p.x >= finishX) {
      p.finished = true; p.dashVx = 0; p.dashVy = 0;
      d.finishOrder.push(p.id); p.finishRank = d.finishOrder.length;
      const rawPts = Math.max(60, 260 - (p.finishRank - 1) * 25);
      const pts = PracticeMode.awardScore(p, rawPts);
      p.pose = 'cheer'; p.poseTimer = 3.0;
      spawnParticles(p.x, p.y, '#ffd43b', 20);
      spawnPopup(p.x, p.y - 0.08, HOST.practiceRound ? `🧪 ทดลอง: ถึงเส้นชัย #${p.finishRank}!` : `ถึงเส้นชัย #${p.finishRank}! +${pts}`, '#22c55e');
      Sound.playPerfect();
      if (!p.isBot && !p.isHost) sendPlayerPersonal(p, { gained: pts, isPractice: Boolean(HOST.practiceRound) });
    }
  });

  const windNote = (sid === 2 && d.windPhase === 'gust') ? ' • 🌪️ พายุพัดแรง!' : ((sid === 2 && d.windPhase === 'warn') ? ' • ⚠️ พายุกำลังมา!' : '');
  document.getElementById('dashBannerSub').textContent =
    `เหลือเวลา ${Math.max(0, Math.ceil(d.timer))} วิ • เข้าเส้นชัย ${d.finishOrder.length} / ${HOST.players.size} คน${windNote}`;

  if (d.timer <= 0 || remainingRunners === 0) {
    if (!HOST.practiceRound) {
      HOST.players.forEach(p => {
        if (!p.finished) {
          const pts = PracticeMode.awardScore(p, Math.max(10, Math.round(p.x * 55)));
          if (!p.isBot && !p.isHost) sendPlayerPersonal(p, { gained: pts });
        }
      });
    }
    if (d.queueIdx + 1 < d.stageQueue.length) {
      d.phase = 'intermission'; d.interTimer = 2.6;
      const nextInfo = DASH_STAGES[d.stageQueue[d.queueIdx + 1] - 1] || DASH_STAGES[0];
      document.getElementById('dashBannerTitle').textContent = `✨ จบด่านแล้ว! เตรียมลุยต่อ: ${nextInfo.emoji} ${nextInfo.title}`;
      document.getElementById('dashBannerSub').textContent = nextInfo.tip;
      Sound.playHit();
    } else {
      finishDashGame();
    }
  }
}

function finishDashGame() {
  const wasPractice = PracticeMode.isActive();
  HOST.dash.active = false; HOST.dash.phase = 'idle';
  PracticeMode.syncButtons('dash', false);
  document.getElementById('dashBanner').classList.add('hidden');
  if (wasPractice) PracticeMode.end({ completed: true, gameName: 'วิ่งฝ่าด่าน' });
  Sound.playWin(); broadcastHostState();
  if (wasPractice) return;
  if (PartyDirector.isActive()) {
    PartyDirector.onMinigameCompleted('dash');
  } else {
    openLeaderboardModal('🏃 สรุปแชมป์เกมวิ่งฝ่าด่านข้ามฟาก!');
  }
}

function stopDashGame(silent = false) {
  const wasActive = HOST.dash.active;
  const wasPractice = PracticeMode.isActive();
  HOST.dash.active = false; HOST.dash.phase = 'idle';
  HOST.players.forEach(p => { p.dashDirX = 0; p.dashDirY = 0; p.dashVx = 0; p.dashVy = 0; });
  PracticeMode.syncButtons('dash', false);
  document.getElementById('dashBanner').classList.add('hidden');
  if (wasActive && wasPractice) PracticeMode.end({ silent: Boolean(silent) });
  if (!silent && wasActive) broadcastHostState();
}

GameRegistry.register('dash', {
  setup() { HOST.dash.stageId = 1; buildDashStageEnv(1); layoutDashStart(); },
  start(fromParty = false) { startDashGame(fromParty); },
  update(dt) { updateDash(dt); },
  handleInput(p, msg) {
    if (p.spectating) return;
    if (msg.type === 'dash_move') {
      const dx = Math.max(-1, Math.min(1, Number(msg.dx) || 0));
      const dy = Math.max(-1, Math.min(1, Number(msg.dy) || 0));
      const len = Math.hypot(dx, dy);
      p.dashDirX = len > 1 ? dx / len : dx;
      p.dashDirY = len > 1 ? dy / len : dy;
    } else if (msg.type === 'dash_tap') {
      handleDashTap(p);
    } else if (msg.type === 'dash_steer') {
      p.dashDirY = Math.max(-1, Math.min(1, Number(msg.dirY) || 0));
    }
  },
  stop(silent = false) { stopDashGame(silent); },
  reset() { stopDashGame(true); HOST.dash.finishOrder = []; },
  getScore(p) { return p ? p.score : 0; }
});
