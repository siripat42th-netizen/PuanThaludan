// ============================================================================
// Module: src/core/audio.js
// v1.2.2 — Bundled 11 CC0 Royalty-Free Studio BGM Tracks (.wav) +
// Web Audio Gapless Buffer Engine (Host & Mobile/APK Speaker Reliable) +
// Multi-Layer Synth Fallback + Climax Tempo Boost
// ============================================================================

function readStoredVolume(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null || raw === undefined || String(raw).trim() === '') return fallback;
    const v = Number(raw);
    if (!Number.isFinite(v) || v < 0 || v > 1) return fallback;
    return v;
  } catch (e) {
    return fallback;
  }
}

const Sound = {
  enabled: true,
  sfxVolume: readStoredVolume('ptd_sfx_vol_v2', 0.85),
  musicVolume: readStoredVolume('ptd_bgm_vol_v2', 0.85),
  ctx: null,
  _noiseBuf: null,
  _musicGain: null,
  _silentUnlocked: false,

  ensure() {
    if (!this.enabled) return null;
    try {
      try {
        if (typeof navigator !== 'undefined' && navigator.audioSession && navigator.audioSession.type !== 'playback') {
          navigator.audioSession.type = 'playback';
        }
      } catch (e) {}
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state !== 'running') {
        const p = this.ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
      if (this.ctx && !this._silentUnlocked) {
        // Play 1-sample silent buffer inside user gesture to guarantee iOS/Android speaker unlock
        try {
          const b = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
          const s = this.ctx.createBufferSource();
          s.buffer = b;
          s.connect(this.ctx.destination);
          s.start(0);
          if (this.ctx.state === 'running') this._silentUnlocked = true;
        } catch (e) {}
      }
      return this.ctx;
    } catch (e) { return null; }
  },

  getMusicGain() {
    const ctx = this.ensure();
    if (!ctx) return null;
    if (!this._musicGain || this._musicGain.context !== ctx) {
      this._musicGain = ctx.createGain();
      this._musicGain.gain.setValueAtTime(Math.max(0, Math.min(1, this.musicVolume * 0.90)), ctx.currentTime);
      this._musicGain.connect(ctx.destination);
    }
    return this._musicGain;
  },

  _getNoiseBuffer(ctx) {
    if (this._noiseBuf && this._noiseBuf.sampleRate === ctx.sampleRate) return this._noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.15);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
    return buf;
  },

  tone(freq, dur = 0.12, type = 'sine', vol = 0.12, delay = 0, channel = 'sfx') {
    const ctx = this.ensure();
    if (!ctx || !freq) return;
    const chGain = channel === 'music' ? this.musicVolume : this.sfxVolume;
    const mobBoost = (channel !== 'music' && typeof isStandaloneMobile !== 'undefined' && isStandaloneMobile) ? 1.32 : 1.0;
    const finalVol = Math.min(0.95, vol * chGain * mobBoost);
    if (finalVol <= 0.0005) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(Math.max(0.001, finalVol), now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.02, dur));
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + Math.max(0.025, dur));
    } catch (e) {}
  },

  kick(vol = 0.09, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const finalVol = vol * this.musicVolume;
    if (finalVol <= 0.0005) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.10);
      gain.gain.setValueAtTime(finalVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.12);
    } catch (e) {}
  },

  snare(vol = 0.055, isHat = false) {
    const ctx = this.ensure();
    if (!ctx) return;
    const finalVol = vol * this.musicVolume;
    if (finalVol <= 0.0005) return;
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this._getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = isHat ? 'highpass' : 'bandpass';
      filter.frequency.setValueAtTime(isHat ? 6200 : 1800, now);
      const gain = ctx.createGain();
      const dur = isHat ? 0.035 : 0.09;
      gain.gain.setValueAtTime(finalVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      src.start(now); src.stop(now + dur + 0.01);
    } catch (e) {}
  },

  playCountdown(isGo = false) {
    if (isGo) { this.tone(784, 0.12, 'triangle', 0.16); this.tone(1046, 0.24, 'triangle', 0.16, 0.08); }
    else { this.tone(523, 0.12, 'sine', 0.14); }
  },
  playHit() { this.tone(523, 0.08, 'triangle', 0.13); this.tone(784, 0.11, 'triangle', 0.13, 0.04); },
  playPerfect() { this.tone(587, 0.09, 'sine', 0.15); this.tone(880, 0.12, 'sine', 0.15, 0.06); this.tone(1174, 0.18, 'triangle', 0.15, 0.12); },
  playMiss() { this.tone(220, 0.14, 'sawtooth', 0.12); this.tone(145, 0.2, 'sawtooth', 0.12, 0.08); },
  playBeat(accent) { this.tone(accent ? 180 : 120, 0.07, 'square', accent ? 0.09 : 0.05); },
  playWarn() { this.tone(660, 0.1, 'sawtooth', 0.12); this.tone(880, 0.14, 'sawtooth', 0.12, 0.12); },
  playGrowl() { this.tone(110, 0.26, 'sawtooth', 0.15); this.tone(82, 0.28, 'sawtooth', 0.15, 0.09); },
  playBlast() { this.tone(420, 0.11, 'sawtooth', 0.14); this.tone(180, 0.22, 'sawtooth', 0.13, 0.07); this.tone(90, 0.28, 'triangle', 0.13, 0.16); },
  playFall() { this.tone(440, 0.12, 'sine', 0.12); this.tone(260, 0.15, 'sine', 0.12, 0.09); this.tone(130, 0.2, 'triangle', 0.12, 0.18); },
  playWin() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.15, i * 0.1)); },
  playCrowdCheer() {
    [523, 659, 784, 988, 1046].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.09, i * 0.045));
    [659, 880, 1175].forEach((f, i) => this.tone(f, 0.22, 'sine', 0.07, 0.16 + i * 0.05));
  },
  playBossSfx(mk) {
    if (mk === 'dragon') { this.tone(95, 0.32, 'sawtooth', 0.16); this.tone(68, 0.35, 'sawtooth', 0.14, 0.08); }
    else if (mk === 'cat') { this.tone(620, 0.10, 'sawtooth', 0.12); this.tone(420, 0.18, 'sawtooth', 0.12, 0.09); }
    else if (mk === 'owl') { this.tone(540, 0.12, 'sine', 0.14); this.tone(380, 0.16, 'sine', 0.13, 0.12); }
    else if (mk === 'ghost') { this.tone(740, 0.18, 'sine', 0.10); this.tone(520, 0.22, 'sine', 0.10, 0.11); }
    else if (mk === 'witch') { this.tone(880, 0.10, 'triangle', 0.11); this.tone(1175, 0.14, 'triangle', 0.10, 0.08); }
    else if (mk === 'robot') { this.tone(920, 0.07, 'square', 0.09); this.tone(640, 0.09, 'square', 0.09, 0.07); }
    else if (mk === 'octopus') { this.tone(240, 0.14, 'sine', 0.14); this.tone(180, 0.18, 'triangle', 0.13, 0.09); }
    else { this.tone(110, 0.26, 'sawtooth', 0.15); this.tone(82, 0.28, 'sawtooth', 0.15, 0.09); }
  }
};

