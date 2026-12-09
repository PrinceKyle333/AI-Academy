"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, CalendarCheck, CheckCircle2, Circle, Home, Map as MapIcon, Settings, Target, User } from "lucide-react";
import { dailyById } from "@/data/daily";
import { useEffect, useState } from "react";
import { Avatar, ByteImage } from "@/components/characters/Avatar";
import { activeMission, currentObjective, missionComplete, objectiveDone } from "@/data/missions";
import { REGIONS } from "@/data/regions";
import { levelProgress, rankForLevel } from "@/data/progression";
import { audio } from "@/lib/audio";
import { bus } from "@/game/bus";
import { useGameStore } from "@/store/gameStore";
import type { Interactable } from "@/types/game";

function IconButton({ label, onClick, children, badge }: { label: string; onClick: () => void; children: React.ReactNode; badge?: boolean }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={() => {
        audio.play("click");
        onClick();
      }}
      className="chamfer-sm pointer-events-auto relative grid h-9 w-9 place-items-center sm:h-11 sm:w-11 bg-night-900/85 text-muted transition hover:bg-night-700 hover:text-holo"
    >
      {children}
      {badge && <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 animate-pulse rounded-full bg-sun" aria-label="Reward ready" />}
    </button>
  );
}

function PlayerCard({ onClick }: { onClick: () => void }) {
  const appearance = useGameStore((s) => s.appearance);
  const xp = useGameStore((s) => s.xp);
  const lp = levelProgress(xp);
  return (
    <button onClick={onClick} className="chamfer pointer-events-auto flex items-center gap-2.5 bg-night-900/85 py-2 pr-4 pl-2 text-left sm:gap-3 sm:pr-5 transition hover:bg-night-800" aria-label="Open trainer profile">
      <div className="relative h-12 w-12 shrink-0 sm:h-14 sm:w-14">
        <div className="chamfer-sm h-full w-full overflow-hidden bg-gradient-to-b from-night-600 to-night-800">
          <Avatar appearance={appearance} portrait className="h-full w-full" />
        </div>
        <div className="absolute -right-1 -bottom-1 grid h-6 min-w-6 place-items-center rounded-full bg-sun px-1 font-display text-xs font-bold text-night-950 ring-2 ring-night-900">
          {lp.level}
        </div>
      </div>
      <div className="w-24 sm:w-44">
        <div className="truncate font-display text-base font-bold leading-tight">{appearance.name}</div>
        <div className="font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-sun">{rankForLevel(lp.level)}</div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-night-700">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-holo to-nebula" animate={{ width: `${lp.pct * 100}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
        </div>
        <div className="mt-0.5 text-[10px] tabular-nums text-muted">{lp.maxed ? "MAX LEVEL" : `${lp.into}/${lp.needed} XP`}</div>
      </div>
    </button>
  );
}

function ObjectiveTracker() {
  const flags = useGameStore((s) => s.flags);
  const region = useGameStore((s) => s.region);
  const mission = activeMission(region, flags);
  const done = missionComplete(mission, flags);
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className="chamfer pointer-events-auto w-72 bg-night-900/85 sm:w-80">
      <button className="flex w-full items-center gap-2 px-4 pt-3 pb-2 text-left" onClick={() => setCollapsed((c) => !c)} aria-expanded={!collapsed}>
        <Target size={15} className="text-sun" />
        <span className="font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-sun">{done ? "Mission complete" : "Current mission"}</span>
      </button>
      {!collapsed && (
        <div className="px-4 pb-3.5">
          <div className="font-display text-[15px] font-bold leading-tight">{mission.title}</div>
          {mission.region !== region && <div className="text-[11px] text-muted">{REGIONS[mission.region].name}</div>}
          <ul className="mt-2 space-y-1.5">
            {mission.objectives.map((o) => {
              const ok = objectiveDone(o, flags);
              return (
                <li key={o.id} className={`flex items-start gap-2 text-[13px] leading-snug ${ok ? "text-muted line-through decoration-muted/40" : "text-ink"}`}>
                  {ok ? <CheckCircle2 size={15} className="mt-px shrink-0 text-leaf" /> : <Circle size={15} className="mt-px shrink-0 text-line" />}
                  {o.label}
                </li>
              );
            })}
          </ul>
          {done && (
            <p className="mt-2 text-xs text-holo">
              {mission.doneFlag === "orion_restored"
                ? "ORION is whole again. Go for 3 stars everywhere and finish your Codex!"
                : mission.region === "hub"
                  ? "Report back to Professor Nova, then head through the World Gate!"
                  : "Report back to Professor Nova at the academy!"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function ByteHint() {
  const flags = useGameStore((s) => s.flags);
  const region = useGameStore((s) => s.region);
  const shardIds = useGameStore((s) => s.shards);
  const mission = activeMission(region, flags);
  const obj = currentObjective(mission, flags);
  const [open, setOpen] = useState(false);
  const r = REGIONS[region];
  const left = r.shards.filter((id) => !shardIds.includes(id)).length;
  const away = mission.region !== region;
  const hint = obj && !away
    ? obj.hint
    : obj && away
      ? `Our next mission is in the ${REGIONS[mission.region].name}. Open the map or use the World Gate to travel there.`
      : left > 0
        ? `There ${left === 1 ? "is" : "are"} still ${left} data shard${left === 1 ? "" : "s"} hidden in the ${r.name}. Try the far corners!`
        : flags.orion_restored
          ? "We saved NEXUS! Now let's try the daily missions, collect every Codex card, and go for 3 stars everywhere."
          : "Everything's done here! Let's check the World Gate.";

  // Pop the hint up briefly whenever the objective changes
  useEffect(() => {
    if (!flags.byte_online) return;
    setOpen(true);
    const t = setTimeout(() => setOpen(false), 6500);
    return () => clearTimeout(t);
  }, [obj?.id, flags.byte_online, region]);

  if (!flags.byte_online) return null;
  return (
    <div className="pointer-events-auto flex items-end gap-2">
      <button
        onClick={() => {
          audio.play("blip");
          setOpen((o) => !o);
        }}
        aria-label="Ask BYTE for a hint"
        className="group relative h-16 w-16 shrink-0 rounded-full bg-night-900/85 p-1.5 ring-1 ring-holo/40 transition hover:ring-holo"
      >
        <ByteImage mood={open ? "happy" : "idle"} className="h-full w-full transition group-hover:scale-110" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, x: -8, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -8 }}
            className="chamfer-sm mb-2 max-w-56 bg-night-800/95 px-3.5 py-2.5 text-sm text-ink sm:max-w-72"
          >
            <div className="font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-holo">BYTE</div>
            {hint}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function InteractPrompt({ near }: { near: Interactable | null }) {
  return (
    <AnimatePresence>
      {near && (
        <motion.button
          key={near.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          onClick={() => bus.emit("ui:interact")}
          className="chamfer-sm pointer-events-auto flex items-center gap-3 bg-sun p-px"
        >
          <span className="chamfer-sm flex items-center gap-3 bg-night-900/95 py-2.5 pr-5 pl-2.5">
            <kbd className="grid h-8 w-8 place-items-center rounded bg-sun font-display font-bold text-night-950">E</kbd>
            <span className="text-[15px]">
              <span className="text-muted">{near.verb}</span> <span className="font-display font-bold text-ink">{near.label}</span>
            </span>
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export function HUD({ near, showControls, hideBottom, onProfile, onSettings, onMap, onCodex, onDaily, onMenu }: { near: Interactable | null; showControls: boolean; hideBottom?: boolean; onProfile: () => void; onSettings: () => void; onMap: () => void; onCodex: () => void; onDaily: () => void; onMenu: () => void }) {
  const mapUnlocked = useGameStore((s) => !!s.flags.quiz_done);
  const metNova = useGameStore((s) => !!s.flags.met_nova);
  const dailyReady = useGameStore((s) => {
    const d = s.daily;
    if (!d) return false;
    return d.tasks.some((id) => {
      const t = dailyById(id);
      return !!t && !d.claimed.includes(id) && (s.stats[t.stat] ?? 0) - (d.base[t.stat] ?? 0) >= t.target;
    });
  });
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <PlayerCard onClick={onProfile} />
        <div className="flex flex-col items-end gap-2">
          <div className="flex gap-1 sm:gap-1.5">
            {mapUnlocked && <IconButton label="World map" onClick={onMap}><MapIcon size={19} /></IconButton>}
            {metNova && (
              <IconButton label="Daily missions" onClick={onDaily} badge={dailyReady}>
                <CalendarCheck size={19} />
              </IconButton>
            )}
            {metNova && <IconButton label="AI Codex" onClick={onCodex}><BookOpen size={19} /></IconButton>}
            <IconButton label="Trainer profile" onClick={onProfile}><User size={19} /></IconButton>
            <IconButton label="Settings" onClick={onSettings}><Settings size={19} /></IconButton>
            <IconButton label="Main menu" onClick={onMenu}><Home size={19} /></IconButton>
          </div>
          <div className="hidden sm:block">
            <ObjectiveTracker />
          </div>
        </div>
      </div>

      <div className={`flex items-end justify-between gap-3 transition-opacity ${hideBottom ? "invisible opacity-0" : ""}`}>
        <ByteHint />
        <div className="pointer-events-none absolute inset-x-0 bottom-24 flex flex-col items-center gap-2 sm:bottom-6">
          <AnimatePresence>
            {showControls && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="chamfer-sm bg-night-900/80 px-4 py-2 text-center text-xs text-muted">
                <b className="text-ink">WASD / Arrows</b> to move · <b className="text-ink">Click / tap</b> to walk · <b className="text-ink">E</b> to interact
              </motion.div>
            )}
          </AnimatePresence>
          <InteractPrompt near={near} />
        </div>
        <div className="sm:hidden">
          <ObjectiveTrackerMobile />
        </div>
      </div>
    </div>
  );
}

function ObjectiveTrackerMobile() {
  const flags = useGameStore((s) => s.flags);
  const region = useGameStore((s) => s.region);
  const obj = currentObjective(activeMission(region, flags), flags);
  if (!obj) return null;
  return (
    <div className="chamfer-sm pointer-events-auto max-w-40 bg-night-900/85 px-3 py-2 text-xs">
      <div className="font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-sun">Objective</div>
      {obj.label}
    </div>
  );
}
