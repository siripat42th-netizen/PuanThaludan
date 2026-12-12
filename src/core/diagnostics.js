// ============================================================================
// Module: src/core/diagnostics.js — Structured Network & Performance Telemetry
// ============================================================================

const Diagnostics = {
  fps: 60,
  avgFrameMs: 16.7,
  _frameAccum: 0,
  _frameCount: 0,
  packetsIn: 0,
  packetsOut: 0,
  droppedSchema: 0,
  droppedRateLimit: 0,
  droppedStaleRound: 0,
  droppedAuth: 0,
  droppedReplay: 0,
  droppedPhase: 0,
  droppedPrivateFailClosed: 0,
  reconnectCount: 0,
  lateJoinCount: 0,
  heartbeatsSent: 0,
  heartbeatsIn: 0,
  silentDropCount: 0,
  peerConflictCount: 0,
  hostRecovered: false,
  lastHeartbeatAt: 0,
  events: [],

  recordFrame(dt) {
    this._frameAccum += dt;
    this._frameCount++;
    if (this._frameAccum >= 0.5) {
      this.fps = Math.round(this._frameCount / this._frameAccum);
      this.avgFrameMs = Math.round((this._frameAccum / this._frameCount) * 10000) / 10;
      this._frameAccum = 0;
      this._frameCount = 0;
    }
  },

  recordIn() { this.packetsIn++; },
  recordOut() { this.packetsOut++; },

  recordDrop(reason) {
    if (reason === 'schema' || reason === 'oversize') this.droppedSchema++;
    else if (reason === 'rate_limit') this.droppedRateLimit++;
    else if (reason === 'stale_round' || reason === 'missing_round') this.droppedStaleRound++;
    else if (reason === 'auth') this.droppedAuth++;
    else if (reason === 'replay_seq' || reason === 'duplicate_msg') this.droppedReplay++;
    else if (reason === 'phase') this.droppedPhase++;
    else if (reason === 'private_fail_closed') this.droppedPrivateFailClosed++;
  },

  log(category, message) {
    const now = new Date();
    const ts = String(now.getHours()).padStart(2, '0') + ':' +
               String(now.getMinutes()).padStart(2, '0') + ':' +
               String(now.getSeconds()).padStart(2, '0');
    this.events.unshift({ ts, category, message: String(message) });
    if (this.events.length > 40) this.events.length = 40;
  },

  getSnapshot() {
    const netLabels = {
      connecting: 'กำลังเชื่อมต่อ...',
      connected: 'ออนไลน์พร้อมใช้งาน',
      reconnecting: 'กำลังเชื่อมใหม่...',
      disconnected: 'ตัดการเชื่อมต่อ',
      fallback: 'โหมดเครื่องเดียวกัน (ไม่พบเซิร์ฟเวอร์ออนไลน์)',
      failed: 'เชื่อมต่อออนไลน์ล้มเหลว'
    };
    const netState = (typeof HOST !== 'undefined' && HOST.networkState) ? HOST.networkState : 'disconnected';
    const remoteConns = (typeof HOST !== 'undefined' && HOST.conns) ? HOST.conns.size : 0;
    const totalPlayers = (typeof HOST !== 'undefined' && HOST.players) ? HOST.players.size : 0;
    let bots = 0, spectating = 0;
    if (typeof HOST !== 'undefined' && HOST.players) {
      HOST.players.forEach(p => {
        if (p.isBot) bots++;
        if (p.spectating) spectating++;
      });
    }
    return {
      version: APP_VERSION,
      networkState: netState,
      networkLabel: netLabels[netState] || netState,
      roomCode: (typeof HOST !== 'undefined') ? HOST.roomCode : '----',
      remoteConns,
      totalPlayers,
      bots,
      spectating,
      fps: this.fps,
      avgFrameMs: this.avgFrameMs,
      packetsIn: this.packetsIn,
      packetsOut: this.packetsOut,
      droppedSchema: this.droppedSchema,
      droppedRateLimit: this.droppedRateLimit,
      droppedStaleRound: this.droppedStaleRound,
      droppedAuth: this.droppedAuth,
      droppedReplay: this.droppedReplay,
      droppedPhase: this.droppedPhase,
      droppedPrivateFailClosed: this.droppedPrivateFailClosed,
      reconnectCount: this.reconnectCount,
      lateJoinCount: this.lateJoinCount,
      heartbeatsSent: this.heartbeatsSent,
      heartbeatsIn: this.heartbeatsIn,
      silentDropCount: this.silentDropCount,
      peerConflictCount: this.peerConflictCount,
      hostRecovered: this.hostRecovered,
      hostSessionId: (typeof HOST !== 'undefined' && HOST.hostSessionId) ? HOST.hostSessionId : '',
      lastHeartbeatAt: this.lastHeartbeatAt,
      events: this.events.slice(0, 18)
    };
  }
};
