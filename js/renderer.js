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
      const nextW = Math.round(this.width * dpr);
      const nextH = Math.round(this.height * dpr);
      if (this.canvas.width !== nextW || this.canvas.height !== nextH) {
        this.canvas.width = nextW;
        this.canvas.height = nextH;
      }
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
      this._drawTrainingHints(ctx, layout);
      SC.Sensors.drawSensors(ctx, state.world.sensors, state.ambientTime);

      this._drawSpawnPad(ctx, layout.spawn, layout.theme.accent);
      this._drawExtractionPad(
        ctx,
        layout.extraction,
        state.ambientTime,
        state.extractionUnlocked,
        state.collectedCount,
        state.world.packages.length,
        state.lockedHintTimer
      );
      SC.Items.drawPackages(ctx, state.world.packages, state.ambientTime);

      // Cast drop shadows before drawing solid wall & obstacle tops
      this._drawRectShadows(ctx, layout.walls, 6, 8, 0.42);
      this._drawRectShadows(ctx, layout.obstacles, 5, 6, 0.36);

      this._drawWalls(ctx, layout);
      this._drawObstacles(ctx, layout);
      this._drawMovingObstacles(ctx, state.world.movingObstacles);

      this._drawArenaBounds(ctx, layout.theme.accent);

      if (isMenu) {
        this._drawMenuDim(ctx, state.ambientTime);
        this._drawMenuWatermark(ctx, state);
      } else {
        SC.Player.drawFootsteps(ctx, state.courier);
        SC.Sensors.drawNoiseRipples(ctx, state.noiseRipples);
        SC.Player.drawCarriedPackages(ctx, state.courier, state.ambientTime);
        SC.Player.drawPlayer(ctx, state.courier, state.ambientTime, this.config);
        SC.Items.drawEffects(ctx, state.effects);
        SC.Sensors.drawAlertOverlay(ctx, state, this.width, this.height);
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

    _drawTrainingHints(ctx, layout) {
      if (!layout.hints || !layout.hints.length) return;

      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const h of layout.hints) {
        ctx.font = '700 9px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = "rgba(230, 238, 247, 0.58)";
        ctx.fillText(h.text, h.x, h.y);
        if (h.sub) {
          ctx.font = '600 8px "Cascadia Code", Consolas, monospace';
          ctx.fillStyle = "rgba(76, 212, 192, 0.45)";
          ctx.fillText(h.sub, h.x, h.y + 11);
        }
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

    _drawMovingObstacles(ctx, movers) {
      if (!movers || !movers.length) return;

      ctx.save();
      for (const m of movers) {
        // Subtle dashed patrol track rail so players can read timing
        ctx.strokeStyle = "rgba(224, 108, 117, 0.28)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        if (m.axis === "x") {
          const cy = m.baseY + m.h * 0.5;
          ctx.moveTo(m.baseX - m.range + m.w * 0.5, cy);
          ctx.lineTo(m.baseX + m.range + m.w * 0.5, cy);
        } else {
          const cx = m.baseX + m.w * 0.5;
          ctx.moveTo(cx, m.baseY - m.range + m.h * 0.5);
          ctx.lineTo(cx, m.baseY + m.range + m.h * 0.5);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Drop shadow
        ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
        ctx.fillRect(m.x + 4, m.y + 5, m.w, m.h);

        // Moving security barrier body
        ctx.fillStyle = "#2b1d24";
        ctx.strokeStyle = "#e06c75";
        ctx.lineWidth = 1.6;
        ctx.fillRect(m.x, m.y, m.w, m.h);
        ctx.strokeRect(m.x, m.y, m.w, m.h);

        // Glowing hazard core stripe
        ctx.shadowColor = "#ff5c6a";
        ctx.shadowBlur = 8;
        ctx.fillStyle = "#ff5c6a";
        ctx.fillRect(m.x + 4, m.y + m.h * 0.5 - 2, m.w - 8, 4);
        ctx.shadowBlur = 0;
      }
      ctx.restore();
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

    _drawExtractionPad(ctx, ex, time, unlocked, collected, total, lockedHintTimer) {
      const pulse = 0.5 + 0.5 * Math.sin(time * (unlocked ? 4.2 : 2.2) + 1.2);
      const isWarning = lockedHintTimer > 0 && !unlocked;

      ctx.save();
      ctx.translate(ex.x, ex.y);

      if (unlocked) {
        // Active bright cyan extraction pad once all packages are collected
        ctx.fillStyle = "rgba(76, 212, 192, 0.14)";
        ctx.strokeStyle = `rgba(76, 212, 192, ${(0.6 + pulse * 0.38).toFixed(3)})`;
        ctx.lineWidth = 2.2;
        ctx.fillRect(-22, -22, 44, 44);
        ctx.strokeRect(-22, -22, 44, 44);

        ctx.strokeStyle = "#4cd4c0";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 12 + pulse * 2.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = '700 10px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = "#4cd4c0";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("EX", 0, 0.5);

        ctx.font = '700 8px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = "#4cd4c0";
        ctx.fillText("EXIT OPEN", 0, 31);
      } else {
        // Locked destination until all delivery objects are collected
        const border = isWarning ? "#f5b942" : "rgba(130, 152, 178, 0.45)";
        ctx.fillStyle = isWarning ? "rgba(245, 185, 66, 0.12)" : "rgba(20, 28, 40, 0.55)";
        ctx.strokeStyle = border;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.fillRect(-20, -20, 40, 40);
        ctx.strokeRect(-20, -20, 40, 40);
        ctx.setLineDash([]);

        ctx.font = '700 9px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = isWarning ? "#f5b942" : "rgba(155, 182, 209, 0.55)";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("LOCK", 0, 0.5);

        ctx.font = '600 8px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = isWarning ? "#f5b942" : "rgba(155, 182, 209, 0.52)";
        ctx.fillText(isWarning ? `NEED ${total - collected} MORE` : `EXIT ${collected}/${total}`, 0, 30);
      }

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

    _drawHudStrip(ctx, state, layout) {
      const level = this.config.LEVELS.find((l) => l.id === state.selectedLevelId)
        || this.config.LEVELS[0];
      const posture = state.courier.sneaking ? "SNEAK" : "WALK";
      const cover = state.courier.inShadow ? " · SHADOW" : "";

      ctx.save();
      ctx.font = '11px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = this.config.COLORS.TEXT_DIM;
      ctx.textBaseline = "middle";
      ctx.fillText(`${level.code} · ${level.name.toUpperCase()} // ${posture}${cover}`, 26, 15);

      ctx.textAlign = "right";
      const total = state.world.packages.length;
      const exitStatus = state.extractionUnlocked ? "EXIT OPEN" : "EXIT LOCKED";
      ctx.fillText(`PKG: ${state.collectedCount}/${total}  ·  ${exitStatus}  ·  FRAME ${state.frameCount}`, this.width - 26, 15);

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

      ctx.fillStyle = "rgba(224, 108, 117, 0.85)";
      ctx.beginPath();
      ctx.arc(384, ly, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(155, 182, 209, 0.65)";
      ctx.fillText("SENSOR ZONE", 394, ly);

      // Bottom-right per-package carry checklist
      const pkgs = state.world.packages || [];
      let cx = this.width - 26;
      ctx.textAlign = "right";
      for (let i = pkgs.length - 1; i >= 0; i--) {
        const pkg = pkgs[i];
        const chipW = 48;
        const chipX = cx - chipW;
        const chipY = ly - 7;

        ctx.fillStyle = pkg.collected
          ? "rgba(76, 212, 192, 0.14)"
          : "rgba(245, 185, 66, 0.08)";
        ctx.strokeStyle = pkg.collected
          ? "rgba(76, 212, 192, 0.65)"
          : "rgba(245, 185, 66, 0.35)";
        ctx.lineWidth = 1;
        ctx.fillRect(chipX, chipY, chipW, 14);
        ctx.strokeRect(chipX, chipY, chipW, 14);

        ctx.font = '700 9px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = pkg.collected ? "#4cd4c0" : "rgba(245, 185, 66, 0.8)";
        ctx.textAlign = "center";
        ctx.fillText(pkg.collected ? `✓ ${pkg.id}` : `· ${pkg.id}`, chipX + chipW * 0.5, ly + 0.5);
        cx = chipX - 6;
      }
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(155, 182, 209, 0.5)";
      ctx.fillText("CARRY:", cx - 4, ly);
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
