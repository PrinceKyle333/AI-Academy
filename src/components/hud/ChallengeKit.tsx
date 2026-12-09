"use client";

import { motion } from "framer-motion";
import { Check, RotateCcw, X } from "lucide-react";
import { FloatingByte } from "@/components/characters/Avatar";
import { Button } from "@/components/ui/Button";
import { Eyebrow, Panel } from "@/components/ui/Panel";
import { Stars } from "./Stars";
import type { ByteMood } from "@/types/game";

/** Full-screen frame shared by the mini-games: title, live stats, progress bar and a Leave button. */
const THEMES = {
  forest: { bg: "bg-[radial-gradient(ellipse_at_50%_30%,#14402f_0%,#0a1f2c_50%,#05071a_100%)]", eyebrow: "!text-leaf/80", bar: "from-leaf to-holo" },
  lab: { bg: "bg-[radial-gradient(ellipse_at_50%_25%,#2a1d5e_0%,#110f33_50%,#05071a_100%)]", eyebrow: "!text-nebula", bar: "from-nebula to-holo" },
  city: { bg: "bg-[radial-gradient(ellipse_at_50%_25%,#4a1546_0%,#1a0f33_50%,#05071a_100%)]", eyebrow: "!text-[#ff8fcf]", bar: "from-[#ff6fb5] to-holo" },
  valley: { bg: "bg-[radial-gradient(ellipse_at_50%_25%,#4a3414_0%,#1c1a1f_50%,#05071a_100%)]", eyebrow: "!text-sun", bar: "from-sun to-ember" },
  core: { bg: "bg-[radial-gradient(ellipse_at_50%_30%,#123a55_0%,#0d1238_50%,#05071a_100%)]", eyebrow: "!text-holo", bar: "from-holo to-leaf" },
};

export function ChallengeFrame({
  eyebrow, title, stats, progress, onExit, children, theme = "forest",
}: {
  theme?: keyof typeof THEMES;
  eyebrow: string;
  title: string;
  stats?: { label: string; value: React.ReactNode; className?: string }[];
  progress?: number;
  onExit: () => void;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      className={`fixed inset-0 z-40 flex flex-col overflow-y-auto ${THEMES[theme].bg}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <div>
          <Eyebrow className={THEMES[theme].eyebrow}>{eyebrow}</Eyebrow>
          <h2 className="font-display text-xl font-bold sm:text-2xl">{title}</h2>
        </div>
        {stats && (
          <div className="flex items-center gap-4 sm:gap-6">
            {stats.map((s) => (
              <div key={s.label} className="text-center">
                <div className={`flex items-center justify-center gap-1 font-display text-lg font-bold tabular-nums ${s.className ?? ""}`}>{s.value}</div>
                <div className="text-[10px] uppercase tracking-widest text-muted">{s.label}</div>
              </div>
            ))}
          </div>
        )}
        <Button variant="ghost" size="sm" icon={<X size={16} />} onClick={onExit}>
          Leave
        </Button>
      </header>
      {progress !== undefined && (
        <div className="mx-4 h-1.5 overflow-hidden rounded-full bg-night-800 sm:mx-8">
          <motion.div className={`h-full bg-gradient-to-r ${THEMES[theme].bar}`} animate={{ width: `${progress * 100}%` }} />
        </div>
      )}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-6">{children}</div>
    </motion.div>
  );
}

/** Intro card: BYTE + concept explainer + start button. */
export function ChallengeBrief({ concept, children, onStart, startLabel }: { concept: string; children: React.ReactNode; onStart: () => void; startLabel: string }) {
  return (
    <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex w-full max-w-3xl flex-col items-center gap-6 md:flex-row md:items-start">
      <FloatingByte mood="excited" className="h-36 w-36 shrink-0" />
      <Panel innerClassName="p-6 sm:p-7">
        <Eyebrow>Concept · {concept}</Eyebrow>
        <div className="mt-3 space-y-3 text-lg leading-relaxed">{children}</div>
        <Button variant="primary" size="lg" className="mt-6 w-full" onClick={onStart}>
          {startLabel}
        </Button>
      </Panel>
    </motion.div>
  );
}

export function ChallengeResults({
  stars, summary, xp, points, onRetry, onFinish, extra,
}: {
  stars: number;
  summary: React.ReactNode;
  xp: number;
  points: string[];
  onRetry: () => void;
  onFinish: () => void;
  extra?: React.ReactNode;
}) {
  const mood: ByteMood = stars === 3 ? "excited" : "happy";
  return (
    <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-2xl">
      <Panel tone="sun" innerClassName="p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <FloatingByte mood={mood} className="h-28 w-28" />
          <Eyebrow className="mt-2 !text-sun">Challenge Complete</Eyebrow>
          <h3 className="mt-1 font-display text-3xl font-bold">{stars === 3 ? "Flawless!" : stars === 2 ? "Great work!" : "Good start!"}</h3>
          <div className="mt-4">
            <Stars count={stars} size={40} animate />
          </div>
          <p className="mt-3 text-muted">
            {summary} · {xp > 0 ? <span className="font-display font-semibold text-sun">+{xp} XP</span> : "no new XP (beat your best stars to earn more)"}
          </p>
        </div>
        {extra}
        <div className="mt-6 chamfer-sm bg-night-800/80 p-5">
          <Eyebrow>What you learned</Eyebrow>
          <ul className="mt-3 space-y-2">
            {points.map((p) => (
              <li key={p} className="flex gap-2.5 text-[15px] leading-snug">
                <Check size={18} className="mt-0.5 shrink-0 text-leaf" /> {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {stars < 3 && (
            <Button icon={<RotateCcw size={16} />} onClick={onRetry}>
              Try for 3 stars
            </Button>
          )}
          <Button variant="reward" onClick={onFinish} silent>
            {xp > 0 ? "Claim rewards" : "Finish"}
          </Button>
        </div>
      </Panel>
    </motion.div>
  );
}
