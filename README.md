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

## What's in Phase 3

- **Neural Network Lab**: a new region (opens after the Data Forest is restored) with server racks, three training stations wired to a Neural Core, its own music and 3 hidden shards.
- **Mission "Spark the Neurons"**: find Circuit, then power each station by training a real model. All training runs in the browser with TensorFlow.js (WebGL, with a CPU fallback), loaded only when a lab opens.
  - *Vision Bench*: draw circles, squares and triangles (or generate them), then train a small CNN. Live loss and validation-accuracy charts update each epoch, and a test pad shows the model's confidence as you draw. Drawings are centered and resized first (MNIST-style), and training adds flipped/shifted copies (data augmentation) with dropout, so the model learns shapes rather than where they were drawn.
  - *Prediction Console*: fit a line by hand with sliders, then let gradient descent do it. Pick a learning rate that is too small, just right or too big, and watch the loss settle or explode.
  - *Network Forge*: stack hidden layers, choose neurons and activations, and watch the decision boundary bend to solve two clusters, a checkerboard (XOR) and a bullseye.
- When all three stations are powered, the Neural Core comes online and ORION gets stronger.

## What's in Phase 4

- **Daily missions**: three tasks a day, picked from a pool by date (walk, talk, train, travel, earn stars...). Claim the rewards for XP, and keep a daily streak going.
- **AI Codex**: 18 collectible concept cards in 4 chapters, unlocked as you play, with a toast when a new card arrives.
- **New cosmetics**: a ponytail, a ranger outfit, a leaf crown and a neural headband, unlocked by streaks, regions and shards.
- **Polish**: region title cards on arrival, play stats (steps, talks, travels, challenges, 3-star runs), and 3 new achievements (Daily Duty, On a Roll, Bookworm).
- **Saves**: the save format is now v3. v1 and v2 saves are migrated automatically.

## What's in Phase 5

- **Classification City**: a neon city at night with hover cars, delivery drones, a fountain and 3 more shards. It opens once the Neural Network Lab is restored.
- **Mission "Who Goes There?"**: meet Sora and rebuild the City Sorter's three classifiers.
  - *Parcel Sorter*: build a decision tree by choosing yes/no questions about features (weight, fragile, size...). Each leaf answers with its majority dock, then the tree is tested on parcels it has never seen. Some clues only look useful.
  - *Census Kiosk*: k-nearest neighbors. Choose k for each newcomer and watch the neighbors vote. k = 1 gets fooled by outliers.
  - *Spam Filter*: slide a decision threshold over the model's spam scores. A live confusion matrix shows true/false positives and negatives against three targets.
- **Prediction Valley**: farmland at golden hour with windmills, a river and bridge, an orchard, wandering chickens and 3 more shards.
- **Mission "Tomorrow's Harvest"**: help Juniper light the Forecast Beacon.
  - *Harvest Forecast*: pick features for a least-squares forecast and compare training error with error on new fields. Junk features lower the training error but raise the real error.
  - *Curve Fitter*: slide a polynomial's degree from underfitting to overfitting, and watch the U-shaped validation curve.
  - *Orchard Groups*: k-means clustering, step by step (assign, move, repeat), then use the elbow chart to find how many kinds of tree there are.
- **Collectibles**: 11 Codex cards in two new chapters (Classification and Prediction), 10 new achievements, and new cosmetics: Neon Trenchcoat, Valley Overalls and City Shades.

## What's in Phase 6

- **Finale "Rebooting ORION"**: once every region is restored, rebuild ORION's learning pipeline in order (define, collect, clean, split, train, evaluate, deploy). Then choose the right tool for five real problems: classification, regression, clustering or simple rules.
- **Ending**: ORION's hologram becomes whole again, followed by an ending cutscene with a summary of your journey (stars, shards, Codex, achievements, steps).
- **Post-game**: NEXUS stays open. Replay challenges for 3 stars, finish the 32-card Codex and keep your daily streak.
- **Collectibles**: 3 Codex cards in a new chapter (The Big Picture), 3 achievements ("ORION Reborn", "Star Student" for 3 stars everywhere and "Shard Hoarder" for all 15 shards), and the ORION Halo.

## Architecture

```
app/                      Routes: / (menu), /create, /wardrobe, /academy (the game, every region)
src/
  components/
    ui/                   Design system: Button, Panel, Modal, Controls, Toasts, Logo
    characters/           Avatar / BYTE renderers (React)
    screens/              MainMenu, CharacterCreator, AcademyScreen, Settings, Loading
    hud/                  HUD, DialogueBox, MissionBoard, WorldMap, Profile, Intro,
                          mini-games (Orientation, Labeling, Cleaning) + ChallengeKit, Snapshot,
                          CodexModal, DailyModal, RegionBanner, MetricChart
    labs/                 TensorFlow.js labs: VisionBench, PredictionConsole, NetworkForge
    city/, valley/        Classification City and Prediction Valley mini-games (plain JS math)
    finale/               PipelineChallenge + EndingCutscene
  game/                   Phaser only
    PhaserGame.tsx        Mounts the game (loaded client-side via next/dynamic)
    bus.ts                Typed React <-> Phaser event bus
    scenes/               BootScene (textures), ExploreScene (shared gameplay loop),
                          HubScene, ForestScene, LabScene, CityScene, ValleyScene (one per region)
    world/                Per-region layouts + procedural props (baked to textures once)
    textures.ts           SVG -> Phaser texture rasterization
  lib/svg/                Character art as SVG builders, shared by React and Phaser
  lib/audio.ts            Procedural music + SFX engine
  lib/tf.ts               Lazy TensorFlow.js loader + seeded random helpers
  store/                  Zustand: gameStore (persisted progress), settingsStore, uiStore
  data/                   Regions, missions + challenges, dialogue, forest/city/valley content, codex, daily,
                          cosmetics, achievements, progression curves
```

Design decisions:

- **One art source.** Characters are SVG builders, so the creator preview, dialogue portraits and in-world sprites always match.
- **Baked props.** World props are drawn once with Phaser Graphics and baked into textures, so the per-frame cost is cheap batched images.
- **Clear ownership.** React owns UI and overlays, and Phaser owns the world. They talk only through `game/bus.ts` and a shared `bridge.locked` flag that pauses input while a dialogue or modal is open.

## Roadmap

- ~~**Phase 2**: world map and the region pipeline (Data Forest first), more mini-games.~~ Done.
- ~~**Phase 3**: TensorFlow.js laboratories (image classification, regression, neural network builder) with real training, plus loss/accuracy charts.~~ Done.
- ~~**Phase 4**: daily missions, more cosmetics and collectibles, polish.~~ Done.
- ~~**Phase 5**: Classification City and Prediction Valley.~~ Done.
- ~~**Phase 6**: the ORION finale, ending and post-game.~~ Done.
