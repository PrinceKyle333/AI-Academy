# AI Academy: Train Your Own AI

*Collect Data. Train Intelligence. Build the Future.*

An educational adventure game that teaches AI and machine learning through gameplay. Built with Next.js, React, TypeScript, Tailwind CSS, Phaser 3, Framer Motion and Zustand.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start   # production
```

Controls: **WASD / arrow keys** to move, **click or tap** to walk, **E** (or tap the prompt) to interact.

## What's in Phase 1

- **Main menu**: animated parallax skyline, the ORION ring, Continue / New Game / Wardrobe / Settings.
- **Character creator / wardrobe**: name, skin tone, 6 hairstyles, 4 outfits, 5 accessories and color palettes. Some items unlock by level or achievement.
- **Intro cutscene**: ORION's fall and Professor Nova's invitation letter.
- **Nexus Academy hub (Phaser)**: an explorable top-down world with collisions, click-to-move, NPCs with quest markers, BYTE following you, the glitching ORION hologram, drones, particles and 3 hidden data shards.
- **Mission "First Day at the Academy"**: meet Nova (BYTE wakes up), meet Pixel and Circuit, then play the *Rules or Learning?* sorting challenge (AI vs ML), with stars, explanations and a learning summary.
- **Progression**: XP, levels, ranks, achievements, cosmetic unlocks, a trainer profile, and toasts for each reward.
- **Settings**: music and SFX volume, mute, graphics quality, reduced motion, text speed, reset progress.
- **Audio**: all procedural (WebAudio). There are no audio files.
- Progress auto-saves to `localStorage`.

## Architecture

```
app/                      Routes: / (menu), /create, /wardrobe, /academy
src/
  components/
    ui/                   Design system: Button, Panel, Modal, Controls, Toasts, Logo
    characters/           Avatar / BYTE renderers (React)
    screens/              MainMenu, CharacterCreator, AcademyScreen, Settings, Loading
    hud/                  HUD, DialogueBox, MissionBoard, OrientationChallenge, Profile, Intro
  game/                   Phaser only
    PhaserGame.tsx        Mounts the game (loaded client-side via next/dynamic)
    bus.ts                Typed React <-> Phaser event bus
    scenes/               BootScene (texture generation), HubScene (world + gameplay loop)
    world/                Layout data + procedural props (baked to textures once)
    textures.ts           SVG -> Phaser texture rasterization
  lib/svg/                Character art as SVG builders, shared by React and Phaser
  lib/audio.ts            Procedural music + SFX engine
  store/                  Zustand: gameStore (persisted progress), settingsStore, uiStore
  data/                   Missions, dialogue, cosmetics, achievements, progression curves
```

Design decisions:

- **One art source.** Characters are SVG builders, so the creator preview, dialogue portraits and in-world sprites always match.
- **Baked props.** World props are drawn once with Phaser Graphics and baked into textures, so the per-frame cost is cheap batched images.
- **Clear ownership.** React owns UI and overlays, and Phaser owns the world. They talk only through `game/bus.ts` and a shared `bridge.locked` flag that pauses input while a dialogue or modal is open.

## Roadmap

- **Phase 2**: world map and the region pipeline (Data Forest first), more mini-games.
- **Phase 3**: TensorFlow.js laboratories (image classification, regression, neural network builder) with real training, plus loss/accuracy charts.
- **Phase 4**: daily missions, more cosmetics and collectibles, polish.
