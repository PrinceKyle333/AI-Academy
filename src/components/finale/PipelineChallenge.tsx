"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Cpu } from "lucide-react";
import { useMemo, useState } from "react";
import { FloatingByte, OrionImage } from "@/components/characters/Avatar";
import { Button } from "@/components/ui/Button";
import { Eyebrow, Panel } from "@/components/ui/Panel";
import { ChallengeBrief, ChallengeFrame, ChallengeResults } from "@/components/hud/ChallengeKit";
import { CHALLENGES, REBOOTING_ORION, starsForMistakes, xpPreview } from "@/data/missions";
import { audio } from "@/lib/audio";
import { useGameStore } from "@/store/gameStore";

const DEF = CHALLENGES["core-pipeline"];
type Stage = "brief" | "order" | "tools" | "results";

const STEPS = [
  { id: "define", label: "Define the problem", memory: "Every mission started with a question worth answering." },
  { id: "collect", label: "Collect data", memory: "The camera traps in the Data Forest." },
  { id: "clean", label: "Label & clean the data", memory: "Echo's labeling table and the Great Data Tree." },
  { id: "split", label: "Split into training and test data", memory: "The new parcels, new fields and new flowers you held back." },
  { id: "train", label: "Train the model", memory: "Epochs and learning rates in the Neural Network Lab." },
  { id: "evaluate", label: "Evaluate on the test data", memory: "Confusion matrices and validation errors." },
  { id: "deploy", label: "Deploy & keep monitoring", memory: "Bringing the City Sorter and the Forecast Beacon back online." },
];

type Tool = "classification" | "regression" | "clustering" | "rules";
const TOOLS: Record<Tool, { label: string; color: string }> = {
  classification: { label: "Classification", color: "#ff6fb5" },
  regression: { label: "Regression", color: "#ffc857" },
  clustering: { label: "Clustering", color: "#5dffb0" },
  rules: { label: "Simple rules", color: "#8f9bd0" },
};

const SCENARIOS: { text: string; answer: Tool; why: string }[] = [
  { text: "Sort incoming messages into 'urgent' and 'can wait'.", answer: "classification", why: "Two categories to choose between: that's classification." },
  { text: "Predict how much power Classification City will use tomorrow.", answer: "regression", why: "The answer is a number, so it's regression." },
  { text: "Find groups of citizens with similar travel habits. Nobody has labeled them.", answer: "clustering", why: "No labels, looking for groups: clustering." },
  { text: "Turn the academy's lights on at 7pm every evening.", answer: "rules", why: "The logic is simple and never changes. A rule is enough; no learning needed." },
  { text: "Recognize which animal is in a camera-trap photo.", answer: "classification", why: "Pick one animal from a list of categories: classification." },
];

