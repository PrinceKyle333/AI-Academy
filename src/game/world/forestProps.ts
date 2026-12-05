import Phaser from "phaser";
import { OUTLINE, addLabel, baked } from "./props";

/** Data Forest props. Same rule as props.ts: draw once, bake to a texture, render as images. */

type G = Phaser.GameObjects.Graphics;
const V = (x: number, y: number) => new Phaser.Math.Vector2(x, y);

/* ---------------- Ground ---------------- */

export function drawDirtPath(g: G, x: number, y: number, w: number, h: number) {
  g.fillStyle(0x1d2a22, 1).fillRoundedRect(x - w / 2 - 6, y - 6, w + 12, h + 12, 26);
  g.fillStyle(0x2c3b2c, 1).fillRoundedRect(x - w / 2, y, w, h, 22);
  // pebbles
  const horizontal = w > h;
  const n = Math.floor((horizontal ? w : h) / 38);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const px = horizontal ? x - w / 2 + t * w : x + (((i * 37) % 60) - 30) * (w / 140);
    const py = horizontal ? y + h / 2 + (((i * 53) % 50) - 25) * (h / 120) : y + t * h;
    g.fillStyle(0x3d5040, 1).fillEllipse(px, py, 9, 6);
  }
}

export function drawStream(g: G, worldW: number, y: number, h: number) {
  g.fillStyle(0x0b1a1e, 1).fillRect(0, y - 8, worldW, h + 16); // banks
  g.fillStyle(0x0f3a4a, 1).fillRect(0, y, worldW, h);
  g.fillStyle(0x15526a, 1).fillRect(0, y + 10, worldW, h - 20);
  // bank stones
  for (let x = 20; x < worldW; x += 46) {
    g.fillStyle(0x24332c, 1).fillEllipse(x + ((x * 7) % 20), y - 6, 26, 12);
    g.fillStyle(0x24332c, 1).fillEllipse(x + ((x * 13) % 24), y + h + 6, 24, 11);
  }
}

export function drawBridge(g: G, x: number, y: number, w: number, h: number) {
  g.fillStyle(0x000000, 0.35).fillRect(x - w / 2 + 6, y - 14, w, h + 34);
  g.fillStyle(0x4a3628, 1).fillRect(x - w / 2, y - 18, w, h + 36);
  g.lineStyle(2, 0x2e2018, 1);
  for (let py = y - 18; py < y + h + 18; py += 14) g.lineBetween(x - w / 2, py, x + w / 2, py);
  g.fillStyle(0x6b4e38, 1).fillRect(x - w / 2 - 8, y - 24, 10, h + 48).fillRect(x + w / 2 - 2, y - 24, 10, h + 48);
  g.fillStyle(0x5dffb0, 0.9).fillCircle(x - w / 2 - 3, y - 24, 4).fillCircle(x + w / 2 + 3, y - 24, 4);
  g.fillStyle(0x5dffb0, 0.9).fillCircle(x - w / 2 - 3, y + h + 24, 4).fillCircle(x + w / 2 + 3, y + h + 24, 4);
}

export function drawClearing(g: G, x: number, y: number, rx: number, ry: number) {
  g.fillStyle(0x16261f, 1).fillEllipse(x, y, rx * 2 + 20, ry * 2 + 20);
  g.fillStyle(0x1b2e24, 1).fillEllipse(x, y, rx * 2, ry * 2);
}

/* ---------------- Trees & decor ---------------- */

const FOREST_PALETTES = [
  [0x0f4a3a, 0x1f8a68, 0x5dffb0],
  [0x174236, 0x2a7a52, 0x9be564],
  [0x1b3a4a, 0x2a6c7a, 0x7de8ff],
];

