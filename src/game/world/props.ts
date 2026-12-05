import Phaser from "phaser";

/**
 * World props are drawn procedurally ONCE with Graphics and then baked into cached textures.
 * At runtime the scene only renders cheap, batched Images — Graphics objects would otherwise be
 * re-tessellated every frame, which tanks the frame rate.
 */

export const OUTLINE = 0x0a0f2c;
type G = Phaser.GameObjects.Graphics;
type Bounds = [left: number, top: number, w: number, h: number];

let cachedFont: string | null = null;
export function displayFont(): string {
  if (cachedFont) return cachedFont;
  const v = typeof document !== "undefined" ? getComputedStyle(document.documentElement).getPropertyValue("--font-chakra").trim() : "";
  cachedFont = v ? `${v}, sans-serif` : "sans-serif";
  return cachedFont;
}

/** Draws into a texture once (keyed), then returns an Image whose origin is the drawing's local (0,0). */
export function baked(scene: Phaser.Scene, key: string, bounds: Bounds, draw: (g: G) => void, x: number, y: number) {
  const [left, top, w, h] = bounds;
  if (!scene.textures.exists(key)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    draw(g);
    const dt = scene.textures.addDynamicTexture(key, Math.ceil(w), Math.ceil(h));
    dt?.draw(g, -left, -top);
    g.destroy();
  }
  return scene.add.image(x, y, key).setOrigin(-left / w, -top / h);
}

export function addLabel(scene: Phaser.Scene, x: number, y: number, text: string, opts: { size?: number; color?: string; bg?: number; depth?: number; alpha?: number } = {}) {
  const t = scene.add
    .text(x, y, text, {
      fontFamily: displayFont(),
      fontSize: `${opts.size ?? 14}px`,
      fontStyle: "bold",
      color: opts.color ?? "#e8ecff",
      align: "center",
      resolution: Math.min(2, window.devicePixelRatio || 1) * 1.5,
    })
    .setOrigin(0.5, 1);
  if (opts.bg !== undefined) {
    const c = Phaser.Display.Color.IntegerToColor(opts.bg);
    t.setPadding(8, 4, 8, 4).setBackgroundColor(`rgba(${c.red},${c.green},${c.blue},${opts.alpha ?? 0.8})`);
  }
  t.setDepth(opts.depth ?? y);
  return t;
}

/* ---------------- Ground ---------------- */

export function drawPath(g: G, x: number, y: number, w: number, h: number) {
  g.fillStyle(0x19214d, 1).fillRect(x - w / 2, y, w, h);
  g.lineStyle(1, 0x222c63, 1);
  const horizontal = w > h;
  if (horizontal) for (let px = x - w / 2 + 40; px < x + w / 2; px += 40) g.lineBetween(px, y, px, y + h);
  else for (let py = y + 40; py < y + h; py += 40) g.lineBetween(x - w / 2, py, x + w / 2, py);
  g.lineStyle(2, 0x3b4da0, 1);
  if (horizontal) {
    g.lineBetween(x - w / 2, y, x + w / 2, y);
    g.lineBetween(x - w / 2, y + h, x + w / 2, y + h);
  } else {
    g.lineBetween(x - w / 2, y, x - w / 2, y + h);
    g.lineBetween(x + w / 2, y, x + w / 2, y + h);
  }
}

