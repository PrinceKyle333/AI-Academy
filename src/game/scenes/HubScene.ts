import Phaser from "phaser";
import { bus, bridge } from "../bus";
import {
  ACADEMY, BOARD, BYTE_POD, DORM, GATE, INTERACTABLES, LAMPS, NPC_POS, PATHS, PLAZA, SHARDS, SPAWN, TREES, WORLD,
} from "../world/hubLayout";
import {
  addLabel, baked, drawBuilding, drawPath, drawPlaza, makeGate, makeLamp, makeMissionBoard, makeOrionHologram, makePod, makeQuestMarker, makeShard, makeTree,
} from "../world/props";
import { useGameStore } from "@/store/gameStore";
import { useSettingsStore } from "@/store/settingsStore";
import { CHARACTERS } from "@/data/characters";
import { audio } from "@/lib/audio";
import type { ByteMood, Interactable, InteractableId } from "@/types/game";

const SPEED = 235;
const CHAR_SCALE = 0.42;
const BYTE_SCALE = 0.38;

type KeyName = "up" | "down" | "left" | "right" | "w" | "a" | "s" | "d" | "e" | "space" | "enter";

export class HubScene extends Phaser.Scene {
  private mover!: Phaser.Physics.Arcade.Image;
  private player!: Phaser.GameObjects.Image;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private byte!: Phaser.GameObjects.Image;
  private byteShadow!: Phaser.GameObjects.Ellipse;
  private byteState: "pod" | "waking" | "follow" = "pod";
  private bytePos = new Phaser.Math.Vector2();
  private keys!: Record<KeyName, Phaser.Input.Keyboard.Key>;
  private target: Phaser.Math.Vector2 | null = null;
  private targetRing!: Phaser.GameObjects.Image;
  private pendingInteract: InteractableId | null = null;
  private nearId: InteractableId | null = null;
  private highlight!: Phaser.GameObjects.Ellipse;
  private markers: Partial<Record<InteractableId, Phaser.GameObjects.Container>> = {};
  private shardObjs = new Map<string, Phaser.GameObjects.Container>();
  private gateFill!: Phaser.GameObjects.Ellipse;
  private ambient?: Phaser.GameObjects.Particles.ParticleEmitter;
  private drones: { img: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Ellipse; a: number; speed: number; rx: number; ry: number }[] = [];
  private walkT = 0;
  private stuckMs = 0;
  private lastPos = new Phaser.Math.Vector2();
  private lastEmitted = new Phaser.Math.Vector2();
  private posEmitMs = 0;
  private wasLocked = false;
  private interactQueued = false;
  private unlockedAt = 0;
  private hq = true;
  private cleanups: (() => void)[] = [];

  constructor() {
    super("Hub");
  }

  create() {
    const settings = useSettingsStore.getState();
    this.hq = settings.graphics === "high" && !settings.reducedMotion;
    const state = useGameStore.getState();

    this.physics.world.setBounds(40, 80, WORLD.w - 80, WORLD.h - 120);
    this.buildGround();
    this.buildLandmarks();
    this.buildNpcs();
    this.buildPlayer(state.hubPosition ?? SPAWN);
    this.buildByte(!!state.flags.byte_online);
    this.buildShards(state.shards);
    this.buildAmbience();
    this.setupInput();
    this.setupCamera();
    this.refreshWorldState();

    this.cleanups.push(
      useGameStore.subscribe((s, prev) => {
        if (s.flags !== prev.flags) this.refreshWorldState();
      }),
      useSettingsStore.subscribe((s) => {
        this.ambient?.setVisible(s.graphics === "high" && !s.reducedMotion);
      }),
      bus.on("ui:interact", () => {
        if (this.nearId && !bridge.locked) this.doInteract(this.nearId);
      }),
      bus.on("scene:event", (e) => {
        if (e === "byte_wake") this.wakeByte();
      }),
      bus.on("byte:mood", (m) => this.setByteMood(m)),
    );
    const cleanup = () => {
      this.cleanups.forEach((fn) => fn());
      this.cleanups = [];
      this.scale.off("resize", this.applyZoom, this);
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup);

    this.cameras.main.fadeIn(700, 5, 7, 26);
    bus.emit("hub:ready");
  }

