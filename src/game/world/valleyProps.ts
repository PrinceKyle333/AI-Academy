import Phaser from "phaser";
import { OUTLINE, addLabel, baked } from "./props";

/** Prediction Valley props: farmland at golden hour. Drawn once and baked to textures (see props.ts). */

type G = Phaser.GameObjects.Graphics;

const CROP = {
  wheat: { soil: 0x3a2c1a, row: 0xc9a23a, tip: 0xffd166 },
  greens: { soil: 0x2e2616, row: 0x3f8a3a, tip: 0x7fd66a },
  sunflower: { soil: 0x33291a, row: 0x4a7a2a, tip: 0xffc857 },
  pumpkin: { soil: 0x30261a, row: 0x3f6a2a, tip: 0xff9f43 },
};

export function drawValleyGround(
  g: G,
  w: number,
  h: number,
  o: { river: { y: number; h: number }; bridge: { x: number; w: number }; fields: { x: number; y: number; w: number; h: number; crop: keyof typeof CROP }[] },
) {
  // Soft hills
  g.fillStyle(0x222c1c, 0.8).fillEllipse(260, 1000, 700, 520).fillEllipse(2140, 980, 700, 480);
  g.fillStyle(0x1a2215, 0.7).fillEllipse(1200, 240, 2600, 420);

  // Fields with crop rows
  for (const f of o.fields) {
    const c = CROP[f.crop];
    g.fillStyle(c.soil, 1).fillRect(f.x, f.y, f.w, f.h);
    for (let y = f.y + 14; y < f.y + f.h - 6; y += 22) {
      g.fillStyle(c.row, 1).fillRect(f.x + 10, y, f.w - 20, 9);
      for (let x = f.x + 18; x < f.x + f.w - 14; x += f.crop === "pumpkin" ? 46 : 26) {
        if (f.crop === "pumpkin") g.fillStyle(c.tip, 1).fillCircle(x, y + 4, 7);
        else if (f.crop === "sunflower") g.fillStyle(c.tip, 1).fillCircle(x, y + 2, 5).fillStyle(0x5a3a1a, 1).fillCircle(x, y + 2, 2);
        else g.fillStyle(c.tip, 0.9).fillRect(x, y - 3, 3, 6);
      }
    }
    g.lineStyle(2, 0x5a4a2a, 0.8).strokeRect(f.x, f.y, f.w, f.h);
  }

  // Dirt paths: gate -> bridge -> barn, and west <-> east
  const dirt = (x: number, y: number, pw: number, ph: number) => {
    g.fillStyle(0x4a3826, 1).fillRect(x, y, pw, ph);
    g.fillStyle(0x5c4630, 1).fillRect(x + 6, y + 6, pw - 12, ph - 12);
  };
  dirt(1150, 160, 100, h - 160);
  dirt(300, 1060, 1800, 80);
  g.fillStyle(0x6e5838, 0.6);
  for (let i = 0; i < 160; i++) {
    const t = (i * 97) % 1000;
    g.fillCircle(1160 + ((i * 37) % 80), 170 + (t / 1000) * (h - 180), 1.6);
  }

  // River with a gentle wave and a plank bridge
  const { y: ry, h: rh } = o.river;
  g.fillStyle(0x1a3f5c, 1).fillRect(0, ry - rh / 2 - 6, w, rh + 12);
  g.fillStyle(0x225a80, 1).fillRect(0, ry - rh / 2, w, rh);
  g.lineStyle(2, 0x5ef2ff, 0.35);
  for (let x = 0; x < w; x += 90) {
    g.beginPath();
    g.arc(x + 30, ry - 12 + ((x / 90) % 2) * 22, 16, Math.PI * 1.15, Math.PI * 1.85);
    g.strokePath();
  }
  const bx = o.bridge.x - o.bridge.w / 2;
  g.fillStyle(0x000000, 0.35).fillRect(bx + 6, ry - rh / 2 - 10, o.bridge.w, rh + 24);
  g.fillStyle(0x6b4a2c, 1).fillRect(bx, ry - rh / 2 - 16, o.bridge.w, rh + 32);
  g.lineStyle(2, 0x4a3018, 1);
  for (let y = ry - rh / 2 - 16; y < ry + rh / 2 + 16; y += 12) g.lineBetween(bx, y, bx + o.bridge.w, y);
  g.fillStyle(0x8a6238, 1).fillRect(bx - 6, ry - rh / 2 - 20, 8, rh + 40).fillRect(bx + o.bridge.w - 2, ry - rh / 2 - 20, 8, rh + 40);

  // Border
  g.fillStyle(0x05071a, 0.85).fillRect(0, 0, w, 50).fillRect(0, h - 30, w, 30).fillRect(0, 0, 30, h).fillRect(w - 30, 0, 30, h);
}

