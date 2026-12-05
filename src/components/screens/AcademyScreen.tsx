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
import { IntroCutscene } from "@/components/hud/IntroCutscene";
import { ProfileModal } from "@/components/hud/ProfileModal";
import { bus, bridge } from "@/game/bus";
import { ARRIVAL, DORM } from "@/game/world/hubLayout";
import { F_SPAWN } from "@/game/world/forestLayout";
import { dialogueFor } from "@/data/dialogue";
import { CHALLENGES, TRAP_IDS, sampleFlag } from "@/data/missions";
import { REGIONS, isRegionOpen } from "@/data/regions";
import { CHARACTERS } from "@/data/characters";
import { audio } from "@/lib/audio";
import { useGameStore } from "@/store/gameStore";
import { toast } from "@/store/uiStore";
import type { DialogueLine, Interactable, InteractableId, RegionId } from "@/types/game";

const PhaserGame = dynamic(() => import("@/game/PhaserGame"), { ssr: false });

const ARRIVALS: Partial<Record<RegionId, { x: number; y: number }>> = { hub: ARRIVAL, forest: F_SPAWN };

type ChallengeId = "orientation" | "df-label" | "df-clean";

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
  const [controlsHint, setControlsHint] = useState(true);

  const locked = !ready || !introSeen || !!dialogue || boardOpen || mapOpen || !!challenge || settingsOpen || profileOpen;

  useEffect(() => {
    bridge.locked = locked;
  }, [locked]);

  useEffect(() => {
    audio.setTheme(REGIONS[region].music);
  }, [region]);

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
      const s = useGameStore.getState();
      if (r === "forest" && !s.flags.visited_forest) {
        s.setFlags(["visited_forest"]);
        s.unlockAchievement("explorer");
        say([
          L("byte", "Whoa... the Data Forest! Every leaf is humming with data. My sensors are tingling!", { mood: "excited" }),
          L("byte", "Professor Nova said a researcher named Echo is camped somewhere near here. Let's find her!", { mood: "happy" }),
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
      }
      if (r === "forest") {
        if (id === "fgate") return setMapOpen(true);
        if (id === "station" && f.met_echo && TRAP_IDS.every((t) => f[sampleFlag(t)])) return setChallenge("df-label");
        if (id === "tree" && f.label_done) return setChallenge("df-clean");
        if (id.startsWith("trap-") && f.met_echo && !f[sampleFlag(id)]) return collectSample(id);
      }

      const result = dialogueFor(id, { name: store.appearance.name, flags: f, region: r });
      if (!result) return;
      const who = (CHARACTERS as Record<string, { name: string }>)[id]?.name;
      say(result.lines, () => {
        const s = useGameStore.getState();
        if (result.setFlags) s.setFlags(result.setFlags);
        result.achievements?.forEach((a) => s.unlockAchievement(a));
        if (result.xp) s.grantXp(result.xp, who ? `Talked with ${who}` : "Discovery");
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
      bus.on("world:pos", (p) => useGameStore.getState().setPosition(p.region, { x: p.x, y: p.y })),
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
      </AnimatePresence>
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} onProgressReset={() => router.push("/")} />

      <AnimatePresence>
        {ready && !introSeen && <IntroCutscene name={appearance.name} onDone={() => useGameStore.getState().setFlags(["intro_seen"])} />}
      </AnimatePresence>

      {!ready && <LoadingScreen label={traveling ? `Traveling to ${regionName}` : `Entering ${regionName}`} progress={progress} />}
    </main>
  );
}

