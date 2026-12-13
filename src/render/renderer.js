// ============================================================================
// Module: src/render/renderer.js
// Reusable HD Stage Renderer — Drives BOTH Host Big Screen & Real-Time Mobile View
// Supports: 6 HD Backgrounds, 18 Full-Body Heroes (JP+US), 4 Giant Bosses, 4 Dash Stages
// ============================================================================

const canvas = document.getElementById('stageCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;
let cw = 1200, ch = 700;

function safeRoundRect(c, x, y, w, h, r) {
  if (typeof c.roundRect === 'function') { c.roundRect(x, y, w, h, r); return; }
  const rad = Math.min(Number(r) || 0, Math.abs(w) / 2, Math.abs(h) / 2);
  c.moveTo(x + rad, y);
  c.arcTo(x + w, y, x + w, y + h, rad);
  c.arcTo(x + w, y + h, x, y + h, rad);
  c.arcTo(x, y + h, x, y, rad);
  c.arcTo(x, y, x + w, y, rad);
  c.closePath();
}

const _bgOffscreenCache = { key: '', canvas: null, ctx: null };

function drawCoverImageTo(c, img, x, y, w, h, alpha = 1) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return false;
  const rw = Math.max(1, Math.round(w));
  const rh = Math.max(1, Math.round(h));
  const useCache = (x === 0 && y === 0 && alpha === 1 && typeof document !== 'undefined' && rw <= 1600 && rh <= 1000);
  if (useCache) {
    const cacheKey = (img.currentSrc || img.src || '') + '|' + rw + 'x' + rh;
    if (_bgOffscreenCache.key !== cacheKey || !_bgOffscreenCache.canvas) {
      if (!_bgOffscreenCache.canvas) {
        _bgOffscreenCache.canvas = document.createElement('canvas');
        _bgOffscreenCache.ctx = _bgOffscreenCache.canvas.getContext('2d');
      }
      _bgOffscreenCache.canvas.width = rw;
      _bgOffscreenCache.canvas.height = rh;
      const ir = img.naturalWidth / img.naturalHeight;
      const cr = rw / rh;
      let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
      if (ir > cr) { sw = img.naturalHeight * cr; sx = (img.naturalWidth - sw) / 2; }
      else { sh = img.naturalWidth / cr; sy = (img.naturalHeight - sh) / 2; }
      _bgOffscreenCache.ctx.clearRect(0, 0, rw, rh);
      _bgOffscreenCache.ctx.drawImage(img, sx, sy, sw, sh, 0, 0, rw, rh);
      _bgOffscreenCache.key = cacheKey;
    }
    c.drawImage(_bgOffscreenCache.canvas, 0, 0, rw, rh);
    return true;
  }
  const ir = img.naturalWidth / img.naturalHeight;
  const cr = w / h;
  let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
  if (ir > cr) { sw = img.naturalHeight * cr; sx = (img.naturalWidth - sw) / 2; }
  else { sh = img.naturalWidth / cr; sy = (img.naturalHeight - sh) / 2; }
  c.save();
  c.globalAlpha = alpha;
  c.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  c.restore();
  return true;
}

function drawCoverImage(c, img, w, h, alpha = 1) {
  return drawCoverImageTo(c, img, 0, 0, w, h, alpha);
}

