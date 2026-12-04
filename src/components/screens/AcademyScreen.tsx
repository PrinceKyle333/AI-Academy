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
import { IntroCutscene } from "@/components/hud/IntroCutscene";
import { ProfileModal } from "@/components/hud/ProfileModal";
import { bus, bridge } from "@/game/bus";
import { DORM } from "@/game/world/hubLayout";
import { dialogueFor } from "@/data/dialogue";
import { ORIENTATION } from "@/data/missions";
import { useGameStore } from "@/store/gameStore";
import { toast } from "@/store/uiStore";
import type { DialogueLine, Interactable, InteractableId } from "@/types/game";

const PhaserGame = dynamic(() => import("@/game/PhaserGame"), { ssr: false });

interface ActiveDialogue {
  lines: DialogueLine[];
  onDone: () => void;
}

export function AcademyScreen() {
  const router = useRouter();
  const appearance = useGameStore((s) => s.appearance);
  const introSeen = useGameStore((s) => !!s.flags.intro_seen);
  const metNova = useGameStore((s) => !!s.flags.met_nova);

  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [near, setNear] = useState<Interactable | null>(null);
  const [dialogue, setDialogue] = useState<ActiveDialogue | null>(null);
  const [boardOpen, setBoardOpen] = useState(false);
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [controlsHint, setControlsHint] = useState(true);

  const locked = !ready || !introSeen || !!dialogue || boardOpen || challengeOpen || settingsOpen || profileOpen;

  useEffect(() => {
    bridge.locked = locked;
  }, [locked]);

  useEffect(() => {
    const t = setTimeout(() => setControlsHint(false), 12000);
    return () => clearTimeout(t);
  }, [ready, introSeen]);

  const handleInteract = useCallback(
    (id: InteractableId) => {
      const store = useGameStore.getState();
      if (id === "board") {
        setBoardOpen(true);
        return;
      }
      if (id === "dorm") {
        store.setHubPosition({ x: DORM.x, y: DORM.y + 80 });
        router.push("/wardrobe");
        return;
      }
      const result = dialogueFor(id, { name: store.appearance.name, flags: store.flags });
      if (!result) return;
      setDialogue({
        lines: result.lines,
        onDone: () => {
          const s = useGameStore.getState();
          if (result.setFlags) s.setFlags(result.setFlags);
          result.achievements?.forEach((a) => s.unlockAchievement(a));
          if (result.xp) s.grantXp(result.xp, `Talked with ${id === "orion" ? "ORION" : id[0].toUpperCase() + id.slice(1)}`);
          const f = useGameStore.getState().flags;
          if (f.met_pixel && f.met_circuit) s.unlockAchievement("socialite");
          bus.emit("byte:mood", "idle");
        },
      });
    },
    [router],
  );

  useEffect(() => {
    const offs = [
      bus.on("boot:progress", setProgress),
      bus.on("hub:ready", () => setReady(true)),
      bus.on("hub:near", setNear),
      bus.on("hub:interact", handleInteract),
      bus.on("hub:pos", (p) => useGameStore.getState().setHubPosition(p)),
    ];
    return () => offs.forEach((off) => off());
  }, [handleInteract]);

  const finishChallenge = (stars: number, score: number) => {
    const s = useGameStore.getState();
    const firstTime = !s.flags.quiz_done;
    const res = s.completeMission(ORIENTATION.id, stars, score);
    if (res.xp > 0) toast({ kind: "xp", title: `+${res.xp} XP`, detail: `${ORIENTATION.title} · ${stars} star${stars > 1 ? "s" : ""}` });
    s.setFlags(["quiz_done"]);
    if (res.firstClear) s.unlockAchievement("first_day");
    if (stars === 3) s.unlockAchievement("perfect_sort");
    setChallengeOpen(false);
    if (firstTime) {
      setDialogue({
        lines: [
          { speaker: "byte", text: `${stars === 3 ? "PERFECT score! " : ""}We did it! You know the difference between AI that follows rules and AI that learns!`, mood: "excited" },
          { speaker: "byte", text: "Professor Nova will want to hear about this. And I detected strange data shards around the academy... want to go look?", mood: "happy" },
        ],
        onDone: () => bus.emit("byte:mood", "idle"),
      });
    }
  };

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
          setChallengeOpen(true);
        }}
      />
      <AnimatePresence>{challengeOpen && <OrientationChallenge onExit={() => setChallengeOpen(false)} onFinish={finishChallenge} />}</AnimatePresence>
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} onProgressReset={() => router.push("/")} />

      <AnimatePresence>
        {ready && !introSeen && <IntroCutscene name={appearance.name} onDone={() => useGameStore.getState().setFlags(["intro_seen"])} />}
      </AnimatePresence>

      {!ready && <LoadingScreen label="Entering Nexus Academy" progress={progress} />}
    </main>
  );
}
