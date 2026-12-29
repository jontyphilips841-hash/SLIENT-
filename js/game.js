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
      this.audio = SC.AudioManager ? new SC.AudioManager() : null;
      this.unlockedCount = this._loadUnlockedCount();
      this._warnTick = 0;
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
        onToggleStealth: () => {
          if (this.state.mode === SC.GAME_MODES.PLAYING) {
            this.state.courier.stealthToggled = !this.state.courier.stealthToggled;
            this._emitHud();
          }
        },
        onConfirm: () => {
          if (this.state.mode === SC.GAME_MODES.MENU) {
            if (this.state.menuView !== SC.MENU_VIEWS.INSTRUCTIONS) {
              this.startGame();
            }
          } else if (this.state.mode === SC.GAME_MODES.PAUSED) {
            this.resumeGame();
          } else if (this.state.mode === SC.GAME_MODES.COMPLETE) {
            this.startNextLevel();
          } else if (this.state.mode === SC.GAME_MODES.FAILED) {
            this.startGame();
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

    _loadUnlockedCount() {
      try {
        const raw = window.localStorage && window.localStorage.getItem("silent_courier_unlocked");
        const parsed = parseInt(raw, 10);
        if (parsed >= 1 && parsed <= this.config.LEVELS.length) return parsed;
      } catch (e) {}
      return 1;
    }

    _saveUnlockedCount() {
      try {
        if (window.localStorage) {
          window.localStorage.setItem("silent_courier_unlocked", String(this.unlockedCount));
        }
      } catch (e) {}
    }

    isLevelUnlocked(levelId) {
      const idx = this.config.LEVELS.findIndex((l) => l.id === levelId);
      return idx >= 0 && idx < this.unlockedCount;
    }

    unlockNextLevel() {
      const idx = this.config.LEVELS.findIndex((l) => l.id === this.state.selectedLevelId);
      if (idx >= 0 && idx + 2 > this.unlockedCount && idx + 1 < this.config.LEVELS.length) {
        this.unlockedCount = idx + 2;
        this._saveUnlockedCount();
      }
    }

    selectLevel(levelId) {
      if (!this.isLevelUnlocked(levelId)) return;
      this.state.selectedLevelId = levelId;
      // Swap live preview layout when selecting sectors from the menu
      if (this.state.mode === SC.GAME_MODES.MENU) {
        const layout = SC.getLevelLayout(levelId);
        this.state.world.layout = layout;
        this.state.world.walls = layout.walls;
        this.state.world.obstacles = layout.obstacles;
        this.state.world.movingObstacles = (layout.movingObstacles || []).map((m) =>
          Object.assign({}, m, { baseX: m.x, baseY: m.y })
        );
        this.state.world.deliveries = layout.deliveries;
        this.state.world.packages = SC.Items.createPackages(layout.deliveries);
        this.state.world.sensors = SC.Sensors.createSensors(layout.sensors);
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
      if (this.audio) this.audio.startMusic();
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

    startNextLevel() {
      const levels = this.config.LEVELS;
      const idx = levels.findIndex((l) => l.id === this.state.selectedLevelId);
      const nextIdx = (idx + 1) % levels.length;
      this.state.selectedLevelId = levels[nextIdx].id;
      this.startGame();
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
        this._updateMovingObstacles(this.state.ambientTime);
        this._updateCourier(dt);
        SC.Sensors.updateSensors(this.state, dt);

        // Subtle warning beep while sensor alert rises
        if (this.audio && !this.state.alertActive && this.state.maxAlertLevel > 0.28) {
          this._warnTick -= dt;
          if (this._warnTick <= 0) {
            this._warnTick = 0.42;
            this.audio.playWarning();
          }
        } else {
          this._warnTick = 0;
        }

        // Lose condition: if any sound sensor detects the player, fail the mission
        if (this.state.alertActive) {
          const tripped = (this.state.world.sensors || []).find((s) => s.triggered);
          this.state.failedSensorId = tripped ? tripped.id : "";
          this.state.mode = SC.GAME_MODES.FAILED;
          if (this.audio) this.audio.playAlert();
          this._emitHud();
          return;
        }

        const pickupResult = SC.Items.updatePickups(this.state, dt);
        if (pickupResult.pickedUp) {
          if (this.audio) this.audio.playPickup();
          this._emitHud();
        }
        if (pickupResult.lockedWarning && this.audio) {
          this.audio.playLocked();
        }
        if (pickupResult.reachedExit) {
          this.state.mode = SC.GAME_MODES.COMPLETE;
          this.unlockNextLevel();
          if (this.audio) this.audio.playDelivery();
          this._emitHud();
        }

        // Hook points for future phases:
        // this._updateGuards(dt);
        // this._checkDetection();
      } else if (this.state.mode === SC.GAME_MODES.COMPLETE) {
        // Keep completion burst fading smoothly behind the overlay
        for (let i = this.state.effects.length - 1; i >= 0; i--) {
          const fx = this.state.effects[i];
          fx.life -= dt * 1.1;
          if (fx.life <= 0) this.state.effects.splice(i, 1);
        }
      }

      this._hudAccum += dt;
      if (this._hudAccum >= 0.1) {
        this._hudAccum = 0;
        this._emitHud();
      }
    }

    _updateMovingObstacles(time) {
      const movers = this.state.world.movingObstacles;
      if (!movers || !movers.length) return;
      for (const m of movers) {
        const offset = Math.sin(time * m.speed + (m.phase || 0)) * m.range;
        if (m.axis === "x") {
          m.x = m.baseX + offset;
        } else {
          m.y = m.baseY + offset;
        }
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