export function drawPlaza(g: G, cx: number, cy: number, r: number) {
  g.fillStyle(0x000000, 0.25).fillCircle(cx, cy + 8, r + 6);
  g.fillStyle(0x1a2250, 1).fillCircle(cx, cy, r);
  g.fillStyle(0x1e2860, 1).fillCircle(cx, cy, r * 0.72);
  g.lineStyle(2, 0x3b4da0, 1).strokeCircle(cx, cy, r);
  g.lineStyle(1, 0x2a3778, 1).strokeCircle(cx, cy, r * 0.72).strokeCircle(cx, cy, r * 0.45);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    g.lineBetween(cx + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.45, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  g.lineStyle(3, 0x5ef2ff, 0.25).strokeCircle(cx, cy, r + 4);
}

/* ---------------- Buildings ---------------- */

interface BuildingOpts {
  w: number;
  front: number;
  roof: number;
  wall: number;
  wallDark: number;
  roofColor: number;
  roofEdge: number;
  windowColor: number;
  rows: number;
  cols: number;
  door: number;
}

function drawBuildingShape(g: G, o: BuildingOpts) {
  const { w, front, roof } = o;
  g.fillStyle(0x000000, 0.3).fillEllipse(0, 4, w * 1.1, 46);
  g.fillStyle(o.wall, 1).fillRect(-w / 2, -front, w, front);
  g.lineStyle(2, o.wallDark, 1);
  const seg = w / (o.cols + 1);
  for (let i = 1; i <= o.cols; i++) g.lineBetween(-w / 2 + seg * i - seg / 2, -front + 8, -w / 2 + seg * i - seg / 2, -14);
  g.fillStyle(o.wallDark, 1).fillRect(-w / 2, -14, w, 14);
  // roof top face (3/4 view)
  g.fillStyle(o.roofColor, 1).fillRect(-w / 2 - 12, -front - roof, w + 24, roof);
  g.fillStyle(Phaser.Display.Color.ValueToColor(o.roofColor).darken(12).color, 1);
  for (let i = 0; i < 3; i++) g.fillRect(-w / 2 + 20 + i * (w / 3), -front - roof + 18, w / 3 - 40, roof - 40);
  g.fillStyle(o.roofEdge, 1).fillRect(-w / 2 - 12, -front - 10, w + 24, 12);
  g.lineStyle(2, OUTLINE, 0.8).strokeRect(-w / 2 - 12, -front - roof, w + 24, front + roof);
  // windows
  const winTop = -front + 22;
  const rowH = (-40 - winTop) / o.rows;
  for (let r = 0; r < o.rows; r++) {
    for (let c = 0; c < o.cols; c++) {
      const wx = -w / 2 + seg * (c + 1) - 18;
      if (o.door && Math.abs(wx + 18) < o.door * 0.8) continue;
      const wy = winTop + r * rowH;
      const lit = (r * 7 + c * 3) % 5 !== 0;
      g.fillStyle(o.windowColor, lit ? 0.18 : 0.05).fillRect(wx - 4, wy - 4, 44, rowH - 4);
      g.fillStyle(o.windowColor, lit ? 0.85 : 0.2).fillRect(wx, wy, 36, rowH - 12);
    }
  }
  if (o.door) {
    g.fillStyle(OUTLINE, 1).fillRect(-o.door / 2, -78, o.door, 64);
    g.fillStyle(o.windowColor, 0.35).fillRect(-o.door / 2 + 6, -72, o.door - 12, 58);
    g.lineStyle(2, o.windowColor, 0.9).lineBetween(0, -72, 0, -14);
  }
}

export function drawBuilding(scene: Phaser.Scene, key: string, x: number, y: number, o: BuildingOpts, depth = y) {
  const bounds: Bounds = [-(o.w * 0.55 + 6), -(o.front + o.roof + 4), o.w * 1.1 + 12, o.front + o.roof + 34];
  return baked(scene, key, bounds, (g) => drawBuildingShape(g, o), x, y).setDepth(depth);
}

/* ---------------- Nature & street furniture ---------------- */

const TREE_PALETTES = [
  [0x16705c, 0x29c4a9, 0x7dffd0],
  [0x4a34a0, 0x7c5cff, 0xc4b0ff],
  [0x175a8a, 0x3d8bff, 0x9fe8ff],
];

export function makeTree(scene: Phaser.Scene, x: number, y: number, variant: number, animate: boolean) {
  const pi = variant % TREE_PALETTES.length;
  const p = TREE_PALETTES[pi];
  const scale = 0.85 + ((variant * 37) % 30) / 100;
  baked(scene, "tree-base", [-40, -42, 80, 52], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 2, 76, 20);
    g.fillStyle(0x2a1f3d, 1).fillRect(-5, -38, 10, 40);
  }, x, y).setScale(scale).setDepth(y);
  const canopy = baked(scene, `tree-canopy-${pi}`, [-46, -118, 92, 92], (g) => {
    g.lineStyle(3, OUTLINE, 0.7).strokeCircle(0, -74, 40);
    g.fillStyle(p[0], 1).fillCircle(0, -74, 40);
    g.fillStyle(p[1], 1).fillCircle(-9, -84, 29);
    g.fillStyle(p[2], 0.8).fillCircle(-17, -95, 11);
    g.fillStyle(0xffffff, 0.85).fillCircle(16, -62, 2.2).fillCircle(-22, -58, 1.6).fillCircle(8, -102, 1.8);
  }, x, y);
  canopy.setScale(scale).setDepth(y + 0.5);
  if (animate) {
    scene.tweens.add({ targets: canopy, angle: { from: -1.6, to: 1.6 }, duration: 2400 + (variant % 5) * 300, yoyo: true, repeat: -1, ease: "Sine.easeInOut", delay: (variant * 213) % 1500 });
  }
}