// Bundled 100% Original CC0 Royalty-Free Music Tracks for Every Stage (gapless 8-bar loops)
const BGM_AUDIO_FILES = {
  stage: 'assets/audio/bgm_stage.wav',
  dance: 'assets/audio/bgm_dance.wav',
  dance_2: 'assets/audio/bgm_dance_2.wav',
  dance_3: 'assets/audio/bgm_dance_3.wav',
  aeiou: 'assets/audio/bgm_aeiou.wav',
  aeiou_red: 'assets/audio/bgm_aeiou_red.wav',
  dash_1: 'assets/audio/bgm_dash_1.wav',
  dash_2: 'assets/audio/bgm_dash_2.wav',
  dash_3: 'assets/audio/bgm_dash_3.wav',
  dash_4: 'assets/audio/bgm_dash_4.wav',
  dash_5: 'assets/audio/bgm_dash_5.wav',
  dash_6: 'assets/audio/bgm_dash_6.wav',
  dash_7: 'assets/audio/bgm_dash_7.wav',
  dash_8: 'assets/audio/bgm_dash_8.wav',
  trivia: 'assets/audio/bgm_trivia.wav',
  trivia_hard: 'assets/audio/bgm_trivia_hard.wav',
  victory: 'assets/audio/bgm_victory.wav',
  relic_rush: 'assets/audio/bgm_relic_rush.wav',
  fair_judgment: 'assets/audio/bgm_fair_judgment.wav'
};

