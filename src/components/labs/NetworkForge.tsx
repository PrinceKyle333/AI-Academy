"use client";

import { ArrowRight, Check, Loader2, Minus, Play, Plus, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Sequential } from "@tensorflow/tfjs";
import { FloatingByte } from "@/components/characters/Avatar";
import { Button } from "@/components/ui/Button";
import { Eyebrow, Panel } from "@/components/ui/Panel";
import { ChallengeBrief, ChallengeFrame, ChallengeResults } from "@/components/hud/ChallengeKit";
import { MetricChart } from "@/components/hud/MetricChart";
import { CHALLENGES, SPARK_THE_NEURONS, xpPreview } from "@/data/missions";
import { audio } from "@/lib/audio";
import { gauss, loadTf, seeded, type TF } from "@/lib/tf";
import { useGameStore } from "@/store/gameStore";

const DEF = CHALLENGES["lab-forge"];
type Stage = "brief" | "play" | "results";
type DatasetId = "clusters" | "xor" | "ring";
type Act = "relu" | "tanh";
type Pt = { x: number; y: number; c: 0 | 1 };

const EPOCHS = 150;
const SOLVE_AT = 0.95;
const GRID = 40;
const COLORS = { a: [94, 242, 255], b: [255, 111, 181] }; // class 0 = holo, class 1 = pink

const DATASETS: { id: DatasetId; title: string; hint: string; make: () => Pt[] }[] = [
  {
    id: "clusters", title: "Two Clusters", hint: "Two separate groups. A straight line can split them.",
    make: () => {
      const r = seeded(11);
      return Array.from({ length: 200 }, (_, i) => {
        const c = (i % 2) as 0 | 1;
        const [cx, cy] = c ? [0.45, 0.4] : [-0.45, -0.35];
        return { x: cx + gauss(r) * 0.2, y: cy + gauss(r) * 0.2, c };
      });
    },
  },
  {
    id: "xor", title: "Checkerboard", hint: "Opposite corners match. No single straight line works!",
    make: () => {
      const r = seeded(23);
      const pts: Pt[] = [];
      while (pts.length < 220) {
        const x = r() * 2 - 1;
        const y = r() * 2 - 1;
        if (Math.abs(x) < 0.08 || Math.abs(y) < 0.08) continue;
        pts.push({ x, y, c: x * y > 0 ? 1 : 0 });
      }
      return pts;
    },
  },
  {
    id: "ring", title: "Bullseye", hint: "One class surrounds the other. The boundary must curve all the way round.",
    make: () => {
      const r = seeded(37);
      return Array.from({ length: 220 }, (_, i) => {
        const c = (i % 2) as 0 | 1;
        const rad = c ? r() * 0.4 : 0.62 + r() * 0.32;
        const a = r() * Math.PI * 2;
        return { x: Math.cos(a) * rad, y: Math.sin(a) * rad, c };
      });
    },
  },
];

function NetDiagram({ layers }: { layers: number[] }) {
  const cols = [2, ...layers, 1];
  const W = 280;
  const H = 150;
  const cx = (i: number) => 20 + (i / (cols.length - 1)) * (W - 40);
  const cy = (n: number, j: number) => H / 2 + (j - (n - 1) / 2) * Math.min(17, (H - 20) / Math.max(1, n));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-label={`Network: 2 inputs, ${layers.length} hidden layers, 1 output`}>
      {cols.slice(0, -1).map((n, i) =>
        Array.from({ length: n }).flatMap((_, j) =>
          Array.from({ length: cols[i + 1] }).map((__, k) => (
            <line key={`${i}-${j}-${k}`} x1={cx(i)} y1={cy(n, j)} x2={cx(i + 1)} y2={cy(cols[i + 1], k)} stroke="#a78bfa" strokeWidth={1} opacity={0.35} />
          )),
        ),
      )}
      {cols.map((n, i) =>
        Array.from({ length: n }).map((_, j) => (
          <circle key={`${i}-${j}`} cx={cx(i)} cy={cy(n, j)} r={6} fill={i === 0 ? "#5ef2ff" : i === cols.length - 1 ? "#ffc857" : "#a78bfa"} stroke="#0a0f2c" strokeWidth={2} />
        )),
      )}
      <text x={cx(0)} y={H - 2} fontSize={9} fill="#8f9bd0" textAnchor="middle">inputs</text>
      <text x={cx(cols.length - 1)} y={H - 2} fontSize={9} fill="#8f9bd0" textAnchor="middle">output</text>
      {layers.length > 0 && <text x={(cx(1) + cx(cols.length - 2)) / 2} y={H - 2} fontSize={9} fill="#8f9bd0" textAnchor="middle">hidden layers</text>}
    </svg>
  );
}

