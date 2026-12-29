/**
 * Silent Courier - Phase 1 Renderer
 * Handles DPR-aware canvas sizing and draws the atmospheric arena, grid, and courier node.
 */
(function (root) {
  "use strict";

  const SC = (root.SilentCourier = root.SilentCourier || {});

  class Renderer {
    constructor(canvas, config) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.config = config;
      this.width = config.CANVAS.WIDTH;
      this.height = config.CANVAS.HEIGHT;
      this.resize();
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * dpr);
      this.canvas.height = Math.round(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    render(state) {
      const ctx = this.ctx;
      ctx.save();

      this._drawBackground(ctx);
      this._drawGrid(ctx);
      this._drawAmbientNodes(ctx, state.ambientTime);
      this._drawRadarSweep(ctx, state.ambientTime, state.mode === SC.GAME_MODES.MENU);
      this._drawArenaBounds(ctx);

      if (state.mode === SC.GAME_MODES.MENU) {
        this._drawMenuWatermark(ctx, state);
      } else {
        this._drawTrail(ctx, state.courier);
        this._drawCourier(ctx, state.courier, state.ambientTime);
        this._drawCanvasLabel(ctx, state);
      }

      this._drawScanlines(ctx);
      ctx.restore();
    }

    _drawBackground(ctx) {
      const { COLORS } = this.config;
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;

      const gradient = ctx.createRadialGradient(cx, cy, 40, cx, cy, this.width * 0.65);
      gradient.addColorStop(0, COLORS.BACKGROUND_INNER);
      gradient.addColorStop(1, COLORS.BACKGROUND);

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    _drawGrid(ctx) {
      const { TILE_SIZE } = this.config.CANVAS;
      const { GRID_MINOR, GRID_MAJOR } = this.config.COLORS;

      ctx.lineWidth = 1;

      for (let x = 0; x <= this.width; x += TILE_SIZE) {
        const isMajor = x % (TILE_SIZE * 4) === 0;
        ctx.strokeStyle = isMajor ? GRID_MAJOR : GRID_MINOR;
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, this.height);
        ctx.stroke();
      }

      for (let y = 0; y <= this.height; y += TILE_SIZE) {
        const isMajor = y % (TILE_SIZE * 4) === 0;
        ctx.strokeStyle = isMajor ? GRID_MAJOR : GRID_MINOR;
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(this.width, y + 0.5);
        ctx.stroke();
      }
    }

    _drawAmbientNodes(ctx, time) {
      const nodes = [
        [0.14, 0.24, 0.0],
        [0.86, 0.22, 1.4],
        [0.18, 0.78, 2.7],
        [0.82, 0.74, 4.1],
        [0.32, 0.16, 5.2],
        [0.68, 0.84, 3.3]
      ];

      ctx.save();
      for (const [nx, ny, phase] of nodes) {
        const x = nx * this.width;
        const y = ny * this.height + Math.sin(time * 0.7 + phase) * 5;
        const alpha = 0.2 + 0.18 * (0.5 + 0.5 * Math.sin(time * 1.4 + phase));

        ctx.fillStyle = `rgba(76, 212, 192, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(76, 212, 192, ${(alpha * 0.5).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, 9 + Math.sin(time * 1.2 + phase) * 2.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawRadarSweep(ctx, time, showBeam) {
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      const maxRadius = 230;
      const pulse = (time * 0.35) % 1;
      const r = 24 + pulse * maxRadius;
      const alpha = (1 - pulse) * 0.18;

      ctx.save();
      if (showBeam) {
        const angle = (time * 0.45) % (Math.PI * 2);
        const coneWidth = 0.55;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, maxRadius + 30, angle - coneWidth, angle);
        ctx.closePath();
        const beamGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, maxRadius + 30);
        beamGrad.addColorStop(0, "rgba(76, 212, 192, 0.12)");
        beamGrad.addColorStop(1, "rgba(76, 212, 192, 0.0)");
        ctx.fillStyle = beamGrad;
        ctx.fill();

        // Outer dashed range ring
        ctx.strokeStyle = "rgba(126, 162, 196, 0.12)";
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(cx, cy, maxRadius - 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.strokeStyle = `rgba(76, 212, 192, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle center crosshair
      ctx.strokeStyle = this.config.COLORS.RETICLE;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy);
      ctx.lineTo(cx + 10, cy);
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx, cy + 10);
      ctx.stroke();
      ctx.restore();
    }

    _drawMenuWatermark(ctx, state) {
      const pad = this.config.CANVAS.PADDING;
      const level = this.config.LEVELS.find((l) => l.id === state.selectedLevelId)
        || this.config.LEVELS[0];

      ctx.save();
      ctx.font = '11px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = this.config.COLORS.TEXT_DIM;
      ctx.textBaseline = "top";
      ctx.fillText(`LINK STANDBY // ${level.code} · ${level.name.toUpperCase()}`, pad + 12, pad + 10);

      ctx.textAlign = "right";
      ctx.fillText("GRID 960x540 // 60HZ", this.width - pad - 12, pad + 10);
      ctx.restore();
    }

    _drawArenaBounds(ctx) {
      const pad = this.config.CANVAS.PADDING;
      const w = this.width - pad * 2;
      const h = this.height - pad * 2;

      ctx.save();
      ctx.strokeStyle = this.config.COLORS.BORDER;
      ctx.lineWidth = 1;
      ctx.strokeRect(pad + 0.5, pad + 0.5, w, h);

      // Corner bracket accents
      const len = 16;
      ctx.strokeStyle = this.config.COLORS.RETICLE;
      ctx.lineWidth = 2;

      const corners = [
        [pad, pad, 1, 1],
        [pad + w, pad, -1, 1],
        [pad, pad + h, 1, -1],
        [pad + w, pad + h, -1, -1]
      ];

      for (const [x, y, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(x + dx * len, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + dy * len);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawTrail(ctx, courier) {
      const trail = courier.trail;
      if (trail.length < 2) return;

      ctx.save();
      for (let i = 0; i < trail.length; i++) {
        const pt = trail[i];
        const ratio = (i + 1) / trail.length;
        ctx.fillStyle = pt.sneaking
          ? `rgba(76, 212, 192, ${(ratio * 0.24).toFixed(3)})`
          : `rgba(245, 185, 66, ${(ratio * 0.22).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, courier.radius * (0.25 + ratio * 0.25), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawCourier(ctx, courier, time) {
      const { COLORS } = this.config;
      const bodyColor = courier.sneaking ? COLORS.COURIER_SNEAK : COLORS.COURIER_FILL;
      const ringColor = courier.sneaking ? COLORS.COURIER_SNEAK_RING : COLORS.COURIER_RING;

      // Subtle noise/presence ring preview
      const ringBase = courier.sneaking ? 26 : 38;
      const ringPulse = courier.moving ? Math.sin(time * 8) * 3 : Math.sin(time * 2.5) * 1.5;

      ctx.save();
      ctx.translate(courier.x, courier.y);

      // Presence ring
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = courier.sneaking ? 1 : 1.5;
      ctx.setLineDash(courier.sneaking ? [4, 4] : []);
      ctx.beginPath();
      ctx.arc(0, 0, ringBase + ringPulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Soft glow
      ctx.shadowColor = bodyColor;
      ctx.shadowBlur = 14;

      // Courier body
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.arc(0, 0, courier.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;

      // Inner dark core
      ctx.fillStyle = "#0b111a";
      ctx.beginPath();
      ctx.arc(0, 0, courier.radius * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // Facing chevron
      ctx.rotate(courier.facing);
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(courier.radius + 7, 0);
      ctx.lineTo(courier.radius - 1, -5);
      ctx.lineTo(courier.radius - 1, 5);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    _drawCanvasLabel(ctx, state) {
      const pad = this.config.CANVAS.PADDING;
      ctx.save();
      ctx.font = '11px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = this.config.COLORS.TEXT_DIM;
      ctx.textBaseline = "top";

      const level = this.config.LEVELS.find((l) => l.id === state.selectedLevelId)
        || this.config.LEVELS[0];
      const posture = state.courier.sneaking ? "SNEAK" : "WALK";
      ctx.fillText(`${level.code} // ${posture} MODE`, pad + 12, pad + 10);
      ctx.textAlign = "right";
      ctx.fillText(`FRAME ${state.frameCount}`, this.width - pad - 12, pad + 10);
      ctx.restore();
    }

    _drawScanlines(ctx) {
      ctx.save();
      ctx.fillStyle = this.config.COLORS.SCANLINE;
      for (let y = 0; y < this.height; y += 4) {
        ctx.fillRect(0, y, this.width, 1);
      }
      ctx.restore();
    }
  }

  SC.Renderer = Renderer;
})(window);
