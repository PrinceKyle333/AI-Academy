"use client";

import { motion } from "framer-motion";
import { Gem, Lock, MapPin, Navigation } from "lucide-react";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Panel";
import { Stars } from "./Stars";
import { MISSIONS, missionComplete, missionStars } from "@/data/missions";
import { REGIONS, REGION_ORDER, ROUTES, isRegionOpen } from "@/data/regions";
import { useGameStore } from "@/store/gameStore";
import type { RegionId } from "@/types/game";

export function WorldMap({ open, onClose, onTravel }: { open: boolean; onClose: () => void; onTravel: (to: RegionId) => void }) {
  const here = useGameStore((s) => s.region);
  const flags = useGameStore((s) => s.flags);
  const shards = useGameStore((s) => s.shards);
  const records = useGameStore((s) => s.missions);
  const [picked, setPicked] = useState<RegionId | null>(null);
  useEffect(() => {
    if (open) setPicked(null);
  }, [open]);
  const sel = REGIONS[picked ?? here];
  const selOpen = isRegionOpen(sel.id, flags);
  const mission = MISSIONS.find((m) => m.region === sel.id);

  return (
    <Modal open={open} onClose={onClose} title="World Map" eyebrow="NEXUS · Region Network" width="max-w-4xl">
      <div className="grid gap-5 md:grid-cols-[1.5fr_1fr]">
        {/* Map */}
        <div className="chamfer relative aspect-[4/3] w-full overflow-hidden bg-[radial-gradient(ellipse_at_50%_55%,#182157_0%,#0a0f2c_60%,#05071a_100%)]">
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(94,242,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(94,242,255,0.05)_1px,transparent_1px)] bg-[size:28px_28px]" />
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {ROUTES.map(([a, b]) => {
              const A = REGIONS[a].map;
              const B = REGIONS[b].map;
              const lit = isRegionOpen(a, flags) && isRegionOpen(b, flags);
              return (
                <line
                  key={`${a}-${b}`}
                  x1={A.x} y1={A.y} x2={B.x} y2={B.y}
                  stroke={lit ? "#5ef2ff" : "#2c3a80"}
                  strokeDasharray={lit ? undefined : "1.5 1.5"}
                  vectorEffect="non-scaling-stroke"
                  style={{ strokeWidth: lit ? 3 : 2 }}
                />
              );
            })}
          </svg>
          {REGION_ORDER.map((id) => {
            const r = REGIONS[id];
            const openR = isRegionOpen(id, flags);
            const isHere = id === here;
            const isSel = id === sel.id;
            return (
              <button
                key={id}
                onClick={() => setPicked(id)}
                className="group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1"
                style={{ left: `${r.map.x}%`, top: `${r.map.y}%` }}
                aria-label={`${r.name}${openR ? "" : " (locked)"}`}
              >
                <span className="relative grid h-12 w-12 place-items-center sm:h-14 sm:w-14">
                  {isSel && <motion.span layoutId="map-sel" className="absolute inset-0 rounded-full ring-2 ring-sun" />}
                  <span
                    className="grid h-9 w-9 place-items-center rounded-full ring-2 transition group-hover:scale-110 sm:h-10 sm:w-10"
                    style={{ background: openR ? `${r.color}33` : "#10173f", color: openR ? r.color : "#8f9bd0", boxShadow: openR ? `0 0 18px ${r.color}66` : undefined, ["--tw-ring-color" as string]: openR ? r.color : "#2c3a80" }}
                  >
                    {openR ? (isHere ? <MapPin size={18} /> : <span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} />) : <Lock size={15} />}
                  </span>
                </span>
                <span className={`chamfer-sm whitespace-nowrap bg-night-950/85 px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider sm:text-[11px] ${openR ? "text-ink" : "text-muted/70"}`}>{r.name}</span>
              </button>
            );
          })}
        </div>

        {/* Details */}
        <div className="flex flex-col">
          <Eyebrow>{sel.id === here ? "You are here" : selOpen ? "Region" : "Locked region"}</Eyebrow>
          <h3 className="mt-1 font-display text-2xl font-bold" style={{ color: selOpen ? sel.color : undefined }}>{sel.name}</h3>
          <p className="mt-1 text-sm italic text-muted">{sel.tagline}</p>
          <div className="mt-4 chamfer-sm bg-night-800/80 p-3.5 text-sm">
            <div className="text-[11px] uppercase tracking-[0.15em] text-muted">Teaches</div>
            <div className="mt-0.5 font-display font-semibold">{sel.concept}</div>
          </div>
          {mission && selOpen && (
            <div className="mt-2 chamfer-sm bg-night-800/80 p-3.5 text-sm">
              <div className="text-[11px] uppercase tracking-[0.15em] text-muted">Mission</div>
              <div className="mt-0.5 flex items-center justify-between gap-2">
                <span className="font-display font-semibold">{mission.title}</span>
                {missionComplete(mission, flags) ? <Stars count={missionStars(mission, records)} size={14} /> : <span className="text-xs text-sun">In progress</span>}
              </div>
            </div>
          )}
          {selOpen && sel.shards.length > 0 && (
            <div className="mt-2 flex items-center gap-2 text-sm text-muted">
              <Gem size={15} className="text-leaf" /> Shards {sel.shards.filter((s) => shards.includes(s)).length}/{sel.shards.length}
            </div>
          )}
          {!selOpen && <p className="mt-4 flex items-start gap-2 text-sm text-muted"><Lock size={15} className="mt-0.5 shrink-0" /> {sel.lockedHint}</p>}
          <div className="mt-auto pt-5">
            {sel.id === here ? (
              <Button className="w-full" onClick={onClose}>Stay here</Button>
            ) : (
              <Button variant="primary" className="w-full" icon={<Navigation size={17} />} disabled={!selOpen} onClick={() => onTravel(sel.id)}>
                {selOpen ? `Travel to ${sel.name}` : "Locked"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
