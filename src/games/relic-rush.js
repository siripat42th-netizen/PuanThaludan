// ============================================================================
// Module: src/games/relic-rush.js — New Minigame 1: Relic Rush (ชิงผลึกข้ามมิติ)
// 60s Arcade Arena: Collect Normal (+100) & Rare (+250) Crystals, Deposit at
// Portal Altars, Dash-Bump to Steal, Dodge Patrolling Guardians, 10s Climax!
// ============================================================================

const RELIC_CONFIG = {
  DEFAULT_DURATION: 60,
  MAX_CARRY: 3,
  NORMAL_POINTS: 100,
  RARE_POINTS: 250,
  STREAK_STEP: 25,
  STREAK_CAP: 100,
  MOVE_SPEED: 0.24,
  RARE_CARRY_SLOW: 0.88,
  DASH_DURATION: 0.26,
  DASH_COOLDOWN: 2.2,
  DASH_SPEED_MULT: 2.35,
  PICKUP_RADIUS: 0.044,
  PORTAL_RADIUS: 0.068,
  BUMP_RADIUS: 0.048,
  GUARDIAN_HIT_RADIUS: 0.044,
  CLIMAX_AT_SEC: 10
};

function layoutRelicStart() {
  const arr = Array.from(HOST.players.values());
  const n = arr.length;
  arr.forEach((p, i) => {
    const ang = (i / Math.max(1, n)) * Math.PI * 2;
    const radX = n <= 4 ? 0.16 : 0.22;
    const radY = n <= 4 ? 0.16 : 0.22;
    p.x = Math.max(0.18, Math.min(0.82, 0.5 + Math.cos(ang) * radX));
    p.y = Math.max(0.30, Math.min(0.84, 0.56 + Math.sin(ang) * radY));
    p.vx = 0; p.vy = 0; p.alive = true; p.finished = false;
    p.pose = 'idle'; p.poseTimer = 0; p.flyAngle = 0;
    p.stunTimer = 0; p.fallingTimer = 0;
    p.relicNormal = 0; p.relicRare = 0; p.relicStreak = 0;
    p.relicDashCd = 0; p.relicDashTimer = 0; p.relicDashVx = 0; p.relicDashVy = 0;
    p.relicStealCd = 0; p.relicDeposits = 0;
  });
}

function buildRelicArenaEnv() {
  const r = HOST.relic;
  r.portals = [
    { id: 'west', x: 0.12, y: 0.56, rad: RELIC_CONFIG.PORTAL_RADIUS, label: 'แท่นซ้าย' },
    { id: 'east', x: 0.88, y: 0.56, rad: RELIC_CONFIG.PORTAL_RADIUS, label: 'แท่นขวา' }
  ];
  r.guardians = [
    { id: 'g1', cx: 0.50, cy: 0.44, rx: 0.20, ry: 0.11, angle: 0, speed: 1.45, x: 0.70, y: 0.44, r: 0.028 },
    { id: 'g2', cx: 0.50, cy: 0.70, rx: 0.20, ry: 0.11, angle: Math.PI, speed: -1.55, x: 0.30, y: 0.70, r: 0.028 }
  ];
  r.crystals = [];
  r.nextCrystalId = 1;
  r.spawnTimer = 0.6;
  r.climaxTriggered = false;
  for (let i = 0; i < 8; i++) spawnRelicCrystal(i === 0 ? 'rare' : 'normal');
}

function spawnRelicCrystal(kind = 'normal', pos = null, pickupDelay = 0) {
  const r = HOST.relic;
  if (r.crystals.length >= 16) return null;
  let cx = pos ? pos.x : (0.24 + Math.random() * 0.52);
  let cy = pos ? pos.y : (0.29 + Math.random() * 0.54);
  cx = Math.max(0.20, Math.min(0.80, cx));
  cy = Math.max(0.27, Math.min(0.86, cy));
  const cry = {
    id: r.nextCrystalId++,
    kind: kind === 'rare' ? 'rare' : 'normal',
    x: cx,
    y: cy,
    pickupDelay: Math.max(0, Number(pickupDelay) || 0),
    bobPhase: Math.random() * 6.28
  };
  r.crystals.push(cry);
  return cry;
}