// Multi-Layer Studio Synth Fallback Tracks (used if offline/audio file decode unavailable)
const BGM_TRACKS = {
  stage: {
    title: 'คาร์นิวัลเวทีปาร์ตี้',
    bpm: 122, leadType: 'triangle', arpType: 'sine', bassType: 'triangle', vol: 0.050,
    lead:  [523, 0, 659, 784, 880, 0, 784, 659, 587, 659, 784, 0, 1046, 0, 880, 784],
    arp:   [262, 330, 392, 523, 294, 349, 440, 587, 247, 294, 392, 494, 262, 330, 392, 523],
    bass:  [131, 0, 131, 196, 147, 0, 147, 220, 123, 0, 147, 196, 131, 165, 196, 0],
    kick:  [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
  },
  dance: {
    title: 'ดิสโก้แดนซ์เร่งจังหวะ',
    bpm: 132, leadType: 'square', arpType: 'triangle', bassType: 'sawtooth', vol: 0.044,
    lead:  [440, 523, 659, 880, 784, 659, 587, 659, 784, 880, 1046, 880, 784, 659, 587, 523],
    arp:   [220, 330, 440, 330, 262, 392, 523, 392, 294, 440, 587, 440, 330, 392, 494, 392],
    bass:  [110, 110, 220, 110, 131, 131, 262, 131, 147, 147, 294, 147, 165, 165, 196, 147],
    kick:  [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
    hat:   [0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1]
  },
  aeiou: {
    title: 'ย่องเงียบระทึกใจ',
    bpm: 114, leadType: 'triangle', arpType: 'sine', bassType: 'triangle', vol: 0.046,
    lead:  [330, 0, 349, 0, 392, 0, 349, 330, 294, 0, 330, 0, 392, 440, 392, 0],
    arp:   [165, 0, 247, 0, 196, 0, 247, 0, 147, 0, 220, 0, 165, 0, 247, 294],
    bass:  [110, 0, 0, 110, 116, 0, 0, 110, 98, 0, 0, 98, 110, 0, 165, 0],
    kick:  [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
    snare: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1],
    hat:   [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0]
  },
  aeiou_red: {
    title: 'ระทึกขีดสุด! สัตว์ประหลาดจ้อง!',
    bpm: 158, leadType: 'sawtooth', arpType: 'square', bassType: 'sawtooth', vol: 0.042,
    lead:  [466, 494, 466, 0, 523, 494, 466, 440, 466, 523, 554, 523, 466, 440, 415, 0],
    arp:   [233, 311, 233, 311, 247, 330, 247, 330, 233, 311, 277, 311, 220, 294, 208, 0],
    bass:  [110, 110, 116, 110, 123, 123, 116, 110, 110, 116, 123, 131, 116, 110, 104, 98],
    kick:  [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1],
    snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0],
    hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
  },
  dash_1: {
    title: 'สะพานไม้ผุผจญภัยสุดมัน',
    bpm: 140, leadType: 'triangle', arpType: 'square', bassType: 'triangle', vol: 0.048,
    lead:  [523, 659, 784, 659, 880, 784, 659, 587, 659, 784, 988, 880, 784, 659, 587, 523],
    arp:   [262, 330, 392, 523, 294, 349, 440, 587, 330, 392, 494, 659, 294, 392, 494, 392],
    bass:  [131, 131, 196, 131, 147, 147, 220, 147, 165, 165, 247, 165, 196, 175, 165, 147],
    kick:  [1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat:   [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1]
  },
  dash_2: {
    title: 'ฝ่าพายุคลั่งต้านแรงลม',
    bpm: 148, leadType: 'sawtooth', arpType: 'triangle', bassType: 'sawtooth', vol: 0.042,
    lead:  [392, 466, 523, 587, 622, 587, 523, 466, 523, 587, 698, 622, 587, 523, 466, 392],
    arp:   [196, 233, 294, 392, 208, 262, 311, 415, 233, 294, 349, 466, 196, 233, 294, 349],
    bass:  [98, 98, 147, 98, 104, 104, 156, 104, 116, 116, 175, 116, 147, 131, 116, 98],
    kick:  [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1],
    hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
  },
  dash_3: {
    title: 'สไลด์เดือดลานน้ำแข็งคริสตัล',
    bpm: 134, leadType: 'sine', arpType: 'triangle', bassType: 'triangle', vol: 0.052,
    lead:  [784, 988, 1175, 1046, 988, 880, 784, 659, 784, 988, 1318, 1175, 1046, 988, 880, 784],
    arp:   [392, 494, 587, 784, 330, 392, 494, 659, 294, 392, 494, 587, 330, 440, 523, 659],
    bass:  [196, 0, 247, 196, 165, 0, 196, 165, 147, 0, 196, 147, 165, 196, 220, 196],
    kick:  [1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat:   [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1]
  },
  dash_4: {
    title: 'เดือดสุดขีด! ดงหินกลิ้งและระเบิด',
    bpm: 154, leadType: 'square', arpType: 'sawtooth', bassType: 'sawtooth', vol: 0.042,
    lead:  [440, 523, 587, 659, 784, 659, 587, 523, 440, 523, 659, 784, 880, 784, 659, 587],
    arp:   [220, 262, 330, 440, 247, 294, 392, 494, 262, 330, 392, 523, 294, 349, 440, 587],
    bass:  [110, 110, 110, 131, 147, 147, 131, 110, 98, 98, 110, 131, 147, 165, 175, 165],
    kick:  [1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1],
    snare: [0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1],
    hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
  },
  dash_5: {
    title: 'โรงงานสายพานจักรกล',
    bpm: 136, leadType: 'triangle', arpType: 'square', bassType: 'sawtooth', vol: 0.048,
    lead:  [523, 659, 784, 659, 1046, 784, 659, 587, 587, 740, 880, 740, 1175, 880, 740, 659],
    arp:   [262, 330, 392, 523, 294, 349, 440, 587, 330, 392, 494, 659, 262, 330, 392, 523],
    bass:  [131, 262, 131, 196, 147, 294, 147, 220, 165, 330, 165, 247, 131, 262, 196, 147],
    kick:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
  },
  dash_6: {
    title: 'ทะเลทรายทรายดูดปริศนา',
    bpm: 130, leadType: 'triangle', arpType: 'sine', bassType: 'triangle', vol: 0.048,
    lead:  [659, 698, 831, 698, 659, 587, 659, 0, 698, 831, 988, 831, 698, 659, 587, 0],
    arp:   [330, 415, 494, 659, 349, 440, 523, 698, 330, 415, 494, 659, 294, 349, 440, 587],
    bass:  [165, 0, 165, 247, 175, 0, 175, 262, 165, 0, 165, 247, 147, 0, 165, 196],
    kick:  [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
    hat:   [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1]
  },
  dash_7: {
    title: 'ปราสาทเลเซอร์ไซเบอร์',
    bpm: 146, leadType: 'sawtooth', arpType: 'square', bassType: 'sawtooth', vol: 0.046,
    lead:  [587, 880, 1175, 1046, 880, 698, 587, 0, 523, 784, 1046, 932, 784, 659, 523, 0],
    arp:   [294, 349, 440, 587, 262, 311, 392, 523, 233, 294, 349, 466, 294, 349, 440, 587],
    bass:  [147, 147, 220, 147, 131, 131, 196, 131, 117, 117, 175, 117, 147, 165, 196, 220],
    kick:  [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
    hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
  },
  dash_8: {
    title: 'สะพานอวกาศไร้แรงโน้มถ่วง',
    bpm: 140, leadType: 'sine', arpType: 'triangle', bassType: 'triangle', vol: 0.052,
    lead:  [784, 988, 1175, 1568, 1319, 1175, 988, 784, 659, 784, 988, 1319, 1175, 988, 784, 659],
    arp:   [392, 494, 587, 784, 330, 392, 494, 659, 262, 330, 392, 523, 294, 370, 440, 587],
    bass:  [196, 0, 294, 196, 165, 0, 247, 165, 131, 0, 196, 131, 147, 0, 220, 147],
    kick:  [1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat:   [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1]
  },
  relic_rush: {
    title: 'ลานผลึกข้ามมิติเร่งสปีด',
    bpm: 142, leadType: 'triangle', arpType: 'sine', bassType: 'sawtooth', vol: 0.046,
    lead:  [587, 740, 880, 1175, 988, 880, 740, 659, 587, 740, 988, 1175, 1318, 1175, 988, 880],
    arp:   [294, 370, 440, 587, 247, 330, 392, 494, 220, 294, 370, 440, 247, 330, 440, 587],
    bass:  [147, 147, 220, 147, 123, 123, 196, 123, 110, 110, 165, 110, 147, 165, 196, 220],
    kick:  [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
    hat:   [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1]
  },
  fair_judgment: {
    title: 'ศาลาตราชั่งดาราจักร',
    bpm: 108, leadType: 'sine', arpType: 'triangle', bassType: 'triangle', vol: 0.044,
    lead:  [392, 0, 440, 494, 523, 0, 494, 440, 392, 0, 349, 392, 440, 0, 523, 494],
    arp:   [196, 247, 294, 392, 220, 262, 330, 440, 175, 220, 262, 349, 196, 247, 294, 392],
    bass:  [98, 0, 147, 0, 110, 0, 165, 0, 87, 0, 131, 0, 98, 0, 147, 131],
    kick:  [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat:   [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1]
  },
  dance_2: {
    title: 'ยูโรแดนซ์คลับสปีด',
    bpm: 138, leadType: 'sawtooth', arpType: 'triangle', bassType: 'sawtooth', vol: 0.056,
    lead:  [587, 698, 880, 784, 698, 659, 587, 0, 587, 698, 932, 880, 784, 698, 587, 0],
    arp:   [294, 440, 587, 440, 349, 466, 587, 466, 349, 523, 698, 523, 330, 494, 659, 494],
    bass:  [147, 294, 147, 294, 117, 233, 117, 233, 175, 349, 175, 349, 131, 262, 131, 262],
    kick:  [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
    hat:   [0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1]
  },
  dance_3: {
    title: 'ไฮเปอร์ดิสโก้เฟสติวัล',
    bpm: 144, leadType: 'square', arpType: 'sine', bassType: 'sawtooth', vol: 0.056,
    lead:  [784, 988, 1175, 1568, 1319, 1175, 988, 0, 740, 880, 1175, 1480, 1175, 988, 880, 0],
    arp:   [392, 494, 587, 784, 294, 370, 440, 587, 330, 392, 494, 659, 262, 330, 392, 523],
    bass:  [196, 392, 196, 392, 147, 294, 147, 294, 165, 330, 165, 330, 131, 262, 147, 294],
    kick:  [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
    hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
  },
  trivia_hard: {
    title: 'รู้มั้ย? โค้งสุดท้ายสุดระทึก',
    bpm: 134, leadType: 'sawtooth', arpType: 'triangle', bassType: 'sawtooth', vol: 0.068,
    lead:  [659, 784, 988, 0, 932, 784, 659, 0, 659, 784, 1175, 1319, 988, 784, 659, 0],
    arp:   [330, 0, 494, 0, 392, 0, 494, 0, 262, 0, 392, 0, 247, 0, 370, 0],
    bass:  [165, 0, 165, 247, 165, 0, 196, 247, 131, 0, 131, 196, 123, 0, 185, 247],
    kick:  [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
  },
  trivia: {
    bpm: 120, vol: 0.085, leadType: 'triangle', bassType: 'sawtooth', arpType: 'sine',
    lead: [440, 587, 698, 0, 659, 587, 440, 0, 587, 784, 932, 0, 880, 784, 587, 0],
    arp:  [587, 0, 880, 0, 698, 0, 880, 0, 784, 0, 932, 0, 880, 0, 698, 0],
    bass: [146, 0, 146, 220, 146, 0, 196, 220, 196, 0, 196, 293, 196, 0, 220, 174],
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    snare:[0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    hat:  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
  },
  victory: {
    title: 'แฟนแฟร์ฉลองแชมป์ป่วนทะลุด่าน',
    bpm: 128, leadType: 'triangle', arpType: 'sine', bassType: 'triangle', vol: 0.052,
    lead:  [523, 659, 784, 1046, 0, 880, 988, 1046, 1175, 1046, 880, 784, 880, 988, 1046, 0],
    arp:   [262, 330, 392, 523, 349, 440, 523, 698, 392, 494, 587, 784, 262, 392, 523, 784],
    bass:  [131, 0, 196, 131, 175, 0, 220, 175, 196, 0, 247, 196, 131, 196, 262, 0],
    kick:  [1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
    hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
  }
};

const SILENT_WAV_DATA_URI = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

const MusicEngine = {
  enabled: true,
  currentTrack: null,
  climaxMode: false,
  stepIdx: 0,
  timerId: null,
  unlocked: false,
  audioEl: null,
  _sharedAudioEl: null,
  _htmlPrimed: false,
  _pendingGestureRetry: false,
  onMobileUnlock: null,
  bufferCache: new Map(),
  bufferLoading: new Set(),
  activeBufferSource: null,
  audioUnavailable: new Set(),
  usingRealAudio: false,
  _loadingKey: null,
  _loadingGen: 0,
  _playGen: 0,
  _preloadPromises: new Map(),

  _getSharedHtmlAudio() {
    if (typeof Audio !== 'function') return null;
    if (!this._sharedAudioEl) {
      const el = new Audio();
      el.loop = true;
      el.preload = 'auto';
      try { el.setAttribute('playsinline', ''); el.setAttribute('webkit-playsinline', ''); } catch (e) {}
      this._sharedAudioEl = el;
    }
    return this._sharedAudioEl;
  },

  _primeHtmlAudio() {
    if (this._htmlPrimed || typeof Audio !== 'function') return;
    // Prepare shared element without overwriting/pausing active music playback!
    this._getSharedHtmlAudio();
    try {
      const primer = new Audio(SILENT_WAV_DATA_URI);
      primer.muted = true;
      try { primer.setAttribute('playsinline', ''); primer.setAttribute('webkit-playsinline', ''); } catch (e) {}
      const p = primer.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          try { primer.pause(); primer.src = ''; } catch (e) {}
          this._htmlPrimed = true;
        }).catch(() => {});
      } else {
        try { primer.pause(); } catch (e) {}
        this._htmlPrimed = true;
      }
    } catch (e) {}
  },

  _isApkEnv() {
    try {
      return Boolean(window.PTD_ANDROID_APK) || (window.location && window.location.hostname === 'appassets.androidplatform.net');
    } catch (e) { return false; }
  },

  _isMobileUserActive() {
    return (typeof isStandaloneMobile !== 'undefined' && isStandaloneMobile) || Boolean(typeof window !== 'undefined' && window.MOBILE_STANDALONE);
  },

  isLoadingCurrentTrack() {
    return Boolean(this._loadingKey && this._loadingKey === this.currentTrack && this._loadingGen === this._playGen);
  },

  unlock() {
    this.unlocked = true;
    const ctx = Sound.ensure();
    const resumeAndPlay = () => {
      if (!this.enabled || !Sound.enabled) return;
      if (this.currentTrack) {
        // Do NOT cancel an active in-flight fetch/decode for the same track on multi-event taps!
        if (this.isLoadingCurrentTrack()) return;
        const ctxStopped = Boolean(this.activeBufferSource && Sound.ctx && Sound.ctx.state !== 'running');
        if (this._pendingGestureRetry || ctxStopped || (!this.timerId && !this.usingRealAudio)) {
          this._pendingGestureRetry = false;
          this._startPlayback();
        } else if (this.audioEl && this.audioEl.paused) {
          try {
            const rp = this.audioEl.play();
            if (rp && typeof rp.catch === 'function') rp.catch(() => { this._pendingGestureRetry = true; });
          } catch (e) {}
        }
      }
    };
    if (ctx && ctx.state !== 'running') {
      try {
        const rp = ctx.resume();
        if (rp && typeof rp.then === 'function') rp.then(resumeAndPlay).catch(() => {});
      } catch (e) {}
    }
    if (!this._isApkEnv()) this._primeHtmlAudio();
    resumeAndPlay();
    if (typeof this.onMobileUnlock === 'function') {
      try { this.onMobileUnlock(); } catch (e) {}
    }
  },

  setTrack(trackKey, isClimax = false) {
    if (!BGM_TRACKS[trackKey]) trackKey = 'stage';
    const changedTrack = this.currentTrack !== trackKey;
    const changedClimax = this.climaxMode !== Boolean(isClimax);
    if (!changedTrack && !changedClimax) {
      if (this.enabled && Sound.enabled && this.unlocked && !this.timerId && !this.usingRealAudio && !this.isLoadingCurrentTrack()) {
        this._startPlayback();
      }
      return;
    }
    this.currentTrack = trackKey;
    this.climaxMode = Boolean(isClimax);
    if (changedTrack) {
      this.stepIdx = 0;
      this._stopAll();
      if (this.enabled && Sound.enabled && this.unlocked) this._startPlayback();
    } else if (this.usingRealAudio) {
      const rate = this.climaxMode ? 1.09 : 1.0;
      if (this.activeBufferSource && Sound.ctx) {
        try { this.activeBufferSource.playbackRate.setTargetAtTime(rate, Sound.ctx.currentTime, 0.12); } catch (e) {}
      } else if (this.audioEl) {
        try { this.audioEl.playbackRate = rate; } catch (e) {}
      }
    } else if (this.enabled && Sound.enabled && this.unlocked) {
      this._startSynthLoop();
    }
  },

  _stopAudioFile() {
    this.usingRealAudio = false;
    if (this.activeBufferSource) {
      try { this.activeBufferSource.stop(); this.activeBufferSource.disconnect(); } catch (e) {}
      this.activeBufferSource = null;
    }
    if (this.audioEl) {
      try { this.audioEl.pause(); this.audioEl.currentTime = 0; } catch (e) {}
      this.audioEl = null;
    }
  },

  _stopSynthLoop() {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  },

  _stopAll() {
    this._playGen++;
    this._loadingKey = null;
    this._loadingGen = 0;
    this._stopAudioFile();
    this._stopSynthLoop();
  },

  _playDecodedBuffer(key, audioBuf, gen) {
    if (gen !== this._playGen || this.currentTrack !== key || !this.enabled || !Sound.enabled) return;
    const ctx = Sound.ensure();
    const mGain = Sound.getMusicGain();
    if (!ctx || !mGain) {
      this._startSynthLoop();
      return;
    }
    this._stopAudioFile();
    this._stopSynthLoop();
    const launchNode = () => {
      if (gen !== this._playGen || this.currentTrack !== key || !this.enabled || !Sound.enabled) return;
      try {
        this._stopAudioFile();
        this._stopSynthLoop();
        const srcNode = ctx.createBufferSource();
        srcNode.buffer = audioBuf;
        srcNode.loop = true;
        srcNode.playbackRate.setValueAtTime(this.climaxMode ? 1.09 : 1.0, ctx.currentTime);
        srcNode.connect(mGain);
        srcNode.start(0);
        this.activeBufferSource = srcNode;
        this.usingRealAudio = true;
        this._pendingGestureRetry = (ctx.state !== 'running');
        this.syncVolume();
      } catch (e) {
        this._startSynthLoop();
      }
    };
    if (ctx.state !== 'running') {
      try {
        const rp = ctx.resume();
        if (rp && typeof rp.then === 'function') {
          rp.then(launchNode).catch(() => {
            this._pendingGestureRetry = true;
            if (!this._isApkEnv()) this._playHtmlAudioFallback(key, BGM_AUDIO_FILES[key], gen);
            else this._startSynthLoop();
          });
          return;
        }
      } catch (e) {}
    }
    launchNode();
  },

  _playHtmlAudioFallback(key, src, gen) {
    if (gen !== this._playGen || this.currentTrack !== key || !this.enabled || !Sound.enabled) return;
    const el = this._getSharedHtmlAudio();
    if (!el) {
      this._startSynthLoop();
      return;
    }
    try {
      this._stopSynthLoop();
      if (this.activeBufferSource) {
        try { this.activeBufferSource.stop(); this.activeBufferSource.disconnect(); } catch (e) {}
        this.activeBufferSource = null;
      }
      el.muted = false;
      el.loop = true;
      el.preload = 'auto';
      el.volume = Math.max(0, Math.min(1, Sound.musicVolume * 0.85));
      el.playbackRate = this.climaxMode ? 1.09 : 1.0;
      let fellBack = false;
      const onLoadErr = () => {
        if (fellBack || gen !== this._playGen) return;
        fellBack = true;
        this.audioUnavailable.add(key);
        if (this.audioEl === el) this._stopAudioFile();
        if (gen === this._playGen && this.currentTrack === key && this.enabled && Sound.enabled) {
          this._startSynthLoop();
        }
      };
      const onPlayRejected = (err) => {
        if (fellBack || gen !== this._playGen) return;
        fellBack = true;
        const isAutoplayLock = err && (err.name === 'NotAllowedError' || /not allowed|gesture|interact/i.test(String(err.message || '')));
        if (isAutoplayLock) {
          this._pendingGestureRetry = true;
          this.usingRealAudio = false;
          this._startSynthLoop();
        } else {
          onLoadErr();
        }
      };
      el.onerror = onLoadErr;
      if (el.getAttribute('data-track-src') !== src) {
        el.src = src;
        el.setAttribute('data-track-src', src);
        try { el.load(); } catch (e) {}
      } else {
        try { el.currentTime = 0; } catch (e) {}
      }
      this.audioEl = el;
      this.usingRealAudio = true;
      this._pendingGestureRetry = false;
      const p = el.play();
      if (p && typeof p.catch === 'function') p.catch(onPlayRejected);
    } catch (e) {
      this._pendingGestureRetry = true;
      this._startSynthLoop();
    }
  },

  // Fetch/decode a Dash soundtrack during the current stage so the next
  // scene does not trigger a simultaneous music decode on its first frame.
  preloadTrack(trackKey) {
    const key = String(trackKey || '');
    const src = BGM_AUDIO_FILES[key];
    if (!src || this.bufferCache.has(key)) return Promise.resolve(this.bufferCache.get(key) || null);
    if (this._preloadPromises.has(key)) return this._preloadPromises.get(key);
    // Mobile browsers that already primed HTMLAudio use that path instead;
    // pre-decoding another WebAudio copy would waste memory and bandwidth.
    if (this._isMobileUserActive() && !this._isApkEnv()) return Promise.resolve(null);
    if (typeof fetch !== 'function' || !window.location || window.location.protocol === 'file:') return Promise.resolve(null);
    const ctx = Sound.ensure();
    if (!ctx || typeof ctx.decodeAudioData !== 'function') return Promise.resolve(null);

    this.bufferLoading.add(key);
    const task = fetch(src)
      .then(res => { if (!res.ok) throw new Error('HTTP ' + res.status); return res.arrayBuffer(); })
      .then(ab => new Promise((resolve, reject) => {
        let settled = false;
        const ok = buffer => { if (!settled) { settled = true; resolve(buffer); } };
        const fail = error => { if (!settled) { settled = true; reject(error || new Error('Audio decode failed')); } };
        try {
          const result = ctx.decodeAudioData(ab, ok, fail);
          if (result && typeof result.then === 'function') result.then(ok, fail);
        } catch (err) { fail(err); }
      }))
      .then(buffer => { this.bufferCache.set(key, buffer); return buffer; })
      .catch(() => null)
      .finally(() => {
        this.bufferLoading.delete(key);
        this._preloadPromises.delete(key);
      });
    this._preloadPromises.set(key, task);
    return task;
  },

  _startPlayback() {
    if (!this.enabled || !Sound.enabled) return;
    const key = this.currentTrack;
    const src = BGM_AUDIO_FILES[key];
    const gen = ++this._playGen;

    // Inside Android APK, WebViewAssetLoader lacks Range headers so always use Web Audio fetch+decode.
    // On mobile web browsers, use pre-unlocked HTML5 <audio> for the media speaker channel.
    const isApk = this._isApkEnv();
    const preferHtmlMedia = !isApk && this._isMobileUserActive() && this._htmlPrimed;
    if (preferHtmlMedia && src && !this.audioUnavailable.has(key)) {
      this._playHtmlAudioFallback(key, src, gen);
      return;
    }

    if (src && !this.audioUnavailable.has(key)) {
      if (this.bufferCache.has(key)) {
        this._playDecodedBuffer(key, this.bufferCache.get(key), gen);
        return;
      }
      const pendingPreload = this._preloadPromises.get(key);
      if (pendingPreload) {
        this._loadingKey = key;
        this._loadingGen = gen;
        pendingPreload.then(audioBuf => {
          if (this._loadingGen === gen) { this._loadingKey = null; this._loadingGen = 0; }
          if (gen !== this._playGen || this.currentTrack !== key || !this.enabled || !Sound.enabled) return;
          if (audioBuf) this._playDecodedBuffer(key, audioBuf, gen);
          else this._playHtmlAudioFallback(key, src, gen);
        });
        return;
      }
      const ctx = Sound.ensure();
      if (ctx && typeof fetch === 'function' && window.location.protocol !== 'file:') {
        this._loadingKey = key;
        this._loadingGen = gen;
        fetch(src)
          .then(res => {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.arrayBuffer();
          })
          .then(ab => new Promise((resolve, reject) => {
            try {
              const p = ctx.decodeAudioData(ab, resolve, reject);
              if (p && typeof p.then === 'function') p.then(resolve, reject);
            } catch (err) { reject(err); }
          }))
          .then(audioBuf => {
            if (this._loadingGen === gen) { this._loadingKey = null; this._loadingGen = 0; }
            this.bufferCache.set(key, audioBuf);
            this._playDecodedBuffer(key, audioBuf, gen);
          })
          .catch(() => {
            if (this._loadingGen === gen) { this._loadingKey = null; this._loadingGen = 0; }
            this._playHtmlAudioFallback(key, src, gen);
          });
        return;
      }
      this._playHtmlAudioFallback(key, src, gen);
      return;
    }
    this._startSynthLoop();
  },

  _startSynthLoop() {
    this._stopSynthLoop();
    const tr = BGM_TRACKS[this.currentTrack];
    if (!tr || !this.enabled || !Sound.enabled) return;
    const bpm = this.climaxMode ? Math.round(tr.bpm * 1.11) : tr.bpm;
    const stepMs = Math.max(78, Math.round((60000 / bpm) / 2));
    this.timerId = setInterval(() => this._tick(), stepMs);
  },

  _tick() {
    if (!this.enabled || !Sound.enabled) { this._stopAll(); return; }
    const tr = BGM_TRACKS[this.currentTrack];
    if (!tr) return;
    const ctx = Sound.ensure();
    if (!ctx || ctx.state !== 'running') return;
    const i = this.stepIdx % tr.lead.length;
    const leadFreq = tr.lead[i];
    const arpFreq = tr.arp ? tr.arp[i] : 0;
    const bassFreq = tr.bass[i];
    const hasKick = tr.kick[i];
    const hasSnare = tr.snare ? tr.snare[i] : 0;
    const hasHat = tr.hat ? tr.hat[i] : 0;
    const bpm = this.climaxMode ? tr.bpm * 1.11 : tr.bpm;
    const dur = Math.max(0.08, (60 / bpm) * 0.44);
    const boost = this.climaxMode ? 1.15 : 1.0;

    if (leadFreq > 0) Sound.tone(leadFreq, dur, tr.leadType, tr.vol * boost, 0, 'music');
    if (arpFreq > 0) Sound.tone(arpFreq, dur * 0.72, tr.arpType || 'sine', tr.vol * 0.52 * boost, 0, 'music');
    if (bassFreq > 0) Sound.tone(bassFreq, dur * 1.15, tr.bassType, tr.vol * 0.92, 0, 'music');
    if (hasKick) Sound.kick(tr.vol * 1.9 * boost);
    if (hasSnare) Sound.snare(tr.vol * 1.15 * boost, false);
    if (hasHat) Sound.snare(tr.vol * (this.climaxMode ? 0.55 : 0.38), true);
    this.stepIdx = (this.stepIdx + 1) % tr.lead.length;
  },

  resolveTrackKey(mode, aeiouPhase, dashStageId, partyState, danceRound = 1, triviaQIdx = 0) {
    if (partyState === 'FINAL_RESULTS' || partyState === 'ROUND_RESULTS') return 'victory';
    if (mode === 'relic_rush') return 'relic_rush';
    if (mode === 'trivia') {
      return Number(triviaQIdx) >= 6 ? 'trivia_hard' : 'trivia';
    }
    if (mode === 'fair_judgment') return 'fair_judgment';
    if (mode === 'dance') {
      const r = Number(danceRound) || 1;
      if (r >= 5) return 'dance_3';
      if (r >= 3) return 'dance_2';
      return 'dance';
    }
    if (mode === 'aeiou') return (aeiouPhase === 'red' || aeiouPhase === 'warn') ? 'aeiou_red' : 'aeiou';
    if (mode === 'dash') {
      const sid = Math.max(1, Math.min(8, Number(dashStageId) || 1));
      return 'dash_' + sid;
    }
    return 'stage';
  },

  resolveClimaxForHost() {
    if (typeof HOST === 'undefined') return false;
    if (HOST.mode === 'aeiou' && HOST.aeiou.active && HOST.aeiou.totalTime <= 12) return true;
    if (HOST.mode === 'dash' && HOST.dash.active && HOST.dash.phase === 'play' && HOST.dash.timer <= 10) return true;
    if (HOST.mode === 'dance' && HOST.dance.active && HOST.dance.round >= HOST.dance.totalRounds) return true;
    if (HOST.mode === 'relic_rush' && HOST.relic.active && HOST.relic.timer <= 10) return true;
    if (HOST.mode === 'trivia' && HOST.trivia && HOST.trivia.active && HOST.trivia.phase === 'question' && HOST.trivia.timer <= 4) return true;
    if (HOST.mode === 'fair_judgment' && HOST.fair.active && HOST.fair.phase === 'deliberate' && HOST.fair.timer <= 15) return true;
    return false;
  },

  syncForHost() {
    if (typeof HOST === 'undefined' || !HOST.initialized) return;
    if (typeof PartyDirector !== 'undefined' && PartyDirector.paused) {
      this._stopAll();
      return;
    }
    const pState = (typeof PartyDirector !== 'undefined') ? PartyDirector.state : 'LOBBY';
    const dRound = (HOST.dance && HOST.dance.active) ? (HOST.dance.round || 1) : 1;
    const tQIdx = (HOST.trivia && HOST.trivia.active) ? (HOST.trivia.qIndex || 0) : 0;
    const key = this.resolveTrackKey(HOST.mode, HOST.aeiou.phase, HOST.dash.stageId, pState, dRound, tQIdx);
    const climax = this.resolveClimaxForHost();
    this.setTrack(key, climax);
    if (typeof syncHostMiniSoundBtn === 'function') syncHostMiniSoundBtn();
  },

  syncVolume() {
    const v = Math.max(0, Math.min(1, Sound.musicVolume * 0.90));
    if (Sound._musicGain && Sound.ctx) {
      try {
        Sound._musicGain.gain.setValueAtTime(v, Sound.ctx.currentTime);
        Sound._musicGain.gain.setTargetAtTime(v, Sound.ctx.currentTime, 0.03);
      } catch (e) {}
    }
    if (this.audioEl) {
      try { this.audioEl.volume = v; } catch (e) {}
    }
  },

  stop() {
    this._stopAll();
  }
};

// Continuous gesture unlock for BOTH Host (Desktop/Tablet) and User (Android APK / iOS Safari / Mobile Chrome)
(function bindAudioUnlock() {
  const onGesture = () => {
    MusicEngine.unlock();
    if (typeof HOST !== 'undefined' && HOST.initialized && !isStandaloneMobile && MusicEngine.enabled && Sound.enabled) {
      if (MusicEngine.isLoadingCurrentTrack()) return;
      const notPlaying = !MusicEngine.currentTrack || (!MusicEngine.usingRealAudio && !MusicEngine.timerId) || MusicEngine._pendingGestureRetry;
      if (notPlaying) MusicEngine.syncForHost();
    }
  };
  window.addEventListener('pointerdown', onGesture, { passive: true });
  window.addEventListener('touchstart', onGesture, { passive: true });
  window.addEventListener('touchend', onGesture, { passive: true });
  window.addEventListener('click', onGesture, { passive: true });
  window.addEventListener('keydown', onGesture, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && MusicEngine.unlocked) {
      if (Sound.ctx && Sound.ctx.state !== 'running') {
        try { Sound.ctx.resume().catch(() => {}); } catch (e) {}
      }
      if (MusicEngine.audioEl && MusicEngine.audioEl.paused && MusicEngine.enabled && Sound.enabled) {
        try { MusicEngine.audioEl.play().catch(() => { MusicEngine._pendingGestureRetry = true; }); } catch (e) {}
      }
    }
  });
})();

function syncHostMiniSoundBtn() {
  const b = document.getElementById('btnHostMiniSound');
  if (!b) return;
  const on = Boolean(MusicEngine.enabled && Sound.enabled);
  b.textContent = on ? '🔊' : '🔇';
  b.classList.toggle('sound-off', !on);
}

function toggleSound() {
  Sound.enabled = !Sound.enabled;
  if (!Sound.enabled) MusicEngine.stop();
  else {
    MusicEngine.unlock();
    if (typeof HOST !== 'undefined' && HOST.initialized && !isStandaloneMobile) MusicEngine.syncForHost();
  }
  const btn = document.getElementById('btnSound');
  if (btn) btn.textContent = Sound.enabled ? '🔊 เสียง: เปิด' : '🔇 เสียง: ปิด';
  syncHostMiniSoundBtn();
}

function toggleMusic() {
  MusicEngine.enabled = !MusicEngine.enabled;
  if (!MusicEngine.enabled) MusicEngine.stop();
  else {
    MusicEngine.unlock();
    if (typeof HOST !== 'undefined' && HOST.initialized && !isStandaloneMobile) MusicEngine.syncForHost();
  }
  const btn = document.getElementById('btnMusic');
  if (btn) btn.textContent = MusicEngine.enabled ? '🎵 เพลง: เปิด' : '🔇 เพลง: ปิด';
  syncHostMiniSoundBtn();
}

function setSfxVolume(val) {
  const n = Math.max(0, Math.min(1, Number(val) / 100));
  Sound.sfxVolume = Number.isFinite(n) ? n : 0.85;
  try { localStorage.setItem('ptd_sfx_vol_v2', String(Sound.sfxVolume)); } catch (e) {}
  const lbl = document.getElementById('sfxVolLabel');
  if (lbl) lbl.textContent = Math.round(Sound.sfxVolume * 100) + '%';
}

function setMusicVolume(val) {
  const n = Math.max(0, Math.min(1, Number(val) / 100));
  Sound.musicVolume = Number.isFinite(n) ? n : 0.85;
  try { localStorage.setItem('ptd_bgm_vol_v2', String(Sound.musicVolume)); } catch (e) {}
  MusicEngine.syncVolume();
  const lbl = document.getElementById('musicVolLabel');
  if (lbl) lbl.textContent = Math.round(Sound.musicVolume * 100) + '%';
}
