"use client";

import { Award, BookOpen, Bot, BrainCircuit, Building2, CalendarCheck, Camera, ChartLine, Crown, Eye, Flame, Gem, GraduationCap, Lock, Mail, Map as MapIcon, Network, ScanSearch, Sparkles, Sprout, Star, Tag, Trees, TrendingUp, Users, UsersRound, Waypoints } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Eyebrow } from "@/components/ui/Panel";
import { Avatar } from "@/components/characters/Avatar";
import { Stars } from "./Stars";
import { ACHIEVEMENTS, type AchievementDef } from "@/data/achievements";
import { RANKS, levelProgress, rankForLevel } from "@/data/progression";
import { MISSIONS, missionComplete, missionStars, missionUnlocked } from "@/data/missions";
import { REGIONS, isRegionOpen } from "@/data/regions";
import { TOTAL_SHARDS, useGameStore } from "@/store/gameStore";

const ICONS: Record<AchievementDef["icon"], React.ElementType> = {
  bot: Bot, users: Users, graduation: GraduationCap, sparkles: Sparkles, gem: Gem, map: MapIcon, camera: Camera, tag: Tag, search: ScanSearch, trees: Trees,
  brain: BrainCircuit, eye: Eye, chart: ChartLine, network: Network, calendar: CalendarCheck, flame: Flame, book: BookOpen,
  building: Building2, sprout: Sprout, crown: Crown, star: Star, mail: Mail, users2: UsersRound, trending: TrendingUp, cluster: Waypoints,
};

export function ProfileModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useGameStore();
  const lp = levelProgress(s.xp);
  const rank = rankForLevel(lp.level);

  return (
    <Modal open={open} onClose={onClose} title="Trainer Profile" eyebrow="Academy Records" width="max-w-3xl">
      <div className="grid gap-6 md:grid-cols-[200px_1fr]">
        <div className="flex flex-col items-center">
          <div className="chamfer flex h-56 w-full items-end justify-center bg-gradient-to-b from-night-700 to-night-800 pt-4">
            <Avatar appearance={s.appearance} className="h-full w-auto" />
          </div>
          <div className="mt-3 text-center font-display text-2xl font-bold">{s.appearance.name}</div>
          <div className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-sun">{rank}</div>
        </div>

        <div className="space-y-6">
          <div>
            <div className="flex items-baseline justify-between">
              <span className="font-display text-lg font-bold">Level {lp.level}</span>
              <span className="text-sm tabular-nums text-muted">{lp.maxed ? "MAX" : `${lp.into} / ${lp.needed} XP`}</span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-night-800">
              <div className="h-full rounded-full bg-gradient-to-r from-holo to-nebula" style={{ width: `${lp.pct * 100}%` }} />
            </div>
            <div className="mt-1 text-xs text-muted">Total XP: {s.xp}</div>
          </div>

          <div>
            <Eyebrow>Rank path</Eyebrow>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {RANKS.map((r) => {
                const reached = lp.level >= r.minLevel;
                const current = r.name === rank;
                return (
                  <div
                    key={r.name}
                    className={`chamfer-sm px-2.5 py-1.5 text-[11px] font-display font-semibold uppercase tracking-wider ${current ? "bg-sun text-night-950" : reached ? "bg-holo/15 text-holo" : "bg-night-800 text-muted/60"}`}
                    title={`Level ${r.minLevel}+`}
                  >
                    {r.name}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="chamfer-sm bg-night-800 p-4">
              <Eyebrow>Missions</Eyebrow>
              <ul className="mt-2 space-y-1.5">
                {MISSIONS.filter((m) => missionUnlocked(m, s.flags)).map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className={missionComplete(m, s.flags) ? "text-ink" : "text-muted"}>{m.title}</span>
                    <Stars count={missionStars(m, s.missions)} size={13} />
                  </li>
                ))}
              </ul>
            </div>
            <div className="chamfer-sm bg-night-800 p-4">
              <Eyebrow>Data shards</Eyebrow>
              <div className="mt-2 flex items-center gap-2 font-display text-2xl font-bold text-leaf">
                <Gem size={20} /> {s.shards.length}<span className="text-base text-muted">/{TOTAL_SHARDS}</span>
              </div>
              <ul className="mt-1 space-y-0.5 text-xs text-muted">
                {Object.values(REGIONS).filter((r) => r.shards.length).map((r) => (
                  <li key={r.id}>{r.name}: {r.shards.filter((id) => s.shards.includes(id)).length}/{r.shards.length}</li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <Eyebrow>Achievements · {s.achievements.length}/{ACHIEVEMENTS.length}</Eyebrow>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {ACHIEVEMENTS.map((a) => {
                const got = s.achievements.includes(a.id);
                const Icon = got ? ICONS[a.icon] : Lock;
                return (
                  <div key={a.id} className={`chamfer-sm flex items-center gap-3 p-3 ${got ? "bg-nebula/15" : "bg-night-800/70"}`}>
                    <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${got ? "bg-nebula/25 text-nebula" : "bg-night-700 text-muted/50"}`}>
                      <Icon size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className={`font-display text-sm font-semibold ${got ? "text-ink" : "text-muted"}`}>{a.title}</div>
                      <div className="text-xs text-muted">{a.description}</div>
                    </div>
                    {got && <Award size={16} className="ml-auto shrink-0 text-sun" />}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
