import Phaser from "phaser";
import { bus, bridge } from "../bus";
import { addLabel, makeQuestMarker, makeShard } from "../world/props";
import { useGameStore } from "@/store/gameStore";
import { useSettingsStore } from "@/store/settingsStore";
import { CHARACTERS } from "@/data/characters";
import { REGIONS } from "@/data/regions";
import { audio } from "@/lib/audio";
import type { ByteMood, Interactable, InteractableId, RegionId } from "@/types/game";

export const SPEED = 235;
export const CHAR_SCALE = 0.42;
export const BYTE_SCALE = 0.38;

type KeyName = "up" | "down" | "left" | "right" | "w" | "a" | "s" | "d";
type Pos = { x: number; y: number };

export interface RegionConfig {
  region: RegionId;
  world: { w: number; h: number };
  spawn: Pos;
  interactables: Interactable[];
  shards: { id: string; x: number; y: number }[];
}

/**
 * Shared base for every explorable region: player movement (keyboard + click-to-move), BYTE following,
 * interactables, quest markers, shards, camera and the React bridge. Subclasses only build their world
 * and react to game flags.
 */
export abstract class ExploreScene extends Phaser.Scene {
  protected abstract readonly cfg: RegionConfig;

  protected mover!: Phaser.Physics.Arcade.Image;
  protected player!: Phaser.GameObjects.Image;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  protected byte!: Phaser.GameObjects.Image;
  private byteShadow!: Phaser.GameObjects.Ellipse;
  protected byteState: "pod" | "waking" | "follow" = "follow";
  protected bytePos = new Phaser.Math.Vector2();
  private keys!: Record<KeyName, Phaser.Input.Keyboard.Key>;
  private target: Phaser.Math.Vector2 | null = null;
  private targetRing!: Phaser.GameObjects.Image;
  private pendingInteract: InteractableId | null = null;
  private nearId: InteractableId | null = null;
  private highlight!: Phaser.GameObjects.Ellipse;
  protected markers: Record<InteractableId, Phaser.GameObjects.Container> = {};
  private shardObjs = new Map<string, Phaser.GameObjects.Container>();
  protected ambient?: Phaser.GameObjects.Particles.ParticleEmitter;
  protected walls: Phaser.GameObjects.Zone[] = [];
  private walkT = 0;
  private stuckMs = 0;
  private lastPos = new Phaser.Math.Vector2();
  private lastEmitted = new Phaser.Math.Vector2();
  private posEmitMs = 0;
  private wasLocked = false;
  private interactQueued = false;
  private unlockedAt = 0;
  private leaving = false;
  protected hq = true;
  protected cleanups: (() => void)[] = [];

  /* ------------------------------------------------------------ hooks for subclasses */

  /** Ground, landmarks, props and walls. Called before the player exists. */
  protected abstract buildWorld(): void;
  /** Re-sync markers and world visuals with the game flags. */
  protected abstract refreshWorldState(flags: Record<string, boolean>): void;
  /** Per-frame world animation (drones, critters...). */
  protected updateWorld(_time: number, _delta: number): void {}
  /** Where BYTE starts. Return false to keep BYTE asleep in a pod (hub only). */
  protected byteOnline(): boolean {
    return true;
  }
  protected onSceneEvent(_e: string): void {}

  /* ------------------------------------------------------------ lifecycle */

  init() {
    // Scenes are reused across travels: reset per-visit state.
    this.walls = [];
    this.markers = {};
    this.shardObjs = new Map();
    this.cleanups = [];
    this.target = null;
    this.pendingInteract = null;
    this.nearId = null;
    this.wasLocked = false;
    this.interactQueued = false;
    this.leaving = false;
    this.byteState = "follow";
  }

