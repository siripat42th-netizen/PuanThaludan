// ============================================================================
// Module: src/core/loop.js
// Real-Time Authoritative Loop — 60 FPS Foreground RAF + 20 FPS Background
// Fallback Ticker so 2-Tab / Minimized Host NEVER freezes Players!
// ============================================================================

const LoopController = {
  rafId: null,
  bgTimerId: null,
  running: false,
  lastFrame: 0,
  start() {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();

    const stepAt = (now, isBackground) => {
      if (!this.running) return;
      const elapsed = (now - this.lastFrame) / 1000;
      if (elapsed <= 0.002) return;
      const dt = Math.max(0, Math.min(LIMITS.MAX_DT, elapsed));
      this.lastFrame = now;
      hostStep(dt, isBackground);
    };

    const tick = (now) => {
      if (!this.running) return;
      this.rafId = requestAnimationFrame(tick);
      try {
        stepAt(now, false);
      } catch (err) {
        if (typeof Diagnostics !== 'undefined') Diagnostics.log('RENDER_ERR', String(err && err.message || err));
      }
    };
    this.rafId = requestAnimationFrame(tick);

    // Background ticker: fires ONLY when rAF is throttled/paused (e.g., user switches tab to Player)
    this.bgTimerId = setInterval(() => {
      if (!this.running) return;
      const now = performance.now();
      if (document.hidden || (now - this.lastFrame) >= 65) {
        stepAt(now, true);
      }
    }, 50);
  },
  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.bgTimerId !== null) {
      clearInterval(this.bgTimerId);
      this.bgTimerId = null;
    }
  },
  reset() {
    this.stop();
    HOST.time = 0;
    HOST.particles.length = 0;
    HOST.popups.length = 0;
  }
};

function hostStep(dt, isBackground = false) {
  if (typeof Diagnostics !== 'undefined') Diagnostics.recordFrame(dt);
  if (!isBackground) HostInputAdapter.pollGamepad();
  if (PartyDirector.paused) {
    if (!isBackground && !HOST.isLocalLounge)   // Existing feature: Automatic 10s climax BGM tempo boost across Dash, AEIOU & Trivia
  if (typeof BGM !== 'undefined' && BGM.currentTrack && typeof BGM.setTrack === 'function') {
    const isUrgent = (HOST.mode === 'dash' && HOST.dash.active && HOST.dash.phase === 'running' && HOST.dash.timer > 0 && HOST.dash.timer <= 10)
      || (HOST.mode === 'aeiou' && HOST.aeiou.active && HOST.aeiou.totalTime > 0 && HOST.aeiou.totalTime <= 10)
      || (HOST.mode === 'trivia' && HOST.trivia.active && HOST.trivia.phase === 'question' && HOST.trivia.timer > 0 && HOST.trivia.timer <= 4);
    if (Boolean(BGM.climaxMode) !== isUrgent) {
      BGM.setTrack(BGM.currentTrack, isUrgent);
    }
  }
  drawScene();
    broadcastLiveFrameTick(dt);
    return;
  }

  HOST.time += dt;
  if (HOST.lastChatBanner && HOST.lastChatBanner.timer > 0) {
    HOST.lastChatBanner.timer -= dt;
    if (HOST.lastChatBanner.timer <= 0) { HOST.lastChatBanner = null; if (typeof renderHostChatBanner === 'function') renderHostChatBanner(); }
  }
  PartyDirector.update(dt);

  const shouldUpdateGame = !PartyDirector.isActive() || PartyDirector.state === 'PLAYING';
  if (shouldUpdateGame) {
    const adapter = GameRegistry.get(HOST.mode);
    if (adapter && typeof adapter.update === 'function') adapter.update(dt);
  }
  if (typeof BotDialogueEngine !== 'undefined' && typeof BotDialogueEngine.tick === 'function') {
    BotDialogueEngine.tick(dt);
  }

  HOST.players.forEach(p => {
    if (p.jumpZ > 0 || p.jumpV > 0) {
      p.jumpZ += p.jumpV * dt;
      p.jumpV -= 1.45 * dt;
      if (p.jumpZ < 0) { p.jumpZ = 0; p.jumpV = 0; }
    }
    if (p.poseTimer > 0) {
      p.poseTimer -= dt;
      if (p.poseTimer <= 0) p.pose = 'idle';
    }
    if (p.chatTimer > 0) {
      p.chatTimer -= dt;
      if (p.chatTimer <= 0) { p.chatTimer = 0; p.chatText = ''; }
    }
  });

  for (let i = HOST.particles.length - 1; i >= 0; i--) {
    const pt = HOST.particles[i];
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 0.35 * dt; pt.life -= dt;
    if (pt.life <= 0) HOST.particles.splice(i, 1);
  }
  for (let i = HOST.popups.length - 1; i >= 0; i--) {
    const pop = HOST.popups[i];
    pop.y -= 0.045 * dt; pop.life -= dt;
    if (pop.life <= 0) HOST.popups.splice(i, 1);
  }

  if (!isBackground) drawScene();
  broadcastLiveFrameTick(dt);
}
