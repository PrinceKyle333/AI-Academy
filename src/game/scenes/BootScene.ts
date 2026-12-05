import Phaser from "phaser";
import { bus } from "../bus";
import { isAlive, loadCharacterTextures, makeProceduralTextures } from "../textures";
import { displayFont } from "../world/props";
import { REGIONS } from "@/data/regions";
import { useGameStore } from "@/store/gameStore";
import type { Appearance } from "@/types/game";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  async create() {
    try {
      const appearance = this.registry.get("appearance") as Appearance;
      makeProceduralTextures(this);
      bus.emit("boot:progress", 0.1);
      try {
        await document.fonts.load(`700 16px ${displayFont()}`);
      } catch {
        /* font fallback is fine */
      }
      if (!isAlive(this)) return; // game destroyed while waiting for fonts
      await loadCharacterTextures(this, appearance, (p) => bus.emit("boot:progress", 0.1 + p * 0.85));
      if (!isAlive(this)) return; // game destroyed while loading
      bus.emit("boot:progress", 1);
      this.scene.start(REGIONS[useGameStore.getState().region]?.scene ?? "Hub");
    } catch (err) {
      console.error("[AI Academy] Boot failed", err);
    }
  }
}
