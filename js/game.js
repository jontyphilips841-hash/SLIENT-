/**
 * Silent Courier - Phase 1 Core Game Controller
 * Owns the requestAnimationFrame game loop, state transitions, and update/render pipeline.
 */
(function (root) {
  "use strict";

  const SC = (root.SilentCourier = root.SilentCourier || {});

  class Game {
    constructor(canvas, config, onHudUpdate) {
      this.config = config;
      this.onHudUpdate = onHudUpdate || function () {};
      this.state = SC.createInitialState(config);
      this.renderer = new SC.Renderer(canvas, config);
      this.input = new SC.InputManager({
        onEscape: () => {
          if (this.state.mode === SC.GAME_MODES.MENU) {
            if (this.state.menuView !== SC.MENU_VIEWS.MAIN) {
              this.setMenuView(SC.MENU_VIEWS.MAIN);
            }
          } else {
            this.togglePause();
          }
        },
        onTogglePause: () => this.togglePause(),
        onConfirm: () => {
          if (this.state.mode === SC.GAME_MODES.MENU) {
            if (this.state.menuView !== SC.MENU_VIEWS.INSTRUCTIONS) {
              this.startGame();
            }
          } else if (this.state.mode === SC.GAME_MODES.PAUSED) {
            this.resumeGame();
          }
        }
      });

      this._rafId = null;
      this._lastTimestamp = 0;
      this._hudAccum = 0;
      this._boundLoop = this._loop.bind(this);
      this._boundResize = () => this.renderer.resize();
    }

    init() {
      this.input.attach();
      window.addEventListener("resize", this._boundResize);
      this._lastTimestamp = performance.now();
      this._emitHud();
      this._rafId = requestAnimationFrame(this._boundLoop);
    }

    destroy() {
      if (this._rafId !== null) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
      this.input.detach();
      window.removeEventListener("resize", this._boundResize);
    }

    getSelectedLevel() {
      return this.config.LEVELS.find((l) => l.id === this.state.selectedLevelId)
        || this.config.LEVELS[0];
    }

    setMenuView(view) {
      if (this.state.mode !== SC.GAME_MODES.MENU) return;
      this.state.menuView = view;
      this._emitHud();
    }

    selectLevel(levelId) {
      const exists = this.config.LEVELS.some((l) => l.id === levelId);
      if (!exists) return;
      this.state.selectedLevelId = levelId;
      // Swap live preview layout when selecting sectors from the menu
      if (this.state.mode === SC.GAME_MODES.MENU) {
        const layout = SC.getLevelLayout(levelId);
        this.state.world.layout = layout;
        this.state.world.walls = layout.walls;
        this.state.world.obstacles = layout.obstacles;
        this.state.world.deliveries = layout.deliveries;
        this.state.world.extraction = layout.extraction;
        this.state.world.spawn = layout.spawn;
        this.state.courier.x = layout.spawn.x;
        this.state.courier.y = layout.spawn.y;
      }
      this._emitHud();
    }

    startGame() {
      const selectedLevelId = this.state.selectedLevelId;
      this.state = SC.createInitialState(this.config, selectedLevelId);
      this.state.mode = SC.GAME_MODES.PLAYING;
      this._emitHud();
    }

    pauseGame() {
      if (this.state.mode === SC.GAME_MODES.PLAYING) {
        this.state.mode = SC.GAME_MODES.PAUSED;
        this._emitHud();
      }
    }

    resumeGame() {
      if (this.state.mode === SC.GAME_MODES.PAUSED) {
        this.state.mode = SC.GAME_MODES.PLAYING;
        this._emitHud();
      }
    }

    togglePause() {
      if (this.state.mode === SC.GAME_MODES.PLAYING) {
        this.pauseGame();
      } else if (this.state.mode === SC.GAME_MODES.PAUSED) {
        this.resumeGame();
      }
    }

    returnToMenu() {
      const selectedLevelId = this.state.selectedLevelId;
      this.state = SC.createInitialState(this.config, selectedLevelId);
      this._emitHud();
    }

    _loop(timestamp) {
      const rawDt = (timestamp - this._lastTimestamp) / 1000;
      this._lastTimestamp = timestamp;

      // Clamp delta time so physics remain stable if the tab loses focus
      const dt = Math.min(Math.max(rawDt, 0), this.config.LOOP.MAX_DELTA_SECONDS);

      if (rawDt > 0) {
        const currentFps = 1 / rawDt;
        const w = this.config.LOOP.FPS_SAMPLE_WEIGHT;
        this.state.fps = this.state.fps === 0
          ? currentFps
          : this.state.fps * (1 - w) + currentFps * w;
      }

      this.update(dt);
      this.render();

      this._rafId = requestAnimationFrame(this._boundLoop);
    }

    update(dt) {
      this.state.ambientTime += dt;
      this.state.frameCount += 1;

      if (this.state.mode === SC.GAME_MODES.PLAYING) {
        this.state.elapsedTime += dt;
        this._updateCourier(dt);

        // Hook points for future phases:
        // this._updateGuards(dt);
        // this._updateObjectives(dt);
        // this._checkDetection();
      }

      this._hudAccum += dt;
      if (this._hudAccum >= 0.1) {
        this._hudAccum = 0;
        this._emitHud();
      }
    }

    _updateCourier(dt) {
      SC.Player.updatePlayer(this.state.courier, this.input, dt, this.state.world, this.config);
    }

    render() {
      this.renderer.render(this.state);
    }

    _emitHud() {
      this.onHudUpdate(this.state);
    }
  }

  SC.Game = Game;
})(window);