export function makeLamp(scene: Phaser.Scene, x: number, y: number, animate: boolean) {
  baked(scene, "lamp", [-12, -72, 24, 80], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 2, 22, 8);
    g.fillStyle(0x2c3a80, 1).fillRect(-3, -58, 6, 58);
    g.fillStyle(0x3b4da0, 1).fillRect(-7, -4, 14, 5);
    g.fillStyle(0xe8ecff, 1).fillCircle(0, -64, 7);
  }, x, y).setDepth(y);
  const glow = scene.add.image(x, y - 64, "dot").setScale(5).setTint(0x5ef2ff).setAlpha(0.45).setBlendMode(Phaser.BlendModes.ADD).setDepth(y + 1);
  const pool = scene.add.image(x, y, "dot").setScale(6, 2.4).setTint(0x5ef2ff).setAlpha(0.18).setBlendMode(Phaser.BlendModes.ADD).setDepth(2);
  if (animate) scene.tweens.add({ targets: [glow, pool], alpha: "-=0.12", duration: 1600 + Math.random() * 800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
}

export function makePod(scene: Phaser.Scene, x: number, y: number) {
  return baked(scene, "byte-pod", [-30, -12, 60, 26], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 3, 58, 20);
    g.fillStyle(0x2c3a80, 1).fillEllipse(0, 0, 50, 18);
    g.lineStyle(2, 0x5ef2ff, 0.9).strokeEllipse(0, -2, 40, 12);
  }, x, y).setDepth(y - 30);
}

/* ---------------- Landmarks ---------------- */

function arcs(g: G, r: number, segs: [number, number][]) {
  for (const [a0, a1] of segs) {
    g.beginPath();
    g.arc(0, 0, r, Phaser.Math.DegToRad(a0), Phaser.Math.DegToRad(a1));
    g.strokePath();
  }
}

