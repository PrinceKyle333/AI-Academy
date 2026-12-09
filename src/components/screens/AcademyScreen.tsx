"use client";

import { AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { LoadingScreen } from "./LoadingScreen";
import { SettingsModal } from "./SettingsModal";
import { HUD } from "@/components/hud/HUD";
import { DialogueBox } from "@/components/hud/DialogueBox";
import { MissionBoard } from "@/components/hud/MissionBoard";
import { OrientationChallenge } from "@/components/hud/OrientationChallenge";
import { LabelingChallenge } from "@/components/hud/LabelingChallenge";
import { CleaningChallenge } from "@/components/hud/CleaningChallenge";
import { WorldMap } from "@/components/hud/WorldMap";
import { CodexModal } from "@/components/hud/CodexModal";
import { DailyModal } from "@/components/hud/DailyModal";
import { RegionBanner } from "@/components/hud/RegionBanner";
import { VisionBench } from "@/components/labs/VisionBench";
import { PredictionConsole } from "@/components/labs/PredictionConsole";
import { NetworkForge } from "@/components/labs/NetworkForge";
import { ParcelSorter } from "@/components/city/ParcelSorter";
import { CensusKiosk } from "@/components/city/CensusKiosk";
import { SpamFilter } from "@/components/city/SpamFilter";
import { HarvestForecast } from "@/components/valley/HarvestForecast";
import { CurveFitter } from "@/components/valley/CurveFitter";
import { OrchardGroups } from "@/components/valley/OrchardGroups";
import { PipelineChallenge } from "@/components/finale/PipelineChallenge";
import { EndingCutscene } from "@/components/finale/EndingCutscene";
import { IntroCutscene } from "@/components/hud/IntroCutscene";
import { ProfileModal } from "@/components/hud/ProfileModal";
import { bus, bridge } from "@/game/bus";
import { ARRIVAL, DORM } from "@/game/world/hubLayout";
import { F_SPAWN } from "@/game/world/forestLayout";
import { L_SPAWN } from "@/game/world/labLayout";
import { C_SPAWN } from "@/game/world/cityLayout";
import { V_SPAWN } from "@/game/world/valleyLayout";
import { dialogueFor } from "@/data/dialogue";
import { CHALLENGES, TRAP_IDS, sampleFlag } from "@/data/missions";
import { REGIONS, isRegionOpen } from "@/data/regions";
import { CHARACTERS } from "@/data/characters";
import { CODEX, unlockedCodex } from "@/data/codex";
import { audio } from "@/lib/audio";
import { useGameStore } from "@/store/gameStore";
import { toast } from "@/store/uiStore";
import type { DialogueLine, Interactable, InteractableId, RegionId } from "@/types/game";

const PhaserGame = dynamic(() => import("@/game/PhaserGame"), { ssr: false });

const ARRIVALS: Partial<Record<RegionId, { x: number; y: number }>> = { hub: ARRIVAL, forest: F_SPAWN, lab: L_SPAWN, city: C_SPAWN, valley: V_SPAWN };

type ChallengeId =
  | "orientation" | "df-label" | "df-clean"
  | "lab-vision" | "lab-regress" | "lab-forge"
  | "cc-tree" | "cc-knn" | "cc-filter"
  | "pv-forecast" | "pv-curve" | "pv-cluster"
  | "core-pipeline";

const LAB_STATIONS: Record<string, ChallengeId> = { vision: "lab-vision", regress: "lab-regress", forge: "lab-forge" };
const CITY_STATIONS: Record<string, ChallengeId> = { tree: "cc-tree", knn: "cc-knn", filter: "cc-filter" };
const VALLEY_STATIONS: Record<string, ChallengeId> = { forecast: "pv-forecast", curve: "pv-curve", cluster: "pv-cluster" };

/** Field challenges that each power one third of a region's landmark. */
const FIELD: Partial<Record<ChallengeId, { flag: string; ach: string; group: string[]; speaker: "circuit" | "sora" | "juniper"; praise: string; landmark: string; boss: string }>> = {
  "lab-vision": { flag: "vision_done", ach: "sharp_eyes", group: ["vision_done", "regress_done", "forge_done"], speaker: "circuit", praise: "A network that turns pixels into shapes. That's computer vision, rookie.", landmark: "The Neural Core", boss: "That's all three. Come find me at the core. Let's bring it online." },
  "lab-regress": { flag: "regress_done", ach: "gradient_surfer", group: ["vision_done", "regress_done", "forge_done"], speaker: "circuit", praise: "Your model can predict numbers it has never seen. Prediction Valley's farmers would love you.", landmark: "The Neural Core", boss: "That's all three. Come find me at the core. Let's bring it online." },
  "lab-forge": { flag: "forge_done", ach: "deep_thinker", group: ["vision_done", "regress_done", "forge_done"], speaker: "circuit", praise: "You designed a network yourself. Hidden layers, activations, the works.", landmark: "The Neural Core", boss: "That's all three. Come find me at the core. Let's bring it online." },
  "cc-tree": { flag: "tree_done", ach: "tree_master", group: ["tree_done", "knn_done", "filter_done"], speaker: "sora", praise: "Parcels heading to the right docks again! A decision tree you can actually read. Love it.", landmark: "The City Sorter", boss: "That's all three classifiers! Meet me at the Sorter and we'll reboot it." },
  "cc-knn": { flag: "knn_done", ach: "good_neighbor", group: ["tree_done", "knn_done", "filter_done"], speaker: "sora", praise: "The census is sorted. Turns out you really can judge people by their neighbors. Sort of.", landmark: "The City Sorter", boss: "That's all three classifiers! Meet me at the Sorter and we'll reboot it." },
  "cc-filter": { flag: "filter_done", ach: "spam_slayer", group: ["tree_done", "knn_done", "filter_done"], speaker: "sora", praise: "Grandma's messages get through and the scams don't. That's a well-tuned threshold.", landmark: "The City Sorter", boss: "That's all three classifiers! Meet me at the Sorter and we'll reboot it." },
  "pv-forecast": { flag: "forecast_done", ach: "forecaster", group: ["forecast_done", "curve_done", "cluster_done"], speaker: "juniper", praise: "Rain, sun and soil. Simple clues, honest forecast. The farmers will be thrilled.", landmark: "The Forecast Beacon", boss: "That's everything! Come find me by the farm and we'll light the Beacon." },
  "pv-curve": { flag: "curve_done", ach: "curve_whisperer", group: ["forecast_done", "curve_done", "cluster_done"], speaker: "juniper", praise: "A curve that follows the pattern, not the noise. Now we know when the sunflowers will be ready.", landmark: "The Forecast Beacon", boss: "That's everything! Come find me by the farm and we'll light the Beacon." },
  "pv-cluster": { flag: "cluster_done", ach: "pattern_finder", group: ["forecast_done", "curve_done", "cluster_done"], speaker: "juniper", praise: "Three kinds of trees, found without a single label. My grandmother would be proud.", landmark: "The Forecast Beacon", boss: "That's everything! Come find me by the farm and we'll light the Beacon." },
};

interface ActiveDialogue {
  lines: DialogueLine[];
  onDone: () => void;
}

const L = (speaker: DialogueLine["speaker"], text: string, extra: Partial<DialogueLine> = {}): DialogueLine => ({ speaker, text, ...extra });

export function AcademyScreen() {
  const router = useRouter();
  const appearance = useGameStore((s) => s.appearance);
  const region = useGameStore((s) => s.region);
  const introSeen = useGameStore((s) => !!s.flags.intro_seen);
  const metNova = useGameStore((s) => !!s.flags.met_nova);

  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [traveling, setTraveling] = useState(false);
  const [near, setNear] = useState<Interactable | null>(null);
  const [dialogue, setDialogue] = useState<ActiveDialogue | null>(null);
  const [boardOpen, setBoardOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [challenge, setChallenge] = useState<ChallengeId | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [dailyOpen, setDailyOpen] = useState(false);
  const [banner, setBanner] = useState<RegionId | null>(null);
  const [ending, setEnding] = useState(false);
  const [controlsHint, setControlsHint] = useState(true);

  const locked = !ready || !introSeen || !!dialogue || boardOpen || mapOpen || !!challenge || settingsOpen || profileOpen || codexOpen || dailyOpen || ending;

  useEffect(() => {
    bridge.locked = locked;
  }, [locked]);

  useEffect(() => {
    audio.setTheme(REGIONS[region].music);
  }, [region]);

  // Daily missions roll over at local midnight.
  useEffect(() => {
    useGameStore.getState().ensureDaily();
    const id = setInterval(() => useGameStore.getState().ensureDaily(), 60000);
    return () => clearInterval(id);
  }, []);

  // Announce newly unlocked Codex cards (and the collector achievement).
  useEffect(
    () =>
      useGameStore.subscribe((s, prev) => {
        if (s.flags === prev.flags) return;
        const fresh = unlockedCodex(s.flags).filter((c) => !s.codexSeen.includes(c.id));
        if (!fresh.length) return;
        s.markCodexSeen(fresh.map((c) => c.id));
        if (s.hasSave && s.flags.intro_seen) {
          toast({ kind: "info", title: fresh.length > 1 ? `${fresh.length} Codex cards unlocked` : `Codex card: ${fresh[0].title}`, detail: "Open the AI Codex from the top bar." });
        }
        if (unlockedCodex(s.flags).length >= Math.ceil(CODEX.length / 2)) s.unlockAchievement("codex_half");
      }),
    [],
  );

  useEffect(() => {
    const t = setTimeout(() => setControlsHint(false), 12000);
    return () => clearTimeout(t);
  }, [ready, introSeen]);

  const say = useCallback((lines: DialogueLine[], onDone: () => void = () => {}) => {
    setDialogue({
      lines,
      onDone: () => {
        onDone();
        bus.emit("byte:mood", "idle");
      },
    });
  }, []);

  /* ------------------------------------------------------------ travel */

  const travel = useCallback((to: RegionId) => {
    const s = useGameStore.getState();
    if (to === s.region || !isRegionOpen(to, s.flags)) return;
    setMapOpen(false);
    setNear(null);
    setProgress(1);
    setTraveling(true);
    setReady(false);
    s.travel(to, ARRIVALS[to] ?? null);
    bus.emit("world:travel", to);
  }, []);

  const onRegionReady = useCallback(
    (r: RegionId) => {
      setReady(true);
      setTraveling(false);
      setBanner(r);
      const s = useGameStore.getState();
      if (r === "forest" && !s.flags.visited_forest) {
        s.setFlags(["visited_forest"]);
        s.unlockAchievement("explorer");
        say([
          L("byte", "Whoa... the Data Forest! Every leaf is humming with data. My sensors are tingling!", { mood: "excited" }),
          L("byte", "Professor Nova said a researcher named Echo is camped somewhere near here. Let's find her!", { mood: "happy" }),
        ]);
      }
      if (r === "lab" && !s.flags.visited_lab) {
        s.setFlags(["visited_lab"]);
        say([
          L("byte", "The Neural Network Lab! Look at all those servers... it smells like warm electronics. I love it.", { mood: "excited" }),
          L("byte", "That dark hologram in the middle must be the Neural Core. Circuit's right next to it!", { mood: "happy" }),
        ]);
      }
      if (r === "city" && !s.flags.visited_city) {
        s.setFlags(["visited_city"]);
        say([
          L("byte", "Classification City! Neon signs, hover cars... and everything is labeled! I feel right at home.", { mood: "excited" }),
          L("byte", "That big tower in the plaza must be the City Sorter. Someone's standing next to it. Let's go!", { mood: "happy" }),
        ]);
      }
      if (r === "valley" && !s.flags.visited_valley) {
        s.setFlags(["visited_valley"]);
        say([
          L("byte", "Prediction Valley! Windmills, wheat, chickens... is that a CHICKEN? I've never classified a chicken before!", { mood: "excited" }),
          L("byte", "There's someone by the farmhouse, just north of here. That must be Juniper.", { mood: "happy" }),
        ]);
      }
    },
    [say],
  );

  /* ------------------------------------------------------------ interactions */

  const collectSample = useCallback(
    (trapId: string) => {
      const s = useGameStore.getState();
      s.setFlags([sampleFlag(trapId)]);
      audio.play("shard");
      bus.emit("scene:event", `sample:${trapId}`);
      const f = useGameStore.getState().flags;
      const n = TRAP_IDS.filter((t) => f[sampleFlag(t)]).length;
      toast({ kind: "sample", title: `Sample ${n}/${TRAP_IDS.length} collected`, detail: n < TRAP_IDS.length ? "Photos saved to BYTE's memory." : "That's every camera!" });
      s.grantXp(5);
      if (n === TRAP_IDS.length) {
        s.unlockAchievement("data_collector");
        say([L("byte", "That's all six cameras! I'm holding SO many photos. Let's take them to the labeling table by Echo's tent.", { mood: "excited" })]);
      }
    },
    [say],
  );

  const handleInteract = useCallback(
    (id: InteractableId) => {
      const store = useGameStore.getState();
      const f = store.flags;
      const r = store.region;

      if (r === "hub") {
        if (id === "board") return setBoardOpen(true);
        if (id === "dorm") {
          store.setPosition("hub", { x: DORM.x, y: DORM.y + 80 });
          router.push("/wardrobe");
          return;
        }
        if (id === "gate" && f.quiz_done) return setMapOpen(true);
        if (id === "orion" && f.finale_nova && !f.pipeline_done) return setChallenge("core-pipeline");
      }
      if (r === "forest") {
        if (id === "fgate") return setMapOpen(true);
        if (id === "station" && f.met_echo && TRAP_IDS.every((t) => f[sampleFlag(t)])) return setChallenge("df-label");
        if (id === "tree" && f.label_done) return setChallenge("df-clean");
        if (id.startsWith("trap-") && f.met_echo && !f[sampleFlag(id)]) return collectSample(id);
      }
      if (r === "lab") {
        if (id === "lgate") return setMapOpen(true);
        if (LAB_STATIONS[id] && f.lab_circuit) return setChallenge(LAB_STATIONS[id]);
      }
      if (r === "city") {
        if (id === "cgate") return setMapOpen(true);
        if (CITY_STATIONS[id] && f.city_sora) return setChallenge(CITY_STATIONS[id]);
      }
      if (r === "valley") {
        if (id === "vgate") return setMapOpen(true);
        if (VALLEY_STATIONS[id] && f.valley_juniper) return setChallenge(VALLEY_STATIONS[id]);
      }

      const result = dialogueFor(id, { name: store.appearance.name, flags: f, region: r });
      if (!result) return;
      const who = (CHARACTERS as Record<string, { name: string }>)[id]?.name;
      say(result.lines, () => {
        const s = useGameStore.getState();
        if (result.setFlags) s.setFlags(result.setFlags);
        result.achievements?.forEach((a) => s.unlockAchievement(a));
        if (result.xp) s.grantXp(result.xp, who ? `Talked with ${who}` : "Discovery");
        if (who) s.bumpStat("talks");
        const nf = useGameStore.getState().flags;
        if (nf.met_pixel && nf.met_circuit) s.unlockAchievement("socialite");
      });
    },
    [router, say, collectSample],
  );

  useEffect(() => {
    const offs = [
      bus.on("boot:progress", setProgress),
      bus.on("world:ready", onRegionReady),
      bus.on("world:near", setNear),
      bus.on("world:interact", handleInteract),
      bus.on("world:pos", (p) => {
        const s = useGameStore.getState();
        const prev = s.positions[p.region];
        // ~40 world pixels per step; ignore jumps (travel, respawn)
        if (prev) {
          const d = Math.hypot(p.x - prev.x, p.y - prev.y);
          if (d < 600) s.bumpStat("steps", Math.round(d / 40));
        }
        s.setPosition(p.region, { x: p.x, y: p.y });
      }),
    ];
    return () => offs.forEach((off) => off());
  }, [handleInteract, onRegionReady]);

  /* ------------------------------------------------------------ challenge results */

  const finishChallenge = (id: ChallengeId, stars: number, score: number) => {
    const s = useGameStore.getState();
    const res = s.completeMission(id, stars, score);
    if (res.xp > 0) toast({ kind: "xp", title: `+${res.xp} XP`, detail: `${CHALLENGES[id].title} · ${stars} star${stars > 1 ? "s" : ""}` });
    setChallenge(null);

    if (id === "orientation") {
      const firstTime = !s.flags.quiz_done;
      s.setFlags(["quiz_done"]);
      if (res.firstClear) s.unlockAchievement("first_day");
      if (stars === 3) s.unlockAchievement("perfect_sort");
      if (firstTime) {
        say([
          L("byte", `${stars === 3 ? "PERFECT score! " : ""}We did it! You know the difference between AI that follows rules and AI that learns!`, { mood: "excited" }),
          L("byte", "And look: the World Gate just lit up! It's open to the Data Forest. Let's go when you're ready. There are data shards around the academy too...", { mood: "happy" }),
        ]);
      }
    }

    if (id === "df-label") {
      const firstTime = !s.flags.label_done;
      s.setFlags(["label_done"]);
      if (stars === 3) s.unlockAchievement("label_master");
      if (firstTime) {
        say([
          L("echo", "Every photo labeled. That's a real, labeled dataset now: examples plus answers."),
          L("echo", "One more step before training. The dataset at the Great Data Tree is messy. Head north across the bridge and clean it up."),
          L("byte", "Cleaning! I'll get my tiny digital broom.", { mood: "happy" }),
        ]);
      }
    }

    if (id === "df-clean") {
      const firstTime = !s.flags.clean_done;
      s.setFlags(["clean_done"]);
      if (stars === 3) s.unlockAchievement("data_detective");
      if (firstTime) {
        say(
          [
            L("system", "UPLOADING CLEAN DATASET... 130 labeled photos · 3 classes · balanced ✓", { event: "tree_restore" }),
            L("byte", "Training... training... I'm learning from all our photos too!", { mood: "excited" }),
            L("player", "Okay BYTE. What's this?"),
            L("byte", "Long ears. Fluffy tail. Hops away from you specifically. That is a RABBIT. 94% confidence!", { mood: "excited" }),
            L("player", "And my badge?"),
            L("byte", "...Still a sandwich. I wasn't trained on badges. Data, remember?", { mood: "confused" }),
            L("echo", `Ha! Exactly right. You did it, ${s.appearance.name}. The Great Data Tree is awake, and a piece of ORION's knowledge with it.`),
            L("echo", "Go tell Professor Nova. I'll keep watching the cameras. And come back anytime: the forest likes you."),
          ],
          () => {
            const st = useGameStore.getState();
            st.setFlags(["forest_restored"]);
            st.unlockAchievement("forest_restored");
          },
        );
      }
    }

    const field = FIELD[id];
    if (field) {
      const firstTime = !s.flags[field.flag];
      s.setFlags([field.flag]);
      if (stars === 3) s.unlockAchievement(field.ach);
      if (firstTime) {
        const f = useGameStore.getState().flags;
        const left = field.group.filter((x) => !f[x]).length;
        say([
          L(field.speaker, field.praise),
          left > 0
            ? L("byte", `${field.landmark} just got brighter! ${left} to go.`, { mood: "excited" })
            : L(field.speaker, field.boss),
        ]);
      }
    }

    if (id === "core-pipeline") {
      const firstTime = !s.flags.pipeline_done;
      s.setFlags(["pipeline_done"]);
      if (firstTime) {
        say(
          [
            L("system", "ORION LEARNING PIPELINE — REBUILT · 7/7 STEPS · TOOLS CALIBRATED"),
            L("nova", `Now, ${s.appearance.name}. Send the pipeline to ORION.`),
            L("system", "REBOOTING ORION...", { event: "orion_reboot" }),
            L("orion", "...SIGNAL INTEGRITY: 100%. ALL CLUSTERS ONLINE. LEARNING: ACTIVE."),
            L("byte", "IT WORKED! ORION is back! ORION IS BACK!", { mood: "excited" }),
          ],
          () => {
            const st = useGameStore.getState();
            st.setFlags(["orion_restored"]);
            st.unlockAchievement("orion_restored");
            setEnding(true);
          },
        );
      }
    }
  };

  const regionName = REGIONS[region].name;

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-night-950">
      <PhaserGame appearance={appearance} />

      {ready && introSeen && (
        <HUD
          near={dialogue ? null : near}
          hideBottom={!!dialogue}
          showControls={controlsHint && !metNova && !dialogue}
          onProfile={() => setProfileOpen(true)}
          onSettings={() => setSettingsOpen(true)}
          onMap={() => setMapOpen(true)}
          onCodex={() => setCodexOpen(true)}
          onDaily={() => setDailyOpen(true)}
          onMenu={() => router.push("/")}
        />
      )}

      <AnimatePresence>
        {dialogue && (
          <DialogueBox
            key={dialogue.lines[0].text}
            lines={dialogue.lines}
            player={appearance}
            onLine={(line) => {
              if (line.speaker === "byte" && line.mood) bus.emit("byte:mood", line.mood);
              if (line.event) bus.emit("scene:event", line.event);
            }}
            onComplete={() => {
              const d = dialogue;
              setDialogue(null);
              d.onDone();
            }}
          />
        )}
      </AnimatePresence>

      <MissionBoard
        open={boardOpen}
        onClose={() => setBoardOpen(false)}
        onStart={() => {
          setBoardOpen(false);
          setChallenge("orientation");
        }}
        onOpenMap={() => {
          setBoardOpen(false);
          setMapOpen(true);
        }}
      />
      <WorldMap open={mapOpen} onClose={() => setMapOpen(false)} onTravel={travel} />
      <AnimatePresence>
        {challenge === "orientation" && <OrientationChallenge key="orientation" onExit={() => setChallenge(null)} onFinish={(st, sc) => finishChallenge("orientation", st, sc)} />}
        {challenge === "df-label" && <LabelingChallenge key="df-label" onExit={() => setChallenge(null)} onFinish={(st, sc) => finishChallenge("df-label", st, sc)} />}
        {challenge === "df-clean" && <CleaningChallenge key="df-clean" onExit={() => setChallenge(null)} onFinish={(st, sc) => finishChallenge("df-clean", st, sc)} />}
        {challenge === "lab-vision" && <VisionBench key="lab-vision" onExit={() => setChallenge(null)} onFinish={(st, sc) => finishChallenge("lab-vision", st, sc)} />}
        {challenge === "lab-regress" && <PredictionConsole key="lab-regress" onExit={() => setChallenge(null)} onFinish={(st, sc) => finishChallenge("lab-regress", st, sc)} />}
        {challenge === "lab-forge" && <NetworkForge key="lab-forge" onExit={() => setChallenge(null)} onFinish={(st, sc) => finishChallenge("lab-forge", st, sc)} />}
        {challenge === "cc-tree" && <ParcelSorter key="cc-tree" onExit={() => setChallenge(null)} onFinish={(st, sc) => finishChallenge("cc-tree", st, sc)} />}
        {challenge === "cc-knn" && <CensusKiosk key="cc-knn" onExit={() => setChallenge(null)} onFinish={(st, sc) => finishChallenge("cc-knn", st, sc)} />}
        {challenge === "cc-filter" && <SpamFilter key="cc-filter" onExit={() => setChallenge(null)} onFinish={(st, sc) => finishChallenge("cc-filter", st, sc)} />}
        {challenge === "pv-forecast" && <HarvestForecast key="pv-forecast" onExit={() => setChallenge(null)} onFinish={(st, sc) => finishChallenge("pv-forecast", st, sc)} />}
        {challenge === "pv-curve" && <CurveFitter key="pv-curve" onExit={() => setChallenge(null)} onFinish={(st, sc) => finishChallenge("pv-curve", st, sc)} />}
        {challenge === "pv-cluster" && <OrchardGroups key="pv-cluster" onExit={() => setChallenge(null)} onFinish={(st, sc) => finishChallenge("pv-cluster", st, sc)} />}
        {challenge === "core-pipeline" && <PipelineChallenge key="core-pipeline" onExit={() => setChallenge(null)} onFinish={(st, sc) => finishChallenge("core-pipeline", st, sc)} />}
      </AnimatePresence>
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <CodexModal open={codexOpen} onClose={() => setCodexOpen(false)} />
      <DailyModal open={dailyOpen} onClose={() => setDailyOpen(false)} />
      <RegionBanner region={ready && introSeen && !dialogue ? banner : null} onDone={() => setBanner(null)} />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} onProgressReset={() => router.push("/")} />

      <AnimatePresence>
        {ending && (
          <EndingCutscene
            name={appearance.name}
            onDone={() => {
              setEnding(false);
              audio.setTheme(REGIONS[useGameStore.getState().region].music);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {ready && !introSeen && <IntroCutscene name={appearance.name} onDone={() => useGameStore.getState().setFlags(["intro_seen"])} />}
      </AnimatePresence>

      {!ready && <LoadingScreen label={traveling ? `Traveling to ${regionName}` : `Entering ${regionName}`} progress={progress} />}
    </main>
  );
}