export function makeWindmill(scene: Phaser.Scene, x: number, y: number, i: number, animate: boolean) {
  baked(scene, "windmill-tower", [-50, -200, 100, 210], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 4, 96, 24);
    g.fillStyle(0xd9cdb0, 1).fillTriangle(-36, 0, 36, 0, 0, -190);
    g.fillStyle(0xb8a98a, 1).fillTriangle(0, 0, 36, 0, 0, -190);
    g.fillStyle(0x6b4a2c, 1).fillRect(-12, -36, 24, 36);
    g.lineStyle(2, OUTLINE, 0.8).strokeTriangle(-36, 0, 36, 0, 0, -190);
    g.fillStyle(0x8a3a2a, 1).fillCircle(0, -178, 14);
  }, x, y).setDepth(y);
  const blades = baked(scene, "windmill-blades", [-90, -90, 180, 180], (g) => {
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const px = (u: number, v: number) => [u * c - v * s, u * s + v * c] as const;
      const pts = [px(10, -4), px(86, -14), px(86, 14), px(10, 4)];
      g.fillStyle(0xe8dcc0, 0.95).fillPoints(pts.map(([a1, b1]) => new Phaser.Math.Vector2(a1, b1)), true);
      g.lineStyle(1.5, 0x6b4a2c, 0.9).strokePoints(pts.map(([a1, b1]) => new Phaser.Math.Vector2(a1, b1)), true);
    }
    g.fillStyle(0x6b4a2c, 1).fillCircle(0, 0, 9);
  }, x, y - 178).setDepth(y + 1);
  if (animate) scene.tweens.add({ targets: blades, angle: 360, duration: 7000 + i * 1500, repeat: -1 });
}

const FRUIT = [0xff5e7a, 0xb8e05a, 0xa78bfa];
export function makeFruitTree(scene: Phaser.Scene, x: number, y: number, kind: number, animate: boolean) {
  baked(scene, "fruit-trunk", [-30, -40, 60, 48], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 2, 56, 16);
    g.fillStyle(0x5a3a22, 1).fillRect(-5, -36, 10, 38);
  }, x, y).setDepth(y);
  const canopy = baked(scene, `fruit-canopy-${kind}`, [-42, -104, 84, 76], (g) => {
    g.lineStyle(3, OUTLINE, 0.6).strokeCircle(0, -66, 34);
    g.fillStyle(0x2f6a2a, 1).fillCircle(0, -66, 34);
    g.fillStyle(0x4a8a3a, 1).fillCircle(-8, -74, 22);
    for (const [fx, fy] of [[-18, -60], [12, -78], [16, -54], [-4, -48], [-14, -84], [22, -68]]) g.fillStyle(FRUIT[kind], 1).fillCircle(fx, fy, 4.5);
  }, x, y).setDepth(y + 0.5);
  if (animate) scene.tweens.add({ targets: canopy, angle: { from: -1.4, to: 1.4 }, duration: 2600 + ((x * 7) % 900), yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
}

export function makeHay(scene: Phaser.Scene, x: number, y: number) {
  baked(scene, "hay-bale", [-34, -40, 68, 48], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 3, 64, 14);
    g.fillStyle(0xd9a93a, 1).fillRoundedRect(-28, -34, 56, 36, 8);
    g.lineStyle(2, 0xa8792a, 1).lineBetween(-28, -22, 28, -22).lineBetween(-28, -10, 28, -10);
    g.lineStyle(3, 0x8a3a2a, 1).lineBetween(-10, -34, -10, 2).lineBetween(10, -34, 10, 2);
  }, x, y).setDepth(y);
}

export function makeFence(scene: Phaser.Scene, x: number, y: number, w: number, key: string) {
  baked(scene, key, [0, -30, w, 36], (g) => {
    g.fillStyle(0x6b4a2c, 1);
    for (let px = 0; px <= w - 6; px += 40) g.fillRect(px, -28, 6, 30);
    g.fillRect(0, -22, w, 4).fillRect(0, -10, w, 4);
  }, x, y).setDepth(y);
}