function resizeStage() {
  if (!canvas || !ctx || !canvas.parentElement) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  const isTouchHost = Boolean(window.PTD_ANDROID_APK) || (window.innerWidth <= 1024 && ('ontouchstart' in window || navigator.maxTouchPoints > 0));
  const dpr = Math.min(window.devicePixelRatio || 1, isTouchHost ? 1.35 : 2);
  cw = Math.max(320, Math.round(rect.width)); ch = Math.max(200, Math.round(rect.height));
  canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function buildLocalWorldView() {
  return {
    mode: HOST.mode,
    time: HOST.time,
    partyActive: PartyDirector.isActive(),
    partyState: PartyDirector.state,
    partyPaused: PartyDirector.paused,
    players: Array.from(HOST.players.values()),
    particles: HOST.particles,
    popups: HOST.popups,
    dance: HOST.dance,
    aeiou: HOST.aeiou,
    dash: HOST.dash,
    relic: HOST.relic,
    trivia: HOST.trivia,
    fair: HOST.fair
  };
}

function drawScene() {
  if (!ctx) return;
  renderWorldToCanvas(ctx, cw, ch, buildLocalWorldView(), {
    isMobileView: false,
    highlightPlayerId: HOST_PLAYER_ID
  });
}

const LEFT_FACING_AVATAR_IDS = new Set([
  'char_001', 'char_002', 'char_003', 'char_004', 'char_006', 'char_007', 'char_010', 'char_015', 'char_020', 'char_024', 'char_025', 'char_033', 'char_035', 'char_037', 'char_038', 'char_040', 'char_043', 'char_046', 'char_047', 'char_048', 'char_051', 'char_052'
]);

function computePlayfieldViewport(w, h, mode) {
  const safeW = Math.max(1, w);
  const safeH = Math.max(1, h);
  const ar = safeW / safeH;
  if (ar > 1.92) {
    const vw = Math.round(safeH * 1.88);
    return { x: Math.round((safeW - vw) / 2), y: 0, w: vw, h: safeH };
  }
  if (ar < 1.25) {
    const targetAr = (mode === 'stage' || mode === 'dance') ? 1.15 : 1.42;
    const isTallPortrait = safeH > safeW * 1.22;
    const maxH = isTallPortrait ? Math.round(safeH * (mode === 'trivia' ? 0.44 : 0.58)) : safeH;
    const vh = Math.max(150, Math.round(Math.min(maxH, safeW / targetAr)));
    const vy = isTallPortrait
      ? (mode === 'trivia' ? Math.max(56, Math.round(safeH * 0.11)) : Math.max(54, Math.round((safeH - vh) * 0.36)))
      : Math.round((safeH - vh) / 2);
    return { x: 0, y: vy, w: safeW, h: vh };
  }
  return { x: 0, y: 0, w: safeW, h: safeH };
}

function drawFullBleedBackdropTo(c, w, h, world, mode, t) {
  if (world.partyState === 'FINAL_RESULTS' || world.partyState === 'ROUND_RESULTS') {
    const vbg = AssetLoader.getReady('bg_victory');
    if (vbg) { drawCoverImageTo(c, vbg, 0, 0, w, h, 1); return; }
    drawPartyStageBgTo(c, w, h, mode, t);
    return;
  }
  if (mode === 'stage' || mode === 'dance') {
    drawPartyStageBgTo(c, w, h, mode, t);
  } else if (mode === 'aeiou') {
    const a = world.aeiou || {};
    const isRed = a.active && a.phase === 'red';
    const mk = a.monsterKey || 'cat';
    const mInfo = (typeof MONSTERS !== 'undefined' && MONSTERS[mk]) ? MONSTERS[mk] : null;
    const bg = AssetLoader.getReady((mInfo && mInfo.bgKey) ? mInfo.bgKey : 'bg_aeiou') || AssetLoader.getReady('bg_aeiou');
    if (bg) {
      drawCoverImageTo(c, bg, 0, 0, w, h, 1);
      c.fillStyle = isRed ? 'rgba(180, 15, 45, 0.34)' : 'rgba(10, 18, 30, 0.15)';
      c.fillRect(0, 0, w, h);
    } else {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, isRed ? '#38091a' : '#132436');
      g.addColorStop(0.26, isRed ? '#4d1025' : '#1b384a');
      g.addColorStop(0.27, '#274c3c'); g.addColorStop(1, '#19332a');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
  } else if (mode === 'dash') {
    const d = world.dash || {};
    const sid = Number(d.stageId) || 1;
    const stInfo = DASH_STAGES[sid - 1] || DASH_STAGES[0];
    const bg = AssetLoader.getReady(stInfo.bgKey);
    if (bg) {
      drawCoverImageTo(c, bg, 0, 0, w, h, 1);
      c.fillStyle = sid === 3 ? 'rgba(12, 34, 62, 0.14)' : 'rgba(8, 12, 26, 0.18)';
      c.fillRect(0, 0, w, h);
      // Lightweight multi-layer parallax drift (distant atmospheric bands)
      if (!(typeof HOST !== 'undefined' && HOST.reducedMotion)) {
        c.save();
        const drift = (t * 0.04) % 1;
        c.fillStyle = sid === 4 ? 'rgba(251, 146, 60, 0.06)' : (sid === 8 ? 'rgba(129, 140, 248, 0.07)' : 'rgba(255, 255, 255, 0.045)');
        for (let k = 0; k < 3; k++) {
          const px = ((k * 0.42 - drift + 1) % 1.26 - 0.13) * w;
          c.beginPath();
          c.ellipse(px, h * (0.16 + k * 0.07), w * 0.18, h * 0.045, 0, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      }
    } else {
      const g = c.createLinearGradient(0, 0, 0, h);
      if (sid === 1) { g.addColorStop(0, '#1e293b'); g.addColorStop(0.25, '#0f172a'); g.addColorStop(1, '#082f49'); }
      else if (sid === 2) { g.addColorStop(0, '#1e1b4b'); g.addColorStop(0.25, '#334155'); g.addColorStop(1, '#1e293b'); }
      else if (sid === 3) { g.addColorStop(0, '#0c4a6e'); g.addColorStop(0.25, '#7dd3fc'); g.addColorStop(1, '#38bdf8'); }
      else { g.addColorStop(0, '#450a0a'); g.addColorStop(0.25, '#431407'); g.addColorStop(1, '#292524'); }
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
  } else if (mode === 'relic_rush') {
    const rel = world.relic || {};
    const bg = AssetLoader.getReady('bg_relic_rush');
    if (bg) {
      drawCoverImageTo(c, bg, 0, 0, w, h, 1);
      if (rel.climaxTriggered || rel.climax) {
        const pulse = HOST.reducedMotion ? 0.16 : (0.14 + Math.sin(t * 7) * 0.06);
        const vg = c.createRadialGradient(w * 0.5, h * 0.54, w * 0.22, w * 0.5, h * 0.54, w * 0.65);
        vg.addColorStop(0, 'rgba(241, 197, 106, 0)');
        vg.addColorStop(1, `rgba(241, 197, 106, ${pulse.toFixed(3)})`);
        c.fillStyle = vg;
        c.fillRect(0, 0, w, h);
      }
    } else {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#07122B'); g.addColorStop(0.35, '#13284F'); g.addColorStop(1, '#0A1C3A');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
  } else if (mode === 'trivia') {
    const bg = AssetLoader.getReady('bg_trivia');
    if (bg) {
      drawCoverImageTo(c, bg, 0, 0, w, h, 1);
      if (w / Math.max(1, h) < 1.35) {
        c.fillStyle = 'rgba(8, 13, 32, 0.42)';
        c.fillRect(0, 0, w, h);
      }
    } else {
      drawPartyStageBgTo(c, w, h, 'stage', t);
    }
  } else if (mode === 'fair_judgment') {
    drawFairJudgmentBgTo(c, w, h, world.fair || {}, t, false);
  }
}

function renderWorldToCanvas(c, w, h, world, opts = {}) {
  if (!c || !world) return;
  const isMobile = Boolean(opts.isMobileView);
  const isMobaMode = Boolean(opts.isMobaMode);
  const highlightId = opts.highlightPlayerId || null;
  const mode = world.mode || 'stage';
  const t = Number(world.time) || 0;

  c.clearRect(0, 0, w, h);
  drawFullBleedBackdropTo(c, w, h, world, mode, t);

  const vp = computePlayfieldViewport(w, h, mode);
  const vw = vp.w, vh = vp.h;

  // v2.2 APK 16:9 Proportion Fix: normalize sprite scale strictly against min(w/960, h/540)
  const refUnit = Math.min(w / 960, h / 540);
  const playRefUnit = Math.min(vw / 960, vh / 540);

  const lowFx = Boolean(opts.lowFx);
  const reducedMotion = Boolean(typeof HOST !== 'undefined' && HOST.reducedMotion);
  let camShakeX = 0, camShakeY = 0;
  if (!reducedMotion && !lowFx) {
    const aeiouShake = (mode === 'aeiou' && world.aeiou && world.aeiou.active && ((world.aeiou.shockTimer || 0) > 0 || (world.aeiou.phase === 'red' && world.aeiou.monsterKey === 'dragon')));
    const dashBombShake = (mode === 'dash' && world.dash && Array.isArray(world.dash.bombs) && world.dash.bombs.some(b => (b.explodedTimer || 0) > 0.25));
    if (aeiouShake || dashBombShake) {
      const mag = (isMobile ? 2.2 : 4.0) * (aeiouShake && world.aeiou.monsterKey === 'dragon' && !(world.aeiou.shockTimer > 0) ? 0.45 : 1);
      camShakeX = Math.sin(t * 58) * mag;
      camShakeY = Math.cos(t * 47) * mag * 0.7;
    }
  }

  c.save();
  c.translate(vp.x + camShakeX, vp.y + camShakeY);

  if (world.partyState !== 'FINAL_RESULTS' && world.partyState !== 'ROUND_RESULTS') {
    if (mode === 'aeiou') drawAeiouFieldBgTo(c, vw, vh, world.aeiou || {}, t, isMobile);
    else if (mode === 'dash') drawDashFieldBgTo(c, vw, vh, world.dash || {}, t, isMobile);
    else if (mode === 'relic_rush') drawRelicArenaBgTo(c, vw, vh, world.relic || {}, t, isMobile);
    else if (mode === 'trivia') drawTriviaArenaBgTo(c, vw, vh, world.trivia || {}, t, isMobile, w / Math.max(1, h) < 1.35);
    else if (mode === 'fair_judgment' && isMobile) drawFairJudgmentBgTo(c, vw, vh, world.fair || {}, t, true);
  }

  const players = (Array.isArray(world.players) ? world.players : []).filter(p => !p.spectating);
  const sorted = players.slice().sort((a, b) => (a.y || 0) - (b.y || 0));
  let leaderId = null, topScore = 0;
  if (players.length > 1) {
    for (let i = 0; i < players.length; i++) {
      const sc = Number(players[i].partyScore || players[i].score || 0);
      if (sc > topScore) { topScore = sc; leaderId = players[i].id; }
    }
  }
  const isCompactHost = !isMobile && (Boolean(window.PTD_ANDROID_APK) || vh < 520 || sorted.length > 26);
  const compact = isCompactHost || isMobile;
  const baseScale = isMobile
    ? Math.max(0.50, Math.min(0.92, playRefUnit * 1.12))
    : (sorted.length > 26
        ? Math.max(0.55, Math.min(0.82, playRefUnit * 0.86))
        : (isCompactHost ? Math.max(0.56, Math.min(0.84, playRefUnit * 0.96)) : Math.max(0.62, Math.min(1.02, playRefUnit * 1.02))));

  if (!(mode === 'fair_judgment' && world.fair && world.fair.active)) {
    sorted.forEach(p => drawCharacterTo(c, vw, vh, p, baseScale, compact, mode, t, world.partyActive, highlightId, isMobile, leaderId, lowFx));
  }

  const aeiou = world.aeiou || {};
  if (mode === 'aeiou' && aeiou.active && aeiou.phase === 'red') {
    if (aeiou.monsterKey === 'octopus') {
      drawOctopusBeamTo(c, vw, vh, aeiou.beamX || 0.5, 'rgba(250,204,21,0.36)', 'rgba(250,204,21,0.9)', 0.085);
    } else if (aeiou.monsterKey === 'robot') {
      drawOctopusBeamTo(c, vw, vh, aeiou.beamX || 0.65, 'rgba(56,189,248,0.34)', 'rgba(103,232,249,0.92)', 0.068);
      drawOctopusBeamTo(c, vw, vh, aeiou.beam2X || 0.25, 'rgba(56,189,248,0.34)', 'rgba(103,232,249,0.92)', 0.068);
    }
  }
  if (mode === 'dash') drawDashForegroundTo(c, vw, vh, world.dash || {}, isMobile, t, lowFx);
  if (mode === 'relic_rush') drawRelicForegroundTo(c, vw, vh, world.relic || {}, t, isMobile);

  const rawParticles = Array.isArray(world.particles) ? world.particles : [];
  const maxMobParticles = lowFx ? 10 : 24;
  const particles = isMobile && rawParticles.length > maxMobParticles ? rawParticles.slice(0, maxMobParticles) : rawParticles;
  particles.forEach(pt => {
    c.globalAlpha = Math.max(0, (pt.life || 0) / (pt.maxLife || 1));
    c.fillStyle = pt.color || '#ffd43b';
    c.beginPath(); c.arc(pt.x * vw, pt.y * vh, (pt.size || 3) * (isMobile ? 0.65 : 1), 0, Math.PI * 2); c.fill();
  });
  c.globalAlpha = 1;

  const popups = Array.isArray(world.popups) ? world.popups : [];
  const placedPops = [];
  const popFontPx = isMobile ? 11 : (isCompactHost ? 12 : 16);
  c.textAlign = 'center';
  c.font = `800 ${popFontPx}px Kanit, sans-serif`;
  c.strokeStyle = 'rgba(0,0,0,0.88)';
  c.lineWidth = isMobile || isCompactHost ? 3 : 4;
  popups.forEach(pop => {
    let px = pop.x * vw;
    let py = pop.y * vh;
    for (let k = 0; k < placedPops.length; k++) {
      if (Math.abs(placedPops[k].x - px) < 76 && Math.abs(placedPops[k].y - py) < (popFontPx + 6)) {
        py = placedPops[k].y - (popFontPx + 7);
      }
    }
    py = Math.max(22, py);
    placedPops.push({ x: px, y: py });
    c.globalAlpha = Math.min(1, (pop.life || 0.5) / 0.4);
    c.strokeText(pop.text, px, py);
    c.fillStyle = pop.color || '#ffd43b';
    c.fillText(pop.text, px, py);
  });
  c.globalAlpha = 1;

  if (world.partyState === 'FINAL_RESULTS' || world.partyState === 'ROUND_RESULTS') {
    drawVictoryConfettiTo(c, vw, vh, t, isMobile, lowFx);
  } else {
    drawClimaxVignetteTo(c, vw, vh, world, mode, t, lowFx);
  }

  c.restore();

  if (isMobile) {
    drawMobileLiveOverlays(c, w, h, world, isMobaMode);
  }
}

function drawPartyStageBgTo(c, w, h, mode, t) {
  const bg = AssetLoader.getReady('bg_stage_dance');
  if (bg) {
    drawCoverImageTo(c, bg, 0, 0, w, h, 1);
    c.fillStyle = mode === 'dance' ? 'rgba(20, 8, 42, 0.22)' : 'rgba(12, 10, 30, 0.16)';
    c.fillRect(0, 0, w, h);
  } else {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#130c36'); g.addColorStop(0.45, '#221552'); g.addColorStop(1, '#0f122b');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }

  const dancePulse = (mode === 'dance' && !HOST.reducedMotion) ? (0.85 + Math.abs(Math.sin(t * 4.2)) * 0.55) : 1;
  [
    { x: 0.22, col: `rgba(255,79,216,${(0.13 * dancePulse).toFixed(3)})`, ph: 0 },
    { x: 0.5, col: `rgba(0,229,255,${(0.12 * dancePulse).toFixed(3)})`, ph: 1.7 },
    { x: 0.78, col: `rgba(255,212,59,${(0.13 * dancePulse).toFixed(3)})`, ph: 3.1 }
  ].forEach(l => {
    const sway = HOST.reducedMotion ? 0 : Math.sin(t * (mode === 'dance' ? 2.1 : 1.3) + l.ph) * w * 0.12;
    const halfBeam = w * 0.095;
    c.fillStyle = l.col;
    c.beginPath();
    c.moveTo(l.x * w, 0); c.lineTo(l.x * w - halfBeam + sway, h); c.lineTo(l.x * w + halfBeam + sway, h);
    c.closePath(); c.fill();
  });

  if (!HOST.reducedMotion) {
    const sparkCount = mode === 'dance' ? 14 : 8;
    c.save();
    for (let i = 0; i < sparkCount; i++) {
      const sx = ((i * 0.193 + Math.sin(t * 0.6 + i) * 0.03) % 1 + 1) % 1;
      const sy = 1 - ((t * (mode === 'dance' ? 0.16 : 0.08) + i * 0.17) % 1);
      const alpha = Math.sin(sy * Math.PI) * (mode === 'dance' ? 0.65 : 0.35);
      c.fillStyle = i % 3 === 0 ? `rgba(255,212,59,${alpha.toFixed(2)})` : (i % 3 === 1 ? `rgba(103,232,249,${alpha.toFixed(2)})` : `rgba(244,114,182,${alpha.toFixed(2)})`);
      c.beginPath();
      c.arc(sx * w, sy * h, mode === 'dance' ? 2.8 : 2.0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
}

function drawAeiouFieldBgTo(c, w, h, a, t, isMobile) {
  c.fillStyle = 'rgba(255,255,255,0.16)';
  c.fillRect(0, h * 0.24, w * 0.13, h * 0.76);

  // Boss floor hazards: Octopus dark ink puddles & Witch glowing frost zones
  if (Array.isArray(a.hazards) && a.hazards.length) {
    const radUnit = Math.min(w, h * 1.7);
    a.hazards.forEach(hz => {
      const hx = hz.x * w, hy = hz.y * h, hr = hz.r * radUnit;
      c.save();
      if (hz.kind === 'frost') {
        const fg = c.createRadialGradient(hx, hy, hr * 0.15, hx, hy, hr);
        fg.addColorStop(0, 'rgba(186, 230, 253, 0.62)');
        fg.addColorStop(0.7, 'rgba(56, 189, 248, 0.34)');
        fg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        c.fillStyle = fg;
        c.beginPath(); c.ellipse(hx, hy, hr * 1.05, hr * 0.68, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(224, 242, 254, 0.78)';
        c.lineWidth = isMobile ? 1.5 : 2.2;
        c.beginPath(); c.ellipse(hx, hy, hr * 0.82, hr * 0.52, 0, 0, Math.PI * 2); c.stroke();
      } else {
        const ig = c.createRadialGradient(hx, hy, hr * 0.15, hx, hy, hr);
        ig.addColorStop(0, 'rgba(30, 12, 54, 0.84)');
        ig.addColorStop(0.72, 'rgba(88, 28, 135, 0.52)');
        ig.addColorStop(1, 'rgba(30, 12, 54, 0)');
        c.fillStyle = ig;
        c.beginPath(); c.ellipse(hx, hy, hr * 1.05, hr * 0.66, 0, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    });
  }

  // Ghost chilly headwind streaks during green gust
  if (a.active && a.monsterKey === 'ghost' && a.windGust) {
    c.save();
    c.strokeStyle = 'rgba(186, 230, 253, 0.55)';
    c.lineWidth = isMobile ? 1.5 : 2.2;
    for (let i = 0; i < 12; i++) {
      const lx = 0.85 - ((t * 0.75 + i * 0.17) % 0.85);
      const ly = 0.28 + ((i * 0.13) % 0.58);
      c.beginPath(); c.moveTo(lx * w, ly * h); c.lineTo((lx + 0.09) * w, ly * h); c.stroke();
    }
    c.restore();
  }

  // Cyclops / Cat frenzy shockwave ring
  if (a.active && (a.shockTimer > 0 || a.shock)) {
    c.save();
    const prog = a.shockTimer ? (1 - Math.min(1, a.shockTimer / 0.55)) : ((t * 2.2) % 1);
    c.strokeStyle = `rgba(253, 224, 71, ${(1 - prog) * 0.85})`;
    c.lineWidth = isMobile ? 3 : 5;
    c.beginPath(); c.arc(w * 0.84, h * 0.54, (0.08 + prog * 0.72) * w, Math.PI * 0.65, Math.PI * 1.35); c.stroke();
    c.restore();
  }

  drawFinishLineTo(c, w, h, 0.76, isMobile);
  drawGiantMonsterTo(c, w, h, w * 0.88, h * 0.54, a, t, isMobile);
}

function drawFinishLineTo(c, w, h, normX, isMobile) {
  const fx = w * normX, sq = isMobile ? 10 : 16, half = sq / 2;
  for (let y = h * 0.24; y < h; y += sq) {
    const even = Math.floor(y / sq) % 2 === 0;
    c.fillStyle = even ? '#ffffff' : '#111827'; c.fillRect(fx - half, y, half, sq);
    c.fillStyle = even ? '#111827' : '#ffffff'; c.fillRect(fx, y, half, sq);
  }
  c.fillStyle = '#ffd43b';
  c.font = isMobile ? '800 10px Kanit, sans-serif' : '800 15px Kanit, sans-serif';
  c.textAlign = 'center';
  c.strokeStyle = 'rgba(0,0,0,0.88)'; c.lineWidth = isMobile ? 2.5 : 4;
  c.strokeText('เส้นชัย', fx, h * 0.215);
  c.fillText('เส้นชัย', fx, h * 0.215);
}

function drawDashFieldBgTo(c, w, h, d, t, isMobile) {
  const sid = Number(d.stageId) || 1;
  const topY = h * 0.25;
  const radiusUnit = Math.min(w, h * 1.75);

  c.fillStyle = sid === 3 ? 'rgba(186, 230, 253, 0.16)' : 'rgba(10, 16, 36, 0.16)';
  c.fillRect(0, topY, w, h - topY);

  c.fillStyle = sid === 3 ? 'rgba(255,255,255,0.28)' : 'rgba(30, 41, 59, 0.40)';
  c.fillRect(0, topY, w * 0.175, h - topY);
  c.fillRect(w * 0.825, topY, w * 0.175, h - topY);
  c.strokeStyle = 'rgba(241, 197, 106, 0.42)';
  c.lineWidth = isMobile ? 1.5 : 2.2;
  c.beginPath();
  c.moveTo(w * 0.175, topY); c.lineTo(w * 0.175, h);
  c.moveTo(w * 0.825, topY); c.lineTo(w * 0.825, h);
  c.stroke();

  if (sid === 1 && Array.isArray(d.tiles)) {
    c.save();
    c.strokeStyle = 'rgba(120, 63, 24, 0.85)';
    c.lineWidth = isMobile ? 3 : 5;
    c.beginPath();
    c.moveTo(w * 0.175, h * 0.275); c.lineTo(w * 0.825, h * 0.275);
    c.moveTo(w * 0.175, h * 0.885); c.lineTo(w * 0.825, h * 0.885);
    c.stroke();
    c.strokeStyle = 'rgba(217, 155, 72, 0.55)';
    c.lineWidth = isMobile ? 1 : 1.6;
    c.beginPath();
    c.moveTo(w * 0.175, h * 0.272); c.lineTo(w * 0.825, h * 0.272);
    c.moveTo(w * 0.175, h * 0.882); c.lineTo(w * 0.825, h * 0.882);
    c.stroke();
    c.restore();

    d.tiles.forEach(tile => {
      const tx = tile.x * w, ty = tile.y * h, tw = tile.w * w, th = tile.h * h;
      const pad = isMobile ? 1.8 : 2.6;
      const rx = tx + pad, ry = ty + pad, rw = Math.max(4, tw - pad * 2), rh = Math.max(4, th - pad * 2);

      if (tile.state === 'broken') {
        // See-through open-air broken gap (no dark black boxes/circles!)
        c.save();
        c.fillStyle = 'rgba(15, 28, 52, 0.14)';
        c.beginPath(); safeRoundRect(c, rx, ry, rw, rh, 5); c.fill();

        const splW = Math.max(3, Math.min(8, rw * 0.11));
        c.fillStyle = 'rgba(124, 65, 24, 0.82)';
        c.fillRect(rx, ry + rh * 0.14, splW, rh * 0.24);
        c.fillRect(rx, ry + rh * 0.62, splW * 0.85, rh * 0.22);
        c.fillRect(rx + rw - splW, ry + rh * 0.20, splW, rh * 0.22);
        c.fillRect(rx + rw - splW * 0.85, ry + rh * 0.58, splW * 0.85, rh * 0.24);

        c.setLineDash([4, 4]);
        c.strokeStyle = 'rgba(253, 224, 155, 0.48)';
        c.lineWidth = isMobile ? 1.2 : 1.6;
        c.beginPath(); safeRoundRect(c, rx + 1, ry + 1, rw - 2, rh - 2, 5); c.stroke();
        c.setLineDash([]);
        c.restore();
      } else {
        const shaking = tile.state === 'shaking';
        const amp = HOST.reducedMotion ? 0 : (isMobile ? 2.4 : 4.5);
        const jx = shaking ? (Math.sin(t * 50 + tx) * amp * 0.5) : 0;
        const jy = shaking ? (Math.cos(t * 55 + ty) * amp * 0.5) : 0;
        const px = rx + jx, py = ry + jy;

        c.save();
        c.fillStyle = 'rgba(58, 28, 10, 0.88)';
        c.beginPath(); safeRoundRect(c, px, py + 3, rw, rh, 6); c.fill();

        const wg = c.createLinearGradient(px, py, px, py + rh);
        if (shaking) {
          wg.addColorStop(0, '#e58e26');
          wg.addColorStop(0.5, '#c26518');
          wg.addColorStop(1, '#8c3f0e');
        } else {
          wg.addColorStop(0, '#c68346');
          wg.addColorStop(0.5, '#9f5e2a');
          wg.addColorStop(1, '#75401a');
        }
        c.fillStyle = wg;
        c.strokeStyle = shaking ? '#fde047' : '#4a250d';
        c.lineWidth = shaking ? (isMobile ? 1.8 : 2.5) : (isMobile ? 1.2 : 1.8);
        c.beginPath(); safeRoundRect(c, px, py, rw, rh - 2, 6); c.fill(); c.stroke();

        c.strokeStyle = 'rgba(62, 28, 8, 0.45)';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(px + 2, py + rh * 0.33); c.lineTo(px + rw - 2, py + rh * 0.33);
        c.moveTo(px + 2, py + rh * 0.66); c.lineTo(px + rw - 2, py + rh * 0.66);
        c.stroke();

        c.strokeStyle = 'rgba(255, 232, 185, 0.28)';
        c.beginPath();
        c.moveTo(px + 4, py + 2.5); c.lineTo(px + rw - 4, py + 2.5);
        c.stroke();

        const riv = isMobile ? 1.5 : 2.1;
        c.fillStyle = '#3b2010';
        [[px + 5, py + 5], [px + rw - 5, py + 5], [px + 5, py + rh - 7], [px + rw - 5, py + rh - 7]].forEach(([nx, ny]) => {
          c.beginPath(); c.arc(nx, ny, riv, 0, Math.PI * 2); c.fill();
        });

        if (shaking) {
          c.strokeStyle = '#fef08a';
          c.lineWidth = isMobile ? 1.5 : 2.2;
          c.beginPath();
          c.moveTo(px + rw * 0.25, py + 2);
          c.lineTo(px + rw * 0.46, py + rh * 0.38);
          c.lineTo(px + rw * 0.38, py + rh * 0.64);
          c.lineTo(px + rw * 0.68, py + rh - 4);
          c.stroke();
        }
        c.restore();
      }
    });
  }

  if (sid === 2 && Array.isArray(d.shelters)) {
    d.shelters.forEach(s => {
      const sx = s.x * w, sy = s.y * h, sr = s.r * radiusUnit;
      c.fillStyle = 'rgba(34,197,94,0.24)';
      c.fillRect(sx - w * 0.08, sy - sr, w * 0.08, sr * 2);
      const rockImg = AssetLoader.getReady('obs_shelter_rock');
      if (rockImg) {
        c.drawImage(rockImg, sx - sr * 0.95, sy - sr * 1.15, sr * 1.9, sr * 2.3);
      } else {
        c.fillStyle = '#475569'; c.strokeStyle = '#e2e8f0'; c.lineWidth = isMobile ? 2 : 3;
        c.beginPath(); safeRoundRect(c, sx - sr * 0.45, sy - sr, sr * 0.9, sr * 2, isMobile ? 6 : 12); c.fill(); c.stroke();
        c.font = `${Math.max(11, Math.round(sr * 0.72))}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('🛡️', sx, sy);
      }
    });
  }

  if (sid === 3) {
    c.strokeStyle = 'rgba(255,255,255,0.32)'; c.lineWidth = isMobile ? 2 : 3;
    for (let i = 0; i < 6; i++) {
      c.beginPath(); c.moveTo(w * (0.1 + i * 0.16), topY); c.lineTo(w * (0.04 + i * 0.16), h); c.stroke();
    }
    if (Array.isArray(d.iceBlocks)) {
      d.iceBlocks.forEach(ob => {
        const ox = ob.x * w, oy = ob.y * h, or = ob.r * radiusUnit;
        const iceImg = AssetLoader.getReady(ob.kind === '⛄' ? 'obs_snowman' : 'obs_ice_crystal');
        if (iceImg) {
          c.drawImage(iceImg, ox - or * 1.2, oy - or * 1.2, or * 2.4, or * 2.4);
        } else {
          c.fillStyle = 'rgba(224,242,254,0.75)'; c.strokeStyle = '#0284c7'; c.lineWidth = isMobile ? 2 : 3;
          c.beginPath(); c.arc(ox, oy, or, 0, Math.PI * 2); c.fill(); c.stroke();
          c.font = `${Math.max(10, Math.round(or * 1.25))}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(ob.kind || '🧊', ox, oy);
        }
      });
    }
  }

  if (sid === 4 && Array.isArray(d.bombs)) {
    d.bombs.forEach(bm => {
      const bx = bm.x * w, by = bm.y * h, br = bm.r * radiusUnit;
      if (!bm.exploded) {
        c.fillStyle = 'rgba(239,68,68,0.24)'; c.strokeStyle = '#ef4444'; c.lineWidth = isMobile ? 2 : 3;
        c.beginPath(); c.arc(bx, by, br, 0, Math.PI * 2); c.fill(); c.stroke();
        const prog = Math.max(0.1, (bm.fuse || 0.5) / 1.35);
        c.strokeStyle = '#fef08a'; c.lineWidth = isMobile ? 1.5 : 2.5;
        c.beginPath(); c.arc(bx, by, br * prog, 0, Math.PI * 2); c.stroke();
        const dropY = by - prog * (h * 0.20);
        const bombImg = AssetLoader.getReady('obs_bomb');
        if (bombImg) {
          const bsz = Math.max(20, br * 1.35);
          c.drawImage(bombImg, bx - bsz / 2, dropY - bsz / 2, bsz, bsz);
        } else {
          c.font = `${isMobile ? 14 : 26}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('💣', bx, dropY);
        }
      } else {
        const expImg = AssetLoader.getReady('obs_explosion');
        if (expImg) {
          c.save();
          c.globalAlpha = Math.min(1, (bm.boomLife || 0.2) * 2.2);
          c.drawImage(expImg, bx - br * 1.6, by - br * 1.6, br * 3.2, br * 3.2);
          c.restore();
        } else {
          c.fillStyle = `rgba(249,115,22,${Math.min(1, (bm.boomLife || 0.2) * 1.5)})`;
          c.beginPath(); c.arc(bx, by, br * 1.35, 0, Math.PI * 2); c.fill();
          c.font = `${isMobile ? 18 : 34}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('💥', bx, by);
        }
      }
    });
  }

  if (sid === 5 && Array.isArray(d.conveyors)) {
    // Stage 5: Alternating Conveyor Belts with moving chevron arrows + Spinning Brass Gears
    d.conveyors.forEach(cv => {
      const cy = cv.y * h, ch = cv.h * h, bx = w * 0.175, bw = w * 0.65;
      const fwd = cv.vx > 0;
      c.save();
      c.fillStyle = fwd ? 'rgba(16, 185, 129, 0.24)' : 'rgba(244, 63, 94, 0.22)';
      c.strokeStyle = fwd ? 'rgba(52, 211, 153, 0.70)' : 'rgba(251, 113, 133, 0.70)';
      c.lineWidth = isMobile ? 1.5 : 2.2;
      c.fillRect(bx, cy + 2, bw, ch - 4);
      c.strokeRect(bx, cy + 2, bw, ch - 4);
      // Animated chevrons showing conveyor push direction
      const step = isMobile ? 28 : 44;
      const shift = ((t * (fwd ? 65 : -65)) % step + step) % step;
      c.strokeStyle = fwd ? 'rgba(167, 243, 208, 0.75)' : 'rgba(254, 205, 211, 0.75)';
      c.lineWidth = isMobile ? 2 : 3;
      const midY = cy + ch / 2;
      const dir = fwd ? 1 : -1;
      for (let x = bx + shift; x < bx + bw - 8; x += step) {
        c.beginPath();
        c.moveTo(x - 6 * dir, midY - 7);
        c.lineTo(x + 4 * dir, midY);
        c.lineTo(x - 6 * dir, midY + 7);
        c.stroke();
      }
      c.restore();
    });
    if (Array.isArray(d.gears)) {
      d.gears.forEach(g => {
        const gx = g.x * w, gy = g.y * h, gr = g.r * radiusUnit;
        c.save(); c.translate(gx, gy); c.rotate(g.rot || (t * 3));
        c.fillStyle = '#b45309'; c.strokeStyle = '#fde047'; c.lineWidth = isMobile ? 1.8 : 2.8;
        const teeth = 8;
        c.beginPath();
        for (let i = 0; i < teeth * 2; i++) {
          const ang = (i * Math.PI) / teeth;
          const rr = (i % 2 === 0) ? gr * 1.15 : gr * 0.78;
          if (i === 0) c.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
          else c.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        }
        c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#451a03'; c.beginPath(); c.arc(0, 0, gr * 0.34, 0, Math.PI * 2); c.fill();
        c.restore();
      });
    }
  }

  if (sid === 6 && Array.isArray(d.quicksands)) {
    // Stage 6: Swirling Quicksand Pits
    d.quicksands.forEach((qs, idx) => {
      const qx = qs.x * w, qy = qs.y * h, qr = qs.r * radiusUnit;
      c.save();
      const qg = c.createRadialGradient(qx, qy, qr * 0.1, qx, qy, qr);
      qg.addColorStop(0, 'rgba(120, 53, 15, 0.85)');
      qg.addColorStop(0.55, 'rgba(180, 83, 9, 0.56)');
      qg.addColorStop(1, 'rgba(217, 119, 6, 0)');
      c.fillStyle = qg;
      c.beginPath(); c.ellipse(qx, qy, qr * 1.05, qr * 0.72, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(254, 240, 138, 0.65)';
      c.lineWidth = isMobile ? 1.5 : 2.2;
      const rot = t * (idx % 2 === 0 ? 1.8 : -1.8);
      for (let ring = 0.4; ring <= 0.85; ring += 0.25) {
        c.beginPath();
        c.ellipse(qx, qy, qr * ring, qr * ring * 0.66, 0, rot, rot + Math.PI * 1.35);
        c.stroke();
      }
      c.restore();
    });
  }

  if (sid === 7 && Array.isArray(d.lasers)) {
    // Stage 7: Arcane Crystal Laser Barriers
    d.lasers.forEach(ls => {
      const lx = ls.x * w, ly1 = ls.y1 * h, ly2 = ls.y2 * h;
      c.save();
      // Top & bottom crystal emitters
      c.fillStyle = '#312e81'; c.strokeStyle = '#c084fc'; c.lineWidth = 2;
      c.beginPath(); c.arc(lx, ly1, isMobile ? 6 : 9, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.arc(lx, ly2, isMobile ? 6 : 9, 0, Math.PI * 2); c.fill(); c.stroke();
      if (ls.state === 'warn') {
        c.setLineDash([6, 6]);
        c.strokeStyle = 'rgba(253, 224, 71, 0.85)';
        c.lineWidth = isMobile ? 2 : 3;
        c.beginPath(); c.moveTo(lx, ly1); c.lineTo(lx, ly2); c.stroke();
        c.setLineDash([]);
      } else if (ls.state === 'on') {
        c.shadowColor = '#e879f9'; c.shadowBlur = 14;
        c.strokeStyle = 'rgba(232, 121, 249, 0.55)'; c.lineWidth = isMobile ? 10 : 16;
        c.beginPath(); c.moveTo(lx, ly1); c.lineTo(lx, ly2); c.stroke();
        c.strokeStyle = '#ffffff'; c.lineWidth = isMobile ? 3 : 5;
        c.beginPath(); c.moveTo(lx, ly1); c.lineTo(lx, ly2); c.stroke();
      }
      c.restore();
    });
  }

  drawFinishLineTo(c, w, h, 0.88, isMobile);
}

function drawDashForegroundTo(c, w, h, d, isMobile, t = 0, lowFx = false) {
  const sid = Number(d.stageId) || 1;
  if (sid === 2) {
    c.strokeStyle = d.windPhase === 'gust' ? 'rgba(224,242,254,0.92)' : 'rgba(224,242,254,0.28)';
    c.lineWidth = d.windPhase === 'gust' ? (isMobile ? 2 : 3.5) : 1.2;
    if (Array.isArray(d.windLines) && d.windLines.length) {
      d.windLines.forEach(wl => {
        c.beginPath(); c.moveTo(wl.x * w, wl.y * h); c.lineTo((wl.x + wl.len) * w, wl.y * h); c.stroke();
      });
    } else if (isMobile) {
      const spd = d.windPhase === 'gust' ? 1.5 : 0.3;
      const now = performance.now() / 1000;
      for (let i = 0; i < 14; i++) {
        const lx = 1 - ((now * spd + i * 0.19) % 1.15);
        const ly = 0.28 + ((i * 0.13) % 0.62);
        c.beginPath(); c.moveTo(lx * w, ly * h); c.lineTo((lx + 0.08) * w, ly * h); c.stroke();
      }
    }
  }
  if (sid === 4 && Array.isArray(d.boulders)) {
    const radiusUnit = Math.min(w, h * 1.75);
    d.boulders.forEach(b => {
      const bx = b.x * w, by = b.y * h, br = b.r * radiusUnit;
      c.save(); c.translate(bx, by); c.rotate(b.rot || 0);
      const bldImg = AssetLoader.getReady('obs_boulder');
      if (bldImg) {
        c.drawImage(bldImg, -br * 1.2, -br * 1.2, br * 2.4, br * 2.4);
      } else {
        c.fillStyle = '#78716c'; c.strokeStyle = '#e7e5e4'; c.lineWidth = isMobile ? 2 : 3;
        c.beginPath(); c.arc(0, 0, br, 0, Math.PI * 2); c.fill(); c.stroke();
        c.font = `${Math.max(10, Math.round(br * 1.3))}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('🪨', 0, 0);
      }
      c.restore();
    });
  }
  if (sid === 8 && Array.isArray(d.meteors)) {
    const radiusUnit = Math.min(w, h * 1.75);
    d.meteors.forEach(mt => {
      const mx = mt.x * w, my = mt.y * h, mr = mt.r * radiusUnit;
      c.save();
      // Glowing cosmic meteor tail
      c.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      c.lineWidth = mr * 1.3;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(mx, my);
      c.lineTo(mx - (mt.vx || -0.1) * w * 0.22, my - (mt.vy || 0.2) * h * 0.22);
      c.stroke();
      const mg = c.createRadialGradient(mx, my, mr * 0.15, mx, my, mr * 1.1);
      mg.addColorStop(0, '#fef08a');
      mg.addColorStop(0.5, '#38bdf8');
      mg.addColorStop(1, '#7c3aed');
      c.fillStyle = mg;
      c.beginPath(); c.arc(mx, my, mr, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.stroke();
      c.restore();
    });
  }
  drawDashAtmosphereTo(c, w, h, sid, d, t, isMobile, lowFx);
}

function drawDashAtmosphereTo(c, w, h, sid, d, t, isMobile, lowFx) {
  if (typeof HOST !== 'undefined' && HOST.reducedMotion) return;
  const count = lowFx ? 6 : (isMobile ? 10 : 16);
  c.save();
  if (sid === 1) {
    // Bridge: drifting golden sun-motes & forest leaves
    for (let i = 0; i < count; i++) {
      const lx = ((i * 0.137 + t * (0.04 + (i % 3) * 0.015)) % 1.1) - 0.05;
      const ly = 0.12 + ((i * 0.21 + Math.sin(t * 1.4 + i) * 0.06) % 0.78);
      c.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.52)' : 'rgba(134, 239, 172, 0.55)';
      c.beginPath();
      c.ellipse(lx * w, ly * h, isMobile ? 2.6 : 4, isMobile ? 1.5 : 2.2, t + i, 0, Math.PI * 2);
      c.fill();
    }
  } else if (sid === 2) {
    // Storm: slanted rain streaks & occasional distant lightning flash
    c.strokeStyle = 'rgba(186, 230, 253, 0.36)';
    c.lineWidth = 1.3;
    for (let i = 0; i < count + 4; i++) {
      const rx = 1.05 - ((t * 1.15 + i * 0.113) % 1.15);
      const ry = ((t * 1.65 + i * 0.173) % 1.05);
      c.beginPath(); c.moveTo(rx * w, ry * h); c.lineTo((rx - 0.025) * w, (ry + 0.055) * h); c.stroke();
    }
    const flash = Math.sin(t * 2.3) * Math.sin(t * 7.9);
    if (flash > 0.94) {
      c.fillStyle = 'rgba(224, 242, 254, 0.14)';
      c.fillRect(0, 0, w, h);
    }
  } else if (sid === 3) {
    // Ice Rink: drifting snowflakes & crisp ice sparkles
    for (let i = 0; i < count + 2; i++) {
      const sx = ((i * 0.171 + Math.sin(t * 1.1 + i) * 0.04) % 1 + 1) % 1;
      const sy = ((t * (0.14 + (i % 4) * 0.03) + i * 0.13) % 1);
      c.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.82)' : 'rgba(186,230,253,0.62)';
      c.beginPath(); c.arc(sx * w, sy * h, (i % 3 === 0 ? 3.0 : 1.9) * (isMobile ? 0.75 : 1), 0, Math.PI * 2); c.fill();
    }
  } else if (sid === 4) {
    // Volcano: rising glowing embers & warm lava rim glow
    const lg = c.createLinearGradient(0, h * 0.82, 0, h);
    lg.addColorStop(0, 'rgba(249, 115, 22, 0)');
    lg.addColorStop(1, 'rgba(239, 68, 68, 0.18)');
    c.fillStyle = lg; c.fillRect(0, h * 0.82, w, h * 0.18);
    for (let i = 0; i < count; i++) {
      const ex = ((i * 0.153 + Math.sin(t * 2.2 + i) * 0.03) % 1 + 1) % 1;
      const ey = 1 - ((t * (0.22 + (i % 3) * 0.07) + i * 0.19) % 1);
      const a = Math.sin(ey * Math.PI) * 0.85;
      c.fillStyle = i % 2 === 0 ? `rgba(251, 146, 60, ${a.toFixed(2)})` : `rgba(254, 240, 138, ${a.toFixed(2)})`;
      c.beginPath(); c.arc(ex * w, ey * h, isMobile ? 2.1 : 3.1, 0, Math.PI * 2); c.fill();
    }
  } else if (sid === 5) {
    // Factory: rising steam puffs & golden welding sparks
    for (let i = 0; i < count; i++) {
      const fx = ((i * 0.161) % 0.92) + 0.04;
      const fy = 1 - ((t * 0.18 + i * 0.23) % 0.85);
      const a = Math.sin(fy * Math.PI) * 0.42;
      if (i % 3 === 0) {
        c.fillStyle = `rgba(226, 232, 240, ${(a * 0.55).toFixed(2)})`;
        c.beginPath(); c.arc(fx * w, fy * h, isMobile ? 5 : 8, 0, Math.PI * 2); c.fill();
      } else {
        c.fillStyle = `rgba(250, 204, 21, ${(a * 1.5).toFixed(2)})`;
        c.beginPath(); c.arc(fx * w, fy * h, isMobile ? 1.8 : 2.6, 0, Math.PI * 2); c.fill();
      }
    }
  } else if (sid === 6) {
    // Desert: blowing golden sand grains & sun haze
    for (let i = 0; i < count; i++) {
      const dx = 1.05 - ((t * (0.38 + (i % 3) * 0.12) + i * 0.147) % 1.1);
      const dy = 0.22 + ((i * 0.19 + Math.sin(t * 2 + i) * 0.03) % 0.70);
      c.fillStyle = 'rgba(253, 224, 71, 0.45)';
      c.beginPath(); c.ellipse(dx * w, dy * h, isMobile ? 4 : 7, 1.4, -0.1, 0, Math.PI * 2); c.fill();
    }
  } else if (sid === 7) {
    // Laser Castle: neon cyan/magenta floating energy motes
    for (let i = 0; i < count; i++) {
      const cx = ((i * 0.181 + Math.cos(t + i) * 0.025) % 1 + 1) % 1;
      const cy = 0.15 + ((i * 0.13 + Math.sin(t * 1.8 + i) * 0.04) % 0.78);
      const pulse = 0.35 + Math.abs(Math.sin(t * 4 + i)) * 0.55;
      c.fillStyle = i % 2 === 0 ? `rgba(34, 211, 238, ${pulse.toFixed(2)})` : `rgba(244, 114, 182, ${pulse.toFixed(2)})`;
      c.beginPath(); c.arc(cx * w, cy * h, isMobile ? 2 : 3, 0, Math.PI * 2); c.fill();
    }
  } else if (sid === 8) {
    // Space: twinkling starfield & diagonal shooting star
    for (let i = 0; i < count; i++) {
      const sx = ((i * 0.173) % 0.96) + 0.02;
      const sy = ((i * 0.239) % 0.88) + 0.05;
      const tw = 0.25 + Math.abs(Math.sin(t * 3.1 + i * 1.7)) * 0.75;
      c.fillStyle = `rgba(255, 255, 255, ${tw.toFixed(2)})`;
      c.beginPath(); c.arc(sx * w, sy * h, (i % 4 === 0 ? 2.5 : 1.5), 0, Math.PI * 2); c.fill();
    }
    const stProg = (t * 0.42) % 1;
    if (stProg < 0.28) {
      const p = stProg / 0.28;
      const sx = (0.85 - p * 0.55) * w, sy = (0.08 + p * 0.28) * h;
      c.strokeStyle = `rgba(186, 230, 253, ${((1 - p) * 0.85).toFixed(2)})`;
      c.lineWidth = isMobile ? 1.6 : 2.4;
      c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + w * 0.07, sy - h * 0.035); c.stroke();
    }
  }
  c.restore();
}

function drawGiantMonsterTo(c, w, h, mx, my, a, t, isMobile) {
  const m = MONSTERS[a.monsterKey] || MONSTERS.cat;
  const mImg = AssetLoader.getReady('monster_' + m.id);
  const watching = a.active && a.phase === 'red';
  const warning = a.active && (a.phase === 'warn' || a.phase === 'fake');
  const bob = HOST.reducedMotion ? 0 : Math.sin(t * (watching ? 14 : 3.2)) * (isMobile ? 4 : 7);
  const shakeX = (!HOST.reducedMotion && warning) ? Math.sin(t * 45) * (isMobile ? 3 : 5) : 0;

  const sz = Math.min(w * 0.26, h * 0.62, isMobile ? 200 : 340);
  const padRight = isMobile ? 5 : 9;
  const safeMx = Math.min(mx, w - sz * 0.5 - padRight);
  const safeMy = Math.max(sz * 0.5 + 8, Math.min(my, h - sz * 0.5 - (isMobile ? 16 : 22)));

  c.save();
  c.translate(safeMx + shakeX, safeMy + bob);
  const auraR = sz * (watching ? 0.68 : 0.54);
  const rad = c.createRadialGradient(0, 0, auraR * 0.12, 0, 0, auraR);
  rad.addColorStop(0, watching ? 'rgba(255,59,92,0.68)' : (warning ? 'rgba(250,204,21,0.52)' : 'rgba(56,189,248,0.24)'));
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = rad; c.beginPath(); c.arc(0, 0, auraR, 0, Math.PI * 2); c.fill();

  // Phase 2 Enrage Form starts after 8 seconds elapsed
  const isPhase2 = Boolean(a.active && (a.enraged || (a.elapsed || 0) >= 8));
  const breathSpeed = watching ? (isPhase2 ? 16 : 12) : (isPhase2 ? 5.2 : 2.8);
  const breathY = HOST.reducedMotion ? 1 : (1 + Math.sin(t * breathSpeed) * (watching ? 0.05 : (isPhase2 ? 0.04 : 0.025)));
  const lungeScale = (watching ? 1.06 : (warning ? 1.03 : 1.0)) * (isPhase2 ? 1.06 : 1.0);

  if (isPhase2 && !HOST.reducedMotion) {
    const ep = 0.28 + Math.abs(Math.sin(t * 7.5)) * 0.25;
    const eg = c.createRadialGradient(0, 0, sz * 0.22, 0, 0, sz * 0.72);
    eg.addColorStop(0, `rgba(255, 59, 92, ${ep.toFixed(2)})`);
    eg.addColorStop(0.6, `rgba(249, 115, 22, ${(ep * 0.6).toFixed(2)})`);
    eg.addColorStop(1, 'rgba(249, 115, 22, 0)');
    c.fillStyle = eg;
    c.beginPath(); c.arc(0, 0, sz * 0.72, 0, Math.PI * 2); c.fill();
  }

  // Subtle warning charge ring before turning
  if (warning && !HOST.reducedMotion) {
    const wp = (t * 2.8) % 1;
    c.strokeStyle = `rgba(250, 204, 21, ${((1 - wp) * 0.75).toFixed(2)})`;
    c.lineWidth = isMobile ? 2.5 : 4;
    c.beginPath(); c.arc(0, 0, sz * (0.36 + wp * 0.30), 0, Math.PI * 2); c.stroke();
  }

  if (mImg) {
    c.save();
    c.scale(lungeScale, lungeScale * breathY);
    if (!watching && !warning) { c.globalAlpha = 0.86; c.scale(-1, 1); }
    c.drawImage(mImg, -sz / 2, -sz / 2, sz, sz);
    c.restore();
  } else {
    c.fillStyle = watching ? m.color : '#293252';
    c.strokeStyle = watching ? '#ffffff' : 'rgba(255,255,255,0.28)'; c.lineWidth = 3;
    c.beginPath(); c.arc(0, 0, sz * 0.34, 0, Math.PI * 2); c.fill(); c.stroke();
    c.font = `${Math.round(sz * 0.42)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(m.emoji, 0, 2);
  }

  if (watching) {
    drawBossRedAttackVfxTo(c, w, h, sz, a.monsterKey || 'cat', t, isMobile);
  }

  const nameY = Math.min(sz * 0.50 + 10, h - safeMy - 12);
  c.font = isMobile ? '800 10px Kanit, sans-serif' : '800 15px Kanit, sans-serif';
  c.textAlign = 'center';
  c.strokeStyle = 'rgba(0,0,0,0.92)'; c.lineWidth = isMobile ? 3 : 4;
  c.strokeText(m.name, 0, nameY);
  c.fillStyle = watching ? '#fecdd3' : '#ffffff';
  c.fillText(isPhase2 ? ('🔥 ' + m.name + ' (คลั่ง!)') : m.name, 0, nameY);
  c.restore();
}

function drawBossRedAttackVfxTo(c, w, h, sz, mk, t, isMobile) {
  const rm = Boolean(typeof HOST !== 'undefined' && HOST.reducedMotion);
  c.save();
  if (mk === 'dragon') {
    // Layered roaring flame breath cone + streaming fire embers
    const reach = w * 0.78;
    const spread = h * (0.20 + (rm ? 0 : Math.sin(t * 22) * 0.03));
    const fg = c.createLinearGradient(-sz * 0.22, 0, -reach, 0);
    fg.addColorStop(0, 'rgba(254, 240, 138, 0.88)');
    fg.addColorStop(0.28, 'rgba(249, 115, 22, 0.62)');
    fg.addColorStop(0.72, 'rgba(220, 38, 38, 0.32)');
    fg.addColorStop(1, 'rgba(220, 38, 38, 0)');
    c.fillStyle = fg;
    c.beginPath(); c.moveTo(-sz * 0.22, -sz * 0.03); c.lineTo(-reach, -spread); c.lineTo(-reach, spread); c.closePath(); c.fill();
    // Bright white-gold inner fire core
    c.fillStyle = 'rgba(255, 251, 235, 0.55)';
    c.beginPath(); c.moveTo(-sz * 0.22, -sz * 0.03); c.lineTo(-reach * 0.55, -spread * 0.38); c.lineTo(-reach * 0.55, spread * 0.38); c.closePath(); c.fill();
    if (!rm) {
      const cnt = isMobile ? 8 : 14;
      for (let i = 0; i < cnt; i++) {
        const p = ((t * 2.4 + i * 0.13) % 1);
        const ex = -sz * 0.22 - p * reach * 0.92;
        const ey = Math.sin(i * 2.7 + t * 14) * spread * p * 0.85;
        c.fillStyle = i % 2 === 0 ? `rgba(254, 240, 138, ${(1 - p).toFixed(2)})` : `rgba(249, 115, 22, ${(1 - p).toFixed(2)})`;
        c.beginPath(); c.arc(ex, ey, (1 - p * 0.5) * (isMobile ? 4 : 6.5), 0, Math.PI * 2); c.fill();
      }
    }
  } else if (mk === 'cat') {
    // Piercing twin crimson laser eyes + angry slash arcs
    const reach = w * 0.72;
    [-sz * 0.12, -sz * 0.02].forEach((ey, idx) => {
      const eg = c.createLinearGradient(-sz * 0.16, ey, -reach, ey);
      eg.addColorStop(0, 'rgba(255, 59, 92, 0.82)');
      eg.addColorStop(1, 'rgba(255, 59, 92, 0)');
      c.strokeStyle = eg;
      c.lineWidth = isMobile ? 3.5 : 6;
      c.beginPath(); c.moveTo(-sz * 0.16, ey); c.lineTo(-reach, ey + (idx === 0 ? -h * 0.14 : h * 0.14)); c.stroke();
    });
    if (!rm) {
      c.strokeStyle = 'rgba(254, 205, 211, 0.75)';
      c.lineWidth = isMobile ? 2 : 3.5;
      for (let k = -1; k <= 1; k++) {
        c.beginPath();
        c.arc(-sz * 0.42, k * sz * 0.14, sz * 0.24, Math.PI * 0.75, Math.PI * 1.25);
        c.stroke();
      }
    }
  } else if (mk === 'owl') {
    // Blazing golden-amber twin eye searchlight cones sweeping vertically
    const sway = rm ? 0 : Math.sin(t * 6.5) * h * 0.14;
    const reach = w * 0.74;
    const og = c.createLinearGradient(-sz * 0.18, -sz * 0.08, -reach, sway);
    og.addColorStop(0, 'rgba(253, 224, 71, 0.65)');
    og.addColorStop(0.5, 'rgba(245, 158, 11, 0.30)');
    og.addColorStop(1, 'rgba(245, 158, 11, 0)');
    c.fillStyle = og;
    c.beginPath();
    c.moveTo(-sz * 0.18, -sz * 0.10); c.lineTo(-reach, sway - h * 0.20); c.lineTo(-reach, sway + h * 0.20);
    c.closePath(); c.fill();
  } else if (mk === 'ghost') {
    // Eerie cyan-jade orbiting spectral wisps & chill wave
    const cnt = isMobile ? 5 : 8;
    for (let i = 0; i < cnt; i++) {
      const ang = t * 2.6 + (i * Math.PI * 2) / cnt;
      const wx = Math.cos(ang) * sz * 0.56;
      const wy = Math.sin(ang) * sz * 0.44;
      c.fillStyle = 'rgba(103, 232, 249, 0.72)';
      c.beginPath(); c.arc(wx, wy, isMobile ? 4 : 6.5, 0, Math.PI * 2); c.fill();
    }
  } else if (mk === 'witch') {
    // Swirling arcane frost hex ring + ice crystal glints
    c.strokeStyle = 'rgba(147, 197, 253, 0.78)';
    c.lineWidth = isMobile ? 2 : 3;
    c.save();
    c.rotate(rm ? 0 : t * 2.2);
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const r = sz * 0.56;
      if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath(); c.stroke();
    c.restore();
  } else if (mk === 'robot') {
    // Rotating cyan target reticle & electric sparks
    c.strokeStyle = 'rgba(34, 211, 238, 0.80)';
    c.lineWidth = isMobile ? 2 : 3;
    c.setLineDash([8, 6]);
    c.beginPath(); c.arc(0, 0, sz * 0.52, t * 3, t * 3 + Math.PI * 1.6); c.stroke();
    c.setLineDash([]);
  } else if (mk === 'octopus') {
    // Pulsing abyssal purple ring & floating ink droplets
    const cnt = isMobile ? 5 : 8;
    for (let i = 0; i < cnt; i++) {
      const ang = -t * 2.0 + (i * Math.PI * 2) / cnt;
      c.fillStyle = 'rgba(168, 85, 247, 0.65)';
      c.beginPath(); c.arc(Math.cos(ang) * sz * 0.54, Math.sin(ang) * sz * 0.46, isMobile ? 3.5 : 5.5, 0, Math.PI * 2); c.fill();
    }
  } else if (mk === 'cyclops') {
    // Blazing golden eye flare + ground slam dust
    const cg = c.createRadialGradient(-sz * 0.08, -sz * 0.16, 2, -sz * 0.08, -sz * 0.16, sz * 0.34);
    cg.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
    cg.addColorStop(0.5, 'rgba(234, 179, 8, 0.40)');
    cg.addColorStop(1, 'rgba(234, 179, 8, 0)');
    c.fillStyle = cg;
    c.beginPath(); c.arc(-sz * 0.08, -sz * 0.16, sz * 0.34, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function drawOctopusBeamTo(c, w, h, beamNormX, fillEnd = 'rgba(250,204,21,0.36)', strokeCol = 'rgba(250,204,21,0.9)', halfNorm = 0.085) {
  const bx = beamNormX * w, mx = w * 0.88, my = h * 0.52;
  const hw = w * halfNorm;
  c.save();
  const grad = c.createLinearGradient(mx, my, bx, my);
  grad.addColorStop(0, 'rgba(192,132,252,0.16)'); grad.addColorStop(1, fillEnd);
  c.fillStyle = grad;
  c.beginPath();
  c.moveTo(mx, my); c.lineTo(bx - hw, h * 0.24); c.lineTo(bx + hw, h * 0.24);
  c.lineTo(bx + hw, h); c.lineTo(bx - hw, h); c.closePath(); c.fill();
  c.strokeStyle = strokeCol; c.lineWidth = 2.5;
  c.strokeRect(bx - hw, h * 0.25, hw * 2, h * 0.73);
  c.restore();
}

function drawCharacterTo(c, w, h, p, scale, compact, mode, t, partyActive, highlightId, isMobile, leaderId = null, lowFx = false) {
  const av = MascotRegistry.getByAvatarId(p.avatarId);
  const bodyImg = MascotRegistry.getBodyImage(p.avatarId);
  const px = (p.x || 0.5) * w, py = (p.y || 0.5) * h;
  const jumpPx = (p.jumpZ || 0) * h * 0.45;
  const animPh = p.animPhase || 0;
  const isMoving = Math.hypot(p.vx || 0, p.vy || 0) > 0.08 || (mode === 'aeiou' && p.holding && p.alive) || (mode === 'dash' && Math.hypot(p.dashVx || 0, p.dashVy || 0) > 0.03) || (mode === 'relic_rush' && Boolean(p.relicDashing || (p.relicDashTimer || 0) > 0));
  const walkBob = isMoving ? Math.abs(Math.sin(animPh)) * 8 * scale : Math.sin(t * 3 + animPh) * 2.2 * scale;
  const walkTilt = isMoving ? Math.sin(animPh) * 0.09 : 0;
  const fallShrink = (p.fallingTimer || 0) > 0 ? Math.max(0.25, p.fallingTimer) : 1;
  const isMe = Boolean(highlightId && p.id === highlightId);

  c.save();
  c.translate(px, py);

  if ((p.fallingTimer || 0) <= 0) {
    if (isMe && isMobile) {
      const pulse = 1 + Math.sin(t * 7) * 0.14;
      c.strokeStyle = '#00e5ff';
      c.lineWidth = 3;
      c.beginPath(); c.ellipse(0, 12 * scale, 28 * scale * pulse, 11 * scale * pulse, 0, 0, Math.PI * 2); c.stroke();
    } else if (p.isHost) {
      c.strokeStyle = '#ffd43b';
      c.lineWidth = isMobile ? 2 : 3;
      c.beginPath(); c.ellipse(0, 12 * scale, 26 * scale, 10 * scale, 0, 0, Math.PI * 2); c.stroke();
    }
    if (mode === 'relic_rush') {
      const hasRare = (p.relicRare || 0) > 0;
      const carryCnt = (p.relicNormal || 0) + (p.relicRare || 0);
      const isDashing = Boolean(p.relicDashing || (p.relicDashTimer || 0) > 0);
      if (hasRare) {
        const glowR = (30 + Math.sin(t * 9) * 4) * scale;
        const rg = c.createRadialGradient(0, -10 * scale, 4, 0, -10 * scale, glowR * 1.35);
        rg.addColorStop(0, 'rgba(241, 197, 106, 0.55)');
        rg.addColorStop(1, 'rgba(241, 197, 106, 0)');
        c.fillStyle = rg;
        c.beginPath(); c.arc(0, -10 * scale, glowR * 1.35, 0, Math.PI * 2); c.fill();
      } else if (carryCnt > 0) {
        c.strokeStyle = 'rgba(98, 216, 232, 0.85)';
        c.lineWidth = 2.4;
        c.beginPath(); c.ellipse(0, 12 * scale, 27 * scale, 10 * scale, 0, 0, Math.PI * 2); c.stroke();
      }
      if (isDashing) {
        c.strokeStyle = '#62D8E8';
        c.lineWidth = 3;
        c.beginPath(); c.arc(0, -14 * scale, 32 * scale, 0, Math.PI * 2); c.stroke();
      }
    }
    if (!lowFx && !(typeof HOST !== 'undefined' && HOST.reducedMotion)) {
      // Running footstep dust puffs in Dash & AEIOU
      if (isMoving && (mode === 'dash' || mode === 'aeiou') && (p.jumpZ || 0) < 0.04) {
        const dir = (p.facing || 1) < 0 ? 1 : -1;
        for (let k = 0; k < 2; k++) {
          const dp = ((t * 5.5 + k * 0.5 + (p.avatarId || 0) * 0.17) % 1);
          c.fillStyle = `rgba(255, 255, 255, ${((1 - dp) * 0.38).toFixed(2)})`;
          c.beginPath();
          c.arc(dir * (10 + dp * 18) * scale, (10 - dp * 7) * scale, (3 + dp * 4.5) * scale, 0, Math.PI * 2);
          c.fill();
        }
      }
      // Dance beat ripple ring when hitting a directional pose or cheer
      if (mode === 'dance' && p.pose && p.pose !== 'idle' && p.pose !== 'fall') {
        const rp = (t * 4.5) % 1;
        c.strokeStyle = `rgba(253, 224, 71, ${((1 - rp) * 0.78).toFixed(2)})`;
        c.lineWidth = isMobile ? 2 : 3;
        c.beginPath();
        c.ellipse(0, 12 * scale, (22 + rp * 20) * scale, (8 + rp * 8) * scale, 0, 0, Math.PI * 2);
        c.stroke();
      }
      // 6 Troublemaker Racial Signature Trails (Oat/Mai/Praew/Ryu/Milk/Tee)
      const mkId = (av && av.mascotId) ? av.mascotId : '';
      if ((isMoving || p.pose === 'cheer' || mode === 'dance') && mkId >= 'char_047' && mkId <= 'char_052') {
        const raceCols = {
          char_047: 'rgba(74, 222, 128, 0.78)',  // Oat: emerald elf leaves
          char_048: 'rgba(192, 132, 252, 0.80)', // Mai: star-fox arcane sparkles
          char_049: 'rgba(224, 242, 254, 0.85)', // Praew: celestial feathers
          char_050: 'rgba(168, 85, 247, 0.80)',  // Ryu: shadow demon wisps
          char_051: 'rgba(254, 240, 138, 0.85)', // Milk: golden light motes
          char_052: 'rgba(251, 146, 60, 0.85)'   // Tee: dragon fire embers
        };
        const rc = raceCols[mkId];
        for (let k = 0; k < 2; k++) {
          const rp = ((t * 3.8 + k * 0.5) % 1);
          const rx = Math.sin(t * 6 + k * 3.1) * 18 * scale;
          const ry = (-6 - rp * 34) * scale;
          c.fillStyle = rc;
          c.globalAlpha = (1 - rp) * 0.85;
          c.beginPath();
          c.arc(rx, ry, (2.6 + (1 - rp) * 2.2) * scale, 0, Math.PI * 2);
          c.fill();
        }
        c.globalAlpha = 1;
      }
      // Subtle golden leader shimmer ring
      if (leaderId && p.id === leaderId && mode !== 'stage') {
        const lp = 1 + Math.sin(t * 6) * 0.08;
        c.strokeStyle = 'rgba(253, 224, 71, 0.75)';
        c.lineWidth = isMobile ? 1.8 : 2.6;
        c.beginPath(); c.ellipse(0, 12 * scale, 30 * scale * lp, 11.5 * scale * lp, 0, 0, Math.PI * 2); c.stroke();
      }
    }
    c.fillStyle = 'rgba(0,0,0,0.44)';
    c.beginPath(); c.ellipse(0, 12 * scale, 22 * scale, 8 * scale, 0, 0, Math.PI * 2); c.fill();
  }

  c.translate(0, -jumpPx - walkBob);
  c.scale(fallShrink, fallShrink);

  // Dynamic squash-and-stretch for lively character motion
  if (!lowFx && !(typeof HOST !== 'undefined' && HOST.reducedMotion) && p.alive && (p.fallingTimer || 0) <= 0) {
    if ((p.jumpZ || 0) > 0.04) {
      c.scale(0.92, 1.09);
    } else if (isMoving) {
      const sq = Math.sin(animPh * 2) * 0.05;
      c.scale(1 + sq, 1 - sq);
    }
  }

  if (!p.alive || (p.fallingTimer || 0) > 0) c.rotate(p.flyAngle || 0);
  else if (p.pose === 'fall' || (p.stunTimer || 0) > 0) c.rotate(Math.PI * 0.42);
  else if (p.pose === 'left') c.rotate(-0.26);
  else if (p.pose === 'right') c.rotate(0.26);
  else if (p.pose === 'up') c.translate(0, -12 * scale);
  else if (p.pose === 'down') c.scale(1.16, 0.80);
  else if (p.pose === 'cheer') c.rotate(Math.sin(t * 20) * 0.16);
  else c.rotate(walkTilt);

  if (bodyImg) {
    const modelScale = MascotRegistry.getScale(p.avatarId);
    const sprW = 68 * scale * modelScale;
    const sprH = 76 * scale * modelScale;
    c.save();
    const mascotKey = (av && av.mascotId) ? av.mascotId : (p.mascotId || '');
    const baseFacing = LEFT_FACING_AVATAR_IDS.has(mascotKey) ? -1 : 1;
    const wantFacing = (mode === 'aeiou' || mode === 'dance')
      ? 1
      : ((p.facing || 1) < 0 ? -1 : 1);
    if (baseFacing !== wantFacing) c.scale(-1, 1);
    c.drawImage(bodyImg, -sprW / 2, -sprH + 14 * scale, sprW, sprH);
    c.restore();
  } else {
    c.fillStyle = av.body; c.strokeStyle = '#ffffff'; c.lineWidth = 2;
    c.beginPath(); safeRoundRect(c, -14 * scale, -34 * scale, 28 * scale, 40 * scale, 12 * scale); c.fill(); c.stroke();
    c.font = `${Math.round(24 * scale)}px sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(av.emoji, 0, -18 * scale);
  }

  if (p.pose === 'fall' || (p.stunTimer || 0) > 0) {
    c.font = `${Math.round(16 * scale)}px sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('💫', 18 * scale, -58 * scale);
  }
  c.restore();

  if (p.alive || (px > -40 && px < w + 40 && py > -40 && py < h + 40)) {
    const modelScaleForLbl = bodyImg ? MascotRegistry.getScale(p.avatarId) : 1.0;
    const spriteTopOffset = (76 * modelScaleForLbl - 14) * scale;
    const labelOffset = spriteTopOffset + Math.max(12, 16 * scale);
    const labelY = Math.max(12, py - jumpPx - labelOffset);
    // v2.2: Clean character nameplate — show player name only (no accumulated score or coin/dot icon!)
    const labelText = String(p.name || '');
    const fontPx = isMobile ? 9.5 : (compact ? 10.5 : 12.5);
    c.font = `700 ${fontPx}px Kanit, sans-serif`;
    const tw = c.measureText(labelText).width;
    const padX = isMobile ? 5 : (compact ? 6 : 8);
    const bh = isMobile ? 15 : (compact ? 17 : 21);

    c.fillStyle = isMe && isMobile
      ? 'rgba(8, 145, 178, 0.94)'
      : (p.isHost ? 'rgba(180, 83, 9, 0.92)' : (p.isBot ? 'rgba(15, 18, 45, 0.80)' : 'rgba(124, 58, 237, 0.92)'));
    c.strokeStyle = isMe && isMobile
      ? '#67e8f9'
      : (p.isHost ? '#ffd43b' : (p.isBot ? 'rgba(255,255,255,0.26)' : '#00e5ff'));
    c.lineWidth = (p.isHost || (isMe && isMobile)) ? 1.5 : 1.1;
    c.beginPath();
    safeRoundRect(c, px - tw / 2 - padX, labelY - bh / 2, tw + padX * 2, bh, 999);
    c.fill(); c.stroke();

    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(labelText, px, labelY + 0.5);
    if (p.chatText && mode === 'stage') {
      drawChatBubbleTo(c, px, labelY - bh / 2, p.chatText, isMobile || compact);
    }
  }
}

function drawChatBubbleTo(c, px, topY, text, isMobile) {
  if (!text) return;
  c.save();
  c.font = isMobile ? '600 10.5px Sarabun, "Noto Sans Thai", sans-serif' : '700 14.5px Sarabun, "Noto Sans Thai", sans-serif';
  const maxW = isMobile ? 140 : 230;
  let disp = String(text);
  while (disp.length > 4 && c.measureText(disp).width > maxW) {
    disp = disp.slice(0, -2) + '…';
  }
  const tw = c.measureText(disp).width;
  const padX = isMobile ? 8 : 12;
  const bh = isMobile ? 20 : 28;
  const bw = tw + padX * 2;
  const bx = px - bw / 2;
  const by = topY - bh - (isMobile ? 12 : 16);

  // Soft shadow
  c.fillStyle = 'rgba(8, 12, 26, 0.36)';
  c.beginPath();
  safeRoundRect(c, bx + 1.5, by + 2.5, bw, bh, bh / 2);
  c.fill();

  // Warm parchment cream pill with bronze-gold border (super readable!)
  c.fillStyle = 'rgba(255, 250, 236, 0.96)';
  c.strokeStyle = '#C9923B';
  c.lineWidth = isMobile ? 1.5 : 2.2;
  c.beginPath();
  safeRoundRect(c, bx, by, bw, bh, bh / 2);
  c.fill();
  c.stroke();

  // Little tail pointer
  const tailY = by + bh - 1;
  c.fillStyle = 'rgba(255, 250, 236, 0.96)';
  c.beginPath();
  c.moveTo(px - 5, tailY);
  c.lineTo(px + 5, tailY);
  c.lineTo(px, tailY + (isMobile ? 5 : 7));
  c.closePath();
  c.fill();
  c.strokeStyle = '#C9923B';
  c.lineWidth = isMobile ? 1.2 : 1.8;
  c.beginPath();
  c.moveTo(px - 5, tailY);
  c.lineTo(px, tailY + (isMobile ? 5 : 7));
  c.lineTo(px + 5, tailY);
  c.stroke();

  c.fillStyle = '#1E1409';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(disp, px, by + bh / 2 + 0.5);
  c.restore();
}


function drawMobileLiveOverlays(c, w, h, world, isMobaMode = false) {
  if (world.mode === 'dance' && world.dance && world.dance.active && Array.isArray(world.dance.seq) && world.dance.seq.length) {
    const seq = world.dance.seq;
    const maxChip = seq.length >= 7 ? 35 : 38;
    const chipSz = Math.min(maxChip, Math.max(21, (w - 44) / (seq.length + 1.45)));
    const gap = Math.max(5, Math.min(9, Math.round(chipSz * 0.22)));
    const totalW = seq.length * chipSz + (seq.length - 1) * gap;
    const boxW = Math.min(w - 16, Math.max(totalW + 30, 224));
    const boxH = chipSz + 52;
    const bx = (w - boxW) / 2, by = isMobaMode ? 48 : 30;

    c.save();
    c.fillStyle = 'rgba(10, 15, 34, 0.84)';
    c.strokeStyle = 'rgba(255, 224, 130, 0.45)';
    c.lineWidth = 1.5;
    c.beginPath(); safeRoundRect(c, bx, by, boxW, boxH, 14); c.fill(); c.stroke();

    const startX = (w - totalW) / 2;
    const colors = { up: '#a855f7', down: '#ef4444', left: '#38bdf8', right: '#f59e0b' };
    const syms = { up: '▲', down: '▼', left: '◄', right: '►' };
    const prog = typeof world.localDanceProg === 'number' ? world.localDanceProg : -1;
    const resArr = Array.isArray(world.localDanceResults) ? world.localDanceResults : [];
    const isTimedOut = Boolean(world.localDanceFailed);
    const failIdx = typeof world.localDanceFailIdx === 'number' ? world.localDanceFailIdx : -1;
    const failAgeMs = world.localDanceFailAt ? Math.max(0, performance.now() - world.localDanceFailAt) : 999;
    const nowT = Number(world.time) || 0;

    seq.forEach((k, idx) => {
      const pressed = prog >= 0 && idx < prog;
      const isMiss = pressed && resArr[idx] === 'miss';
      const isDone = pressed && !isMiss;
      const isDimAfterMiss = isTimedOut && idx >= prog;
      const isNext = !isTimedOut && prog >= 0 && idx === prog;
      const isUpcoming = !isTimedOut && prog >= 0 && idx > prog;
      const shouldShake = isMiss && idx === failIdx;

      let shakeX = 0;
      if (shouldShake && !HOST.reducedMotion && failAgeMs < 280) {
        const decay = 1 - (failAgeMs / 280);
        shakeX = Math.sin(failAgeMs * 0.055) * 3.5 * decay;
      }

      const cx = startX + idx * (chipSz + gap) + shakeX;
      const cy = by + 6;
      const midX = cx + chipSz / 2;
      const midY = cy + chipSz / 2;
      const rad = chipSz / 2;
      const orbImg = AssetLoader.getReady('dance_orb_' + k);

      c.save();

      // 1) Pressed Correct -> Warm Soft Glow (non-glare)
      if (isDone) {
        const rg = c.createRadialGradient(midX, midY, rad * 0.2, midX, midY, rad * 1.48);
        rg.addColorStop(0, 'rgba(255, 228, 138, 0.56)');
        rg.addColorStop(0.65, 'rgba(255, 200, 88, 0.24)');
        rg.addColorStop(1, 'rgba(255, 200, 88, 0)');
        c.fillStyle = rg;
        c.beginPath(); c.arc(midX, midY, rad * 1.48, 0, Math.PI * 2); c.fill();
        c.shadowColor = 'rgba(255, 214, 102, 0.65)';
        c.shadowBlur = 11;
        c.globalAlpha = 1.0;
      } else if (isMiss) {
        // 2) Pressed Wrong -> Dimmed / Light Off
        c.globalAlpha = 0.34;
      } else if (isDimAfterMiss) {
        c.globalAlpha = 0.42;
      } else if (isNext) {
        // 3) Next Target -> Soft Target Ring
        const pulse = HOST.reducedMotion ? 1 : (1 + Math.sin(nowT * 7.5) * 0.05);
        c.save();
        c.strokeStyle = 'rgba(254, 240, 138, 0.88)';
        c.lineWidth = 2.2;
        c.shadowColor = 'rgba(254, 240, 138, 0.55)';
        c.shadowBlur = 8;
        c.beginPath(); c.arc(midX, midY, (rad + 2.5) * pulse, 0, Math.PI * 2); c.stroke();
        c.restore();
        c.globalAlpha = 1.0;
      } else if (isUpcoming) {
        c.globalAlpha = 0.72;
      }

      if (orbImg) {
        const sc = isNext ? 1.05 : 1.0;
        const dw = chipSz * sc;
        c.drawImage(orbImg, midX - dw / 2, midY - dw / 2, dw, dw);
      } else {
        c.fillStyle = colors[k] || '#64748b';
        c.beginPath(); c.arc(midX, midY, rad, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffffff';
        c.font = `800 ${Math.round(chipSz * 0.56)}px sans-serif`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(syms[k] || '?', midX, midY + 1);
      }

      // Warm soft veil on lit-up correct orb vs dark smoky veil on dimmed wrong orb
      if (isDone) {
        c.fillStyle = 'rgba(255, 242, 186, 0.22)';
        c.beginPath(); c.arc(midX, midY, rad, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(255, 232, 148, 0.90)';
        c.lineWidth = 1.8;
        c.beginPath(); c.arc(midX, midY, rad, 0, Math.PI * 2); c.stroke();
      } else if (isMiss) {
        c.globalAlpha = 1.0;
        c.fillStyle = 'rgba(8, 12, 26, 0.58)';
        c.beginPath(); c.arc(midX, midY, rad, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(148, 163, 184, 0.26)';
        c.lineWidth = 1.2;
        c.beginPath(); c.arc(midX, midY, rad, 0, Math.PI * 2); c.stroke();
      }
      c.restore();
    });

    // Audition Beat Timing Bar cleanly spaced below arrows (rounded clip, zero overflow!)
    const isPlayPhase = (world.dance.phase === 'play');
    const awaitBeat = Boolean(world.localDanceAwaitBeat) && isPlayPhase;
    const beatLocked = Boolean(world.localDanceBeatLocked);
    const beatGrade = String(world.localDanceBeatGrade || '');
    const barX = bx + 16, barW = boxW - 32, barY = by + chipSz + 16, barH = 12;
    const barRad = barH / 2;
    const targetFrac = Math.max(0.2, Math.min(0.88, Number(world.dance.beatTarget) || 0.78));
    const rawPos = (typeof world.localDanceBeatPos === 'number' && Number.isFinite(world.localDanceBeatPos))
      ? world.localDanceBeatPos : (Number(world.dance.beatPos) || 0);
    const beatPos = Math.max(0.02, Math.min(0.98, rawPos));

    // Rounded pill track with clipped inner zones
    c.save();
    c.beginPath(); safeRoundRect(c, barX, barY, barW, barH, barRad);
    c.fillStyle = awaitBeat ? 'rgba(34, 24, 8, 0.86)' : 'rgba(15, 23, 48, 0.82)';
    c.fill();
    c.save();
    c.clip();
    const tzCenter = barX + barW * targetFrac;
    // GOOD/GREAT green zone
    c.fillStyle = awaitBeat ? 'rgba(74, 222, 128, 0.50)' : 'rgba(56, 189, 248, 0.28)';
    c.fillRect(tzCenter - barW * 0.13, barY, barW * 0.26, barH);
    // PERFECT golden sweet spot
    c.fillStyle = awaitBeat ? 'rgba(254, 240, 138, 0.94)' : 'rgba(253, 224, 71, 0.58)';
    c.fillRect(tzCenter - barW * 0.055, barY, barW * 0.11, barH);
    c.restore();

    // Pill border
    c.beginPath(); safeRoundRect(c, barX, barY, barW, barH, barRad);
    c.strokeStyle = awaitBeat ? 'rgba(253, 224, 71, 0.92)' : 'rgba(148, 163, 184, 0.42)';
    c.lineWidth = awaitBeat ? 1.8 : 1.2;
    c.stroke();
    c.restore();

    // Gliding (or cleanly locked on tap) Beat Ball
    const ballX = barX + barW * beatPos;
    const ballStroke = beatLocked
      ? (beatGrade === 'PERFECT!' ? '#fde047' : (beatGrade === 'GREAT!' ? '#38bdf8' : (beatGrade === 'GOOD' ? '#4ade80' : '#f87171')))
      : (awaitBeat ? '#fde047' : '#38bdf8');
    c.save();
    c.shadowColor = ballStroke;
    c.shadowBlur = (awaitBeat || beatLocked) ? 12 : 6;
    c.fillStyle = '#ffffff';
    c.strokeStyle = ballStroke;
    c.lineWidth = 2.4;
    c.beginPath(); c.arc(ballX, barY + barH / 2, (awaitBeat || beatLocked) ? 7.2 : 5.6, 0, Math.PI * 2); c.fill(); c.stroke();
    c.restore();

    // Instant grade pill right inside/above bar after tap
    if (beatLocked && beatGrade) {
      c.save();
      c.font = '800 11px Kanit, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.strokeStyle = 'rgba(0,0,0,0.88)'; c.lineWidth = 3;
      const gCol = beatGrade === 'PERFECT!' ? '#fde047' : (beatGrade === 'GREAT!' ? '#38bdf8' : (beatGrade === 'GOOD' ? '#4ade80' : '#f87171'));
      c.strokeText(beatGrade, ballX, barY + barH / 2);
      c.fillStyle = gCol;
      c.fillText(beatGrade, ballX, barY + barH / 2);
      c.restore();
    }

    // Round timer thin rounded strip at bottom (cleanly empty during result pause)
    const timerY = by + boxH - 10;
    const frac = isPlayPhase ? Math.max(0, Math.min(1, Number(world.dance.timerFrac) || 0)) : 0;
    c.fillStyle = 'rgba(255,255,255,0.14)';
    c.beginPath(); safeRoundRect(c, barX, timerY, barW, 4, 2); c.fill();
    if (frac > 0.005) {
      c.fillStyle = isTimedOut ? 'rgba(148, 163, 184, 0.45)' : '#facc15';
      c.beginPath(); safeRoundRect(c, barX, timerY, Math.max(4, barW * frac), 4, 2); c.fill();
    }
    c.restore();
  }

  // Party Director overlay notice on mobile live stage (Countdown / Pause / Results)
  if (world.partyOverlayText) {
    c.save();
    c.fillStyle = 'rgba(8, 10, 28, 0.68)';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffd43b';
    c.font = '800 22px Kanit, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(world.partyOverlayText, w / 2, h / 2 - (world.partyOverlaySub ? 8 : 0));
    if (world.partyOverlaySub) {
      c.fillStyle = '#e0e7ff';
      c.font = '700 12px Kanit, sans-serif';
      c.fillText(world.partyOverlaySub, w / 2, h / 2 + 16);
    }
    c.restore();
  }
}

function drawRelicArenaBgTo(c, w, h, rel, t, isMobile) {
  const portals = Array.isArray(rel.portals) ? rel.portals : [];
  portals.forEach(pt => {
    const px = pt.x * w, py = pt.y * h;
    const pr = (pt.rad || 0.068) * Math.min(w, h * 1.55);
    const pulse = HOST.reducedMotion ? 1 : (1 + Math.sin(t * 4.5) * 0.08);
    c.save();
    const pg = c.createRadialGradient(px, py, pr * 0.1, px, py, pr * 1.25 * pulse);
    pg.addColorStop(0, 'rgba(114, 246, 255, 0.42)');
    pg.addColorStop(0.55, 'rgba(241, 197, 106, 0.24)');
    pg.addColorStop(1, 'rgba(43, 174, 154, 0)');
    c.fillStyle = pg;
    c.beginPath(); c.arc(px, py, pr * 1.25 * pulse, 0, Math.PI * 2); c.fill();

    c.strokeStyle = 'rgba(255, 224, 132, 0.92)';
    c.lineWidth = isMobile ? 2 : 3.2;
    c.beginPath(); c.arc(px, py, pr * 0.84, 0, Math.PI * 2); c.stroke();

    c.setLineDash([isMobile ? 5 : 8, isMobile ? 4 : 6]);
    c.strokeStyle = 'rgba(118, 242, 255, 0.9)';
    c.lineWidth = isMobile ? 1.6 : 2.4;
    c.beginPath(); c.arc(px, py, pr * 0.62, t * 1.4, t * 1.4 + Math.PI * 2); c.stroke();
    c.setLineDash([]);

    c.font = isMobile ? '800 10px Kanit, sans-serif' : '800 14px Kanit, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.strokeStyle = 'rgba(8, 13, 32, 0.92)'; c.lineWidth = isMobile ? 3 : 4.5;
    c.strokeText('✨ แท่นฝากแต้ม', px, py + pr * 1.06);
    c.fillStyle = '#FFE8A3';
    c.fillText('✨ แท่นฝากแต้ม', px, py + pr * 1.06);
    c.restore();
  });

  const sprNormal = AssetLoader.getReady('relic_crystal_normal');
  const sprRare = AssetLoader.getReady('relic_crystal_rare');
  const crystals = Array.isArray(rel.crystals) ? rel.crystals : [];
  crystals.forEach(cr => {
    const cx = cr.x * w, cy = cr.y * h;
    const isRare = cr.kind === 'rare';
    const bob = HOST.reducedMotion ? 0 : Math.sin(t * 5.2 + (cr.bobPhase || 0)) * (isMobile ? 3 : 5);
    const sz = isRare ? (isMobile ? 28 : 48) : (isMobile ? 22 : 36);
    c.save();
    c.translate(cx, cy + bob);
    if (cr.pickupDelay > 0) c.globalAlpha = 0.56;
    c.fillStyle = 'rgba(8, 13, 32, 0.36)';
    c.beginPath(); c.ellipse(0, sz * 0.56 - bob * 0.4, sz * 0.46, sz * 0.18, 0, 0, Math.PI * 2); c.fill();
    const cg = c.createRadialGradient(0, 0, 2, 0, 0, sz * 1.15);
    cg.addColorStop(0, isRare ? 'rgba(255, 224, 128, 0.65)' : 'rgba(98, 228, 245, 0.48)');
    cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = cg;
    c.beginPath(); c.arc(0, 0, sz * 1.15, 0, Math.PI * 2); c.fill();
    const spr = isRare ? sprRare : sprNormal;
    if (spr) {
      c.drawImage(spr, -sz * 0.68, -sz * 0.68, sz * 1.36, sz * 1.36);
    } else {
      c.beginPath();
      c.moveTo(0, -sz * 0.55); c.lineTo(sz * 0.42, 0); c.lineTo(0, sz * 0.55); c.lineTo(-sz * 0.42, 0);
      c.closePath();
      c.fillStyle = isRare ? '#F1C56A' : '#62D8E8';
      c.strokeStyle = isRare ? '#FFF7DB' : '#E0FBFF';
      c.lineWidth = isMobile ? 1.6 : 2.6;
      c.fill(); c.stroke();
    }
    if (isRare) {
      c.font = isMobile ? '800 9px Kanit, sans-serif' : '800 12px Kanit, sans-serif';
      c.textAlign = 'center';
      c.strokeStyle = 'rgba(18, 12, 6, 0.9)'; c.lineWidth = 3;
      c.strokeText('🌟 +250', 0, -sz * 0.68);
      c.fillStyle = '#FFE89E';
      c.fillText('🌟 +250', 0, -sz * 0.68);
    }
    c.restore();
  });
}

function drawRelicForegroundTo(c, w, h, rel, t, isMobile) {
  const sprGuard = AssetLoader.getReady('relic_guardian_orb');
  const guardians = Array.isArray(rel.guardians) ? rel.guardians : [];
  guardians.forEach((g, idx) => {
    const gx = g.x * w, gy = g.y * h;
    const gr = (g.r || 0.028) * Math.min(w, h * 1.65);
    const pulse = HOST.reducedMotion ? 1 : (1 + Math.sin(t * 7 + idx) * 0.1);
    const rot = HOST.reducedMotion ? 0 : (t * (idx % 2 === 0 ? 1.1 : -1.1));
    c.save();
    c.translate(gx, gy);
    const gg = c.createRadialGradient(0, 0, gr * 0.25, 0, 0, gr * 1.85 * pulse);
    gg.addColorStop(0, 'rgba(238, 76, 122, 0.55)');
    gg.addColorStop(1, 'rgba(238, 76, 122, 0)');
    c.fillStyle = gg;
    c.beginPath(); c.arc(0, 0, gr * 1.85 * pulse, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255, 134, 168, 0.72)';
    c.lineWidth = isMobile ? 1.6 : 2.4;
    c.setLineDash([5, 5]);
    c.beginPath(); c.arc(0, 0, gr * 1.25, rot, rot + Math.PI * 2); c.stroke();
    c.setLineDash([]);
    if (sprGuard) {
      const sz = gr * 2.55;
      c.drawImage(sprGuard, -sz * 0.5, -sz * 0.5, sz, sz);
    } else {
      c.fillStyle = '#532145'; c.strokeStyle = '#E86A72'; c.lineWidth = isMobile ? 2 : 3;
      c.beginPath(); c.arc(0, 0, gr, 0, Math.PI * 2); c.fill(); c.stroke();
      c.font = `${Math.max(12, Math.round(gr * 1.15))}px sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('🔮', 0, 1);
    }
    c.restore();
  });
}

function drawFairJudgmentBgTo(c, w, h, fair, t, isMobile) {
  const bg = AssetLoader.getReady('bg_fair_judgment');
  if (bg) {
    drawCoverImageTo(c, bg, 0, 0, w, h, 1);
    const vg = c.createRadialGradient(w * 0.5, h * 0.45, w * 0.14, w * 0.5, h * 0.5, w * 0.68);
    vg.addColorStop(0, 'rgba(8, 12, 32, 0.12)');
    vg.addColorStop(1, 'rgba(6, 10, 28, 0.58)');
    c.fillStyle = vg;
    c.fillRect(0, 0, w, h);
  } else {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0B1030'); g.addColorStop(0.5, '#191D4D'); g.addColorStop(1, '#090E24');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
  if (!HOST.reducedMotion) {
    c.save();
    for (let i = 0; i < 18; i++) {
      const px = (((i * 197.3 + t * 8 * (i % 2 === 0 ? 1 : -0.7)) % 100) + 100) % 100 / 100 * w;
      const py = (((i * 83.7 - t * 6) % 100) + 100) % 100 / 100 * h;
      const alpha = 0.25 + 0.3 * Math.sin(t * 2.4 + i);
      c.fillStyle = `rgba(255, 232, 158, ${alpha.toFixed(2)})`;
      c.beginPath(); c.arc(px, py, (i % 3 === 0 ? 2.6 : 1.5), 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  if (isMobile && fair && fair.active) {
    c.save();
    const bw = Math.min(w - 24, 300), bh = 30;
    c.fillStyle = 'rgba(10, 16, 40, 0.86)';
    c.strokeStyle = 'rgba(241, 197, 106, 0.78)';
    c.lineWidth = 1.5;
    c.beginPath(); safeRoundRect(c, (w - bw) / 2, h - bh - 34, bw, bh, 12); c.fill(); c.stroke();
    c.fillStyle = '#FFE8A3';
    c.font = '800 12px Kanit, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const msg = fair.phase === 'reveal'
      ? '✨ เฉลยข้อเท็จจริงครบทุกด้านบนจอใหญ่!'
      : `⚖️ ลงมติแล้ว ${fair.votedCount || 0}/${fair.totalVoters || 0} คน เหลือ ${fair.timer || 0} วิ`;
    c.fillText(msg, w * 0.5, h - bh / 2 - 34);
    c.restore();
  }
}


function drawTriviaArenaBgTo(c, w, h, tr, t, isMobile, fitNarrow = false) {
  if (fitNarrow) {
    const bg = AssetLoader.getReady('bg_trivia');
    if (bg) {
      c.save();
      c.beginPath(); safeRoundRect(c, 2, 2, w - 4, h - 4, 12); c.clip();
      drawCoverImageTo(c, bg, 0, 0, w, h, 0.96);
      c.restore();
    }
  }

  const q = tr && tr.question ? tr.question : null;
  const isReveal = Boolean(tr && tr.active && tr.phase === 'reveal' && q && q.answerIdx >= 0);

  if (isReveal) {
    for (let i = 0; i < 4; i++) {
      const qx = w * (0.04 + i * 0.23);
      const qw = w * 0.215;
      const qy = h * 0.52;
      const qh = h * 0.40;
      c.save();
      if (i === q.answerIdx) {
        const sg = c.createLinearGradient(qx + qw / 2, 0, qx + qw / 2, qy + qh);
        sg.addColorStop(0, 'rgba(253, 224, 71, 0.30)');
        sg.addColorStop(1, 'rgba(34, 197, 94, 0.22)');
        c.fillStyle = sg;
        c.strokeStyle = '#fde047';
        c.lineWidth = 3.5;
      } else {
        c.fillStyle = 'rgba(15, 23, 42, 0.50)';
        c.strokeStyle = 'rgba(239, 68, 68, 0.42)';
        c.lineWidth = 2;
      }
      c.beginPath(); safeRoundRect(c, qx, qy, qw, qh, 16); c.fill(); c.stroke();
      c.restore();
    }
  }
}

function drawVictoryConfettiTo(c, w, h, t, isMobile, lowFx) {
  if (typeof HOST !== 'undefined' && HOST.reducedMotion) return;
  const cnt = lowFx ? 12 : (isMobile ? 18 : 30);
  const cols = ['#fde047', '#38bdf8', '#f472b6', '#4ade80', '#fb923c', '#c084fc'];
  c.save();
  for (let i = 0; i < cnt; i++) {
    const cx = ((i * 0.137 + Math.sin(t * 1.8 + i) * 0.04) % 1 + 1) % 1;
    const cy = ((t * (0.18 + (i % 4) * 0.05) + i * 0.11) % 1.08) - 0.04;
    c.save();
    c.translate(cx * w, cy * h);
    c.rotate(t * (2.5 + (i % 3)) + i);
    c.fillStyle = cols[i % cols.length];
    c.globalAlpha = 0.85;
    const rw = isMobile ? 5 : 8, rh = isMobile ? 3 : 4.5;
    c.fillRect(-rw / 2, -rh / 2, rw, rh);
    c.restore();
  }
  c.restore();
}

function drawClimaxVignetteTo(c, w, h, world, mode, t, lowFx) {
  if (lowFx || (typeof HOST !== 'undefined' && HOST.reducedMotion)) return;
  let urgent = false;
  if (mode === 'dash' && world.dash && world.dash.active && world.dash.phase === 'running' && (world.dash.timer || 99) > 0 && world.dash.timer <= 10) urgent = true;
  else if (mode === 'aeiou' && world.aeiou && world.aeiou.active && (world.aeiou.totalTime || 99) > 0 && world.aeiou.totalTime <= 10) urgent = true;
  else if (mode === 'trivia' && world.trivia && world.trivia.active && world.trivia.phase === 'question' && (world.trivia.timer || 99) > 0 && world.trivia.timer <= 4) urgent = true;
  if (!urgent) return;
  const pulse = 0.10 + Math.abs(Math.sin(t * 6.5)) * 0.14;
  c.save();
  const vg = c.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.34, w * 0.5, h * 0.5, Math.max(w, h) * 0.68);
  vg.addColorStop(0, 'rgba(239, 68, 68, 0)');
  vg.addColorStop(1, `rgba(239, 68, 68, ${pulse.toFixed(3)})`);
  c.fillStyle = vg;
  c.fillRect(0, 0, w, h);
  c.restore();
}
