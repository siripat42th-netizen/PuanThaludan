// ============================================================================
// Module: src/core/privacy-gate.js
// v1.2.9 — Universal Web ON/OFF Switch (APK + Mobile Web + GitHub Pages)
// + Live Remote Config Fetch + SHA-256 Host Lock Gate + 10-Fail / 48h Lockout
// ============================================================================

const PRIVACY_GATE_DEFAULTS = {
  siteEnabled: true,
  maintenanceMessage: 'ขออภัย ระบบปิดปรับปรุงชั่วคราว กรุณาติดต่อผู้จัดกิจกรรม',
  hostLockEnabled: true,
  hostPassHashSha256: '7cd681c8bb82407b8c84a6edeb71d9936ca14d76bb5803cd3dd9a010a5f3b1f0',
  maxFailedAttempts: 10,
  lockoutHours: 48
};

const SITE_SWITCH_REMOTE = {
  repo: 'siripat42th-netizen/PuanThaludan',
  branch: 'main',
  configPath: 'site-config.json',
  pagesConfigUrl: 'https://siripat42th-netizen.github.io/PuanThaludan/site-config.json',
  committerName: 'siripat42th-netizen',
  committerEmail: 'siripat42th-netizen@users.noreply.github.com'
};

const PrivacyGate = {
  config: Object.assign({}, PRIVACY_GATE_DEFAULTS),
  configLoaded: false,
  LOCK_STORAGE_KEY: 'ptd_host_lock_state_v1',
  SESSION_STORAGE_KEY: 'ptd_host_auth_session_v2',
  TOKEN_STORAGE_KEY: 'ptd_gh_switch_token_v2',
  _sessionToken: '',
  _onUnlockCb: null,
  _onCancelCb: null,
  _gateOptions: null,
  _switchBusy: false,

  // Pure JS SHA-256 (works on HTTPS, HTTP, Android WebView & file://)
  sha256Fallback(str) {
    const bytes = new TextEncoder().encode(String(str));
    const K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const bitLen = bytes.length * 8;
    const totalLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const buf = new Uint8Array(totalLen);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const view = new DataView(buf.buffer);
    view.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(totalLen - 4, bitLen >>> 0, false);

    const W = new Uint32Array(64);
    for (let off = 0; off < totalLen; off += 64) {
      for (let i = 0; i < 16; i++) W[i] = view.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = ((W[i-15] >>> 7) | (W[i-15] << 25)) ^ ((W[i-15] >>> 18) | (W[i-15] << 14)) ^ (W[i-15] >>> 3);
        const s1 = ((W[i-2] >>> 17) | (W[i-2] << 15)) ^ ((W[i-2] >>> 19) | (W[i-2] << 13)) ^ (W[i-2] >>> 10);
        W[i] = (W[i-16] + s0 + W[i-7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H = [(H[0]+a)>>>0,(H[1]+b)>>>0,(H[2]+c)>>>0,(H[3]+d)>>>0,(H[4]+e)>>>0,(H[5]+f)>>>0,(H[6]+g)>>>0,(H[7]+h)>>>0];
    }
    return H.map(v => v.toString(16).padStart(8, '0')).join('');
  },

  async sha256Hex(str) {
    try {
      if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
        const data = new TextEncoder().encode(String(str));
        const digest = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) {}
    return this.sha256Fallback(str);
  },

  utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(String(str));
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  },

  base64ToUtf8(b64) {
    const clean = String(b64 || '').replace(/\s+/g, '');
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  },

  purgeLegacyStoredToken() {
    try { localStorage.removeItem('ptd_gh_switch_token_v1'); } catch (e) {}
    try { sessionStorage.removeItem('ptd_gh_switch_token_v1'); } catch (e) {}
  },

  getSavedToken() {
    if (this._sessionToken && this._sessionToken.trim()) return this._sessionToken.trim();
    try {
      const stored = localStorage.getItem(this.TOKEN_STORAGE_KEY);
      if (stored && stored.trim()) {
        this._sessionToken = stored.trim();
        return this._sessionToken;
      }
    } catch (e) {}
    return '';
  },

  saveToken(tok) {
    this.purgeLegacyStoredToken();
    const clean = String(tok || '').trim();
    this._sessionToken = clean;
    try {
      if (clean) localStorage.setItem(this.TOKEN_STORAGE_KEY, clean);
      else localStorage.removeItem(this.TOKEN_STORAGE_KEY);
    } catch (e) {}
  },

  isApkContext() {
    try {
      if (window.PTD_ANDROID_APK) return true;
      if (window.location && window.location.hostname === 'appassets.androidplatform.net') return true;
    } catch (e) {}
    return false;
  },

  applyConfigData(data) {
    if (!data || typeof data !== 'object') return;
    if (typeof data.siteEnabled === 'boolean') this.config.siteEnabled = data.siteEnabled;
    if (typeof data.maintenanceMessage === 'string' && data.maintenanceMessage.trim()) {
      this.config.maintenanceMessage = data.maintenanceMessage.trim();
    }
    if (typeof data.hostLockEnabled === 'boolean') this.config.hostLockEnabled = data.hostLockEnabled;
    if (typeof data.hostPassHashSha256 === 'string' && /^[a-f0-9]{64}$/i.test(data.hostPassHashSha256.trim())) {
      this.config.hostPassHashSha256 = data.hostPassHashSha256.trim().toLowerCase();
    }
    if (Number.isFinite(Number(data.maxFailedAttempts)) && Number(data.maxFailedAttempts) >= 3) {
      this.config.maxFailedAttempts = Math.min(20, Math.round(Number(data.maxFailedAttempts)));
    }
    if (Number.isFinite(Number(data.lockoutHours)) && Number(data.lockoutHours) >= 1) {
      this.config.lockoutHours = Math.min(168, Math.round(Number(data.lockoutHours)));
    }
  },

  async fetchJsonWithTimeout(url, opts, timeoutMs) {
    const ms = timeoutMs || 3200;
    let timer = null;
    let ctrl = null;
    const reqOpts = Object.assign({ cache: 'no-store' }, opts || {});
    if (typeof AbortController === 'function') {
      ctrl = new AbortController();
      reqOpts.signal = ctrl.signal;
      timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, ms);
    }
    try {
      const res = await fetch(url, reqOpts);
      if (!res || !res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  },

  async fetchGithubConfig(token) {
    const tok = String(token || this.getSavedToken()).trim();
    if (!tok || typeof fetch !== 'function') return null;
    const apiUrl = `https://api.github.com/repos/${SITE_SWITCH_REMOTE.repo}/contents/${SITE_SWITCH_REMOTE.configPath}?ref=${SITE_SWITCH_REMOTE.branch}&t=${Date.now()}`;
    const res = await fetch(apiUrl, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'Accept': 'application/vnd.github+json',
        'Authorization': 'Bearer ' + tok
      }
    });
    if (!res.ok) {
      const errObj = { status: res.status };
      throw errObj;
    }
    const meta = await res.json();
    const rawJson = this.base64ToUtf8(meta.content || '');
    const parsed = JSON.parse(rawJson);
    return { sha: meta.sha, data: parsed };
  },

  async loadConfig(forceReload = false) {
    if (this.configLoaded && !forceReload) return this.config;
    this.configLoaded = true;
    try {
      if (typeof fetch !== 'function' || window.location.protocol === 'file:') return this.config;
      const cacheBust = '?v=' + Date.now();
      let loaded = null;

      // 1. Inside Android APK, check the live GitHub Pages config first so APK obeys remote ON/OFF switch
      if (this.isApkContext()) {
        loaded = await this.fetchJsonWithTimeout(SITE_SWITCH_REMOTE.pagesConfigUrl + cacheBust, null, 2800);
        if (!loaded) {
          loaded = await this.fetchJsonWithTimeout('site-config.json' + cacheBust, null, 1800);
        }
      } else {
        loaded = await this.fetchJsonWithTimeout('site-config.json' + cacheBust, null, 2800);
      }

      if (loaded) this.applyConfigData(loaded);
    } catch (e) {}
    return this.config;
  },

  getLockState() {
    try {
      const raw = localStorage.getItem(this.LOCK_STORAGE_KEY);
      if (raw) {
        const obj = JSON.parse(raw);
        if (obj && typeof obj === 'object') {
          return { fails: Number(obj.fails) || 0, lockUntil: Number(obj.lockUntil) || 0 };
        }
      }
    } catch (e) {}
    return { fails: 0, lockUntil: 0 };
  },

  saveLockState(st) {
    try { localStorage.setItem(this.LOCK_STORAGE_KEY, JSON.stringify(st)); } catch (e) {}
  },

  isHostAuthenticated() {
    if (this.isApkContext()) return true;
    if (!this.config.hostLockEnabled) return true;
    try {
      const sRaw = sessionStorage.getItem(this.SESSION_STORAGE_KEY);
      if (sRaw) {
        const sObj = JSON.parse(sRaw);
        if (sObj && sObj.hash === this.config.hostPassHashSha256) return true;
      }
    } catch (e) {}
    try {
      const lRaw = localStorage.getItem(this.SESSION_STORAGE_KEY);
      if (lRaw) {
        const lObj = JSON.parse(lRaw);
        if (lObj && lObj.hash === this.config.hostPassHashSha256 && Number(lObj.exp) > Date.now()) return true;
      }
    } catch (e) {}
    return false;
  },

  markAuthenticated(rememberDevice) {
    const payload = { hash: this.config.hostPassHashSha256, exp: Date.now() + 24 * 3600 * 1000 };
    try { sessionStorage.setItem(this.SESSION_STORAGE_KEY, JSON.stringify(payload)); } catch (e) {}
    if (rememberDevice) {
      try { localStorage.setItem(this.SESSION_STORAGE_KEY, JSON.stringify(payload)); } catch (e) {}
    }
    this.saveLockState({ fails: 0, lockUntil: 0 });
  },

  logoutHost() {
    try { sessionStorage.removeItem(this.SESSION_STORAGE_KEY); } catch (e) {}
    try { localStorage.removeItem(this.SESSION_STORAGE_KEY); } catch (e) {}
    if (typeof closeModal === 'function') closeModal('partySettingsModal');
    window.location.reload();
  },

  showMaintenanceScreen() {
    const ov = document.getElementById('siteMaintenanceOverlay');
    const msg = document.getElementById('siteMaintenanceMsg');
    if (msg) msg.textContent = this.config.maintenanceMessage;
    const h = document.getElementById('hostApp');
    const m = document.getElementById('mobileStandalone');
    const l = document.getElementById('mobileEntryHub');
    if (h) h.classList.add('hidden');
    if (m) m.classList.add('hidden');
    if (l) l.classList.add('hidden');
    if (ov) ov.classList.remove('hidden');
  },

  refreshGateStatusUi() {
    const st = this.getLockState();
    const errEl = document.getElementById('hostGateError');
    const btn = document.getElementById('hostGateSubmitBtn');
    const inp = document.getElementById('hostGatePassInput');
    const now = Date.now();
    if (st.lockUntil > now) {
      const remHrs = Math.ceil((st.lockUntil - now) / (3600 * 1000));
      if (errEl) {
        errEl.textContent = `🔒 ใส่รหัสผิดครบ ${this.config.maxFailedAttempts} ครั้ง — ระงับการเข้าใช้งานชั่วคราวอีกประมาณ ${remHrs} ชั่วโมง`;
        errEl.classList.remove('hidden');
      }
      if (btn) btn.disabled = true;
      if (inp) inp.disabled = true;
      return true;
    }
    if (btn) btn.disabled = false;
    if (inp) inp.disabled = false;
    return false;
  },

  requireHostAccess(onGranted, options) {
    const opts = Object.assign({ allowCancel: false, revealHost: true, onCancel: null }, options || {});
    if (!this.config.hostLockEnabled || this.isHostAuthenticated()) {
      if (typeof onGranted === 'function') onGranted();
      return;
    }
    this._onUnlockCb = onGranted;
    this._onCancelCb = opts.onCancel || null;
    this._gateOptions = opts;
    const ov = document.getElementById('hostGateOverlay');
    const h = document.getElementById('hostApp');
    const cancelBtn = document.getElementById('hostGateCancelBtn');
    if (opts.revealHost && h) h.classList.add('hidden');
    if (cancelBtn) cancelBtn.classList.toggle('hidden', !opts.allowCancel);
    if (ov) ov.classList.remove('hidden');
    this.refreshGateStatusUi();
    const inp = document.getElementById('hostGatePassInput');
    if (inp && !inp.disabled) setTimeout(() => inp.focus(), 60);
  },

  cancelHostGate() {
    const ov = document.getElementById('hostGateOverlay');
    if (ov) ov.classList.add('hidden');
    const cb = this._onCancelCb;
    this._onUnlockCb = null;
    this._onCancelCb = null;
    this._gateOptions = null;
    if (typeof cb === 'function') cb();
  },

  async submitHostPass() {
    if (this.refreshGateStatusUi()) return;
    const inp = document.getElementById('hostGatePassInput');
    const errEl = document.getElementById('hostGateError');
    const remChk = document.getElementById('hostGateRemember');
    const raw = inp ? inp.value.trim() : '';
    if (!raw) {
      if (errEl) { errEl.textContent = 'กรุณากรอกรหัสผ่านพิธีกร'; errEl.classList.remove('hidden'); }
      return;
    }
    const hash = (await this.sha256Hex(raw)).toLowerCase();
    if (hash === this.config.hostPassHashSha256) {
      if (inp) inp.value = '';
      if (errEl) errEl.classList.add('hidden');
      this.markAuthenticated(Boolean(remChk && remChk.checked));
      const ov = document.getElementById('hostGateOverlay');
      const h = document.getElementById('hostApp');
      const opts = this._gateOptions || { revealHost: true };
      if (ov) ov.classList.add('hidden');
      if (opts.revealHost && h) h.classList.remove('hidden');
      const cb = this._onUnlockCb;
      this._onUnlockCb = null;
      this._onCancelCb = null;
      this._gateOptions = null;
      if (typeof cb === 'function') cb();
      return;
    }
    const st = this.getLockState();
    st.fails = (st.fails || 0) + 1;
    if (st.fails >= this.config.maxFailedAttempts) {
      st.lockUntil = Date.now() + this.config.lockoutHours * 3600 * 1000;
      this.saveLockState(st);
      this.refreshGateStatusUi();
    } else {
      this.saveLockState(st);
      const left = this.config.maxFailedAttempts - st.fails;
      if (errEl) {
        errEl.textContent = `❌ รหัสผ่านไม่ถูกต้อง (เหลือโอกาสอีก ${left} ครั้งก่อนล็อก ${this.config.lockoutHours} ชม.)`;
        errEl.classList.remove('hidden');
      }
    }
    if (inp) { inp.value = ''; inp.focus(); }
  },

  // --- Universal Web ON/OFF Switch Modal (Works in APK, Mobile Web & GitHub Pages) ---
  setSwitchFeedback(msg, kind) {
    const el = document.getElementById('siteSwitchFeedback');
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'switch-feedback' + (kind ? (' ' + kind) : '') + (msg ? '' : ' hidden');
  },

  renderSiteSwitchUi() {
    const badge = document.getElementById('siteSwitchBadge');
    const msgInp = document.getElementById('siteSwitchMsgInput');
    const tokStat = document.getElementById('siteSwitchTokenStatus');
    const tokDelBtn = document.getElementById('btnClearSwitchToken');
    const isOn = Boolean(this.config.siteEnabled);
    if (badge) {
      badge.textContent = isOn ? '🟢 สถานะปัจจุบัน: เปิดให้เข้าเล่นได้ปกติ (ON)' : '🔴 สถานะปัจจุบัน: ปิดเว็บชั่วคราวอยู่ (OFF)';
      badge.className = 'switch-status-badge ' + (isOn ? 'is-on' : 'is-off');
    }
    if (msgInp && !msgInp.value) {
      msgInp.value = this.config.maintenanceMessage || '';
    }
    const hasTok = Boolean(this.getSavedToken());
    if (tokStat) {
      tokStat.textContent = hasTok
        ? '🔑 บันทึกกุญแจไว้ในเครื่องนี้แล้ว (เปิดครั้งหน้าใช้งานได้ทันที)'
        : '⚠️ ยังไม่ได้ใส่กุญแจควบคุมบนเครื่องนี้ (วางครั้งเดียวระบบจะบันทึกให้อัตโนมัติ)';
      tokStat.className = 'switch-token-stat ' + (hasTok ? 'ok' : 'warn');
    }
    if (tokDelBtn) tokDelBtn.classList.toggle('hidden', !hasTok);
  },

  async refreshLiveSwitchStatus(silent = false) {
    if (!silent) this.setSwitchFeedback('🔄 กำลังตรวจสถานะล่าสุดจากเซิร์ฟเวอร์...', 'info');
    try {
      const tok = this.getSavedToken();
      if (tok) {
        const gh = await this.fetchGithubConfig(tok);
        if (gh && gh.data) {
          this.applyConfigData(gh.data);
          const msgInp = document.getElementById('siteSwitchMsgInput');
          if (msgInp) msgInp.value = this.config.maintenanceMessage || '';
          this.renderSiteSwitchUi();
          if (!silent) this.setSwitchFeedback('✅ อัปเดตสถานะล่าสุดเรียบร้อยแล้ว', 'ok');
          return;
        }
      }
    } catch (e) {
      if (!silent && e && (e.status === 401 || e.status === 403)) {
        this.setSwitchFeedback('⚠️ กุญแจควบคุมไม่ถูกต้องหรือหมดอายุ กรุณาวางกุญแจใหม่ด้านล่าง', 'err');
        this.renderSiteSwitchUi();
        return;
      }
    }
    await this.loadConfig(true);
    this.renderSiteSwitchUi();
    if (!silent) this.setSwitchFeedback('✅ ดึงสถานะหน้าเว็บล่าสุดเรียบร้อยแล้ว', 'ok');
  },

  openSiteSwitchModal() {
    if (typeof closeUtilityMenu === 'function') closeUtilityMenu();
    const doOpen = () => {
      const ov = document.getElementById('siteSwitchOverlay');
      if (ov) ov.classList.remove('hidden');
      this.setSwitchFeedback('', '');
      this.renderSiteSwitchUi();
      this.refreshLiveSwitchStatus(true);
    };
    this.requireHostAccess(doOpen, { allowCancel: true, revealHost: false });
  },

  closeSiteSwitchModal() {
    const ov = document.getElementById('siteSwitchOverlay');
    if (ov) ov.classList.add('hidden');
  },

  saveSwitchTokenFromInput(silentAuto = false) {
    const inp = document.getElementById('siteSwitchTokenInput');
    if (!inp) return false;
    const val = inp.value.trim();
    if (!val || val.length < 15) {
      if (!silentAuto) this.setSwitchFeedback('⚠️ กรุณาวางรหัสกุญแจ GitHub ให้ครบก่อนกดบันทึก', 'err');
      return false;
    }
    this.saveToken(val);
    inp.value = '';
    this.renderSiteSwitchUi();
    this.setSwitchFeedback('🔑 บันทึกกุญแจไว้ในเครื่องนี้เรียบร้อยแล้ว กำลังตรวจการเชื่อมต่อ...', 'ok');
    this.refreshLiveSwitchStatus(false);
    return true;
  },

  onSwitchTokenInputAutoSave() {
    const inp = document.getElementById('siteSwitchTokenInput');
    if (!inp) return;
    const val = inp.value.trim();
    if (val.length >= 28 && /^[A-Za-z0-9_]+$/.test(val)) {
      this.saveSwitchTokenFromInput(true);
    }
  },

  clearSwitchToken() {
    this.saveToken('');
    this.renderSiteSwitchUi();
    this.setSwitchFeedback('🗑️ ลบกุญแจที่บันทึกไว้ออกจากเครื่องนี้แล้ว', 'info');
  },

  async setRemoteSiteEnabled(nextEnabled) {
    if (this._switchBusy) return;
    let tok = this.getSavedToken();
    if (!tok) {
      const inp = document.getElementById('siteSwitchTokenInput');
      const pasted = inp ? inp.value.trim() : '';
      if (pasted && pasted.length >= 15) {
        this.saveToken(pasted);
        if (inp) inp.value = '';
        this.renderSiteSwitchUi();
        tok = pasted;
      }
    }
    if (!tok) {
      this.setSwitchFeedback('⚠️ กรุณาวางรหัสกุญแจ GitHub ในช่องด้านล่างก่อน (ตั้งค่าครั้งเดียว)', 'err');
      const det = document.getElementById('siteSwitchTokenDetails');
      if (det) det.open = true;
      const inp = document.getElementById('siteSwitchTokenInput');
      if (inp) setTimeout(() => inp.focus(), 60);
      return;
    }
    this._switchBusy = true;
    const btnOn = document.getElementById('btnRemoteSiteOn');
    const btnOff = document.getElementById('btnRemoteSiteOff');
    if (btnOn) btnOn.disabled = true;
    if (btnOff) btnOff.disabled = true;
    this.setSwitchFeedback(nextEnabled ? '⏳ กำลังส่งคำสั่ง "เปิดเว็บ" ...' : '⏳ กำลังส่งคำสั่ง "ปิดเว็บชั่วคราว" ...', 'info');

    try {
      const current = await this.fetchGithubConfig(tok);
      const updated = Object.assign({}, PRIVACY_GATE_DEFAULTS, current ? current.data : this.config);
      updated.siteEnabled = Boolean(nextEnabled);
      const msgInp = document.getElementById('siteSwitchMsgInput');
      if (msgInp && msgInp.value.trim()) {
        updated.maintenanceMessage = msgInp.value.trim().slice(0, 160);
      }
      const jsonText = JSON.stringify(updated, null, 2) + '\n';
      const apiUrl = `https://api.github.com/repos/${SITE_SWITCH_REMOTE.repo}/contents/${SITE_SWITCH_REMOTE.configPath}`;
      const putRes = await fetch(apiUrl, {
        method: 'PUT',
        headers: {
          'Accept': 'application/vnd.github+json',
          'Authorization': 'Bearer ' + tok,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: nextEnabled ? 'Switch site status: ON' : 'Switch site status: OFF (maintenance)',
          content: this.utf8ToBase64(jsonText),
          sha: current ? current.sha : undefined,
          branch: SITE_SWITCH_REMOTE.branch,
          committer: {
            name: SITE_SWITCH_REMOTE.committerName,
            email: SITE_SWITCH_REMOTE.committerEmail
          },
          author: {
            name: SITE_SWITCH_REMOTE.committerName,
            email: SITE_SWITCH_REMOTE.committerEmail
          }
        })
      });

      if (!putRes.ok) {
        if (putRes.status === 401 || putRes.status === 403) {
          this.setSwitchFeedback('❌ กุญแจไม่มีสิทธิ์แก้ไขหรือหมดอายุ กรุณาตรวจสอบสิทธิ์ Contents: Read & Write', 'err');
        } else if (putRes.status === 409) {
          this.setSwitchFeedback('⚠️ มีการเปลี่ยนแปลงพร้อมกัน กรุณากดปุ่มซ้ำอีกครั้ง', 'err');
        } else {
          this.setSwitchFeedback('❌ ส่งคำสั่งไม่สำเร็จ (รหัส ' + putRes.status + ') กรุณาลองใหม่', 'err');
        }
        return;
      }

      this.applyConfigData(updated);
      this.renderSiteSwitchUi();
      const maintMsg = document.getElementById('siteMaintenanceMsg');
      if (maintMsg) maintMsg.textContent = updated.maintenanceMessage;

      if (nextEnabled) {
        this.setSwitchFeedback('✅ สั่ง "เปิดเว็บ" สำเร็จแล้ว! หน้าเว็บและแอปของทุกคนจะเปิดใช้งานภายใน 1–2 นาที', 'ok');
      } else {
        this.setSwitchFeedback('🔴 สั่ง "ปิดเว็บชั่วคราว" สำเร็จแล้ว! หน้าเว็บและแอปของทุกคนจะปิดภายใน 1–2 นาที', 'ok');
      }
    } catch (err) {
      if (err && (err.status === 401 || err.status === 403)) {
        this.setSwitchFeedback('❌ กุญแจไม่ถูกต้องหรือไม่มีสิทธิ์แก้ไข กรุณาวางกุญแจใหม่', 'err');
      } else {
        this.setSwitchFeedback('❌ เชื่อมต่ออินเทอร์เน็ตไม่ได้ กรุณาตรวจสอบสัญญาณแล้วลองใหม่', 'err');
      }
    } finally {
      this._switchBusy = false;
      if (btnOn) btnOn.disabled = false;
      if (btnOff) btnOff.disabled = false;
    }
  }
};

