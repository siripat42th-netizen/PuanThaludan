// ============================================================================
// Module: src/main.js — Bootstrap, Pre-Bootstrap APK/Pages Routing,
// Host Reload Recovery, WakeLock & Teardown (v1.2.1)
// ============================================================================

let _screenWakeLock = null;
function requestScreenWakeLockSafe() {
  if (typeof navigator !== 'undefined' && navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
    navigator.wakeLock.request('screen').then(lock => { _screenWakeLock = lock; }).catch(() => {});
  }
}

function detectApkBootstrapFlag(searchStr, globalFlag) {
  try {
    const params = new URLSearchParams(searchStr || '');
    if (params.get('apk') === '1') return true;
  } catch (e) {}
  return Boolean(globalFlag);
}

function resolveInitialRoute(searchStr, viewportWidth, globalApkFlag) {
  const params = new URLSearchParams(searchStr || '');
  const room = (params.get('room') || '').trim();
  const forceHost = params.get('host') === '1';
  const isApk = detectApkBootstrapFlag(searchStr, globalApkFlag);
  if (room) return { route: 'player', roomCode: room.toUpperCase(), isApk };
  if (forceHost) return { route: 'host', roomCode: '', isApk };
  if (isApk) return { route: 'host', roomCode: '', isApk: true };
  // v2.5.0: Anyone visiting the public URL goes straight to the roomless Join Launcher!
  // Host opens via APK, ?host=1, or the top-right "👑 พิธีกร" button.
  return { route: 'launcher', roomCode: '', isApk: false };
}

function initHost() {
  if (HOST.initialized) return;
  HOST.initialized = true;

  const recoveredSnap = (typeof HostPersistence !== 'undefined') ? HostPersistence.load() : null;
  let didRecover = false;
  if (recoveredSnap) {
    didRecover = HostPersistence.restore(recoveredSnap);
  }
  if (window._ptdHostLauncherPick) {
    if (Number.isFinite(Number(window._ptdHostLauncherPick.avatarId))) {
      HOST.hostProfile.avatarId = normalizeAvatarId(window._ptdHostLauncherPick.avatarId);
    }
    if (window._ptdHostLauncherPick.name) {
      HOST.hostProfile.name = sanitizePlayerName(window._ptdHostLauncherPick.name, HOST.hostProfile.name || 'พิธีกร');
    }
  }
  // v2.5.0: Fixed main room code (PTD1) so anyone with the URL joins directly without typing a code!
  if (!didRecover || !HOST.roomCode) {
    HOST.roomCode = (typeof DEFAULT_MAIN_ROOM_CODE !== 'undefined') ? DEFAULT_MAIN_ROOM_CODE : 'PTD1';
  }
  // v2.5.2: Default migration & safe range clamp so Host starts with Oat (avatarId 46)
  try {
    if (!localStorage.getItem('ptd_host_oat_default_v252')) {
      if (!window._ptdHostLauncherPick && (HOST.hostProfile.avatarId === 0 || HOST.hostProfile.avatarId >= AVATARS.length)) {
        HOST.hostProfile.avatarId = 46;
      }
      localStorage.setItem('ptd_host_oat_default_v252', '1');
    } else if (HOST.hostProfile.avatarId < 0 || HOST.hostProfile.avatarId >= AVATARS.length) {
      HOST.hostProfile.avatarId = 46;
    }
  } catch (e) {}

  document.getElementById('roomCodeText').textContent = HOST.roomCode;
  document.getElementById('qrRoomCode').textContent = HOST.roomCode;

  setReducedMotion(HOST.reducedMotion);
  AssetLoader.preloadAll();
  RoomService.ensureHostPlayer();
  syncHostProfilePill();
  const railEl = document.getElementById('hostRosterRail');
  if (railEl) railEl.classList.add('collapsed');
  const rBtn = document.getElementById('btnToggleRoster');
  if (rBtn) rBtn.classList.remove('active');
  renderHostRosterRail();
  if (typeof syncHostQuickStartBtn === 'function') syncHostQuickStartBtn();
  if (typeof initHostTouchController === 'function') initHostTouchController();
  if (typeof initVisualViewportChatFix === 'function') initVisualViewportChatFix();
  if (typeof initStartMascotStage === 'function') initStartMascotStage('hostStartMascotStage', 'hostStartMascotBubble');
  if (!window.PTD_ANDROID_APK && !window._ptdHostSplashShown) {
    window._ptdHostSplashShown = true;
    const hOv = document.getElementById('hostStartOverlay');
    if (hOv) hOv.classList.remove('hidden');
  }
  HostInputAdapter.init();
  NetworkAdapter.init(HOST.roomCode, didRecover);
  requestScreenWakeLockSafe();

  if (didRecover) {
    setHostLog(`กู้ห้องเดิม ${HOST.roomCode} และคะแนนผู้เล่นกลับมาแล้ว — มือถือที่เปิดค้างไว้จะเชื่อมกลับอัตโนมัติ`);
    if (typeof showAstralToast === 'function') {
      showAstralToast(`🔄 กู้ห้องเดิม ${HOST.roomCode} กลับมาแล้ว`, 3600);
    }
  } else if (typeof HostPersistence !== 'undefined') {
    HostPersistence.save(true);
  }

  if (typeof MusicEngine !== 'undefined') MusicEngine.syncForHost();
  resizeStage();
  window.addEventListener('resize', resizeStage);
  window.addEventListener('beforeunload', onHostBeforeUnload);
  LoopController.start();
}

