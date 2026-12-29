/**
 * Silent Courier - Phase 3 Game State
 * Defines legal game modes, menu views, and loads the selected sector environment.
 */
(function (root) {
  "use strict";

  const SC = (root.SilentCourier = root.SilentCourier || {});

  const GAME_MODES = Object.freeze({
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    COMPLETE: "COMPLETE",
    FAILED: "FAILED"
  });

  const MENU_VIEWS = Object.freeze({
    MAIN: "MAIN",
    INSTRUCTIONS: "INSTRUCTIONS",
    LEVELS: "LEVELS"
  });

  function createInitialState(config, selectedLevelId) {
    const defaultLevelId = config.LEVELS[0].id;
    const levelId = selectedLevelId || defaultLevelId;
    const layout = SC.getLevelLayout(levelId);

    return {
      mode: GAME_MODES.MENU,
      menuView: MENU_VIEWS.MAIN,
      selectedLevelId: levelId,
      elapsedTime: 0, // Active gameplay time in seconds
      ambientTime: 0, // Continuous visual time (for menu radar pulse & markers)
      frameCount: 0,
      fps: 0,

      // Delivery objective state
      collectedCount: 0,
      extractionUnlocked: false,
      lockedHintTimer: 0,
      alertActive: false,
      maxAlertLevel: 0,
      alertCount: 0,
      alertBannerText: "",
      alertBannerTimer: 0,
      noiseRipples: [],
      noiseRippleTimer: 0,
      effects: [],

      // Courier spawned at the active sector's entry pad
      courier: SC.Player.createPlayer(layout.spawn, config),

      // Loaded single-screen environment data
      world: {
        layout,
        walls: layout.walls,
        obstacles: layout.obstacles,
        movingObstacles: (layout.movingObstacles || []).map((m) =>
          Object.assign({}, m, { baseX: m.x, baseY: m.y })
        ),
        deliveries: layout.deliveries,
        packages: SC.Items.createPackages(layout.deliveries),
        sensors: SC.Sensors.createSensors(layout.sensors),
        extraction: layout.extraction,
        spawn: layout.spawn,
        guards: [] // Reserved for future phases
      }
    };
  }

  function getGameProgress(state) {
    const total = state.world.packages ? state.world.packages.length : 0;
    if (state.mode === GAME_MODES.COMPLETE) return 100;
    if (total === 0) return 0;
    return Math.round((state.collectedCount / total) * 85);
  }

  function getDeliveryStatus(state) {
    if (state.mode === GAME_MODES.COMPLETE) return "COMPLETE";
    if (state.extractionUnlocked) return "EXTRACT";
    if (state.collectedCount > 0) return "IN TRANSIT";
    return "PENDING";
  }

  SC.GAME_MODES = GAME_MODES;
  SC.MENU_VIEWS = MENU_VIEWS;
  SC.createInitialState = createInitialState;
  SC.getGameProgress = getGameProgress;
  SC.getDeliveryStatus = getDeliveryStatus;
})(window);
