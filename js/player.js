/**
 * Silent Courier - Phase 4 Player Character Module
 * Implements the top-down Silent Courier sprite, smooth keyboard movement
 * (acceleration, deceleration, smooth turning), stride animation, shadow
 * cover detection, and alternating stealth footsteps.
 */
(function (root) {
  "use strict";

  const SC = (root.SilentCourier = root.SilentCourier || {});

  function normalizeAngle(angle) {
    while (angle > Math.PI) angle -= Math.PI * 2;
    while (angle < -Math.PI) angle += Math.PI * 2;
    return angle;
  }

  function damp(factor, dt) {
    return 1 - Math.exp(-factor * dt);
  }

  function pointInRect(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function resolveCircleRectCollisions(circle, rects) {
    if (!rects) return;
    for (const rect of rects) {
      const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
      const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
      const dx = circle.x - closestX;
      const dy = circle.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq >= circle.radius * circle.radius) continue;

      if (distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const overlap = circle.radius - dist;
        circle.x += (dx / dist) * overlap;
        circle.y += (dy / dist) * overlap;
      } else {
        const left = circle.x - rect.x;
        const right = rect.x + rect.w - circle.x;
        const top = circle.y - rect.y;
        const bottom = rect.y + rect.h - circle.y;
        const min = Math.min(left, right, top, bottom);
        if (min === left) circle.x = rect.x - circle.radius;
        else if (min === right) circle.x = rect.x + rect.w + circle.radius;
        else if (min === top) circle.y = rect.y - circle.radius;
        else circle.y = rect.y + rect.h + circle.radius;
      }
    }
  }

  function createPlayer(spawn, config) {
    return {
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      speed: 0,
      facing: 0,
      targetFacing: 0,
      radius: config.PLAYER.RADIUS,
      sneaking: false,
      moving: false,
      inShadow: false,
      crouch: 0, // Smooth 0..1 transition into sneak posture
      stridePhase: 0,
      stepDist: 0,
      nextFoot: 1, // Alternates left (-1) and right (1)
      footsteps: [], // Subtle fading boot prints
      carryingCount: 0,
      carriedPackages: [], // Actual parcel objects trailing beside the courier
      noiseRadius: 18
    };
  }

  function updatePlayer(player, input, dt, world, config) {
    const P = config.PLAYER;
    const move = input.getMovementVector();
    const hasInput = move.x !== 0 || move.y !== 0;
    const sneaking = input.isSneaking();
    const maxSpeed = sneaking ? P.SNEAK_SPEED : P.WALK_SPEED;

    const targetVx = hasInput ? move.x * maxSpeed : 0;
    const targetVy = hasInput ? move.y * maxSpeed : 0;

    // Frame-rate independent smooth acceleration & deceleration
    const rate = hasInput ? P.ACCEL : P.DECEL;
    const blend = damp(rate, dt);
    player.vx += (targetVx - player.vx) * blend;
    player.vy += (targetVy - player.vy) * blend;

    if (!hasInput && Math.hypot(player.vx, player.vy) < 2) {
      player.vx = 0;
      player.vy = 0;
    }

    // Move & resolve collisions against walls, obstacles, and grid bounds
    const prevX = player.x;
    const prevY = player.y;
    const solidsWalls = world.walls;
    const solidsObstacles = world.obstacles;

    player.x += player.vx * dt;
    resolveCircleRectCollisions(player, solidsWalls);
    resolveCircleRectCollisions(player, solidsObstacles);

    player.y += player.vy * dt;
    resolveCircleRectCollisions(player, solidsWalls);
    resolveCircleRectCollisions(player, solidsObstacles);

    const { ORIGIN_X, ORIGIN_Y, COLS, ROWS, TILE } = SC.GRID;
    const minX = ORIGIN_X + player.radius;
    const maxX = ORIGIN_X + COLS * TILE - player.radius;
    const minY = ORIGIN_Y + player.radius;
    const maxY = ORIGIN_Y + ROWS * TILE - player.radius;

    player.x = Math.min(Math.max(player.x, minX), maxX);
    player.y = Math.min(Math.max(player.y, minY), maxY);

    // Measure actual displacement so pushing into a wall stops stride/noise cleanly
    const actualDx = player.x - prevX;
    const actualDy = player.y - prevY;
    const actualDist = Math.hypot(actualDx, actualDy);
    const actualSpeed = dt > 0 ? actualDist / dt : 0;

    player.speed = actualSpeed;
    player.sneaking = sneaking;
    player.moving = actualSpeed > 8;

    // Smooth crouch interpolation for sneak visual posture
    const crouchTarget = sneaking ? 1 : 0;
    player.crouch += (crouchTarget - player.crouch) * damp(12, dt);

    // Smoothly rotate facing angle toward input direction
    if (hasInput) {
      player.targetFacing = Math.atan2(move.y, move.x);
    } else if (actualSpeed > 20) {
      player.targetFacing = Math.atan2(actualDy, actualDx);
    }
    const deltaAngle = normalizeAngle(player.targetFacing - player.facing);
    player.facing = normalizeAngle(player.facing + deltaAngle * damp(P.TURN_SPEED, dt));

    // Advance stride phase proportionally to actual speed
    if (player.moving) {
      const freq = sneaking ? 0.085 : 0.072;
      player.stridePhase += actualDist * freq;
      player.stepDist += actualDist;

      const stepSpacing = sneaking ? 20 : 24;
      if (player.stepDist >= stepSpacing) {
        player.stepDist = 0;
        player.nextFoot *= -1;
        const sideOffset = 4.5 * player.nextFoot;
        const perpX = -Math.sin(player.facing) * sideOffset;
        const perpY = Math.cos(player.facing) * sideOffset;
        player.footsteps.push({
          x: player.x + perpX,
          y: player.y + perpY,
          angle: player.facing,
          life: 1,
          sneaking
        });
        if (player.footsteps.length > P.MAX_FOOTSTEPS) {
          player.footsteps.shift();
        }
      }
    } else {
      // Smoothly settle stride toward neutral stance when idle
      player.stridePhase *= 1 - damp(10, dt);
    }

    // Fade existing footsteps
    for (let i = player.footsteps.length - 1; i >= 0; i--) {
      const step = player.footsteps[i];
      step.life -= dt * (step.sneaking ? 1.55 : 0.9);
      if (step.life <= 0) {
        player.footsteps.splice(i, 1);
      }
    }

    // Check whether the courier is standing in a shadow cover zone
    const shadows = world.layout && world.layout.shadows ? world.layout.shadows : [];
    player.inShadow = shadows.some((rect) => pointInRect(player.x, player.y, rect));

    // Smoothly trail each carried delivery parcel near the courier sprite
    updateCarriedPackages(player, dt);

    // Smooth dynamic stealth noise radius
    const speedRatio = Math.min(player.speed / P.WALK_SPEED, 1);
    const baseNoise = sneaking ? 20 : 22;
    const motionNoise = sneaking ? 10 : 34;
    const targetNoise = baseNoise + speedRatio * motionNoise;
    player.noiseRadius += (targetNoise - player.noiseRadius) * damp(10, dt);
  }

  function updateCarriedPackages(player, dt) {
    const carried = player.carriedPackages;
    if (!carried || !carried.length) return;

    const count = carried.length;
    const followBlend = damp(11, dt);

    for (let i = 0; i < count; i++) {
      const item = carried[i];
      // Fan carried parcels neatly behind/beside the courier so each stays readable
      const spread = count === 1 ? 0.55 : (i - (count - 1) * 0.5) * 0.72;
      const offsetAngle = player.facing + Math.PI + spread;
      const dist = count === 1 ? 23 : 25 + (i % 2) * 3;
      const targetX = player.x + Math.cos(offsetAngle) * dist;
      const targetY = player.y + Math.sin(offsetAngle) * dist;

      item.x += (targetX - item.x) * followBlend;
      item.y += (targetY - item.y) * followBlend;
    }
  }

  function drawCarriedPackages(ctx, player, time) {
    const carried = player.carriedPackages;
    if (!carried || !carried.length) return;

    const isStealth = player.sneaking || player.inShadow;
    const lineColor = isStealth ? "rgba(76, 212, 192, 0.35)" : "rgba(245, 185, 66, 0.42)";

    ctx.save();
    for (let i = 0; i < carried.length; i++) {
      const item = carried[i];
      const bob = Math.sin(time * 4.5 + i * 1.4) * 1.6;
      const px = item.x;
      const py = item.y + bob;

      // Subtle tactical carry tether linking parcel to courier satchel
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(player.x, player.y);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.save();
      ctx.translate(px, py);

      // Soft shadow beneath floating carried parcel
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.ellipse(1.5, 6 - bob * 0.5, 7, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Miniature carried briefcase / delivery parcel
      ctx.strokeStyle = "#f5b942";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-2.5, -4.5);
      ctx.lineTo(-2.5, -6.8);
      ctx.lineTo(2.5, -6.8);
      ctx.lineTo(2.5, -4.5);
      ctx.stroke();

      ctx.fillStyle = "#5c4028";
      ctx.strokeStyle = isStealth ? "#4cd4c0" : "#f5b942";
      ctx.lineWidth = 1.3;
      ctx.fillRect(-7, -4.5, 14, 9.5);
      ctx.strokeRect(-7, -4.5, 14, 9.5);

      // Center clasp & glowing beacon LED
      ctx.fillStyle = "#171d26";
      ctx.fillRect(-1.5, -4.5, 3, 9.5);
      ctx.shadowColor = "#ffd166";
      ctx.shadowBlur = 7;
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
      ctx.shadowBlur = 0;

      // Crisp micro-ID label so each carried delivery object is identifiable
      ctx.font = '700 7px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = isStealth ? "#4cd4c0" : "#f5b942";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.id, 0, 10.5);

      ctx.restore();
    }
    ctx.restore();
  }

  function drawFootsteps(ctx, player) {
    if (!player.footsteps.length) return;

    ctx.save();
    for (const step of player.footsteps) {
      ctx.save();
      ctx.translate(step.x, step.y);
      ctx.rotate(step.angle);

      const alpha = step.life * (step.sneaking ? 0.2 : 0.32);
      ctx.fillStyle = step.sneaking
        ? `rgba(76, 212, 192, ${alpha.toFixed(3)})`
        : `rgba(245, 185, 66, ${alpha.toFixed(3)})`;

      // Boot sole print (heel + forefoot)
      ctx.beginPath();
      ctx.ellipse(2.2, 0, 2.8, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-2.1, 0, 1.7, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
  }

  function drawPlayer(ctx, player, time, config) {
    const { COLORS } = config;
    const isStealthTint = player.sneaking || player.inShadow;
    const accent = isStealthTint ? COLORS.COURIER_SNEAK : COLORS.COURIER_FILL;
    const ringColor = isStealthTint ? COLORS.COURIER_SNEAK_RING : COLORS.COURIER_RING;

    const stride = Math.sin(player.stridePhase);
    const strideLift = Math.abs(Math.sin(player.stridePhase));
    const scale = 1 - player.crouch * 0.08;
    const breathing = Math.sin(time * 2.8) * 0.35;

    ctx.save();
    ctx.translate(player.x, player.y);

    // 1. Dynamic stealth noise ring
    const pulse = player.moving ? Math.sin(time * 8.5) * 2.4 : Math.sin(time * 2.4) * 1.1;
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = isStealthTint ? 1.1 : 1.5;
    if (isStealthTint) {
      ctx.setLineDash([4, 4]);
    }
    ctx.beginPath();
    ctx.arc(0, 0, player.noiseRadius + pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Grounded top-down drop shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(3, 5, 13 * scale, 10.5 * scale, player.facing, 0, Math.PI * 2);
    ctx.fill();

    // Rotate sprite space so +X is forward
    ctx.rotate(player.facing);
    ctx.scale(scale, scale);

    // 3. Alternating boots beneath the cloak
    const bootShift = stride * 5.2;
    ctx.fillStyle = "#0e131b";
    ctx.beginPath();
    ctx.ellipse(bootShift + 1.5, -5.8, 4.2, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-bootShift + 1.5, 5.8, 4.2, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4. Coat hem / cloak tail swaying subtly behind the courier
    const hemSway = -stride * 2.1;
    ctx.fillStyle = player.inShadow ? "#131c28" : "#1c2838";
    ctx.strokeStyle = player.inShadow ? "rgba(76, 212, 192, 0.42)" : "rgba(155, 185, 218, 0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(2, -10.5);
    ctx.quadraticCurveTo(-11, -9 + hemSway, -13, hemSway * 0.8);
    ctx.quadraticCurveTo(-11, 9 + hemSway, 2, 10.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 5. Swinging arms / gloved hands
    const armSwing = stride * 3.8;
    ctx.fillStyle = "#263649";
    ctx.beginPath();
    ctx.ellipse(4 - armSwing, -10.5, 4.2, 2.6, 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(4 + armSwing, 10.5, 4.2, 2.6, -0.22, 0, Math.PI * 2);
    ctx.fill();

    // Hands/gloves
    ctx.fillStyle = "#0d121a";
    ctx.beginPath();
    ctx.arc(7 - armSwing, -9.8, 2.2, 0, Math.PI * 2);
    ctx.arc(7 + armSwing, 9.8, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // 6. Torso & padded shoulders
    const shoulderWidth = 11.4 + breathing * 0.4;
    ctx.fillStyle = player.inShadow ? "#182433" : "#223247";
    ctx.strokeStyle = "rgba(170, 200, 230, 0.34)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.6, shoulderWidth, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 7. Courier satchel / parcel strapped across back
    ctx.save();
    ctx.translate(-5.6, 2.4);
    ctx.rotate(-0.18);
    ctx.fillStyle = "#4d3828";
    ctx.strokeStyle = "#8a684a";
    ctx.lineWidth = 1;
    ctx.fillRect(-4.2, -5.2, 7.8, 10.4);
    ctx.strokeRect(-4.2, -5.2, 7.8, 10.4);

    // Satchel strap buckle & glowing courier LED (brightens when carrying a parcel)
    const carrying = player.carryingCount > 0;
    const ledColor = carrying ? "#ffd166" : accent;
    ctx.fillStyle = "#171d26";
    ctx.fillRect(-1.5, -5.2, 2.2, 10.4);
    ctx.shadowColor = ledColor;
    ctx.shadowBlur = carrying ? 12 : 7;
    ctx.fillStyle = ledColor;
    ctx.fillRect(carrying ? -3.1 : -2.6, carrying ? -2.1 : -1.5, carrying ? 3.8 : 2.8, carrying ? 4.2 : 3);
    ctx.shadowBlur = 0;
    ctx.restore();

    // Cross-body strap line over right shoulder
    ctx.strokeStyle = "#7a5b40";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.lineTo(4.5, -6);
    ctx.stroke();

    // 8. Hooded head (slight forward bob on stride)
    const headBob = strideLift * 0.9;
    ctx.fillStyle = player.inShadow ? "#101722" : "#151f2d";
    ctx.strokeStyle = isStealthTint ? "rgba(76, 212, 192, 0.55)" : "rgba(245, 185, 66, 0.5)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(2 + headBob, 0, 6.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hood rear ridge seam
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-3.5 + headBob, 0);
    ctx.lineTo(1.2 + headBob, 0);
    ctx.stroke();

    // 9. Glowing directional visor slit
    ctx.shadowColor = accent;
    ctx.shadowBlur = 8;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(6.5 + headBob, 0, 1.5, 4.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  SC.Player = Object.freeze({
    createPlayer,
    updatePlayer,
    updateCarriedPackages,
    drawCarriedPackages,
    drawFootsteps,
    drawPlayer,
    resolveCircleRectCollisions
  });
})(window);
