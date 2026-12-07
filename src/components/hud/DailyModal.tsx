"use client";

import { motion } from "framer-motion";
import { CalendarCheck, Check, Flame, Gift } from "lucide-react";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Panel";
import { dailyById } from "@/data/daily";
import { useGameStore } from "@/store/gameStore";

/** Time until local midnight, for the "new missions in" readout. */
function untilMidnight() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const mins = Math.max(0, Math.round((next.getTime() - now.getTime()) / 60000));
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export function DailyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const daily = useGameStore((s) => s.daily);
  const stats = useGameStore((s) => s.stats);
  const streak = useGameStore((s) => s.streak);
  const claim = useGameStore((s) => s.claimDaily);
  const [left, setLeft] = useState(untilMidnight);

  useEffect(() => {
    if (!open) return;
    useGameStore.getState().ensureDaily();
    setLeft(untilMidnight());
    const id = setInterval(() => setLeft(untilMidnight()), 30000);
    return () => clearInterval(id);
  }, [open]);

  const tasks = (daily?.tasks ?? []).map((id) => dailyById(id)).filter((t): t is NonNullable<typeof t> => !!t);
  const allDone = !!daily && tasks.length > 0 && daily.claimed.length === tasks.length;

  return (
    <Modal open={open} onClose={onClose} title="Daily Missions" eyebrow={`New missions in ${left}`} width="max-w-xl">
      <div className="mb-5 flex items-center gap-3 chamfer-sm bg-night-800 p-4">
        <div className={`grid h-12 w-12 place-items-center rounded-full ${streak.count ? "bg-ember/20 text-ember" : "bg-night-700 text-muted"}`}>
          <Flame size={24} />
        </div>
        <div>
          <div className="font-display text-xl font-bold">{streak.count} day streak</div>
          <div className="text-xs text-muted">Finish all three missions every day to grow your streak. A 3-day streak unlocks a new hairstyle!</div>
        </div>
      </div>

      <ul className="space-y-2.5">
        {tasks.map((t) => {
          const progress = Math.min(t.target, Math.max(0, (stats[t.stat] ?? 0) - (daily?.base[t.stat] ?? 0)));
          const claimed = !!daily?.claimed.includes(t.id);
          const ready = progress >= t.target && !claimed;
          return (
            <li key={t.id} className={`chamfer-sm flex items-center gap-3 p-3.5 ${claimed ? "bg-leaf/10" : ready ? "bg-sun/10 ring-1 ring-sun/60" : "bg-night-800/80"}`}>
              <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${claimed ? "bg-leaf text-night-950" : "bg-night-700 text-muted"}`}>
                {claimed ? <Check size={18} /> : <CalendarCheck size={17} />}
              </div>
              <div className="min-w-0 flex-1">
                <div className={`text-sm font-semibold ${claimed ? "text-muted line-through" : "text-ink"}`}>{t.label}</div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-night-700">
                    <motion.div className={`h-full rounded-full ${claimed ? "bg-leaf" : "bg-gradient-to-r from-holo to-nebula"}`} initial={false} animate={{ width: `${(progress / t.target) * 100}%` }} />
                  </div>
                  <span className="w-16 text-right text-xs tabular-nums text-muted">{progress}/{t.target}</span>
                </div>
              </div>
              {ready ? (
                <Button size="sm" variant="reward" icon={<Gift size={14} />} onClick={() => claim(t.id)} silent>+{t.xp}</Button>
              ) : (
                <span className="w-14 text-right font-display text-sm font-semibold text-sun/80">{claimed ? "" : `+${t.xp}`}</span>
              )}
            </li>
          );
        })}
      </ul>

      {allDone && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-5 text-center">
          <Eyebrow className="!text-leaf">All done for today</Eyebrow>
          <p className="mt-1 text-sm text-muted">Come back tomorrow for three new missions.</p>
        </motion.div>
      )}
    </Modal>
  );
}
