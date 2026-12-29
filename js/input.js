/**
 * Silent Courier - Phase 1 Input Manager
 * Tracks held keys, exposes normalized movement vectors, and clears state on blur.
 */
(function (root) {
  "use strict";

  const SC = (root.SilentCourier = root.SilentCourier || {});

  const PREVENT_DEFAULT_KEYS = new Set([
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Space"
  ]);

  class InputManager {
    constructor(handlers) {
      this.keys = new Set();
      this.handlers = handlers || {};

      this._onKeyDown = this._handleKeyDown.bind(this);
      this._onKeyUp = this._handleKeyUp.bind(this);
      this._onBlur = this._handleBlur.bind(this);
    }

    attach() {
      window.addEventListener("keydown", this._onKeyDown);
      window.addEventListener("keyup", this._onKeyUp);
      window.addEventListener("blur", this._onBlur);
    }

    detach() {
      window.removeEventListener("keydown", this._onKeyDown);
      window.removeEventListener("keyup", this._onKeyUp);
      window.removeEventListener("blur", this._onBlur);
    }

    _handleKeyDown(event) {
      const code = event.code;
      if (PREVENT_DEFAULT_KEYS.has(code)) {
        event.preventDefault();
      }

      if (!event.repeat) {
        if (code === "Escape" && this.handlers.onEscape) {
          this.handlers.onEscape();
        } else if ((code === "Escape" || code === "KeyP") && this.handlers.onTogglePause) {
          this.handlers.onTogglePause();
        } else if (code === "KeyC" && this.handlers.onToggleStealth) {
          this.handlers.onToggleStealth();
        } else if (code === "Enter" && this.handlers.onConfirm) {
          this.handlers.onConfirm();
        }
      }

      this.keys.add(code);
    }

    _handleKeyUp(event) {
      this.keys.delete(event.code);
    }

    _handleBlur() {
      this.keys.clear();
    }

    isDown(code) {
      return this.keys.has(code);
    }

    isSneaking() {
      return this.isDown("ShiftLeft") || this.isDown("ShiftRight");
    }

    getMovementVector() {
      let x = 0;
      let y = 0;

      if (this.isDown("KeyW") || this.isDown("ArrowUp")) y -= 1;
      if (this.isDown("KeyS") || this.isDown("ArrowDown")) y += 1;
      if (this.isDown("KeyA") || this.isDown("ArrowLeft")) x -= 1;
      if (this.isDown("KeyD") || this.isDown("ArrowRight")) x += 1;

      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.SQRT2;
        x *= inv;
        y *= inv;
      }

      return { x, y };
    }
  }

  SC.InputManager = InputManager;
})(window);
