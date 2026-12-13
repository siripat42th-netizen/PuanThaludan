// ============================================================================
// Module: src/core/host-input.js
// Host Local Player Keyboard Controls with Focus Guard & Blur Key-Release
// ============================================================================

const HostInputAdapter = {
  heldKeys: new Set(),
  bound: false,
  lastCheerAt: 0,
  _gpPrev: {},

  isFocusBlocked() {
    const ae = document.activeElement;
    if (ae) {
      const tag = (ae.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || ae.isContentEditable) return true;
    }
    // Block gameplay keys while any blocking dialog modal is open
    const modals = ['qrModal', 'leaderModal', 'partySettingsModal', 'confirmModal', 'diagModal', 'guideModal'];
    for (const id of modals) {
      const el = document.getElementById(id);
      if (el && el.classList.contains('open')) return true;
    }
    return false;
  },

  getHostPlayer() {
    if (!HOST.hostProfile.participating) return null;
    return HOST.players.get(HOST_PLAYER_ID) || null;
  },

  dispatch(msg) {
    const hp = this.getHostPlayer();
    if (!hp) return;
    if (PartyDirector.isInputLocked()) return;
    const adapter = GameRegistry.get(HOST.mode);
    if (adapter && typeof adapter.handleInput === 'function') {
      adapter.handleInput(hp, msg);
    }
  },

  syncContinuousAxes() {
    const hp = this.getHostPlayer();
    if (!hp) return;
    if (PartyDirector.isInputLocked()) {
      hp.vx = 0; hp.vy = 0; hp.holding = false; hp.dashDirX = 0; hp.dashDirY = 0;
      return;
    }

    const up = this.heldKeys.has('ArrowUp') || this.heldKeys.has('KeyW');
    const down = this.heldKeys.has('ArrowDown') || this.heldKeys.has('KeyS');
    const left = this.heldKeys.has('ArrowLeft') || this.heldKeys.has('KeyA');
    const right = this.heldKeys.has('ArrowRight') || this.heldKeys.has('KeyD');
    const action = this.heldKeys.has('Space') || right;

    if (HOST.mode === 'stage') {
      const dx = (right ? 1 : 0) - (left ? 1 : 0);
      const dy = (down ? 1 : 0) - (up ? 1 : 0);
      const len = Math.hypot(dx, dy);
      this.dispatch({ type: 'move', dx: len > 0 ? dx / len : 0, dy: len > 0 ? dy / len : 0 });
    } else if (HOST.mode === 'aeiou') {
      this.dispatch({ type: 'aeiou_hold', holding: action });
    } else if (HOST.mode === 'dash') {
      const dx = (right ? 1 : 0) - (left ? 1 : 0);
      const dy = (down ? 1 : 0) - (up ? 1 : 0);
      const len = Math.hypot(dx, dy);
      this.dispatch({ type: 'dash_move', dx: len > 0 ? dx / len : 0, dy: len > 0 ? dy / len : 0 });
    } else if (HOST.mode === 'relic_rush') {
      const dx = (right ? 1 : 0) - (left ? 1 : 0);
      const dy = (down ? 1 : 0) - (up ? 1 : 0);
      const len = Math.hypot(dx, dy);
      this.dispatch({ type: 'relic_move', dx: len > 0 ? dx / len : 0, dy: len > 0 ? dy / len : 0 });
    }
  },

  releaseAllKeys() {
    this.heldKeys.clear();
    const hp = this.getHostPlayer();
    if (!hp) return;
    hp.vx = 0; hp.vy = 0; hp.holding = false; hp.dashDirX = 0; hp.dashDirY = 0;
  },

  onKeyDown(e) {
    if (e.code === 'Escape') {
      const gm = document.getElementById('guideModal');
      if (gm && gm.classList.contains('open')) { e.preventDefault(); closeModal('guideModal'); return; }
      if (PartyDirector.isActive()) {
        e.preventDefault();
        togglePartyPause();
      }
      return;
    }
    if (this.isFocusBlocked()) return;

    const controlCodes = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyE', 'ShiftLeft', 'ShiftRight', 'Enter', 'Digit1', 'Digit2', 'Digit3', 'Digit4']);
    if (!controlCodes.has(e.code)) return;

    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!this.getHostPlayer()) return;

    if (PartyDirector.isInputLocked()) return;

    const isFreshPress = !this.heldKeys.has(e.code) && !e.repeat;
    this.heldKeys.add(e.code);

    if (HOST.mode === 'stage' && isFreshPress) {
      if (e.code === 'Space') this.dispatch({ type: 'jump' });
      else if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        const now = performance.now();
        if (now - this.lastCheerAt > 300) {
          this.lastCheerAt = now;
          this.dispatch({ type: 'cheer' });
        }
      }
    } else if (HOST.mode === 'dance' && isFreshPress) {
      if (e.code === 'Space' || e.code === 'Enter') {
        this.dispatch({ type: 'dance_beat' });
      } else {
        const map = {
          ArrowUp: 'up', KeyW: 'up',
          ArrowDown: 'down', KeyS: 'down',
          ArrowLeft: 'left', KeyA: 'left',
          ArrowRight: 'right', KeyD: 'right'
        };
        if (map[e.code]) this.dispatch({ type: 'dance_input', arrow: map[e.code] });
      }
    } else if (HOST.mode === 'dash' && isFreshPress) {
      if (e.code === 'Space' || e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.dispatch({ type: 'dash_tap' });
      }
    } else if (HOST.mode === 'relic_rush' && isFreshPress) {
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this.dispatch({ type: 'relic_dash' });
      }
    } else if (HOST.mode === 'trivia' && isFreshPress) {
      const tMap = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
      if (tMap[e.code] !== undefined) this.dispatch({ type: 'trivia_answer', choiceIdx: tMap[e.code] });
    } else if (HOST.mode === 'fair_judgment' && isFreshPress) {
      const numMap = { Digit1: 'A', Digit2: 'B', Digit3: 'C', Digit4: 'D' };
      if (numMap[e.code] && typeof selectHostFairChoice === 'function') {
        selectHostFairChoice(numMap[e.code]);
      } else if (e.code === 'Enter' && typeof submitHostFairVote === 'function') {
        submitHostFairVote();
      }
    }

    this.syncContinuousAxes();
  },

  onKeyUp(e) {
    if (!this.heldKeys.has(e.code)) return;
    this.heldKeys.delete(e.code);
    this.syncContinuousAxes();
  },

  pollGamepad() {
    if (!navigator.getGamepads || this.isFocusBlocked() || PartyDirector.isInputLocked()) return;
    const hp = this.getHostPlayer();
    if (!hp) return;
    let pads;
    try { pads = navigator.getGamepads(); } catch (e) { return; }
    const gp = pads && pads[0];
    if (!gp) return;

    const ax = Math.abs(gp.axes[0] || 0) > 0.25 ? (gp.axes[0] || 0) : 0;
    const ay = Math.abs(gp.axes[1] || 0) > 0.25 ? (gp.axes[1] || 0) : 0;
    const btnA = Boolean(gp.buttons[0] && gp.buttons[0].pressed);
    const btnB = Boolean(gp.buttons[1] && gp.buttons[1].pressed);
    const dUp = Boolean(gp.buttons[12] && gp.buttons[12].pressed) || ay < -0.5;
    const dDown = Boolean(gp.buttons[13] && gp.buttons[13].pressed) || ay > 0.5;
    const dLeft = Boolean(gp.buttons[14] && gp.buttons[14].pressed) || ax < -0.5;
    const dRight = Boolean(gp.buttons[15] && gp.buttons[15].pressed) || ax > 0.5;

    const prev = this._gpPrev;
    if (HOST.mode === 'stage') {
      if (ax !== 0 || ay !== 0 || prev.hadAxis) {
        this.dispatch({ type: 'move', dx: ax, dy: ay });
        prev.hadAxis = (ax !== 0 || ay !== 0);
      }
      if (btnA && !prev.btnA) this.dispatch({ type: 'jump' });
      if (btnB && !prev.btnB) this.dispatch({ type: 'cheer' });
    } else if (HOST.mode === 'dance') {
      if (btnA && !prev.btnA) this.dispatch({ type: 'dance_beat' });
      if (dUp && !prev.dUp) this.dispatch({ type: 'dance_input', arrow: 'up' });
      if (dDown && !prev.dDown) this.dispatch({ type: 'dance_input', arrow: 'down' });
      if (dLeft && !prev.dLeft) this.dispatch({ type: 'dance_input', arrow: 'left' });
      if (dRight && !prev.dRight) this.dispatch({ type: 'dance_input', arrow: 'right' });
    } else if (HOST.mode === 'aeiou') {
      const hold = btnA || dRight;
      if (hold !== Boolean(prev.aeiouHold)) {
        this.dispatch({ type: 'aeiou_hold', holding: hold });
        prev.aeiouHold = hold;
      }
    } else if (HOST.mode === 'dash') {
      const gdx = ax !== 0 ? ax : ((dRight ? 1 : 0) - (dLeft ? 1 : 0));
      const gdy = ay !== 0 ? ay : ((dDown ? 1 : 0) - (dUp ? 1 : 0));
      if (gdx !== 0 || gdy !== 0 || prev.hadDashAxis) {
        this.dispatch({ type: 'dash_move', dx: gdx, dy: gdy });
        prev.hadDashAxis = (gdx !== 0 || gdy !== 0);
      }
    } else if (HOST.mode === 'relic_rush') {
      if (ax !== 0 || ay !== 0 || prev.hadAxis) {
        this.dispatch({ type: 'relic_move', dx: ax, dy: ay });
        prev.hadAxis = (ax !== 0 || ay !== 0);
      }
      if (btnA && !prev.btnA) this.dispatch({ type: 'relic_dash' });
    }
    prev.btnA = btnA; prev.btnB = btnB;
    prev.dUp = dUp; prev.dDown = dDown; prev.dLeft = dLeft; prev.dRight = dRight;
  },

  init() {
    if (this.bound) return;
    this.bound = true;
    this._kd = (e) => this.onKeyDown(e);
    this._ku = (e) => this.onKeyUp(e);
    this._blur = () => this.releaseAllKeys();
    this._vis = () => { if (document.hidden) this.releaseAllKeys(); };
    window.addEventListener('keydown', this._kd);
    window.addEventListener('keyup', this._ku);
    window.addEventListener('blur', this._blur);
    document.addEventListener('visibilitychange', this._vis);
  },

  destroy() {
    if (!this.bound) return;
    this.releaseAllKeys();
    window.removeEventListener('keydown', this._kd);
    window.removeEventListener('keyup', this._ku);
    window.removeEventListener('blur', this._blur);
    document.removeEventListener('visibilitychange', this._vis);
    this.bound = false;
  }
};