async function generateNewHostPassConfig() {
  const inp = document.getElementById('newHostPassInput');
  const out = document.getElementById('newHostPassOutput');
  const statusEl = document.getElementById('newHostPassStatus');
  if (!inp || !out) return;
  const raw = inp.value.trim();
  if (raw.length < 10) {
    if (statusEl) statusEl.textContent = '⚠️ แนะนำให้ตั้งรหัสผ่านยาวอย่างน้อย 10 ตัวอักษร ผสมตัวเลขและสัญลักษณ์';
    return;
  }
  const h = await PrivacyGate.sha256Hex(raw);
  const snippet = JSON.stringify({
    siteEnabled: PrivacyGate.config.siteEnabled,
    maintenanceMessage: PrivacyGate.config.maintenanceMessage,
    hostLockEnabled: true,
    hostPassHashSha256: h,
    maxFailedAttempts: PrivacyGate.config.maxFailedAttempts,
    lockoutHours: PrivacyGate.config.lockoutHours
  }, null, 2);
  out.value = snippet;
  out.classList.remove('hidden');
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(snippet);
      if (statusEl) statusEl.textContent = '✅ คัดลอกค่าตั้งต้นเรียบร้อย! นำไปวางแทนในไฟล์ site-config.json แล้วอัปขึ้น GitHub ได้เลย';
      return;
    }
  } catch (e) {}
  if (statusEl) statusEl.textContent = '✅ สร้างรหัสแบบเข้ารหัสแล้ว! คัดลอกข้อความด้านล่างไปวางในไฟล์ site-config.json';
}
