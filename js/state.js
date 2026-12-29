/**
 * Silent Courier - Phase 1 Game State
 * Defines legal game modes and holds runtime session state.
 */
(function (root) {
  "use strict";

  const SC = (root.SilentCourier = root.SilentCourier || {});

  const GAME_MODES = Object.freeze({
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED"
  });

  const MENU_VIEWS = Object.freeze({
    MAIN: "MAIN",
    INSTRUCTIONS: "INSTRUCTIONS",
    LEVELS: "LEVELS"
  });

  function createInitialState(config, selectedLevelId) {
    const startX = config.CANVAS.WIDTH * 0.5;
    const startY = config.CANVAS.HEIGHT * 0.5;
    const defaultLevelId = config.LEVELS[0].id;

    return {
      mode: GAME_MODES.MENU,
      menuView: MENU_VIEWS.MAIN,
      selectedLevelId: selectedLevelId || defaultLevelId,
      elapsedTime: 0, // Active gameplay time in seconds
      ambientTime: 0, // Continuous visual time (for menu radar pulse)
      frameCount: 0,
      fps: 0,

      // Placeholder courier entity for Phase 1 verification
      courier: {
        x: startX,
        y: startY,
        vx: 0,
        vy: 0,
        facing: -Math.PI / 2,
        radius: config.PLAYER.RADIUS,
        sneaking: false,
        moving: false,
        trail: []
      },

      // Reserved containers for future phases
      world: {
        obstacles: [],
        guards: [],
        objectives: []
      }
    };
  }

  SC.GAME_MODES = GAME_MODES;
  SC.MENU_VIEWS = MENU_VIEWS;
  SC.createInitialState = createInitialState;
})(window);
