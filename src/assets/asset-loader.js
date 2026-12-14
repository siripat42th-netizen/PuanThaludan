// ============================================================================
// Module: src/assets/asset-loader.js
// Smart Preloader (scene art + 7 active Dash obstacles + on-demand mascot bodies)
// ============================================================================

const AssetLoader = {
  cache: new Map(),
  failed: new Set(),
  loadImage(key, src) {
    if (!src) return null;
    if (this.cache.has(key)) return this.cache.get(key);
    if (this.failed.has(key)) return null;
    const img = new Image();
    img.decoding = 'async';
    img._ready = false;
    img._decoded = false;
    img._decodePromise = null;
    img._readyPromise = new Promise(resolve => { img._resolveReady = resolve; });
    const settleReady = (ok) => {
      const valid = Boolean(ok && img.naturalWidth > 0 && img.naturalHeight > 0);
      img._ready = valid;
      if (!valid) {
        this.failed.add(key);
        if (this.cache.get(key) === img) this.cache.delete(key);
      }
      if (typeof img._resolveReady === 'function') {
        img._resolveReady(valid);
        img._resolveReady = null;
      }
    };
    img.onload = () => settleReady(true);
    img.onerror = () => settleReady(false);
    // Register before assigning src so even an immediately cached image is tracked.
    this.cache.set(key, img);
    img.src = src;
    return img;
  },
  getReady(key) {
    const img = this.cache.get(key);
    return (img && img._ready && img.naturalWidth > 0) ? img : null;
  },
  // Decode an upcoming Dash background during the current stage, not on the
  // first visible frame after a scene switch. The returned promise is cached
  // on the Image object so Host and Player never decode the same stage twice.
  prepareDashStage(stageId) {
    const info = (typeof DASH_STAGES !== 'undefined') ? DASH_STAGES[Number(stageId) - 1] : null;
    if (!info || !info.bgKey) return Promise.resolve(false);
    const img = this.cache.get(info.bgKey);
    if (!img) return Promise.resolve(false);
    const decodeWhenReady = () => {
      if (!img._ready || img.naturalWidth <= 0 || img.naturalHeight <= 0) return false;
      if (img._decoded) return true;
      if (!img._decodePromise) {
        img._decodePromise = (typeof img.decode === 'function')
          ? Promise.resolve().then(() => img.decode()).then(() => {
              img._decoded = true;
              return true;
            }).catch(() => {
              // Some older Android WebViews reject decode() despite a valid
              // loaded image; keep the non-blocking renderer fallback available.
              img._decoded = true;
              return img.naturalWidth > 0;
            })
          : Promise.resolve().then(() => { img._decoded = true; return true; });
      }
      return img._decodePromise;
    };
    if (img._ready) return Promise.resolve(decodeWhenReady());
    return Promise.resolve(img._readyPromise).then(ready => ready ? decodeWhenReady() : false);
  },
  ensureCharacterLoaded(avatarId) {
    const av = MascotRegistry.getByAvatarId(avatarId);
    if (!av) return null;
    if (av.sprite) this.loadImage('mascot_body_' + av.mascotId, av.sprite);
    return this.getReady('mascot_body_' + av.mascotId);
  },
  preloadAll() {
    // Preload core stage assets immediately; load character bodies on-demand + warm up first 12
    for (let i = 0; i < Math.min(12, AVATARS.length); i++) {
      const av = AVATARS[i];
      if (av.sprite) this.loadImage('mascot_body_' + av.mascotId, av.sprite);
    }
    AVATARS.forEach(av => { if (av.featuredHero && av.sprite) this.loadImage('mascot_body_' + av.mascotId, av.sprite); });
    Object.values(MONSTERS).forEach(m => {
      if (m.sprite) this.loadImage('monster_' + m.id, m.sprite);
    });
    this.loadImage('bg_stage_dance', 'assets/backgrounds/stage_dance_arena.jpg');
    this.loadImage('bg_aeiou', 'assets/backgrounds/aeiou_courtyard.jpg');
    this.loadImage('bg_aeiou_octopus', 'assets/backgrounds/aeiou_octopus.jpg');
    this.loadImage('bg_aeiou_dragon', 'assets/backgrounds/aeiou_dragon.jpg');
    this.loadImage('bg_aeiou_ghost', 'assets/backgrounds/aeiou_ghost.jpg');
    this.loadImage('bg_aeiou_owl', 'assets/backgrounds/aeiou_owl.jpg');
    this.loadImage('bg_aeiou_robot', 'assets/backgrounds/aeiou_robot.jpg');
    this.loadImage('bg_aeiou_witch', 'assets/backgrounds/aeiou_witch.jpg');
    this.loadImage('bg_aeiou_cyclops', 'assets/backgrounds/aeiou_cyclops.jpg');
    this.loadImage('bg_dash_1', 'assets/backgrounds/dash_stage_1_bridge.jpg');
    this.loadImage('bg_dash_2', 'assets/backgrounds/dash_stage_2_storm.jpg');
    this.loadImage('bg_dash_3', 'assets/backgrounds/dash_stage_3_ice.jpg');
    this.loadImage('bg_dash_4', 'assets/backgrounds/dash_stage_4_volcano.jpg');
    this.loadImage('bg_dash_5', 'assets/backgrounds/dash_stage_5_factory.jpg');
    this.loadImage('bg_dash_6', 'assets/backgrounds/dash_stage_6_desert.jpg');
    this.loadImage('bg_dash_7', 'assets/backgrounds/dash_stage_7_laser.jpg');
    this.loadImage('bg_dash_8', 'assets/backgrounds/dash_stage_8_space.jpg');
    this.loadImage('bg_victory', 'assets/backgrounds/victory_arena.jpg');
    this.loadImage('bg_relic_rush', 'assets/backgrounds/relic_rush_arena.jpg');
    this.loadImage('bg_fair_judgment', 'assets/backgrounds/fair_judgment_hall.jpg');
    this.loadImage('bg_trivia', 'assets/backgrounds/trivia_arena.jpg');
    // Single atlas replaces primitive footstep, boss attack and bomb impact effects.
    this.loadImage('fx_vfx_atlas', 'assets/fx/vfx_atlas.png');
    this.loadImage('trivia_choice_a', 'assets/ui/trivia_choice_a.png');
    this.loadImage('trivia_choice_b', 'assets/ui/trivia_choice_b.png');
    this.loadImage('trivia_choice_c', 'assets/ui/trivia_choice_c.png');
    this.loadImage('trivia_choice_d', 'assets/ui/trivia_choice_d.png');
    this.loadImage('trivia_question_scroll', 'assets/ui/trivia_question_scroll.png');
    this.loadImage('trivia_crest', 'assets/ui/trivia_crest.png');
    this.loadImage('dance_orb_up', 'assets/ui/dance_orb_up.png');
    this.loadImage('dance_orb_down', 'assets/ui/dance_orb_down.png');
    this.loadImage('dance_orb_left', 'assets/ui/dance_orb_left.png');
    this.loadImage('dance_orb_right', 'assets/ui/dance_orb_right.png');
    this.loadImage('dance_beat_orb', 'assets/ui/dance_beat_orb.png');
    this.loadImage('relic_crystal_normal', 'assets/obstacles/relic_crystal_normal.png');
    this.loadImage('relic_crystal_rare', 'assets/obstacles/relic_crystal_rare.png');
    this.loadImage('relic_guardian_orb', 'assets/obstacles/relic_guardian_orb.png');
    if (typeof OBSTACLE_SPRITES === 'object') {
      Object.entries(OBSTACLE_SPRITES).forEach(([k, src]) => this.loadImage('obs_' + k, src));
    }
  }
};

const MascotRegistry = {
  mode: 'custom_52_copyright_free_roster',
  totalCharacters: AVATARS.length,
  getByAvatarId(avatarId) {
    const idx = normalizeAvatarId(avatarId);
    return AVATARS[idx] || AVATARS[0];
  },
  getScale(avatarId) {
    const av = this.getByAvatarId(avatarId);
    return (av && Number.isFinite(av.scale)) ? av.scale : 1.0;
  },
  getBodyImage(avatarId) {
    return AssetLoader.ensureCharacterLoaded(avatarId);
  },
  getPortraitUrl(avatarId) {
    const av = this.getByAvatarId(avatarId);
    return av.portrait || av.sprite;
  }
};
