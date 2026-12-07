"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Circle, Loader2, Play, RotateCcw, Zap } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Sequential } from "@tensorflow/tfjs";
import { FloatingByte } from "@/components/characters/Avatar";
import { Button } from "@/components/ui/Button";
import { Eyebrow, Panel } from "@/components/ui/Panel";
import { ChallengeBrief, ChallengeFrame, ChallengeResults } from "@/components/hud/ChallengeKit";
import { MetricChart } from "@/components/hud/MetricChart";
import { CHALLENGES, SPARK_THE_NEURONS, xpPreview } from "@/data/missions";
import { audio } from "@/lib/audio";
import { gauss, loadTf, seeded, sleep, type TF } from "@/lib/tf";
import { useGameStore } from "@/store/gameStore";

const DEF = CHALLENGES["lab-regress"];
type Stage = "brief" | "manual" | "train" | "results";

// Sunlight hours -> glowberries harvested. Normalized to 0..1 for training.
const X_MAX = 12;
const Y_MAX = 50;
const DATA = (() => {
  const r = seeded(42);
  return Array.from({ length: 24 }, () => {
    const x = 1 + r() * 11;
    return { x, y: Math.max(1, 3.2 * x + 6 + gauss(r) * 3) };
  });
})();

/** Best possible straight line (ordinary least squares), to judge the player's fits. */
const BEST = (() => {
  const n = DATA.length;
  const mx = DATA.reduce((a, p) => a + p.x, 0) / n;
  const my = DATA.reduce((a, p) => a + p.y, 0) / n;
  const slope = DATA.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0) / DATA.reduce((a, p) => a + (p.x - mx) ** 2, 0);
  return { slope, intercept: my - slope * mx };
})();
const mse = (slope: number, intercept: number) => DATA.reduce((a, p) => a + (slope * p.x + intercept - p.y) ** 2, 0) / DATA.length;
const BEST_MSE = mse(BEST.slope, BEST.intercept);
const MANUAL_TARGET = BEST_MSE * 1.6;
const TRAINED_TARGET = BEST_MSE * 1.15;

const RATES = [
  { lr: 0.05, label: "Tiny steps", sub: "0.05" },
  { lr: 0.5, label: "Just right", sub: "0.5" },
  { lr: 1.0, label: "Giant leaps", sub: "1.0" },
];
const EPOCHS = 60;

function Scatter({ lines, probe }: { lines: { slope: number; intercept: number; color: string; dashed?: boolean; label: string }[]; probe?: { x: number; y: number } | null }) {
  const W = 420;
  const H = 280;
  const pad = { l: 40, r: 12, t: 12, b: 34 };
  const sx = (x: number) => pad.l + (x / 14) * (W - pad.l - pad.r);
  const sy = (y: number) => pad.t + (1 - Math.min(60, Math.max(0, y)) / 60) * (H - pad.t - pad.b);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Sunlight hours versus glowberries harvested">
      {[0, 20, 40, 60].map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={sy(t)} y2={sy(t)} stroke="#2c3a80" strokeDasharray={t ? "3 3" : undefined} opacity={0.6} />
          <text x={pad.l - 6} y={sy(t) + 3} fontSize={10} fill="#8f9bd0" textAnchor="end">{t}</text>
        </g>
      ))}
      {[0, 2, 4, 6, 8, 10, 12, 14].map((t) => (
        <text key={t} x={sx(t)} y={H - pad.b + 14} fontSize={10} fill="#8f9bd0" textAnchor="middle">{t}</text>
      ))}
      <text x={(W + pad.l) / 2} y={H - 4} fontSize={10} fill="#8f9bd0" textAnchor="middle">Hours of sunlight</text>
      <text x={10} y={(H - pad.b) / 2} fontSize={10} fill="#8f9bd0" textAnchor="middle" transform={`rotate(-90 10 ${(H - pad.b) / 2})`}>Glowberries</text>
      <defs>
        <clipPath id="plot"><rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} /></clipPath>
      </defs>
      <g clipPath="url(#plot)">
        {lines.map((l) =>
          Number.isFinite(l.slope) && Number.isFinite(l.intercept) ? (
            <line key={l.label} x1={sx(0)} y1={sy(l.intercept)} x2={sx(14)} y2={sy(l.slope * 14 + l.intercept)} stroke={l.color} strokeWidth={2.5} strokeDasharray={l.dashed ? "6 5" : undefined} />
          ) : null,
        )}
      </g>
      {DATA.map((p, i) => (
        <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={4.5} fill="#e8ecff" stroke="#0a0f2c" strokeWidth={2}>
          <title>{`${p.x.toFixed(1)} h → ${p.y.toFixed(0)} glowberries`}</title>
        </circle>
      ))}
      {probe && (
        <g>
          <line x1={sx(probe.x)} x2={sx(probe.x)} y1={sy(0)} y2={sy(probe.y)} stroke="#a78bfa" strokeDasharray="3 3" />
          <circle cx={sx(probe.x)} cy={sy(probe.y)} r={7} fill="#a78bfa" stroke="#0a0f2c" strokeWidth={2} />
        </g>
      )}
    </svg>
  );
}