function getRelicCarryCount(p) {
  return (p.relicNormal || 0) + (p.relicRare || 0);
}

function sendRelicCarryFeedback(p, extra = {}) {
  if (!p || p.isBot || p.isHost) return;
  sendPlayerPersonal(p, Object.assign({
    relicNormal: p.relicNormal || 0,
    relicRare: p.relicRare || 0,
    relicCarry: getRelicCarryCount(p),
    relicDashCd: Math.max(0, Math.round((p.relicDashCd || 0) * 10) / 10)
  }, extra));
}

function dropOneRelicCrystal(p, reasonText = '💥 ผลึกหล่น!') {
  if (!p || getRelicCarryCount(p) <= 0) return false;
  let droppedKind = 'normal';
  if ((p.relicRare || 0) > 0) {
    p.relicRare--;
    droppedKind = 'rare';
  } else if ((p.relicNormal || 0) > 0) {
    p.relicNormal--;
    droppedKind = 'normal';
  }
  p.relicStreak = 0;
  const ang = Math.random() * Math.PI * 2;
  const dist = 0.055 + Math.random() * 0.03;
  spawnRelicCrystal(droppedKind, {
    x: Math.max(0.20, Math.min(0.80, p.x + Math.cos(ang) * dist)),
    y: Math.max(0.28, Math.min(0.85, p.y + Math.sin(ang) * dist))
  }, 0.42);
  spawnParticles(p.x, p.y - 0.03, droppedKind === 'rare' ? '#F1C56A' : '#62D8E8', 14);
  spawnPopup(p.x, p.y - 0.08, reasonText, '#E86A72');
  sendRelicCarryFeedback(p, { relicEvent: 'dropped' });
  return true;
}

function handleRelicDash(p) {
  const r = HOST.relic;
  if (!r.active || r.phase !== 'play' || !p || p.spectating || p.stunTimer > 0) return;
  if ((p.relicDashCd || 0) > 0) return;

  let dx = Number(p.vx) || 0;
  let dy = Number(p.vy) || 0;
  const len = Math.hypot(dx, dy);
  if (len > 0.05) { dx /= len; dy /= len; }
  else { dx = p.facing < 0 ? -1 : 1; dy = 0; }

  p.relicDashTimer = RELIC_CONFIG.DASH_DURATION;
  p.relicDashCd = RELIC_CONFIG.DASH_COOLDOWN;
  p.relicDashVx = dx;
  p.relicDashVy = dy;
  p.pose = 'cheer';
  p.poseTimer = 0.28;
  spawnParticles(p.x, p.y, '#62D8E8', 10);
  if (!p.isBot) Sound.tone(540, 0.09, 'triangle', 0.11);
  sendRelicCarryFeedback(p, { relicEvent: 'dash' });
}

function startRelicRushGame(fromParty = false, isPractice = false) {
  if (HOST.relic.active) return;
  const practice = Boolean(isPractice) && !fromParty;
  if (practice && !PracticeMode.canStartPractice()) return;
  if (practice) PracticeMode.begin('relic_rush');
  else PracticeMode.end({ silent: true });
  HOST.roundSeq++;
  admitSpectatingPlayers();
  if (HOST.players.size < 2) addBots(Math.max(5, 6 - HOST.players.size));

  const selEl = document.getElementById('relicTimeSelect');
  const dur = practice ? 30 : (fromParty ? RELIC_CONFIG.DEFAULT_DURATION : (Number(selEl ? selEl.value : RELIC_CONFIG.DEFAULT_DURATION) || RELIC_CONFIG.DEFAULT_DURATION));

  const r = HOST.relic;
  r.duration = dur;
  r.timer = dur;
  r.active = true;
  r.phase = 'play';
  buildRelicArenaEnv();
  layoutRelicStart();

  PracticeMode.syncButtons('relic_rush', true);
  const banner = document.getElementById('relicBanner');
  if (banner) banner.classList.remove('hidden');

  Sound.playPerfect();
  MusicEngine.syncForHost();
  broadcastHostState();
  HOST.players.forEach(p => { if (!p.isBot && !p.isHost) sendRelicCarryFeedback(p); });
  broadcastLiveFrameNow();
}

