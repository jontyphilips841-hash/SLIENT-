/**
 * Silent Courier - Phase 10 Unified Sprite Collision Detection
 * Centralizes all collision queries & resolution:
 * - Player vs. solid walls & obstacles (circle-vs-AABB pushout)
 * - Player vs. playable environment bounds (clamp inside 19x10 grid)
 * - Player vs. delivery objects (circle-vs-circle)
 * - Player vs. destination extraction zone (circle-vs-circle)
 */
(function (root) {
  "use strict";

  const SC = (root.SilentCourier = root.SilentCourier || {});

  function circlesOverlap(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const sumR = a.radius + b.radius;
    return dx * dx + dy * dy <= sumR * sumR;
  }

  function resolveCircleRects(circle, rects) {
    let hit = false;
    if (!rects || !rects.length) return hit;

    for (const rect of rects) {
      const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
      const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
      const dx = circle.x - closestX;
      const dy = circle.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq >= circle.radius * circle.radius) continue;

      hit = true;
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

    return hit;
  }

  function clampToPlayableBounds(circle, grid) {
    const minX = grid.ORIGIN_X + circle.radius;
    const maxX = grid.ORIGIN_X + grid.COLS * grid.TILE - circle.radius;
    const minY = grid.ORIGIN_Y + circle.radius;
    const maxY = grid.ORIGIN_Y + grid.ROWS * grid.TILE - circle.radius;

    const clampedX = Math.min(Math.max(circle.x, minX), maxX);
    const clampedY = Math.min(Math.max(circle.y, minY), maxY);
    const hitBound = clampedX !== circle.x || clampedY !== circle.y;

    circle.x = clampedX;
    circle.y = clampedY;
    return hitBound;
  }

  function pointInRect(x, y, rect) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  SC.Collision = Object.freeze({
    circlesOverlap,
    resolveCircleRects,
    clampToPlayableBounds,
    pointInRect
  });
})(window);