/** Layered pine-ish tree. Two images: trunk (behind player when north) and canopy. */
export function makeForestTree(scene: Phaser.Scene, x: number, y: number, variant: number, animate: boolean) {
  const pi = variant % FOREST_PALETTES.length;
  const p = FOREST_PALETTES[pi];
  const scale = 0.85 + ((variant * 41) % 35) / 100;
  baked(scene, "ftree-trunk", [-34, -40, 68, 48], (g) => {
    g.fillStyle(0x000000, 0.32).fillEllipse(0, 2, 66, 18);
    g.fillStyle(0x2b1e18, 1).fillRect(-6, -36, 12, 38);
  }, x, y).setScale(scale).setDepth(y);
  const canopy = baked(scene, `ftree-canopy-${pi}`, [-50, -168, 100, 140], (g) => {
    const tiers: [number, number, number][] = [[-30, 46, 52], [-70, 38, 46], [-106, 28, 40]];
    for (const [ty, hw, th] of tiers) {
      const pts = [V(0, ty - th - 16), V(hw, ty), V(-hw, ty)];
      g.fillStyle(p[0], 1).fillPoints(pts, true);
      g.lineStyle(3, OUTLINE, 0.6).strokePoints(pts, true);
      g.fillStyle(p[1], 1).fillPoints([V(0, ty - th - 12), V(hw * 0.2, ty - 6), V(-hw * 0.8, ty - 4)], true);
    }
    g.fillStyle(p[2], 0.95).fillCircle(-12, -52, 2).fillCircle(14, -88, 1.8).fillCircle(-6, -122, 1.6).fillCircle(20, -40, 1.4);
  }, x, y);
  canopy.setScale(scale).setDepth(y + 0.5);
  if (animate) {
    scene.tweens.add({ targets: canopy, angle: { from: -1.2, to: 1.2 }, duration: 2800 + (variant % 5) * 300, yoyo: true, repeat: -1, ease: "Sine.easeInOut", delay: (variant * 173) % 1500 });
  }
}

export function makeDecor(scene: Phaser.Scene, x: number, y: number, variant: number) {
  const kind = variant % 4;
  if (kind === 0) {
    baked(scene, "decor-mushroom", [-16, -24, 32, 30], (g) => {
      g.fillStyle(0x000000, 0.3).fillEllipse(0, 2, 22, 7);
      g.fillStyle(0xd9def5, 1).fillRect(-3, -12, 6, 13);
      g.fillStyle(0xa78bfa, 1).fillEllipse(0, -13, 26, 14);
      g.fillStyle(0xffffff, 0.8).fillCircle(-5, -15, 2).fillCircle(4, -12, 1.5);
    }, x, y).setDepth(y);
    const glow = scene.add.image(x, y - 12, "dot").setScale(2.6).setTint(0xa78bfa).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD).setDepth(y + 1);
    return glow;
  }
  if (kind === 1) {
    baked(scene, "decor-bush", [-26, -26, 52, 32], (g) => {
      g.fillStyle(0x000000, 0.3).fillEllipse(0, 2, 46, 10);
      g.fillStyle(0x16503e, 1).fillCircle(-10, -10, 13).fillCircle(10, -10, 13).fillCircle(0, -16, 13);
      g.fillStyle(0x2a7a52, 1).fillCircle(-4, -18, 6);
      g.fillStyle(0xff6fb5, 1).fillCircle(8, -14, 2.2).fillCircle(-12, -8, 2.2);
    }, x, y).setDepth(y);
    return null;
  }
  if (kind === 2) {
    baked(scene, "decor-rock", [-22, -20, 44, 26], (g) => {
      g.fillStyle(0x000000, 0.3).fillEllipse(0, 2, 40, 10);
      g.fillStyle(0x3a4558, 1).fillEllipse(0, -6, 36, 22);
      g.fillStyle(0x4d5a70, 1).fillEllipse(-5, -10, 20, 10);
      g.fillStyle(0x5dffb0, 0.7).fillRect(4, -8, 8, 2).fillRect(8, -4, 2, 4);
    }, x, y).setDepth(y);
    return null;
  }
  baked(scene, "decor-flowers", [-18, -16, 36, 20], (g) => {
    g.lineStyle(2, 0x2a7a52, 1).lineBetween(-8, 0, -9, -9).lineBetween(0, 0, 1, -12).lineBetween(8, 0, 9, -8);
    g.fillStyle(0x5ef2ff, 1).fillCircle(-9, -10, 3);
    g.fillStyle(0xffc857, 1).fillCircle(1, -13, 3);
    g.fillStyle(0x5ef2ff, 1).fillCircle(9, -9, 3);
  }, x, y).setDepth(y);
  return null;
}

/* ---------------- Camp ---------------- */

export function makeTent(scene: Phaser.Scene, x: number, y: number) {
  baked(scene, "tent", [-110, -130, 220, 146], (g) => {
    g.fillStyle(0x000000, 0.32).fillEllipse(0, 4, 210, 36);
    g.fillStyle(0x3d8bff, 1).fillPoints([V(-100, 0), V(0, -124), V(100, 0)], true);
    g.fillStyle(0x2a5fbf, 1).fillPoints([V(0, -124), V(100, 0), V(30, 0)], true);
    g.fillStyle(OUTLINE, 1).fillPoints([V(-26, 0), V(0, -64), V(26, 0)], true);
    g.fillStyle(0xffc857, 0.4).fillPoints([V(-18, 0), V(0, -52), V(18, 0)], true);
    g.lineStyle(3, OUTLINE, 0.8).strokePoints([V(-100, 0), V(0, -124), V(100, 0)], true);
    g.lineStyle(2, 0xd9def5, 0.8).lineBetween(0, -124, -132, 6).lineBetween(0, -124, 132, 6);
  }, x, y).setDepth(y);
  addLabel(scene, x, y - 136, "FIELD CAMP", { size: 13, color: "#9be564", bg: 0x0a0f2c, alpha: 0.85, depth: y + 1 });
}

