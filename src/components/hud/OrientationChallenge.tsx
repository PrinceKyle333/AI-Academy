"use client";

import { AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { ArrowLeft, ArrowRight, BrainCircuit, Check, Flame, RotateCcw, ScrollText, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FloatingByte } from "@/components/characters/Avatar";
import { Button } from "@/components/ui/Button";
import { Eyebrow, Panel } from "@/components/ui/Panel";
import { Stars } from "./Stars";
import { BIN_LABELS, SORT_CARDS, type SortBin, type SortCard } from "@/data/challenge";
import { ORIENTATION, starsForMistakes } from "@/data/missions";
import { audio } from "@/lib/audio";
import { useGameStore } from "@/store/gameStore";

type Stage = "brief" | "play" | "results";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function DraggableCard({ card, onChoose, disabled }: { card: SortCard; onChoose: (b: SortBin) => void; disabled: boolean }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-12, 12]);
  const leftGlow = useTransform(x, [-140, -20], [1, 0]);
  const rightGlow = useTransform(x, [20, 140], [0, 1]);
  return (
    <motion.div
      key={card.id}
      drag={disabled ? false : "x"}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      style={{ x, rotate }}
      onDragEnd={(_e, info: PanInfo) => {
        if (info.offset.x < -110) onChoose("rules");
        else if (info.offset.x > 110) onChoose("learns");
      }}
      initial={{ y: 40, opacity: 0, scale: 0.9 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.2 } }}
      className={`relative w-full max-w-sm touch-none select-none ${disabled ? "" : "cursor-grab active:cursor-grabbing"}`}
    >
      <Panel tone="holo" innerClassName="px-6 py-7 text-center">
        <motion.div style={{ opacity: leftGlow }} className="pointer-events-none absolute inset-0 bg-nebula/20" />
        <motion.div style={{ opacity: rightGlow }} className="pointer-events-none absolute inset-0 bg-holo/20" />
        <Eyebrow className="relative">Is this AI…</Eyebrow>
        <h3 className="relative mt-2 font-display text-2xl font-bold">{card.title}</h3>
        <p className="relative mt-3 text-[17px] leading-relaxed text-ink/90">{card.description}</p>
        {!disabled && <p className="relative mt-5 text-xs text-muted">Drag the card, tap a side, or press ← / →</p>}
      </Panel>
    </motion.div>
  );
}