export function NetworkForge({ onExit, onFinish }: { onExit: () => void; onFinish: (stars: number, score: number) => void }) {
  const [stage, setStage] = useState<Stage>("brief");
  const [ds, setDs] = useState<DatasetId>("clusters");
  const [layers, setLayers] = useState<number[]>([]);
  const [act, setAct] = useState<Act>("tanh");
  const [training, setTraining] = useState(false);
  const [loss, setLoss] = useState<number[]>([]);
  const [acc, setAcc] = useState<number[]>([]);
  const [solved, setSolved] = useState<Set<DatasetId>>(new Set());
  const [failedFlat, setFailedFlat] = useState(false);
  const [tf, setTf] = useState<TF | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const model = useRef<Sequential | null>(null);
  const stop = useRef(false);
  const alive = useRef(true);
  const record = useGameStore((s) => s.missions[DEF.id]);
  const data = useRef<Record<DatasetId, Pt[]>>(Object.fromEntries(DATASETS.map((d) => [d.id, d.make()])) as Record<DatasetId, Pt[]>);

  useEffect(() => {
    alive.current = true;
    loadTf().then((t) => alive.current && setTf(t));
    return () => {
      alive.current = false;
      stop.current = true;
      model.current?.dispose();
    };
  }, []);

  /** Paints the decision boundary (model output over a grid) and the data points. */
  const draw = useCallback(
    (grid: Float32Array | null) => {
      const c = canvas.current;
      if (!c) return;
      const ctx = c.getContext("2d")!;
      const S = c.width;
      ctx.fillStyle = "#0a0f2c";
      ctx.fillRect(0, 0, S, S);
      if (grid) {
        const cell = S / GRID;
        for (let gy = 0; gy < GRID; gy++) {
          for (let gx = 0; gx < GRID; gx++) {
            const p = grid[gy * GRID + gx];
            const [r, g, b] = p > 0.5 ? COLORS.b : COLORS.a;
            const strength = Math.abs(p - 0.5) * 2;
            ctx.fillStyle = `rgba(${r},${g},${b},${0.08 + strength * 0.32})`;
            ctx.fillRect(gx * cell, gy * cell, cell + 0.5, cell + 0.5);
          }
        }
      }
      for (const p of data.current[ds]) {
        const [r, g, b] = p.c ? COLORS.b : COLORS.a;
        ctx.beginPath();
        ctx.arc(((p.x + 1) / 2) * S, ((1 - p.y) / 2) * S, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "#05071a";
        ctx.stroke();
      }
    },
    [ds],
  );

  useEffect(() => {
    if (stage === "play") draw(null);
  }, [stage, ds, draw]);

  const gridPredict = (t: TF, m: Sequential) =>
    t.tidy(() => {
      const pts: number[][] = [];
      for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) pts.push([(gx + 0.5) / GRID * 2 - 1, 1 - (gy + 0.5) / GRID * 2]);
      return (m.predict(t.tensor2d(pts)) as import("@tensorflow/tfjs").Tensor).dataSync() as Float32Array;
    });

  const train = async () => {
    const t = tf ?? (await loadTf());
    model.current?.dispose();
    const m = t.sequential();
    layers.forEach((n, i) => m.add(t.layers.dense({ units: n, activation: act, ...(i === 0 ? { inputShape: [2] } : {}) })));
    m.add(t.layers.dense({ units: 1, activation: "sigmoid", ...(layers.length === 0 ? { inputShape: [2] } : {}) }));
    m.compile({ optimizer: t.train.adam(0.03), loss: "binaryCrossentropy", metrics: ["accuracy"] });
    model.current = m;

    const pts = data.current[ds];
    const xs = t.tensor2d(pts.map((p) => [p.x, p.y]));
    const ys = t.tensor2d(pts.map((p) => [p.c]));
    stop.current = false;
    setTraining(true);
    setLoss([]);
    setAcc([]);
    setFailedFlat(false);
    let finalAcc = 0;
    try {
      await m.fit(xs, ys, {
        epochs: EPOCHS,
        batchSize: 32,
        shuffle: true,
        callbacks: {
          onEpochEnd: async (epoch, logs) => {
            if (!alive.current || stop.current) {
              m.stopTraining = true;
              return;
            }
            finalAcc = (logs?.acc ?? logs?.accuracy ?? 0) as number;
            setLoss((l) => [...l, logs?.loss ?? NaN]);
            setAcc((a) => [...a, finalAcc]);
            if (epoch % 5 === 4 || epoch === EPOCHS - 1) {
              draw(gridPredict(t, m));
              await t.nextFrame();
            }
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
    if (finalAcc >= SOLVE_AT) {
      if (!solved.has(ds)) audio.play("levelup");
      setSolved((s) => new Set(s).add(ds));
      if (ds !== "clusters") st.setFlags(["forge_nonlinear"]);
    } else {
      audio.play("wrong");
      if (layers.length === 0 && ds !== "clusters") setFailedFlat(true);
    }
  };

  const setLayerCount = (n: number) => setLayers((l) => (n > l.length ? [...l, 4] : l.slice(0, n)));
  const setNeurons = (i: number, d: number) => setLayers((l) => l.map((v, j) => (j === i ? Math.max(1, Math.min(8, v + d)) : v)));

  const current = DATASETS.find((d) => d.id === ds)!;
  const lastAcc = acc.length ? acc[acc.length - 1] : null;
  const stars = Math.max(1, solved.size);
  const xp = xpPreview(DEF.id, stars, record);

  const byte = failedFlat
    ? { mood: "confused" as const, text: "No hidden layers means the network can only draw ONE straight line. This pattern needs curves. Add a hidden layer!" }
    : training
      ? { mood: "excited" as const, text: "Watch the colors shift! That's the decision boundary: where the network changes its mind." }
      : solved.has(ds)
        ? { mood: "happy" as const, text: `Solved ${current.title}! Try another dataset.` }
        : { mood: "idle" as const, text: current.hint };

  return (
    <ChallengeFrame
      theme="lab"
      eyebrow="Neural Network Lab · Network Forge"
      title="Build a Brain"
      onExit={onExit}
      stats={stage === "play" ? [{ label: "Solved", value: <>{solved.size}<span className="text-muted">/3</span></>, className: "text-leaf" }] : undefined}
    >
      {stage === "brief" && (
        <ChallengeBrief concept="Neurons, layers & decision boundaries" startLabel="Open the Forge" onStart={() => setStage("play")}>
          <p>
            A neural network is made of <b className="text-nebula">neurons</b> arranged in <b className="text-nebula">layers</b>. Each neuron does a tiny bit of math, and together they learn patterns.
          </p>
          <p>Design a network that separates the <b className="text-holo">blue</b> dots from the <b className="text-[#ff6fb5]">pink</b> dots. Solve all three datasets (95% accuracy) for 3 stars.</p>
          <p className="text-base text-muted">Experiment! See what happens with no hidden layers, with one, or with several.</p>
        </ChallengeBrief>
      )}

      {stage === "play" && (
        <div className="grid w-full max-w-6xl gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)]">
          {/* Dataset */}
          <Panel innerClassName="p-4">
            <Eyebrow>Dataset</Eyebrow>
            <div className="mt-3 space-y-1.5">
              {DATASETS.map((d) => (
                <button
                  key={d.id}
                  disabled={training}
                  onClick={() => {
                    setDs(d.id);
                    setLoss([]);
                    setAcc([]);
                    setFailedFlat(false);
                  }}
                  className={`chamfer-sm flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition disabled:opacity-50 ${ds === d.id ? "bg-nebula/20 text-ink ring-1 ring-nebula" : "bg-night-800 text-muted hover:text-ink"}`}
                >
                  <span className="font-display font-semibold">{d.title}</span>
                  {solved.has(d.id) && <Check size={16} className="text-leaf" />}
                </button>
              ))}
            </div>
            <div className="mt-4 flex items-start gap-3">
              <FloatingByte mood={byte.mood} className="h-14 w-14 shrink-0" />
              <p className="text-sm leading-relaxed">{byte.text}</p>
            </div>
          </Panel>

          {/* Boundary */}
          <Panel tone={solved.has(ds) ? "holo" : "default"} innerClassName="p-4">
            <div className="flex items-center justify-between">
              <Eyebrow>Decision boundary</Eyebrow>
              <span className={`font-display text-sm font-bold tabular-nums ${lastAcc !== null && lastAcc >= SOLVE_AT ? "text-leaf" : "text-ink"}`}>{lastAcc === null ? "" : `${Math.round(lastAcc * 100)}% accurate`}</span>
            </div>
            <canvas ref={canvas} width={320} height={320} className="mt-3 aspect-square w-full rounded-lg ring-1 ring-line" aria-label="Data points and the network's decision boundary" />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <MetricChart title="Loss" values={loss} color="#ff7a59" maxX={EPOCHS} height={90} />
              <MetricChart title="Accuracy" values={acc} color="#5dffb0" domain={[0, 1]} format={(v) => `${Math.round(v * 100)}%`} maxX={EPOCHS} height={90} />
            </div>
          </Panel>

          {/* Architecture */}
          <Panel innerClassName="p-4">
            <Eyebrow>Your network</Eyebrow>
            <div className="mt-2 rounded-lg bg-night-950/60 p-2">
              <NetDiagram layers={layers} />
            </div>
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-muted">Hidden layers</span>
              <div className="flex items-center gap-2">
                <button aria-label="Remove layer" disabled={training || layers.length === 0} onClick={() => setLayerCount(layers.length - 1)} className="grid h-7 w-7 place-items-center rounded bg-night-800 hover:bg-night-700 disabled:opacity-40"><Minus size={14} /></button>
                <b className="w-4 text-center tabular-nums">{layers.length}</b>
                <button aria-label="Add layer" disabled={training || layers.length >= 3} onClick={() => setLayerCount(layers.length + 1)} className="grid h-7 w-7 place-items-center rounded bg-night-800 hover:bg-night-700 disabled:opacity-40"><Plus size={14} /></button>
              </div>
            </div>
            {layers.map((n, i) => (
              <div key={i} className="mt-2 flex items-center justify-between text-sm">
                <span className="text-muted">Layer {i + 1} neurons</span>
                <div className="flex items-center gap-2">
                  <button aria-label={`Fewer neurons in layer ${i + 1}`} disabled={training} onClick={() => setNeurons(i, -1)} className="grid h-7 w-7 place-items-center rounded bg-night-800 hover:bg-night-700 disabled:opacity-40"><Minus size={14} /></button>
                  <b className="w-4 text-center tabular-nums">{n}</b>
                  <button aria-label={`More neurons in layer ${i + 1}`} disabled={training} onClick={() => setNeurons(i, 1)} className="grid h-7 w-7 place-items-center rounded bg-night-800 hover:bg-night-700 disabled:opacity-40"><Plus size={14} /></button>
                </div>
              </div>
            ))}
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-muted">Activation</span>
              <div className="flex gap-1">
                {(["tanh", "relu"] as Act[]).map((a) => (
                  <button key={a} disabled={training} onClick={() => setAct(a)} className={`chamfer-sm px-3 py-1 font-mono text-xs transition ${act === a ? "bg-nebula text-night-950" : "bg-night-800 text-muted hover:text-ink"}`}>{a}</button>
                ))}
              </div>
            </div>
            <p className="mt-2 text-xs text-muted">The activation function lets neurons bend straight lines into curves.</p>
            <div className="mt-4 grid gap-2">
              {training ? (
                <Button icon={<Square size={14} />} onClick={() => (stop.current = true)}>Stop</Button>
              ) : (
                <Button variant="primary" disabled={!tf} icon={tf ? <Play size={15} /> : <Loader2 size={15} className="animate-spin" />} onClick={train}>
                  {tf ? `Train ${EPOCHS} epochs` : "Loading TensorFlow…"}
                </Button>
              )}
              <Button variant="reward" disabled={solved.size === 0 || training} onClick={() => { setStage("results"); audio.play("reward"); }}>
                {solved.size === 0 ? "Solve a dataset to finish" : "Finish"} {solved.size > 0 && <ArrowRight size={15} />}
              </Button>
            </div>
          </Panel>
        </div>
      )}

      {stage === "results" && (
        <ChallengeResults
          stars={stars}
          xp={xp}
          summary={`${solved.size}/3 datasets solved`}
          points={[
            SPARK_THE_NEURONS.learning.points[4],
            "With no hidden layers, a network can only split data with one straight line.",
            "Activation functions (like tanh and ReLU) are what let networks learn curves.",
            "A decision boundary shows where the model switches from one answer to the other.",
          ]}
          extra={solved.size < 3 ? <p className="mt-4 text-center text-sm text-muted">Tip: the Checkerboard and Bullseye need at least one hidden layer with a few neurons.</p> : undefined}
          onRetry={() => setStage("play")}
          onFinish={() => onFinish(stars, solved.size)}
        />
      )}
    </ChallengeFrame>
  );
}