export function makeChickenTexture(scene: Phaser.Scene) {
  if (scene.textures.exists("critter-chicken")) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0xf4efe0, 1).fillEllipse(14, 16, 20, 15).fillCircle(22, 9, 6);
  g.fillStyle(0xff5e7a, 1).fillCircle(22, 3, 2.5);
  g.fillStyle(0xffc857, 1).fillTriangle(27, 9, 32, 10, 27, 12);
  g.fillStyle(OUTLINE, 1).fillCircle(24, 8, 1.3);
  g.fillStyle(0xffc857, 1).fillRect(11, 22, 2, 4).fillRect(16, 22, 2, 4);
  g.generateTexture("critter-chicken", 34, 27);
  g.destroy();
}

/**
 * A wooden farm kiosk with a hologram screen. The Weather Station gets a spinning anemometer,
 * the Old Observatory a domed telescope behind it.
 */
export function makeValleyStation(scene: Phaser.Scene, key: "forecast" | "curve" | "cluster", x: number, y: number, color: number, label: string, animate: boolean) {
  const hex = `#${color.toString(16).padStart(6, "0")}`;
  if (key === "forecast") {
    baked(scene, "weather-mast", [-6, -300, 12, 160], (g) => g.fillStyle(0x8a7a6a, 1).fillRect(-3, -296, 6, 156), x + 130, y).setDepth(y - 1);
    const cups = baked(scene, "anemometer", [-30, -30, 60, 60], (g) => {
      g.lineStyle(3, 0xd9def5, 1);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        g.lineBetween(0, 0, Math.cos(a) * 24, Math.sin(a) * 10);
        g.fillStyle(0xffc857, 1).fillCircle(Math.cos(a) * 24, Math.sin(a) * 10, 5);
      }
    }, x + 130, y - 300).setDepth(y);
    if (animate) scene.tweens.add({ targets: cups, scaleX: { from: 1, to: -1 }, duration: 500, yoyo: true, repeat: -1 });
  }
  if (key === "curve") {
    baked(scene, "observatory", [-120, -330, 240, 200], (g) => {
      g.fillStyle(0x3a3048, 1).fillRect(-90, -200, 180, 70);
      g.fillStyle(0x4c4060, 1).fillEllipse(0, -200, 180, 140);
      g.fillStyle(0x3a3048, 1).fillRect(-90, -200, 180, 6);
      g.fillStyle(0x1a1430, 1).fillRect(-10, -268, 20, 66);
      g.lineStyle(10, 0x8a8aa8, 1).lineBetween(0, -230, 56, -300);
      g.lineStyle(2, OUTLINE, 0.8).strokeEllipse(0, -200, 180, 140);
    }, x, y).setDepth(y - 180);
  }

  baked(scene, "farm-desk", [-110, -64, 220, 72], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 4, 216, 26);
    g.fillStyle(0x6b4a2c, 1).fillRect(-100, -44, 200, 46);
    g.fillStyle(0x8a6238, 1).fillRect(-104, -54, 208, 12);
    g.lineStyle(2, OUTLINE, 0.9).strokeRect(-104, -54, 208, 56);
    g.lineStyle(2, 0x4a3018, 1);
    for (let i = 1; i < 5; i++) g.lineBetween(-100, -44 + i * 9, 100, -44 + i * 9);
  }, x, y).setDepth(y);

  const screen = baked(scene, `farm-screen-${key}`, [-104, -206, 208, 150], (g) => {
    g.fillStyle(color, 0.12).fillRect(-100, -200, 200, 130);
    g.lineStyle(2, color, 0.9).strokeRect(-100, -200, 200, 130);
    g.fillStyle(0x6b4a2c, 1).fillRect(-4, -70, 8, 14);
    if (key === "forecast") {
      g.fillStyle(0xffc857, 1).fillCircle(-56, -160, 18);
      g.fillStyle(0xe8ecff, 0.9).fillCircle(-40, -150, 12).fillCircle(-26, -154, 15).fillCircle(-12, -148, 11);
      const bars = [34, 52, 44, 70, 62];
      bars.forEach((bh, i) => g.fillStyle(color, 0.9).fillRect(10 + i * 16, -84 - bh, 11, bh));
    } else if (key === "curve") {
      g.lineStyle(1, color, 0.3).lineBetween(-84, -84, 84, -84).lineBetween(-84, -84, -84, -188);
      const pts: [number, number][] = [[-74, -92], [-54, -96], [-34, -110], [-14, -140], [6, -160], [26, -170], [46, -176], [66, -178]];
      pts.forEach(([px, py], i) => g.fillStyle(0xe8ecff, 0.9).fillCircle(px, py + (i % 2 ? 6 : -6), 3.5));
      g.lineStyle(3, color, 1);
      g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        const px = -80 + t * 160;
        const py = -90 - 90 / (1 + Math.exp(-(t - 0.45) * 10));
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.strokePath();
    } else {
      const groups: [number, number, number][] = [[-50, -160, 0xff5e7a], [40, -168, 0xb8e05a], [-4, -100, 0xa78bfa]];
      for (const [cx, cy, c] of groups) {
        for (let k = 0; k < 6; k++) g.fillStyle(c, 1).fillCircle(cx + Math.cos(k * 1.7) * 18, cy + Math.sin(k * 2.3) * 12, 5);
        g.lineStyle(1.5, 0xe8ecff, 0.5).strokeCircle(cx, cy, 28);
      }
    }
  }, x, y).setDepth(y + 1);
  addLabel(scene, x, y - 212, label, { size: 13, color: hex, bg: 0x0a0f2c, alpha: 0.9, depth: y + 2 });
  if (animate) scene.tweens.add({ targets: screen, alpha: 0.72, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

  const check = addLabel(scene, x + 92, y - 194, "✓", { size: 20, color: "#5dffb0", depth: y + 3 }).setVisible(false);
  return { setDone: (done: boolean) => check.setVisible(done) };
}

/** The Forecast Beacon: a lighthouse for the fields. Three lenses light up, then a beam sweeps the valley. */
export function makeBeacon(scene: Phaser.Scene, x: number, y: number, animate: boolean) {
  baked(scene, "beacon-tower", [-70, -300, 140, 320], (g) => {
    g.fillStyle(0x000000, 0.35).fillEllipse(0, 6, 136, 40);
    g.fillStyle(0x5a4a3a, 1).fillEllipse(0, 0, 120, 40);
    g.fillStyle(0xd9cdb0, 1).fillTriangle(-34, -6, 34, -6, 0, -250);
    g.fillStyle(0xb8a98a, 1).fillTriangle(0, -6, 34, -6, 0, -250);
    g.fillStyle(0x8a3a2a, 1).fillRect(-30, -80, 60, 14).fillRect(-22, -160, 44, 12);
    g.lineStyle(2, OUTLINE, 0.8).strokeTriangle(-34, -6, 34, -6, 0, -250);
    g.fillStyle(0x3a3048, 1).fillRect(-26, -290, 52, 46);
    g.fillStyle(0x8a3a2a, 1).fillTriangle(-32, -290, 32, -290, 0, -318);
  }, x, y).setDepth(y);
  const colors = [0xffc857, 0xff9f43, 0x5dffb0];
  const lenses = colors.map((c, i) => scene.add.circle(x - 16 + i * 16, y - 268, 6, 0x2a2438).setStrokeStyle(2, OUTLINE).setDepth(y + 1));
  const glow = scene.add.image(x, y - 268, "dot").setScale(5).setTint(0xffc857).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setDepth(y + 2);
  const beam = baked(scene, "beacon-beam", [0, -60, 520, 120], (g) => {
    g.fillStyle(0xffe9a8, 0.1).fillTriangle(0, 0, 520, -60, 520, 60);
    g.fillStyle(0xffe9a8, 0.08).fillTriangle(0, 0, 400, -26, 400, 26);
  }, x, y - 268).setDepth(4650).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
  if (animate) scene.tweens.add({ targets: beam, angle: 360, duration: 9000, repeat: -1 });
  addLabel(scene, x, y + 30, "FORECAST BEACON", { size: 13, color: "#ffc857", bg: 0x0a0f2c, alpha: 0.9, depth: y + 3 });
  return {
    setPower(done: boolean[]) {
      done.forEach((d, i) => lenses[i].setFillStyle(d ? colors[i] : 0x2a2438));
      const n = done.filter(Boolean).length;
      glow.setAlpha(n * 0.25);
      beam.setVisible(n === 3);
    },
    lampY: y - 268,
  };
}