function updateRelicBot(p, dt) {
  const r = HOST.relic;
  const bp = getBotProfile(p);
  const pers = getBotPersona(p);
  const carry = getRelicCarryCount(p);
  const hasRare = (p.relicRare || 0) > 0;
  const urgent = r.timer <= 11;

  // Choose goal: deposit if holding enough, holding rare, or urgent; else chase crystal / steal
  let tx = 0.5, ty = 0.56;
  let wantDeposit = (carry >= RELIC_CONFIG.MAX_CARRY) || (hasRare && (pers.key !== 'rusher' || carry >= 2)) || (carry > 0 && urgent);
  if (bp.key === 'easy' && carry >= 2 && Math.random() < 0.02) wantDeposit = true;

  if (wantDeposit) {
    let bestP = r.portals[0], bestD = 99;
    r.portals.forEach(pt => {
      const d = Math.hypot(pt.x - p.x, pt.y - p.y);
      if (d < bestD) { bestD = d; bestP = pt; }
    });
    if (bestP) { tx = bestP.x; ty = bestP.y; }
  } else {
    // Rival / Rusher occasionally hunts a rare-crystal carrier to bump & steal!
    let hunted = null;
    if ((pers.key === 'rival' || pers.key === 'rusher') && bp.key !== 'easy' && carry < RELIC_CONFIG.MAX_CARRY) {
      let bestDist = 0.28;
      HOST.players.forEach(op => {
        if (op.id !== p.id && !op.spectating && (op.relicRare || 0) > 0) {
          const d = Math.hypot(op.x - p.x, op.y - p.y);
          if (d < bestDist) { bestDist = d; hunted = op; }
        }
      });
    }
    if (hunted) {
      tx = hunted.x; ty = hunted.y;
      if ((p.relicDashCd || 0) <= 0 && Math.hypot(tx - p.x, ty - p.y) < 0.14) {
        handleRelicDash(p);
        botEmote(p, 'taunts', '#F1C56A', 0.3);
      }
    } else {
      let bestC = null, bestScore = -999;
      r.crystals.forEach(c => {
        if (c.pickupDelay > 0) return;
        const d = Math.hypot(c.x - p.x, c.y - p.y);
        const val = c.kind === 'rare' ? 0.28 : 0.10;
        const sc = val - d;
        if (sc > bestScore) { bestScore = sc; bestC = c; }
      });
      if (bestC) { tx = bestC.x; ty = bestC.y; }
    }
  }

  let dx = tx - p.x, dy = ty - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 0.01) { dx /= dist; dy /= dist; } else { dx = 0; dy = 0; }

  // Dodge nearby patrolling guardians based on bot difficulty
  const dodgeFactor = bp.key === 'hard' ? 1.5 : (bp.key === 'medium' ? 1.0 : 0.45);
  r.guardians.forEach(g => {
    const gx = p.x - g.x, gy = p.y - g.y;
    const gd = Math.hypot(gx, gy);
    if (gd > 0.001 && gd < 0.125) {
      const push = ((0.125 - gd) / 0.125) * 1.6 * dodgeFactor;
      dx += (gx / gd) * push;
      dy += (gy / gd) * push;
    }
  });

  const nlen = Math.hypot(dx, dy);
  const speedScale = bp.key === 'hard' ? 0.98 : (bp.key === 'medium' ? 0.84 : 0.66);
  if (nlen > 0.01) {
    p.vx = (dx / nlen) * speedScale;
    p.vy = (dy / nlen) * speedScale;
    if (Math.abs(p.vx) > 0.08) p.facing = p.vx > 0 ? 1 : -1;
  } else {
    p.vx = 0; p.vy = 0;
  }

  // Opportunistic dash to portal or rare crystal
  if ((p.relicDashCd || 0) <= 0 && dist > 0.10 && dist < 0.28) {
    const dashProb = bp.key === 'hard' ? 0.05 : (bp.key === 'medium' ? 0.025 : 0.008);
    if (Math.random() < dashProb * (wantDeposit || urgent ? 1.8 : 1.0)) {
      handleRelicDash(p);
    }
  }
}

