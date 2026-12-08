import Phaser from "phaser";
import { OUTLINE, addLabel, baked } from "./props";

/** Classification City props: neon streets at night. Drawn once and baked to textures (see props.ts). */

type G = Phaser.GameObjects.Graphics;

export const CITY_PALETTES = {
  pink: { wall: 0x3a1f4e, wallDark: 0x29143a, roofColor: 0x4d2a66, roofEdge: 0xff6fb5, windowColor: 0xff8fcf },
  cyan: { wall: 0x1d2a5e, wallDark: 0x141d44, roofColor: 0x27377a, roofEdge: 0x5ef2ff, windowColor: 0x5ef2ff },
  violet: { wall: 0x2a2160, wallDark: 0x1c1645, roofColor: 0x382c80, roofEdge: 0xa78bfa, windowColor: 0xffc857 },
};

export function drawCityGround(g: G, w: number, h: number, o: { sky: number; plaza: { x: number; y: number; r: number }; av: { x: number; w: number }; ah: { y: number; h: number } }) {
  // Sidewalks
  g.fillStyle(0x15163d, 1).fillRect(o.av.x - o.av.w / 2 - 22, o.sky, o.av.w + 44, h - o.sky);
  g.fillRect(0, o.ah.y - o.ah.h / 2 - 22, w, o.ah.h + 44);
  // Roads
  g.fillStyle(0x0b0b24, 1).fillRect(0, o.ah.y - o.ah.h / 2, w, o.ah.h);
  g.fillRect(o.av.x - o.av.w / 2, o.sky, o.av.w, h - o.sky);
  // Lane markings
  g.fillStyle(0xff6fb5, 0.55);
  for (let x = 20; x < w; x += 70) if (Math.abs(x - o.av.x) > o.av.w) g.fillRect(x, o.ah.y - 2, 38, 4);
  g.fillStyle(0xffc857, 0.45);
  for (let y = o.sky + 20; y < h; y += 70) if (Math.abs(y - o.ah.y) > o.ah.h && Math.abs(y - o.plaza.y) > o.plaza.r) g.fillRect(o.av.x - 2, y, 4, 38);
  // Crosswalks
  g.fillStyle(0xe8ecff, 0.2);
  for (let i = 0; i < 7; i++) {
    g.fillRect(o.av.x - o.av.w / 2 + 8 + i * 20, o.ah.y - o.ah.h / 2 - 20, 12, 18);
    g.fillRect(o.av.x - o.av.w / 2 + 8 + i * 20, o.ah.y + o.ah.h / 2 + 2, 12, 18);
  }
  // Plaza: rings of paving with a neon trim
  const { x: px, y: py, r } = o.plaza;
  g.fillStyle(0x17183f, 1).fillCircle(px, py, r);
  g.fillStyle(0x1c1d4a, 1).fillCircle(px, py, r - 50);
  g.fillStyle(0x201f52, 1).fillCircle(px, py, r - 120);
  g.lineStyle(3, 0xff6fb5, 0.6).strokeCircle(px, py, r);
  g.lineStyle(1, 0x2c2a66, 1);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.lineBetween(px + Math.cos(a) * (r - 120), py + Math.sin(a) * (r - 120), px + Math.cos(a) * r, py + Math.sin(a) * r);
  }
  // Sorting lanes painted on the plaza floor (three classes, three colors)
  const lanes = [[-0.9, 0xff6fb5], [0, 0xffc857], [0.9, 0x5ef2ff]] as const;
  for (const [dx, c] of lanes) {
    g.lineStyle(6, c, 0.35).lineBetween(px + dx * 80, py + 40, px + dx * 220, py + r - 40);
  }
  // Border
  g.fillStyle(0x05071a, 0.9).fillRect(0, h - 30, w, 30).fillRect(0, 0, 30, h).fillRect(w - 30, 0, 30, h);
}

