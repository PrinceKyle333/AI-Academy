import Phaser from "phaser";
import { ExploreScene, type RegionConfig } from "./ExploreScene";
import {
  ACADEMY, BOARD, BYTE_POD, DORM, GATE, INTERACTABLES, LAMPS, NPC_POS, PATHS, PLAZA, SHARDS, SPAWN, TREES, WORLD,
} from "../world/hubLayout";
import {
  addLabel, baked, drawBuilding, drawPath, drawPlaza, makeGate, makeLamp, makeMissionBoard, makeOrionHologram, makePod, makeTree,
} from "../world/props";
import { audio } from "@/lib/audio";
import { useGameStore } from "@/store/gameStore";

export class HubScene extends ExploreScene {
  protected readonly cfg: RegionConfig = { region: "hub", world: WORLD, spawn: SPAWN, interactables: INTERACTABLES, shards: SHARDS };

  private gateFill!: Phaser.GameObjects.Ellipse;
  private orion!: ReturnType<typeof makeOrionHologram>;
  private drones: { img: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Ellipse; a: number; speed: number; rx: number; ry: number }[] = [];

  constructor() {
    super("Hub");
  }

  init() {
    super.init();
    this.drones = [];
  }

  /* ------------------------------------------------------------ world */

  protected buildWorld() {
    this.buildGround();
    this.buildLandmarks();
    this.buildNpcs();
    this.buildAmbience();
  }

  private buildGround() {
    this.add.tileSprite(0, 0, WORLD.w, WORLD.h, "lawn").setOrigin(0).setDepth(0);
    // Paths, plaza and steps are baked into one static texture.
    baked(this, "hub-ground", [0, 0, WORLD.w, WORLD.h], (g) => {
      for (const p of PATHS) drawPath(g, p.x, p.y, p.w, p.h);
      drawPlaza(g, PLAZA.x, PLAZA.y, PLAZA.r);
      for (let i = 0; i < 4; i++) g.fillStyle(i % 2 ? 0x2a3778 : 0x313f88, 1).fillRect(1110 - i * 6, ACADEMY.y + i * 14, 180 + i * 12, 14);
      // World border: dark vignette strips + a glowing fence line
      g.fillStyle(0x05071a, 0.9).fillRect(0, 0, WORLD.w, 60).fillRect(0, WORLD.h - 30, WORLD.w, 30).fillRect(0, 0, 30, WORLD.h).fillRect(WORLD.w - 30, 0, 30, WORLD.h);
      g.lineStyle(2, 0x5ef2ff, 0.35).strokeRect(36, 70, WORLD.w - 72, WORLD.h - 106);
    }, 0, 0).setDepth(1);

    // Path light strips (batched images)
    const lights: Phaser.GameObjects.Image[] = [];
    const light = (x: number, y: number) => lights.push(this.add.image(x, y, "dot").setScale(0.5).setTint(0x5ef2ff).setBlendMode(Phaser.BlendModes.ADD).setDepth(2));
    for (let y = 1170; y < 1690; y += 34) light(1200, y);
    for (let x = 960; x > 480; x -= 34) light(x, 1000);
    for (let x = 1460; x < 1910; x += 34) light(x, 985);
    if (this.hq) this.tweens.add({ targets: lights, alpha: 0.4, duration: 1500, yoyo: true, repeat: -1 });
  }

  private buildLandmarks() {
    // Academy: tower behind, main hall in front
    drawBuilding(this, "bld-tower", ACADEMY.x, ACADEMY.y - 60, {
      w: 200, front: 380, roof: 80, wall: 0x232c6b, wallDark: 0x171d48, roofColor: 0x34408f, roofEdge: 0x5ef2ff,
      windowColor: 0x5ef2ff, rows: 6, cols: 2, door: 0,
    }, ACADEMY.y - 61);
    const beacon = this.add.image(ACADEMY.x, ACADEMY.y - 60 - 380 - 40, "dot").setScale(7).setTint(0x5ef2ff).setBlendMode(Phaser.BlendModes.ADD).setDepth(ACADEMY.y);
    if (this.hq) this.tweens.add({ targets: beacon, alpha: 0.3, scale: 5, duration: 1100, yoyo: true, repeat: -1 });
    drawBuilding(this, "bld-academy", ACADEMY.x, ACADEMY.y, {
      w: 600, front: 170, roof: 110, wall: 0x222b63, wallDark: 0x171d48, roofColor: 0x2f3a80, roofEdge: 0xa78bfa,
      windowColor: 0x5ef2ff, rows: 2, cols: 8, door: 74,
    });
    addLabel(this, ACADEMY.x, ACADEMY.y - 172, "NEXUS ACADEMY", { size: 18, color: "#e8ecff", bg: 0x0a0f2c, alpha: 0.9, depth: ACADEMY.y + 1 });
    this.wall(ACADEMY.x, ACADEMY.y - 140, 624, 280);

    drawBuilding(this, "bld-dorm", DORM.x, DORM.y, {
      w: 380, front: 160, roof: 100, wall: 0x3a2a5e, wallDark: 0x281c45, roofColor: 0x4c3a7a, roofEdge: 0xffc857,
      windowColor: 0xffc857, rows: 2, cols: 5, door: 64,
    });
    addLabel(this, DORM.x, DORM.y - 162, "DORMITORY", { size: 15, color: "#ffc857", bg: 0x0a0f2c, alpha: 0.9, depth: DORM.y + 1 });
    this.wall(DORM.x, DORM.y - 130, 404, 260);

    makeMissionBoard(this, BOARD.x, BOARD.y, this.hq);
    this.wall(BOARD.x, BOARD.y - 8, 250, 26);

    this.orion = makeOrionHologram(this, PLAZA.x, PLAZA.y, this.hq);
    this.wall(PLAZA.x, PLAZA.y - 4, 170, 56);

    const gate = makeGate(this, GATE.x, GATE.y, this.hq);
    this.gateFill = gate.fill;
    this.wall(GATE.x, GATE.y - 10, 300, 34);

    makePod(this, BYTE_POD.x, BYTE_POD.y);

    TREES.forEach(([x, y], i) => {
      makeTree(this, x, y, i, this.hq);
      this.wall(x, y - 4, 26, 16);
    });
    LAMPS.forEach(([x, y]) => {
      makeLamp(this, x, y, this.hq);
      this.wall(x, y - 2, 12, 8);
    });
  }

