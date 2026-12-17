// ============================================================================
// Module: src/render/renderer.js
// Reusable HD Stage Renderer — Drives BOTH Host Big Screen & Real-Time Mobile View
// Supports: game scene backgrounds, 52 current character sprites, 8 AEIOU bosses, 8 Dash stages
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

// Shared 2x4 high-detail effect atlas. Each sprite is drawn as one image quad,
// avoiding per-particle gradients/shadows and keeping mobile fill-rate low.
const VFX_ATLAS_CELLS = Object.freeze({
  dust: [0, 0], fire: [1, 0], lightning: [0, 1], ice: [1, 1],
  arcane: [0, 2], water: [1, 2], rock: [0, 3], spark: [1, 3]
});

function drawVfxSprite(c, key, x, y, width, height, alpha = 1, rotation = 0) {
  const img = AssetLoader.getReady('fx_vfx_atlas');
  const cell = VFX_ATLAS_CELLS[key];
  if (!img || !cell || !c || !Number.isFinite(x) || !Number.isFinite(y)) return false;
  const a = Math.max(0, Math.min(1, Number(alpha)));
  const dw = Math.max(1, Math.abs(Number(width) || 0));
  const dh = Math.max(1, Math.abs(Number(height) || 0));
  if (a <= 0) return true;
  const cellW = img.naturalWidth / 2;
  const cellH = img.naturalHeight / 4;
  c.save();
  c.globalAlpha *= a;
  c.translate(x, y);
  if (Number.isFinite(rotation) && rotation) c.rotate(rotation);
  c.drawImage(img, cell[0] * cellW, cell[1] * cellH, cellW, cellH, -dw * 0.5, -dh * 0.5, dw, dh);
  c.restore();
  return true;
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
      // Keep an atmospheric full-screen fill, then redraw the same art inside
      // the actual playfield viewport. This prevents 16:9 artwork from being
      // cropped to a narrow portrait strip on phones while preserving the
      // existing wide-screen composition.
      const playfield = computePlayfieldViewport(w, h, 'dash');
      const insetViewport = playfield.x !== 0 || playfield.y !== 0 || playfield.w !== w || playfield.h !== h;
      drawCoverImageTo(c, bg, 0, 0, w, h, insetViewport ? 0.34 : 1);
      if (insetViewport) {
        drawCoverImageTo(c, bg, playfield.x, playfield.y, playfield.w, playfield.h, 1);
      }
      c.fillStyle = sid === 3 ? 'rgba(12, 34, 62, 0.14)' : 'rgba(8, 12, 26, 0.18)';
      c.fillRect(0, 0, w, h);
      // Lightweight multi-layer parallax drift follows the playable viewport.
      if (!(typeof HOST !== 'undefined' && HOST.reducedMotion)) {
        c.save();
        const drift = (t * 0.04) % 1;
        const px0 = playfield.x, py0 = playfield.y, pw = playfield.w, ph = playfield.h;
        c.fillStyle = sid === 4 ? 'rgba(251, 146, 60, 0.06)' : (sid === 8 ? 'rgba(129, 140, 248, 0.07)' : 'rgba(255, 255, 255, 0.045)');
        for (let k = 0; k < 3; k++) {
          const px = px0 + (((k * 0.42 - drift + 1) % 1.26 - 0.13) * pw);
          c.beginPath();
          c.ellipse(px, py0 + ph * (0.16 + k * 0.07), pw * 0.18, ph * 0.045, 0, 0, Math.PI * 2);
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
    if (mode === 'aeiou') drawAeiouFieldBgTo(c, vw, vh, world.aeiou || {}, t, isMobile, lowFx);
    else if (mode === 'dash') drawDashFieldBgTo(c, vw, vh, world.dash || {}, t, isMobile);
    else if (mode === 'relic_rush') drawRelicArenaBgTo(c, vw, vh, world.relic || {}, t, isMobile);
    else if (mode === 'trivia') drawTriviaArenaBgTo(c, vw, vh, world.trivia || {}, t, isMobile, w / Math.max(1, h) < 1.35, lowFx);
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

// The horizontal alpha bounds below were measured from the real source PNGs
// in assets/monsters/*.png (1024x1024 each). Transparent canvas padding is NOT
// treated as part of the boss. Bounds include visible tails, ears, wings and
// other protruding artwork. Use the larger side for both orientations because
// the idle animation flips the sprite horizontally.
const BOSS_SPRITE_ALPHA_BOUNDS = Object.freeze({
  cat: Object.freeze({ width: 1024, left: 30, right: 1006 }),
  cyclops: Object.freeze({ width: 1024, left: 96, right: 929 }),
  dragon: Object.freeze({ width: 1024, left: 70, right: 951 }),
  ghost: Object.freeze({ width: 1024, left: 144, right: 876 }),
  octopus: Object.freeze({ width: 1024, left: 68, right: 956 }),
  owl: Object.freeze({ width: 1024, left: 69, right: 954 }),
  robot: Object.freeze({ width: 1024, left: 105, right: 918 }),
  witch: Object.freeze({ width: 1024, left: 141, right: 882 })
});

function getBossSpriteHalfExtentRatio(monsterKey = 'cat') {
  const bounds = BOSS_SPRITE_ALPHA_BOUNDS[monsterKey] || BOSS_SPRITE_ALPHA_BOUNDS.cat;
  const center = bounds.width / 2;
  return Math.max(center - bounds.left, bounds.right - center) / bounds.width;
}

// One alpha-measured AEIOU boss layout shared by Host Web, Android WebView and User Join.
// The boss is placed after the checker marker using the visible artwork bounds,
// not the transparent 1024x1024 canvas and not the decorative aura.
const AEIOU_BOSS_LAYOUT = Object.freeze({
  finishLineX: 0.76,
  widthRatio: 0.25,
  heightRatio: 0.48,
  maxSizePx: 350,
  finishGapMinPx: 16,
  finishGapWidthRatio: 0.015,
  minViewportEdgePx: 12,
  finishLineHalfWidthMobile: 5,
  finishLineHalfWidthDesktop: 8,
  maxLungeScale: 1.06 * 1.06
});

function getAeiouBossMotionAllowance(isMobile) {
  // Worst-case warning shake + AEIOU camera shake + rasterization allowance.
  return (isMobile ? 3 : 5) + (isMobile ? 2.2 : 4) + 2;
}

function getGiantMonsterSize(w, h, isMobile = false, monsterKey = 'cat') {
  const finishEdge = AEIOU_BOSS_LAYOUT.finishLineX * w
    + (isMobile ? AEIOU_BOSS_LAYOUT.finishLineHalfWidthMobile : AEIOU_BOSS_LAYOUT.finishLineHalfWidthDesktop);
  const clearGap = Math.max(AEIOU_BOSS_LAYOUT.finishGapMinPx, w * AEIOU_BOSS_LAYOUT.finishGapWidthRatio);
  const motion = getAeiouBossMotionAllowance(isMobile);
  const minEdge = AEIOU_BOSS_LAYOUT.minViewportEdgePx;
  const spriteHalfExtentRatio = getBossSpriteHalfExtentRatio(monsterKey);
  // Fit the measured visible alpha bounds on BOTH sides at peak lunge. The
  // reserved margins account separately for the finish-side anchor and the
  // worst-case horizontal warning/camera movement toward the right edge.
  const postFinishSpace = w - finishEdge - clearGap - (motion * 2) - minEdge;
  const visibleWidthScale = 2 * spriteHalfExtentRatio * AEIOU_BOSS_LAYOUT.maxLungeScale;
  const maxSizeThatFits = Math.max(1, postFinishSpace / visibleWidthScale);
  const requested = Math.min(w * AEIOU_BOSS_LAYOUT.widthRatio, h * AEIOU_BOSS_LAYOUT.heightRatio, AEIOU_BOSS_LAYOUT.maxSizePx);
  return Math.max(1, Math.min(requested, maxSizeThatFits));
}

function getAeiouBossLayout(w, h, isMobile = false, monsterKey = 'cat') {
  const spriteHalfExtentRatio = getBossSpriteHalfExtentRatio(monsterKey);
  const size = getGiantMonsterSize(w, h, isMobile, monsterKey);
  const finishEdge = AEIOU_BOSS_LAYOUT.finishLineX * w
    + (isMobile ? AEIOU_BOSS_LAYOUT.finishLineHalfWidthMobile : AEIOU_BOSS_LAYOUT.finishLineHalfWidthDesktop);
  const clearGap = Math.max(AEIOU_BOSS_LAYOUT.finishGapMinPx, w * AEIOU_BOSS_LAYOUT.finishGapWidthRatio);
  const motion = getAeiouBossMotionAllowance(isMobile);
  const spriteHalfExtent = size * spriteHalfExtentRatio * AEIOU_BOSS_LAYOUT.maxLungeScale;
  // Anchor from the actual alpha silhouette edge (including tail/protrusions).
  const centerX = finishEdge + clearGap + motion + spriteHalfExtent;
  return Object.freeze({ size, centerX, finishX: finishEdge, clearGap, motion, spriteHalfExtent, spriteHalfExtentRatio });
}

function drawAeiouFieldBgTo(c, w, h, a, t, isMobile, lowFx = false) {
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

  // Anchor the complete boss visual envelope, including aura/runes and movement.
  // Host Web, Android WebView and User Join all call this exact layout function.
  const bossLayout = getAeiouBossLayout(w, h, isMobile, a.monsterKey || 'cat');
  drawGiantMonsterTo(c, w, h, bossLayout.centerX, h * 0.54, a, t, isMobile, lowFx, bossLayout.size);
  // Draw the checker marker last so it always remains readable above VFX.
  drawFinishLineTo(c, w, h, AEIOU_BOSS_LAYOUT.finishLineX, isMobile);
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
        const life = Math.max(0, Math.min(1, (bm.boomLife || 0) / 0.45));
        const blastSize = br * (4.25 + (1 - life) * 0.45);
        const blastAlpha = Math.min(1, life * 1.18);
        const smokeDrawn = drawVfxSprite(c, 'dust', bx, by + br * 0.12, blastSize * 1.12, blastSize * 0.82, blastAlpha * 0.52, 0);
        const fireDrawn = drawVfxSprite(c, 'fire', bx, by, blastSize, blastSize * 0.90, blastAlpha, 0);
        // Expanding pressure ring and a few deterministic rock splinters reinforce impact without gameplay particles.
        const impactReducedMotion = Boolean(typeof HOST !== 'undefined' && HOST.reducedMotion);
        const impactProgress = impactReducedMotion ? 0.5 : (1 - life);
        c.save();
        c.globalAlpha = blastAlpha * 0.76;
        c.strokeStyle = 'rgba(255,226,150,0.92)'; c.lineWidth = isMobile ? 1.6 : 2.8;
        c.beginPath(); c.ellipse(bx, by + br * 0.20, br * (1.15 + impactProgress * 4.1), br * (0.28 + impactProgress * 0.85), 0, 0, Math.PI * 2); c.stroke();
        if (!lowFx && !impactReducedMotion) {
          const shards = isMobile ? 4 : 7;
          for (let si = 0; si < shards; si++) {
            const ang = (si * Math.PI * 2 / shards) + 0.4;
            const dist = br * (1.0 + impactProgress * 2.7);
            const sx = bx + Math.cos(ang) * dist, sy = by + Math.sin(ang) * dist * 0.58;
            c.fillStyle = si % 2 ? 'rgba(120,53,15,0.78)' : 'rgba(253,186,116,0.88)';
            c.beginPath(); c.moveTo(sx, sy - 3); c.lineTo(sx + 4, sy + 1); c.lineTo(sx - 2, sy + 4); c.closePath(); c.fill();
          }
        }
        c.restore();
        if (!fireDrawn) {
          c.fillStyle = `rgba(249,115,22,${Math.min(1, (bm.boomLife || 0.2) * 1.5)})`;
          c.beginPath(); c.arc(bx, by, br * 1.35, 0, Math.PI * 2); c.fill();
        } else if (!smokeDrawn && !lowFx) {
          c.fillStyle = `rgba(148, 163, 184, ${blastAlpha * 0.24})`;
          c.beginPath(); c.ellipse(bx, by + br * 0.35, br * 2.0, br * 0.8, 0, 0, Math.PI * 2); c.fill();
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
  drawDashFinalRushTo(c, w, h, d, t, isMobile, lowFx);
}

// Cosmetic finale streaks only: they never alter Dash movement, hitboxes or timing.
function drawDashFinalRushTo(c, w, h, d, t, isMobile, lowFx) {
  if (!d || !d.active || d.phase !== 'play' || !(d.timer > 0 && d.timer <= 10)) return;
  if (typeof HOST !== 'undefined' && HOST.reducedMotion) return;
  const urgency = Math.max(0, Math.min(1, (10 - d.timer) / 10));
  const count = lowFx ? 4 : (isMobile ? 6 : 10);
  const alpha = 0.10 + urgency * 0.20;
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const lane = Math.floor(i / 2);
    const travel = (t * (0.28 + urgency * 0.9) + lane * 0.173) % 1;
    const y = (0.12 + ((lane * 0.217 + travel * 0.62) % 0.76)) * h;
    const x0 = side > 0 ? w * (0.03 + travel * 0.12) : w * (0.97 - travel * 0.12);
    const len = w * (0.025 + urgency * 0.045);
    c.strokeStyle = i % 3 === 0
      ? `rgba(255, 224, 130, ${alpha.toFixed(3)})`
      : `rgba(125, 211, 252, ${(alpha * 0.82).toFixed(3)})`;
    c.lineWidth = isMobile ? 1.1 : 1.8;
    c.beginPath();
    c.moveTo(x0, y);
    c.lineTo(x0 + side * len, y - h * 0.012);
    c.stroke();
  }
  c.restore();
}

function drawDashAtmosphereTo(c, w, h, sid, d, t, isMobile, lowFx) {
  if (typeof HOST !== 'undefined' && HOST.reducedMotion) return;
  const count = lowFx ? 4 : (isMobile ? 7 : 12);
  const compact = Boolean(lowFx || isMobile);
  c.save();

  if (sid === 1) {
    // Rotten bridge: forest motes, leaf silhouettes and warm shafts through mist.
    const haze = c.createLinearGradient(0, h * 0.40, 0, h * 0.92);
    haze.addColorStop(0, 'rgba(253,230,138,0)'); haze.addColorStop(1, 'rgba(16,70,48,0.15)');
    c.fillStyle = haze; c.fillRect(0, h * 0.40, w, h * 0.52);
    for (let i = 0; i < count; i++) {
      const p = (t * (0.045 + (i % 3) * 0.018) + i * 0.137) % 1.1;
      const x = (p - 0.05) * w;
      const y = (0.12 + ((i * 0.21 + Math.sin(t * 1.2 + i) * 0.055) % 0.78)) * h;
      c.fillStyle = i % 2 === 0 ? 'rgba(254,240,138,0.58)' : 'rgba(134,239,172,0.60)';
      c.beginPath(); c.ellipse(x, y, compact ? 2.8 : 4.5, compact ? 1.6 : 2.6, t * 0.8 + i, 0, Math.PI * 2); c.fill();
      if (i % 3 === 0) {
        c.save(); c.translate(x - w * 0.025, y + h * 0.018); c.rotate(Math.sin(t + i) * 0.6);
        c.fillStyle = 'rgba(74,124,65,0.50)'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(8, -6, 15, 0); c.quadraticCurveTo(8, 7, 0, 0); c.fill(); c.restore();
      }
    }
  } else if (sid === 2) {
    // Storm: layered slant rain, horizontal gust ribbons and brief branching lightning.
    for (let i = 0; i < count + 4; i++) {
      const depth = (i % 3) + 1;
      const rx = 1.05 - ((t * (0.85 + depth * 0.22) + i * 0.113) % 1.15);
      const ry = ((t * (1.25 + depth * 0.24) + i * 0.173) % 1.05);
      c.strokeStyle = depth === 3 ? 'rgba(224,242,254,0.46)' : 'rgba(186,230,253,0.24)';
      c.lineWidth = depth === 3 ? 1.6 : 1;
      c.beginPath(); c.moveTo(rx * w, ry * h); c.lineTo((rx - 0.035 * depth) * w, (ry + 0.065 * depth) * h); c.stroke();
    }
    const gust = (t * 0.34) % 1;
    for (let i = 0; i < (compact ? 2 : 4); i++) {
      const y = (0.30 + i * 0.17 + Math.sin(t * 2 + i) * 0.025) * h;
      c.strokeStyle = `rgba(191,219,254,${(0.08 + Math.abs(Math.sin(t * 4 + i)) * 0.10).toFixed(2)})`;
      c.lineWidth = compact ? 2 : 3.5; c.beginPath(); c.moveTo((gust - 0.2) * w, y); c.bezierCurveTo((gust + 0.08) * w, y - 8, (gust + 0.22) * w, y + 9, (gust + 0.46) * w, y - 3); c.stroke();
    }
    const flash = Math.pow(Math.max(0, Math.sin(t * 1.13 + 0.7)), 24);
    if (flash > 0.015) {
      c.globalAlpha = flash * 0.34; c.fillStyle = '#dbeafe'; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
      c.strokeStyle = `rgba(224,242,254,${(flash * 0.95).toFixed(2)})`; c.lineWidth = compact ? 1.6 : 2.4;
      const lx = w * (0.22 + 0.52 * (0.5 + 0.5 * Math.sin(t * 0.37)));
      c.beginPath(); c.moveTo(lx, h * 0.02); c.lineTo(lx - w * 0.035, h * 0.13); c.lineTo(lx + w * 0.012, h * 0.19); c.lineTo(lx - w * 0.052, h * 0.31); c.stroke();
      c.beginPath(); c.moveTo(lx - w * 0.035, h * 0.13); c.lineTo(lx - w * 0.09, h * 0.20); c.stroke();
    }
  } else if (sid === 3) {
    // Ice rink: frost haze, drifting snow and sharp crystalline glints.
    const frost = c.createLinearGradient(0, h * 0.20, 0, h);
    frost.addColorStop(0, 'rgba(224,242,254,0)'); frost.addColorStop(0.72, 'rgba(224,242,254,0.08)'); frost.addColorStop(1, 'rgba(255,255,255,0.19)');
    c.fillStyle = frost; c.fillRect(0, h * 0.20, w, h * 0.80);
    for (let i = 0; i < count + 2; i++) {
      const x = ((i * 0.171 + Math.sin(t * 1.1 + i) * 0.035) % 1 + 1) % 1;
      const y = ((t * (0.12 + (i % 4) * 0.026) + i * 0.13) % 1);
      const r = (i % 3 === 0 ? 2.7 : 1.7) * (compact ? 0.78 : 1);
      c.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.88)' : 'rgba(186,230,253,0.68)';
      c.beginPath(); c.arc(x * w, y * h, r, 0, Math.PI * 2); c.fill();
      if (i % 4 === 0) {
        c.strokeStyle = 'rgba(255,255,255,0.54)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(x * w - r * 2.4, y * h); c.lineTo(x * w + r * 2.4, y * h); c.moveTo(x * w, y * h - r * 2.4); c.lineTo(x * w, y * h + r * 2.4); c.stroke();
      }
    }
  } else if (sid === 4) {
    // Volcano field: rising ember layers, glowing lava horizon and slow heat shimmer.
    const lava = c.createLinearGradient(0, h * 0.72, 0, h);
    lava.addColorStop(0, 'rgba(249,115,22,0)'); lava.addColorStop(0.65, 'rgba(239,68,68,0.08)'); lava.addColorStop(1, 'rgba(251,146,60,0.25)');
    c.fillStyle = lava; c.fillRect(0, h * 0.72, w, h * 0.28);
    for (let band = 0; band < (compact ? 2 : 4); band++) {
      const yy = h * (0.73 + band * 0.055 + Math.sin(t * 1.3 + band) * 0.006);
      c.strokeStyle = `rgba(251,146,60,${(0.08 + 0.04 * Math.sin(t * 2 + band)).toFixed(2)})`; c.lineWidth = compact ? 1.5 : 2.5;
      c.beginPath(); c.moveTo(0, yy); c.bezierCurveTo(w * 0.25, yy - 5, w * 0.58, yy + 6, w, yy - 3); c.stroke();
    }
    for (let i = 0; i < count + 2; i++) {
      const x = ((i * 0.153 + Math.sin(t * 2.2 + i) * 0.03) % 1 + 1) % 1;
      const y = 1 - ((t * (0.19 + (i % 3) * 0.065) + i * 0.19) % 1);
      const a = Math.sin(y * Math.PI) * 0.88;
      c.fillStyle = i % 2 === 0 ? `rgba(251,146,60,${a.toFixed(2)})` : `rgba(254,240,138,${a.toFixed(2)})`;
      c.beginPath(); c.arc(x * w, y * h, compact ? 1.8 : 2.8, 0, Math.PI * 2); c.fill();
    }
  } else if (sid === 5) {
    // Factory: layered exhaust, welding streaks and warning beacons at the edge of the track.
    for (let i = 0; i < count; i++) {
      const x = ((i * 0.161) % 0.92) + 0.04;
      const y = 1 - ((t * 0.16 + i * 0.23) % 0.85);
      const a = Math.sin(y * Math.PI) * 0.38;
      if (i % 3 === 0) {
        c.fillStyle = `rgba(226,232,240,${(a * 0.52).toFixed(2)})`;
        c.beginPath(); c.ellipse(x * w, y * h, compact ? 5 : 9, compact ? 3.5 : 6.5, 0, 0, Math.PI * 2); c.fill();
      } else {
        const sx = x * w, sy = y * h;
        c.strokeStyle = `rgba(250,204,21,${(a * 1.65).toFixed(2)})`; c.lineWidth = compact ? 1.3 : 2;
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - w * 0.012, sy - h * 0.023); c.stroke();
      }
    }
    const beacon = 0.30 + Math.abs(Math.sin(t * 3.4)) * 0.52;
    for (let side = 0; side < 2; side++) {
      const x = side ? w * 0.94 : w * 0.06, y = h * 0.18;
      const glow = c.createRadialGradient(x, y, 1, x, y, compact ? 13 : 21);
      glow.addColorStop(0, `rgba(251,191,36,${beacon.toFixed(2)})`); glow.addColorStop(1, 'rgba(251,191,36,0)');
      c.fillStyle = glow; c.beginPath(); c.arc(x, y, compact ? 13 : 21, 0, Math.PI * 2); c.fill();
    }
  } else if (sid === 6) {
    // Quicksand desert: dense crosswind grains, low dust curtains and wavering heat bands.
    const haze = c.createLinearGradient(0, h * 0.35, 0, h * 0.90);
    haze.addColorStop(0, 'rgba(253,224,71,0)'); haze.addColorStop(0.55, 'rgba(245,158,11,0.065)'); haze.addColorStop(1, 'rgba(120,53,15,0.10)');
    c.fillStyle = haze; c.fillRect(0, h * 0.35, w, h * 0.55);
    for (let i = 0; i < count + 3; i++) {
      const x = 1.08 - ((t * (0.32 + (i % 3) * 0.11) + i * 0.147) % 1.16);
      const y = 0.22 + ((i * 0.19 + Math.sin(t * 1.8 + i) * 0.035) % 0.70);
      c.strokeStyle = i % 3 === 0 ? 'rgba(255,237,170,0.50)' : 'rgba(253,186,116,0.34)';
      c.lineWidth = compact ? 1.2 : 1.9; c.beginPath(); c.moveTo(x * w, y * h); c.lineTo((x - 0.018) * w, y * h - 1.5); c.stroke();
    }
    for (let i = 0; i < (compact ? 1 : 2); i++) {
      const x = ((t * 0.035 + i * 0.57) % 1) * w, y = h * (0.58 + i * 0.14);
      c.strokeStyle = 'rgba(245,158,11,0.17)'; c.lineWidth = compact ? 1.5 : 2.5;
      c.beginPath(); c.ellipse(x, y, w * 0.035, h * 0.07, Math.sin(t + i) * 0.3, 0, Math.PI * 2); c.stroke();
    }
  } else if (sid === 7) {
    // Laser castle: charged runic motes, refractive halos and soft energy columns (not hazards).
    for (let i = 0; i < count; i++) {
      const x = ((i * 0.181 + Math.cos(t + i) * 0.025) % 1 + 1) % 1;
      const y = 0.15 + ((i * 0.13 + Math.sin(t * 1.8 + i) * 0.04) % 0.78);
      const a = 0.30 + Math.abs(Math.sin(t * 3.8 + i)) * 0.62;
      c.fillStyle = i % 2 === 0 ? `rgba(34,211,238,${a.toFixed(2)})` : `rgba(244,114,182,${a.toFixed(2)})`;
      c.beginPath(); c.arc(x * w, y * h, compact ? 1.8 : 2.7, 0, Math.PI * 2); c.fill();
      if (i % 4 === 0) {
        c.strokeStyle = 'rgba(165,243,252,0.28)'; c.lineWidth = compact ? 1 : 1.5;
        c.beginPath(); c.arc(x * w, y * h, compact ? 5 : 8, t * 0.6, t * 0.6 + Math.PI * 1.25); c.stroke();
      }
    }
    const charge = 0.035 + Math.abs(Math.sin(t * 1.9)) * 0.045;
    const edge = c.createLinearGradient(0, 0, w, 0);
    edge.addColorStop(0, `rgba(34,211,238,${charge.toFixed(3)})`); edge.addColorStop(0.5, 'rgba(34,211,238,0)'); edge.addColorStop(1, `rgba(244,114,182,${charge.toFixed(3)})`);
    c.fillStyle = edge; c.fillRect(0, 0, w, h);
  } else if (sid === 8) {
    // Space bridge: deep nebula haze, parallax starfield, gravitational arcs and shooting stars.
    const nebula = c.createRadialGradient(w * 0.73, h * 0.22, 1, w * 0.73, h * 0.22, Math.max(w, h) * 0.62);
    nebula.addColorStop(0, 'rgba(129,140,248,0.13)'); nebula.addColorStop(0.48, 'rgba(56,189,248,0.045)'); nebula.addColorStop(1, 'rgba(56,189,248,0)');
    c.fillStyle = nebula; c.fillRect(0, 0, w, h);
    for (let i = 0; i < count + 3; i++) {
      const x = ((i * 0.173 + (t * (i % 3 === 0 ? 0.012 : 0.003))) % 0.96) + 0.02;
      const y = ((i * 0.239 + (t * (i % 4 === 0 ? 0.008 : 0.002))) % 0.88) + 0.05;
      const tw = 0.22 + Math.abs(Math.sin(t * 2.8 + i * 1.7)) * 0.74;
      c.fillStyle = `rgba(255,255,255,${tw.toFixed(2)})`; c.beginPath(); c.arc(x * w, y * h, i % 4 === 0 ? 2.2 : 1.3, 0, Math.PI * 2); c.fill();
    }
    c.save(); c.translate(w * 0.72, h * 0.43); c.rotate(-0.18);
    c.strokeStyle = 'rgba(165,180,252,0.16)'; c.lineWidth = compact ? 1 : 1.6;
    c.beginPath(); c.ellipse(0, 0, w * 0.20, h * 0.075, 0, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(186,230,253,0.10)'; c.beginPath(); c.ellipse(0, 0, w * 0.27, h * 0.11, 0, 0, Math.PI * 2); c.stroke(); c.restore();
    const stProg = (t * 0.36) % 1;
    if (stProg < 0.30) {
      const p = stProg / 0.30;
      const sx = (0.88 - p * 0.60) * w, sy = (0.07 + p * 0.29) * h;
      const tail = c.createLinearGradient(sx, sy, sx + w * 0.08, sy - h * 0.04);
      tail.addColorStop(0, 'rgba(186,230,253,0.82)'); tail.addColorStop(1, 'rgba(186,230,253,0)');
      c.strokeStyle = tail; c.lineWidth = compact ? 1.7 : 2.6; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + w * 0.08, sy - h * 0.04); c.stroke();
    }
  }
  c.restore();
}
function drawGiantMonsterTo(c, w, h, mx, my, a, t, isMobile, lowFx = false, sizeOverride = null) {
  const m = MONSTERS[a.monsterKey] || MONSTERS.cat;
  const mImg = AssetLoader.getReady('monster_' + m.id);
  const watching = a.active && a.phase === 'red';
  const warning = a.active && (a.phase === 'warn' || a.phase === 'fake');
  const bob = HOST.reducedMotion ? 0 : Math.sin(t * (watching ? 14 : 3.2)) * (isMobile ? 4 : 7);
  const shakeX = (!HOST.reducedMotion && warning) ? Math.sin(t * 45) * (isMobile ? 3 : 5) : 0;

  // Keep the same size and anchor that the field layout calculated above.
  // The symmetric viewport clamp keeps the post-finish boss fully on-screen.
  const sz = Number.isFinite(sizeOverride) ? sizeOverride : getGiantMonsterSize(w, h, isMobile);
  const safeVisualExtent = sz * getBossSpriteHalfExtentRatio(m.id) * AEIOU_BOSS_LAYOUT.maxLungeScale;
  const safeMx = Math.max(safeVisualExtent + AEIOU_BOSS_LAYOUT.minViewportEdgePx,
    Math.min(mx, w - safeVisualExtent - AEIOU_BOSS_LAYOUT.minViewportEdgePx));
  const safeMy = Math.max(sz * 0.57 + 8, Math.min(my, h - sz * 0.57 - (isMobile ? 18 : 24)));

  c.save();
  c.translate(safeMx + shakeX, safeMy + bob);
  const auraR = sz * (watching ? 0.64 : 0.58);
  const bossAuraRgb = ({
    dragon: '249,115,22', cat: '244,63,94', owl: '245,158,11', ghost: '45,212,191',
    witch: '96,165,250', robot: '34,211,238', octopus: '168,85,247', cyclops: '234,179,8'
  })[m.id] || '255,59,92';
  const rad = c.createRadialGradient(0, 0, auraR * 0.12, 0, 0, auraR);
  rad.addColorStop(0, watching ? `rgba(${bossAuraRgb},0.74)` : (warning ? 'rgba(250,204,21,0.52)' : `rgba(${bossAuraRgb},0.24)`));
  rad.addColorStop(0.58, watching ? `rgba(${bossAuraRgb},0.22)` : 'rgba(0,0,0,0)');
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = rad; c.beginPath(); c.arc(0, 0, auraR, 0, Math.PI * 2); c.fill();

  // A broad grounded presence shadow makes the larger sprite read as a heavy arena boss.
  c.save();
  const groundY = sz * 0.405;
  const ground = c.createRadialGradient(0, groundY, sz * 0.04, 0, groundY, sz * 0.48);
  ground.addColorStop(0, `rgba(${bossAuraRgb},0.22)`);
  ground.addColorStop(0.52, `rgba(${bossAuraRgb},0.10)`);
  ground.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = ground;
  c.beginPath(); c.ellipse(0, groundY, sz * 0.48, sz * 0.115, 0, 0, Math.PI * 2); c.fill();
  if (!HOST.reducedMotion) {
    c.strokeStyle = `rgba(${bossAuraRgb},${warning || watching ? 0.42 : 0.20})`;
    c.lineWidth = isMobile ? 1.2 : 1.8;
    c.beginPath(); c.ellipse(0, groundY, sz * (watching ? 0.40 : 0.34), sz * 0.075, 0, 0, Math.PI * 2); c.stroke();
  }
  c.restore();

  // Phase 2 Enrage Form starts after 8 seconds elapsed
  const isPhase2 = Boolean(a.active && (a.enraged || (a.elapsed || 0) >= 8));
  // Orbiting rune shards make the existing enrage state unmistakable on Host and Mobile.
  if (isPhase2) {
    const shardCount = lowFx ? 3 : (isMobile ? 5 : 8);
    const orbitR = sz * 0.47;
    c.save();
    if (!HOST.reducedMotion && !lowFx) {
      c.setLineDash([isMobile ? 4 : 7, isMobile ? 5 : 8]);
      c.strokeStyle = `rgba(${bossAuraRgb},0.48)`;
      c.lineWidth = isMobile ? 1.3 : 2;
      c.beginPath(); c.arc(0, 0, orbitR, t * 0.85, t * 0.85 + Math.PI * 2); c.stroke();
      c.setLineDash([]);
    }
    for (let si = 0; si < shardCount; si++) {
      const ang = (Math.PI * 2 * si / shardCount) + (HOST.reducedMotion ? 0 : -t * 1.35);
      const rr = orbitR + (HOST.reducedMotion ? 0 : Math.sin(t * 4 + si) * sz * 0.025);
      const sx = Math.cos(ang) * rr, sy = Math.sin(ang) * rr * 0.76;
      if (!drawVfxSprite(c, 'spark', sx, sy, isMobile ? 20 : 29, isMobile ? 15 : 21, 0.72, ang + Math.PI / 4)) {
        c.save(); c.translate(sx, sy); c.rotate(ang + Math.PI / 4);
        c.fillStyle = si % 2 ? `rgba(${bossAuraRgb},0.96)` : 'rgba(255, 248, 220, 0.94)';
        c.strokeStyle = 'rgba(255, 245, 220, 0.82)'; c.lineWidth = isMobile ? 0.9 : 1.3;
        c.beginPath(); c.moveTo(0, -sz * 0.035); c.lineTo(sz * 0.021, 0);
        c.lineTo(0, sz * 0.035); c.lineTo(-sz * 0.021, 0); c.closePath(); c.fill(); c.stroke();
        c.restore();
      }
    }
    c.restore();
  }
  const breathSpeed = watching ? (isPhase2 ? 16 : 12) : (isPhase2 ? 5.2 : 2.8);
  const breathY = HOST.reducedMotion ? 1 : (1 + Math.sin(t * breathSpeed) * (watching ? 0.05 : (isPhase2 ? 0.04 : 0.025)));
  const lungeScale = (watching ? 1.06 : (warning ? 1.03 : 1.0)) * (isPhase2 ? 1.06 : 1.0);

  if (isPhase2 && !HOST.reducedMotion) {
    const ep = 0.24 + Math.abs(Math.sin(t * 7.5)) * 0.22;
    const eg = c.createRadialGradient(0, 0, sz * 0.22, 0, 0, sz * 0.66);
    eg.addColorStop(0, `rgba(${bossAuraRgb}, ${ep.toFixed(2)})`);
    eg.addColorStop(0.6, `rgba(${bossAuraRgb}, ${(ep * 0.58).toFixed(2)})`);
    eg.addColorStop(1, 'rgba(249, 115, 22, 0)');
    c.fillStyle = eg;
    c.beginPath(); c.arc(0, 0, sz * 0.72, 0, Math.PI * 2); c.fill();
  }

  // Subtle warning charge ring before turning
  if (warning && !HOST.reducedMotion) {
    const wp = (t * 2.8) % 1;
    c.strokeStyle = `rgba(250, 204, 21, ${((1 - wp) * 0.75).toFixed(2)})`;
    c.lineWidth = isMobile ? 2.5 : 4;
    c.beginPath(); c.arc(0, 0, sz * (0.32 + wp * 0.26), 0, Math.PI * 2); c.stroke();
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
    drawBossRedAttackVfxTo(c, w, h, sz, a.monsterKey || 'cat', t, isMobile, lowFx);
  }

  const nameY = Math.min(sz * 0.50 + (isMobile ? 12 : 16), h - safeMy - (isMobile ? 14 : 20));
  const bossLabelFontPx = Math.max(6, Math.min(isMobile ? 11 : 17, sz * 0.12));
  c.font = `800 ${bossLabelFontPx}px Kanit, sans-serif`;
  c.textAlign = 'center';
  c.shadowColor = `rgba(${bossAuraRgb},0.70)`; c.shadowBlur = isMobile ? 5 : 9;
  c.strokeStyle = 'rgba(0,0,0,0.94)'; c.lineWidth = isMobile ? 3.5 : 5;
  c.strokeText(m.name, 0, nameY);
  c.fillStyle = watching ? '#fecdd3' : '#ffffff';
  const bossLabel = isPhase2 && sz >= 44 ? ('🔥 ' + m.name + ' (คลั่ง!)') : (isPhase2 ? ('🔥 ' + m.name) : m.name);
  c.fillText(bossLabel, 0, nameY);
  c.shadowBlur = 0;
  c.restore();
}

function drawBossRedAttackVfxTo(c, w, h, sz, mk, t, isMobile, lowFx = false) {
  const rm = Boolean(typeof HOST !== 'undefined' && HOST.reducedMotion);
  const compact = Boolean(lowFx || isMobile);
  const pulse = rm ? 0.5 : (0.5 + Math.sin(t * 9.5) * 0.5);
  const reach = w * 0.72;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';

  if (mk === 'dragon') {
    // Dragon: layered combustion cone, white-hot core, turbulent flame tongues and embers.
    const spread = h * (0.19 + (rm ? 0 : Math.sin(t * 22) * 0.035));
    const outer = c.createLinearGradient(-sz * 0.20, 0, -reach, 0);
    outer.addColorStop(0, 'rgba(255,250,210,0.92)');
    outer.addColorStop(0.14, 'rgba(251,146,60,0.88)');
    outer.addColorStop(0.52, 'rgba(239,68,68,0.48)');
    outer.addColorStop(1, 'rgba(127,29,29,0)');
    c.fillStyle = outer;
    c.beginPath(); c.moveTo(-sz * 0.18, -sz * 0.04); c.lineTo(-reach, -spread); c.quadraticCurveTo(-reach * 0.72, 0, -reach, spread); c.closePath(); c.fill();
    const core = c.createLinearGradient(-sz * 0.20, 0, -reach * 0.66, 0);
    core.addColorStop(0, 'rgba(255,255,245,0.96)'); core.addColorStop(0.44, 'rgba(254,215,120,0.78)'); core.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = core;
    c.beginPath(); c.moveTo(-sz * 0.18, -sz * 0.035); c.lineTo(-reach * 0.66, -spread * 0.26); c.quadraticCurveTo(-reach * 0.48, 0, -reach * 0.66, spread * 0.26); c.closePath(); c.fill();
    if (!rm) {
      const tongues = compact ? 4 : 7;
      for (let i = 0; i < tongues; i++) {
        const p = (t * (0.74 + (i % 3) * 0.12) + i / tongues) % 1;
        const x = -sz * 0.22 - p * reach * 0.88;
        const y = Math.sin(t * 7 + i * 2.2) * spread * (0.18 + p * 0.70);
        c.strokeStyle = i % 2 ? 'rgba(255,197,92,0.72)' : 'rgba(255,241,190,0.70)';
        c.lineWidth = (compact ? 2.2 : 3.8) * (1 - p * 0.58);
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - reach * 0.045, y - spread * 0.12, x - reach * 0.10, y + Math.sin(t * 10 + i) * spread * 0.11); c.stroke();
      }
      const embers = compact ? 6 : 12;
      for (let i = 0; i < embers; i++) {
        const p = (t * 1.8 + i * 0.137) % 1;
        const ex = -sz * 0.20 - p * reach * 0.94;
        const ey = Math.sin(i * 2.7 + t * 13) * spread * p * 0.82;
        c.fillStyle = i % 3 === 0 ? `rgba(255,255,235,${(1 - p).toFixed(2)})` : `rgba(251,146,60,${(1 - p).toFixed(2)})`;
        c.beginPath(); c.arc(ex, ey, (1 - p * 0.55) * (compact ? 2.8 : 4.8), 0, Math.PI * 2); c.fill();
      }
    }
  } else if (mk === 'cat') {
    // Cat: twin precision eye-lasers with a hot white core and three claw-cut arcs.
    const eyeY = [-sz * 0.13, -sz * 0.015];
    eyeY.forEach((ey, idx) => {
      const endY = ey + (idx === 0 ? -h * 0.13 : h * 0.13);
      const beam = c.createLinearGradient(-sz * 0.12, ey, -reach, endY);
      beam.addColorStop(0, 'rgba(255,255,245,0.98)'); beam.addColorStop(0.10, 'rgba(251,113,133,0.95)');
      beam.addColorStop(0.50, 'rgba(244,63,94,0.58)'); beam.addColorStop(1, 'rgba(244,63,94,0)');
      c.strokeStyle = beam; c.lineWidth = compact ? 7 : 12;
      c.beginPath(); c.moveTo(-sz * 0.15, ey); c.lineTo(-reach, endY); c.stroke();
      c.strokeStyle = 'rgba(255,245,245,0.92)'; c.lineWidth = compact ? 1.5 : 2.2;
      c.beginPath(); c.moveTo(-sz * 0.15, ey); c.lineTo(-reach * 0.82, endY * 0.82 + ey * 0.18); c.stroke();
      const glow = c.createRadialGradient(-sz * 0.12, ey, 1, -sz * 0.14, ey, sz * 0.14);
      glow.addColorStop(0, 'rgba(255,255,255,0.98)'); glow.addColorStop(0.32, 'rgba(251,113,133,0.78)'); glow.addColorStop(1, 'rgba(244,63,94,0)');
      c.fillStyle = glow; c.beginPath(); c.arc(-sz * 0.12, ey, sz * 0.14, 0, Math.PI * 2); c.fill();
    });
    c.strokeStyle = 'rgba(255,210,220,0.78)'; c.lineWidth = compact ? 2.2 : 3.5;
    for (let k = -1; k <= 1; k++) {
      c.beginPath(); c.arc(-sz * 0.42, k * sz * 0.15, sz * 0.25, Math.PI * 0.76, Math.PI * 1.23); c.stroke();
    }
  } else if (mk === 'owl') {
    // Owl: paired amber searchlights and a rotating feather/ray crown.
    const sway = rm ? 0 : Math.sin(t * 5.8) * h * 0.13;
    [-sz * 0.13, -sz * 0.035].forEach((ey, idx) => {
      const beam = c.createLinearGradient(-sz * 0.16, ey, -reach, sway + (idx ? h * 0.07 : -h * 0.07));
      beam.addColorStop(0, 'rgba(255,250,205,0.82)'); beam.addColorStop(0.22, 'rgba(251,191,36,0.58)'); beam.addColorStop(1, 'rgba(245,158,11,0)');
      c.fillStyle = beam; c.beginPath(); c.moveTo(-sz * 0.16, ey); c.lineTo(-reach, sway + h * (idx ? 0.22 : -0.22)); c.lineTo(-reach, sway + h * (idx ? 0.02 : -0.02)); c.closePath(); c.fill();
    });
    const rays = compact ? 5 : 9;
    for (let i = 0; i < rays; i++) {
      const a = (Math.PI * 2 * i / rays) + (rm ? 0 : t * 0.28);
      const x1 = Math.cos(a) * sz * 0.28, y1 = Math.sin(a) * sz * 0.28;
      const x2 = Math.cos(a) * sz * 0.64, y2 = Math.sin(a) * sz * 0.64;
      c.strokeStyle = i % 2 ? 'rgba(253,230,138,0.50)' : 'rgba(255,255,235,0.66)';
      c.lineWidth = i % 3 === 0 ? (compact ? 2 : 3) : 1.3;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    }
  } else if (mk === 'ghost') {
    // Ghost: layered spectral shock rings, wisps and drifting ectoplasm.
    const rings = rm ? 1 : 3;
    for (let i = 0; i < rings; i++) {
      const phase = rm ? 0.55 : ((t * 0.52 + i / rings) % 1);
      c.globalAlpha = (1 - phase) * 0.68;
      c.strokeStyle = i % 2 ? 'rgba(153,246,228,0.92)' : 'rgba(103,232,249,0.88)';
      c.lineWidth = compact ? 1.6 : 2.8;
      c.beginPath(); c.ellipse(-sz * 0.28 - phase * reach * 0.40, 0, sz * (0.30 + phase * 0.65), sz * (0.15 + phase * 0.30), 0, 0, Math.PI * 2); c.stroke();
    }
    c.globalAlpha = 1;
    const wisps = compact ? 4 : 7;
    for (let i = 0; i < wisps; i++) {
      const a = (i * Math.PI * 2 / wisps) + (rm ? 0 : t * 1.35);
      const x = Math.cos(a) * sz * 0.46, y = Math.sin(a) * sz * 0.37;
      c.fillStyle = 'rgba(94,234,212,0.18)'; c.beginPath(); c.ellipse(x, y, compact ? 5 : 8, compact ? 9 : 14, a, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(204,251,241,0.66)'; c.lineWidth = compact ? 1.4 : 2;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - reach * 0.10, y - sz * 0.16, x - reach * 0.24, y + Math.sin(a) * sz * 0.24); c.stroke();
    }
  } else if (mk === 'witch') {
    // Witch: a rotating frost seal, six ice lances and fine snow crystals.
    const rot = rm ? 0 : -t * 0.9;
    c.save(); c.rotate(rot);
    c.strokeStyle = 'rgba(191,219,254,0.88)'; c.lineWidth = compact ? 2 : 3;
    c.beginPath();
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const r = sz * 0.58; if (!i) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.stroke();
    c.strokeStyle = 'rgba(147,197,253,0.56)'; c.lineWidth = 1.4;
    c.beginPath(); c.arc(0, 0, sz * 0.42, 0, Math.PI * 2); c.stroke();
    const shards = compact ? 4 : 6;
    for (let i = 0; i < shards; i++) {
      const a = i * Math.PI / 3;
      const x = Math.cos(a) * sz * 0.74, y = Math.sin(a) * sz * 0.74;
      c.fillStyle = 'rgba(219,242,255,0.82)'; c.beginPath(); c.moveTo(x, y - sz * 0.11); c.lineTo(x + sz * 0.035, y); c.lineTo(x, y + sz * 0.11); c.lineTo(x - sz * 0.035, y); c.closePath(); c.fill();
    }
    c.restore();
    const frost = c.createRadialGradient(-sz * 0.25, 0, 1, -sz * 0.25, 0, sz * 0.72);
    frost.addColorStop(0, 'rgba(239,246,255,0.22)'); frost.addColorStop(1, 'rgba(96,165,250,0)');
    c.fillStyle = frost; c.beginPath(); c.arc(-sz * 0.25, 0, sz * 0.72, 0, Math.PI * 2); c.fill();
  } else if (mk === 'robot') {
    // Robot: precision lock-on reticle, rotating brackets and a cyan scan sweep.
    const radius = sz * 0.56;
    c.strokeStyle = 'rgba(34,211,238,0.30)'; c.lineWidth = compact ? 5 : 8;
    c.beginPath(); c.arc(0, 0, radius, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(207,250,254,0.94)'; c.lineWidth = compact ? 1.6 : 2.6;
    c.setLineDash([compact ? 6 : 10, compact ? 5 : 8]);
    c.beginPath(); c.arc(0, 0, radius, rm ? 0 : t * 2.4, (rm ? 0 : t * 2.4) + Math.PI * 1.62); c.stroke(); c.setLineDash([]);
    const bracketRot = rm ? 0 : -t * 1.2;
    c.save(); c.rotate(bracketRot);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      const x = Math.cos(a) * radius, y = Math.sin(a) * radius;
      c.strokeStyle = 'rgba(103,232,249,0.96)'; c.lineWidth = compact ? 2 : 3;
      c.beginPath(); c.moveTo(x * 0.78, y * 0.78); c.lineTo(x * 1.18, y * 1.18); c.stroke();
    }
    c.restore();
    const scan = c.createLinearGradient(-radius, -radius, radius, radius);
    scan.addColorStop(0, 'rgba(34,211,238,0)'); scan.addColorStop(0.5, `rgba(103,232,249,${(0.38 + pulse * 0.28).toFixed(2)})`); scan.addColorStop(1, 'rgba(34,211,238,0)');
    c.fillStyle = scan; c.fillRect(-radius, -radius, radius * 2, radius * 2);
  } else if (mk === 'octopus') {
    // Octopus: curling pressurized water streams and ink-blue bubbles.
    const arms = compact ? 4 : 6;
    for (let i = 0; i < arms; i++) {
      const a = (i * Math.PI * 2 / arms) - (rm ? 0 : t * 0.55);
      const sx = Math.cos(a) * sz * 0.26, sy = Math.sin(a) * sz * 0.24;
      const ex = -reach * (0.48 + (i % 2) * 0.13), ey = Math.sin(a + 0.9) * h * 0.20;
      const bend = Math.sin(a + (rm ? 0 : t * 1.2)) * sz * 0.28;
      c.strokeStyle = 'rgba(125,211,252,0.20)'; c.lineWidth = compact ? 7 : 11;
      c.beginPath(); c.moveTo(sx, sy); c.bezierCurveTo(sx - reach * 0.10, sy + bend, ex + reach * 0.15, ey - bend, ex, ey); c.stroke();
      c.strokeStyle = 'rgba(224,242,254,0.82)'; c.lineWidth = compact ? 1.6 : 2.5;
      c.beginPath(); c.moveTo(sx, sy); c.bezierCurveTo(sx - reach * 0.10, sy + bend, ex + reach * 0.15, ey - bend, ex, ey); c.stroke();
    }
    const bubbles = compact ? 5 : 9;
    for (let i = 0; i < bubbles; i++) {
      const p = rm ? 0.5 : ((t * 0.32 + i / bubbles) % 1);
      const bx = -sz * 0.28 - p * reach * 0.70;
      const by = Math.sin(i * 2.1 + (rm ? 0 : t * 2.3)) * sz * 0.42;
      c.strokeStyle = 'rgba(216,180,254,0.72)'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(bx, by, compact ? 2.5 + p * 2 : 3.5 + p * 3.5, 0, Math.PI * 2); c.stroke();
    }
  } else if (mk === 'cyclops') {
    // Cyclops: blinding eye focus and concentric ground-slam shockwaves with stone splinters.
    const eyeX = -sz * 0.08, eyeY = -sz * 0.16;
    const eye = c.createRadialGradient(eyeX, eyeY, 1, eyeX, eyeY, sz * 0.40);
    eye.addColorStop(0, 'rgba(255,255,235,1)'); eye.addColorStop(0.18, 'rgba(254,240,138,0.94)');
    eye.addColorStop(0.56, 'rgba(234,179,8,0.34)'); eye.addColorStop(1, 'rgba(234,179,8,0)');
    c.fillStyle = eye; c.beginPath(); c.arc(eyeX, eyeY, sz * 0.40, 0, Math.PI * 2); c.fill();
    const waves = rm ? 1 : 3;
    for (let i = 0; i < waves; i++) {
      const p = rm ? 0.6 : ((t * 0.72 + i / waves) % 1);
      c.globalAlpha = (1 - p) * 0.82;
      c.strokeStyle = 'rgba(253,230,138,0.95)'; c.lineWidth = compact ? 2 : 3;
      c.beginPath(); c.ellipse(-sz * 0.20 - p * reach * 0.36, sz * 0.40, sz * (0.30 + p * 0.72), sz * (0.09 + p * 0.12), 0, 0, Math.PI * 2); c.stroke();
    }
    c.globalAlpha = 1;
    if (!rm) {
      const debris = compact ? 4 : 7;
      for (let i = 0; i < debris; i++) {
        const a = (i * Math.PI * 2 / debris) + t * 0.18;
        const x = -sz * 0.20 + Math.cos(a) * sz * 0.76, y = sz * 0.32 + Math.sin(a) * sz * 0.24;
        c.fillStyle = 'rgba(217,119,6,0.84)'; c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x + 5, y + 1); c.lineTo(x - 2, y + 5); c.closePath(); c.fill();
      }
    }
  }

  // One textured material pass anchors the procedural silhouette in the shared high-detail atlas.
  const bossFx = ({ dragon: 'fire', cat: 'lightning', owl: 'spark', ghost: 'arcane', witch: 'ice', robot: 'lightning', octopus: 'water', cyclops: 'rock' })[mk];
  if (bossFx) {
    const isDragon = mk === 'dragon';
    const fxX = isDragon ? -w * 0.43 : -sz * 0.34;
    const fxY = isDragon ? 0 : (mk === 'owl' ? -sz * 0.18 : 0);
    const fxW = isDragon ? w * 0.92 : sz * 0.78;
    const fxH = isDragon ? h * 0.40 : sz * 0.68;
    drawVfxSprite(c, bossFx, fxX, fxY, fxW, fxH, rm ? 0.20 : (lowFx ? 0.22 : 0.29 + Math.abs(Math.sin(t * 8.5)) * 0.06), isDragon || rm ? 0 : Math.sin(t * 2.2) * 0.045);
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

  // Celebration aura: purely visual feedback for an existing successful action.
  if (p.pose === 'cheer' && !lowFx && !(typeof HOST !== 'undefined' && HOST.reducedMotion)) {
    const cheerPulse = 0.72 + Math.abs(Math.sin(t * 10 + animPh)) * 0.28;
    const auraR = (34 + cheerPulse * 10) * scale;
    const aura = c.createRadialGradient(0, -30 * scale, 2, 0, -30 * scale, auraR * 1.45);
    aura.addColorStop(0, 'rgba(255, 244, 190, 0.30)');
    aura.addColorStop(0.58, 'rgba(255, 204, 91, 0.16)');
    aura.addColorStop(1, 'rgba(255, 204, 91, 0)');
    c.fillStyle = aura;
    c.beginPath(); c.arc(0, -30 * scale, auraR * 1.45, 0, Math.PI * 2); c.fill();
    const starCount = isMobile ? 2 : 3;
    for (let si = 0; si < starCount; si++) {
      const ang = (Math.PI * 2 * si / starCount) + t * 1.7;
      const rr = (25 + Math.sin(t * 5 + si) * 4) * scale;
      const sx = Math.cos(ang) * rr;
      const sy = -30 * scale + Math.sin(ang) * rr;
      if (!drawVfxSprite(c, 'spark', sx, sy, 17 * scale, 13 * scale, 0.76, ang + t * 0.8)) {
        c.save(); c.translate(sx, sy); c.rotate(ang + t * 0.8);
        c.fillStyle = si % 2 ? 'rgba(255, 233, 154, 0.88)' : 'rgba(125, 211, 252, 0.88)';
        c.beginPath(); c.moveTo(0, -3.4 * scale); c.lineTo(2.3 * scale, 0);
        c.lineTo(0, 3.4 * scale); c.lineTo(-2.3 * scale, 0); c.closePath(); c.fill();
        c.restore();
      }
    }
  }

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
      // One textured ground-contact puff per footstep; no particle allocation or physics changes.
      if (isMoving && (mode === 'dash' || mode === 'aeiou' || mode === 'relic_rush') && (p.jumpZ || 0) < 0.04) {
        const dir = (p.facing || 1) < 0 ? 1 : -1;
        const stepPulse = Math.pow(Math.max(0, Math.sin(animPh * 2)), 6);
        if (stepPulse > 0.035 && !drawVfxSprite(c, 'dust', dir * 13 * scale, 12 * scale, 39 * scale, 27 * scale, stepPulse * 0.44, dir * 0.08)) {
          c.fillStyle = `rgba(255, 255, 255, ${(stepPulse * 0.30).toFixed(2)})`;
          c.beginPath(); c.ellipse(dir * 13 * scale, 12 * scale, 5.5 * scale, 3 * scale, 0, 0, Math.PI * 2); c.fill();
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


function drawTriviaArenaBgTo(c, w, h, tr, t, isMobile, fitNarrow = false, lowFx = false) {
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
    if (!(typeof HOST !== 'undefined' && HOST.reducedMotion) && !lowFx) {
      const answerX = w * (0.04 + q.answerIdx * 0.23) + w * 0.1075;
      const answerY = h * 0.72;
      const burst = 0.72 + Math.abs(Math.sin(t * 5.2)) * 0.28;
      const glow = c.createRadialGradient(answerX, answerY, 2, answerX, answerY, Math.min(w, h) * 0.26 * burst);
      glow.addColorStop(0, 'rgba(255, 236, 155, 0.30)');
      glow.addColorStop(0.52, 'rgba(74, 222, 128, 0.16)');
      glow.addColorStop(1, 'rgba(74, 222, 128, 0)');
      c.fillStyle = glow;
      c.beginPath(); c.arc(answerX, answerY, Math.min(w, h) * 0.26 * burst, 0, Math.PI * 2); c.fill();
      const rays = isMobile ? 7 : 12;
      c.save(); c.translate(answerX, answerY);
      for (let ri = 0; ri < rays; ri++) {
        const ang = Math.PI * 2 * ri / rays + t * 0.18;
        const inner = Math.min(w, h) * 0.12;
        const outer = inner + Math.min(w, h) * (0.04 + (ri % 3) * 0.012);
        c.strokeStyle = ri % 2 ? 'rgba(253, 224, 71, 0.46)' : 'rgba(134, 239, 172, 0.44)';
        c.lineWidth = isMobile ? 1.2 : 1.8;
        c.beginPath(); c.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
        c.lineTo(Math.cos(ang) * outer, Math.sin(ang) * outer); c.stroke();
      }
      c.restore();
    }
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
  // Warm victory spotlights deepen the existing results scene without affecting score flow.
  const spotlight = c.createRadialGradient(w * 0.5, h * 0.12, 2, w * 0.5, h * 0.42, Math.max(w, h) * 0.82);
  spotlight.addColorStop(0, 'rgba(255, 236, 170, 0.19)');
  spotlight.addColorStop(0.55, 'rgba(255, 212, 110, 0.07)');
  spotlight.addColorStop(1, 'rgba(255, 212, 110, 0)');
  c.fillStyle = spotlight; c.fillRect(0, 0, w, h);
  if (!lowFx) {
    c.save(); c.globalAlpha = 0.13;
    for (let k = 0; k < 3; k++) {
      const x = w * (0.18 + k * 0.32) + Math.sin(t * 0.7 + k) * w * 0.025;
      c.fillStyle = k === 1 ? '#fff2bc' : '#facc75';
      c.beginPath(); c.moveTo(x - w * 0.035, 0); c.lineTo(x + w * 0.035, 0);
      c.lineTo(x + w * 0.18, h); c.lineTo(x - w * 0.18, h); c.closePath(); c.fill();
    }
    c.restore();
  }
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