function updateRelicRush(dt) {
  const r = HOST.relic;
  if (!r.active || r.phase !== 'play') return;

  const prevT = r.timer;
  r.timer = Math.max(0, r.timer - dt);

  // Trigger 10s climax surge
  if (!r.climaxTriggered && r.timer <= RELIC_CONFIG.CLIMAX_AT_SEC) {
    r.climaxTriggered = true;
    spawnRelicCrystal('rare', { x: 0.50, y: 0.46 });
    spawnRelicCrystal('rare', { x: 0.50, y: 0.68 });
    spawnPopup(0.5, 0.36, '⚡ ช่วง 10 วิสุดท้าย! ผลึกทองโผล่เพิ่ม!', '#F1C56A');
    Sound.playWarn();
    MusicEngine.syncForHost();
  }

  // Periodic crystal spawning
  r.spawnTimer -= dt;
  if (r.spawnTimer <= 0) {
    const targetCount = r.climaxTriggered ? 11 : 8;
    if (r.crystals.length < targetCount) {
      const rareCount = r.crystals.filter(c => c.kind === 'rare').length;
      const wantRare = rareCount < (r.climaxTriggered ? 3 : 2) && Math.random() < (r.climaxTriggered ? 0.48 : 0.26);
      spawnRelicCrystal(wantRare ? 'rare' : 'normal');
    }
    r.spawnTimer = r.climaxTriggered ? 1.15 : 1.85;
  }

  // Update crystal pickup grace timers
  r.crystals.forEach(c => {
    if (c.pickupDelay > 0) c.pickupDelay = Math.max(0, c.pickupDelay - dt);
  });

  // Move patrolling guardians
  r.guardians.forEach(g => {
    g.angle += g.speed * (r.climaxTriggered ? 1.18 : 1.0) * dt;
    g.x = g.cx + Math.cos(g.angle) * g.rx;
    g.y = g.cy + Math.sin(g.angle) * g.ry;
  });

  const activePlayers = Array.from(HOST.players.values()).filter(p => !p.spectating);

  // Move players
  activePlayers.forEach(p => {
    if ((p.relicDashCd || 0) > 0) p.relicDashCd = Math.max(0, p.relicDashCd - dt);
    if ((p.relicStealCd || 0) > 0) p.relicStealCd = Math.max(0, p.relicStealCd - dt);

    if (p.stunTimer > 0) {
      p.stunTimer = Math.max(0, p.stunTimer - dt);
      return;
    }

    if (p.isBot) updateRelicBot(p, dt);

    let mx = p.vx || 0;
    let my = p.vy || 0;
    let spd = RELIC_CONFIG.MOVE_SPEED;
    if ((p.relicRare || 0) > 0) spd *= RELIC_CONFIG.RARE_CARRY_SLOW;

    if ((p.relicDashTimer || 0) > 0) {
      p.relicDashTimer = Math.max(0, p.relicDashTimer - dt);
      mx = p.relicDashVx || mx;
      my = p.relicDashVy || my;
      spd *= RELIC_CONFIG.DASH_SPEED_MULT;
    }

    p.x = Math.max(0.06, Math.min(0.94, p.x + mx * spd * dt));
    p.y = Math.max(0.24, Math.min(0.90, p.y + my * spd * dt));
    if (Math.hypot(mx, my) > 0.08) {
      p.animPhase += dt * ((p.relicDashTimer || 0) > 0 ? 22 : 14);
      if (Math.abs(mx) > 0.08) p.facing = mx > 0 ? 1 : -1;
    }

    // 1. Auto-pickup crystals
    if (getRelicCarryCount(p) < RELIC_CONFIG.MAX_CARRY) {
      for (let i = r.crystals.length - 1; i >= 0; i--) {
        const c = r.crystals[i];
        if (c.pickupDelay > 0) continue;
        if (Math.hypot(p.x - c.x, p.y - c.y) <= RELIC_CONFIG.PICKUP_RADIUS) {
          if (c.kind === 'rare') p.relicRare = (p.relicRare || 0) + 1;
          else p.relicNormal = (p.relicNormal || 0) + 1;
          r.crystals.splice(i, 1);
          spawnParticles(p.x, p.y - 0.03, c.kind === 'rare' ? '#F1C56A' : '#62D8E8', c.kind === 'rare' ? 16 : 9);
          spawnPopup(p.x, p.y - 0.08, c.kind === 'rare' ? '🌟 เก็บผลึกทอง!' : '💎 เก็บผลึก!', c.kind === 'rare' ? '#FFE6A5' : '#62D8E8');
          if (!p.isBot) Sound.playHit();
          sendRelicCarryFeedback(p, { relicEvent: 'pickup' });
          break;
        }
      }
    }

    // 2. Auto-deposit at Portal Altars
    if (getRelicCarryCount(p) > 0) {
      for (const pt of r.portals) {
        if (Math.hypot(p.x - pt.x, p.y - pt.y) <= pt.rad) {
          const basePts = (p.relicNormal || 0) * RELIC_CONFIG.NORMAL_POINTS + (p.relicRare || 0) * RELIC_CONFIG.RARE_POINTS;
          p.relicStreak = (p.relicStreak || 0) + 1;
          const streakBonus = Math.min(RELIC_CONFIG.STREAK_CAP, (p.relicStreak - 1) * RELIC_CONFIG.STREAK_STEP);
          const rawPts = basePts + streakBonus;
          const totalPts = PracticeMode.awardScore(p, rawPts);
          p.relicDeposits = (p.relicDeposits || 0) + getRelicCarryCount(p);
          p.relicNormal = 0;
          p.relicRare = 0;
          p.pose = 'cheer';
          p.poseTimer = 0.7;
          spawnParticles(pt.x, pt.y, '#F1C56A', 22);
          spawnPopup(p.x, p.y - 0.09, HOST.practiceRound ? '🧪 ทดลอง: ฝากผลึกสำเร็จ!' : `✨ ฝากสำเร็จ! +${totalPts}`, '#2BAE9A');
          if (!p.isBot) Sound.playPerfect();
          if (p.isBot) botEmote(p, 'taunts', '#69EBD4', 0.35);
          sendRelicCarryFeedback(p, { relicEvent: 'deposit', gained: totalPts, isPractice: Boolean(HOST.practiceRound) });
          if (typeof renderHostRosterRail === 'function') renderHostRosterRail();
          break;
        }
      }
    }

    // 3. Guardian collision hazard
    for (const g of r.guardians) {
      if (Math.hypot(p.x - g.x, p.y - g.y) <= RELIC_CONFIG.GUARDIAN_HIT_RADIUS) {
        p.stunTimer = 0.65;
        p.relicDashTimer = 0;
        p.pose = 'fall';
        p.poseTimer = 0.65;
        const ang = Math.atan2(p.y - g.y, p.x - g.x);
        p.x = Math.max(0.08, Math.min(0.92, p.x + Math.cos(ang) * 0.05));
        p.y = Math.max(0.26, Math.min(0.88, p.y + Math.sin(ang) * 0.05));
        if (!dropOneRelicCrystal(p, '🛡️ โดนผู้พิทักษ์ชน! ผลึกหล่น')) {
          spawnPopup(p.x, p.y - 0.08, '🛡️ มึนงง!', '#E8A84B');
        }
        if (!p.isBot) Sound.playMiss();
        if (p.isBot) botEmote(p, 'panics', '#E86A72', 0.35);
        break;
      }
    }
  });

  // 4. Dash-bump steal between players (Host authoritative)
  for (let i = 0; i < activePlayers.length; i++) {
    const a = activePlayers[i];
    if ((a.relicDashTimer || 0) <= 0 || a.stunTimer > 0) continue;
    for (let j = 0; j < activePlayers.length; j++) {
      if (i === j) continue;
      const b = activePlayers[j];
      if (b.stunTimer > 0 || (b.relicStealCd || 0) > 0) continue;
      if (getRelicCarryCount(b) <= 0) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) <= RELIC_CONFIG.BUMP_RADIUS) {
        b.stunTimer = 0.48;
        b.relicStealCd = 1.4;
        b.pose = 'fall';
        b.poseTimer = 0.5;
        dropOneRelicCrystal(b, `💥 โดน ${a.name} ชนผลึกหล่น!`);
        Sound.playBlast();
        if (a.isBot) botEmote(a, 'taunts', '#F1C56A', 0.45);
      }
    }
  }

  // Update Host Banner
  const top3 = activePlayers.slice().sort((x, y) => (y.score || 0) - (x.score || 0)).slice(0, 3);
  const topStr = top3.map((p, idx) => `${['🥇', '🥈', '🥉'][idx]} ${p.name} ${p.score}`).join(' • ');
  const titleEl = document.getElementById('relicBannerTitle');
  const subEl = document.getElementById('relicBannerSub');
  if (titleEl) {
    titleEl.textContent = r.climaxTriggered
      ? `⚡ ชิงผลึกข้ามมิติ — 10 วิสุดท้าย! เหลือ ${Math.ceil(r.timer)} วิ`
      : `💎 ชิงผลึกข้ามมิติ — เหลือเวลา ${Math.ceil(r.timer)} วิ`;
  }
  if (subEl) {
    subEl.textContent = HOST.practiceRound ? '🧪 โหมดทดลองเล่น (ไม่นับคะแนน) — ฝึกเก็บและพุ่งชิงผลึกได้เลย!' : (topStr || 'เก็บผลึกแล้วนำกลับแท่นฝากซ้าย–ขวาเพื่อรับคะแนน!');
  }

  if (prevT > 0 && r.timer <= 0) finishRelicRushGame();
}

