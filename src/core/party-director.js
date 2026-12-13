// ============================================================================
// Module: src/core/party-director.js
// One-Button Automated PartyDirector Finite State Machine
// States: LOBBY -> READY_CHECK -> COUNTDOWN -> GAME_INTRO -> PLAYING
//         -> ROUND_RESULTS -> INTERMISSION -> (next) -> FINAL_RESULTS
// Overlays: PAUSED, RECOVERING, ABORTED
// ============================================================================

const PartyDirector = {
  state: 'LOBBY',
  paused: false,
  transitionToken: 0,
  partyRunId: 0,
  stateTimer: 0,
  stateDuration: 0,
  lastCountdownTick: 0,
  currentIndex: 0,
  currentRoundId: '',
  lastRoundSummary: null,
  errorMessage: '',

  config: {
    readyDuration: 4, // seconds (0 = manual Start Now)
    countdownDuration: 3,
    introDuration: 2.2,
    roundResultsDuration: 4.5,
    intermissionDuration: 4.0,
    playlist: [
      { key: 'dance', enabled: true },
      { key: 'trivia', enabled: true },
      { key: 'aeiou', enabled: true },
      { key: 'dash', enabled: true }
    ]
  },

  isActive() {
    return this.state !== 'LOBBY' && this.state !== 'ABORTED';
  },

  isInputLocked() {
    if (this.paused) return true;
    if (this.state === 'LOBBY') return false;
    return this.state !== 'PLAYING';
  },

  getActivePlaylist() {
    const valid = this.config.playlist.filter(item => item && item.enabled && GAME_CATALOG[item.key]);
    if (valid.length === 0) {
      // Auto-recover invalid playlist config
      this.config.playlist = [
        { key: 'dance', enabled: true },
        { key: 'aeiou', enabled: true },
        { key: 'dash', enabled: true }
      ];
      return this.config.playlist.slice();
    }
    return valid;
  },

  getCurrentItem() {
    const list = this.getActivePlaylist();
    return list[this.currentIndex] || null;
  },

  startParty() {
    if (this.isActive() && this.state !== 'FINAL_RESULTS') return; // Idempotent guard
    this.transitionToken++;
    this.partyRunId++;
    this.paused = false;
    this.currentIndex = 0;
    this.lastRoundSummary = null;
    this.errorMessage = '';

    RoomService.ensureHostPlayer();
    if (typeof PracticeMode !== 'undefined') PracticeMode.end({ silent: true });
    ScoringService.resetPartyScoring();
    GameRegistry.stopAll(true);
    closeModal('leaderModal');
    closeModal('partySettingsModal');
    closeModal('confirmModal');

    if (HOST.players.size === 0) {
      addBots(8);
    }

    this.enterState('READY_CHECK');
    setHostLog('เริ่มโหมดปาร์ตี้อัตโนมัติครบชุดแล้ว!');
  },

  enterState(nextState) {
    this.transitionToken++;
    this.state = nextState;
    this.stateTimer = 0;
    this.stateDuration = 0;
    HostInputAdapter.releaseAllKeys();

    const list = this.getActivePlaylist();
    const item = this.getCurrentItem();

    if (nextState === 'READY_CHECK') {
      const dur = Number(this.config.readyDuration) || 0;
      this.stateDuration = dur;
      this.stateTimer = dur;
    } else if (nextState === 'COUNTDOWN') {
      if (!item) { this.enterState('FINAL_RESULTS'); return; }
      switchMode(item.key, true);
      this.stateDuration = this.config.countdownDuration;
      this.stateTimer = this.config.countdownDuration;
      this.lastCountdownTick = Math.ceil(this.stateTimer) + 1;
    } else if (nextState === 'GAME_INTRO') {
      if (!item) { this.enterState('FINAL_RESULTS'); return; }
      this.stateDuration = this.config.introDuration;
      this.stateTimer = this.config.introDuration;
      Sound.playCountdown(true);
    } else if (nextState === 'PLAYING') {
      if (!item) { this.enterState('FINAL_RESULTS'); return; }
      this.currentRoundId = `run${this.partyRunId}_g${this.currentIndex + 1}_${item.key}`;
      if (typeof PracticeMode !== 'undefined') PracticeMode.end({ silent: true });
      ScoringService.beginGameSnapshot(this.currentRoundId);
      try {
        const adapter = GameRegistry.get(item.key);
        if (!adapter || typeof adapter.start !== 'function') {
          throw new Error('ไม่พบโหมดเกม ' + item.key);
        }
        // In automated Dash, default to full 8-stage gauntlet
        if (item.key === 'dash') {
          const sel = document.getElementById('dashStageSelect');
          if (sel) sel.value = 'all8';
        }
        adapter.start(true);
      } catch (err) {
        this.errorMessage = err && err.message ? err.message : 'เริ่มเกมไม่สำเร็จ';
        this.enterState('RECOVERING');
        return;
      }
    } else if (nextState === 'ROUND_RESULTS') {
      const finishedKey = item ? item.key : HOST.mode;
      this.lastRoundSummary = ScoringService.finalizeGameRound(this.currentRoundId, finishedKey);
      if (typeof HostPersistence !== 'undefined') HostPersistence.save(true);
      this.stateDuration = this.config.roundResultsDuration;
      this.stateTimer = this.config.roundResultsDuration;
      Sound.playWin(); if (typeof Sound.playCrowdCheer === "function") Sound.playCrowdCheer();
    } else if (nextState === 'INTERMISSION') {
      this.currentIndex++;
      if (this.currentIndex >= list.length) {
        this.enterState('FINAL_RESULTS');
        return;
      }
      this.stateDuration = this.config.intermissionDuration;
      this.stateTimer = this.config.intermissionDuration;
      Sound.playHit();
    } else if (nextState === 'FINAL_RESULTS') {
      GameRegistry.stopAll(true);
      Sound.playWin(); if (typeof Sound.playCrowdCheer === "function") Sound.playCrowdCheer();
    } else if (nextState === 'LOBBY' || nextState === 'ABORTED') {
      GameRegistry.stopAll(true);
      this.paused = false;
      this.state = 'LOBBY';
      switchMode('stage', true);
    }

    this.syncPartyUi();
    MusicEngine.syncForHost();
    broadcastHostState();
    broadcastLiveFrameNow();
  },

  onMinigameCompleted(gameKey) {
    if (this.state !== 'PLAYING') return;
    const item = this.getCurrentItem();
    if (!item || item.key !== gameKey) return;
    this.enterState('ROUND_RESULTS');
  },

  togglePause() {
    if (!this.isActive() || this.state === 'FINAL_RESULTS') return;
    this.paused = !this.paused;
    HostInputAdapter.releaseAllKeys();
    this.syncPartyUi();
    MusicEngine.syncForHost();
    broadcastHostState();
    broadcastLiveFrameNow();
  },

  skipCurrentRound() {
    if (!this.isActive()) return;
    this.paused = false;
    if (this.state === 'READY_CHECK') {
      this.enterState('COUNTDOWN');
    } else if (this.state === 'COUNTDOWN' || this.state === 'GAME_INTRO') {
      this.enterState('PLAYING');
    } else if (this.state === 'PLAYING') {
      GameRegistry.stopAll(true);
      this.enterState('ROUND_RESULTS');
    } else if (this.state === 'ROUND_RESULTS') {
      this.enterState('INTERMISSION');
    } else if (this.state === 'INTERMISSION') {
      this.enterState('COUNTDOWN');
    } else if (this.state === 'RECOVERING') {
      this.enterState('INTERMISSION');
    }
  },

  restartCurrentRound() {
    if (!this.isActive()) return;
    this.paused = false;
    GameRegistry.stopAll(true);
    this.enterState('COUNTDOWN');
  },

  endParty(showFinal = true) {
    this.paused = false;
    GameRegistry.stopAll(true);
    if (showFinal && ScoringService.history.length > 0) {
      this.enterState('FINAL_RESULTS');
    } else {
      this.enterState('LOBBY');
    }
  },

  rematch() {
    this.startParty();
  },

  returnToLobby() {
    this.enterState('LOBBY');
  },

  update(dt) {
    if (!this.isActive() || this.paused) return;

    if (this.state === 'READY_CHECK') {
      if (this.stateDuration > 0) {
        this.stateTimer -= dt;
        this.updateOverlayProgress();
        if (this.stateTimer <= 0) this.enterState('COUNTDOWN');
      }
    } else if (this.state === 'COUNTDOWN') {
      this.stateTimer -= dt;
      const ceilVal = Math.max(1, Math.ceil(this.stateTimer));
      if (ceilVal < this.lastCountdownTick && this.stateTimer > 0) {
        this.lastCountdownTick = ceilVal;
        Sound.playCountdown(false);
        this.renderOverlay();
    if (typeof renderHostRosterRail === 'function') renderHostRosterRail();
      }
      if (this.stateTimer <= 0) this.enterState('GAME_INTRO');
    } else if (this.state === 'GAME_INTRO') {
      this.stateTimer -= dt;
      this.updateOverlayProgress();
      if (this.stateTimer <= 0) this.enterState('PLAYING');
    } else if (this.state === 'ROUND_RESULTS') {
      this.stateTimer -= dt;
      this.updateOverlayProgress();
      if (this.stateTimer <= 0) this.enterState('INTERMISSION');
    } else if (this.state === 'INTERMISSION') {
      this.stateTimer -= dt;
      this.updateOverlayProgress();
      if (this.stateTimer <= 0) this.enterState('COUNTDOWN');
    }
  },

  updateOverlayProgress() {
    const fill = document.getElementById('partyOverlayProgress');
    if (fill && this.stateDuration > 0) {
      const pct = Math.max(0, Math.min(100, (this.stateTimer / this.stateDuration) * 100));
      fill.style.width = pct + '%';
    }
    const secEl = document.getElementById('partyOverlaySec');
    if (secEl) secEl.textContent = Math.max(0, Math.ceil(this.stateTimer));
  },

  syncPartyUi() {
    const strip = document.getElementById('partyStrip');
    const startBtn = document.getElementById('btnStartParty');
    const pauseBtn = document.getElementById('btnPartyPause');
    const statusPill = document.getElementById('partyStatusPill');
    const subPill = document.getElementById('partySubPill');
    const active = this.isActive();

    if (strip) strip.classList.toggle('hidden', !active);
    if (startBtn) startBtn.classList.toggle('hidden', active && this.state !== 'FINAL_RESULTS');
    if (pauseBtn) pauseBtn.textContent = this.paused ? '▶ เล่นต่อ' : '⏸ พักเกม';

    const list = this.getActivePlaylist();
    const item = this.getCurrentItem();
    const meta = item ? GAME_CATALOG[item.key] : null;
    if (statusPill) {
      if (this.paused) statusPill.textContent = '⏸ พักเกมชั่วคราว';
      else if (this.state === 'FINAL_RESULTS') statusPill.textContent = '🏆 จบปาร์ตี้ครบทุกรายการ!';
      else if (meta) statusPill.textContent = `🎉 เกม ${this.currentIndex + 1}/${list.length} • ${meta.icon} ${meta.title}`;
      else statusPill.textContent = '🎉 โหมดปาร์ตี้อัตโนมัติ';
    }
    if (subPill) {
      const labels = {
        READY_CHECK: 'ตรวจความพร้อมผู้เล่นก่อนเริ่ม',
        COUNTDOWN: 'นับถอยหลังเตรียมลุย!',
        GAME_INTRO: 'แนะนำกติกาและปุ่มควบคุม',
        PLAYING: 'กำลังแข่งขันสด (เดินลำดับอัตโนมัติ)',
        ROUND_RESULTS: 'สรุปคะแนนรอบนี้',
        INTERMISSION: 'พักสั้นๆ ก่อนลุยเกมถัดไป',
        FINAL_RESULTS: 'แท่นรับรางวัลรวมทุกเกม',
        RECOVERING: 'พบข้อผิดพลาด — รอพิธีกรเลือกดำเนินการ'
      };
      subPill.textContent = this.paused ? 'กด "เล่นต่อ" หรือ Esc เพื่อแข่งต่อ' : (labels[this.state] || '');
    }

    this.renderOverlay();
  },

  renderOverlay() {
    const overlay = document.getElementById('partyOverlay');
    const card = document.getElementById('partyOverlayCard');
    if (!overlay || !card) return;

    if (!this.isActive() || (this.state === 'PLAYING' && !this.paused)) {
      overlay.classList.add('hidden');
      return;
    }

    overlay.classList.remove('hidden');

    if (this.paused) {
      card.innerHTML = `
        <h2 style="margin:0 0 8px;color:var(--gold);">⏸ พักเกมชั่วคราว</h2>
        <p style="margin:0 0 18px;color:var(--muted);">เวลาและการเคลื่อนไหวทั้งหมดถูกหยุดไว้ชั่วคราว</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <button class="btn green" onclick="togglePartyPause()">▶ เล่นต่อทันที</button>
          <button class="btn cyan" onclick="confirmPartyAction('restart_round')">🔄 เริ่มเกมนี้ใหม่</button>
          <button class="btn" onclick="confirmPartyAction('skip')">⏭ ข้ามรอบนี้</button>
          <button class="btn red" onclick="confirmPartyAction('end')">⏹ จบปาร์ตี้</button>
        </div>
      `;
      return;
    }

    const list = this.getActivePlaylist();
    const item = this.getCurrentItem();
    const meta = item ? GAME_CATALOG[item.key] : null;

    if (this.state === 'READY_CHECK') {
      const names = list.map((x, i) => `${i + 1}. ${GAME_CATALOG[x.key].icon} ${GAME_CATALOG[x.key].title}`).join(' → ');
      const autoMsg = this.stateDuration > 0
        ? `เริ่มอัตโนมัติใน <strong id="partyOverlaySec">${Math.ceil(this.stateTimer)}</strong> วินาที`
        : 'รอพิธีกรกด "เริ่มเลย!"';
      card.innerHTML = `
        <h2 style="margin:0 0 6px;color:var(--gold);">🎉 เตรียมเริ่มปาร์ตี้ ป่วนทะลุด่าน!</h2>
        <div style="font-size:0.9rem;color:#e0e7ff;margin-bottom:10px;">ผู้เล่นในห้องตอนนี้: <strong>${HOST.players.size} คน</strong></div>
        <div style="font-size:0.84rem;color:var(--muted);background:rgba(0,0,0,0.28);padding:10px;border-radius:12px;margin-bottom:12px;">${names}</div>
        <div style="font-size:0.95rem;margin-bottom:8px;">${autoMsg}</div>
        ${this.stateDuration > 0 ? '<div class="party-progress-bar"><div class="party-progress-fill" id="partyOverlayProgress" style="width:100%"></div></div>' : ''}
        <div style="display:flex;gap:8px;justify-content:center;margin-top:10px;flex-wrap:wrap;">
          <button class="btn green" onclick="PartyDirector.skipCurrentRound()">🚀 เริ่มเลย!</button>
          <button class="btn cyan" onclick="openQrModal()">📲 เปิดคิวอาร์</button>
          <button class="btn" onclick="PartyDirector.returnToLobby()">ยกเลิก</button>
        </div>
      `;
    } else if (this.state === 'COUNTDOWN' && meta) {
      const num = Math.max(1, Math.ceil(this.stateTimer));
      card.innerHTML = `
        <div style="font-size:0.95rem;color:var(--accent2);font-weight:700;">เกมที่ ${this.currentIndex + 1} / ${list.length}</div>
        <h2 style="margin:4px 0;">${meta.icon} ${meta.title}</h2>
        <div class="countdown-num">${num}</div>
        <div style="font-size:0.9rem;color:var(--muted);">เตรียมนิ้วให้พร้อม!</div>
      `;
    } else if (this.state === 'GAME_INTRO' && meta) {
      card.innerHTML = `
        <div style="font-size:2.6rem;">${meta.icon}</div>
        <h2 style="margin:6px 0;color:var(--gold);">${meta.title}</h2>
        <p style="margin:0 0 10px;font-size:1rem;">${meta.desc}</p>
        <div style="font-size:0.84rem;color:#67e8f9;background:rgba(0,229,255,0.12);padding:8px 12px;border-radius:10px;">${meta.hostKeys}</div>
        <div class="party-progress-bar"><div class="party-progress-fill" id="partyOverlayProgress" style="width:100%"></div></div>
      `;
    } else if (this.state === 'ROUND_RESULTS') {
      const rec = this.lastRoundSummary;
      const top5 = rec ? rec.entries.slice(0, 5) : [];
      const rowsHtml = top5.map((e, i) => `
        <div class="round-top-row">
          <span><strong>#${i + 1}</strong> <img class="rank-avatar" src="${escapeHtml(MascotRegistry.getPortraitUrl(e.avatarId))}" alt="" />${e.isHost ? '👑 ' : ''}${escapeHtml(e.name)}</span>
          <span style="color:var(--gold);font-weight:800;">+${e.normPoints} แต้มรวม <small style="color:var(--muted);">(รอบนี้ ${e.rawDelta})</small></span>
        </div>
      `).join('') || '<div style="color:var(--muted);">ไม่มีข้อมูลคะแนนรอบนี้</div>';
      const title = meta ? `${meta.icon} สรุปผล: ${meta.title}` : '✨ สรุปผลรอบนี้';
      card.innerHTML = `
        <h2 style="margin:0 0 4px;color:var(--gold);">${title}</h2>
        <div style="font-size:0.84rem;color:var(--muted);margin-bottom:10px;">ปรับฐานคะแนนมาตรฐาน 1,000 แต้มต่อเกมเพื่อความยุติธรรม</div>
        <div>${rowsHtml}</div>
        <div class="party-progress-bar"><div class="party-progress-fill" id="partyOverlayProgress" style="width:100%"></div></div>
        <div style="font-size:0.82rem;color:var(--muted);">ไปต่ออัตโนมัติใน <span id="partyOverlaySec">${Math.ceil(this.stateTimer)}</span> วิ</div>
      `;
    } else if (this.state === 'INTERMISSION' && meta) {
      card.innerHTML = `
        <div style="font-size:0.9rem;color:var(--accent2);font-weight:700;">เกมถัดไป (${this.currentIndex + 1} / ${list.length})</div>
        <h2 style="margin:6px 0;color:var(--gold);">${meta.icon} ${meta.title}</h2>
        <p style="margin:0 0 10px;color:#e0e7ff;">${meta.desc}</p>
        <div class="party-progress-bar"><div class="party-progress-fill" id="partyOverlayProgress" style="width:100%"></div></div>
        <div style="display:flex;gap:8px;justify-content:center;align-items:center;margin-top:8px;">
          <span style="font-size:0.86rem;color:var(--muted);">เริ่มนับถอยหลังใน <strong id="partyOverlaySec">${Math.ceil(this.stateTimer)}</strong> วิ</span>
          <button class="btn sm green" onclick="PartyDirector.skipCurrentRound()">⏭ ลุยเลย</button>
        </div>
      `;
    } else if (this.state === 'FINAL_RESULTS') {
      const sorted = ScoringService.getSortedLeaderboard(true);
      const podiumHtml = [1, 0, 2].map(idx => {
        const p = sorted[idx];
        if (!p) return '';
        const cls = idx === 0 ? 'podium-1' : (idx === 1 ? 'podium-2' : 'podium-3');
        const medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : '🥉');
        return `
          <div class="podium-col ${cls}">
            <img class="podium-avatar" src="${escapeHtml(MascotRegistry.getPortraitUrl(p.avatarId))}" alt="" />
            <div style="font-weight:800;font-size:0.95rem;">${medal} ${p.isHost ? '👑 ' : ''}${escapeHtml(p.name)}</div>
            <div style="font-weight:800;font-size:1.1rem;">${p.partyScore} แต้ม</div>
          </div>
        `;
      }).join('');
      const champ = sorted[0];
      const badges = champ ? `
        <div>
          <span class="stat-badge">👑 แชมป์: ${escapeHtml(champ.name)}</span>
          <span class="stat-badge">🏆 ชนะอันดับหนึ่ง ${champ.wins || 0} เกม</span>
          <span class="stat-badge">🎮 จบครบ ${ScoringService.history.length} เกม</span>
        </div>
      ` : '';
      card.innerHTML = `
        <h2 style="margin:0 0 4px;color:var(--gold);">🏆 สรุปแชมป์ปาร์ตี้ ป่วนทะลุด่าน!</h2>
        ${badges}
        <div class="podium-row">${podiumHtml || '<div style="color:var(--muted);">ยังไม่มีคะแนน</div>'}</div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px;">
          <button class="btn party-start" onclick="PartyDirector.rematch()">🔁 เล่นซ้ำ (Rematch)</button>
          <button class="btn gold" onclick="openLeaderboardModal('🏆 ตารางคะแนนรวมทั้งหมด', true)">📊 ดูอันดับทุกคน</button>
          <button class="btn" onclick="PartyDirector.returnToLobby()">🏠 กลับหน้าล็อบบี้</button>
        </div>
      `;
    } else if (this.state === 'RECOVERING') {
      card.innerHTML = `
        <h2 style="margin:0 0 8px;color:var(--red);">⚠️ ไม่สามารถเริ่มรอบเกมนี้ได้</h2>
        <p style="margin:0 0 14px;color:var(--muted);">${escapeHtml(this.errorMessage || 'เกิดข้อผิดพลาดระหว่างเปลี่ยนรอบ')}</p>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
          <button class="btn green" onclick="PartyDirector.restartCurrentRound()">🔄 ลองใหม่</button>
          <button class="btn cyan" onclick="PartyDirector.skipCurrentRound()">⏭ ข้ามรอบนี้</button>
          <button class="btn red" onclick="PartyDirector.endParty(false)">⏹ ยกเลิกปาร์ตี้</button>
        </div>
      `;
    }
  }
};