function shuffled<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export function PipelineChallenge({ onExit, onFinish }: { onExit: () => void; onFinish: (stars: number, score: number) => void }) {
  const [stage, setStage] = useState<Stage>("brief");
  const [placed, setPlaced] = useState<string[]>([]);
  const [shake, setShake] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [q, setQ] = useState(0);
  const [picked, setPicked] = useState<Tool | null>(null);
  const [seed, setSeed] = useState(0);
  const record = useGameStore((s) => s.missions[DEF.id]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const deck = useMemo(() => shuffled(STEPS), [seed]);

  const total = STEPS.length + SCENARIOS.length;
  const score = Math.max(0, total - mistakes);
  const stars = starsForMistakes(mistakes);
  const xp = xpPreview(DEF.id, stars, record);
  const progress = (placed.length + (stage === "tools" ? q + (picked ? 1 : 0) : stage === "results" ? SCENARIOS.length : 0)) / total;

  const pick = (id: string) => {
    if (placed.includes(id)) return;
    if (STEPS[placed.length].id === id) {
      audio.play("correct");
      setPlaced((p) => [...p, id]);
    } else {
      audio.play("wrong");
      setMistakes((m) => m + 1);
      setShake(id);
      setTimeout(() => setShake(null), 400);
    }
  };

  const choose = (t: Tool) => {
    if (picked) return;
    setPicked(t);
    const ok = t === SCENARIOS[q].answer;
    audio.play(ok ? "correct" : "wrong");
    if (!ok) setMistakes((m) => m + 1);
  };

  const nextQ = () => {
    if (q + 1 >= SCENARIOS.length) {
      setStage("results");
      audio.play("reward");
      return;
    }
    setQ((n) => n + 1);
    setPicked(null);
  };

  const restart = () => {
    setPlaced([]);
    setMistakes(0);
    setQ(0);
    setPicked(null);
    setSeed((s) => s + 1);
    setStage("order");
  };

  const lastStep = STEPS[placed.length - 1];
  const done = placed.length === STEPS.length;

  return (
    <ChallengeFrame
      theme="core"
      eyebrow="Nexus Academy · ORION Signal"
      title="Rebooting ORION"
      onExit={onExit}
      progress={stage === "brief" ? undefined : progress}
      stats={stage === "order" || stage === "tools" ? [{ label: "Mistakes", value: mistakes, className: mistakes ? "text-alert" : "text-leaf" }] : undefined}
    >
      {stage === "brief" && (
        <ChallengeBrief concept="The machine learning pipeline" startLabel="Begin the reboot" onStart={() => setStage("order")}>
          <p>
            ORION&apos;s knowledge is back: data, neurons, classes and predictions. But ORION has forgotten <i>how to learn</i>. Its learning pipeline is scrambled.
          </p>
          <p>
            Rebuild it in the right order, then help ORION choose the <b className="text-holo">right tool</b> for each job. Everything you need, you already learned out there.
          </p>
        </ChallengeBrief>
      )}

      {stage === "order" && (
        <div className="grid w-full max-w-5xl gap-5 md:grid-cols-[1fr_1fr]">
          <Panel innerClassName="p-5">
            <div className="flex items-center gap-2"><Cpu size={16} className="text-holo" /><Eyebrow>ORION&apos;s learning pipeline</Eyebrow></div>
            <ol className="mt-4 space-y-2">
              {STEPS.map((s, i) => {
                const filled = i < placed.length;
                return (
                  <li key={s.id} className={`chamfer-sm flex items-center gap-3 px-3 py-2.5 ${filled ? "bg-holo/10" : i === placed.length ? "bg-night-700 ring-1 ring-holo/50" : "bg-night-800/70"}`}>
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full font-display text-sm font-bold ${filled ? "bg-holo text-night-950" : "bg-night-900 text-muted"}`}>{i + 1}</span>
                    <span className={filled ? "font-semibold" : "text-muted/60"}>{filled ? s.label : i === placed.length ? "Which step comes next?" : "· · ·"}</span>
                    {filled && <Check size={16} className="ml-auto text-leaf" />}
                  </li>
                );
              })}
            </ol>
          </Panel>
          <div className="flex flex-col gap-4">
            <div className="grid gap-2">
              {deck.map((s) => {
                const used = placed.includes(s.id);
                return (
                  <motion.button
                    key={s.id}
                    disabled={used}
                    onClick={() => pick(s.id)}
                    animate={shake === s.id ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
                    transition={{ duration: 0.35 }}
                    className={`chamfer-sm px-4 py-3 text-left font-display font-semibold transition ${used ? "bg-night-900 text-muted/30" : shake === s.id ? "bg-alert/20 text-ink" : "bg-night-700 text-ink hover:bg-night-600"}`}
                  >
                    {s.label}
                  </motion.button>
                );
              })}
            </div>
            <div className="flex items-start gap-3">
              <FloatingByte mood={done ? "excited" : "idle"} className="h-14 w-14 shrink-0" />
              <AnimatePresence mode="wait">
                <motion.p key={placed.length} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm leading-relaxed">
                  {lastStep ? <>Remember? <b className="text-holo">{lastStep.label}</b>: {lastStep.memory}</> : "Click the steps in order. What's the very first thing you do before building any AI?"}
                </motion.p>
              </AnimatePresence>
            </div>
            {done && (
              <Button variant="primary" onClick={() => setStage("tools")}>
                Pipeline restored! Next: the right tools <ArrowRight size={16} />
              </Button>
            )}
          </div>
        </div>
      )}

      {stage === "tools" && (
        <div className="flex w-full max-w-3xl flex-col items-center gap-5">
          <div className="flex items-center gap-3">
            <OrionImage className="h-16 w-16" />
            <Eyebrow>ORION asks · {q + 1} of {SCENARIOS.length}</Eyebrow>
          </div>
          <Panel tone="holo" className="w-full" innerClassName="p-6 text-center">
            <p className="font-display text-xl font-semibold leading-snug sm:text-2xl">&ldquo;{SCENARIOS[q].text}&rdquo;</p>
            <p className="mt-2 text-sm text-muted">Which tool should I use?</p>
          </Panel>
          <div className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-4">
            {(Object.keys(TOOLS) as Tool[]).map((t) => {
              const isAnswer = picked && t === SCENARIOS[q].answer;
              const isWrongPick = picked === t && t !== SCENARIOS[q].answer;
              return (
                <button
                  key={t}
                  disabled={!!picked}
                  onClick={() => choose(t)}
                  className={`chamfer-sm px-3 py-4 font-display font-bold transition ${isAnswer ? "bg-leaf text-night-950" : isWrongPick ? "bg-alert/30 text-ink" : picked ? "bg-night-800 text-muted/50" : "bg-night-700 hover:bg-night-600"}`}
                  style={!picked ? { boxShadow: `inset 0 -3px 0 ${TOOLS[t].color}` } : undefined}
                >
                  {TOOLS[t].label}
                </button>
              );
            })}
          </div>
          <AnimatePresence>
            {picked && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex w-full flex-col items-center gap-3">
                <p className={`text-center ${picked === SCENARIOS[q].answer ? "text-leaf" : "text-sun"}`}>{SCENARIOS[q].why}</p>
                <Button variant="primary" onClick={nextQ}>{q + 1 >= SCENARIOS.length ? "Reboot ORION" : "Next"} <ArrowRight size={16} /></Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {stage === "results" && (
        <ChallengeResults
          stars={stars}
          xp={xp}
          summary={`${score}/${total} correct`}
          points={REBOOTING_ORION.learning.points}
          onRetry={restart}
          onFinish={() => onFinish(stars, score)}
        />
      )}
    </ChallengeFrame>
  );
}