  /* ------------------------------------------------------------ world */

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

  private walls: Phaser.GameObjects.Zone[] = [];
  private wall(x: number, y: number, w: number, h: number) {
    const z = this.add.zone(x, y, w, h);
    this.physics.add.existing(z, true);
    this.walls.push(z);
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

    // Dormitory
    drawBuilding(this, "bld-dorm", DORM.x, DORM.y, {
      w: 380, front: 160, roof: 100, wall: 0x3a2a5e, wallDark: 0x281c45, roofColor: 0x4c3a7a, roofEdge: 0xffc857,
      windowColor: 0xffc857, rows: 2, cols: 5, door: 64,
    });
    addLabel(this, DORM.x, DORM.y - 162, "DORMITORY", { size: 15, color: "#ffc857", bg: 0x0a0f2c, alpha: 0.9, depth: DORM.y + 1 });
    this.wall(DORM.x, DORM.y - 130, 404, 260);

    // Mission board
    makeMissionBoard(this, BOARD.x, BOARD.y, this.hq);
    this.wall(BOARD.x, BOARD.y - 8, 250, 26);

    // ORION hologram
    makeOrionHologram(this, PLAZA.x, PLAZA.y, this.hq);
    this.wall(PLAZA.x, PLAZA.y - 4, 170, 56);

    // World gate
    const gate = makeGate(this, GATE.x, GATE.y, this.hq);
    this.gateFill = gate.fill;
    this.wall(GATE.x, GATE.y - 10, 300, 34);

    // BYTE's charging pod next to Nova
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
      this.add.ellipse(x, y + 2, 44, 12, 0x000000, 0.3).setDepth(y - 1);
      const img = this.add.image(x, y + 6, `npc-${id}`).setOrigin(0.5, 0.95).setScale(CHAR_SCALE).setDepth(y);
      if (id === "circuit") img.setFlipX(true);
      img.setInteractive({ useHandCursor: true, pixelPerfect: false });
      img.on("pointerdown", (_p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
        ev.stopPropagation();
        this.requestInteract(id);
      });
      this.tweens.add({ targets: img, scaleY: CHAR_SCALE * 1.025, duration: 1300 + i * 170, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      const def = CHARACTERS[id];
      addLabel(this, x, y - 78, def.name, { size: 12, color: def.color, bg: 0x0a0f2c, alpha: 0.85, depth: 4900 });
      this.markers[id] = makeQuestMarker(this, x, y - 112);
      this.wall(x, y - 4, 30, 16);
    });
    this.markers.board = makeQuestMarker(this, BOARD.x, BOARD.y - 232);
  }

