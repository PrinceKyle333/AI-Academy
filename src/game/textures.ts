import Phaser from "phaser";
import { avatarSvg } from "@/lib/svg/avatar";
import { byteSvg } from "@/lib/svg/byte";
import { svgDataUrl } from "@/lib/svg/color";
import { CHARACTERS } from "@/data/characters";
import type { Appearance, ByteMood } from "@/types/game";

export const BYTE_MOODS: ByteMood[] = ["idle", "happy", "confused", "sad", "excited", "sleep"];

/** False once the game has been destroyed (e.g. React Strict Mode's mount/unmount/mount in dev). */
export function isAlive(scene: Phaser.Scene): boolean {
  const game = scene.sys?.game as (Phaser.Game & { pendingDestroy?: boolean }) | undefined;
  return !!game && !game.pendingDestroy && !!game.renderer && !!scene.textures?.game;
}

function loadSvg(scene: Phaser.Scene, key: string, svg: string): Promise<void> {
  return new Promise((resolve) => {
    if (!isAlive(scene)) return resolve();
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const img = new Image();
    img.onload = () => {
      if (isAlive(scene)) scene.textures.addImage(key, img);
      resolve();
    };
    img.onerror = () => resolve(); // fall back gracefully; scene uses a generated placeholder
    img.src = svgDataUrl(svg);
  });
}

/** Rasterizes all SVG characters into Phaser textures. */
export async function loadCharacterTextures(scene: Phaser.Scene, player: Appearance, onProgress: (p: number) => void) {
  const jobs: [string, string][] = [
    ["player", avatarSvg(player, { scale: 2 })],
    ["npc-nova", avatarSvg(CHARACTERS.nova.appearance!, { scale: 2 })],
    ["npc-pixel", avatarSvg(CHARACTERS.pixel.appearance!, { scale: 2 })],
    ["npc-circuit", avatarSvg(CHARACTERS.circuit.appearance!, { scale: 2 })],
    ["npc-echo", avatarSvg(CHARACTERS.echo.appearance!, { scale: 2 })],
    ["npc-sora", avatarSvg(CHARACTERS.sora.appearance!, { scale: 2 })],
    ["npc-juniper", avatarSvg(CHARACTERS.juniper.appearance!, { scale: 2 })],
    ...BYTE_MOODS.map((m) => [`byte-${m}`, byteSvg(m, 120)] as [string, string]),
  ];
  let done = 0;
  await Promise.all(
    jobs.map(([key, svg]) =>
      loadSvg(scene, key, svg).then(() => {
        done++;
        onProgress(done / jobs.length);
      }),
    ),
  );
}

/** Small procedural textures drawn with Graphics. */
export function makeProceduralTextures(scene: Phaser.Scene) {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);

  // Soft glow dot for particles
  g.clear();
  for (let r = 8; r > 0; r--) {
    g.fillStyle(0xffffff, 0.12 + (8 - r) * 0.1);
    g.fillCircle(8, 8, r);
  }
  g.generateTexture("dot", 16, 16);

  // Digital lawn tile
  g.clear();
  g.fillStyle(0x0c1f33, 1).fillRect(0, 0, 64, 64);
  g.lineStyle(1, 0x123049, 1);
  g.strokeRect(0.5, 0.5, 63, 63);
  const blades: [number, number][] = [[8, 12], [22, 40], [40, 18], [52, 50], [30, 58], [12, 34], [56, 28], [36, 32]];
  g.lineStyle(1.5, 0x17405a, 1);
  for (const [x, y] of blades) g.lineBetween(x, y, x + 1.5, y - 5);
  g.fillStyle(0x2a6f86, 0.9);
  g.fillCircle(46, 8, 1.2);
  g.fillCircle(18, 52, 1.2);
  g.generateTexture("lawn", 64, 64);

  // Forest moss tile
  g.clear();
  g.fillStyle(0x12241c, 1).fillRect(0, 0, 64, 64);
  const tufts: [number, number][] = [[10, 14], [26, 44], [44, 20], [54, 52], [34, 60], [14, 36], [58, 30], [38, 34], [4, 56]];
  g.lineStyle(1.5, 0x1d3a2a, 1);
  for (const [x, y] of tufts) g.lineBetween(x, y, x - 2, y - 5).lineBetween(x, y, x + 2, y - 5);
  g.fillStyle(0x2a5a3e, 0.9).fillCircle(48, 8, 1.4).fillCircle(20, 54, 1.2).fillCircle(6, 26, 1);
  g.generateTexture("moss", 64, 64);

  // Lab floor tile
  g.clear();
  g.fillStyle(0x12153a, 1).fillRect(0, 0, 64, 64);
  g.lineStyle(1, 0x1c2152, 1).strokeRect(0.5, 0.5, 63, 63);
  g.lineStyle(1, 0x181d4a, 1).lineBetween(32, 0, 32, 64).lineBetween(0, 32, 64, 32);
  g.fillStyle(0x2c3a80, 1).fillCircle(32, 32, 1.6);
  g.generateTexture("labfloor", 64, 64);

  // City street tile
  g.clear();
  g.fillStyle(0x0f1030, 1).fillRect(0, 0, 64, 64);
  g.lineStyle(1, 0x191a46, 1).strokeRect(0.5, 0.5, 63, 63);
  g.fillStyle(0x16173f, 1).fillRect(4, 4, 26, 26).fillRect(34, 34, 26, 26);
  g.fillStyle(0xff6fb5, 0.35).fillCircle(32, 32, 1.4);
  g.generateTexture("street", 64, 64);

  // Valley meadow tile
  g.clear();
  g.fillStyle(0x1c2418, 1).fillRect(0, 0, 64, 64);
  const grass: [number, number][] = [[8, 12], [24, 42], [42, 18], [54, 50], [32, 58], [12, 32], [58, 28], [36, 34], [6, 54], [48, 6]];
  g.lineStyle(1.5, 0x2c3a22, 1);
  for (const [x, y] of grass) g.lineBetween(x, y, x - 2, y - 6).lineBetween(x, y, x + 1, y - 7);
  g.fillStyle(0x6b7a3a, 0.7).fillCircle(46, 40, 1.3).fillCircle(18, 22, 1.1);
  g.fillStyle(0xffc857, 0.45).fillCircle(28, 10, 1.1);
  g.generateTexture("meadow", 64, 64);

  // Invisible physics body
  g.clear();
  g.fillStyle(0xffffff, 0).fillRect(0, 0, 4, 4);
  g.generateTexture("px", 4, 4);

  // Delivery drone
  g.clear();
  g.fillStyle(0x2c3a80, 1).fillRoundedRect(6, 8, 28, 12, 6);
  g.fillStyle(0x5ef2ff, 1).fillCircle(20, 14, 3);
  g.lineStyle(2, 0x8f9bd0, 1).lineBetween(2, 6, 14, 6).lineBetween(26, 6, 38, 6);
  g.fillStyle(0xffc857, 1).fillRect(14, 20, 12, 7);
  g.generateTexture("drone", 40, 30);

  // Ground-target ring
  g.clear();
  g.lineStyle(3, 0x5ef2ff, 1).strokeEllipse(24, 12, 44, 20);
  g.generateTexture("target-ring", 48, 24);

  g.destroy();
}
