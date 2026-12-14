// ============================================================================
// Module: src/games/dash.js — Mini-game 3: Dash Course (All 8 Stages + Strict Bounds + Skill Bots)
// ============================================================================

const DASH_TRACK_MIN_Y = 0.295;
const DASH_TRACK_MAX_Y = 0.865;

function layoutDashStart() {
  const arr = Array.from(HOST.players.values());
  const n = arr.length;
  arr.forEach((p, i) => {
    const rowFrac = n <= 1 ? 0.5 : (i / Math.max(1, n - 1));
    p.x = 0.06 + (i % 3) * 0.022;
    p.y = DASH_TRACK_MIN_Y + 0.015 + rowFrac * (DASH_TRACK_MAX_Y - DASH_TRACK_MIN_Y - 0.03);
    p.vx = 0; p.vy = 0; p.dashVx = 0; p.dashVy = 0; p.dashDirX = 0; p.dashDirY = 0; p.facing = 1;
    p.alive = true; p.finished = false; p.finishRank = 0;
    p.stunTimer = 0; p.fallingTimer = 0; p.jumpZ = 0; p.pose = 'idle'; p.flyAngle = 0;
  });
}

function buildDashStageEnv(stageId) {
  const d = HOST.dash;
  d.tiles = []; d.shelters = []; d.windLines = []; d.iceBlocks = []; d.boulders = []; d.bombs = [];
  d.conveyors = []; d.gears = []; d.quicksands = []; d.lasers = []; d.meteors = [];
  d.windPhase = 'calm'; d.windTimer = 2.6;
  d.boulderTimer = 0.7; d.bombTimer = 1.0; d.meteorTimer = 0.85;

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
      { x: 0.26, y: 0.38 }, { x: 0.28, y: 0.74 },
      { x: 0.48, y: 0.54 }, { x: 0.52, y: 0.80 },
      { x: 0.68, y: 0.36 }, { x: 0.71, y: 0.66 }
    ];
    spots.forEach(s => d.shelters.push({ x: s.x, y: s.y, r: 0.042 }));
    for (let i = 0; i < 24; i++) {
      d.windLines.push({ x: Math.random(), y: 0.28 + Math.random() * 0.60, len: 0.06 + Math.random() * 0.08 });
    }
  } else if (stageId === 3) {
    // Ice blocks cover full track height [0.30..0.85] including top/bottom edges (no edge hugging!)
    const cols = [0.25, 0.39, 0.53, 0.67, 0.78];
    cols.forEach((cx, ci) => {
      const ys = ci % 2 === 0 ? [0.33, 0.58, 0.83] : [0.43, 0.71];
      ys.forEach((cy, k) => {
        d.iceBlocks.push({ x: cx, y: cy + (Math.random() - 0.5) * 0.03, r: 0.034, kind: (ci + k) % 2 === 0 ? '⛄' : '🧊' });
      });
    });
  } else if (stageId === 5) {
    // Stage 5: Clockwork Conveyor Factory (3 alternating horizontal belts + spinning brass gears)
    const lanes = [
      { y: 0.28, h: 0.20, vx: -0.105 },
      { y: 0.48, h: 0.20, vx: +0.095 },
      { y: 0.68, h: 0.20, vx: -0.115 }
    ];
    lanes.forEach(ln => d.conveyors.push(ln));
    const gSpots = [
      { x: 0.32, y: 0.38 }, { x: 0.46, y: 0.58 }, { x: 0.58, y: 0.78 },
      { x: 0.70, y: 0.38 }, { x: 0.76, y: 0.60 }
    ];
    gSpots.forEach(gs => d.gears.push({ x: gs.x, y: gs.y, r: 0.036, rot: Math.random() * 6.28 }));
  } else if (stageId === 6) {
    // Stage 6: Quicksand Desert (swirling pits across full lane height so edges can't be abused)
    const pits = [
      { x: 0.27, y: 0.38, r: 0.072 }, { x: 0.31, y: 0.76, r: 0.074 },
      { x: 0.49, y: 0.57, r: 0.080 }, { x: 0.66, y: 0.36, r: 0.074 },
      { x: 0.72, y: 0.75, r: 0.076 }
    ];
    pits.forEach(pt => d.quicksands.push(pt));
  } else if (stageId === 7) {
    // Stage 7: Arcane Laser Castle (full-height & split vertical laser barriers cycling off -> warn -> on)
    const xs = [0.28, 0.44, 0.60, 0.75];
    xs.forEach((lx, idx) => {
      d.lasers.push({
        x: lx, y1: 0.27, y2: 0.89,
        state: idx % 2 === 0 ? 'off' : 'warn',
        timer: 0.9 + idx * 0.45
      });
    });
  }
}