/** A neon skyline painted along the top edge of the map. */
export function drawSkyline(g: G, w: number, h: number) {
  g.fillStyle(0x0a0c26, 1).fillRect(0, 0, w, h);
  let x = 0;
  let i = 0;
  while (x < w) {
    const bw = 60 + ((i * 37) % 90);
    const bh = 60 + ((i * 53) % 130);
    const c = [0x15173f, 0x191b4a, 0x121436][i % 3];
    g.fillStyle(c, 1).fillRect(x, h - bh, bw - 6, bh);
    for (let wy = h - bh + 10; wy < h - 12; wy += 16) {
      for (let wx = x + 8; wx < x + bw - 16; wx += 14) {
        if ((wx * 7 + wy * 3 + i) % 5 === 0) g.fillStyle([0xff8fcf, 0x5ef2ff, 0xffc857][(wx + wy) % 3], 0.7).fillRect(wx, wy, 6, 8);
      }
    }
    x += bw;
    i++;
  }
  g.fillStyle(0xff6fb5, 0.55).fillRect(0, h - 4, w, 4);
}

export function makePlanter(scene: Phaser.Scene, x: number, y: number) {
  baked(scene, "city-planter", [-34, -46, 68, 54], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 3, 64, 14);
    g.fillStyle(0x2a1f4e, 1).fillRect(-28, -18, 56, 20);
    g.fillStyle(0xff6fb5, 1).fillRect(-28, -20, 56, 4);
    g.fillStyle(0x1f8a68, 1).fillCircle(-14, -26, 11).fillCircle(4, -30, 13).fillCircle(18, -24, 10);
    g.fillStyle(0xff8fcf, 1).fillCircle(-10, -32, 3).fillCircle(8, -38, 3).fillCircle(20, -28, 2.5).fillCircle(-2, -24, 2.5);
  }, x, y).setDepth(y);
}

export function makeFountain(scene: Phaser.Scene, x: number, y: number, animate: boolean) {
  baked(scene, "city-fountain", [-70, -36, 140, 60], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 8, 136, 40);
    g.fillStyle(0x2a2c66, 1).fillEllipse(0, 0, 124, 44);
    g.fillStyle(0x1a4f7a, 1).fillEllipse(0, -4, 104, 32);
    g.lineStyle(2, 0x5ef2ff, 0.7).strokeEllipse(0, -4, 104, 32);
    g.fillStyle(0x2a2c66, 1).fillRect(-6, -30, 12, 26);
  }, x, y).setDepth(y);
  const spray = scene.add.particles(x, y - 34, "dot", {
    lifespan: 900,
    speedY: { min: -120, max: -70 },
    speedX: { min: -30, max: 30 },
    gravityY: 260,
    scale: { start: 0.35, end: 0.1 },
    alpha: { start: 0.9, end: 0 },
    tint: [0x5ef2ff, 0xe8ecff],
    frequency: animate ? 40 : -1,
    blendMode: Phaser.BlendModes.ADD,
  });
  spray.setDepth(y + 1);
}

/**
 * A city kiosk: a desk with a hologram screen. The screen's motif shows what the kiosk classifies.
 * The Sorting Office gets a conveyor belt, the Message Tower a tall antenna.
 */
