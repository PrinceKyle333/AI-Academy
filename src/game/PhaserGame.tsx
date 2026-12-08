"use client";

import Phaser from "phaser";
import { useEffect, useRef } from "react";
import { BootScene } from "./scenes/BootScene";
import { HubScene } from "./scenes/HubScene";
import { ForestScene } from "./scenes/ForestScene";
import { LabScene } from "./scenes/LabScene";
import { CityScene } from "./scenes/CityScene";
import { ValleyScene } from "./scenes/ValleyScene";
import type { Appearance } from "@/types/game";

/** Mounts the Phaser game. Loaded with next/dynamic (ssr: false) so Phaser never runs on the server. */
export default function PhaserGame({ appearance }: { appearance: Appearance }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: ref.current,
      backgroundColor: "#05071a",
      scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
      physics: { default: "arcade", arcade: { debug: false } },
      render: { antialias: true, powerPreference: "high-performance" },
      fps: { target: 60 },
      input: { activePointers: 2 },
      banner: false,
      scene: [BootScene, HubScene, ForestScene, LabScene, CityScene, ValleyScene],
      callbacks: {
        preBoot: (g) => g.registry.set("appearance", appearance),
      },
    });
    // Handy for debugging and automated play-testing.
    (window as unknown as { __aiAcademyGame?: Phaser.Game }).__aiAcademyGame = game;
    return () => game.destroy(true);
    // The game is created once per mount; appearance changes happen on another route.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={ref} className="absolute inset-0 touch-none" />;
}
