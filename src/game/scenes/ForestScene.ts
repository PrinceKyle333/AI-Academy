import Phaser from "phaser";
import { ExploreScene, type RegionConfig } from "./ExploreScene";
import {
  BRIDGE, CAMP, DATA_TREE, ECHO, F_DECOR, F_GATE, F_INTERACTABLES, F_PATHS, F_PIXEL, F_SHARDS, F_SPAWN, F_TREES, F_WORLD, STREAM, TABLE, TRAPS,
} from "../world/forestLayout";
import {
  drawBridge, drawClearing, drawDirtPath, drawStream, makeCameraTrap, makeCampfire, makeCritterTextures, makeDataTree, makeDecor, makeForestTree,
  makeLabelTable, makeLantern, makeTent,
} from "../world/forestProps";
import { baked, makeGate } from "../world/props";
import { TRAP_IDS, sampleFlag } from "@/data/missions";
import { audio } from "@/lib/audio";

interface Critter {
  img: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  home: Phaser.Math.Vector2;
  hopping: boolean;
}

export class ForestScene extends ExploreScene {
  protected readonly cfg: RegionConfig = { region: "forest", world: F_WORLD, spawn: F_SPAWN, interactables: F_INTERACTABLES, shards: F_SHARDS };

  private traps: Record<string, ReturnType<typeof makeCameraTrap>> = {};
  private tree!: ReturnType<typeof makeDataTree>;
  private gateFill!: Phaser.GameObjects.Ellipse;
  private critters: Critter[] = [];
  private shimmer: Phaser.GameObjects.Image[] = [];

  constructor() {
    super("Forest");
  }

  init() {
    super.init();
    this.traps = {};
    this.critters = [];
    this.shimmer = [];
  }

  protected buildWorld() {
    makeCritterTextures(this);
    this.buildGround();
    this.buildLandmarks();
    this.buildFlora();
    this.buildNpcs();
    this.buildAmbience();
  }

  private buildGround() {
    const { w, h } = F_WORLD;
    this.add.tileSprite(0, 0, w, h, "moss").setOrigin(0).setDepth(0);
    baked(this, "forest-ground", [0, 0, w, h], (g) => {
      drawClearing(g, CAMP.x, CAMP.y + 40, 270, 150);
      drawClearing(g, DATA_TREE.x, DATA_TREE.y + 40, 300, 220);
      drawClearing(g, F_GATE.x, F_GATE.y - 120, 200, 130);
      for (const p of F_PATHS) drawDirtPath(g, p.x, p.y, p.w, p.h);
      drawStream(g, w, STREAM.y, STREAM.h);
      drawBridge(g, BRIDGE.x, STREAM.y, BRIDGE.w, STREAM.h);
      // Dark vignette border
      g.fillStyle(0x05071a, 0.9).fillRect(0, 0, w, 60).fillRect(0, h - 30, w, 30).fillRect(0, 0, 30, h).fillRect(w - 30, 0, 30, h);
      g.lineStyle(2, 0x5dffb0, 0.3).strokeRect(36, 70, w - 72, h - 106);
    }, 0, 0).setDepth(1);

    // Moving glints on the water
    for (let i = 0; i < 26; i++) {
      const x = (i / 26) * w + ((i * 53) % 60);
      const y = STREAM.y + 16 + ((i * 29) % (STREAM.h - 30));
      if (Math.abs(x - BRIDGE.x) < BRIDGE.w / 2 + 10) continue;
      this.shimmer.push(this.add.image(x, y, "dot").setScale(1.6, 0.35).setTint(0x7de8ff).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD).setDepth(2));
    }

