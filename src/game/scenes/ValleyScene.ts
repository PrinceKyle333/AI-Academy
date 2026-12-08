import Phaser from "phaser";
import { ExploreScene, type RegionConfig } from "./ExploreScene";
import {
  BARN, BEACON, FARMHOUSE, FENCES, FIELDS, HAY, ORCHARD_TREES, RIVER, V_BRIDGE, V_GATE, V_INTERACTABLES, V_JUNIPER, V_SHARDS, V_SPAWN, V_STATIONS, V_WORLD, WINDMILLS,
  type ValleyStationId,
} from "../world/valleyLayout";
import { drawValleyGround, makeBeacon, makeChickenTexture, makeFence, makeFruitTree, makeHay, makeValleyStation, makeWindmill } from "../world/valleyProps";
import { addLabel, baked, drawBuilding, makeGate } from "../world/props";
import { audio } from "@/lib/audio";

interface Chicken {
  img: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  home: Phaser.Math.Vector2;
  busy: boolean;
}

export class ValleyScene extends ExploreScene {
  protected readonly cfg: RegionConfig = { region: "valley", world: V_WORLD, spawn: V_SPAWN, interactables: V_INTERACTABLES, shards: V_SHARDS };

  private stations: Partial<Record<ValleyStationId, ReturnType<typeof makeValleyStation>>> = {};
  private beacon!: ReturnType<typeof makeBeacon>;
  private chickens: Chicken[] = [];
  private lastPower = -1;

  constructor() {
    super("Valley");
  }

  init() {
    super.init();
    this.stations = {};
    this.chickens = [];
    this.lastPower = -1;
  }

  protected buildWorld() {
    const { w, h } = V_WORLD;
    this.add.tileSprite(0, 0, w, h, "meadow").setOrigin(0).setDepth(0);
    baked(this, "valley-ground", [0, 0, w, h], (g) => drawValleyGround(g, w, h, { river: RIVER, bridge: V_BRIDGE, fields: FIELDS }), 0, 0).setDepth(1);

    // River banks block the way except at the bridge
    const left = V_BRIDGE.x - V_BRIDGE.w / 2;
    const right = V_BRIDGE.x + V_BRIDGE.w / 2;
    this.wall(left / 2, RIVER.y, left, RIVER.h + 10);
    this.wall((right + w) / 2, RIVER.y, w - right, RIVER.h + 10);

    // Golden-hour light over everything
    this.add.rectangle(0, 0, w, h, 0xff9f43, 0.06).setOrigin(0).setDepth(4690).setBlendMode(Phaser.BlendModes.ADD);

    for (const [id, s] of Object.entries(V_STATIONS) as [ValleyStationId, (typeof V_STATIONS)[ValleyStationId]][]) {
      this.stations[id] = makeValleyStation(this, id, s.x, s.y, s.color, s.label, this.hq);
      this.wall(s.x, s.y - 24, 210, 50);
      this.marker(id, s.x, s.y - 250);
    }

    drawBuilding(this, "valley-barn", BARN.x, BARN.y, {
      w: 280, front: 150, roof: 90, wall: 0x8a2a2a, wallDark: 0x6a1e1e, roofColor: 0x5a3a2a, roofEdge: 0xe8dcc0, windowColor: 0xffc857, rows: 1, cols: 3, door: 70,
    });
    this.wall(BARN.x, BARN.y - 120, 304, 240);

    drawBuilding(this, "valley-farmhouse", FARMHOUSE.x, FARMHOUSE.y, {
      w: 320, front: 150, roof: 90, wall: 0xd9cdb0, wallDark: 0xb8a98a, roofColor: 0x8a3a2a, roofEdge: 0xffc857, windowColor: 0xffc857, rows: 1, cols: 4, door: 64,
    });
    addLabel(this, FARMHOUSE.x, FARMHOUSE.y - 246, "JUNIPER'S FARM", { size: 13, color: "#ffc857", bg: 0x0a0f2c, alpha: 0.85, depth: FARMHOUSE.y + 1 });
    this.wall(FARMHOUSE.x, FARMHOUSE.y - 120, 344, 240);

    this.beacon = makeBeacon(this, BEACON.x, BEACON.y, this.hq);
    this.wall(BEACON.x, BEACON.y - 6, 120, 36);

    WINDMILLS.forEach(([x, y], i) => {
      makeWindmill(this, x, y, i, this.hq);
      this.wall(x, y - 10, 70, 24);
    });
    ORCHARD_TREES.forEach(([x, y, kind]) => {
      makeFruitTree(this, x, y, kind, this.hq);
      this.wall(x, y - 4, 22, 14);
    });
    HAY.forEach(([x, y]) => {
      makeHay(this, x, y);
      this.wall(x, y - 14, 56, 26);
    });
    FENCES.forEach((f, i) => {
      makeFence(this, f.x, f.y, f.w, `fence-${i}`);
      this.wall(f.x + f.w / 2, f.y - 6, f.w, 14);
    });

    const gate = makeGate(this, V_GATE.x, V_GATE.y, this.hq);
    gate.fill.setFillStyle(0xffc857, 0.3);
    this.wall(V_GATE.x, V_GATE.y - 10, 300, 34);

    this.addNpc("juniper", V_JUNIPER.x, V_JUNIPER.y, 0, true);

    makeChickenTexture(this);
    for (const [x, y] of [[1000, 1500], [1080, 1560], [1500, 1440], [1560, 1600], [700, 1080], [1720, 1520]] as [number, number][]) {
      const shadow = this.add.ellipse(x, y + 2, 20, 6, 0x000000, 0.28).setDepth(y - 1);
      const img = this.add.image(x, y, "critter-chicken").setOrigin(0.5, 1).setDepth(y);
      this.chickens.push({ img, shadow, home: new Phaser.Math.Vector2(x, y), busy: false });
    }

    // Drifting pollen
    this.ambient = this.add.particles(0, 0, "dot", {
      x: { min: 0, max: w },
      y: { min: 60, max: h },
      lifespan: 6000,
      speedX: { min: 6, max: 22 },
      speedY: { min: -10, max: 4 },
      scale: { start: 0.25, end: 0 },
      alpha: { start: 0.8, end: 0 },
      tint: [0xffc857, 0xffe9a8, 0x5dffb0],
      frequency: 90,
      blendMode: Phaser.BlendModes.ADD,
    });
    this.ambient.setDepth(4700).setVisible(this.hq);
  }

