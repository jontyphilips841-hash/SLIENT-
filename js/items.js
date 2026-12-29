/**
 * Silent Courier - Phase 5 Object Pickup Module
 * Creates collectible delivery packages, handles circle-vs-circle collision
 * detection for pickup, tracks extraction pad readiness, and draws pickup VFX.
 */
(function (root) {
  "use strict";

  const SC = (root.SilentCourier = root.SilentCourier || {});

  const PACKAGE_RADIUS = 13;
  const EXTRACTION_RADIUS = 22;

  function createPackages(deliveries) {
    return (deliveries || []).map((d, index) => ({
      id: d.id,
      label: d.label,
      x: d.x,
      y: d.y,
      radius: PACKAGE_RADIUS,
      collected: false,
      bobOffset: index * 1.35
    }));
  }

  function circlesCollide(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const sumR = a.radius + b.radius;
    return dx * dx + dy * dy <= sumR * sumR;
  }

  function updatePickups(state, dt) {
    const { courier, world } = state;
    const packages = world.packages || [];
    let pickedUpNow = false;

    for (const pkg of packages) {
      if (pkg.collected) continue;

      if (circlesCollide(courier, pkg)) {
        pkg.collected = true;
        state.collectedCount += 1;
        courier.carryingCount = state.collectedCount;
        courier.carriedPackages.push({
          id: pkg.id,
          label: pkg.label,
          x: pkg.x,
          y: pkg.y
        });
        pickedUpNow = true;

        state.effects.push({
          kind: "pickup",
          x: pkg.x,
          y: pkg.y,
          text: `CARRYING ${pkg.id}`,
          life: 1
        });
      }
    }

    const total = packages.length;
    const allCollected = total > 0 && state.collectedCount >= total;
    state.extractionUnlocked = allCollected;

    // Check collision with extraction destination
    const ex = world.extraction;
    if (ex) {
      const exCircle = { x: ex.x, y: ex.y, radius: EXTRACTION_RADIUS };
      const touchingExit = circlesCollide(courier, exCircle);

      if (touchingExit && allCollected) {
        state.effects.push({
          kind: "extract",
          x: ex.x,
          y: ex.y,
          text: "SECURED",
          life: 1
        });
        return { pickedUp: pickedUpNow, reachedExit: true, lockedWarning: false };
      }

      if (touchingExit && !allCollected) {
        state.lockedHintTimer = 1.6;
        return { pickedUp: pickedUpNow, reachedExit: false, lockedWarning: true };
      }
    }

    if (state.lockedHintTimer > 0) {
      state.lockedHintTimer = Math.max(0, state.lockedHintTimer - dt);
    }

    // Update pickup burst effects
    for (let i = state.effects.length - 1; i >= 0; i--) {
      const fx = state.effects[i];
      fx.life -= dt * 1.35;
      if (fx.life <= 0) {
        state.effects.splice(i, 1);
      }
    }

    return { pickedUp: pickedUpNow, reachedExit: false, lockedWarning: false };
  }

  function drawPackages(ctx, packages, time) {
    for (const pkg of packages || []) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.4 + pkg.bobOffset);

      ctx.save();
      ctx.translate(pkg.x, pkg.y);

      if (pkg.collected) {
        // Calm secured drop pad with checkmark
        ctx.fillStyle = "rgba(76, 212, 192, 0.08)";
        ctx.strokeStyle = "rgba(76, 212, 192, 0.45)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = "#4cd4c0";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(-1.5, 4);
        ctx.lineTo(5.5, -4);
        ctx.stroke();

        ctx.font = '600 8px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = "rgba(76, 212, 192, 0.65)";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("PICKED", 0, 25);
        ctx.restore();
        continue;
      }

      // Soft pulsing beacon ring
      ctx.strokeStyle = `rgba(245, 185, 66, ${(0.24 + pulse * 0.36).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 17 + pulse * 6, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle diamond pad beneath package
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = "rgba(245, 185, 66, 0.12)";
      ctx.strokeStyle = "rgba(245, 185, 66, 0.52)";
      ctx.lineWidth = 1.2;
      ctx.fillRect(-12, -12, 24, 24);
      ctx.strokeRect(-12, -12, 24, 24);
      ctx.rotate(-Math.PI / 4);

      // Floating classified parcel / briefcase sprite
      const bob = Math.sin(time * 3.8 + pkg.bobOffset) * 2.2;
      ctx.translate(0, bob);

      // Shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
      ctx.beginPath();
      ctx.ellipse(2, 7 - bob * 0.6, 10, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Handle
      ctx.strokeStyle = "#d9a23b";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-3.5, -6);
      ctx.lineTo(-3.5, -8.8);
      ctx.lineTo(3.5, -8.8);
      ctx.lineTo(3.5, -6);
      ctx.stroke();

      // Briefcase body
      ctx.fillStyle = "#5a402b";
      ctx.strokeStyle = "#f5b942";
      ctx.lineWidth = 1.4;
      ctx.fillRect(-9, -6, 18, 12);
      ctx.strokeRect(-9, -6, 18, 12);

      // Center band & amber beacon LED
      ctx.fillStyle = "#1b222d";
      ctx.fillRect(-2, -6, 4, 12);
      ctx.shadowColor = "#f5b942";
      ctx.shadowBlur = 8;
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(-1.5, -1.5, 3, 3);
      ctx.shadowBlur = 0;

      // Label underneath
      ctx.translate(0, -bob);
      ctx.font = '700 8px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = "rgba(245, 185, 66, 0.85)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${pkg.id} · ${pkg.label}`, 0, 27);

      ctx.restore();
    }
  }

  function drawEffects(ctx, effects) {
    if (!effects || !effects.length) return;

    ctx.save();
    for (const fx of effects) {
      const progress = 1 - fx.life;
      const radius = 14 + progress * 34;
      const color = fx.kind === "extract"
        ? "76, 212, 192"
        : fx.kind === "alert"
          ? "255, 92, 106"
          : "245, 185, 66";

      ctx.strokeStyle = `rgba(${color}, ${(fx.life * 0.85).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, radius, 0, Math.PI * 2);
      ctx.stroke();

      if (fx.text) {
        ctx.font = '700 11px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = `rgba(${color}, ${Math.min(1, fx.life * 1.2).toFixed(3)})`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(fx.text, fx.x, fx.y - 16 - progress * 22);
      }
    }
    ctx.restore();
  }

  SC.Items = Object.freeze({
    PACKAGE_RADIUS,
    EXTRACTION_RADIUS,
    createPackages,
    circlesCollide,
    updatePickups,
    drawPackages,
    drawEffects
  });
})(window);
