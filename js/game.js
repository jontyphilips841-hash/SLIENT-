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
      this._trailAccum = 0;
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
      this._emitHud();
    }

    startGame() {
      const selectedLevelId = this.state.selectedLevelId;
      this.state = SC.createInitialState(this.config, selectedLevelId);
      this.state.mode = SC.GAME_MODES.PLAYING;
      this._trailAccum = 0;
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
      const courier = this.state.courier;
      const move = this.input.getMovementVector();
      const sneaking = this.input.isSneaking();
      const speed = sneaking
        ? this.config.PLAYER.SNEAK_SPEED
        : this.config.PLAYER.WALK_SPEED;

      courier.sneaking = sneaking;
      courier.vx = move.x * speed;
      courier.vy = move.y * speed;
      courier.moving = move.x !== 0 || move.y !== 0;

      if (courier.moving) {
        courier.facing = Math.atan2(move.y, move.x);
      }

      courier.x += courier.vx * dt;
      courier.y += courier.vy * dt;

      // Keep courier inside arena bounds
      const minX = this.config.CANVAS.PADDING + courier.radius;
      const maxX = this.config.CANVAS.WIDTH - this.config.CANVAS.PADDING - courier.radius;
      const minY = this.config.CANVAS.PADDING + courier.radius;
      const maxY = this.config.CANVAS.HEIGHT - this.config.CANVAS.PADDING - courier.radius;

      courier.x = Math.min(Math.max(courier.x, minX), maxX);
      courier.y = Math.min(Math.max(courier.y, minY), maxY);

      // Update faint movement trail
      this._trailAccum += dt;
      if (courier.moving && this._trailAccum >= 0.04) {
        this._trailAccum = 0;
        courier.trail.push({ x: courier.x, y: courier.y, sneaking });
        if (courier.trail.length > 14) {
          courier.trail.shift();
        }
      } else if (!courier.moving && courier.trail.length > 0 && this._trailAccum >= 0.05) {
        this._trailAccum = 0;
        courier.trail.shift();
      }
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