export function makeCityStation(scene: Phaser.Scene, key: "tree" | "knn" | "filter", x: number, y: number, color: number, label: string, animate: boolean) {
  const hex = `#${color.toString(16).padStart(6, "0")}`;
  if (key === "filter") {
    // Antenna tower behind the kiosk
    baked(scene, "msg-tower", [-60, -262, 120, 226], (g) => {
      g.lineStyle(5, 0x2c3a80, 1).lineBetween(-46, -40, 0, -250).lineBetween(46, -40, 0, -250);
      g.lineStyle(2, 0x3b4da0, 1);
      for (let i = 1; i < 8; i++) {
        const t = i / 8;
        const yy = -40 - t * 210;
        const hw = 46 * (1 - t);
        g.lineBetween(-hw, yy, hw, yy - 13).lineBetween(hw, yy, -hw, yy - 13);
      }
    }, x, y - 150).setDepth(y - 160);
    const tip = scene.add.image(x, y - 400, "dot").setScale(2.6).setTint(color).setBlendMode(Phaser.BlendModes.ADD).setDepth(y - 150);
    if (animate) {
      scene.tweens.add({ targets: tip, alpha: 0.2, duration: 500, yoyo: true, repeat: -1, ease: "Stepped" });
      const ring = scene.add.ellipse(x, y - 400, 20, 8).setStrokeStyle(2, color, 0.8).setDepth(y - 150);
      scene.tweens.add({ targets: ring, scaleX: 9, scaleY: 9, alpha: 0, duration: 2200, repeat: -1 });
    }
  }

  baked(scene, "city-desk", [-110, -64, 220, 72], (g) => {
    g.fillStyle(0x000000, 0.3).fillEllipse(0, 4, 216, 26);
    g.fillStyle(0x221c4e, 1).fillRect(-100, -44, 200, 46);
    g.fillStyle(0x34296e, 1).fillRect(-104, -54, 208, 12);
    g.lineStyle(2, OUTLINE, 0.9).strokeRect(-104, -54, 208, 56);
    for (let i = 0; i < 6; i++) g.fillStyle(0xff6fb5, 0.5).fillRect(-54 + i * 20, -36, 12, 6);
  }, x, y).setDepth(y);

  const screen = baked(scene, `city-screen-${key}`, [-104, -206, 208, 150], (g) => {
    g.fillStyle(color, 0.12).fillRect(-100, -200, 200, 130);
    g.lineStyle(2, color, 0.9).strokeRect(-100, -200, 200, 130);
    g.fillStyle(0x34296e, 1).fillRect(-4, -70, 8, 14);
    if (key === "tree") {
      // a little decision tree
      const node = (nx: number, ny: number) => g.fillStyle(color, 1).fillRoundedRect(nx - 16, ny - 9, 32, 18, 4);
      g.lineStyle(2, color, 0.7).lineBetween(0, -176, -50, -136).lineBetween(0, -176, 50, -136).lineBetween(50, -136, 20, -96).lineBetween(50, -136, 80, -96);
      node(0, -176);
      node(-50, -136);
      node(50, -136);
      g.fillStyle(0x5ef2ff, 1).fillCircle(20, -94, 8);
      g.fillStyle(0xffc857, 1).fillCircle(80, -94, 8);
      g.fillStyle(0xff6fb5, 1).fillCircle(-50, -108, 8);
    } else if (key === "knn") {
      const pts: [number, number, number][] = [[-70, -170, 0x5dffb0], [-55, -150, 0x5dffb0], [-78, -140, 0x5dffb0], [40, -180, 0xff6fb5], [62, -165, 0xff6fb5], [55, -110, 0x5ef2ff], [30, -100, 0x5ef2ff], [70, -96, 0x5ef2ff], [-10, -120, 0x5ef2ff]];
      for (const [px, py, c] of pts) g.fillStyle(c, 1).fillCircle(px, py, 6);
      g.lineStyle(2, 0xe8ecff, 0.8).strokeCircle(20, -120, 40);
      g.fillStyle(0xe8ecff, 1).fillRect(14, -126, 12, 12);
    } else {
      // envelopes: two through, one blocked
      const env = (ex: number, ey: number, c: number) => {
        g.fillStyle(c, 0.9).fillRect(ex - 22, ey - 14, 44, 28);
        g.lineStyle(2, 0x10143a, 1).lineBetween(ex - 22, ey - 14, ex, ey + 2).lineBetween(ex + 22, ey - 14, ex, ey + 2);
      };
      env(-50, -160, 0x5ef2ff);
      env(-50, -110, 0x5ef2ff);
      env(40, -136, 0xff5e7a);
      g.lineStyle(4, 0xff5e7a, 1).strokeCircle(40, -136, 32).lineBetween(18, -114, 62, -158);
    }
  }, x, y).setDepth(y + 1);
  addLabel(scene, x, y - 212, label, { size: 13, color: hex, bg: 0x0a0f2c, alpha: 0.9, depth: y + 2 });
  if (animate) scene.tweens.add({ targets: screen, alpha: 0.7, duration: 1300, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

  if (key === "tree") {
    // Conveyor belt with parcels gliding along it
    baked(scene, "conveyor", [-20, -30, 200, 44], (g) => {
      g.fillStyle(0x000000, 0.3).fillEllipse(80, 8, 196, 18);
      g.fillStyle(0x1b1a40, 1).fillRect(0, -18, 180, 22);
      g.fillStyle(0x34296e, 1).fillRect(0, -24, 180, 8);
      for (let i = 0; i < 9; i++) g.fillStyle(0x0f0e2a, 1).fillCircle(10 + i * 20, -2, 5);
    }, x + 120, y + 10).setDepth(y + 10);
    const colors = [0xff6fb5, 0xffc857, 0x5ef2ff];
    for (let i = 0; i < 3; i++) {
      const box = scene.add.rectangle(x + 130, y - 22, 22 + (i % 2) * 8, 18 + (i % 2) * 6, colors[i]).setStrokeStyle(2, OUTLINE).setDepth(y + 11);
      if (animate) scene.tweens.add({ targets: box, x: x + 290, duration: 3600, delay: i * 1200, repeat: -1 });
      else box.setX(x + 140 + i * 50);
    }
  }

  const check = addLabel(scene, x + 92, y - 194, "✓", { size: 20, color: "#5dffb0", depth: y + 3 }).setVisible(false);
  return { setDone: (done: boolean) => check.setVisible(done) };
}

/** The City Sorter: a tall tower with three class rings that light up as you rebuild each classifier. */
export function makeSorterTower(scene: Phaser.Scene, x: number, y: number, animate: boolean) {
  baked(scene, "sorter-tower", [-90, -390, 180, 420], (g) => {
    g.fillStyle(0x000000, 0.35).fillEllipse(0, 10, 176, 50);
    g.fillStyle(0x221c4e, 1).fillEllipse(0, 0, 160, 50);
    g.fillStyle(0x2f2766, 1).fillEllipse(0, -8, 130, 38);
    // body
    g.fillStyle(0x1c1a48, 1).fillRect(-44, -330, 88, 322);
    g.fillStyle(0x251f5c, 1).fillRect(-44, -330, 30, 322);
    g.lineStyle(2, OUTLINE, 0.9).strokeRect(-44, -330, 88, 322);
    // three chutes at the bottom
    g.fillStyle(0x0f0e2a, 1).fillRect(-40, -40, 22, 32).fillRect(-11, -40, 22, 32).fillRect(18, -40, 22, 32);
    // cap
    g.fillStyle(0x34296e, 1).fillTriangle(-54, -330, 54, -330, 0, -380);
    g.lineStyle(2, OUTLINE, 0.9).strokeTriangle(-54, -330, 54, -330, 0, -380);
  }, x, y).setDepth(y);
  const colors = [0xff6fb5, 0x5ef2ff, 0xffc857];
  const rings = colors.map((c, i) => scene.add.rectangle(x, y - 110 - i * 75, 96, 14, 0x3b3a70).setStrokeStyle(2, OUTLINE).setDepth(y + 1));
  const glows = colors.map((c, i) => scene.add.image(x, y - 110 - i * 75, "dot").setScale(6, 2).setTint(c).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setDepth(y + 2));
  const beacon = scene.add.image(x, y - 384, "dot").setScale(3).setTint(0xff6fb5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.3).setDepth(y + 2);
  addLabel(scene, x, y - 400, "CITY SORTER", { size: 14, color: "#ff8fcf", bg: 0x0a0f2c, alpha: 0.9, depth: y + 3 });
  if (animate) {
    scene.tweens.add({ targets: glows, scaleX: 7, duration: 900, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    scene.tweens.add({ targets: beacon, scale: 4.5, duration: 1200, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }
  return {
    /** Which classifiers are rebuilt, in ring order: tree, knn, filter. */
    setPower(done: boolean[]) {
      done.forEach((d, i) => {
        rings[i].setFillStyle(d ? colors[i] : 0x3b3a70);
        glows[i].setAlpha(d ? 0.8 : 0);
      });
      const all = done.every(Boolean);
      beacon.setTint(all ? 0x5dffb0 : 0xff6fb5).setAlpha(all ? 1 : 0.3 + done.filter(Boolean).length * 0.15);
    },
    beaconY: y - 384,
  };
}

/** A hover car texture per color. */
export function hoverCarTexture(scene: Phaser.Scene, color: number) {
  const key = `hovercar-${color.toString(16)}`;
  if (scene.textures.exists(key)) return key;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(color, 1).fillRoundedRect(4, 10, 64, 18, 8);
  g.fillStyle(0x0a0f2c, 0.85).fillRoundedRect(18, 4, 34, 12, 5);
  g.fillStyle(0xe8ecff, 0.8).fillRect(22, 6, 12, 7);
  g.fillStyle(0xffffff, 1).fillCircle(66, 19, 3);
  g.fillStyle(0xff5e7a, 1).fillCircle(6, 19, 2.5);
  g.lineStyle(2, OUTLINE, 0.9).strokeRoundedRect(4, 10, 64, 18, 8);
  g.generateTexture(key, 72, 32);
  g.destroy();
  return key;
}