export function makeLantern(scene: Phaser.Scene, x: number, y: number, animate: boolean) {
  baked(scene, "lantern", [-12, -66, 24, 72], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 2, 18, 6);
    g.fillStyle(0x4a3628, 1).fillRect(-2, -54, 4, 56);
    g.fillStyle(0x4a3628, 1).fillRect(-2, -56, 14, 3);
    g.fillStyle(0xffc857, 1).fillRoundedRect(6, -54, 10, 14, 3);
  }, x, y).setDepth(y);
  const glow = scene.add.image(x + 11, y - 47, "dot").setScale(4).setTint(0xffc857).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD).setDepth(y + 1);
  if (animate) scene.tweens.add({ targets: glow, alpha: 0.3, scale: 3.4, duration: 900 + Math.random() * 500, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
}

export function makeCampfire(scene: Phaser.Scene, x: number, y: number, animate: boolean) {
  baked(scene, "campfire", [-26, -14, 52, 24], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 2, 50, 14);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      g.fillStyle(0x3a4558, 1).fillEllipse(Math.cos(a) * 18, Math.sin(a) * 6 - 2, 10, 7);
    }
    g.lineStyle(4, 0x4a3628, 1).lineBetween(-10, 0, 10, -6).lineBetween(-10, -6, 10, 0);
  }, x, y).setDepth(y);
  const flame = scene.add.image(x, y - 10, "dot").setScale(2.4, 3).setTint(0xff7a59).setBlendMode(Phaser.BlendModes.ADD).setDepth(y + 1);
  const core = scene.add.image(x, y - 8, "dot").setScale(1.4, 1.8).setTint(0xffc857).setBlendMode(Phaser.BlendModes.ADD).setDepth(y + 2);
  const pool = scene.add.image(x, y, "dot").setScale(9, 4).setTint(0xff7a59).setAlpha(0.18).setBlendMode(Phaser.BlendModes.ADD).setDepth(2);
  if (animate) {
    scene.tweens.add({ targets: [flame, core], scaleY: "+=0.6", duration: 180, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    scene.tweens.add({ targets: pool, alpha: 0.1, duration: 400, yoyo: true, repeat: -1 });
    scene.add.particles(x, y - 14, "dot", {
      speedY: { min: -60, max: -30 }, speedX: { min: -10, max: 10 }, lifespan: 900, scale: { start: 0.3, end: 0 }, tint: [0xffc857, 0xff7a59], frequency: 120, blendMode: Phaser.BlendModes.ADD,
    }).setDepth(y + 3);
  }
}

export function makeLabelTable(scene: Phaser.Scene, x: number, y: number, animate: boolean) {
  baked(scene, "label-table", [-90, -96, 180, 106], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 4, 176, 24);
    g.fillStyle(0x4a3628, 1).fillRect(-74, -40, 8, 42).fillRect(66, -40, 8, 42);
    g.fillStyle(0x6b4e38, 1).fillRect(-84, -48, 168, 12);
    g.fillStyle(0x8a6648, 1).fillRect(-84, -52, 168, 5);
    // photo stacks & bins
    const cols = [0x5ef2ff, 0xff6fb5, 0xffc857];
    cols.forEach((c, i) => {
      g.fillStyle(0x10173f, 1).fillRect(-66 + i * 46, -72, 36, 22);
      g.lineStyle(2, c, 1).strokeRect(-66 + i * 46, -72, 36, 22);
    });
    g.fillStyle(0xd9def5, 1).fillRect(70, -66, 10, 14);
    g.fillStyle(0x2c3a80, 1).fillRect(-30, -94, 60, 22);
    g.lineStyle(2, 0x5ef2ff, 0.9).strokeRect(-30, -94, 60, 22);
  }, x, y).setDepth(y);
  addLabel(scene, x, y - 104, "LABELING TABLE", { size: 12, color: "#5ef2ff", bg: 0x0a0f2c, alpha: 0.85, depth: y + 1 });
  const screen = scene.add.image(x, y - 83, "dot").setScale(3.8, 1.4).setTint(0x5ef2ff).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD).setDepth(y + 1);
  if (animate) scene.tweens.add({ targets: screen, alpha: 0.15, duration: 1100, yoyo: true, repeat: -1 });
}

