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

## What's in Phase 2

- **World map**: opens from the World Gate (or the HUD map button once orientation is done). It shows the region network, what each region teaches, your mission stars and shards there, and fast travel between unlocked regions. Later regions appear locked until the one before them is restored.
- **Region pipeline**: every explorable area extends one shared `ExploreScene` (movement, BYTE, interactables, quest markers, shards, camera, React bridge). A new region is a layout file, a scene subclass and an entry in `data/regions.ts`.
- **Data Forest**: a new region with a stream and bridge, Echo's field camp, the Great Data Tree, six camera traps, wandering rabbits and squirrels, fireflies, its own music and 3 more hidden shards.
- **Mission "Seeds of Data"**: meet Echo, collect samples from 6 camera traps, label them, then clean the dataset. The Great Data Tree lights up when you finish, and ORION's signal strengthens back at the academy.
- **New mini-games**:
  - *Label the Samples*: label camera-trap photos as bird, rabbit or squirrel, including night-vision, tiny and half-in-frame shots. Blurry and empty photos go to "Unclear".
  - *Data Detective*: find the mislabeled, duplicate and corrupted files in a dataset. Then read a class-balance chart, work out why the model ignores rabbits, and fix it.
- **Progression**: 6 new achievements, per-region shard tracking, and a mission list in the trainer profile.
- **Saves**: the save format is now v2 (current region plus a position per region). v1 saves are migrated automatically.

## Architecture

```
app/                      Routes: / (menu), /create, /wardrobe, /academy (the game, every region)
src/
  components/
    ui/                   Design system: Button, Panel, Modal, Controls, Toasts, Logo
    characters/           Avatar / BYTE renderers (React)
    screens/              MainMenu, CharacterCreator, AcademyScreen, Settings, Loading
    hud/                  HUD, DialogueBox, MissionBoard, WorldMap, Profile, Intro,
                          mini-games (Orientation, Labeling, Cleaning) + ChallengeKit, Snapshot
  game/                   Phaser only
    PhaserGame.tsx        Mounts the game (loaded client-side via next/dynamic)
    bus.ts                Typed React <-> Phaser event bus
    scenes/               BootScene (textures), ExploreScene (shared gameplay loop),
                          HubScene, ForestScene (one per region)
    world/                Per-region layouts + procedural props (baked to textures once)
    textures.ts           SVG -> Phaser texture rasterization
  lib/svg/                Character art as SVG builders, shared by React and Phaser
  lib/audio.ts            Procedural music + SFX engine
  store/                  Zustand: gameStore (persisted progress), settingsStore, uiStore
  data/                   Regions, missions + challenges, dialogue, forest content,
                          cosmetics, achievements, progression curves
```

Design decisions:

- **One art source.** Characters are SVG builders, so the creator preview, dialogue portraits and in-world sprites always match.
- **Baked props.** World props are drawn once with Phaser Graphics and baked into textures, so the per-frame cost is cheap batched images.
- **Clear ownership.** React owns UI and overlays, and Phaser owns the world. They talk only through `game/bus.ts` and a shared `bridge.locked` flag that pauses input while a dialogue or modal is open.

## Roadmap

- ~~**Phase 2**: world map and the region pipeline (Data Forest first), more mini-games.~~ Done.
- **Phase 3**: TensorFlow.js laboratories (image classification, regression, neural network builder) with real training, plus loss/accuracy charts.
- **Phase 4**: daily missions, more cosmetics and collectibles, polish.
- **Phase 5**: Classification City and Prediction Valley.
- **Phase 6**: the ORION finale, ending and post-game.
