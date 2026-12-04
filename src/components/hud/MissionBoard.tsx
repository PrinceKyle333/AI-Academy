"use client";

import { CheckCircle2, Circle, Lock, MapPin, Play, RotateCcw, Sparkles } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Panel, Eyebrow } from "@/components/ui/Panel";
import { Stars } from "./Stars";
import { ORIENTATION, UPCOMING_MISSIONS, objectiveDone } from "@/data/missions";
import { useGameStore } from "@/store/gameStore";

export function MissionBoard({ open, onClose, onStart }: { open: boolean; onClose: () => void; onStart: () => void }) {
  const flags = useGameStore((s) => s.flags);
  const record = useGameStore((s) => s.missions[ORIENTATION.id]);
  const ready = !!flags.met_pixel && !!flags.met_circuit;
  const completed = record?.status === "completed";

  return (
    <Modal open={open} onClose={onClose} title="Mission Board" eyebrow="Nexus Academy · Active Missions" width="max-w-3xl">
      <Panel tone={completed ? "default" : "holo"} innerClassName="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Eyebrow>{ORIENTATION.type}</Eyebrow>
            <h3 className="mt-1 font-display text-2xl font-bold">{ORIENTATION.title}</h3>
            <div className="mt-1 flex items-center gap-1.5 text-sm text-muted">
              <MapPin size={14} /> {ORIENTATION.location}
            </div>
          </div>
          <div className="text-right">
            <Stars count={record?.stars ?? 0} size={22} />
            <div className="mt-1 text-xs text-muted">{completed ? `Best: ${record.bestScore}/7 correct` : "Not completed"}</div>
          </div>
        </div>

        <p className="mt-4 text-[15px] leading-relaxed text-ink/90">{ORIENTATION.story}</p>

        <ul className="mt-5 space-y-2">
          {ORIENTATION.objectives.map((o) => {
            const ok = objectiveDone(o, flags);
            return (
              <li key={o.id} className={`flex items-center gap-2.5 text-sm ${ok ? "text-muted line-through decoration-muted/50" : "text-ink"}`}>
                {ok ? <CheckCircle2 size={18} className="shrink-0 text-leaf" /> : <Circle size={18} className="shrink-0 text-line" />}
                {o.label}
              </li>
            );
          })}
        </ul>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line/50 pt-5">
          <div className="flex items-center gap-2 text-sm">
            <Sparkles size={16} className="text-sun" />
            <span className="text-muted">Rewards:</span>
            <span className="font-display font-semibold text-sun">
              {ORIENTATION.baseXp} XP + {ORIENTATION.xpPerStar} XP per star
            </span>
          </div>
          {ready ? (
            <Button variant={completed ? "secondary" : "primary"} icon={completed ? <RotateCcw size={18} /> : <Play size={18} fill="currentColor" />} onClick={onStart}>
              {completed ? "Replay challenge" : "Start challenge"}
            </Button>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted">
              <Lock size={16} /> Meet {flags.met_nova ? "Pixel and Circuit" : "Professor Nova"} first
            </div>
          )}
        </div>
      </Panel>

      <h4 className="mt-7 mb-3 font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted">Coming up beyond the World Gate</h4>
      <div className="grid gap-2 sm:grid-cols-3">
        {UPCOMING_MISSIONS.map((m) => (
          <div key={m.id} className="chamfer-sm bg-night-800/70 p-4">
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.15em] text-nebula">
              <Lock size={12} /> {m.location}
            </div>
            <div className="mt-1.5 font-display font-semibold text-ink/80">{m.title}</div>
            <div className="mt-0.5 text-xs text-muted">{m.concept}</div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