/* ---------------- Camera traps ---------------- */

export function makeCameraTrap(scene: Phaser.Scene, x: number, y: number, label: string) {
  baked(scene, "camera-trap", [-22, -76, 44, 82], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 2, 30, 9);
    g.fillStyle(0x4a3628, 1).fillRect(-3, -50, 6, 52);
    g.fillStyle(0x2c4a3a, 1).fillRoundedRect(-17, -72, 34, 28, 5);
    g.lineStyle(2, OUTLINE, 0.9).strokeRoundedRect(-17, -72, 34, 28, 5);
    g.fillStyle(OUTLINE, 1).fillCircle(-3, -58, 8);
    g.fillStyle(0x5ef2ff, 0.7).fillCircle(-3, -58, 4);
    g.fillStyle(0xffffff, 0.8).fillCircle(-5, -60, 1.5);
  }, x, y).setDepth(y);
  const led = scene.add.image(x + 10, y - 66, "dot").setScale(0.7).setTint(0x5dffb0).setBlendMode(Phaser.BlendModes.ADD).setDepth(y + 1);
  const halo = scene.add.image(x, y - 58, "dot").setScale(4).setTint(0x5dffb0).setAlpha(0.25).setBlendMode(Phaser.BlendModes.ADD).setDepth(y - 1);
  const tag = addLabel(scene, x, y - 82, label, { size: 11, color: "#9be564", bg: 0x0a0f2c, alpha: 0.7, depth: y + 2 });
  const blink = scene.tweens.add({ targets: [led, halo], alpha: 0.1, duration: 500, yoyo: true, repeat: -1, ease: "Stepped" });
  return {
    setCollected(done: boolean) {
      if (done) blink.pause();
      else blink.resume();
      led.setTint(done ? 0x5ef2ff : 0x5dffb0).setAlpha(done ? 0.9 : 1);
      halo.setVisible(!done);
      tag.setText(done ? `${label} ✓` : label).setColor(done ? "#8f9bd0" : "#9be564");
    },
  };
}

/* ---------------- The Great Data Tree ---------------- */

