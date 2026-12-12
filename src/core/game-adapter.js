// ============================================================================
// Module: src/core/game-adapter.js
// ============================================================================

const GameRegistry = {
  adapters: new Map(),
  register(modeKey, adapter) { this.adapters.set(modeKey, adapter); },
  get(modeKey) { return this.adapters.get(modeKey) || null; },
  stopAll(silent = true) {
    this.adapters.forEach(ad => { if (typeof ad.stop === 'function') ad.stop(silent); });
    if (typeof PracticeMode !== 'undefined') PracticeMode.end({ silent: Boolean(silent) });
  },
  resetAll() {
    this.adapters.forEach(ad => { if (typeof ad.reset === 'function') ad.reset(); });
    if (typeof PracticeMode !== 'undefined') PracticeMode.end({ silent: true });
  }
};