function Goal({ done, children }: { done: boolean; children: React.ReactNode }) {
  return (
    <li className={`flex items-start gap-2 text-sm ${done ? "text-leaf" : "text-ink/90"}`}>
      {done ? <Check size={16} className="mt-0.5 shrink-0" /> : <Circle size={16} className="mt-0.5 shrink-0 text-line" />}
      <span>{children}</span>
    </li>
  );
}

export function PredictionConsole({ onExit, onFinish }: { onExit: () => void; onFinish: (stars: number, score: number) => void }) {
  const [stage, setStage] = useState<Stage>("brief");
  const [slope, setSlope] = useState(1);
  const [intercept, setIntercept] = useState(20);
  const [lr, setLr] = useState(0.5);
  const [model, setModel] = useState<{ slope: number; intercept: number } | null>(null);
  const [losses, setLosses] = useState<number[]>([]);
  const [training, setTraining] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [goals, setGoals] = useState({ manual: false, trained: false, explode: false });
  const [probeX, setProbeX] = useState(9);
  const [tf, setTf] = useState<TF | null>(null);
  const net = useRef<Sequential | null>(null);
  const alive = useRef(true);
  const record = useGameStore((s) => s.missions[DEF.id]);

  useEffect(() => {
    alive.current = true;
    loadTf().then((t) => alive.current && setTf(t));
    return () => {
      alive.current = false;
      net.current?.dispose();
    };
  }, []);

  const manualMse = mse(slope, intercept);
  const modelMse = model ? mse(model.slope, model.intercept) : Infinity;
  useEffect(() => {
    if (manualMse <= MANUAL_TARGET && !goals.manual) {
      setGoals((g) => ({ ...g, manual: true }));
      audio.play("correct");
    }
  }, [manualMse, goals.manual]);

  const score = Number(goals.manual) + Number(goals.trained) + Number(goals.explode);
  const stars = Math.max(1, score);
  const xp = xpPreview(DEF.id, stars, record);

  /** Builds a fresh single-neuron model: prediction = weight × hours + bias. */
  const reset = (t: TF) => {
    net.current?.dispose();
    const m = t.sequential({ layers: [t.layers.dense({ units: 1, inputShape: [1], kernelInitializer: "zeros", biasInitializer: "zeros" })] });
    m.compile({ optimizer: t.train.sgd(lr), loss: "meanSquaredError" });
    net.current = m;
    setModel({ slope: 0, intercept: 0 });
    setLosses([]);
    setExploded(false);
    return m;
  };

  const readLine = (m: Sequential) => {
    const [w, b] = m.getWeights().map((t) => t.dataSync()[0]);
    // Undo normalization: y/Y_MAX = w * x/X_MAX + b
    return { slope: (w * Y_MAX) / X_MAX, intercept: b * Y_MAX };
  };

  const train = async (fresh: boolean) => {
    const t = tf ?? (await loadTf());
    let m = net.current;
    if (fresh || !m || exploded) m = reset(t);
    else m.compile({ optimizer: t.train.sgd(lr), loss: "meanSquaredError" }); // keep weights, new step size
    setTraining(true);
    const xs = t.tensor2d(DATA.map((p) => [p.x / X_MAX]));
    const ys = t.tensor2d(DATA.map((p) => [p.y / Y_MAX]));
    let blew = false;
    try {
      await m.fit(xs, ys, {
        epochs: EPOCHS,
        batchSize: DATA.length, // full-batch gradient descent: one step per epoch, easy to watch
        callbacks: {
          onEpochEnd: async (_e, logs) => {
            if (!alive.current) return void (m!.stopTraining = true);
            const line = readLine(m!);
            const lossOrig = mse(line.slope, line.intercept);
            setModel(line);
            setLosses((l) => [...l, lossOrig]);
            if (!Number.isFinite(logs?.loss ?? NaN) || lossOrig > 1e5) {
              blew = true;
              m!.stopTraining = true;
            }
            await sleep(35);
          },
        },
      });
    } finally {
      xs.dispose();
      ys.dispose();
    }
    if (!alive.current) return;
    setTraining(false);
    const st = useGameStore.getState();
    st.bumpStat("trainings");
    st.unlockAchievement("first_model");
    if (blew) {
      setExploded(true);
      audio.play("wrong");
      st.setFlags(["lr_exploded"]);
      setGoals((g) => ({ ...g, explode: true }));
      return;
    }
    const final = readLine(m);
    if (mse(final.slope, final.intercept) <= TRAINED_TARGET) {
      setGoals((g) => ({ ...g, trained: true }));
      audio.play("levelup");
    } else audio.play("click");
  };

  const lastLoss = losses.length ? losses[losses.length - 1] : null;
  const byteLine = useMemo(() => {
    if (exploded) return { mood: "sad" as const, text: "WHOA! The steps were so big the line flew off the chart. That's a learning rate that's too high. The loss shot to infinity!" };
    if (training) return { mood: "excited" as const, text: "Watch the line! Each epoch, the model nudges its slope and height to shrink the loss." };
    if (goals.trained) return { mood: "happy" as const, text: "The model found a line that fits really well. Now it can predict harvests for any amount of sunlight!" };
    if (losses.length && !goals.trained) return { mood: "confused" as const, text: "Getting closer, but not there yet. Try more training, or a different learning rate." };
    return { mood: "idle" as const, text: "Pick a learning rate and press Train. The learning rate is how big each correction step is." };
  }, [exploded, training, goals.trained, losses.length]);

  const prediction = model && Number.isFinite(model.slope) ? model.slope * probeX + model.intercept : null;

  return (
    <ChallengeFrame
      theme="lab"
      eyebrow="Neural Network Lab · Prediction Console"
      title="Predict the Harvest"
      onExit={onExit}
      progress={stage === "manual" ? 0.33 : stage === "train" ? (goals.trained ? 1 : 0.66) : undefined}
    >
      {stage === "brief" && (
        <ChallengeBrief concept="Regression & learning rate" startLabel="Try it by hand first" onStart={() => setStage("manual")}>
          <p>
            Prediction Valley&apos;s farmers recorded how many <b className="text-sun">glowberries</b> they harvested after different amounts of sunlight. Can we predict tomorrow&apos;s harvest?
          </p>
          <p>
            Predicting a <i>number</i> is called <b className="text-nebula">regression</b>. The simplest model is a straight line: <span className="font-mono text-base text-holo">berries = slope × hours + start</span>.
          </p>
          <p className="text-base text-muted">First you&apos;ll fit the line yourself. Then a real one-neuron model will learn it with gradient descent.</p>
        </ChallengeBrief>
      )}

      {stage === "manual" && (
        <div className="grid w-full max-w-5xl gap-5 md:grid-cols-[1.3fr_1fr]">
          <Panel innerClassName="p-4">
            <Scatter lines={[{ slope, intercept, color: "#ffc857", label: "yours" }]} />
          </Panel>
          <div className="flex flex-col gap-4">
            <Panel innerClassName="p-5">
              <Eyebrow>Your line</Eyebrow>
              <label className="mt-4 block text-sm">
                <div className="flex justify-between"><span className="text-muted">Slope (berries per hour)</span><b className="tabular-nums">{slope.toFixed(1)}</b></div>
                <input type="range" min={0} max={6} step={0.1} value={slope} onChange={(e) => setSlope(+e.target.value)} className="mt-1 w-full accent-[#ffc857]" />
              </label>
              <label className="mt-3 block text-sm">
                <div className="flex justify-between"><span className="text-muted">Start (berries with 0 hours)</span><b className="tabular-nums">{intercept.toFixed(1)}</b></div>
                <input type="range" min={-10} max={30} step={0.5} value={intercept} onChange={(e) => setIntercept(+e.target.value)} className="mt-1 w-full accent-[#ffc857]" />
              </label>
              <div className="mt-5 chamfer-sm bg-night-800 p-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs uppercase tracking-wider text-muted">Loss (mean squared error)</span>
                  <span className={`font-display text-xl font-bold tabular-nums ${goals.manual ? "text-leaf" : "text-ember"}`}>{manualMse.toFixed(1)}</span>
                </div>
                <p className="mt-1 text-xs text-muted">Average of (prediction − real)² over every point. Lower is better. Target: under {MANUAL_TARGET.toFixed(0)}.</p>
              </div>
            </Panel>
            <ul className="space-y-1.5">
              <Goal done={goals.manual}>Fit the line by hand (loss under {MANUAL_TARGET.toFixed(0)})</Goal>
            </ul>
            <Button variant="primary" onClick={() => setStage("train")}>
              {goals.manual ? "Nice! Now let the machine learn" : "Skip: let the machine learn"} <ArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}

      {stage === "train" && (
        <div className="grid w-full max-w-5xl gap-5 md:grid-cols-[1.3fr_1fr]">
          <div className="flex flex-col gap-4">
            <Panel innerClassName="p-4">
              <Scatter
                lines={[
                  ...(goals.manual ? [{ slope, intercept, color: "#ffc857", dashed: true, label: "yours" }] : []),
                  ...(model ? [{ slope: model.slope, intercept: model.intercept, color: "#5ef2ff", label: "model" }] : []),
                ]}
                probe={goals.trained && prediction !== null ? { x: probeX, y: prediction } : null}
              />
              <div className="mt-1 flex flex-wrap gap-4 px-2 text-xs text-muted">
                <span className="flex items-center gap-1.5"><span className="h-0.5 w-5 bg-holo" /> Model&apos;s line</span>
                {goals.manual && <span className="flex items-center gap-1.5"><span className="h-0.5 w-5 border-t-2 border-dashed border-sun" /> Your line</span>}
              </div>
            </Panel>
            {goals.trained && prediction !== null && (
              <Panel tone="holo" innerClassName="p-4">
                <Eyebrow>Make a prediction</Eyebrow>
                <label className="mt-2 flex items-center gap-3 text-sm">
                  <span className="text-muted">Sunlight</span>
                  <input type="range" min={0} max={14} step={0.5} value={probeX} onChange={(e) => setProbeX(+e.target.value)} className="flex-1 accent-[#a78bfa]" />
                  <b className="w-14 tabular-nums">{probeX} h</b>
                </label>
                <p className="mt-2 text-sm">The model predicts <b className="font-display text-lg text-nebula">{Math.round(prediction)}</b> glowberries.</p>
              </Panel>
            )}
          </div>

          <div className="flex flex-col gap-4">
            <Panel innerClassName="p-5">
              <Eyebrow>Learning rate</Eyebrow>
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {RATES.map((r) => (
                  <button
                    key={r.lr}
                    disabled={training}
                    onClick={() => setLr(r.lr)}
                    className={`chamfer-sm px-2 py-2.5 text-center transition disabled:opacity-50 ${lr === r.lr ? "bg-nebula text-night-950" : "bg-night-800 text-muted hover:text-ink"}`}
                  >
                    <div className="font-display text-xs font-bold uppercase tracking-wider">{r.label}</div>
                    <div className="text-[11px] tabular-nums opacity-80">{r.sub}</div>
                  </button>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button size="sm" variant="primary" disabled={training || !tf} icon={training || !tf ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />} onClick={() => train(!model)}>
                  {training ? "Training…" : model && !exploded ? `Train ${EPOCHS} more` : `Train ${EPOCHS} epochs`}
                </Button>
                <Button size="sm" disabled={training || !model} icon={<RotateCcw size={15} />} onClick={() => tf && reset(tf)}>Reset model</Button>
              </div>
              <div className="mt-4">
                <MetricChart title="Loss" values={losses} color="#ff7a59" format={(v) => (v > 9999 ? v.toExponential(0) : v.toFixed(1))} domain={[0, Math.max(60, Math.min(400, losses[0] ?? 60))]} />
              </div>
              <p className="mt-1 text-xs text-muted">Target: loss under {TRAINED_TARGET.toFixed(1)}{lastLoss !== null && Number.isFinite(lastLoss) ? ` · now ${lastLoss.toFixed(1)}` : ""}</p>
            </Panel>
            <div className="flex items-start gap-3">
              <FloatingByte mood={byteLine.mood} className="h-14 w-14 shrink-0" />
              <AnimatePresence mode="wait">
                <motion.p key={byteLine.text} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm leading-relaxed">{byteLine.text}</motion.p>
              </AnimatePresence>
            </div>
            <ul className="space-y-1.5">
              <Goal done={goals.manual}>Fit the line by hand</Goal>
              <Goal done={goals.trained}>Train the model until loss is under {TRAINED_TARGET.toFixed(1)}</Goal>
              <Goal done={goals.explode}>Discover what a huge learning rate does</Goal>
            </ul>
            <Button variant="reward" disabled={!goals.trained || training} onClick={() => { setStage("results"); audio.play("reward"); }}>
              {goals.trained ? "Finish" : "Train a good model to finish"} {goals.trained && <Zap size={15} />}
            </Button>
          </div>
        </div>
      )}

      {stage === "results" && (
        <ChallengeResults
          stars={stars}
          xp={xp}
          summary={`${score}/3 lab goals · final loss ${modelMse.toFixed(1)}`}
          points={[
            "Regression means predicting a number, like a harvest, a price or a temperature.",
            SPARK_THE_NEURONS.learning.points[1],
            "Gradient descent improves the model step by step, always moving downhill on the loss.",
            SPARK_THE_NEURONS.learning.points[3],
          ]}
          onRetry={() => setStage("train")}
          onFinish={() => onFinish(stars, score)}
        />
      )}
    </ChallengeFrame>
  );
}