export function makeDataTree(scene: Phaser.Scene, x: number, y: number, animate: boolean) {
  baked(scene, "data-tree-trunk", [-150, -210, 300, 240], (g) => {
    g.fillStyle(0x000000, 0.35).fillEllipse(0, 6, 290, 60);
    // roots
    g.fillStyle(0x3a2a22, 1);
    g.fillPoints([V(-40, -40), V(-130, 10), V(-100, 14), V(-20, -10)], true);
    g.fillPoints([V(40, -40), V(130, 8), V(96, 14), V(20, -10)], true);
    g.fillPoints([V(-10, -20), V(-50, 22), V(-20, 22), V(4, -6)], true);
    g.fillPoints([V(10, -20), V(56, 20), V(28, 22), V(-4, -6)], true);
    // trunk
    g.fillStyle(0x3a2a22, 1).fillPoints([V(-46, 0), V(-30, -200), V(30, -200), V(46, 0)], true);
    g.fillStyle(0x4d382c, 1).fillPoints([V(-30, 0), V(-18, -200), V(4, -200), V(-6, 0)], true);
    g.lineStyle(3, OUTLINE, 0.7).strokePoints([V(-46, 0), V(-30, -200), V(30, -200), V(46, 0)], true);
    // circuit veins
    g.lineStyle(3, 0x5dffb0, 0.85);
    g.lineBetween(-8, -10, -8, -90).lineBetween(-8, -90, 10, -110).lineBetween(10, -110, 10, -190);
    g.lineBetween(22, -20, 22, -60).lineBetween(22, -60, 6, -76);
    g.fillStyle(0x5dffb0, 1).fillCircle(-8, -90, 4).fillCircle(10, -110, 4).fillCircle(22, -60, 4);
    // upload console in front
    g.fillStyle(0x2c3a80, 1).fillRect(-34, -12, 68, 26);
    g.lineStyle(2, 0x5ef2ff, 0.9).strokeRect(-34, -12, 68, 26);
    g.fillStyle(0x5ef2ff, 0.5).fillRect(-26, -6, 52, 12);
  }, x, y).setDepth(y);

  const canopyY = y - 250;
  const canopy = baked(scene, "data-tree-canopy", [-230, -170, 460, 300], (g) => {
    const blobs: [number, number, number][] = [[0, -20, 130], [-120, 20, 95], [120, 20, 95], [-70, -90, 80], [80, -90, 80], [0, 70, 100]];
    g.lineStyle(4, OUTLINE, 0.7);
    for (const [bx, by, r] of blobs) g.strokeCircle(bx, by, r);
    for (const [bx, by, r] of blobs) g.fillStyle(0x10403a, 1).fillCircle(bx, by, r);
    for (const [bx, by, r] of blobs) g.fillStyle(0x17604e, 1).fillCircle(bx - r * 0.2, by - r * 0.2, r * 0.7);
    // circuit traces across the leaves
    g.lineStyle(2, 0x5dffb0, 0.5);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r1 = 40;
      const r2 = 150 + (i % 3) * 25;
      const mx = Math.cos(a) * ((r1 + r2) / 2);
      g.lineBetween(Math.cos(a) * r1, Math.sin(a) * r1 * 0.7, mx, Math.sin(a) * r1 * 0.7);
      g.lineBetween(mx, Math.sin(a) * r1 * 0.7, Math.cos(a) * r2, Math.sin(a) * r2 * 0.7);
      g.fillStyle(0x5dffb0, 0.9).fillCircle(Math.cos(a) * r2, Math.sin(a) * r2 * 0.7, 4);
    }
  }, x, canopyY).setDepth(y + 1);

  // Glowing data "fruit": dim until the forest is restored
  const fruits: Phaser.GameObjects.Image[] = [];
  const spots: [number, number][] = [[-150, 10], [150, 0], [-80, -110], [90, -100], [0, -60], [-40, 60], [60, 70], [-170, 70], [180, 60]];
  for (const [fx, fy] of spots) fruits.push(scene.add.image(x + fx, canopyY + fy, "dot").setScale(1.8).setTint(0x5dffb0).setBlendMode(Phaser.BlendModes.ADD).setDepth(y + 2));
  const aura = scene.add.image(x, canopyY, "dot").setScale(34, 24).setTint(0x5dffb0).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD).setDepth(y + 0.5);
  addLabel(scene, x, y - 420, "THE GREAT DATA TREE", { size: 15, color: "#5dffb0", bg: 0x0a0f2c, alpha: 0.85, depth: y + 3 });

  let restored = false;
  if (animate) scene.tweens.add({ targets: canopy, scale: 1.015, duration: 2600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  const flicker = scene.tweens.add({ targets: fruits, alpha: { from: 0.15, to: 0.45 }, duration: 700, yoyo: true, repeat: -1, ease: "Stepped" });

  return {
    setRestored(on: boolean, celebrate = false) {
      if (on === restored) return;
      restored = on;
      flicker.stop();
      fruits.forEach((f, i) => {
        f.setAlpha(on ? 1 : 0.25).setScale(on ? 2.6 : 1.8).setTint(on ? (i % 3 === 0 ? 0xffc857 : 0x5dffb0) : 0x5dffb0);
        if (on && animate) scene.tweens.add({ targets: f, scale: 2, duration: 900 + i * 90, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      });
      if (on) {
        scene.tweens.add({ targets: aura, alpha: 0.16, duration: celebrate ? 1800 : 1, ease: "Sine.easeOut" });
        canopy.setTint(0xb8ffe0);
      }
    },
  };
}

/* ---------------- Wildlife (tiny animated critters) ---------------- */

export function makeCritterTextures(scene: Phaser.Scene) {
  if (scene.textures.exists("critter-rabbit")) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xd9def5, 1).fillEllipse(14, 18, 18, 12).fillCircle(22, 12, 6);
  g.fillStyle(0xd9def5, 1).fillEllipse(21, 4, 4, 11).fillEllipse(25, 4, 4, 11);
  g.fillStyle(0xffffff, 1).fillCircle(5, 17, 3.5);
  g.fillStyle(OUTLINE, 1).fillCircle(24, 11, 1.4);
  g.generateTexture("critter-rabbit", 32, 26);
  g.clear();
  g.fillStyle(0xff7a59, 1).fillEllipse(18, 18, 16, 10).fillCircle(25, 13, 5);
  g.fillStyle(0xff9d7a, 1).fillEllipse(8, 10, 12, 18);
  g.fillStyle(OUTLINE, 1).fillCircle(27, 12, 1.3);
  g.generateTexture("critter-squirrel", 34, 26);
  g.destroy();
}