  private buildPlayer(pos: { x: number; y: number }) {
    const x = Phaser.Math.Clamp(pos.x, 80, WORLD.w - 80);
    const y = Phaser.Math.Clamp(pos.y, 120, WORLD.h - 80);
    this.mover = this.physics.add.image(x, y, "px").setVisible(false);
    const body = this.mover.body as Phaser.Physics.Arcade.Body;
    body.setSize(28, 14, true);
    body.setCollideWorldBounds(true);
    this.physics.add.collider(this.mover, this.walls);
    this.playerShadow = this.add.ellipse(x, y + 4, 40, 12, 0x000000, 0.32);
    this.player = this.add.image(x, y, "player").setOrigin(0.5, 0.95).setScale(CHAR_SCALE);
    this.lastPos.set(x, y);
    this.lastEmitted.set(x, y);

    this.targetRing = this.add.image(0, 0, "target-ring").setDepth(3).setVisible(false);
    this.highlight = this.add.ellipse(0, 0, 90, 30).setStrokeStyle(3, 0xffc857, 0.9).setDepth(3).setVisible(false);
    this.tweens.add({ targets: this.highlight, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
  }

  private buildByte(online: boolean) {
    this.byteShadow = this.add.ellipse(BYTE_POD.x, BYTE_POD.y + 2, 30, 9, 0x000000, 0.28).setDepth(BYTE_POD.y - 29);
    this.byte = this.add.image(BYTE_POD.x, BYTE_POD.y - 14, "byte-sleep").setOrigin(0.5, 1).setScale(BYTE_SCALE).setDepth(BYTE_POD.y);
    if (online) {
      this.byteState = "follow";
      this.byte.setTexture("byte-idle");
      this.bytePos.set(this.mover.x - 50, this.mover.y);
    } else {
      this.bytePos.set(BYTE_POD.x, BYTE_POD.y);
      this.tweens.add({ targets: this.byte, y: this.byte.y - 3, duration: 1800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
  }

  private buildShards(collected: string[]) {
    for (const s of SHARDS) {
      if (collected.includes(s.id)) continue;
      this.shardObjs.set(s.id, makeShard(this, s.x, s.y));
    }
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

  /* ------------------------------------------------------------ input + camera */

  private setupInput() {
    const kb = this.input.keyboard!;
    this.keys = kb.addKeys(
      { up: "UP", down: "DOWN", left: "LEFT", right: "RIGHT", w: "W", a: "A", s: "S", d: "D", e: "E", space: "SPACE", enter: "ENTER" },
      true,
    ) as Record<KeyName, Phaser.Input.Keyboard.Key>;

    // Event-based (not JustDown polling) so even very quick taps are never lost between frames.
    kb.on("keydown", (e: KeyboardEvent) => {
      if (!e.repeat && (e.key === "e" || e.key === "E")) this.interactQueued = true;
    });

    this.input.on("pointerdown", (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (bridge.locked || over.length) return;
      this.pendingInteract = null;
      this.setTarget(p.worldX, p.worldY);
    });
  }

  private setupCamera() {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD.w, WORLD.h);
    const lerp = useSettingsStore.getState().reducedMotion ? 1 : 0.1;
    cam.startFollow(this.player, true, lerp, lerp, 0, 30);
    this.applyZoom();
    this.scale.on("resize", this.applyZoom, this);
  }

  private applyZoom() {
    const { width, height } = this.scale;
    this.cameras.main.setZoom(Phaser.Math.Clamp(Math.min(width / 1150, height / 720), 0.55, 1.25));
  }

  private setTarget(x: number, y: number) {
    this.target = new Phaser.Math.Vector2(x, y);
    this.stuckMs = 0;
    this.targetRing.setPosition(x, y).setVisible(true).setAlpha(1).setScale(0.6);
    this.tweens.add({ targets: this.targetRing, scale: 1, alpha: 0.4, duration: 350 });
  }

  private clearTarget() {
    this.target = null;
    this.targetRing.setVisible(false);
  }

  private requestInteract(id: InteractableId) {
    if (bridge.locked) return;
    const it = INTERACTABLES.find((i) => i.id === id);
    if (!it) return;
    if (Phaser.Math.Distance.Between(this.mover.x, this.mover.y, it.x, it.y) <= it.radius) {
      this.doInteract(id);
    } else {
      this.pendingInteract = id;
      this.setTarget(it.x, it.y + 30);
    }
  }

  private doInteract(id: InteractableId) {
    this.pendingInteract = null;
    this.clearTarget();
    (this.mover.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
    const it = INTERACTABLES.find((i) => i.id === id);
    if (it) this.player.setFlipX(it.x < this.mover.x - 4);
    bus.emit("hub:interact", id);
  }

  /* ------------------------------------------------------------ state sync */

  private refreshWorldState() {
    const f = useGameStore.getState().flags;
    this.markers.nova?.setVisible(!f.met_nova);
    this.markers.pixel?.setVisible(!!f.met_nova && !f.met_pixel);
    this.markers.circuit?.setVisible(!!f.met_nova && !f.met_circuit);
    this.markers.board?.setVisible(!!f.met_pixel && !!f.met_circuit && !f.quiz_done);
    this.gateFill?.setFillStyle(f.quiz_done ? 0x3d8bff : 0x5b3fb8, f.quiz_done ? 0.5 : 0.35);
    if (f.byte_online && this.byteState === "pod") this.wakeByte();
  }

  private wakeByte() {
    if (this.byteState !== "pod") return;
    this.byteState = "waking";
    this.tweens.killTweensOf(this.byte);
    this.byte.setTexture("byte-excited");
    audio.play("levelup");
    if (this.hq) {
      const burst = this.add.particles(this.byte.x, this.byte.y - 20, "dot", {
        speed: { min: 80, max: 220 }, lifespan: 700, scale: { start: 0.6, end: 0 }, tint: [0x5ef2ff, 0xffc857], blendMode: Phaser.BlendModes.ADD, emitting: false,
      }).setDepth(5000);
      burst.explode(30);
      this.time.delayedCall(900, () => burst.destroy());
    }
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

  private setByteMood(mood: ByteMood) {
    if (this.byteState === "pod") return;
    const key = `byte-${mood}`;
    if (this.textures.exists(key)) this.byte.setTexture(key);
  }

  private collectShard(id: string, obj: Phaser.GameObjects.Container) {
    this.shardObjs.delete(id);
    audio.play("shard");
    this.tweens.add({ targets: obj, scale: 1.8, alpha: 0, duration: 380, onComplete: () => obj.destroy() });
    const burst = this.add.particles(obj.x, obj.y - 26, "dot", {
      speed: { min: 60, max: 200 }, lifespan: 650, scale: { start: 0.55, end: 0 }, tint: 0x5dffb0, blendMode: Phaser.BlendModes.ADD, emitting: false,
    }).setDepth(5000);
    burst.explode(26);
    this.time.delayedCall(800, () => burst.destroy());
    const t = addLabel(this, obj.x, obj.y - 50, "+25 XP", { size: 18, color: "#5dffb0", depth: 5000 });
    this.tweens.add({ targets: t, y: t.y - 50, alpha: 0, duration: 1100, onComplete: () => t.destroy() });
    useGameStore.getState().collectShard(id);
  }

  /* ------------------------------------------------------------ loop */

  update(time: number, delta: number) {
    const locked = bridge.locked;
    const kb = this.input.keyboard!;
    if (locked !== this.wasLocked) {
      this.wasLocked = locked;
      if (locked) {
        kb.disableGlobalCapture();
        kb.resetKeys();
        this.clearTarget();
        this.pendingInteract = null;
      } else {
        kb.enableGlobalCapture();
        kb.resetKeys();
        this.unlockedAt = time;
        if (this.byteState === "follow") this.byte.setTexture("byte-idle");
      }
    }

    const body = this.mover.body as Phaser.Physics.Arcade.Body;
    let vx = 0;
    let vy = 0;
    if (!locked) {
      const k = this.keys;
      if (k.left.isDown || k.a.isDown) vx -= 1;
      if (k.right.isDown || k.d.isDown) vx += 1;
      if (k.up.isDown || k.w.isDown) vy -= 1;
      if (k.down.isDown || k.s.isDown) vy += 1;
      if (vx || vy) {
        this.clearTarget();
        this.pendingInteract = null;
      } else if (this.target) {
        const dx = this.target.x - this.mover.x;
        const dy = this.target.y - this.mover.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 8) this.clearTarget();
        else {
          vx = dx / dist;
          vy = dy / dist;
        }
      }
      // Cooldown stops the key that closed a dialogue from instantly reopening it.
      if (this.interactQueued && this.nearId && time - this.unlockedAt > 400) this.doInteract(this.nearId);
    }
    this.interactQueued = false;

    const len = Math.hypot(vx, vy);
    if (len > 0) {
      vx /= len;
      vy /= len;
    }
    body.setVelocity(vx * SPEED, vy * SPEED);
    const moving = len > 0 && !locked;

    // Give up click-to-move when blocked by an obstacle
    if (this.target && moving) {
      const moved = Phaser.Math.Distance.Between(this.lastPos.x, this.lastPos.y, this.mover.x, this.mover.y);
      this.stuckMs = moved < 0.5 ? this.stuckMs + delta : 0;
      if (this.stuckMs > 300) {
        this.clearTarget();
        if (this.pendingInteract) {
          const it = INTERACTABLES.find((i) => i.id === this.pendingInteract)!;
          if (Phaser.Math.Distance.Between(this.mover.x, this.mover.y, it.x, it.y) <= it.radius * 1.5) this.doInteract(it.id);
          else this.pendingInteract = null;
        }
      }
    }
    this.lastPos.set(this.mover.x, this.mover.y);

    // Player visuals
    if (moving) this.walkT += delta;
    const stride = Math.sin(this.walkT * 0.018);
    const bob = moving ? -Math.abs(stride) * 5 : 0;
    this.player.setPosition(this.mover.x, this.mover.y + 7 + bob);
    this.player.setAngle(moving ? stride * 3 : 0);
    this.player.setScale(CHAR_SCALE, CHAR_SCALE * (moving ? 1 : 1 + Math.sin(time * 0.003) * 0.012));
    if (vx < -0.1) this.player.setFlipX(true);
    else if (vx > 0.1) this.player.setFlipX(false);
    this.player.setDepth(this.mover.y);
    this.playerShadow.setPosition(this.mover.x, this.mover.y + 8).setDepth(this.mover.y - 1).setScale(moving ? 1 - Math.abs(stride) * 0.12 : 1);

    // Walk-to-interact
    if (this.pendingInteract) {
      const it = INTERACTABLES.find((i) => i.id === this.pendingInteract)!;
      if (Phaser.Math.Distance.Between(this.mover.x, this.mover.y, it.x, it.y) <= it.radius * 0.8) this.doInteract(it.id);
    }

    // Nearest interactable
    if (!locked) {
      let best: Interactable | null = null;
      let bestD = Infinity;
      for (const it of INTERACTABLES) {
        const d = Phaser.Math.Distance.Between(this.mover.x, this.mover.y, it.x, it.y);
        if (d <= it.radius && d < bestD) {
          best = it;
          bestD = d;
        }
      }
      const id = best?.id ?? null;
      if (id !== this.nearId) {
        this.nearId = id;
        bus.emit("hub:near", best);
        if (best) this.highlight.setPosition(best.x, best.y + 8).setVisible(true);
        else this.highlight.setVisible(false);
      }
    }

    // Shards
    for (const [id, obj] of this.shardObjs) {
      if (Phaser.Math.Distance.Between(this.mover.x, this.mover.y, obj.x, obj.y) < 46) this.collectShard(id, obj);
    }

    this.updateByte(time, delta);

    for (const d of this.drones) {
      d.a += d.speed * delta;
      const x = PLAZA.x + Math.cos(d.a) * d.rx;
      const y = PLAZA.y + Math.sin(d.a) * d.ry;
      d.img.setPosition(x, y - 110 + Math.sin(time * 0.004 + d.a) * 4).setFlipX(Math.sin(d.a) * d.speed > 0);
      d.shadow.setPosition(x, y);
    }

    this.posEmitMs += delta;
    if (this.posEmitMs > 1500) {
      this.posEmitMs = 0;
      if (Phaser.Math.Distance.Between(this.lastEmitted.x, this.lastEmitted.y, this.mover.x, this.mover.y) > 20) {
        this.lastEmitted.set(this.mover.x, this.mover.y);
        bus.emit("hub:pos", { x: Math.round(this.mover.x), y: Math.round(this.mover.y) });
      }
    }
  }

  private updateByte(time: number, delta: number) {
    if (this.byteState !== "follow") return;
    const side = this.player.flipX ? 1 : -1;
    const tx = this.mover.x + side * 50;
    const ty = this.mover.y - 4;
    const k = Math.min(1, delta * 0.005);
    this.bytePos.x += (tx - this.bytePos.x) * k;
    this.bytePos.y += (ty - this.bytePos.y) * k;
    const hover = Math.sin(time * 0.004) * 6;
    this.byte.setPosition(this.bytePos.x, this.bytePos.y - 40 + hover).setDepth(this.bytePos.y + 1);
    this.byte.setAngle((tx - this.bytePos.x) * 0.08);
    this.byteShadow.setPosition(this.bytePos.x, this.bytePos.y + 4).setDepth(this.bytePos.y - 1).setScale(1 - hover * 0.02);
  }
}