    // The stream blocks movement except at the bridge
    const left = BRIDGE.x - BRIDGE.w / 2;
    const right = BRIDGE.x + BRIDGE.w / 2;
    this.wall(left / 2, STREAM.y + STREAM.h / 2, left, STREAM.h - 10);
    this.wall((right + w) / 2, STREAM.y + STREAM.h / 2, w - right, STREAM.h - 10);
    // Bridge railings
    this.wall(left - 4, STREAM.y + STREAM.h / 2, 10, STREAM.h + 40);
    this.wall(right + 4, STREAM.y + STREAM.h / 2, 10, STREAM.h + 40);
  }

  private buildLandmarks() {
    this.tree = makeDataTree(this, DATA_TREE.x, DATA_TREE.y, this.hq);
    this.wall(DATA_TREE.x, DATA_TREE.y - 30, 120, 70);
    this.wall(DATA_TREE.x, DATA_TREE.y, 70, 30);

    makeTent(this, CAMP.x, CAMP.y);
    this.wall(CAMP.x, CAMP.y - 30, 200, 60);
    makeLabelTable(this, TABLE.x, TABLE.y, this.hq);
    this.wall(TABLE.x, TABLE.y - 20, 170, 34);
    makeCampfire(this, CAMP.x + 90, CAMP.y + 120, this.hq);
    this.wall(CAMP.x + 90, CAMP.y + 118, 40, 14);
    for (const [lx, ly] of [[CAMP.x - 200, CAMP.y + 10], [CAMP.x + 180, CAMP.y - 20], [TABLE.x - 110, TABLE.y + 30]] as [number, number][]) {
      makeLantern(this, lx, ly, this.hq);
      this.wall(lx, ly - 2, 10, 8);
    }

    const gate = makeGate(this, F_GATE.x, F_GATE.y, this.hq);
    this.gateFill = gate.fill;
    this.gateFill.setFillStyle(0x29c4a9, 0.45);
    this.wall(F_GATE.x, F_GATE.y - 10, 300, 34);

    TRAPS.forEach((t, i) => {
      this.traps[t.id] = makeCameraTrap(this, t.x, t.y, `CAM-${i + 1}`);
      this.wall(t.x, t.y - 2, 14, 10);
      this.marker(t.id, t.x, t.y - 118);
    });
    this.marker("station", TABLE.x, TABLE.y - 140);
    this.marker("tree", DATA_TREE.x, DATA_TREE.y - 460);
  }

  private buildFlora() {
    F_TREES.forEach(([x, y], i) => {
      makeForestTree(this, x, y, i, this.hq);
      this.wall(x, y - 4, 24, 14);
    });
    const glows: Phaser.GameObjects.Image[] = [];
    F_DECOR.forEach(([x, y], i) => {
      const glow = makeDecor(this, x, y, i);
      if (glow) glows.push(glow);
    });
    if (this.hq && glows.length) this.tweens.add({ targets: glows, alpha: 0.12, duration: 1700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

    // A few rabbits and squirrels: the very critters the cameras are photographing
    const spots: [string, number, number][] = [
      ["critter-rabbit", 600, 1600], ["critter-rabbit", 1650, 1450], ["critter-squirrel", 520, 520],
      ["critter-squirrel", 1700, 600], ["critter-rabbit", 2050, 1300], ["critter-squirrel", 900, 1050],
    ];
    for (const [key, x, y] of spots) {
      const shadow = this.add.ellipse(x, y + 2, 20, 6, 0x000000, 0.28).setDepth(y - 1);
      const img = this.add.image(x, y, key).setOrigin(0.5, 1).setDepth(y);
      this.critters.push({ img, shadow, home: new Phaser.Math.Vector2(x, y), hopping: false });
    }
  }

  private buildNpcs() {
    this.addNpc("echo", ECHO.x, ECHO.y, 0, true);
    this.addNpc("pixel", F_PIXEL.x, F_PIXEL.y, 1, true);
  }

  private buildAmbience() {
    // Fireflies
    this.ambient = this.add.particles(0, 0, "dot", {
      x: { min: 0, max: F_WORLD.w },
      y: { min: 100, max: F_WORLD.h },
      lifespan: { min: 2500, max: 5000 },
      speedX: { min: -14, max: 14 },
      speedY: { min: -14, max: 8 },
      scale: { start: 0.3, end: 0.05 },
      alpha: { values: [0, 1, 0.3, 1, 0] },
      tint: [0x9be564, 0xffc857, 0x5dffb0],
      frequency: 60,
      blendMode: Phaser.BlendModes.ADD,
    });
    this.ambient.setDepth(4700).setVisible(this.hq);
    if (this.hq) this.tweens.add({ targets: this.shimmer, x: "+=26", alpha: 0.15, duration: 1600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  /* ------------------------------------------------------------ state */

  protected refreshWorldState(f: Record<string, boolean>) {
    const allSamples = TRAP_IDS.every((t) => f[sampleFlag(t)]);
    for (const t of TRAP_IDS) {
      this.traps[t]?.setCollected(!!f[sampleFlag(t)]);
      this.showMarker(t, !!f.met_echo && !f[sampleFlag(t)]);
    }
    this.showMarker("echo", !f.met_echo || (!!f.clean_done && !f.forest_restored));
    this.showMarker("station", allSamples && !f.label_done);
    this.showMarker("tree", !!f.label_done && !f.clean_done);
    this.showMarker("pixel", !!f.met_echo && !f.forest_pixel);
    this.tree?.setRestored(!!f.clean_done, true);
  }

  protected onSceneEvent(e: string) {
    if (e === "tree_restore") {
      audio.play("levelup");
      this.cameras.main.flash(600, 93, 255, 176);
      this.burst(DATA_TREE.x, DATA_TREE.y - 250, [0x5dffb0, 0xffc857], 60);
    }
    if (e.startsWith("sample:")) this.sampleCollected(e.slice(7));
  }

  /** Visual pop when a trap is collected (React sends "sample:<trapId>"). */
  private sampleCollected(trapId: string) {
    const t = TRAPS.find((x) => x.id === trapId);
    if (!t) return;
    this.burst(t.x, t.y - 60, 0x9be564, 20);
    this.floatText(t.x, t.y - 90, "+ sample", "#9be564");
  }

  protected updateWorld(_time: number, _delta: number) {
    for (const c of this.critters) {
      if (c.hopping) continue;
      const near = Phaser.Math.Distance.Between(this.mover.x, this.mover.y, c.img.x, c.img.y) < 120;
      if (!near && Math.random() > 0.004) continue;
      // Hop away from the player, or wander around home
      c.hopping = true;
      const away = near ? new Phaser.Math.Vector2(c.img.x - this.mover.x, c.img.y - this.mover.y).normalize().scale(90) : new Phaser.Math.Vector2(Phaser.Math.Between(-60, 60), Phaser.Math.Between(-40, 40));
      let tx = c.img.x + away.x;
      let ty = c.img.y + away.y;
      if (Phaser.Math.Distance.Between(tx, ty, c.home.x, c.home.y) > 160) {
        tx = c.home.x + Phaser.Math.Between(-40, 40);
        ty = c.home.y + Phaser.Math.Between(-30, 30);
      }
      ty = Phaser.Math.Clamp(ty, 120, F_WORLD.h - 60);
      // Never hop into the stream
      if (Math.abs(ty - (STREAM.y + STREAM.h / 2)) < STREAM.h) ty = c.home.y;
      c.img.setFlipX(tx < c.img.x);
      const startY = c.img.y;
      this.tweens.add({
        targets: c.img,
        x: tx,
        duration: near ? 380 : 650,
        onUpdate: (tw) => {
          const p = tw.progress;
          const baseY = startY + (ty - startY) * p;
          c.img.y = baseY - Math.sin(p * Math.PI) * 18;
          c.img.setDepth(baseY);
          c.shadow.setPosition(c.img.x, baseY + 2).setDepth(baseY - 1);
        },
        onComplete: () => {
          c.img.y = ty;
          this.time.delayedCall(Phaser.Math.Between(300, 1200), () => (c.hopping = false));
        },
      });
    }
  }
}