export function OrientationChallenge({ onExit, onFinish }: { onExit: () => void; onFinish: (stars: number, score: number) => void }) {
  const [stage, setStage] = useState<Stage>("brief");
  const [deck, setDeck] = useState(() => shuffle(SORT_CARDS));
  const [i, setI] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [streak, setStreak] = useState(0);
  const [answer, setAnswer] = useState<{ bin: SortBin; correct: boolean } | null>(null);
  const record = useGameStore((s) => s.missions[ORIENTATION.id]);

  const card = deck[i];
  const score = deck.length - mistakes;
  const stars = starsForMistakes(mistakes);
  const xpPreview = useMemo(() => {
    const prevStars = record?.status === "completed" ? record.stars : 0;
    return (record?.status === "completed" ? 0 : ORIENTATION.baseXp) + Math.max(0, stars - prevStars) * ORIENTATION.xpPerStar;
  }, [record, stars]);

  const choose = useCallback(
    (bin: SortBin) => {
      if (answer || stage !== "play") return;
      const correct = bin === card.answer;
      setAnswer({ bin, correct });
      if (correct) {
        audio.play("correct");
        setStreak((s) => s + 1);
      } else {
        audio.play("wrong");
        setMistakes((m) => m + 1);
        setStreak(0);
      }
    },
    [answer, stage, card],
  );

  const next = useCallback(() => {
    if (!answer) return;
    audio.play("click");
    setAnswer(null);
    if (i < deck.length - 1) setI((n) => n + 1);
    else {
      setStage("results");
      audio.play("reward");
    }
  }, [answer, i, deck.length]);

  const restart = () => {
    setDeck(shuffle(SORT_CARDS));
    setI(0);
    setMistakes(0);
    setStreak(0);
    setAnswer(null);
    setStage("play");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (stage === "play") {
        if (!answer && (e.key === "ArrowLeft" || e.key.toLowerCase() === "a")) choose("rules");
        else if (!answer && (e.key === "ArrowRight" || e.key.toLowerCase() === "d")) choose("learns");
        else if (answer && (e.key === "Enter" || e.key === " " || e.key === "ArrowRight")) {
          e.preventDefault();
          next();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, answer, choose, next]);

  const byteMood = stage === "brief" ? "excited" : stage === "results" ? (stars === 3 ? "excited" : "happy") : answer ? (answer.correct ? "happy" : "sad") : "idle";

  return (
    <motion.div
      className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-[radial-gradient(ellipse_at_50%_30%,#1d2160_0%,#0a0f2c_55%,#05071a_100%)]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-8">
        <div>
          <Eyebrow>Orientation Challenge</Eyebrow>
          <h2 className="font-display text-xl font-bold sm:text-2xl">Rules or Learning?</h2>
        </div>
        {stage === "play" && (
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="text-center">
              <div className="font-display text-lg font-bold tabular-nums">{i + 1}<span className="text-muted">/{deck.length}</span></div>
              <div className="text-[10px] uppercase tracking-widest text-muted">Card</div>
            </div>
            <div className="text-center">
              <div className={`flex items-center gap-1 font-display text-lg font-bold tabular-nums ${streak >= 2 ? "text-ember" : ""}`}>
                <Flame size={16} /> {streak}
              </div>
              <div className="text-[10px] uppercase tracking-widest text-muted">Streak</div>
            </div>
            <div className="text-center">
              <div className="font-display text-lg font-bold tabular-nums text-alert">{mistakes}</div>
              <div className="text-[10px] uppercase tracking-widest text-muted">Misses</div>
            </div>
          </div>
        )}
        <Button variant="ghost" size="sm" icon={<X size={16} />} onClick={onExit}>
          Leave
        </Button>
      </header>
      {stage === "play" && (
        <div className="mx-4 h-1.5 overflow-hidden rounded-full bg-night-800 sm:mx-8">
          <motion.div className="h-full bg-gradient-to-r from-holo to-nebula" animate={{ width: `${((i + (answer ? 1 : 0)) / deck.length) * 100}%` }} />
        </div>
      )}

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-6">
        {stage === "brief" && (
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex w-full max-w-3xl flex-col items-center gap-6 md:flex-row md:items-start">
            <FloatingByte mood={byteMood} className="h-36 w-36 shrink-0" />
            <Panel innerClassName="p-6 sm:p-7">
              <Eyebrow>Concept · {ORIENTATION.learning.concept}</Eyebrow>
              <p className="mt-3 text-lg leading-relaxed">
                Imagine teaching someone to make tea. You could hand them a recipe with exact steps — that&apos;s a program following <b className="text-nebula">hand-written rules</b>.
              </p>
              <p className="mt-3 text-lg leading-relaxed">
                Or you could let them watch you make tea a hundred times until they figure out the pattern themselves. That&apos;s <b className="text-holo">machine learning</b>!
              </p>
              <p className="mt-3 leading-relaxed text-muted">
                Both count as <b className="text-ink">Artificial Intelligence</b> — machines doing smart things. But only one of them <i>learns from data</i>. Sort each AI into the right group!
              </p>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {(["rules", "learns"] as SortBin[]).map((b) => (
                  <div key={b} className={`chamfer-sm flex items-center gap-3 p-3 ${b === "rules" ? "bg-nebula/10 text-nebula" : "bg-holo/10 text-holo"}`}>
                    {b === "rules" ? <ScrollText size={22} /> : <BrainCircuit size={22} />}
                    <div>
                      <div className="font-display text-sm font-bold uppercase tracking-wider">{BIN_LABELS[b].title}</div>
                      <div className="text-xs text-muted">{BIN_LABELS[b].sub}</div>
                    </div>
                  </div>
                ))}
              </div>
              <Button variant="primary" size="lg" className="mt-6 w-full" onClick={() => setStage("play")}>
                Start sorting
              </Button>
            </Panel>
          </motion.div>
        )}

        {stage === "play" && card && (
          <div className="flex w-full max-w-5xl flex-col items-center gap-5">
            <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
              {(["rules", "learns"] as SortBin[]).map((b, idx) => {
                const picked = answer?.bin === b;
                const isAnswer = answer && card.answer === b;
                const idleStyle = b === "rules" ? "bg-nebula/10 text-nebula hover:bg-nebula/20" : "bg-holo/10 text-holo hover:bg-holo/20";
                const bin = (
                  <button
                    key={b}
                    disabled={!!answer}
                    onClick={() => choose(b)}
                    className={`chamfer flex h-full min-h-40 flex-col items-center justify-center gap-2 p-4 text-center transition ${
                      isAnswer ? "bg-leaf/20 text-leaf ring-2 ring-leaf" : picked ? "bg-alert/20 text-alert" : idleStyle
                    }`}
                  >
                    {b === "rules" ? <ScrollText size={30} /> : <BrainCircuit size={30} />}
                    <div className="font-display text-sm font-bold uppercase tracking-wider sm:text-base">{BIN_LABELS[b].title}</div>
                    <div className="hidden text-xs text-muted sm:block">{BIN_LABELS[b].sub}</div>
                    <div className="mt-1 flex items-center gap-1 text-xs text-muted">
                      {b === "rules" ? <><ArrowLeft size={12} /> key</> : <>key <ArrowRight size={12} /></>}
                    </div>
                  </button>
                );
                return idx === 0 ? (
                  bin
                ) : (
                  <div key="wrap" className="contents">
                    <div className="w-[min(60vw,24rem)]">
                      <AnimatePresence mode="wait">
                        <DraggableCard key={card.id} card={card} onChoose={choose} disabled={!!answer} />
                      </AnimatePresence>
                    </div>
                    {bin}
                  </div>
                );
              })}
            </div>

            <div className="min-h-36 w-full max-w-2xl">
              <AnimatePresence mode="wait">
                {answer && (
                  <motion.div key={card.id} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className="flex items-start gap-4">
                    <FloatingByte mood={answer.correct ? "happy" : "sad"} className="h-20 w-20 shrink-0" />
                    <div className="flex-1">
                      <div className={`flex items-center gap-1.5 font-display text-lg font-bold ${answer.correct ? "text-leaf" : "text-alert"}`}>
                        {answer.correct ? <Check size={20} /> : <X size={20} />}
                        {answer.correct ? (streak >= 3 ? `Correct! ${streak} in a row!` : "Correct!") : `Not quite — it's "${BIN_LABELS[card.answer].title}"`}
                      </div>
                      <p className="mt-1 text-ink/90">{card.explain}</p>
                      <Button variant="primary" size="sm" className="mt-3" onClick={next} silent>
                        {i < deck.length - 1 ? "Next card" : "See results"} <ArrowRight size={16} />
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}

        {stage === "results" && (
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-2xl">
            <Panel tone="sun" innerClassName="p-6 sm:p-8">
              <div className="flex flex-col items-center text-center">
                <FloatingByte mood={byteMood} className="h-28 w-28" />
                <Eyebrow className="mt-2 !text-sun">Mission Complete</Eyebrow>
                <h3 className="mt-1 font-display text-3xl font-bold">{stars === 3 ? "Flawless!" : stars === 2 ? "Great work!" : "Good start!"}</h3>
                <div className="mt-4">
                  <Stars count={stars} size={40} animate />
                </div>
                <p className="mt-3 text-muted">
                  {score}/{deck.length} sorted correctly · {xpPreview > 0 ? <span className="font-display font-semibold text-sun">+{xpPreview} XP</span> : "no new XP (beat your best stars to earn more)"}
                </p>
              </div>
              <div className="mt-6 chamfer-sm bg-night-800/80 p-5">
                <Eyebrow>What you learned</Eyebrow>
                <ul className="mt-3 space-y-2">
                  {ORIENTATION.learning.points.map((p) => (
                    <li key={p} className="flex gap-2.5 text-[15px] leading-snug">
                      <Check size={18} className="mt-0.5 shrink-0 text-leaf" /> {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                {stars < 3 && (
                  <Button icon={<RotateCcw size={16} />} onClick={restart}>
                    Try for 3 stars
                  </Button>
                )}
                <Button variant="reward" onClick={() => onFinish(stars, score)} silent>
                  {xpPreview > 0 ? "Claim rewards" : "Finish"}
                </Button>
              </div>
            </Panel>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
