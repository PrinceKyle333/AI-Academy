import Phaser from "phaser";
import { ExploreScene, type RegionConfig } from "./ExploreScene";
import {
  AVENUE_H, AVENUE_V, C_BUILDINGS, C_FOUNTAIN, C_GATE, C_INTERACTABLES, C_LAMPS, C_PLANTERS, C_PLAZA, C_SHARDS, C_SKY, C_SORA, C_SPAWN, C_STATIONS, C_WORLD, SORTER,
  type CityStationId,
} from "../world/cityLayout";
import { CITY_PALETTES, drawCityGround, drawSkyline, hoverCarTexture, makeCityStation, makeFountain, makePlanter, makeSorterTower } from "../world/cityProps";
import { addLabel, baked, drawBuilding, makeGate, makeLamp } from "../world/props";
import { audio } from "@/lib/audio";

interface Car {
  img: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  dir: 1 | -1;
  speed: number;
  y: number;
}

export class CityScene extends ExploreScene {
  protected readonly cfg: RegionConfig = { region: "city", world: C_WORLD, spawn: C_SPAWN, interactables: C_INTERACTABLES, shards: C_SHARDS };

  private stations: Partial<Record<CityStationId, ReturnType<typeof makeCityStation>>> = {};
  private sorter!: ReturnType<typeof makeSorterTower>;
  private cars: Car[] = [];
  private drones: { img: Phaser.GameObjects.Image; a: number; speed: number; rx: number; ry: number }[] = [];
  private lastPower = -1;

  constructor() {
    super("City");
  }

  init() {
    super.init();
    this.stations = {};
    this.cars = [];
    this.drones = [];
    this.lastPower = -1;
  }

  protected buildWorld() {
    const { w, h } = C_WORLD;
    this.add.tileSprite(0, 0, w, h, "street").setOrigin(0).setDepth(0);
    baked(this, "city-ground", [0, 0, w, h], (g) => drawCityGround(g, w, h, { sky: C_SKY, plaza: C_PLAZA, av: AVENUE_V, ah: AVENUE_H }), 0, 0).setDepth(1);
    baked(this, "city-skyline", [0, 0, w, C_SKY], (g) => drawSkyline(g, w, C_SKY), 0, 0).setDepth(1.5);
    this.wall(w / 2, C_SKY / 2, w, C_SKY - 10);

    C_BUILDINGS.forEach((b, i) => {
      const p = CITY_PALETTES[b.palette];
      drawBuilding(this, `city-bld-${i}`, b.x, b.y, { w: b.w, front: b.front, roof: b.roof, ...p, rows: 3, cols: Math.max(3, Math.round(b.w / 60)), door: b.w > 300 ? 64 : 0 });
      this.wall(b.x, b.y - (b.front + b.roof) / 2, b.w + 24, b.front + b.roof);
      if (b.sign) {
        const sign = addLabel(this, b.x, b.y - b.front - b.roof + 6, b.sign, { size: 15, color: `#${p.roofEdge.toString(16)}`, bg: 0x0a0f2c, alpha: 0.85, depth: b.y + 1 });
        if (this.hq) this.tweens.add({ targets: sign, alpha: 0.55, duration: 160, yoyo: true, repeat: -1, repeatDelay: 2600 + i * 700, ease: "Stepped" });
      }
    });

    for (const [id, s] of Object.entries(C_STATIONS) as [CityStationId, (typeof C_STATIONS)[CityStationId]][]) {
      this.stations[id] = makeCityStation(this, id, s.x, s.y, s.color, s.label, this.hq);
      this.wall(s.x, s.y - 24, 210, 50);
      this.marker(id, s.x, s.y - 250);
    }
    this.wall(C_STATIONS.tree.x + 200, C_STATIONS.tree.y, 190, 30); // conveyor

    this.sorter = makeSorterTower(this, SORTER.x, SORTER.y, this.hq);
    this.wall(SORTER.x, SORTER.y - 10, 150, 46);

    makeFountain(this, C_FOUNTAIN.x, C_FOUNTAIN.y, this.hq);
    this.wall(C_FOUNTAIN.x, C_FOUNTAIN.y - 4, 120, 36);

    C_PLANTERS.forEach(([x, y]) => {
      makePlanter(this, x, y);
      this.wall(x, y - 8, 56, 20);
    });
    C_LAMPS.forEach(([x, y]) => {
      makeLamp(this, x, y, this.hq);
      this.wall(x, y - 2, 12, 8);
    });

    const gate = makeGate(this, C_GATE.x, C_GATE.y, this.hq);
    gate.fill.setFillStyle(0xff6fb5, 0.35);
    this.wall(C_GATE.x, C_GATE.y - 10, 300, 34);

    this.addNpc("sora", C_SORA.x, C_SORA.y, 0);

    this.buildTraffic();

    this.ambient = this.add.particles(0, 0, "dot", {
      x: { min: 0, max: w },
      y: { min: C_SKY, max: h },
      lifespan: 4200,
      speedY: { min: -22, max: -6 },
      scale: { start: 0.3, end: 0 },
      alpha: { start: 0.8, end: 0 },
      tint: [0xff6fb5, 0x5ef2ff, 0xffc857],
      frequency: 80,
      blendMode: Phaser.BlendModes.ADD,
    });
    this.ambient.setDepth(4700).setVisible(this.hq);
  }

