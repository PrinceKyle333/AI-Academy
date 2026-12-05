"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Bird, Check, Flame, HelpCircle, Rabbit, Squirrel, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { FloatingByte } from "@/components/characters/Avatar";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { ChallengeBrief, ChallengeFrame, ChallengeResults } from "./ChallengeKit";
import { Snapshot } from "./Snapshot";
import { LABEL_BINS, LABEL_CARDS, type LabelBin } from "@/data/forest";
import { CHALLENGES, SEEDS_OF_DATA, starsForMistakes, xpPreview } from "@/data/missions";
import { audio } from "@/lib/audio";
import { useGameStore } from "@/store/gameStore";

const DEF = CHALLENGES["df-label"];
type Stage = "brief" | "play" | "results";

const BIN_ICON: Record<LabelBin, React.ElementType> = { bird: Bird, rabbit: Rabbit, squirrel: Squirrel, unclear: HelpCircle };
const BIN_STYLE: Record<LabelBin, string> = {
  bird: "bg-holo/10 text-holo hover:bg-holo/20",
  rabbit: "bg-[#ff6fb5]/10 text-[#ff6fb5] hover:bg-[#ff6fb5]/20",
  squirrel: "bg-sun/10 text-sun hover:bg-sun/20",
  unclear: "bg-muted/10 text-muted hover:bg-muted/20",
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function LabelingChallenge({ onExit, onFinish }: { onExit: () => void; onFinish: (stars: number, score: number) => void }) {
  const [stage, setStage] = useState<Stage>("brief");
  const [deck, setDeck] = useState(() => shuffle(LABEL_CARDS));
  const [i, setI] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [streak, setStreak] = useState(0);
  const [answer, setAnswer] = useState<{ bin: LabelBin; correct: boolean } | null>(null);
  const record = useGameStore((s) => s.missions[DEF.id]);

  const card = deck[i];
  const stars = starsForMistakes(mistakes);
  const score = deck.length - mistakes;
  const xp = xpPreview(DEF.id, stars, record);

  const choose = useCallback(
    (bin: LabelBin) => {
      if (answer || stage !== "play" || !card) return;
      const correct = bin === card.answer;
      setAnswer({ bin, correct });
      audio.play(correct ? "correct" : "wrong");
      if (correct) setStreak((s) => s + 1);
      else {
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
    setDeck(shuffle(LABEL_CARDS));
    setI(0);
    setMistakes(0);
    setStreak(0);
    setAnswer(null);
    setStage("play");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || stage !== "play") return;
      const bin = LABEL_BINS.find((b) => b.key === e.key);
      if (!answer && bin) choose(bin.id);
      else if (answer && (e.key === "Enter" || e.key === " " || e.key === "ArrowRight")) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, answer, choose, next]);

  return (
    <ChallengeFrame
      eyebrow="Data Forest · Labeling Table"
      title={DEF.title}
      onExit={onExit}
      stats={
        stage === "play"
          ? [
              { label: "Photo", value: <>{i + 1}<span className="text-muted">/{deck.length}</span></> },
              { label: "Streak", value: <><Flame size={16} /> {streak}</>, className: streak >= 2 ? "text-ember" : "" },
              { label: "Misses", value: mistakes, className: "text-alert" },
            ]
          : undefined
      }
      progress={stage === "play" ? (i + (answer ? 1 : 0)) / deck.length : undefined}
    >
      {stage === "brief" && (
        <ChallengeBrief concept="Labeling data" startLabel="Start labeling" onStart={() => setStage("play")}>
          <p>
            You collected <b className="text-leaf">{LABEL_CARDS.length} photos</b> from the camera traps. On their own they&apos;re just pictures. To teach an AI, each one needs a{" "}
            <b className="text-holo">label</b>: the right answer.
          </p>
          <p>Label each photo as a bird, a rabbit or a squirrel. Some will be at night, tiny, or half out of frame. Look at the shape!</p>
          <p className="text-base text-muted">
            If a photo is <b className="text-ink">too blurry or empty</b> to be sure, label it <b className="text-ink">Unclear</b>. A guessed label can teach the model a mistake.
          </p>
        </ChallengeBrief>
      )}

      {stage === "play" && card && (
        <div className="flex w-full max-w-4xl flex-col items-center gap-5">
          <div className="w-full max-w-lg">
            <AnimatePresence mode="wait">
              <motion.div key={card.id} initial={{ y: 30, opacity: 0, rotate: -2 }} animate={{ y: 0, opacity: 1, rotate: 0 }} exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.15 } }}>
                <Panel tone="holo" innerClassName="p-3">
                  <Snapshot shot={card.shot} className="shadow-[inset_0_0_40px_rgba(0,0,0,0.5)]" />
                </Panel>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="grid w-full max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            {LABEL_BINS.map((b) => {
              const Icon = BIN_ICON[b.id];
              const picked = answer?.bin === b.id;
              const isAnswer = answer && card.answer === b.id;
              return (
                <button
                  key={b.id}
                  disabled={!!answer}
                  onClick={() => choose(b.id)}
                  className={`chamfer-sm flex flex-col items-center gap-1.5 px-3 py-4 transition ${isAnswer ? "bg-leaf/20 text-leaf ring-2 ring-leaf" : picked ? "bg-alert/20 text-alert" : BIN_STYLE[b.id]}`}
                >
                  <Icon size={28} />
                  <span className="font-display text-sm font-bold uppercase tracking-wider">{b.title}</span>
                  <kbd className="rounded bg-night-950/50 px-1.5 text-[10px] text-muted">{b.key}</kbd>
                </button>
              );
            })}
          </div>

          <div className="min-h-32 w-full max-w-2xl">
            <AnimatePresence mode="wait">
              {answer && (
                <motion.div key={card.id} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} className="flex items-start gap-4">
                  <FloatingByte mood={answer.correct ? "happy" : "sad"} className="h-20 w-20 shrink-0" />
                  <div className="flex-1">
                    <div className={`flex items-center gap-1.5 font-display text-lg font-bold ${answer.correct ? "text-leaf" : "text-alert"}`}>
                      {answer.correct ? <Check size={20} /> : <X size={20} />}
                      {answer.correct
                        ? streak >= 3 ? `Correct! ${streak} in a row!` : "Correct!"
                        : `Not quite. It's "${LABEL_BINS.find((b) => b.id === card.answer)!.title}"`}
                    </div>
                    <p className="mt-1 text-ink/90">{card.explain}</p>
                    <Button variant="primary" size="sm" className="mt-3" onClick={next} silent>
                      {i < deck.length - 1 ? "Next photo" : "See results"} <ArrowRight size={16} />
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {stage === "results" && (
        <ChallengeResults
          stars={stars}
          xp={xp}
          summary={`${score}/${deck.length} labeled correctly`}
          points={SEEDS_OF_DATA.learning.points.slice(0, 3)}
          onRetry={restart}
          onFinish={() => onFinish(stars, score)}
        />
      )}
    </ChallengeFrame>
  );
}