function buildRandom4StageQueue() {
  const pool = [1, 2, 3, 4, 5, 6, 7, 8];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 4);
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
  const sel = fromParty ? 'all8' : document.getElementById('dashStageSelect').value;
  const dur = practice ? 22 : (Number(document.getElementById('dashTimeSelect').value) || 35);
  const d = HOST.dash;
  if (sel === 'all8') d.stageQueue = [1, 2, 3, 4, 5, 6, 7, 8];
  else if (sel === 'random4') d.stageQueue = buildRandom4StageQueue();
  else if (sel === 'new4') d.stageQueue = [5, 6, 7, 8];
  else if (sel === 'all') d.stageQueue = [1, 2, 3, 4];
  else d.stageQueue = [Math.max(1, Math.min(8, Number(sel) || 1))];
  if (practice && d.stageQueue.length > 1) d.stageQueue = [d.stageQueue[0]];
  d.queueIdx = 0; d.stageDuration = dur; d.active = true;

  PracticeMode.syncButtons('dash', true);
  document.getElementById('dashBanner').classList.remove('hidden');
  startNextDashStage();
}

function prepareDashNextStageAssets(stageId) {
  const sid = Number(stageId) || 0;
  if (sid < 1 || sid > 8) return;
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

function startNextDashStage() {
  const d = HOST.dash;
  if (d.queueIdx >= d.stageQueue.length) { finishDashGame(); return; }
  const stageId = Number(d.stageQueue[d.queueIdx]) || 1;
  // Idempotent transition gate: prevent duplicate scene setup if a transition
  // callback and a late frame arrive close together.
  if (d.phase === 'loading' && d.loadingStageId === stageId) return;
  const token = (Number(d.transitionToken) || 0) + 1;
  d.transitionToken = token;
  d.loadingStageId = stageId;
  d.phase = 'loading';
  d.timer = d.stageDuration;
  const info = DASH_STAGES[stageId - 1] || DASH_STAGES[0];
  const titleEl = document.getElementById('dashBannerTitle');
  const subEl = document.getElementById('dashBannerSub');
  if (titleEl) titleEl.textContent = `กำลังเตรียมฉาก ${d.queueIdx + 1}/${d.stageQueue.length}: ${info.emoji} ${info.title}`;
  if (subEl) subEl.textContent = 'กำลังเตรียมภาพฉาก...';

  let readyPromise = Promise.resolve(true);
  try {
    if (typeof AssetLoader !== 'undefined' && typeof AssetLoader.prepareDashStage === 'function') {
      readyPromise = AssetLoader.prepareDashStage(stageId);
    }
  } catch (e) { readyPromise = Promise.resolve(false); }

  let settled = false;
  const activateStage = () => {
    if (settled) return;
    settled = true;
    if (d.transitionTimeoutId !== null && d.transitionTimeoutId !== undefined) {
      clearTimeout(d.transitionTimeoutId);
      d.transitionTimeoutId = null;
    }
    if (!d.active || d.transitionToken !== token || d.phase !== 'loading') return;

    admitSpectatingPlayers();
    d.stageId = stageId;
    d.loadingStageId = 0;
    d.timer = d.stageDuration;
    d.phase = 'play';
    d.finishOrder = [];
    buildDashStageEnv(d.stageId);
    layoutDashStart();

    if (titleEl) titleEl.textContent = `${info.emoji} ${info.title} (${d.queueIdx + 1}/${d.stageQueue.length})`;
    if (subEl) subEl.textContent = `⏱ ${Math.max(0, Math.ceil(d.timer))} วิ`;
    Sound.playPerfect();
    MusicEngine.syncForHost();
    broadcastHostState();
    HOST.players.forEach(p => { if (!p.isBot && !p.isHost) sendPlayerPersonal(p); });

    // Warm the next stage image and soundtrack while this stage is playable.
    prepareDashNextStageAssets(d.stageQueue[d.queueIdx + 1]);
  };

  // A broken/missing image must never trap the game in a loading phase.
  // Most transitions resolve immediately because the next scene is prewarmed.
  d.transitionTimeoutId = setTimeout(activateStage, 1600);
  Promise.resolve(readyPromise).then(activateStage, activateStage);
}

function handleDashTap(p) {
  const d = HOST.dash;
  if (!d.active || d.phase !== 'play' || p.spectating || p.finished || p.stunTimer > 0 || p.fallingTimer > 0) return;
  const boost = (d.stageId === 3 || d.stageId === 8) ? 0.075 : 0.088;
  const maxSpd = (d.stageId === 3 || d.stageId === 8) ? 0.25 : 0.21;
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
  if (d.phase === 'loading') return;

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
  } else if (sid === 2) {
    d.windTimer -= dt;
    if (d.windTimer <= 0) {
      if (d.windPhase === 'calm') { d.windPhase = 'warn'; d.windTimer = 1.2; Sound.playWarn(); }
      else if (d.windPhase === 'warn') { d.windPhase = 'gust'; d.windTimer = 2.7; Sound.playGrowl(); }
      else { d.windPhase = 'calm'; d.windTimer = 2.4 + Math.random() * 1.4; }
    }
    const windSpd = d.windPhase === 'gust' ? 1.55 : (d.windPhase === 'warn' ? 0.55 : 0.12);
    d.windLines.forEach(wl => {
      wl.x -= windSpd * dt;
      if (wl.x < -0.1) { wl.x = 1.05; wl.y = DASH_TRACK_MIN_Y + Math.random() * (DASH_TRACK_MAX_Y - DASH_TRACK_MIN_Y); }
    });
  } else if (sid === 4) {
    d.boulderTimer -= dt;
    if (d.boulderTimer <= 0) {
      d.boulderTimer = 0.68 + Math.random() * 0.50;
      d.boulders.push({ x: 0.96, y: DASH_TRACK_MIN_Y + Math.random() * (DASH_TRACK_MAX_Y - DASH_TRACK_MIN_Y), vx: -0.22 - Math.random() * 0.14, r: 0.028, rot: 0 });
    }
    for (let i = d.boulders.length - 1; i >= 0; i--) {
      const b = d.boulders[i];
      b.x += b.vx * dt; b.rot -= 8 * dt;
      if (b.x < -0.05) d.boulders.splice(i, 1);
    }

    d.bombTimer -= dt;
    if (d.bombTimer <= 0) {
      d.bombTimer = 1.0 + Math.random() * 0.60;
      d.bombs.push({ x: 0.22 + Math.random() * 0.62, y: DASH_TRACK_MIN_Y + Math.random() * (DASH_TRACK_MAX_Y - DASH_TRACK_MIN_Y), r: 0.050, fuse: 1.35, exploded: false, boomLife: 0.45 });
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
  } else if (sid === 5) {
    // Rotate gears & reverse conveyor direction periodically every ~4.5s
    d.gears.forEach(g => { g.rot += 3.2 * dt; });
    d.windTimer -= dt;
    if (d.windTimer <= 0) {
      d.windTimer = 4.2;
      d.conveyors.forEach(cv => { cv.vx = -cv.vx; });
      Sound.tone(420, 0.08, 'triangle', 0.08);
    }
  } else if (sid === 7) {
    // Cycle vertical laser barriers off -> warn -> on -> off
    d.lasers.forEach(ls => {
      ls.timer -= dt;
      if (ls.timer <= 0) {
        if (ls.state === 'off') { ls.state = 'warn'; ls.timer = 0.85; Sound.playWarn(); }
        else if (ls.state === 'warn') { ls.state = 'on'; ls.timer = 1.55; Sound.tone(760, 0.09, 'sawtooth', 0.07); }
        else { ls.state = 'off'; ls.timer = 1.65 + Math.random() * 0.55; }
      }
    });
  } else if (sid === 8) {
    // Spawn streaking meteors across the cosmic bridge
    d.meteorTimer -= dt;
    if (d.meteorTimer <= 0) {
      d.meteorTimer = 0.62 + Math.random() * 0.45;
      const fromTop = Math.random() < 0.5;
      d.meteors.push({
        x: 0.24 + Math.random() * 0.68,
        y: fromTop ? 0.22 : 0.94,
        vx: -0.12 - Math.random() * 0.10,
        vy: fromTop ? (0.24 + Math.random() * 0.14) : (-0.24 - Math.random() * 0.14),
        r: 0.030
      });
    }
    for (let i = d.meteors.length - 1; i >= 0; i--) {
      const mt = d.meteors[i];
      mt.x += mt.vx * dt; mt.y += mt.vy * dt;
      if (mt.x < -0.08 || mt.y < 0.14 || mt.y > 1.02) d.meteors.splice(i, 1);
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
      p.botStamina = Math.max(0.25, Math.min(1.0, (p.botStamina || 1.0) + (p.botBurstTimer > 0 ? -0.18 : 0.14) * dt));
      if (p.botBurstTimer > 0) p.botBurstTimer -= dt;
      else if (Math.random() < (isFinalStretch ? 0.04 : 0.014)) {
        p.botBurstTimer = 1.1 + Math.random() * 1.4;
        if (isFinalStretch) botEmote(p, 'taunts', '#fde047', 0.28);
      }
      let leadX = p.x;
      HOST.players.forEach(op => { if (!op.spectating && op.x > leadX) leadX = op.x; });
      const behindBoost = (pers.key === 'rival' && (leadX - p.x) > 0.14) ? 1.08 : 1.0;

      const shelteredNow = (sid === 2 && d.windPhase === 'gust') && d.shelters.some(s => (p.x >= s.x - 0.08 && p.x <= s.x + 0.03 && Math.abs(p.y - s.y) < s.r + 0.016));
      const burstBoost = p.botBurstTimer > 0 ? 1.08 : (p.botStamina < 0.45 ? 0.76 : 0.90);
      const clutchBoost = isFinalStretch ? (1 + pers.clutchBoost * 0.18) : 1.0;
      let desiredDirX = shelteredNow ? 0 : Math.min(0.98, 0.78 * burstBoost * clutchBoost * behindBoost);
      let desiredDirY = 0;

      const willDodge = Math.random() < Math.min(0.99, bp.dashDodgeChance + (isFinalStretch ? pers.clutchBoost * 0.15 : 0));
      if (willDodge) {
        if (sid === 1) {
          const ahead = d.tiles.find(t => (p.x + 0.05) >= t.x && (p.x + 0.05) <= t.x + t.w && p.y >= t.y && p.y <= t.y + t.h);
          if (ahead && ahead.state !== 'solid') {
            desiredDirY = p.y > 0.58 ? -1 : 1; desiredDirX = 0.28;
          }
        } else if (sid === 2 && (d.windPhase === 'warn' || d.windPhase === 'gust')) {
          let bestS = null, bestD = 99;
          d.shelters.forEach(s => {
            const dist = Math.hypot((s.x - 0.03) - p.x, s.y - p.y);
            if (dist < bestD && s.x >= p.x - 0.06) { bestD = dist; bestS = s; }
          });
          if (bestS && bestD < 0.26) desiredDirY = Math.abs(bestS.y - p.y) > 0.018 ? Math.sign(bestS.y - p.y) : 0;
        } else if (sid === 3) {
          const obs = d.iceBlocks.find(ob => ob.x > p.x - 0.01 && ob.x - p.x < 0.18 && Math.abs(ob.y - p.y) < 0.065);
          if (obs) { desiredDirY = p.y < obs.y ? -1 : 1; desiredDirX = 0.45; }
        } else if (sid === 4) {
          const b = d.boulders.find(bl => bl.x > p.x && bl.x - p.x < 0.22 && Math.abs(bl.y - p.y) < 0.065);
          if (b) { desiredDirY = p.y < b.y ? -1 : 1; desiredDirX = 0.45; }
          const bm = d.bombs.find(bm => !bm.exploded && Math.hypot(bm.x - p.x, bm.y - p.y) < bm.r + 0.055);
          if (bm) { desiredDirY = p.y < bm.y ? -1 : 1; desiredDirX = p.x < bm.x ? -0.35 : 0.75; }
        } else if (sid === 5) {
          const fwdLane = d.conveyors.find(cv => cv.vx > 0);
          if (fwdLane) {
            const targetY = fwdLane.y + fwdLane.h * 0.5;
            if (Math.abs(p.y - targetY) > 0.04) desiredDirY = Math.sign(targetY - p.y);
          }
          const gr = d.gears.find(g => g.x > p.x - 0.01 && g.x - p.x < 0.14 && Math.abs(g.y - p.y) < 0.065);
          if (gr) { desiredDirY = p.y < gr.y ? -1 : 1; desiredDirX = 0.5; }
        } else if (sid === 6) {
          const qs = d.quicksands.find(q => q.x > p.x - 0.02 && q.x - p.x < 0.14 && Math.abs(q.y - p.y) < q.r + 0.03);
          if (qs) { desiredDirY = p.y < qs.y ? -1 : 1; }
        } else if (sid === 7) {
          const ls = d.lasers.find(l => l.x > p.x && l.x - p.x < 0.08 && l.state !== 'off');
          if (ls) { desiredDirX = -0.05; }
        } else if (sid === 8) {
          const mt = d.meteors.find(m => Math.hypot(m.x - p.x, m.y - p.y) < 0.15);
          if (mt) { desiredDirY = p.y < mt.y ? -1 : 1; desiredDirX = 0.45; }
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

    if (sid === 3 || sid === 8) {
      // Slippery ice / low-gravity space inertia
      const accel = sid === 8 ? 0.36 : 0.44;
      const drag = sid === 8 ? 0.40 : 0.28;
      p.dashVx += dirX * accel * dt;
      p.dashVx *= Math.pow(drag, dt);
      p.dashVx = Math.max(-0.22, Math.min(0.24, p.dashVx));
      p.dashVy += dirY * accel * dt;
      p.dashVy *= Math.pow(drag, dt);
      p.dashVy = Math.max(-0.24, Math.min(0.24, p.dashVy));
      if (sid === 8 && Math.hypot(dirX, dirY) > 0.15) {
        p.jumpZ = Math.abs(Math.sin(HOST.time * 4.5 + p.animPhase * 0.25)) * 0.06;
      } else if (sid === 8) {
        p.jumpZ = Math.max(0, (p.jumpZ || 0) - 0.2 * dt);
      }
    } else {
      if (Math.abs(dirX) > 0.02) p.dashVx = dirX * 0.195;
      else p.dashVx *= Math.pow(0.06, dt);
      p.dashVy = dirY * 0.21;
    }

    // Stage 2: Wind gust pushback unless sheltered
    if (sid === 2 && d.windPhase === 'gust') {
      const sheltered = d.shelters.some(s => (p.x >= s.x - 0.08 && p.x <= s.x + 0.03 && Math.abs(p.y - s.y) < s.r + 0.018));
      if (!sheltered) p.x -= 0.115 * dt;
    }

    // Stage 5: Conveyor belts push left or right inside active zone
    if (sid === 5 && p.x > 0.17 && p.x < 0.83) {
      const belt = d.conveyors.find(cv => p.y >= cv.y && p.y <= cv.y + cv.h);
      if (belt) p.x += belt.vx * dt;
    }

    // Stage 6: Quicksand pits slow movement and gently pull toward pit center
    let speedMult = 1.0;
    if (sid === 6) {
      for (const qs of d.quicksands) {
        const dist = Math.hypot(p.x - qs.x, p.y - qs.y);
        if (dist < qs.r) {
          speedMult = 0.42;
          if (dist > 0.008) {
            p.x += ((qs.x - p.x) / dist) * 0.038 * dt;
            p.y += ((qs.y - p.y) / dist) * 0.038 * dt;
          }
          break;
        }
      }
    }

    // Strict track bounds across ALL 8 stages (blocks walking around top/bottom edges of obstacles!)
    p.x = Math.max(0.04, Math.min(0.95, p.x + p.dashVx * speedMult * dt));
    p.y = Math.max(DASH_TRACK_MIN_Y, Math.min(DASH_TRACK_MAX_Y, p.y + p.dashVy * speedMult * dt));
    if (Math.abs(p.dashVx) > 0.02 || Math.abs(p.dashVy) > 0.02) p.animPhase += dt * 16;

    // Stage 1: Anti-exploit wooden bridge plank support check
    if (sid === 1 && p.x > 0.184 && p.x < 0.816) {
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

    // Stage 3: Ice blocks collision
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

    // Stage 4: Rolling boulders collision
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

    // Stage 5: Spinning brass gears collision
    if (sid === 5) {
      for (const g of d.gears) {
        if (Math.hypot(p.x - g.x, p.y - g.y) < g.r + 0.015) {
          p.stunTimer = 0.65; p.dashVx = -0.15; p.pose = 'fall'; p.poseTimer = 0.65;
          spawnParticles(p.x, p.y, '#fbbf24', 10);
          spawnPopup(p.x, p.y - 0.06, 'โดนเฟืองดีด!', '#fbbf24');
          if (!p.isBot) Sound.playMiss();
          break;
        }
      }
    }

    // Stage 7: Active laser barrier zap
    if (sid === 7) {
      for (const ls of d.lasers) {
        if (ls.state === 'on' && Math.abs(p.x - ls.x) < 0.018 && p.y >= ls.y1 && p.y <= ls.y2) {
          p.stunTimer = 0.70; p.dashVx = -0.18; p.x = Math.max(0.06, ls.x - 0.045);
          p.pose = 'fall'; p.poseTimer = 0.70;
          spawnParticles(p.x, p.y, '#e879f9', 14);
          spawnPopup(p.x, p.y - 0.06, '⚡ ช็อตเลเซอร์!', '#e879f9');
          if (!p.isBot) Sound.playBlast();
          break;
        }
      }
    }

    // Stage 8: Cosmic meteors collision
    if (sid === 8) {
      for (const mt of d.meteors) {
        if (Math.hypot(p.x - mt.x, p.y - mt.y) < mt.r + 0.018) {
          p.stunTimer = 0.75; p.dashVx = -0.15; p.pose = 'fall'; p.poseTimer = 0.75;
          spawnParticles(p.x, p.y, '#38bdf8', 14);
          spawnPopup(p.x, p.y - 0.06, '☄️ โดนอุกกาบาต!', '#38bdf8');
          if (!p.isBot) Sound.playBlast();
          break;
        }
      }
    }

    if (p.x >= finishX) {
      p.finished = true; p.dashVx = 0; p.dashVy = 0; p.jumpZ = 0;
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

  const windNote = (sid === 2 && d.windPhase === 'gust') ? '  🌪️ พายุพัดแรง!' : ((sid === 2 && d.windPhase === 'warn') ? '  ⚠️ พายุกำลังมา!' : '');
  document.getElementById('dashBannerSub').textContent = `⏱ ${Math.max(0, Math.ceil(d.timer))} วิ${windNote}`;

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
      d.phase = 'intermission'; d.interTimer = 2.4;
      const nextStageId = d.stageQueue[d.queueIdx + 1];
      const nextInfo = DASH_STAGES[nextStageId - 1] || DASH_STAGES[0];
      prepareDashNextStageAssets(nextStageId);
      document.getElementById('dashBannerTitle').textContent = `✨ ด่านต่อไป: ${nextInfo.emoji} ${nextInfo.title}`;
      document.getElementById('dashBannerSub').textContent = 'เตรียมตัว!';
      Sound.playHit();
    } else {
      finishDashGame();
    }
  }
}

function finishDashGame() {
  const wasPractice = PracticeMode.isActive();
  HOST.dash.active = false; HOST.dash.phase = 'idle';
  HOST.dash.transitionToken = (Number(HOST.dash.transitionToken) || 0) + 1;
  HOST.dash.loadingStageId = 0;
  if (HOST.dash.transitionTimeoutId !== null && HOST.dash.transitionTimeoutId !== undefined) {
    clearTimeout(HOST.dash.transitionTimeoutId); HOST.dash.transitionTimeoutId = null;
  }
  HOST.players.forEach(p => { p.jumpZ = 0; });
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
  HOST.dash.transitionToken = (Number(HOST.dash.transitionToken) || 0) + 1;
  HOST.dash.loadingStageId = 0;
  if (HOST.dash.transitionTimeoutId !== null && HOST.dash.transitionTimeoutId !== undefined) {
    clearTimeout(HOST.dash.transitionTimeoutId); HOST.dash.transitionTimeoutId = null;
  }
  HOST.players.forEach(p => { p.dashDirX = 0; p.dashDirY = 0; p.dashVx = 0; p.dashVy = 0; p.jumpZ = 0; });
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
