/**
 * Silent Courier - Phase 1 Bootstrap
 * Connects DOM elements and overlays to the Game controller once the page is ready.
 */
(function (root) {
  "use strict";

  const SC = (root.SilentCourier = root.SilentCourier || {});

  function formatTime(seconds) {
    const total = Math.floor(seconds);
    const mins = String(Math.floor(total / 60)).padStart(2, "0");
    const secs = String(total % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  }

  function bootstrap() {
    const canvas = document.getElementById("gameCanvas");
    const menuOverlay = document.getElementById("menuOverlay");
    const pauseOverlay = document.getElementById("pauseOverlay");
    const startBtn = document.getElementById("startBtn");
    const resumeBtn = document.getElementById("resumeBtn");
    const menuBtn = document.getElementById("menuBtn");
    const pauseBtn = document.getElementById("pauseBtn");
    const statusDot = document.getElementById("statusDot");
    const hudState = document.getElementById("hudState");
    const hudTime = document.getElementById("hudTime");
    const hudFps = document.getElementById("hudFps");
    const footerHint = document.getElementById("footerHint");
    const footerCoords = document.getElementById("footerCoords");

    if (!canvas) {
      console.error("Silent Courier: #gameCanvas element not found.");
      return;
    }

    const updateUI = (state) => {
      const { MENU, PLAYING, PAUSED } = SC.GAME_MODES;

      menuOverlay.classList.toggle("overlay--active", state.mode === MENU);
      pauseOverlay.classList.toggle("overlay--active", state.mode === PAUSED);
      pauseBtn.hidden = state.mode === MENU;
      pauseBtn.textContent = state.mode === PAUSED ? "Resume" : "Pause";

      statusDot.classList.toggle("is-active", state.mode === PLAYING);
      statusDot.classList.toggle("is-paused", state.mode === PAUSED);

      hudState.textContent = `STATE: ${state.mode}`;
      hudTime.textContent = formatTime(state.elapsedTime);
      hudFps.textContent = state.fps > 0 ? `FPS: ${Math.round(state.fps)}` : "FPS: --";

      if (state.mode === MENU) {
        footerHint.innerHTML =
          "Press <strong>Enter</strong> or click <strong>Initialize Mission</strong> to enter the arena.";
        footerCoords.textContent = "POS: --, --";
      } else if (state.mode === PAUSED) {
        footerHint.innerHTML =
          "Press <strong>P</strong>, <strong>Esc</strong>, or <strong>Enter</strong> to resume.";
        footerCoords.textContent = `POS: ${Math.round(state.courier.x)}, ${Math.round(state.courier.y)}`;
      } else {
        footerHint.innerHTML =
          "Hold <strong>Shift</strong> to sneak &middot; Press <strong>P</strong> / <strong>Esc</strong> to pause.";
        footerCoords.textContent = `POS: ${Math.round(state.courier.x)}, ${Math.round(state.courier.y)}`;
      }
    };

    const game = new SC.Game(canvas, SC.CONFIG, updateUI);
    SC.instance = game;

    startBtn.addEventListener("click", () => game.startGame());
    resumeBtn.addEventListener("click", () => game.resumeGame());
    menuBtn.addEventListener("click", () => game.returnToMenu());
    pauseBtn.addEventListener("click", () => game.togglePause());

    game.init();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})(window);