function finishRelicRushGame() {
  const r = HOST.relic;
  const wasPractice = PracticeMode.isActive();
  r.active = false;
  r.phase = 'idle';
  HOST.players.forEach(p => { p.vx = 0; p.vy = 0; p.relicDashTimer = 0; p.relicNormal = 0; p.relicRare = 0; });
  PracticeMode.syncButtons('relic_rush', false);
  const banner = document.getElementById('relicBanner');
  if (banner) banner.classList.add('hidden');
  if (wasPractice) PracticeMode.end({ completed: true, gameName: 'ชิงผลึกข้ามมิติ' });
  Sound.playWin();
  MusicEngine.syncForHost();
  broadcastHostState();
  if (wasPractice) return;
  if (PartyDirector.isActive()) {
    PartyDirector.onMinigameCompleted('relic_rush');
  } else {
    openLeaderboardModal('💎 สรุปผลเกมชิงผลึกข้ามมิติ!');
  }
}

function stopRelicRushGame(silent = false) {
  const wasActive = HOST.relic.active;
  const wasPractice = PracticeMode.isActive();
  HOST.relic.active = false;
  HOST.relic.phase = 'idle';
  HOST.players.forEach(p => {
    p.vx = 0; p.vy = 0; p.relicDashTimer = 0;
    p.relicNormal = 0; p.relicRare = 0;
  });
  PracticeMode.syncButtons('relic_rush', false);
  const banner = document.getElementById('relicBanner');
  if (banner) banner.classList.add('hidden');
  if (wasActive && wasPractice) PracticeMode.end({ silent: Boolean(silent) });
  if (!silent && wasActive) broadcastHostState();
}

GameRegistry.register('relic_rush', {
  setup() {
    buildRelicArenaEnv();
    layoutRelicStart();
  },
  start(fromParty = false) { startRelicRushGame(fromParty); },
  update(dt) { updateRelicRush(dt); },
  handleInput(p, msg) {
    if (!p || p.spectating) return;
    if (msg.type === 'relic_move') {
      p.vx = Math.max(-1, Math.min(1, Number(msg.dx) || 0));
      p.vy = Math.max(-1, Math.min(1, Number(msg.dy) || 0));
      if (Math.abs(p.vx) > 0.08) p.facing = p.vx > 0 ? 1 : -1;
    } else if (msg.type === 'relic_dash') {
      handleRelicDash(p);
    }
  },
  stop(silent = false) { stopRelicRushGame(silent); },
  reset() { stopRelicRushGame(true); buildRelicArenaEnv(); },
  getScore(p) { return p ? p.score : 0; }
});