function onHostBeforeUnload() {
  if (typeof HostPersistence !== 'undefined') HostPersistence.save(true);
  cleanupHost(false);
}

function cleanupHost(notifyRoomClosed = true) {
  LoopController.stop();
  MusicEngine.stop();
  GameRegistry.stopAll(true);
  HostInputAdapter.destroy();
  if (HOST.resizeTimerId !== null) {
    clearTimeout(HOST.resizeTimerId);
    HOST.resizeTimerId = null;
  }
  if (window.MOBILE_SIM && typeof window.MOBILE_SIM.destroy === 'function') {
    window.MOBILE_SIM.destroy();
    window.MOBILE_SIM = null;
  }
  NetworkAdapter.cleanup(Boolean(notifyRoomClosed), Boolean(notifyRoomClosed));
  window.removeEventListener('resize', resizeStage);
  window.removeEventListener('beforeunload', onHostBeforeUnload);
  HOST.initialized = false;
}

const initialRouteInfo = resolveInitialRoute(window.location.search, window.innerWidth, window.PTD_ANDROID_APK);
if (initialRouteInfo.isApk) {
  window.PTD_ANDROID_APK = true;
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.classList.add('android-apk');
  }
}

function bootInitialRoute() {
  if (initialRouteInfo.route === 'player') {
    document.getElementById('hostApp').classList.add('hidden');
    const mRoot = document.getElementById('mobileStandalone');
    mRoot.classList.remove('hidden');
    setReducedMotion(HOST.reducedMotion);
    AssetLoader.preloadAll();
    requestScreenWakeLockSafe();
    if (typeof initVisualViewportChatFix === 'function') initVisualViewportChatFix();
    window.MOBILE_STANDALONE = mountMobileController(mRoot, initialRouteInfo.roomCode, false);
    window.addEventListener('beforeunload', () => {
      if (window.MOBILE_STANDALONE) window.MOBILE_STANDALONE.destroy();
    });
  } else if (initialRouteInfo.route === 'launcher') {
    document.getElementById('hostApp').classList.add('hidden');
    const hub = document.getElementById('mobileEntryHub');
    if (hub) hub.classList.remove('hidden');
    setReducedMotion(HOST.reducedMotion);
    AssetLoader.preloadAll();
    if (typeof initStartMascotStage === 'function') initStartMascotStage('launcherMascotStage', 'launcherMascotBubble');
    if (typeof initVisualViewportChatFix === 'function') initVisualViewportChatFix();
    const inp = document.getElementById('launcherRoomInput');
    if (inp) {
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') joinRoomFromLauncher(); });
    }
  } else {
    if (typeof PrivacyGate !== 'undefined') {
      PrivacyGate.requireHostAccess(() => initHost());
    } else {
      initHost();
    }
  }
}

if (typeof PrivacyGate !== 'undefined') {
  if (initialRouteInfo.route === 'host') {
    const hEl = document.getElementById('hostApp');
    if (hEl && !PrivacyGate.isHostAuthenticated()) hEl.classList.add('hidden');
  }
  PrivacyGate.loadConfig().then(() => {
    if (!PrivacyGate.config.siteEnabled) {
      PrivacyGate.showMaintenanceScreen();
      return;
    }
    bootInitialRoute();
  });
} else {
  bootInitialRoute();
}
