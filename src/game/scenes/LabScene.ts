import Phaser from "phaser";
import { ExploreScene, type RegionConfig } from "./ExploreScene";
import { BACK_WALL, CORE, L_CIRCUIT, L_GATE, L_INTERACTABLES, L_SHARDS, L_SPAWN, L_WORLD, PLANTS, RACKS, STATIONS, type StationId } from "../world/labLayout";
import { drawBackWall, drawFloorDecor, makeConduit, makeNeuralCore, makePlant, makeServerRack, makeStation } from "../world/labProps";
import { baked, makeGate } from "../world/props";
import { audio } from "@/lib/audio";

export class LabScene extends ExploreScene {
  protected readonly cfg: RegionConfig = { region: "lab", world: L_WORLD, spawn: L_SPAWN, interactables: L_INTERACTABLES, shards: L_SHARDS };

  private stations: Partial<Record<StationId, ReturnType<typeof makeStation>>> = {};
  private conduits: Partial<Record<StationId, ReturnType<typeof makeConduit>>> = {};
  private core!: ReturnType<typeof makeNeuralCore>;
  private lastPower = -1;

  constructor() {
    super("Lab");
  }

  init() {
    super.init();
    this.stations = {};
    this.conduits = {};
    this.lastPower = -1;
  }

  protected buildWorld() {
    const { w, h } = L_WORLD;
    this.add.tileSprite(0, 0, w, h, "labfloor").setOrigin(0).setDepth(0);
    baked(this, "lab-ground", [0, 0, w, h], (g) => drawFloorDecor(g, w, h, BACK_WALL), 0, 0).setDepth(1);
    baked(this, "lab-backwall", [0, 0, w, BACK_WALL], (g) => drawBackWall(g, w, BACK_WALL), 0, 0).setDepth(BACK_WALL - 1);
    this.wall(w / 2, BACK_WALL / 2, w, BACK_WALL - 20);

    // Glowing wall screens
    for (let x = 105; x < w; x += 320) {
      const scr = this.add.rectangle(x, 120, 90, 60, 0x5ef2ff, 0.12).setStrokeStyle(2, 0x5ef2ff, 0.6).setDepth(BACK_WALL);
      if (this.hq) this.tweens.add({ targets: scr, alpha: 0.5, duration: 900 + (x % 7) * 200, yoyo: true, repeat: -1 });
    }

    for (const [id, s] of Object.entries(STATIONS) as [StationId, (typeof STATIONS)[StationId]][]) {
      this.conduits[id] = makeConduit(this, s.x, s.y + 20, CORE.x, CORE.y, s.color);
      this.stations[id] = makeStation(this, id, s.x, s.y, s.color, s.label, this.hq);
      this.wall(s.x, s.y - 24, 210, 50);
      this.marker(id, s.x, s.y - 250);
    }

    this.core = makeNeuralCore(this, CORE.x, CORE.y, this.hq);
    this.wall(CORE.x, CORE.y - 6, 190, 54);

    RACKS.forEach(([x, y], i) => {
      makeServerRack(this, x, y, i, this.hq);
      this.wall(x, y - 10, 70, 30);
    });
    PLANTS.forEach(([x, y]) => {
      makePlant(this, x, y);
      this.wall(x, y - 4, 26, 12);
    });

    const gate = makeGate(this, L_GATE.x, L_GATE.y, this.hq);
    gate.fill.setFillStyle(0x7c5cff, 0.45);
    this.wall(L_GATE.x, L_GATE.y - 10, 300, 34);

    this.addNpc("circuit", L_CIRCUIT.x, L_CIRCUIT.y, 0, true);

    // Floating data motes
    this.ambient = this.add.particles(0, 0, "dot", {
      x: { min: 0, max: w },
      y: { min: BACK_WALL, max: h },
      lifespan: 4000,
      speedY: { min: -20, max: -6 },
      scale: { start: 0.3, end: 0 },
      alpha: { start: 0.8, end: 0 },
      tint: [0xa78bfa, 0x5ef2ff],
      frequency: 90,
      blendMode: Phaser.BlendModes.ADD,
    });
    this.ambient.setDepth(4700).setVisible(this.hq);
  }

  protected refreshWorldState(f: Record<string, boolean>) {
    const met = !!f.lab_circuit;
    let power = 0;
    for (const [id, s] of Object.entries(STATIONS) as [StationId, (typeof STATIONS)[StationId]][]) {
      const done = !!f[s.flag];
      if (done) power++;
      this.stations[id]?.setDone(done);
      this.conduits[id]?.setOn(done);
      this.showMarker(id, met && !done);
    }
    this.showMarker("circuit", !met || (power === 3 && !f.lab_restored));
    this.core?.setPower(power);
    if (this.lastPower >= 0 && power > this.lastPower) {
      audio.play("levelup");
      this.burst(CORE.x, CORE.y - 190, [0xa78bfa, 0x5ef2ff], 40);
    }
    this.lastPower = power;
  }

  protected onSceneEvent(e: string) {
    if (e === "core_online") {
      this.cameras.main.flash(600, 167, 139, 250);
      this.burst(CORE.x, CORE.y - 190, [0x5dffb0, 0xa78bfa, 0xffc857], 70);
    }
  }
}