export function makeOrionHologram(scene: Phaser.Scene, x: number, y: number, animate: boolean) {
  baked(scene, "orion-base", [-96, -32, 192, 72], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 8, 190, 60);
    g.fillStyle(0x232c5c, 1).fillEllipse(0, 0, 170, 64);
    g.fillStyle(0x2c3a80, 1).fillEllipse(0, -6, 140, 48);
    g.lineStyle(3, 0x5ef2ff, 0.7).strokeEllipse(0, -6, 110, 36);
  }, x, y).setDepth(y);

  const beam = baked(scene, "orion-beam", [-52, -232, 104, 228], (g) => {
    g.fillStyle(0x5ef2ff, 0.08).fillTriangle(-50, -6, 50, -6, 0, -230);
    g.fillStyle(0xa78bfa, 0.06).fillTriangle(-30, -6, 30, -6, 0, -210);
  }, x, y).setDepth(y + 1).setBlendMode(Phaser.BlendModes.ADD);

  const ey = y - 170;
  const outer = baked(scene, "orion-outer", [-60, -60, 120, 120], (g) => {
    g.lineStyle(4, 0x5ef2ff, 0.85);
    arcs(g, 54, [[0, 70], [85, 140], [160, 200], [250, 330]]); // gaps = fragmented knowledge
  }, x, ey).setDepth(y + 2);
  const inner = baked(scene, "orion-inner", [-40, -40, 80, 80], (g) => {
    g.lineStyle(2, 0xa78bfa, 0.9);
    arcs(g, 36, Array.from({ length: 6 }, (_, i) => [i * 60, i * 60 + 38] as [number, number]));
  }, x, ey).setDepth(y + 2);
  const core = baked(scene, "orion-core", [-24, -24, 48, 48], (g) => {
    g.fillStyle(0xffffff, 0.35).fillCircle(0, 0, 22);
    g.fillStyle(0xffffff, 1).fillCircle(0, 0, 11);
    g.fillStyle(0xffffff, 0.9).fillCircle(-3, -3, 3.5);
  }, x, ey).setDepth(y + 3).setTint(0xff5e7a);
  // Once ORION is rebooted, the broken outer ring is replaced by a whole one.
  const whole = baked(scene, "orion-whole", [-70, -70, 140, 140], (g) => {
    g.lineStyle(4, 0x5dffb0, 0.9).strokeCircle(0, 0, 54);
    g.lineStyle(2, 0x5ef2ff, 0.7).strokeCircle(0, 0, 64);
  }, x, ey).setDepth(y + 2).setVisible(false);
  let restored = false;

  if (animate) {
    const parts = [outer, inner, core, whole];
    scene.tweens.add({ targets: outer, angle: 360, duration: 16000, repeat: -1 });
    scene.tweens.add({ targets: inner, angle: -360, duration: 9000, repeat: -1 });
    scene.tweens.add({ targets: parts, y: ey - 10, duration: 2200, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    scene.tweens.add({ targets: core, scale: 1.15, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    // Malfunction glitch: occasional flicker + jitter
    const glitch = () => {
      if (!scene.sys.isActive()) return;
      if (restored) return void scene.time.delayedCall(3000, glitch);
      const dx = Phaser.Math.Between(-8, 8);
      [...parts, beam].forEach((o) => o.setAlpha(0.25).setX(x + dx));
      scene.time.delayedCall(90, () => [...parts, beam].forEach((o) => o.setAlpha(1).setX(x)));
      scene.time.delayedCall(Phaser.Math.Between(1800, 4500), glitch);
    };
    scene.time.delayedCall(2000, glitch);
  }
  if (animate) scene.tweens.add({ targets: whole, angle: 360, duration: 20000, repeat: -1 });
  return {
    coreY: ey,
    setRestored(on: boolean) {
      restored = on;
      outer.setVisible(!on);
      whole.setVisible(on);
      core.setTint(on ? 0x5dffb0 : 0xff5e7a);
      beam.setTint(on ? 0x5dffb0 : 0xffffff);
    },
  };
}

export function makeMissionBoard(scene: Phaser.Scene, x: number, y: number, animate: boolean) {
  baked(scene, "board-base", [-132, -64, 264, 86], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 4, 260, 30);
    g.fillStyle(0x2c3a80, 1).fillRect(-110, -60, 10, 60).fillRect(100, -60, 10, 60);
    g.fillStyle(0x3b4da0, 1).fillRect(-125, -6, 250, 10);
  }, x, y).setDepth(y);
  const panel = baked(scene, "board-panel", [-124, -204, 248, 148], (g) => {
    g.fillStyle(0x5ef2ff, 0.12).fillRect(-120, -200, 240, 140);
    g.lineStyle(2, 0x5ef2ff, 0.9).strokeRect(-120, -200, 240, 140);
    g.fillStyle(0x5ef2ff, 0.9).fillRect(-120, -200, 240, 26);
    for (const [lx, ly, lw] of [[-104, -160, 150], [-104, -140, 110], [-104, -118, 170], [-104, -98, 90], [-104, -80, 130]]) g.fillStyle(0xa78bfa, 0.75).fillRect(lx, ly, lw, 7);
    g.fillStyle(0xffc857, 1).fillCircle(92, -110, 10);
  }, x, y).setDepth(y + 1);
  addLabel(scene, x, y - 179, "MISSION BOARD", { size: 13, color: "#05071a", depth: y + 2 });
  if (animate) scene.tweens.add({ targets: panel, alpha: 0.75, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
}

export function makeGate(scene: Phaser.Scene, x: number, y: number, animate: boolean) {
  baked(scene, "gate-frame", [-164, -336, 328, 364], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 4, 320, 40);
    g.fillStyle(0x222b63, 1).fillRect(-140, -210, 44, 210).fillRect(96, -210, 44, 210);
    g.fillStyle(0x2f3a80, 1).fillRect(-150, -226, 64, 20).fillRect(86, -226, 64, 20);
    g.lineStyle(26, 0x222b63, 1);
    g.beginPath();
    g.arc(0, -200, 118, Math.PI, 0);
    g.strokePath();
    g.lineStyle(3, 0xa78bfa, 0.9);
    g.beginPath();
    g.arc(0, -200, 105, Math.PI, 0);
    g.strokePath();
    g.fillStyle(0xa78bfa, 0.9).fillRect(-128, -180, 20, 6).fillRect(108, -180, 20, 6);
  }, x, y).setDepth(y);

  const py = y - 130;
  const fill = scene.add.ellipse(x, py, 186, 230, 0x5b3fb8, 0.35).setDepth(y - 1);
  const ring1 = baked(scene, "gate-ring1", [-74, -74, 148, 148], (g) => {
    g.lineStyle(3, 0xa78bfa, 0.8);
    arcs(g, 70, Array.from({ length: 5 }, (_, i) => [i * 72, i * 72 + 40] as [number, number]));
  }, x, py).setDepth(y - 0.5);
  const ring2 = baked(scene, "gate-ring2", [-48, -48, 96, 96], (g) => {
    g.lineStyle(2, 0x5ef2ff, 0.7);
    arcs(g, 44, [[0, 70], [120, 190], [240, 310]]);
  }, x, py).setDepth(y - 0.5);
  addLabel(scene, x, y - 232, "WORLD GATE", { size: 15, color: "#a78bfa", depth: y + 1 });
  if (animate) {
    scene.tweens.add({ targets: ring1, angle: 360, duration: 8000, repeat: -1 });
    scene.tweens.add({ targets: ring2, angle: -360, duration: 5000, repeat: -1 });
    scene.tweens.add({ targets: fill, alpha: 0.5, duration: 1800, yoyo: true, repeat: -1 });
  }
  return { fill };
}

export function makeShard(scene: Phaser.Scene, x: number, y: number) {
  const c = scene.add.container(x, y).setDepth(y);
  const shadow = scene.add.ellipse(0, 6, 26, 8, 0x000000, 0.35);
  const glow = scene.add.image(0, -26, "dot").setScale(4).setTint(0x5dffb0).setAlpha(0.6).setBlendMode(Phaser.BlendModes.ADD);
  const V = (px: number, py: number) => new Phaser.Math.Vector2(px, py);
  const gem = baked(scene, "shard-gem", [-14, -18, 28, 36], (g) => {
    const pts = [V(0, -16), V(11, 0), V(0, 16), V(-11, 0)];
    g.fillStyle(0x5dffb0, 1).fillPoints(pts, true);
    g.fillStyle(0xffffff, 0.7).fillPoints([V(0, -16), V(4, -2), V(-4, -2)], true);
    g.lineStyle(2, OUTLINE, 0.8).strokePoints(pts, true);
  }, 0, -26);
  c.add([shadow, glow, gem]);
  scene.tweens.add({ targets: gem, scaleX: { from: 1, to: 0.25 }, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  scene.tweens.add({ targets: [gem, glow], y: "-=8", duration: 1300, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  return c;
}

export function makeQuestMarker(scene: Phaser.Scene, x: number, y: number) {
  const c = scene.add.container(x, y).setDepth(5000);
  const bg = baked(scene, "marker", [-16, -16, 32, 32], (g) => {
    g.fillStyle(0xffc857, 1).fillCircle(0, 0, 13);
    g.lineStyle(3, OUTLINE, 1).strokeCircle(0, 0, 13);
  }, 0, 0);
  const t = scene.add.text(0, 1, "!", { fontFamily: displayFont(), fontSize: "20px", fontStyle: "bold", color: "#05071a", resolution: 2 }).setOrigin(0.5);
  c.add([bg, t]);
  scene.tweens.add({ targets: c, y: y - 8, duration: 600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  c.setVisible(false);
  return c;
}
