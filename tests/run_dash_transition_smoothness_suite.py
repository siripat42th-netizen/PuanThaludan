#!/usr/bin/env python3
"""Runtime regressions for 8-stage Dash scene preparation and transition safety."""
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent

def read(rel):
    return (ROOT / rel).read_text(encoding='utf-8')

ASSET = read('src/assets/asset-loader.js')
DASH = read('src/games/dash.js')
AUDIO = read('src/core/audio.js')
PEER = read('src/network/peer-adapter.js')
MOBILE = read('src/ui/mobile-controller.js')

checks = []
def check(code, label, ok, detail=''):
    status = 'PASS' if ok else 'FAIL'
    checks.append((code, status))
    print(f'[{status}] {code}: {label}' + (f' ({detail})' if detail else ''))

check('DASH-SMOOTH-01', 'Dash images have a dedicated decoded-stage preparation path',
      'prepareDashStage(stageId)' in ASSET and 'img.decode()' in ASSET and '_decodePromise' in ASSET)
check('DASH-SMOOTH-02', 'Stage changes enter a guarded loading phase before activating a new scene',
      "d.phase = 'loading'" in DASH and "if (d.phase === 'loading') return;" in DASH
      and 'd.loadingStageId === stageId' in DASH)
check('DASH-SMOOTH-03', 'A bounded watchdog prevents missing/corrupt images from trapping the game',
      'setTimeout(activateStage, 1600)' in DASH and 'd.transitionToken !== token' in DASH)
check('DASH-SMOOTH-04', 'Upcoming background and soundtrack are warmed before the stage boundary',
      'prepareDashNextStageAssets(nextStageId)' in DASH and 'preloadTrack' in AUDIO)
check('DASH-SMOOTH-05', 'Mobile clients receive the next stage id and prewarm local assets',
      'nextStageId:' in PEER and 'prepareMobileDashStageAssets(data.dash.nextStageId)' in MOBILE
      and 'prepareMobileDashStageAssets(frame.dash.nextStageId)' in MOBILE)
check('DASH-SMOOTH-06', 'Stop/finish invalidates pending stage callbacks and clears the transition watchdog',
      DASH.count('transitionToken = (Number(HOST.dash.transitionToken) || 0) + 1') >= 2
      and DASH.count('clearTimeout(HOST.dash.transitionTimeoutId)') >= 2)

