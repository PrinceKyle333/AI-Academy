import Phaser from "phaser";
import { OUTLINE, addLabel, baked } from "./props";

/** Neural Network Lab props: drawn once, baked to textures (see props.ts). */

type G = Phaser.GameObjects.Graphics;

export function drawBackWall(g: G, w: number, h: number) {
  g.fillStyle(0x161a44, 1).fillRect(0, 0, w, h);
  g.fillStyle(0x1d2357, 1).fillRect(0, h - 40, w, 40);
  g.fillStyle(0x2c3a80, 1).fillRect(0, h - 6, w, 6);
  // wall panels + light strips
  for (let x = 40; x < w; x += 160) {
    g.fillStyle(0x1b2050, 1).fillRect(x, 70, 130, h - 130);
    g.lineStyle(2, 0x252c66, 1).strokeRect(x, 70, 130, h - 130);
    g.fillStyle(0x5ef2ff, 0.5).fillRect(x + 10, h - 52, 110, 3);
  }
}

export function drawFloorDecor(g: G, w: number, h: number, top: number) {
  // big central circle under the core
  g.lineStyle(3, 0x2c3a80, 1).strokeCircle(w / 2, 660, 210).strokeCircle(w / 2, 660, 150);
  g.lineStyle(1, 0x2c3a80, 0.8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.lineBetween(w / 2 + Math.cos(a) * 150, 660 + Math.sin(a) * 150, w / 2 + Math.cos(a) * 210, 660 + Math.sin(a) * 210);
  }
  // walkway to the gate
  g.fillStyle(0x1a1f4d, 1).fillRect(w / 2 - 70, 880, 140, h - 880);
  g.lineStyle(2, 0x3b4da0, 1).lineBetween(w / 2 - 70, 880, w / 2 - 70, h).lineBetween(w / 2 + 70, 880, w / 2 + 70, h);
  // border
  g.fillStyle(0x05071a, 0.9).fillRect(0, h - 30, w, 30).fillRect(0, top, 30, h).fillRect(w - 30, top, 30, h);
}

export function makeServerRack(scene: Phaser.Scene, x: number, y: number, i: number, animate: boolean) {
  baked(scene, "server-rack", [-40, -120, 80, 128], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 4, 78, 18);
    g.fillStyle(0x1b2050, 1).fillRect(-34, -116, 68, 118);
    g.fillStyle(0x252c66, 1).fillRect(-34, -116, 68, 12);
    g.lineStyle(2, OUTLINE, 0.9).strokeRect(-34, -116, 68, 118);
    for (let r = 0; r < 7; r++) {
      g.fillStyle(0x10143a, 1).fillRect(-28, -98 + r * 14, 56, 10);
      g.fillStyle(0x3b4da0, 1).fillRect(-24, -95 + r * 14, 30, 4);
    }
  }, x, y).setDepth(y);
  const colors = [0x5dffb0, 0x5ef2ff, 0xffc857];
  for (let r = 0; r < 4; r++) {
    const led = scene.add.rectangle(x + 14 + (r % 2) * 7, y - 96 + r * 28, 4, 4, colors[(i + r) % 3]).setDepth(y + 1);
    if (animate) scene.tweens.add({ targets: led, alpha: 0.15, duration: 300 + ((i * 7 + r * 13) % 9) * 120, yoyo: true, repeat: -1, ease: "Stepped" });
  }
}

export function makePlant(scene: Phaser.Scene, x: number, y: number) {
  baked(scene, "lab-plant", [-22, -64, 44, 70], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 3, 36, 10);
    g.fillStyle(0xe8ecff, 1).fillRect(-14, -24, 28, 26);
    g.fillStyle(0x5ef2ff, 1).fillRect(-14, -24, 28, 4);
    g.fillStyle(0x1f8a68, 1).fillEllipse(-8, -40, 14, 30).fillEllipse(8, -42, 14, 32).fillEllipse(0, -50, 14, 28);
    g.fillStyle(0x5dffb0, 1).fillEllipse(-3, -48, 4, 14);
  }, x, y).setDepth(y);
}

