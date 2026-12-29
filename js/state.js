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

  function createInitialState(config) {
    const startX = config.CANVAS.WIDTH * 0.5;
    const startY = config.CANVAS.HEIGHT * 0.5;

    return {
      mode: GAME_MODES.MENU,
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
  SC.createInitialState = createInitialState;
})(window);
