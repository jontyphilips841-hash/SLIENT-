/**
 * Silent Courier - Phase 1 Configuration
 * Centralizes canvas dimensions, colors, timing limits, and entity defaults.
 */
(function (root) {
  "use strict";

  const SC = (root.SilentCourier = root.SilentCourier || {});

  SC.CONFIG = Object.freeze({
    TITLE: "Silent Courier",
    PHASE: 19,

    // Logical canvas resolution (scaled cleanly to device pixel ratio)
    CANVAS: Object.freeze({
      WIDTH: 960,
      HEIGHT: 540,
      TILE_SIZE: 48,
      PADDING: 28
    }),

    // Game loop timing safeguards
    LOOP: Object.freeze({
      MAX_DELTA_SECONDS: 0.05, // Prevents huge jumps after tab switching
      FPS_SAMPLE_WEIGHT: 0.1
    }),

    // Visual palette (stealth night-city mood)
    COLORS: Object.freeze({
      BACKGROUND: "#080d14",
      BACKGROUND_INNER: "#0f1926",
      GRID_MINOR: "rgba(96, 134, 173, 0.08)",
      GRID_MAJOR: "rgba(96, 134, 173, 0.16)",
      BORDER: "rgba(126, 162, 196, 0.25)",
      RETICLE: "rgba(76, 212, 192, 0.35)",
      COURIER_FILL: "#f5b942",
      COURIER_SNEAK: "#4cd4c0",
      COURIER_RING: "rgba(245, 185, 66, 0.25)",
      COURIER_SNEAK_RING: "rgba(76, 212, 192, 0.22)",
      TEXT_DIM: "rgba(155, 182, 209, 0.55)",
      SCANLINE: "rgba(255, 255, 255, 0.018)"
    }),

    // Silent Courier player movement & stealth tuning
    PLAYER: Object.freeze({
      RADIUS: 14,
      WALK_SPEED: 225,
      SNEAK_SPEED: 118,
      ACCEL: 15,
      DECEL: 14,
      TURN_SPEED: 16,
      MAX_FOOTSTEPS: 12
    }),

    // Sector catalog displayed in Level Selection (ready for Phase 3+ layouts)
    LEVELS: Object.freeze([
      Object.freeze({
        id: "sector-01",
        code: "SECTOR 01",
        name: "Training Facility",
        difficulty: "Easy",
        packages: 1,
        description: "Guided course covering movement, pickup, stealth, and extraction."
      }),
      Object.freeze({
        id: "sector-02",
        code: "SECTOR 02",
        name: "Security Corridor",
        difficulty: "Normal",
        packages: 2,
        description: "Narrow hallways with multiple sound sensors requiring silent movement."
      }),
      Object.freeze({
        id: "sector-03",
        code: "SECTOR 03",
        name: "Warehouse Challenge",
        difficulty: "Hard",
        packages: 3,
        description: "Dense warehouse with crates, barriers, and overlapping sound zones."
      }),
      Object.freeze({
        id: "sector-04",
        code: "SECTOR 04",
        name: "Advanced Security Zone",
        difficulty: "Ghost",
        packages: 3,
        description: "Moving security barriers and dense overlapping sound sensors."
      }),
      Object.freeze({
        id: "sector-05",
        code: "SECTOR 05",
        name: "Final Delivery Mission",
        difficulty: "Ghost",
        packages: 3,
        zeroAlert: true,
        description: "Zero-alert finale. Trigger any sound sensor and the mission fails."
      })
    ])
  });
})(window);
