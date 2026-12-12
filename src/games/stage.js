// ============================================================================
// Module: src/games/stage.js — Free Stage GameAdapter (Human-Like Social Bots)
// ============================================================================

function updateStageMode(dt) {
  const allPlayers = Array.from(HOST.players.values());
  HOST.players.forEach(p => {
    if (p.isBot) {
      const bp = getBotProfile(p);
      const pers = getBotPersona(p);
      p.botTimer -= dt;
      if (p.botTimer <= 0) {
        p.botTimer = (bp.key === 'easy' ? 2.0 : 1.3) + Math.random() * 2.2;
        // 35% chance to walk near another player to socialize like a real party crowd!
        if (allPlayers.length > 1 && Math.random() < 0.35) {
          const buddy = allPlayers[Math.floor(Math.random() * allPlayers.length)];
          if (buddy && buddy.id !== p.id) {
            p.botTargetX = Math.max(0.08, Math.min(0.92, buddy.x + (Math.random() - 0.5) * 0.14));
            p.botTargetY = Math.max(0.28, Math.min(0.86, buddy.y + (Math.random() - 0.5) * 0.10));
          }
        } else {
          p.botTargetX = 0.1 + Math.random() * 0.8;
          p.botTargetY = 0.3 + Math.random() * 0.56;
        }
        // Playful jump or cheer emote based on persona
        if (Math.random() < (pers.socialCheerRate + 0.12) && p.jumpZ <= 0.001) {
          p.jumpV = 0.34 + Math.random() * 0.09;
        }
        if (Math.random() < pers.socialCheerRate * 0.45) {
          p.pose = 'cheer'; p.poseTimer = 0.85;
          botEmote(p, 'taunts', '#fde047', 0.65);
        }
      }
      const dx = p.botTargetX - p.x, dy = p.botTargetY - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.025) {
        const pace = bp.stageSpeed * (0.85 + Math.sin(HOST.time * 1.4 + p.animPhase) * 0.15);
        p.vx = (dx / dist) * pace;
        p.vy = (dy / dist) * pace;
        if (Math.abs(p.vx) > 0.08) p.facing = p.vx > 0 ? 1 : -1;
      } else {
        p.vx *= 0.82; p.vy *= 0.82;
      }
    }
    p.x = Math.max(0.05, Math.min(0.95, p.x + p.vx * 0.22 * dt));
    p.y = Math.max(0.24, Math.min(0.90, p.y + p.vy * 0.22 * dt));
    if (Math.hypot(p.vx, p.vy) > 0.08) p.animPhase += dt * 13;
  });
}

GameRegistry.register('stage', {
  setup() {
    HOST.players.forEach(p => {
      p.alive = true; p.finished = false; p.pose = 'idle';
      p.flyAngle = 0; p.stunTimer = 0; p.fallingTimer = 0;
    });
  },
  start() {},
  update(dt) { updateStageMode(dt); },
  handleInput(p, msg) {
    if (msg.type === 'move') {
      p.vx = Math.max(-1, Math.min(1, Number(msg.dx) || 0));
      p.vy = Math.max(-1, Math.min(1, Number(msg.dy) || 0));
      if (Math.abs(p.vx) > 0.1) p.facing = p.vx > 0 ? 1 : -1;
    } else if (msg.type === 'jump') {
      if (p.jumpZ <= 0.001) { p.jumpV = 0.42; Sound.tone(420, 0.08, 'sine', 0.08); }
    } else if (msg.type === 'cheer') {
      p.pose = 'cheer'; p.poseTimer = 1.0; // v2.0: cheer awards 0 points (emote & SFX only)
      spawnParticles(p.x, p.y - 0.04, '#ffd43b', 10);
      spawnPopup(p.x, p.y - 0.08, '🎉 เฮ้!', '#ffd43b');
      Sound.playHit();
      if (!p.isHost) sendPlayerPersonal(p);
    }
  },
  stop() {},
  reset() { this.setup(); },
  getScore(p) { return p ? p.score : 0; }
});
