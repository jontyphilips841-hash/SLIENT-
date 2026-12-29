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
    const completeOverlay = document.getElementById("completeOverlay");
    const failedOverlay = document.getElementById("failedOverlay");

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
    const pauseRestartBtn = document.getElementById("pauseRestartBtn");
    const restartBtn = document.getElementById("restartBtn");
    const menuBtn = document.getElementById("menuBtn");
    const pauseBtn = document.getElementById("pauseBtn");
    const muteBtn = document.getElementById("muteBtn");
    const nextLevelBtn = document.getElementById("nextLevelBtn");
    const replayBtn = document.getElementById("replayBtn");
    const completeMenuBtn = document.getElementById("completeMenuBtn");
    const retryFailedBtn = document.getElementById("retryFailedBtn");
    const failedMenuBtn = document.getElementById("failedMenuBtn");

    const levelGrid = document.getElementById("levelGrid");
    const startLevelBadge = document.getElementById("startLevelBadge");
    const selectedLevelLabel = document.getElementById("selectedLevelLabel");

    const statusDot = document.getElementById("statusDot");
    const hudLevel = document.getElementById("hudLevel");
    const hudMode = document.getElementById("hudMode");
    const hudAlert = document.getElementById("hudAlert");
    const hudCarry = document.getElementById("hudCarry");
    const hudPackages = document.getElementById("hudPackages");
    const hudProgress = document.getElementById("hudProgress");
    const hudProgressBar = document.getElementById("hudProgressBar");
    const hudState = document.getElementById("hudState");
    const hudTime = document.getElementById("hudTime");
    const footerHint = document.getElementById("footerHint");
    const footerCoords = document.getElementById("footerCoords");
    const completeTitle = document.getElementById("completeTitle");
    const completeSubtitle = document.getElementById("completeSubtitle");
    const completeTime = document.getElementById("completeTime");
    const completePackages = document.getElementById("completePackages");
    const completeAlerts = document.getElementById("completeAlerts");
    const failedSubtitle = document.getElementById("failedSubtitle");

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
      const { MENU, PLAYING, PAUSED, COMPLETE, FAILED } = SC.GAME_MODES;
      const { MAIN, INSTRUCTIONS, LEVELS } = SC.MENU_VIEWS;
      const selectedLevel = SC.CONFIG.LEVELS.find((l) => l.id === state.selectedLevelId)
        || SC.CONFIG.LEVELS[0];
      const totalPackages = state.world.packages.length;
      const carried = state.courier.carriedPackages || [];
      const carriedIds = carried.map((p) => p.id).join(", ");
      const allCarried = totalPackages > 0 && state.collectedCount >= totalPackages;

      menuOverlay.classList.toggle("overlay--active", state.mode === MENU && state.menuView === MAIN);
      instructionsOverlay.classList.toggle("overlay--active", state.mode === MENU && state.menuView === INSTRUCTIONS);
      levelsOverlay.classList.toggle("overlay--active", state.mode === MENU && state.menuView === LEVELS);
      pauseOverlay.classList.toggle("overlay--active", state.mode === PAUSED);
      completeOverlay.classList.toggle("overlay--active", state.mode === COMPLETE);
      failedOverlay.classList.toggle("overlay--active", state.mode === FAILED);

      pauseBtn.hidden = state.mode === MENU || state.mode === COMPLETE || state.mode === FAILED;
      restartBtn.hidden = state.mode !== PLAYING && state.mode !== PAUSED;
      pauseBtn.textContent = state.mode === PAUSED ? "Resume" : "Pause";

      statusDot.classList.toggle("is-active", state.mode === PLAYING);
      statusDot.classList.toggle("is-paused", state.mode === PAUSED);
      statusDot.classList.toggle("is-complete", state.mode === COMPLETE);

      hudLevel.textContent = selectedLevel.code;
      if (state.mode === MENU) {
        hudMode.textContent = "MODE: --";
        hudMode.classList.remove("is-silent", "is-normal");
      } else {
        const isSilent = state.courier.sneaking || state.courier.stealthToggled;
        const noise = Math.round(state.courier.noiseLevel || 0);
        hudMode.textContent = isSilent ? `SILENT · ${noise}%` : `NORMAL · ${noise}%`;
        hudMode.classList.toggle("is-silent", isSilent);
        hudMode.classList.toggle("is-normal", !isSilent);
      }
      const alertCount = state.alertCount || 0;
      const alertSuffix = alertCount > 0 ? ` (${alertCount})` : "";
      if (state.mode === MENU) {
        hudAlert.textContent = "SENSOR: --";
        hudAlert.classList.remove("is-warning", "is-danger");
      } else if (state.alertActive) {
        hudAlert.textContent = `ALERT!${alertSuffix}`;
        hudAlert.classList.remove("is-warning");
        hudAlert.classList.add("is-danger");
      } else if (state.maxAlertLevel > 0.12) {
        hudAlert.textContent = `SENSOR: ${Math.round(state.maxAlertLevel * 100)}%${alertSuffix}`;
        hudAlert.classList.remove("is-danger");
        hudAlert.classList.add("is-warning");
      } else {
        hudAlert.textContent = `SENSOR: CLEAR${alertSuffix}`;
        hudAlert.classList.remove("is-warning", "is-danger");
      }
      if (state.mode === MENU) {
        hudCarry.textContent = "CARRY: --";
      } else if (carried.length === 0) {
        hudCarry.textContent = "CARRY: NONE";
      } else {
        hudCarry.textContent = `CARRYING: ${carriedIds}`;
      }
      hudCarry.classList.toggle("is-carrying", state.mode !== MENU && carried.length > 0 && !allCarried);
      hudCarry.classList.toggle("is-complete", state.mode !== MENU && allCarried);

      const progressPct = state.mode === MENU ? 0 : SC.getGameProgress(state);
      const deliveryStatus = state.mode === MENU ? "MENU" : SC.getDeliveryStatus(state);

      hudPackages.textContent = `PKG: ${state.collectedCount}/${totalPackages}`;
      hudPackages.classList.toggle("is-ready", allCarried);
      hudProgress.textContent = `${progressPct}%`;
      hudProgressBar.style.width = `${progressPct}%`;
      hudState.textContent = `STATUS: ${deliveryStatus}`;
      hudTime.textContent = formatTime(state.elapsedTime);

      if (state.mode === COMPLETE) {
        const isLast = SC.CONFIG.LEVELS[SC.CONFIG.LEVELS.length - 1].id === selectedLevel.id;
        completeTitle.textContent = `${selectedLevel.code} CLEARED`;
        completeSubtitle.textContent = `${selectedLevel.name} delivered without detection.`;
        completeTime.textContent = formatTime(state.elapsedTime);
        completePackages.textContent = `${state.collectedCount}/${totalPackages}`;
        completeAlerts.textContent = String(state.alertCount || 0);
        nextLevelBtn.textContent = isLast ? "Play Again" : "Next Sector";
      } else if (state.mode === FAILED) {
        const sensorTag = state.failedSensorId ? ` (${state.failedSensorId})` : "";
        failedSubtitle.textContent =
          `Detected by sound sensor${sensorTag} in ${selectedLevel.name}. Retry and move silently with Shift/C.`;
      }

      startLevelBadge.textContent = selectedLevel.code;
      selectedLevelLabel.textContent = selectedLevel.name;
      deployBtn.textContent = `Deploy ${selectedLevel.code}`;

      for (const [levelId, card] of levelCardButtons.entries()) {
        const isSelected = levelId === selectedLevel.id;
        const unlocked = game.isLevelUnlocked(levelId);
        card.classList.toggle("is-selected", isSelected);
        card.classList.toggle("is-locked", !unlocked);
        card.disabled = !unlocked;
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
      } else if (state.mode === COMPLETE) {
        footerHint.innerHTML =
          `Delivery complete in <strong>${formatTime(state.elapsedTime)}</strong> &middot; Press <strong>Enter</strong> for next sector.`;
        footerCoords.textContent = "EXIT: SECURED";
      } else {
        const objectiveHint = selectedLevel.id === "sector-01" && !state.extractionUnlocked
          ? "<strong>TRAINING:</strong> Use <strong>WASD</strong> to grab <strong>D1</strong>, then hold <strong>Shift/C</strong> past <strong>S1</strong>"
          : state.extractionUnlocked
            ? `Carrying <strong>${carriedIds}</strong> &middot; <strong>EXIT OPEN!</strong> Reach <strong>EX</strong>`
            : carried.length > 0
              ? `Carrying <strong>${carriedIds}</strong> &middot; Collect remaining (${state.collectedCount}/${totalPackages})`
              : `No package carried yet &middot; Collect <strong>D1${totalPackages > 1 ? `–D${totalPackages}` : ""}</strong>`;
        footerHint.innerHTML = `${objectiveHint} &middot; <strong>Shift/C</strong> Silent`;
        const col = Math.max(0, Math.floor((state.courier.x - SC.GRID.ORIGIN_X) / SC.GRID.TILE));
        const row = Math.max(0, Math.floor((state.courier.y - SC.GRID.ORIGIN_Y) / SC.GRID.TILE));
        footerCoords.textContent = `POS: ${Math.round(state.courier.x)}, ${Math.round(state.courier.y)} (C${col}, R${row})`;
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
    pauseRestartBtn.addEventListener("click", () => game.startGame());
    restartBtn.addEventListener("click", () => game.startGame());
    menuBtn.addEventListener("click", () => game.returnToMenu());
    pauseBtn.addEventListener("click", () => game.togglePause());
    muteBtn.addEventListener("click", () => {
      if (!game.audio) return;
      game.audio.unlock();
      const isMuted = game.audio.toggleMute();
      muteBtn.textContent = isMuted ? "SFX: OFF" : "SFX: ON";
    });
    nextLevelBtn.addEventListener("click", () => game.startNextLevel());
    replayBtn.addEventListener("click", () => game.startGame());
    completeMenuBtn.addEventListener("click", () => game.returnToMenu());
    retryFailedBtn.addEventListener("click", () => game.startGame());
    failedMenuBtn.addEventListener("click", () => game.returnToMenu());

    game.init();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})(window);