/** A lab station: a desk with a big hologram screen. Its motif shows what the station does. */
export function makeStation(scene: Phaser.Scene, key: "vision" | "regress" | "forge", x: number, y: number, color: number, label: string, animate: boolean) {
  baked(scene, "station-desk", [-110, -64, 220, 72], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 4, 216, 26);
    g.fillStyle(0x1d2357, 1).fillRect(-100, -44, 200, 46);
    g.fillStyle(0x2c3a80, 1).fillRect(-104, -54, 208, 12);
    g.lineStyle(2, OUTLINE, 0.9).strokeRect(-104, -54, 208, 56);
    g.fillStyle(0x10143a, 1).fillRect(-60, -50, 120, 6);
    for (let i = 0; i < 6; i++) g.fillStyle(0x3b4da0, 1).fillRect(-54 + i * 20, -36, 12, 6);
  }, x, y).setDepth(y);

  const screen = baked(scene, `station-screen-${key}`, [-104, -206, 208, 150], (g) => {
    g.fillStyle(color, 0.12).fillRect(-100, -200, 200, 130);
    g.lineStyle(2, color, 0.9).strokeRect(-100, -200, 200, 130);
    g.fillStyle(0x2c3a80, 1).fillRect(-4, -70, 8, 14);
    if (key === "vision") {
      // pixel grid with a shape lit up
      for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) {
        const on = Math.hypot(c - 4, r - 3) < 2.6 && Math.hypot(c - 4, r - 3) > 1.2;
        g.fillStyle(color, on ? 0.9 : 0.15).fillRect(-86 + c * 19, -190 + r * 16, 15, 12);
      }
    } else if (key === "regress") {
      g.lineStyle(1, color, 0.3).lineBetween(-84, -84, 84, -84).lineBetween(-84, -84, -84, -188);
      const pts: [number, number][] = [[-70, -96], [-52, -108], [-36, -104], [-18, -126], [0, -122], [18, -142], [36, -140], [54, -160], [70, -170]];
      for (const [px, py] of pts) g.fillStyle(0xe8ecff, 0.9).fillCircle(px, py, 3.5);
      g.lineStyle(3, color, 1).lineBetween(-80, -92, 80, -178);
    } else {
      const cols = [[-70, [-170, -135, -100]], [0, [-185, -155, -125, -95]], [70, [-150, -120]]] as const;
      g.lineStyle(1, color, 0.5);
      for (let i = 0; i < cols.length - 1; i++) for (const a of cols[i][1]) for (const b of cols[i + 1][1]) g.lineBetween(cols[i][0], a, cols[i + 1][0], b);
      for (const [cx, ys] of cols) for (const cy of ys) g.fillStyle(color, 1).fillCircle(cx, cy, 7);
    }
  }, x, y).setDepth(y + 1);
  addLabel(scene, x, y - 212, label, { size: 13, color: `#${color.toString(16).padStart(6, "0")}`, bg: 0x0a0f2c, alpha: 0.9, depth: y + 2 });
  if (animate) scene.tweens.add({ targets: screen, alpha: 0.7, duration: 1300, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

  const check = addLabel(scene, x + 92, y - 194, "✓", { size: 20, color: "#5dffb0", depth: y + 3 }).setVisible(false);
  return { setDone: (done: boolean) => check.setVisible(done) };
}

/** The Neural Core: a big hologram network that powers up with every station you complete. */
export function makeNeuralCore(scene: Phaser.Scene, x: number, y: number, animate: boolean) {
  baked(scene, "core-base", [-110, -40, 220, 80], (g) => {
    g.fillStyle(0x000000, 0.35).fillEllipse(0, 10, 216, 60);
    g.fillStyle(0x1d2357, 1).fillEllipse(0, 0, 196, 64);
    g.fillStyle(0x2c3a80, 1).fillEllipse(0, -8, 160, 46);
    g.lineStyle(3, 0xa78bfa, 0.8).strokeEllipse(0, -8, 124, 32);
  }, x, y).setDepth(y);

  const cy = y - 190;
  const layers = [[-90, 3], [-30, 4], [30, 4], [90, 2]] as const;
  const nodes: { x: number; y: number }[][] = layers.map(([lx, n]) => Array.from({ length: n }, (_, j) => ({ x: x + lx, y: cy + (j - (n - 1) / 2) * 44 })));
  const edges = scene.add.graphics().setDepth(y + 1);
  const drawEdges = (alpha: number) => {
    edges.clear();
    for (let i = 0; i < nodes.length - 1; i++) for (const a of nodes[i]) for (const b of nodes[i + 1]) edges.lineStyle(2, 0xa78bfa, alpha).lineBetween(a.x, a.y, b.x, b.y);
  };
  drawEdges(0.15);
  const dots = nodes.flat().map((n) => scene.add.image(n.x, n.y, "dot").setScale(1.6).setTint(0x8f9bd0).setAlpha(0.4).setBlendMode(Phaser.BlendModes.ADD).setDepth(y + 2));
  const beam = baked(scene, "core-beam", [-70, -260, 140, 256], (g) => {
    g.fillStyle(0xa78bfa, 0.07).fillTriangle(-66, -6, 66, -6, 0, -258);
  }, x, y).setDepth(y + 0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.3);

  // Pulses travel along random edges once the core has power
  let power = 0;
  const pulse = scene.add.image(0, 0, "dot").setScale(1.2).setTint(0x5ef2ff).setBlendMode(Phaser.BlendModes.ADD).setDepth(y + 3).setVisible(false);
  const firePulse = () => {
    if (!scene.sys.isActive()) return;
    if (power > 0 && animate) {
      const i = Phaser.Math.Between(0, nodes.length - 2);
      const a = Phaser.Utils.Array.GetRandom(nodes[i]);
      const b = Phaser.Utils.Array.GetRandom(nodes[i + 1]);
      pulse.setPosition(a.x, a.y).setVisible(true);
      scene.tweens.add({ targets: pulse, x: b.x, y: b.y, duration: 380, onComplete: () => pulse.setVisible(false) });
    }
    scene.time.delayedCall(900 - power * 200, firePulse);
  };
  scene.time.delayedCall(800, firePulse);
  if (animate) scene.tweens.add({ targets: dots, y: "-=6", duration: 2000, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

  return {
    /** 0..3 completed stations. */
    setPower(p: number) {
      power = p;
      const lit = Math.round((dots.length * p) / 3);
      dots.forEach((d, i) => d.setTint(i < lit ? (p === 3 ? 0x5dffb0 : 0x5ef2ff) : 0x8f9bd0).setAlpha(i < lit ? 1 : 0.4).setScale(i < lit ? 2.2 : 1.6));
      drawEdges(0.15 + p * 0.15);
      beam.setAlpha(0.3 + p * 0.25);
    },
  };
}

/** Floor conduit from a station to the core; glows once that station is done. */
export function makeConduit(scene: Phaser.Scene, x1: number, y1: number, x2: number, y2: number, color: number) {
  const g = scene.add.graphics().setDepth(2);
  const draw = (on: boolean) => {
    g.clear();
    g.lineStyle(10, 0x10143a, 1).lineBetween(x1, y1, x2, y2);
    g.lineStyle(4, on ? color : 0x2c3a80, on ? 0.9 : 1).lineBetween(x1, y1, x2, y2);
  };
  draw(false);
  return { setOn: draw };
}
