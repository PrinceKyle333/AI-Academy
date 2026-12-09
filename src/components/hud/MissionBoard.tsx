"use client";

import { CheckCircle2, Circle, Lock, Map as MapIcon, MapPin, Play, RotateCcw, Sparkles } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Panel, Eyebrow } from "@/components/ui/Panel";
import { Stars } from "./Stars";
import { CHALLENGES, MISSIONS, ORIENTATION, missionComplete, missionStars, missionUnlocked, objectiveDone, type MissionDef } from "@/data/missions";
import { REGIONS } from "@/data/regions";
import { useGameStore } from "@/store/gameStore";

function Objectives({ mission }: { mission: MissionDef }) {
  const flags = useGameStore((s) => s.flags);
  return (
    <ul className="mt-5 space-y-2">
      {mission.objectives.map((o) => {
        const ok = objectiveDone(o, flags);
        return (
          <li key={o.id} className={`flex items-center gap-2.5 text-sm ${ok ? "text-muted line-through decoration-muted/50" : "text-ink"}`}>
            {ok ? <CheckCircle2 size={18} className="shrink-0 text-leaf" /> : <Circle size={18} className="shrink-0 text-line" />}
            {o.label}
          </li>
        );
      })}
    </ul>
  );
}

function MissionHeader({ mission, stars, sub }: { mission: MissionDef; stars: number; sub: string }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <Eyebrow>{mission.type}</Eyebrow>
        <h3 className="mt-1 font-display text-2xl font-bold">{mission.title}</h3>
        <div className="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <MapPin size={14} /> {mission.location}
        </div>
      </div>
      <div className="text-right">
        <Stars count={stars} size={22} />
        <div className="mt-1 text-xs text-muted">{sub}</div>
      </div>
    </div>
  );
}

export function MissionBoard({ open, onClose, onStart, onOpenMap }: { open: boolean; onClose: () => void; onStart: () => void; onOpenMap: () => void }) {
  const flags = useGameStore((s) => s.flags);
  const records = useGameStore((s) => s.missions);
  const record = records[ORIENTATION.id];
  const ready = !!flags.met_pixel && !!flags.met_circuit;
  const completed = record?.status === "completed";
  const fieldMissions = MISSIONS.filter((m) => m.id !== ORIENTATION.id && missionUnlocked(m, flags));
  const lockedMissions = MISSIONS.filter((m) => !missionUnlocked(m, flags));
  const lockHint = (m: MissionDef) => (m.unlockFlag === "valley_restored" ? "Restore Prediction Valley" : REGIONS[m.region].lockedHint);

  return (
    <Modal open={open} onClose={onClose} title="Mission Board" eyebrow="Nexus Academy · Active Missions" width="max-w-3xl">
      <Panel tone={completed ? "default" : "holo"} innerClassName="p-5 sm:p-6">
        <MissionHeader mission={ORIENTATION} stars={record?.stars ?? 0} sub={completed ? `Best: ${record.bestScore}/${ORIENTATION.maxScore} correct` : "Not completed"} />
        <p className="mt-4 text-[15px] leading-relaxed text-ink/90">{ORIENTATION.story}</p>
        <Objectives mission={ORIENTATION} />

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

      <div className="mt-4 space-y-4">
        {fieldMissions.length > 0 ? (
          [...fieldMissions].reverse().map((m) => {
            const done = missionComplete(m, flags);
            return (
              <Panel key={m.id} tone={done ? "default" : "holo"} innerClassName="p-5 sm:p-6">
                <MissionHeader mission={m} stars={missionStars(m, records)} sub={done ? (m.region === "hub" ? "ORION restored" : "Region restored") : "In progress"} />
                <p className="mt-4 text-[15px] leading-relaxed text-ink/90">{m.story}</p>
                <Objectives mission={m} />
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line/50 pt-5">
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {m.challenges.map((c) => (
                      <span key={c} className="flex items-center gap-1.5 text-muted">
                        {CHALLENGES[c].title} <Stars count={records[c]?.stars ?? 0} size={13} />
                      </span>
                    ))}
                  </div>
                  {m.region === "hub" ? (
                    <Button variant={done ? "secondary" : "primary"} icon={<MapPin size={18} />} onClick={onClose}>
                      {done ? "Close" : "To the ORION Signal"}
                    </Button>
                  ) : (
                    <Button variant={done ? "secondary" : "primary"} icon={<MapIcon size={18} />} onClick={onOpenMap}>
                      Open world map
                    </Button>
                  )}
                </div>
              </Panel>
            );
          })
        ) : (
          <div className="chamfer-sm flex items-center gap-3 bg-night-800/70 p-4 text-sm text-muted">
            <Lock size={16} className="shrink-0" /> Complete orientation to unlock the World Gate and your first field mission in the Data Forest.
          </div>
        )}
      </div>

      {lockedMissions.length > 0 && (
        <>
          <h4 className="mt-7 mb-3 font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted">Still sealed</h4>
          <div className="grid gap-2 sm:grid-cols-3">
            {lockedMissions.map((m) => (
              <div key={m.id} className="chamfer-sm bg-night-800/70 p-4">
                <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.15em] text-nebula">
                  <Lock size={12} /> {m.location}
                </div>
                <div className="mt-1.5 font-display font-semibold text-ink/80">{m.title}</div>
                <div className="mt-0.5 text-xs text-muted">{m.learning.concept} · {lockHint(m)}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}
