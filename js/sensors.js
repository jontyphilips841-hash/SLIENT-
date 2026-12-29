/**
 * Silent Courier - Phase 7 Sound Sensor Module
 * Places acoustic sensors in the environment, displays their visual detection
 * zones clearly, and reacts dynamically to the courier's movement noise.
 */
(function (root) {
  "use strict";

  const SC = (root.SilentCourier = root.SilentCourier || {});

  function createSensors(defs) {
    return (defs || []).map((s, index) => ({
      id: s.id || `S${index + 1}`,
      label: s.label || "AUDIO",
      x: s.x,
      y: s.y,
      radius: s.radius || 76,
      alertLevel: 0, // 0..1 smooth detection meter
      triggered: false,
      cooldown: 0,
      pulsePhase: index * 1.1
    }));
  }

  function updateSensors(state, dt) {
    const sensors = state.world.sensors || [];
    const courier = state.courier;
    let maxAlert = 0;
    let anyTriggered = false;

    // Emit expanding acoustic noise ripples while the courier moves
    state.noiseRippleTimer = (state.noiseRippleTimer || 0) - dt;
    if (courier.moving && state.noiseRippleTimer <= 0) {
      const loud = !courier.sneaking;
      state.noiseRippleTimer = loud ? 0.28 : 0.55;
      state.noiseRipples.push({
        x: courier.x,
        y: courier.y,
        r: courier.radius,
        maxR: loud ? courier.noiseRadius * 1.15 : courier.noiseRadius * 0.85,
        loud,
        life: 1
      });
    }

    // Update active noise ripples
    for (let i = state.noiseRipples.length - 1; i >= 0; i--) {
      const rp = state.noiseRipples[i];
      rp.life -= dt * (rp.loud ? 1.9 : 2.5);
      rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 7);
      if (rp.life <= 0) state.noiseRipples.splice(i, 1);
    }

    for (const sensor of sensors) {
      if (sensor.cooldown > 0) {
        sensor.cooldown = Math.max(0, sensor.cooldown - dt);
      }

      const dx = courier.x - sensor.x;
      const dy = courier.y - sensor.y;
      const dist = Math.hypot(dx, dy);

      const inZone = dist <= sensor.radius;
      const noiseHits = dist <= sensor.radius + courier.noiseRadius * 0.45;
      const isLoud = courier.moving && !courier.sneaking;
      const wasTriggered = sensor.triggered;

      if (inZone && isLoud) {
        sensor.alertLevel = Math.min(1, sensor.alertLevel + dt * 1.55);
      } else if (noiseHits && isLoud && !courier.inShadow) {
        sensor.alertLevel = Math.min(0.75, sensor.alertLevel + dt * 0.6);
      } else if (inZone && courier.moving && courier.sneaking) {
        sensor.alertLevel = Math.max(0.15, sensor.alertLevel - dt * 0.55);
      } else {
        sensor.alertLevel = Math.max(0, sensor.alertLevel - dt * 0.9);
      }

      sensor.triggered = sensor.alertLevel >= 0.85;

      // Newly tripped alert event
      if (sensor.triggered && !wasTriggered && sensor.cooldown <= 0) {
        sensor.cooldown = 2.0;
        state.alertCount = (state.alertCount || 0) + 1;
        state.alertBannerText = `SOUND DETECTED — ${sensor.id}`;
        state.alertBannerTimer = 1.9;
        state.effects.push({
          kind: "alert",
          x: sensor.x,
          y: sensor.y,
          text: `! ${sensor.id}`,
          life: 1
        });
      }

      if (sensor.alertLevel > maxAlert) maxAlert = sensor.alertLevel;
      if (sensor.triggered) anyTriggered = true;
    }

    if (state.alertBannerTimer > 0) {
      state.alertBannerTimer = Math.max(0, state.alertBannerTimer - dt);
    }

    state.maxAlertLevel = maxAlert;
    state.alertActive = anyTriggered;
  }

  function drawNoiseRipples(ctx, ripples) {
    if (!ripples || !ripples.length) return;

    ctx.save();
    for (const rp of ripples) {
      const color = rp.loud ? "245, 185, 66" : "76, 212, 192";
      const alpha = rp.life * (rp.loud ? 0.36 : 0.16);
      ctx.strokeStyle = `rgba(${color}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = rp.loud ? 1.5 : 1;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAlertOverlay(ctx, state, width, height) {
    if (state.alertActive) {
      const pulse = 0.5 + 0.5 * Math.sin(state.ambientTime * 10);
      const alpha = 0.1 + pulse * 0.14;
      ctx.save();
      const vig = ctx.createRadialGradient(
        width * 0.5, height * 0.5, width * 0.25,
        width * 0.5, height * 0.5, width * 0.62
      );
      vig.addColorStop(0, "rgba(255, 70, 85, 0)");
      vig.addColorStop(1, `rgba(255, 70, 85, ${alpha.toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    if (state.alertBannerTimer > 0 && state.alertBannerText) {
      const alpha = Math.min(1, state.alertBannerTimer * 1.4);
      ctx.save();
      ctx.font = '700 12px "Cascadia Code", Consolas, monospace';
      const w = 240;
      const h = 28;
      const x = (width - w) * 0.5;
      const y = 42;
      ctx.fillStyle = `rgba(38, 12, 16, ${(0.88 * alpha).toFixed(3)})`;
      ctx.strokeStyle = `rgba(255, 92, 106, ${(0.9 * alpha).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);

      ctx.fillStyle = `rgba(255, 130, 140, ${alpha.toFixed(3)})`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`! ${state.alertBannerText}`, width * 0.5, y + h * 0.5);
      ctx.restore();
    }
  }

  function drawSensors(ctx, sensors, time) {
    if (!sensors || !sensors.length) return;

    ctx.save();
    for (const s of sensors) {
      const alert = s.alertLevel;
      const isTriggered = s.triggered;
      const isCaution = alert > 0.12 && !isTriggered;
      const pulse = (time * 0.55 + s.pulsePhase) % 1;

      ctx.save();
      ctx.translate(s.x, s.y);

      // 1. Translucent acoustic detection zone fill
      const baseRgb = isTriggered ? "224, 92, 102" : isCaution ? "245, 185, 66" : "224, 108, 117";
      const fillAlpha = isTriggered ? 0.22 : isCaution ? 0.14 : 0.085;
      const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, s.radius);
      grad.addColorStop(0, `rgba(${baseRgb}, ${(fillAlpha * 1.6).toFixed(3)})`);
      grad.addColorStop(0.7, `rgba(${baseRgb}, ${fillAlpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${baseRgb}, 0.02)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fill();

      // 2. Expanding sonar wave inside zone
      const waveR = 10 + pulse * (s.radius - 10);
      const waveAlpha = (1 - pulse) * (isTriggered ? 0.55 : isCaution ? 0.38 : 0.24);
      ctx.strokeStyle = `rgba(${baseRgb}, ${waveAlpha.toFixed(3)})`;
      ctx.lineWidth = isTriggered ? 2 : 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, waveR, 0, Math.PI * 2);
      ctx.stroke();

      // 3. Outer dashed danger boundary
      ctx.strokeStyle = `rgba(${baseRgb}, ${(isTriggered ? 0.85 : isCaution ? 0.65 : 0.42).toFixed(3)})`;
      ctx.lineWidth = isTriggered ? 2 : 1.2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4. Alert progress arc when detecting noise
      if (alert > 0.02) {
        ctx.strokeStyle = isTriggered ? "#ff5c6a" : "#f5b942";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 17, -Math.PI / 2, -Math.PI / 2 + alert * Math.PI * 2);
        ctx.stroke();
      }

      // 5. Sensor hardware node (top-down tripod/puck)
      ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
      ctx.beginPath();
      ctx.arc(2, 3, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1c222e";
      ctx.strokeStyle = `rgba(${baseRgb}, 0.85)`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Core acoustic LED
      const ledColor = isTriggered ? "#ff5c6a" : isCaution ? "#f5b942" : "#e06c75";
      ctx.shadowColor = ledColor;
      ctx.shadowBlur = isTriggered ? 12 : 6;
      ctx.fillStyle = ledColor;
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Micro-label
      ctx.font = '700 8px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = isTriggered ? "#ff7b86" : `rgba(${baseRgb}, 0.85)`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isTriggered ? `${s.id} · ALERT` : s.id, 0, 18);

      ctx.restore();
    }
    ctx.restore();
  }

  SC.Sensors = Object.freeze({
    createSensors,
    updateSensors,
    drawSensors,
    drawNoiseRipples,
    drawAlertOverlay
  });
})(window);
