/**
 * Silent Courier - Phase 3 Environment & Level Layouts
 * Defines single-screen 2D top-down environments on a 19x10 tile grid (48px tiles).
 * Each sector contains floors, paths, shadow cover, walls, obstacles, spawn,
 * delivery drop locations, and an extraction pad.
 */
(function (root) {
  "use strict";

  const SC = (root.SilentCourier = root.SilentCourier || {});

  const GRID = Object.freeze({
    ORIGIN_X: 24,
    ORIGIN_Y: 30,
    COLS: 19,
    ROWS: 10,
    TILE: 48
  });

  function tileRect(col, row, w, h, extra) {
    return Object.assign(
      {
        x: GRID.ORIGIN_X + col * GRID.TILE,
        y: GRID.ORIGIN_Y + row * GRID.TILE,
        w: w * GRID.TILE,
        h: h * GRID.TILE
      },
      extra || {}
    );
  }

  function tilePoint(col, row) {
    return {
      x: GRID.ORIGIN_X + col * GRID.TILE,
      y: GRID.ORIGIN_Y + row * GRID.TILE
    };
  }

  function buildSector01() {
    return {
      id: "sector-01",
      theme: {
        floorBase: "#101824",
        floorAlt: "#131d2b",
        floorSeam: "rgba(120, 156, 192, 0.09)",
        pathFill: "rgba(74, 108, 140, 0.22)",
        pathEdge: "rgba(122, 168, 208, 0.28)",
        wallTop: "#1f2b3b",
        wallFace: "#141d29",
        wallEdge: "rgba(148, 184, 218, 0.22)",
        accent: "#4cd4c0"
      },
      zones: [
        tileRect(0.4, 3.0, 3.6, 4.0, { label: "01 · MOVE", tint: "rgba(76, 212, 192, 0.045)" }),
        tileRect(4.6, 3.0, 3.8, 4.0, { label: "02 · COLLECT", tint: "rgba(245, 185, 66, 0.045)" }),
        tileRect(9.2, 2.0, 5.4, 6.0, { label: "03 · STEALTH", tint: "rgba(224, 108, 117, 0.045)" }),
        tileRect(15.2, 3.0, 3.4, 4.0, { label: "04 · EXTRACT", tint: "rgba(76, 212, 192, 0.06)" })
      ],
      paths: [
        tileRect(1.0, 4.6, 16.8, 0.8),
        tileRect(9.6, 2.4, 4.6, 0.8),
        tileRect(9.6, 6.8, 4.6, 0.8),
        tileRect(9.6, 2.4, 0.8, 5.2),
        tileRect(13.4, 2.4, 0.8, 5.2)
      ],
      shadows: [
        tileRect(9.2, 0.3, 5.4, 1.4),
        tileRect(9.2, 8.3, 5.4, 1.4)
      ],
      hints: [
        Object.assign(tilePoint(2.2, 3.9), { text: "WASD / ARROWS", sub: "MOVE" }),
        Object.assign(tilePoint(6.5, 3.9), { text: "PICK UP D1", sub: "OBJECT" }),
        Object.assign(tilePoint(11.9, 1.2), { text: "HOLD SHIFT / PRESS C", sub: "MOVE SILENTLY" }),
        Object.assign(tilePoint(16.9, 3.9), { text: "REACH EXIT", sub: "DELIVER" })
      ],
      walls: [
        // Simple divider guiding player from start to pickup bay
        tileRect(4.1, 1.0, 0.5, 2.2),
        tileRect(4.1, 6.8, 0.5, 2.2),
        // Simple stealth bay framing walls
        tileRect(8.8, 0.8, 0.5, 2.2),
        tileRect(8.8, 7.0, 0.5, 2.2),
        tileRect(14.8, 1.0, 0.5, 2.2),
        tileRect(14.8, 6.8, 0.5, 2.2)
      ],
      obstacles: [
        tileRect(6.0, 1.2, 1.0, 0.8, { kind: "crate" }),
        tileRect(6.0, 8.0, 1.0, 0.8, { kind: "crate" }),
        tileRect(11.4, 7.9, 1.0, 0.7, { kind: "barrier" })
      ],
      spawn: tilePoint(1.6, 5.0),
      deliveries: [
        Object.assign(tilePoint(6.5, 5.0), { id: "D1", label: "TRAINING PARCEL" })
      ],
      sensors: [
        Object.assign(tilePoint(11.9, 5.0), { id: "S1", radius: 78, label: "MIC" }),
        Object.assign(tilePoint(11.9, 2.4), { id: "S2", radius: 60, label: "MIC" })
      ],
      extraction: tilePoint(17.3, 5.0)
    };
  }

  function buildSector02() {
    return {
      id: "sector-02",
      theme: {
        floorBase: "#11151f",
        floorAlt: "#151a26",
        floorSeam: "rgba(150, 168, 198, 0.09)",
        pathFill: "rgba(96, 118, 148, 0.18)",
        pathEdge: "rgba(245, 185, 66, 0.28)",
        wallTop: "#242b38",
        wallFace: "#161b24",
        wallEdge: "rgba(176, 196, 224, 0.22)",
        accent: "#f5b942"
      },
      zones: [
        tileRect(0.3, 3.6, 2.2, 2.8, { label: "ENTRY", tint: "rgba(76, 212, 192, 0.045)" }),
        tileRect(5.2, 0.3, 3.4, 2.2, { label: "NORTH ALCOVE", tint: "rgba(245, 185, 66, 0.055)" }),
        tileRect(10.2, 7.5, 3.4, 2.2, { label: "SOUTH ALCOVE", tint: "rgba(245, 185, 66, 0.055)" }),
        tileRect(15.6, 3.4, 3.0, 3.2, { label: "AIRLOCK", tint: "rgba(76, 212, 192, 0.055)" })
      ],
      paths: [
        // Narrow central security spine
        tileRect(1.0, 4.6, 16.8, 0.8),
        // North bypass & alcove link
        tileRect(3.2, 1.4, 0.7, 3.6),
        tileRect(3.2, 1.4, 5.2, 0.7),
        tileRect(7.8, 1.4, 0.7, 3.6),
        // South bypass & alcove link
        tileRect(9.2, 5.0, 0.7, 3.6),
        tileRect(9.2, 7.9, 5.2, 0.7),
        tileRect(13.8, 5.0, 0.7, 3.6)
      ],
      shadows: [
        tileRect(0.2, 0.3, 2.4, 2.2),
        tileRect(0.2, 7.5, 2.4, 2.2),
        tileRect(10.4, 0.3, 3.6, 1.8),
        tileRect(4.8, 7.8, 3.4, 1.9)
      ],
      walls: [
        // Upper & lower narrowing corridor walls
        tileRect(2.2, 2.7, 0.5, 1.4),
        tileRect(2.2, 5.9, 0.5, 1.4),
        tileRect(4.4, 2.7, 2.8, 0.6),
        tileRect(4.4, 6.4, 3.8, 0.6),
        tileRect(8.8, 2.7, 4.8, 0.6),
        tileRect(10.6, 6.4, 2.6, 0.6),
        tileRect(14.8, 2.0, 0.5, 2.1),
        tileRect(14.8, 5.9, 0.5, 2.1)
      ],
      obstacles: [
        tileRect(1.0, 0.9, 0.9, 0.7, { kind: "server" }),
        tileRect(1.0, 8.2, 0.9, 0.7, { kind: "crate" }),
        tileRect(4.9, 3.8, 0.8, 0.6, { kind: "barrier" }),
        tileRect(6.2, 5.6, 0.8, 0.6, { kind: "barrier" }),
        tileRect(9.6, 0.8, 1.2, 0.7, { kind: "server" }),
        tileRect(11.6, 3.8, 0.9, 0.6, { kind: "barrier" }),
        tileRect(5.2, 8.0, 1.1, 0.8, { kind: "crate" }),
        tileRect(7.4, 8.2, 0.9, 0.7, { kind: "server" }),
        tileRect(16.2, 0.8, 1.4, 0.8, { kind: "server" }),
        tileRect(16.2, 8.4, 1.4, 0.8, { kind: "crate" })
      ],
      spawn: tilePoint(1.3, 5.0),
      deliveries: [
        Object.assign(tilePoint(6.8, 1.4), { id: "D1", label: "KEYCARD" }),
        Object.assign(tilePoint(11.9, 8.6), { id: "D2", label: "DATA DRIVE" })
      ],
      sensors: [
        Object.assign(tilePoint(3.6, 5.0), { id: "S1", radius: 66, label: "MIC" }),
        Object.assign(tilePoint(4.8, 1.8), { id: "S2", radius: 62, label: "MIC" }),
        Object.assign(tilePoint(8.6, 5.0), { id: "S3", radius: 68, label: "MIC" }),
        Object.assign(tilePoint(11.8, 5.0), { id: "S4", radius: 66, label: "MIC" }),
        Object.assign(tilePoint(13.8, 7.6), { id: "S5", radius: 62, label: "MIC" })
      ],
      extraction: tilePoint(17.6, 5.0)
    };
  }

  function buildSector03() {
    return {
      id: "sector-03",
      theme: {
        floorBase: "#12151c",
        floorAlt: "#161a23",
        floorSeam: "rgba(164, 150, 128, 0.085)",
        pathFill: "rgba(116, 100, 78, 0.16)",
        pathEdge: "rgba(240, 140, 85, 0.26)",
        wallTop: "#272b34",
        wallFace: "#171a22",
        wallEdge: "rgba(196, 180, 158, 0.2)",
        accent: "#f08c55"
      },
      zones: [
        tileRect(0.3, 6.8, 2.6, 2.8, { label: "LOADING BAY", tint: "rgba(76, 212, 192, 0.045)" }),
        tileRect(4.4, 2.2, 8.8, 5.6, { label: "CRATE YARD", tint: "rgba(240, 140, 85, 0.045)" }),
        tileRect(15.6, 0.3, 3.1, 2.4, { label: "DISPATCH", tint: "rgba(76, 212, 192, 0.055)" })
      ],
      paths: [
        tileRect(1.0, 8.1, 14.2, 0.8),
        tileRect(1.0, 1.2, 0.8, 7.7),
        tileRect(1.0, 1.2, 16.8, 0.8),
        tileRect(6.9, 1.2, 0.8, 7.7),
        tileRect(6.9, 4.6, 6.2, 0.8),
        tileRect(12.3, 1.2, 0.8, 7.7)
      ],
      shadows: [
        tileRect(0.1, 3.4, 1.0, 3.2),
        tileRect(2.6, 2.5, 3.2, 1.2),
        tileRect(13.4, 3.2, 2.4, 2.6),
        tileRect(16.0, 7.0, 2.8, 2.8)
      ],
      walls: [
        tileRect(4.2, 0.0, 0.5, 2.2),
        tileRect(8.4, 2.5, 0.5, 1.7),
        tileRect(8.4, 5.8, 0.5, 1.7),
        tileRect(11.4, 2.5, 0.5, 1.7),
        tileRect(11.4, 5.8, 0.5, 1.7),
        tileRect(15.4, 3.0, 0.5, 3.4)
      ],
      obstacles: [
        // Warehouse crates & barriers creating winding aisles
        tileRect(2.4, 2.7, 2.4, 1.0, { kind: "container", tint: "#2c3d47" }),
        tileRect(2.4, 5.4, 2.4, 1.0, { kind: "container", tint: "#4a3228" }),
        tileRect(5.2, 2.7, 0.9, 0.8, { kind: "crate" }),
        tileRect(5.2, 6.5, 0.9, 0.8, { kind: "crate" }),
        tileRect(9.2, 2.8, 1.1, 0.7, { kind: "barrier" }),
        tileRect(9.2, 6.5, 1.1, 0.7, { kind: "barrier" }),
        tileRect(13.5, 2.8, 1.0, 2.0, { kind: "container", tint: "#323c4a" }),
        tileRect(13.5, 5.8, 0.9, 0.8, { kind: "crate" }),
        tileRect(16.5, 4.1, 1.8, 1.0, { kind: "barrier" }),
        tileRect(16.6, 6.7, 1.5, 1.0, { kind: "crate" })
      ],
      spawn: tilePoint(1.4, 8.5),
      deliveries: [
        Object.assign(tilePoint(5.6, 1.6), { id: "D1", label: "PALLET A" }),
        Object.assign(tilePoint(10.2, 5.0), { id: "D2", label: "CRATE B" }),
        Object.assign(tilePoint(14.3, 8.5), { id: "D3", label: "DOCK C" })
      ],
      sensors: [
        Object.assign(tilePoint(1.4, 4.6), { id: "S1", radius: 68, label: "MIC" }),
        Object.assign(tilePoint(3.4, 1.6), { id: "S2", radius: 62, label: "MIC" }),
        Object.assign(tilePoint(7.2, 8.2), { id: "S3", radius: 70, label: "MIC" }),
        Object.assign(tilePoint(7.3, 4.8), { id: "S4", radius: 64, label: "MIC" }),
        Object.assign(tilePoint(12.6, 2.0), { id: "S5", radius: 68, label: "MIC" }),
        Object.assign(tilePoint(12.8, 6.4), { id: "S6", radius: 62, label: "MIC" })
      ],
      extraction: tilePoint(17.5, 1.6)
    };
  }

  function buildSector04() {
    return {
      id: "sector-04",
      theme: {
        floorBase: "#0b0f17",
        floorAlt: "#0f1420",
        floorSeam: "rgba(130, 146, 178, 0.08)",
        pathFill: "rgba(88, 98, 126, 0.16)",
        pathEdge: "rgba(224, 108, 117, 0.24)",
        wallTop: "#1f2433",
        wallFace: "#131722",
        wallEdge: "rgba(170, 180, 210, 0.2)",
        accent: "#e06c75"
      },
      zones: [
        tileRect(7.4, 3.0, 4.2, 4.0, { label: "BLACKOUT CORE", tint: "rgba(224, 108, 117, 0.05)" }),
        tileRect(15.6, 3.2, 3.0, 3.6, { label: "AIRLOCK", tint: "rgba(76, 212, 192, 0.05)" })
      ],
      paths: [
        tileRect(1.0, 1.2, 14.0, 0.8),
        tileRect(1.0, 8.0, 14.0, 0.8),
        tileRect(1.0, 1.2, 0.8, 7.6),
        tileRect(5.2, 1.2, 0.8, 7.6),
        tileRect(13.0, 1.2, 0.8, 7.6),
        tileRect(1.0, 4.6, 16.8, 0.8)
      ],
      shadows: [
        tileRect(2.4, 2.5, 2.2, 1.6),
        tileRect(2.4, 5.9, 2.2, 1.6),
        tileRect(7.5, 3.1, 4.0, 3.8),
        tileRect(14.5, 0, 4.5, 2.2),
        tileRect(14.5, 7.8, 4.5, 2.2)
      ],
      walls: [
        // Symmetrical central vault room with East/West doorways
        tileRect(7.2, 2.8, 4.6, 0.5),
        tileRect(7.2, 6.7, 4.6, 0.5),
        tileRect(7.2, 2.8, 0.5, 1.3),
        tileRect(7.2, 5.9, 0.5, 1.3),
        tileRect(11.3, 2.8, 0.5, 1.3),
        tileRect(11.3, 5.9, 0.5, 1.3),
        // Outer security wing dividers
        tileRect(3.2, 2.4, 0.5, 1.6),
        tileRect(3.2, 6.0, 0.5, 1.6),
        tileRect(14.8, 2.2, 0.5, 1.8),
        tileRect(14.8, 6.0, 0.5, 1.8)
      ],
      obstacles: [
        tileRect(8.2, 3.8, 0.8, 0.6, { kind: "server" }),
        tileRect(10.0, 3.8, 0.8, 0.6, { kind: "server" }),
        tileRect(8.2, 5.6, 0.8, 0.6, { kind: "server" }),
        tileRect(10.0, 5.6, 0.8, 0.6, { kind: "server" }),
        tileRect(4.0, 3.0, 0.8, 0.9, { kind: "barrier" }),
        tileRect(4.0, 6.1, 0.8, 0.9, { kind: "barrier" }),
        tileRect(16.0, 0.8, 1.8, 0.8, { kind: "server" }),
        tileRect(16.0, 8.4, 1.8, 0.8, { kind: "server" })
      ],
      movingObstacles: [
        Object.assign(tileRect(3.4, 4.4, 0.7, 1.0), { kind: "mover", axis: "y", range: 72, speed: 1.5, phase: 0 }),
        Object.assign(tileRect(7.6, 1.0, 1.0, 0.6), { kind: "mover", axis: "x", range: 64, speed: 1.3, phase: 1.4 }),
        Object.assign(tileRect(9.2, 4.6, 0.7, 0.9), { kind: "mover", axis: "y", range: 52, speed: 1.8, phase: 2.2 }),
        Object.assign(tileRect(15.2, 4.2, 0.7, 1.0), { kind: "mover", axis: "y", range: 68, speed: 1.6, phase: 0.7 })
      ],
      spawn: tilePoint(1.4, 1.6),
      deliveries: [
        Object.assign(tilePoint(9.5, 1.6), { id: "D1", label: "NORTH WING" }),
        Object.assign(tilePoint(5.6, 8.4), { id: "D2", label: "SOUTH DECK" }),
        Object.assign(tilePoint(13.4, 8.4), { id: "D3", label: "VAULT LOCK" })
      ],
      sensors: [
        Object.assign(tilePoint(5.6, 1.6), { id: "S1", radius: 74, label: "MIC" }),
        Object.assign(tilePoint(5.6, 5.0), { id: "S2", radius: 70, label: "MIC" }),
        Object.assign(tilePoint(13.4, 1.6), { id: "S3", radius: 74, label: "MIC" }),
        Object.assign(tilePoint(13.4, 5.0), { id: "S4", radius: 70, label: "MIC" }),
        Object.assign(tilePoint(9.5, 8.2), { id: "S5", radius: 66, label: "MIC" }),
        Object.assign(tilePoint(16.2, 5.0), { id: "S6", radius: 60, label: "MIC" })
      ],
      extraction: tilePoint(17.5, 5.0)
    };
  }

  function buildSector05() {
    return {
      id: "sector-05",
      theme: {
        floorBase: "#0a0d14",
        floorAlt: "#0e121c",
        floorSeam: "rgba(180, 120, 132, 0.08)",
        pathFill: "rgba(96, 78, 92, 0.16)",
        pathEdge: "rgba(255, 92, 106, 0.28)",
        wallTop: "#241d26",
        wallFace: "#141016",
        wallEdge: "rgba(224, 140, 150, 0.22)",
        accent: "#ff5c6a"
      },
      zones: [
        tileRect(0.3, 3.6, 2.2, 2.8, { label: "BREACH", tint: "rgba(255, 92, 106, 0.05)" }),
        tileRect(7.4, 2.8, 4.2, 4.4, { label: "ZERO-NOISE CORE", tint: "rgba(255, 92, 106, 0.065)" }),
        tileRect(15.8, 3.4, 2.9, 3.2, { label: "FINAL EXIT", tint: "rgba(76, 212, 192, 0.06)" })
      ],
      paths: [
        tileRect(1.0, 4.6, 16.8, 0.8),
        tileRect(2.8, 1.2, 0.7, 7.6),
        tileRect(2.8, 1.2, 12.2, 0.7),
        tileRect(2.8, 8.1, 12.2, 0.7),
        tileRect(6.2, 1.2, 0.7, 7.6),
        tileRect(12.2, 1.2, 0.7, 7.6),
        tileRect(14.6, 1.2, 0.7, 7.6)
      ],
      shadows: [
        tileRect(0.2, 0.3, 2.2, 2.2),
        tileRect(0.2, 7.5, 2.2, 2.2),
        tileRect(7.5, 2.9, 4.0, 4.2),
        tileRect(16.0, 0.3, 2.7, 2.2),
        tileRect(16.0, 7.5, 2.7, 2.2)
      ],
      walls: [
        tileRect(4.4, 2.4, 0.5, 1.8),
        tileRect(4.4, 5.8, 0.5, 1.8),
        tileRect(7.2, 2.6, 4.6, 0.5),
        tileRect(7.2, 6.9, 4.6, 0.5),
        tileRect(7.2, 2.6, 0.5, 1.5),
        tileRect(7.2, 5.9, 0.5, 1.5),
        tileRect(11.3, 2.6, 0.5, 1.5),
        tileRect(11.3, 5.9, 0.5, 1.5),
        tileRect(13.6, 2.4, 0.5, 1.8),
        tileRect(13.6, 5.8, 0.5, 1.8)
      ],
      obstacles: [
        tileRect(1.0, 0.9, 0.9, 0.7, { kind: "server" }),
        tileRect(1.0, 8.2, 0.9, 0.7, { kind: "server" }),
        tileRect(5.2, 3.0, 0.8, 0.6, { kind: "barrier" }),
        tileRect(5.2, 6.4, 0.8, 0.6, { kind: "barrier" }),
        tileRect(8.2, 3.5, 0.8, 0.6, { kind: "server" }),
        tileRect(10.0, 3.5, 0.8, 0.6, { kind: "server" }),
        tileRect(8.2, 5.9, 0.8, 0.6, { kind: "server" }),
        tileRect(10.0, 5.9, 0.8, 0.6, { kind: "server" }),
        tileRect(16.4, 0.8, 1.6, 0.8, { kind: "container", tint: "#3b232a" }),
        tileRect(16.4, 8.4, 1.6, 0.8, { kind: "container", tint: "#3b232a" })
      ],
      movingObstacles: [
        Object.assign(tileRect(3.2, 4.4, 0.7, 1.0), { kind: "mover", axis: "y", range: 76, speed: 1.7, phase: 0.0 }),
        Object.assign(tileRect(6.2, 4.4, 0.6, 0.9), { kind: "mover", axis: "y", range: 64, speed: 1.9, phase: 1.2 }),
        Object.assign(tileRect(9.2, 1.0, 0.9, 0.6), { kind: "mover", axis: "x", range: 72, speed: 1.6, phase: 0.8 }),
        Object.assign(tileRect(9.2, 8.2, 0.9, 0.6), { kind: "mover", axis: "x", range: 72, speed: 1.6, phase: 2.3 }),
        Object.assign(tileRect(15.2, 4.4, 0.7, 1.0), { kind: "mover", axis: "y", range: 72, speed: 1.8, phase: 1.5 })
      ],
      spawn: tilePoint(1.3, 5.0),
      deliveries: [
        Object.assign(tilePoint(9.5, 5.0), { id: "D1", label: "CIPHER" }),
        Object.assign(tilePoint(5.2, 1.5), { id: "D2", label: "CORE KEY" }),
        Object.assign(tilePoint(13.2, 8.5), { id: "D3", label: "FINAL SEAL" })
      ],
      sensors: [
        Object.assign(tilePoint(3.1, 1.5), { id: "S1", radius: 66, label: "MIC" }),
        Object.assign(tilePoint(3.1, 8.5), { id: "S2", radius: 66, label: "MIC" }),
        Object.assign(tilePoint(6.5, 5.0), { id: "S3", radius: 64, label: "MIC" }),
        Object.assign(tilePoint(9.5, 1.6), { id: "S4", radius: 68, label: "MIC" }),
        Object.assign(tilePoint(9.5, 8.4), { id: "S5", radius: 68, label: "MIC" }),
        Object.assign(tilePoint(12.5, 5.0), { id: "S6", radius: 64, label: "MIC" }),
        Object.assign(tilePoint(14.9, 2.0), { id: "S7", radius: 60, label: "MIC" })
      ],
      extraction: tilePoint(17.5, 5.0)
    };
  }

  const BUILDERS = {
    "sector-01": buildSector01,
    "sector-02": buildSector02,
    "sector-03": buildSector03,
    "sector-04": buildSector04,
    "sector-05": buildSector05
  };

  function getLevelLayout(levelId) {
    const build = BUILDERS[levelId] || BUILDERS["sector-01"];
    return build();
  }

  SC.GRID = GRID;
  SC.getLevelLayout = getLevelLayout;
})(window);
