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
    const instructionsOverlay = document.getElementById("instructionsOverlay");
    const levelsOverlay = document.getElementById("levelsOverlay");
    const pauseOverlay = document.getElementById("pauseOverlay");

    const startBtn = document.getElementById("startBtn");
    const levelsBtn = document.getElementById("levelsBtn");
    const instructionsBtn = document.getElementById("instructionsBtn");
    const closeInstructionsBtn = document.getElementById("closeInstructionsBtn");
    const instructionsBackBtn = document.getElementById("instructionsBackBtn");
    const instructionsStartBtn = document.getElementById("instructionsStartBtn");
    const closeLevelsBtn = document.getElementById("closeLevelsBtn");
    const levelsBackBtn = document.getElementById("levelsBackBtn");
    const deployBtn = document.getElementById("deployBtn");
    const resumeBtn = document.getElementById("resumeBtn");
    const menuBtn = document.getElementById("menuBtn");
    const pauseBtn = document.getElementById("pauseBtn");

    const levelGrid = document.getElementById("levelGrid");
    const startLevelBadge = document.getElementById("startLevelBadge");
    const selectedLevelLabel = document.getElementById("selectedLevelLabel");

    const statusDot = document.getElementById("statusDot");
    const hudLevel = document.getElementById("hudLevel");
    const hudState = document.getElementById("hudState");
    const hudTime = document.getElementById("hudTime");
    const hudFps = document.getElementById("hudFps");
    const footerHint = document.getElementById("footerHint");
    const footerCoords = document.getElementById("footerCoords");

    if (!canvas) {
      console.error("Silent Courier: #gameCanvas element not found.");
      return;
    }

    const levelCardButtons = new Map();

    const buildLevelCards = (game) => {
      levelGrid.innerHTML = "";
      for (const level of SC.CONFIG.LEVELS) {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "level-card";
        card.setAttribute("role", "radio");
        card.setAttribute("aria-checked", "false");

        const pkgText = level.packages === 1 ? "1 package" : `${level.packages} packages`;
        const badgeClass = `level-badge level-badge--${level.difficulty.toLowerCase()}`;

        card.innerHTML = `
          <div class="level-card-top">
            <span class="level-code">${level.code}</span>
            <span class="${badgeClass}">${level.difficulty}</span>
          </div>
          <div class="level-name">${level.name}</div>
          <p class="level-meta">${level.description} &middot; ${pkgText}</p>
        `;

        card.addEventListener("click", () => game.selectLevel(level.id));
        levelGrid.appendChild(card);
        levelCardButtons.set(level.id, card);
      }
    };

    const updateUI = (state) => {
      const { MENU, PLAYING, PAUSED } = SC.GAME_MODES;
      const { MAIN, INSTRUCTIONS, LEVELS } = SC.MENU_VIEWS;
      const selectedLevel = SC.CONFIG.LEVELS.find((l) => l.id === state.selectedLevelId)
        || SC.CONFIG.LEVELS[0];

      menuOverlay.classList.toggle("overlay--active", state.mode === MENU && state.menuView === MAIN);
      instructionsOverlay.classList.toggle("overlay--active", state.mode === MENU && state.menuView === INSTRUCTIONS);
      levelsOverlay.classList.toggle("overlay--active", state.mode === MENU && state.menuView === LEVELS);
      pauseOverlay.classList.toggle("overlay--active", state.mode === PAUSED);

      pauseBtn.hidden = state.mode === MENU;
      pauseBtn.textContent = state.mode === PAUSED ? "Resume" : "Pause";

      statusDot.classList.toggle("is-active", state.mode === PLAYING);
      statusDot.classList.toggle("is-paused", state.mode === PAUSED);

      hudLevel.textContent = selectedLevel.code;
      hudState.textContent = `STATE: ${state.mode}`;
      hudTime.textContent = formatTime(state.elapsedTime);
      hudFps.textContent = state.fps > 0 ? `FPS: ${Math.round(state.fps)}` : "FPS: --";

      startLevelBadge.textContent = selectedLevel.code;
      selectedLevelLabel.textContent = selectedLevel.name;
      deployBtn.textContent = `Deploy ${selectedLevel.code}`;

      for (const [levelId, card] of levelCardButtons.entries()) {
        const isSelected = levelId === selectedLevel.id;
        card.classList.toggle("is-selected", isSelected);
        card.setAttribute("aria-checked", String(isSelected));
      }

      if (state.mode === MENU) {
        if (state.menuView === INSTRUCTIONS) {
          footerHint.innerHTML = "Press <strong>Esc</strong> to return to the start screen.";
        } else if (state.menuView === LEVELS) {
          footerHint.innerHTML =
            `Selected <strong>${selectedLevel.code}</strong> (${selectedLevel.name}) &middot; Press <strong>Enter</strong> to deploy or <strong>Esc</strong> to go back.`;
        } else {
          footerHint.innerHTML =
            `Press <strong>Enter</strong> or click <strong>Start Game</strong> to deploy into <strong>${selectedLevel.code}</strong>.`;
        }
        footerCoords.textContent = "POS: --, --";
      } else if (state.mode === PAUSED) {
        footerHint.innerHTML =
          "Press <strong>P</strong>, <strong>Esc</strong>, or <strong>Enter</strong> to resume.";
        footerCoords.textContent = `POS: ${Math.round(state.courier.x)}, ${Math.round(state.courier.y)}`;
      } else {
        const posture = state.courier.inShadow
          ? "IN SHADOW"
          : state.courier.sneaking
            ? "SNEAKING"
            : "MOVING";
        footerHint.innerHTML =
          `<strong>WASD/Arrows</strong> Move &middot; <strong>Shift</strong> Sneak &middot; <strong>P/Esc</strong> Pause &middot; <strong>${posture}</strong>`;
        footerCoords.textContent = `POS: ${Math.round(state.courier.x)}, ${Math.round(state.courier.y)}`;
      }
    };

    const game = new SC.Game(canvas, SC.CONFIG, updateUI);
    SC.instance = game;
    buildLevelCards(game);

    const openMainMenu = () => game.setMenuView(SC.MENU_VIEWS.MAIN);

    startBtn.addEventListener("click", () => game.startGame());
    levelsBtn.addEventListener("click", () => game.setMenuView(SC.MENU_VIEWS.LEVELS));
    instructionsBtn.addEventListener("click", () => game.setMenuView(SC.MENU_VIEWS.INSTRUCTIONS));

    closeInstructionsBtn.addEventListener("click", openMainMenu);
    instructionsBackBtn.addEventListener("click", openMainMenu);
    instructionsStartBtn.addEventListener("click", () => game.startGame());

    closeLevelsBtn.addEventListener("click", openMainMenu);
    levelsBackBtn.addEventListener("click", openMainMenu);
    deployBtn.addEventListener("click", () => game.startGame());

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