  /** Hover cars glide along the cross avenue; delivery drones circle the plaza. */
  private buildTraffic() {
    const colors = [0xff6fb5, 0x5ef2ff, 0xffc857, 0xa78bfa, 0x5dffb0];
    const lanes: [number, 1 | -1][] = [[AVENUE_H.y - 24, 1], [AVENUE_H.y + 26, -1]];
    for (let i = 0; i < 5; i++) {
      const [ly, dir] = lanes[i % 2];
      const img = this.add.image(((i * 530) % C_WORLD.w) + 60, ly - 46, hoverCarTexture(this, colors[i])).setFlipX(dir < 0).setDepth(4500);
      const shadow = this.add.ellipse(img.x, ly, 56, 12, 0x000000, 0.35).setDepth(2);
      this.cars.push({ img, shadow, dir, speed: 0.12 + (i % 3) * 0.05, y: ly });
    }
    for (let i = 0; i < 2; i++) {
      const img = this.add.image(0, 0, "drone").setDepth(4600).setScale(1.1).setTint(i ? 0xff8fcf : 0xffffff);
      this.drones.push({ img, a: i * Math.PI, speed: i ? -0.0003 : 0.00026, rx: 380 + i * 120, ry: 260 + i * 70 });
    }
  }

  protected updateWorld(time: number, delta: number) {
    if (!this.hq) return;
    for (const c of this.cars) {
      let x = c.img.x + c.dir * c.speed * delta;
      if (x > C_WORLD.w + 80) x = -80;
      if (x < -80) x = C_WORLD.w + 80;
      c.img.setPosition(x, c.y - 46 + Math.sin(time * 0.003 + x * 0.01) * 3);
      c.shadow.setPosition(x, c.y);
    }
    for (const d of this.drones) {
      d.a += d.speed * delta;
      d.img.setPosition(C_PLAZA.x + Math.cos(d.a) * d.rx, C_PLAZA.y + Math.sin(d.a) * d.ry - 130 + Math.sin(time * 0.004 + d.a) * 4).setFlipX(Math.sin(d.a) * d.speed > 0);
    }
  }

  protected refreshWorldState(f: Record<string, boolean>) {
    const met = !!f.city_sora;
    const done = (Object.keys(C_STATIONS) as CityStationId[]).map((id) => {
      const d = !!f[C_STATIONS[id].flag];
      this.stations[id]?.setDone(d);
      this.showMarker(id, met && !d);
      return d;
    });
    const power = done.filter(Boolean).length;
    this.showMarker("sora", !met || (power === 3 && !f.city_restored));
    this.sorter?.setPower(done);
    if (this.lastPower >= 0 && power > this.lastPower) {
      audio.play("levelup");
      this.burst(SORTER.x, this.sorter.beaconY, [0xff6fb5, 0x5ef2ff, 0xffc857], 40);
    }
    this.lastPower = power;
  }

  protected onSceneEvent(e: string) {
    if (e === "sorter_online") {
      this.cameras.main.flash(600, 255, 111, 181);
      this.burst(SORTER.x, this.sorter.beaconY, [0x5dffb0, 0xff6fb5, 0x5ef2ff, 0xffc857], 80);
    }
  }
}