  create() {
    const settings = useSettingsStore.getState();
    this.hq = settings.graphics === "high" && !settings.reducedMotion;
    const state = useGameStore.getState();
    const { world } = this.cfg;

    this.physics.world.setBounds(40, 80, world.w - 80, world.h - 120);
    this.buildWorld();
    this.buildPlayer(state.positions[this.cfg.region] ?? this.cfg.spawn);
    this.buildByte(this.byteOnline());
    this.buildShards(state.shards);
    this.setupInput();
    this.setupCamera();
    this.refreshWorldState(state.flags);

    this.cleanups.push(
      useGameStore.subscribe((s, prev) => {
        if (s.flags !== prev.flags) this.refreshWorldState(s.flags);
      }),
      useSettingsStore.subscribe((s) => {
        this.ambient?.setVisible(s.graphics === "high" && !s.reducedMotion);
      }),
      bus.on("ui:interact", () => {
        if (this.nearId && !bridge.locked) this.doInteract(this.nearId);
      }),
      bus.on("scene:event", (e) => this.onSceneEvent(e)),
      bus.on("byte:mood", (m) => this.setByteMood(m)),
      bus.on("world:travel", (to) => this.leaveTo(to)),
    );
    const cleanup = () => {
      this.cleanups.forEach((fn) => fn());
      this.cleanups = [];
      this.scale.off("resize", this.applyZoom, this);
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup);

    this.cameras.main.fadeIn(700, 5, 7, 26);
    bus.emit("world:ready", this.cfg.region);
  }

