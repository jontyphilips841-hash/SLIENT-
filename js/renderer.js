/**
 * Silent Courier - Phase 3 Top-Down Renderer
 * Renders a clean, stealth-themed single-screen 2D environment:
 * floors, zone tints, paths, shadows, spawn/delivery/extraction pads,
 * extruded walls, detailed obstacles, and the courier entity.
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
      const layout = state.world.layout;
      const isMenu = state.mode === SC.GAME_MODES.MENU;

      ctx.save();
      this._drawOuterFrame(ctx);
      this._drawFloorTiles(ctx, layout);
      this._drawZones(ctx, layout);
      this._drawPaths(ctx, layout);
      this._drawShadows(ctx, layout);

      this._drawSpawnPad(ctx, layout.spawn, layout.theme.accent);
      this._drawExtractionPad(ctx, layout.extraction, state.ambientTime);
      this._drawDeliveries(ctx, layout.deliveries, state.ambientTime);

      // Cast drop shadows before drawing solid wall & obstacle tops
      this._drawRectShadows(ctx, layout.walls, 6, 8, 0.42);
      this._drawRectShadows(ctx, layout.obstacles, 5, 6, 0.36);

      this._drawWalls(ctx, layout);
      this._drawObstacles(ctx, layout);

      this._drawArenaBounds(ctx, layout.theme.accent);

      if (isMenu) {
        this._drawMenuDim(ctx, state.ambientTime);
        this._drawMenuWatermark(ctx, state);
      } else {
        this._drawTrail(ctx, state.courier);
        this._drawCourier(ctx, state.courier, state.ambientTime);
        this._drawHudStrip(ctx, state, layout);
      }

      this._drawScanlines(ctx);
      ctx.restore();
    }

    _drawOuterFrame(ctx) {
      ctx.fillStyle = "#060a10";
      ctx.fillRect(0, 0, this.width, this.height);
    }

    _drawFloorTiles(ctx, layout) {
      const { ORIGIN_X, ORIGIN_Y, COLS, ROWS, TILE } = SC.GRID;
      const { floorBase, floorAlt, floorSeam } = layout.theme;

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const x = ORIGIN_X + c * TILE;
          const y = ORIGIN_Y + r * TILE;
          const alt = (r + c) % 2 === 1;
          ctx.fillStyle = alt ? floorAlt : floorBase;
          ctx.fillRect(x, y, TILE, TILE);

          ctx.strokeStyle = floorSeam;
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
        }
      }
    }

    _drawZones(ctx, layout) {
      ctx.save();
      for (const zone of layout.zones || []) {
        ctx.fillStyle = zone.tint;
        ctx.fillRect(zone.x, zone.y, zone.w, zone.h);

        ctx.strokeStyle = "rgba(180, 205, 230, 0.08)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.strokeRect(zone.x + 1, zone.y + 1, zone.w - 2, zone.h - 2);
        ctx.setLineDash([]);

        if (zone.label) {
          ctx.font = '600 9px "Cascadia Code", Consolas, monospace';
          ctx.fillStyle = "rgba(180, 205, 230, 0.22)";
          ctx.textBaseline = "top";
          ctx.fillText(zone.label, zone.x + 8, zone.y + 6);
        }
      }
      ctx.restore();
    }

    _drawPaths(ctx, layout) {
      const { pathFill, pathEdge } = layout.theme;
      ctx.save();

      // Base paved strips
      ctx.fillStyle = pathFill;
      for (const p of layout.paths || []) {
        ctx.fillRect(p.x, p.y, p.w, p.h);
      }

      // Subtle dashed centerline for clear visual navigation
      ctx.strokeStyle = pathEdge;
      ctx.lineWidth = 1;
      ctx.setLineDash([8, 8]);
      for (const p of layout.paths || []) {
        ctx.beginPath();
        if (p.w >= p.h) {
          const cy = p.y + p.h * 0.5;
          ctx.moveTo(p.x + 6, cy);
          ctx.lineTo(p.x + p.w - 6, cy);
        } else {
          const cx = p.x + p.w * 0.5;
          ctx.moveTo(cx, p.y + 6);
          ctx.lineTo(cx, p.y + p.h - 6);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawShadows(ctx, layout) {
      ctx.save();
      for (const s of layout.shadows || []) {
        ctx.fillStyle = "rgba(2, 5, 10, 0.44)";
        ctx.fillRect(s.x, s.y, s.w, s.h);
      }
      ctx.restore();
    }

    _drawRectShadows(ctx, rects, ox, oy, alpha) {
      ctx.save();
      ctx.fillStyle = `rgba(2, 4, 8, ${alpha})`;
      for (const r of rects || []) {
        ctx.fillRect(r.x + ox, r.y + oy, r.w, r.h);
      }
      ctx.restore();
    }

    _drawWalls(ctx, layout) {
      const { wallTop, wallFace, wallEdge } = layout.theme;
      const lip = 6;

      ctx.save();
      for (const w of layout.walls || []) {
        // Lower extruded face for clean top-down depth
        ctx.fillStyle = wallFace;
        ctx.fillRect(w.x, w.y, w.w, w.h);

        // Top surface cap
        const capH = Math.max(w.h - lip, w.h * 0.65);
        ctx.fillStyle = wallTop;
        ctx.fillRect(w.x, w.y, w.w, capH);

        // Highlight bevel edge
        ctx.strokeStyle = wallEdge;
        ctx.lineWidth = 1;
        ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);

        // Subtle inner roof line
        ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
        ctx.fillRect(w.x + 2, w.y + 2, Math.max(w.w - 4, 0), 2);
      }
      ctx.restore();
    }

    _drawObstacles(ctx, layout) {
      ctx.save();
      for (const ob of layout.obstacles || []) {
        switch (ob.kind) {
          case "crate":
            this._drawCrate(ctx, ob);
            break;
          case "vent":
            this._drawVent(ctx, ob);
            break;
          case "server":
            this._drawServerRack(ctx, ob);
            break;
          case "stall":
            this._drawStall(ctx, ob);
            break;
          case "container":
            this._drawContainer(ctx, ob);
            break;
          default:
            this._drawBarrier(ctx, ob);
            break;
        }
      }
      ctx.restore();
    }

    _drawCrate(ctx, ob) {
      ctx.fillStyle = "#3a3228";
      ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
      ctx.strokeStyle = "#6e5c45";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ob.x + 0.75, ob.y + 0.75, ob.w - 1.5, ob.h - 1.5);

      ctx.strokeStyle = "rgba(255, 224, 178, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ob.x + 5, ob.y + 5);
      ctx.lineTo(ob.x + ob.w - 5, ob.y + ob.h - 5);
      ctx.moveTo(ob.x + ob.w - 5, ob.y + 5);
      ctx.lineTo(ob.x + 5, ob.y + ob.h - 5);
      ctx.stroke();
    }

    _drawVent(ctx, ob) {
      ctx.fillStyle = "#202b36";
      ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
      ctx.strokeStyle = "rgba(148, 184, 218, 0.25)";
      ctx.lineWidth = 1;
      ctx.strokeRect(ob.x + 0.5, ob.y + 0.5, ob.w - 1, ob.h - 1);

      ctx.fillStyle = "#111822";
      for (let y = ob.y + 6; y < ob.y + ob.h - 5; y += 6) {
        ctx.fillRect(ob.x + 6, y, ob.w - 12, 3);
      }
    }

    _drawServerRack(ctx, ob) {
      ctx.fillStyle = "#151c29";
      ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
      ctx.strokeStyle = "rgba(76, 212, 192, 0.26)";
      ctx.lineWidth = 1;
      ctx.strokeRect(ob.x + 0.5, ob.y + 0.5, ob.w - 1, ob.h - 1);

      // Subtle blinking status LEDs
      const cols = Math.max(2, Math.floor((ob.w - 12) / 10));
      for (let i = 0; i < cols; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#4cd4c0" : "#f5b942";
        ctx.fillRect(ob.x + 7 + i * 10, ob.y + 6, 4, 3);
      }
      ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
      ctx.fillRect(ob.x + 5, ob.y + ob.h - 8, ob.w - 10, 3);
    }

    _drawStall(ctx, ob) {
      ctx.fillStyle = "#4d3527";
      ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
      ctx.fillStyle = "rgba(245, 185, 66, 0.18)";
      for (let x = ob.x; x < ob.x + ob.w; x += 12) {
        ctx.fillRect(x, ob.y, 6, ob.h);
      }
      ctx.strokeStyle = "rgba(245, 185, 66, 0.35)";
      ctx.lineWidth = 1;
      ctx.strokeRect(ob.x + 0.5, ob.y + 0.5, ob.w - 1, ob.h - 1);
    }

    _drawContainer(ctx, ob) {
      ctx.fillStyle = ob.tint || "#234048";
      ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
      ctx.strokeStyle = "rgba(205, 224, 238, 0.2)";
      ctx.lineWidth = 1;
      ctx.strokeRect(ob.x + 0.5, ob.y + 0.5, ob.w - 1, ob.h - 1);

      // Corrugation ribs
      ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
      if (ob.w >= ob.h) {
        for (let x = ob.x + 8; x < ob.x + ob.w - 6; x += 10) {
          ctx.fillRect(x, ob.y + 4, 3, ob.h - 8);
        }
      } else {
        for (let y = ob.y + 8; y < ob.y + ob.h - 6; y += 10) {
          ctx.fillRect(ob.x + 4, y, ob.w - 8, 3);
        }
      }
    }

    _drawBarrier(ctx, ob) {
      ctx.fillStyle = "#2b3440";
      ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
      ctx.strokeStyle = "rgba(245, 185, 66, 0.35)";
      ctx.lineWidth = 1;
      ctx.strokeRect(ob.x + 0.5, ob.y + 0.5, ob.w - 1, ob.h - 1);

      ctx.fillStyle = "rgba(245, 185, 66, 0.28)";
      ctx.fillRect(ob.x + 4, ob.y + 4, ob.w - 8, 3);
    }

    _drawSpawnPad(ctx, spawn, accent) {
      ctx.save();
      ctx.translate(spawn.x, spawn.y);

      ctx.fillStyle = "rgba(76, 212, 192, 0.08)";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 8px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = "rgba(230, 238, 247, 0.65)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("IN", 0, 28);
      ctx.restore();
    }

    _drawDeliveries(ctx, deliveries, time) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.2);

      for (const d of deliveries || []) {
        ctx.save();
        ctx.translate(d.x, d.y);

        // Soft pulsing ring
        ctx.strokeStyle = `rgba(245, 185, 66, ${(0.22 + pulse * 0.28).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 18 + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();

        // Diamond delivery drop marker
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = "rgba(245, 185, 66, 0.16)";
        ctx.strokeStyle = "#f5b942";
        ctx.lineWidth = 1.8;
        ctx.fillRect(-11, -11, 22, 22);
        ctx.strokeRect(-11, -11, 22, 22);
        ctx.rotate(-Math.PI / 4);

        // Label code
        ctx.font = '700 9px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = "#f5b942";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(d.id, 0, 0.5);

        ctx.font = '600 8px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = "rgba(245, 185, 66, 0.68)";
        ctx.fillText(d.label, 0, 27);
        ctx.restore();
      }
    }

    _drawExtractionPad(ctx, ex, time) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + 1.2);
      ctx.save();
      ctx.translate(ex.x, ex.y);

      ctx.fillStyle = "rgba(76, 212, 192, 0.09)";
      ctx.strokeStyle = `rgba(76, 212, 192, ${(0.45 + pulse * 0.35).toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.fillRect(-20, -20, 40, 40);
      ctx.strokeRect(-20, -20, 40, 40);

      // Corner brackets inside extraction pad
      ctx.strokeStyle = "#4cd4c0";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '700 9px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = "#4cd4c0";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("EX", 0, 0.5);

      ctx.font = '600 8px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = "rgba(76, 212, 192, 0.7)";
      ctx.fillText("EXIT", 0, 29);
      ctx.restore();
    }

    _drawArenaBounds(ctx, accent) {
      const { ORIGIN_X, ORIGIN_Y, COLS, ROWS, TILE } = SC.GRID;
      const w = COLS * TILE;
      const h = ROWS * TILE;

      ctx.save();
      ctx.strokeStyle = "rgba(126, 162, 196, 0.34)";
      ctx.lineWidth = 2;
      ctx.strokeRect(ORIGIN_X, ORIGIN_Y, w, h);

      const len = 16;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      const corners = [
        [ORIGIN_X, ORIGIN_Y, 1, 1],
        [ORIGIN_X + w, ORIGIN_Y, -1, 1],
        [ORIGIN_X, ORIGIN_Y + h, 1, -1],
        [ORIGIN_X + w, ORIGIN_Y + h, -1, -1]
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

    _drawMenuDim(ctx, time) {
      ctx.save();
      ctx.fillStyle = "rgba(5, 9, 15, 0.36)";
      ctx.fillRect(0, 0, this.width, this.height);

      // Subtle radar sweep over the live sector preview
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;
      const angle = (time * 0.42) % (Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 260, angle - 0.5, angle);
      ctx.closePath();
      const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 260);
      grad.addColorStop(0, "rgba(76, 212, 192, 0.1)");
      grad.addColorStop(1, "rgba(76, 212, 192, 0)");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    }

    _drawMenuWatermark(ctx, state) {
      const level = this.config.LEVELS.find((l) => l.id === state.selectedLevelId)
        || this.config.LEVELS[0];
      ctx.save();
      ctx.font = '11px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = this.config.COLORS.TEXT_DIM;
      ctx.textBaseline = "middle";
      ctx.fillText(`PREVIEW // ${level.code} · ${level.name.toUpperCase()}`, 26, 15);
      ctx.textAlign = "right";
      ctx.fillText(`DROP SITES: ${state.world.deliveries.length}  ·  TOP-DOWN 19x10`, this.width - 26, 15);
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

      const ringBase = courier.sneaking ? 24 : 36;
      const ringPulse = courier.moving ? Math.sin(time * 8) * 3 : Math.sin(time * 2.5) * 1.5;

      ctx.save();
      ctx.translate(courier.x, courier.y);

      ctx.strokeStyle = ringColor;
      ctx.lineWidth = courier.sneaking ? 1 : 1.5;
      ctx.setLineDash(courier.sneaking ? [4, 4] : []);
      ctx.beginPath();
      ctx.arc(0, 0, ringBase + ringPulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.shadowColor = bodyColor;
      ctx.shadowBlur = 12;
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.arc(0, 0, courier.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = "#0b111a";
      ctx.beginPath();
      ctx.arc(0, 0, courier.radius * 0.46, 0, Math.PI * 2);
      ctx.fill();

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

    _drawHudStrip(ctx, state, layout) {
      const level = this.config.LEVELS.find((l) => l.id === state.selectedLevelId)
        || this.config.LEVELS[0];
      const posture = state.courier.sneaking ? "SNEAK" : "WALK";

      ctx.save();
      ctx.font = '11px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = this.config.COLORS.TEXT_DIM;
      ctx.textBaseline = "middle";
      ctx.fillText(`${level.code} · ${level.name.toUpperCase()} // ${posture}`, 26, 15);

      ctx.textAlign = "right";
      ctx.fillText(`DROPS: ${layout.deliveries.length}  ·  EXIT: EX  ·  FRAME ${state.frameCount}`, this.width - 26, 15);

      // Minimal bottom legend inside the outer margin
      const ly = this.height - 15;
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(155, 182, 209, 0.5)";
      ctx.fillText("LEGEND:", 26, ly);

      ctx.fillStyle = "#f5b942";
      ctx.fillRect(82, ly - 4, 8, 8);
      ctx.fillStyle = "rgba(155, 182, 209, 0.65)";
      ctx.fillText("DROP (D1-D3)", 95, ly);

      ctx.fillStyle = "#4cd4c0";
      ctx.fillRect(186, ly - 4, 8, 8);
      ctx.fillStyle = "rgba(155, 182, 209, 0.65)";
      ctx.fillText("EXIT (EX)", 199, ly);

      ctx.fillStyle = layout.theme.wallTop;
      ctx.fillRect(272, ly - 4, 8, 8);
      ctx.strokeStyle = layout.theme.wallEdge;
      ctx.strokeRect(272, ly - 4, 8, 8);
      ctx.fillStyle = "rgba(155, 182, 209, 0.65)";
      ctx.fillText("WALL / COVER", 285, ly);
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