node_script = r'''
const vm = require('vm');
const fs = require('fs');
const assert = require('assert');

function makeDashContext(options = {}) {
  const timers = new Map();
  let timerSeq = 1;
  const dash = {
    active: true, stageQueue: [1,2,3,4,5,6,7,8], queueIdx: 0, stageId: 1,
    stageDuration: 30, timer: 30, phase: 'idle', interTimer: 0,
    transitionToken: 0, loadingStageId: 0, transitionTimeoutId: null,
    finishOrder: [], tiles: [], windPhase: 'calm', windTimer: 2.6,
    shelters: [], windLines: [], iceBlocks: [], boulders: [], bombs: [],
    conveyors: [], gears: [], quicksands: [], lasers: [], meteors: [],
    boulderTimer: 0.7, bombTimer: 1, meteorTimer: 0.85
  };
  const elements = new Map();
  const getEl = id => {
    if (!elements.has(id)) elements.set(id, {
      textContent: '',
      classList: { add(){}, remove(){}, toggle(){} }
    });
    return elements.get(id);
  };
  const context = {
    console, Math, Map, Set, Promise,
    HOST: { dash, players: new Map(), particles: [], popups: [], practiceRound: false, roundSeq: 0, time: 0, mode: 'dash' },
    DASH_STAGES: Array.from({length:8}, (_,i)=>({id:i+1,title:'Stage '+(i+1),emoji:'🏁'})),
    DASH_TRACK_MIN_Y: 0.295, DASH_TRACK_MAX_Y: 0.865,
    document: { getElementById: getEl },
    setTimeout(fn, ms) { const id = timerSeq++; timers.set(id, {fn,ms}); return id; },
    clearTimeout(id) { timers.delete(id); },
    fireTimers() { for (const [id,t] of [...timers]) { timers.delete(id); t.fn(); } },
    pendingTimers: timers,
    AssetLoader: { prepareDashStage: options.prepareDashStage || (() => Promise.resolve(true)) },
    MusicEngine: { syncForHost(){}, preloadTrack(){ return Promise.resolve(null); } },
    Sound: { playPerfect(){}, playWarn(){}, playGrowl(){}, playHit(){}, playWin(){},
      playBlast(){}, playMiss(){}, playFall(){}, tone(){} },
    PracticeMode: { isActive(){return false;}, awardScore(_p,n){return n;}, syncButtons(){}, end(){}, begin(){}, canStartPractice(){return true;} },
    GameRegistry: { register(){} },
    PartyDirector: { isActive(){return false;}, onMinigameCompleted(){} },
    admitSpectatingPlayers(){}, addBots(){}, broadcastHostState(){}, sendPlayerPersonal(){},
    openLeaderboardModal(){},
    spawnParticles(){}, spawnPopup(){}, botEmote(){}, getBotProfile(){ return {}; }, getBotPersona(){ return {}; },
    getBotProfile(){ return {dashDodgeChance:0}; }, getBotPersona(){ return {key:'steady',clutchBoost:0.5}; },
    HOST_PLAYERS_EMPTY: true
  };
  context.window = { location: { protocol: 'https:' } };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('src/games/dash.js','utf8'), context, {filename:'dash.js'});
  return context;
}

async function flush() { await Promise.resolve(); await new Promise(resolve => setImmediate(resolve)); }

(async () => {
  // Verify the real AssetLoader waits for Image.decode() and caches the decode.
  let decodeCalls = 0;
  let finishDecode;
  class FakeImage {
    constructor() { this.naturalWidth = 1600; this.naturalHeight = 900; this._src = ''; }
    set src(value) { this._src = value; queueMicrotask(() => this.onload && this.onload()); }
    get src() { return this._src; }
    decode() { decodeCalls++; return new Promise(resolve => { finishDecode = resolve; }); }
  }
  const assetContext = { Image: FakeImage, Promise, Map, Set, queueMicrotask,
    DASH_STAGES: [{ bgKey: 'bg_dash_1' }], AVATARS: [], normalizeAvatarId: () => 0 };
  vm.createContext(assetContext);
  vm.runInContext(fs.readFileSync('src/assets/asset-loader.js','utf8'), assetContext, {filename:'asset-loader.js'});
  vm.runInContext("AssetLoader.loadImage('bg_dash_1', 'stage.jpg')", assetContext);
  const decodedPromise = vm.runInContext('AssetLoader.prepareDashStage(1)', assetContext);
  await flush();
  assert.equal(decodeCalls, 1, 'Image.decode() was not invoked exactly once');
  let decoded = false;
  decodedPromise.then(value => { decoded = value; });
  await flush();
  assert.equal(decoded, false, 'stage became ready before decoding completed');
  finishDecode();
  assert.equal(await decodedPromise, true, 'decoded Dash background did not resolve ready');
  assert.equal(await vm.runInContext('AssetLoader.prepareDashStage(1)', assetContext), true);
  assert.equal(decodeCalls, 1, 'decoded image was decoded again instead of using cache');

  // Exercise the real update/intermission/start-next chain through all eight scenes.
  const c = makeDashContext();
  vm.runInContext('startNextDashStage()', c);
  await flush();
  assert.equal(c.HOST.dash.phase, 'play');
  assert.equal(c.HOST.dash.stageId, 1);
  for (let stage = 1; stage <= 8; stage++) {
    vm.runInContext('updateDash(0.02)', c); // Empty runner set ends a test stage deterministically.
    if (stage < 8) {
      assert.equal(c.HOST.dash.phase, 'intermission', 'stage '+stage+' did not enter intermission');
      vm.runInContext('updateDash(2.5)', c);
      assert.equal(c.HOST.dash.phase, 'loading', 'stage '+(stage+1)+' did not enter loading');
      await flush();
      assert.equal(c.HOST.dash.phase, 'play', 'stage '+(stage+1)+' did not resume');
      assert.equal(c.HOST.dash.stageId, stage+1);
      assert.equal(c.HOST.dash.timer, 30, 'stage timer did not reset');
      assert.equal(c.HOST.dash.finishOrder.length, 0, 'finish order was not reset');
    }
  }
  assert.equal(c.HOST.dash.active, false, '8-stage queue did not finish cleanly');
  assert.equal(c.HOST.dash.phase, 'idle');

  // Verify the watchdog can activate a stage if image readiness never resolves.
  const stalled = makeDashContext({prepareDashStage: () => new Promise(() => {})});
  vm.runInContext('startNextDashStage()', stalled);
  assert.equal(stalled.HOST.dash.phase, 'loading');
  assert.equal(stalled.pendingTimers.size, 1);
  stalled.fireTimers();
  assert.equal(stalled.HOST.dash.phase, 'play', 'fallback watchdog failed to resume gameplay');
  assert.equal(stalled.HOST.dash.stageId, 1);

  // Verify a stale asynchronous completion cannot restart a stopped game.
  let resolvePreparation;
  const cancelled = makeDashContext({prepareDashStage: () => new Promise(resolve => { resolvePreparation = resolve; })});
  vm.runInContext('startNextDashStage()', cancelled);
  cancelled.HOST.dash.active = false;
  cancelled.HOST.dash.phase = 'idle';
  cancelled.HOST.dash.transitionToken += 1;
  resolvePreparation(true);
  await flush();
  assert.equal(cancelled.HOST.dash.phase, 'idle', 'stale prepare callback restarted stopped game');

  process.stdout.write('[PASS] DASH-ASSET-RUNTIME-01: Dash stage preparation waits for Image.decode() and reuses the decoded image\n');
  process.stdout.write('[PASS] DASH-RUNTIME-01: real stage update/intermission loop completed stages 1–8 in order\n');
  process.stdout.write('[PASS] DASH-RUNTIME-02: 1.6s watchdog prevents an indefinite stage-loading lock\n');
  process.stdout.write('[PASS] DASH-RUNTIME-03: cancelled transition callback cannot revive a stopped game\n');
})().catch(err => { console.error(err.stack || err); process.exitCode = 1; });
'''
proc = subprocess.run(['node', '-e', node_script], cwd=ROOT, text=True, capture_output=True)
print(proc.stdout, end='')
if proc.stderr:
    print(proc.stderr, file=sys.stderr, end='')
check('DASH-RUNTIME', 'Runtime integration and transition watchdog simulation', proc.returncode == 0,
      f'node exit={proc.returncode}')

passed = sum(status == 'PASS' for _, status in checks)
failed = sum(status == 'FAIL' for _, status in checks)
print(f'\nSUMMARY: {passed} PASS, {failed} FAIL')
sys.exit(1 if failed else 0)