  private buildNpcs() {
    (Object.keys(NPC_POS) as (keyof typeof NPC_POS)[]).forEach((id, i) => {
      const { x, y } = NPC_POS[id];
      this.addNpc(id, x, y, i, id === "circuit");
    });
    this.marker("board", BOARD.x, BOARD.y - 232);
    this.marker("gate", GATE.x, GATE.y - 300);
    this.marker("orion", PLAZA.x, PLAZA.y - 290);
  }

  private buildAmbience() {
    this.ambient = this.add.particles(0, 0, "dot", {
      x: { min: 0, max: WORLD.w },
      y: { min: 100, max: WORLD.h },
      lifespan: 5200,
      speedY: { min: -26, max: -8 },
      speedX: { min: -6, max: 6 },
      scale: { start: 0.35, end: 0 },
      alpha: { start: 0.85, end: 0 },
      tint: [0x5ef2ff, 0xa78bfa, 0x5dffb0],
      frequency: 70,
      blendMode: Phaser.BlendModes.ADD,
    });
    this.ambient.setDepth(4700).setVisible(this.hq);

    for (let i = 0; i < 2; i++) {
      const img = this.add.image(0, 0, "drone").setDepth(4600).setScale(1.1);
      const shadow = this.add.ellipse(0, 0, 30, 8, 0x000000, 0.22).setDepth(2);
      this.drones.push({ img, shadow, a: i * Math.PI, speed: i ? -0.00032 : 0.00025, rx: 430 + i * 140, ry: 300 + i * 90 });
    }
  }

  /* ------------------------------------------------------------ BYTE */

  protected byteOnline() {
    return !!useGameStore.getState().flags.byte_online;
  }

  protected buildByte(online: boolean) {
    super.buildByte(online);
    if (!online) this.parkByte(BYTE_POD.x, BYTE_POD.y);
  }

  protected onSceneEvent(e: string) {
    if (e === "byte_wake") this.wakeByte();
    if (e === "orion_reboot") {
      this.cameras.main.flash(900, 93, 255, 176);
      this.orion.setRestored(true);
      audio.play("levelup");
      this.burst(PLAZA.x, this.orion.coreY, [0x5dffb0, 0x5ef2ff, 0xffc857, 0xff6fb5], 90);
    }
  }

  private wakeByte() {
    if (this.byteState !== "pod") return;
    this.byteState = "waking";
    this.tweens.killTweensOf(this.byte);
    this.byte.setTexture("byte-excited");
    audio.play("levelup");
    this.burst(this.byte.x, this.byte.y - 20, [0x5ef2ff, 0xffc857], 30);
    this.tweens.add({
      targets: this.byte,
      y: this.byte.y - 46,
      angle: { from: -12, to: 0 },
      duration: 700,
      ease: "Back.easeOut",
      onComplete: () => {
        this.byteState = "follow";
        this.bytePos.set(this.byte.x, BYTE_POD.y);
      },
    });
  }

  /* ------------------------------------------------------------ state */

  protected refreshWorldState(f: Record<string, boolean>) {
    // Nova only ever gives the newest report (same order as her dialogue), so only that one counts.
    const novaHasNews = !f.met_nova
      ? true
      : f.orion_restored
        ? false
        : f.valley_restored
          ? !f.finale_nova
          : f.city_restored
            ? !f.nova_city_report
            : f.lab_restored
              ? !f.nova_lab_report
              : !!f.forest_restored && !f.nova_forest_report;
    this.showMarker("nova", novaHasNews);
    this.showMarker("orion", !!f.finale_nova && !f.pipeline_done);
    if (f.orion_restored) this.orion?.setRestored(true);
    this.showMarker("pixel", !!f.met_nova && !f.met_pixel);
    this.showMarker("circuit", !!f.met_nova && !f.met_circuit);
    this.showMarker("board", !!f.met_pixel && !!f.met_circuit && !f.quiz_done);
    this.showMarker("gate", !!f.quiz_done && !f.visited_forest);
    this.gateFill?.setFillStyle(f.quiz_done ? 0x3d8bff : 0x5b3fb8, f.quiz_done ? 0.5 : 0.35);
    if (f.byte_online && this.byteState === "pod") this.wakeByte();
  }

  protected updateWorld(time: number, delta: number) {
    for (const d of this.drones) {
      d.a += d.speed * delta;
      const x = PLAZA.x + Math.cos(d.a) * d.rx;
      const y = PLAZA.y + Math.sin(d.a) * d.ry;
      d.img.setPosition(x, y - 110 + Math.sin(time * 0.004 + d.a) * 4).setFlipX(Math.sin(d.a) * d.speed > 0);
      d.shadow.setPosition(x, y);
    }
  }
}