  protected updateWorld() {
    for (const c of this.chickens) {
      if (c.busy) continue;
      const near = Phaser.Math.Distance.Between(this.mover.x, this.mover.y, c.img.x, c.img.y) < 110;
      if (!near && Math.random() > 0.005) continue;
      c.busy = true;
      const away = near
        ? new Phaser.Math.Vector2(c.img.x - this.mover.x, c.img.y - this.mover.y).normalize().scale(80)
        : new Phaser.Math.Vector2(Phaser.Math.Between(-50, 50), Phaser.Math.Between(-30, 30));
      let tx = c.img.x + away.x;
      let ty = c.img.y + away.y;
      if (Phaser.Math.Distance.Between(tx, ty, c.home.x, c.home.y) > 140) {
        tx = c.home.x + Phaser.Math.Between(-30, 30);
        ty = c.home.y + Phaser.Math.Between(-20, 20);
      }
      ty = Phaser.Math.Clamp(ty, RIVER.y + RIVER.h, V_WORLD.h - 60);
      c.img.setFlipX(tx < c.img.x);
      this.tweens.add({
        targets: c.img,
        x: tx,
        y: ty,
        duration: near ? 420 : 900,
        onUpdate: () => {
          c.img.setDepth(c.img.y);
          c.shadow.setPosition(c.img.x, c.img.y + 2).setDepth(c.img.y - 1);
        },
        onComplete: () => this.time.delayedCall(Phaser.Math.Between(400, 1400), () => (c.busy = false)),
      });
    }
  }

  protected refreshWorldState(f: Record<string, boolean>) {
    const met = !!f.valley_juniper;
    const done = (Object.keys(V_STATIONS) as ValleyStationId[]).map((id) => {
      const d = !!f[V_STATIONS[id].flag];
      this.stations[id]?.setDone(d);
      this.showMarker(id, met && !d);
      return d;
    });
    const power = done.filter(Boolean).length;
    this.showMarker("juniper", !met || (power === 3 && !f.valley_restored));
    this.beacon?.setPower(done);
    if (this.lastPower >= 0 && power > this.lastPower) {
      audio.play("levelup");
      this.burst(BEACON.x, this.beacon.lampY, [0xffc857, 0xff9f43, 0x5dffb0], 40);
    }
    this.lastPower = power;
  }

  protected onSceneEvent(e: string) {
    if (e === "beacon_online") {
      this.cameras.main.flash(600, 255, 200, 87);
      this.burst(BEACON.x, this.beacon.lampY, [0xffc857, 0x5dffb0, 0xffe9a8], 80);
    }
  }
}