  private leaveTo(to: RegionId) {
    const key = REGIONS[to].scene;
    if (!key || this.leaving) return;
    this.leaving = true;
    audio.play("open");
    const cam = this.cameras.main;
    cam.fadeOut(500, 5, 7, 26);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(key));
  }

  /* ------------------------------------------------------------ building blocks */

  protected wall(x: number, y: number, w: number, h: number) {
    const z = this.add.zone(x, y, w, h);
    this.physics.add.existing(z, true);
    this.walls.push(z);
  }

  /** An NPC with a name tag, idle breathing, click-to-talk and a quest marker. */
  protected addNpc(id: Exclude<keyof typeof CHARACTERS, "byte" | "orion" | "system">, x: number, y: number, i: number, flip = false) {
    this.add.ellipse(x, y + 2, 44, 12, 0x000000, 0.3).setDepth(y - 1);
    const img = this.add.image(x, y + 6, `npc-${id}`).setOrigin(0.5, 0.95).setScale(CHAR_SCALE).setDepth(y);
    img.setFlipX(flip);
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
    return img;
  }

  protected marker(id: InteractableId, x: number, y: number) {
    this.markers[id] = makeQuestMarker(this, x, y);
    return this.markers[id];
  }

  protected showMarker(id: InteractableId, visible: boolean) {
    this.markers[id]?.setVisible(visible);
  }

  private buildPlayer(pos: Pos) {
    const { world } = this.cfg;
    const x = Phaser.Math.Clamp(pos.x, 80, world.w - 80);
    const y = Phaser.Math.Clamp(pos.y, 120, world.h - 80);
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

  /** Subclasses that keep BYTE in a pod override this; by default BYTE follows the player. */
  protected buildByte(online: boolean) {
    this.byteShadow = this.add.ellipse(this.mover.x - 50, this.mover.y + 2, 30, 9, 0x000000, 0.28);
    this.byte = this.add.image(this.mover.x - 50, this.mover.y - 40, online ? "byte-idle" : "byte-sleep").setOrigin(0.5, 1).setScale(BYTE_SCALE);
    this.byteState = online ? "follow" : "pod";
    this.bytePos.set(this.mover.x - 50, this.mover.y);
  }

  /** Lets a subclass park BYTE somewhere (e.g. the hub's charging pod). */
  protected parkByte(x: number, y: number) {
    this.byteState = "pod";
    this.bytePos.set(x, y);
    this.byteShadow.setPosition(x, y + 2).setDepth(y - 29);
    this.byte.setTexture("byte-sleep").setPosition(x, y - 14).setDepth(y).setAngle(0);
    this.tweens.add({ targets: this.byte, y: this.byte.y - 3, duration: 1800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  private buildShards(collected: string[]) {
    for (const s of this.cfg.shards) {
      if (collected.includes(s.id)) continue;
      this.shardObjs.set(s.id, makeShard(this, s.x, s.y));
    }
  }

  /* ------------------------------------------------------------ input + camera */

  private setupInput() {
    const kb = this.input.keyboard!;
    this.keys = kb.addKeys({ up: "UP", down: "DOWN", left: "LEFT", right: "RIGHT", w: "W", a: "A", s: "S", d: "D" }, true) as Record<KeyName, Phaser.Input.Keyboard.Key>;

    // Event-based (not JustDown polling) so even very quick taps are never lost between frames.
    const onKey = (e: KeyboardEvent) => {
      if (!e.repeat && (e.key === "e" || e.key === "E")) this.interactQueued = true;
    };
    kb.on("keydown", onKey);
    this.cleanups.push(() => kb.off("keydown", onKey));

    const onPointer = (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (bridge.locked || this.leaving || over.length) return;
      this.pendingInteract = null;
      this.setTarget(p.worldX, p.worldY);
    };
    this.input.on("pointerdown", onPointer);
    this.cleanups.push(() => this.input.off("pointerdown", onPointer));
  }

  private setupCamera() {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.cfg.world.w, this.cfg.world.h);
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

  private findInteractable(id: InteractableId) {
    return this.cfg.interactables.find((i) => i.id === id);
  }

  /** Walk to an interactable, then interact (used for clicks on props and NPCs). */
  protected requestInteract(id: InteractableId) {
    if (bridge.locked) return;
    const it = this.findInteractable(id);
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
    const it = this.findInteractable(id);
    if (it) this.player.setFlipX(it.x < this.mover.x - 4);
    bus.emit("world:interact", id);
  }

  /* ------------------------------------------------------------ BYTE */

  protected setByteMood(mood: ByteMood) {
    if (this.byteState === "pod") return;
    const key = `byte-${mood}`;
    if (this.textures.exists(key)) this.byte.setTexture(key);
  }

  /** Fun pop of particles at a point (used for rewards and wake-ups). */
  protected burst(x: number, y: number, tint: number | number[], count = 26) {
    if (!this.hq) return;
    const b = this.add.particles(x, y, "dot", {
      speed: { min: 60, max: 210 }, lifespan: 700, scale: { start: 0.55, end: 0 }, tint, blendMode: Phaser.BlendModes.ADD, emitting: false,
    }).setDepth(5000);
    b.explode(count);
    this.time.delayedCall(850, () => b.destroy());
  }

  protected floatText(x: number, y: number, text: string, color: string) {
    const t = addLabel(this, x, y, text, { size: 18, color, depth: 5000 });
    this.tweens.add({ targets: t, y: t.y - 50, alpha: 0, duration: 1100, onComplete: () => t.destroy() });
  }

  private collectShard(id: string, obj: Phaser.GameObjects.Container) {
    this.shardObjs.delete(id);
    audio.play("shard");
    this.tweens.add({ targets: obj, scale: 1.8, alpha: 0, duration: 380, onComplete: () => obj.destroy() });
    this.burst(obj.x, obj.y - 26, 0x5dffb0);
    this.floatText(obj.x, obj.y - 50, "+25 XP", "#5dffb0");
    useGameStore.getState().collectShard(id);
  }

  /* ------------------------------------------------------------ loop */

  update(time: number, delta: number) {
    const locked = bridge.locked || this.leaving;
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
          const it = this.findInteractable(this.pendingInteract)!;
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
      const it = this.findInteractable(this.pendingInteract)!;
      if (Phaser.Math.Distance.Between(this.mover.x, this.mover.y, it.x, it.y) <= it.radius * 0.8) this.doInteract(it.id);
    }

    // Nearest interactable
    if (!locked) {
      let best: Interactable | null = null;
      let bestD = Infinity;
      for (const it of this.cfg.interactables) {
        const d = Phaser.Math.Distance.Between(this.mover.x, this.mover.y, it.x, it.y);
        if (d <= it.radius && d < bestD) {
          best = it;
          bestD = d;
        }
      }
      const id = best?.id ?? null;
      if (id !== this.nearId) {
        this.nearId = id;
        bus.emit("world:near", best);
        if (best) this.highlight.setPosition(best.x, best.y + 8).setVisible(true);
        else this.highlight.setVisible(false);
      }
    }

    for (const [id, obj] of this.shardObjs) {
      if (Phaser.Math.Distance.Between(this.mover.x, this.mover.y, obj.x, obj.y) < 46) this.collectShard(id, obj);
    }

    this.updateByte(time, delta);
    this.updateWorld(time, delta);

    this.posEmitMs += delta;
    if (this.posEmitMs > 1500 && !this.leaving) {
      this.posEmitMs = 0;
      if (Phaser.Math.Distance.Between(this.lastEmitted.x, this.lastEmitted.y, this.mover.x, this.mover.y) > 20) {
        this.lastEmitted.set(this.mover.x, this.mover.y);
        bus.emit("world:pos", { region: this.cfg.region, x: Math.round(this.mover.x), y: Math.round(this.mover.y) });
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
