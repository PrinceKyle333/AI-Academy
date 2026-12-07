"use client";

import { motion } from "framer-motion";
import { ArrowRight, Brain, Eraser, Loader2, Plus, Sparkles, Trash2, Wand2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { LayersModel, Sequential } from "@tensorflow/tfjs";
import { FloatingByte } from "@/components/characters/Avatar";
import { Button } from "@/components/ui/Button";
import { Eyebrow, Panel } from "@/components/ui/Panel";
import { ChallengeBrief, ChallengeFrame, ChallengeResults } from "@/components/hud/ChallengeKit";
import { MetricChart } from "@/components/hud/MetricChart";
import { DrawPad, type DrawPadHandle } from "./DrawPad";
import { IMG, PAD, SHAPE_CLASSES, SHAPE_COLOR, SHAPE_LABEL, augment, drawRandomShape, isBlank, padToPixels, pixelsToUrl, type ShapeClass } from "./shapes";
import { CHALLENGES, SPARK_THE_NEURONS, xpPreview } from "@/data/missions";
import { audio } from "@/lib/audio";
import { loadTf, type TF } from "@/lib/tf";
import { useGameStore } from "@/store/gameStore";

const DEF = CHALLENGES["lab-vision"];
const MIN_PER_CLASS = 8;
type Stage = "brief" | "data" | "train" | "results";

interface Sample {
  id: number;
  cls: ShapeClass;
  px: Float32Array;
  url: string;
  drawn: boolean;
}

export function starsForAccuracy(acc: number) {
  return acc >= 0.9 ? 3 : acc >= 0.75 ? 2 : 1;
}

let nextId = 1;

export function VisionBench({ onExit, onFinish }: { onExit: () => void; onFinish: (stars: number, score: number) => void }) {
  const [stage, setStage] = useState<Stage>("brief");
  const [samples, setSamples] = useState<Sample[]>([]);
  const [drawCls, setDrawCls] = useState<ShapeClass>("circle");
  const [epochs, setEpochs] = useState(15);
  const [training, setTraining] = useState(false);
  const [loss, setLoss] = useState<number[]>([]);
  const [valAcc, setValAcc] = useState<number[]>([]);
  const [trained, setTrained] = useState(false);
  const [prediction, setPrediction] = useState<number[] | null>(null);
  const [tests, setTests] = useState(0);
  const [tfReady, setTfReady] = useState<TF | null>(null);
  const pad = useRef<DrawPadHandle>(null);
  const testPad = useRef<DrawPadHandle>(null);
  const model = useRef<LayersModel | null>(null);
  const gen = useRef<HTMLCanvasElement | null>(null);
  const alive = useRef(true);
  const record = useGameStore((s) => s.missions[DEF.id]);

  useEffect(() => {
    alive.current = true;
    loadTf().then((tf) => alive.current && setTfReady(tf));
    return () => {
      alive.current = false;
      model.current?.dispose();
    };
  }, []);

  const counts = Object.fromEntries(SHAPE_CLASSES.map((c) => [c, samples.filter((s) => s.cls === c).length])) as Record<ShapeClass, number>;
  const enough = SHAPE_CLASSES.every((c) => counts[c] >= MIN_PER_CLASS);
  const bestVal = valAcc.length ? valAcc[valAcc.length - 1] : 0;
  const stars = starsForAccuracy(bestVal);
  const xp = xpPreview(DEF.id, stars, record);

  const addSample = (cls: ShapeClass, px: Float32Array, drawn: boolean) => {
    setSamples((s) => [...s, { id: nextId++, cls, px, url: pixelsToUrl(px, SHAPE_COLOR[cls]), drawn }]);
  };

  const addDrawn = () => {
    const px = pad.current!.pixels();
    if (isBlank(px)) return audio.play("error");
    addSample(drawCls, px, true);
    pad.current!.clear();
    audio.play("blip");
  };

  const generate = (cls: ShapeClass, n: number) => {
    gen.current ??= Object.assign(document.createElement("canvas"), { width: PAD, height: PAD });
    const ctx = gen.current.getContext("2d", { willReadFrequently: true })!;
    const made: Sample[] = [];
    for (let i = 0; i < n; i++) {
      drawRandomShape(ctx, cls);
      const px = padToPixels(gen.current);
      made.push({ id: nextId++, cls, px, url: pixelsToUrl(px, SHAPE_COLOR[cls]), drawn: false });
    }
    setSamples((s) => [...s, ...made]);
    audio.play("shard");
  };

  const train = async () => {
    const tf = tfReady ?? (await loadTf());
    if (!alive.current) return;
    setTraining(true);
    setTrained(false);
    setLoss([]);
    setValAcc([]);
    setPrediction(null);
    model.current?.dispose();

    // Shuffle, hold back 20% the model never trains on, then augment only the training images.
    const data = [...samples].sort(() => Math.random() - 0.5);
    const nVal = Math.max(3, Math.round(data.length * 0.2));
    const val = data.slice(0, nVal);
    const trainSet = data.slice(nVal).flatMap((s) => [s.px, ...augment(s.px)].map((px) => ({ px, cls: s.cls })));
    const toTensors = (set: { px: Float32Array; cls: ShapeClass }[]) => {
      const flat = new Float32Array(set.length * IMG * IMG);
      set.forEach((s, i) => flat.set(s.px, i * IMG * IMG));
      return [
        tf.tensor4d(flat, [set.length, IMG, IMG, 1]),
        tf.oneHot(tf.tensor1d(set.map((s) => SHAPE_CLASSES.indexOf(s.cls)), "int32"), SHAPE_CLASSES.length),
      ] as const;
    };
    const [xs, ys] = toTensors(trainSet);
    const [vxs, vys] = toTensors(val);

    const m: Sequential = tf.sequential({
      layers: [
        tf.layers.conv2d({ inputShape: [IMG, IMG, 1], filters: 8, kernelSize: 3, activation: "relu" }),
        tf.layers.maxPooling2d({ poolSize: 2 }),
        tf.layers.conv2d({ filters: 16, kernelSize: 3, activation: "relu" }),
        tf.layers.maxPooling2d({ poolSize: 2 }),
        tf.layers.flatten(),
        tf.layers.dropout({ rate: 0.3 }),
        tf.layers.dense({ units: 32, activation: "relu" }),
        tf.layers.dense({ units: SHAPE_CLASSES.length, activation: "softmax" }),
      ],
    });
    m.compile({ optimizer: tf.train.adam(0.004), loss: "categoricalCrossentropy", metrics: ["accuracy"] });
    model.current = m;

    try {
      await m.fit(xs, ys, {
        epochs,
        batchSize: 16,
        validationData: [vxs, vys],
        shuffle: true,
        callbacks: {
          onEpochEnd: async (_epoch, logs) => {
            if (!alive.current) {
              m.stopTraining = true;
              return;
            }
            setLoss((l) => [...l, logs?.loss ?? NaN]);
            setValAcc((a) => [...a, (logs?.val_acc ?? logs?.val_accuracy ?? 0) as number]);
            await tf.nextFrame();
          },
        },
      });
    } finally {
      tf.dispose([xs, ys, vxs, vys]);
    }
    if (!alive.current) return;
    setTraining(false);
    setTrained(true);
    audio.play("levelup");
    const st = useGameStore.getState();
    st.bumpStat("trainings");
    st.unlockAchievement("first_model");
  };

  const predict = (px: Float32Array) => {
    const tf = tfReady;
    if (!tf || !model.current || isBlank(px)) return;
    const out = tf.tidy(() => (model.current!.predict(tf.tensor4d(px, [1, IMG, IMG, 1])) as import("@tensorflow/tfjs").Tensor).dataSync());
    setPrediction(Array.from(out));
    setTests((t) => t + 1);
    audio.play("correct");
  };

  const top = prediction ? prediction.indexOf(Math.max(...prediction)) : -1;
  const drawnCount = samples.filter((s) => s.drawn).length;

  return (
    <ChallengeFrame
      theme="lab"
      eyebrow="Neural Network Lab · Vision Bench"
      title="Teach BYTE to See"
      onExit={onExit}
      stats={stage === "data" ? SHAPE_CLASSES.map((c) => ({ label: SHAPE_LABEL[c], value: counts[c], className: counts[c] >= MIN_PER_CLASS ? "text-leaf" : "" })) : undefined}
      progress={stage === "brief" || stage === "results" ? undefined : stage === "data" ? 0.33 : trained ? 1 : 0.66}
    >
      {stage === "brief" && (
        <ChallengeBrief concept="Image classification" startLabel="Collect training images" onStart={() => setStage("data")}>
          <p>
            To a computer, a picture is a grid of numbers. You&apos;re going to train a real <b className="text-nebula">convolutional neural network</b> to tell <b className="text-holo">circles</b>, <b className="text-[#ff6fb5]">squares</b> and <b className="text-sun">triangles</b> apart.
          </p>
          <p>First, collect at least {MIN_PER_CLASS} example images of each shape. Draw your own, or generate some. More (and messier) examples make a smarter model!</p>
          <p className="text-base text-muted">This runs on your device using TensorFlow.js, the same kind of tool real AI engineers use.</p>
        </ChallengeBrief>
      )}

      {stage === "data" && (
        <div className="grid w-full max-w-5xl gap-5 md:grid-cols-[minmax(0,300px)_1fr]">
          <Panel innerClassName="p-4">
            <Eyebrow>Draw an example</Eyebrow>
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {SHAPE_CLASSES.map((c) => (
                <button
                  key={c}
                  onClick={() => setDrawCls(c)}
                  className={`chamfer-sm py-2 text-xs font-display font-bold uppercase tracking-wider transition ${drawCls === c ? "text-night-950" : "bg-night-800 text-muted hover:text-ink"}`}
                  style={drawCls === c ? { background: SHAPE_COLOR[c] } : undefined}
                >
                  {SHAPE_LABEL[c]}
                </button>
              ))}
            </div>
            <div className="mt-3">
              <DrawPad ref={pad} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button size="sm" icon={<Eraser size={15} />} onClick={() => pad.current?.clear()}>Clear</Button>
              <Button size="sm" variant="primary" icon={<Plus size={15} />} onClick={addDrawn}>Add {SHAPE_LABEL[drawCls]}</Button>
            </div>
            <p className="mt-3 text-xs text-muted">Draw big, one shape per image. Drawn examples teach the model what <i>your</i> shapes look like.</p>
          </Panel>

          <div className="flex min-w-0 flex-col gap-3">
            <div className="grid gap-2 sm:grid-cols-3">
              {SHAPE_CLASSES.map((c) => (
                <div key={c} className="chamfer-sm bg-night-800/80 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold uppercase tracking-wider" style={{ color: SHAPE_COLOR[c] }}>{SHAPE_LABEL[c]}</span>
                    <span className={`text-xs tabular-nums ${counts[c] >= MIN_PER_CLASS ? "text-leaf" : "text-muted"}`}>{counts[c]}/{MIN_PER_CLASS}+</span>
                  </div>
                  <Button size="sm" className="mt-2 w-full" icon={<Wand2 size={14} />} onClick={() => generate(c, 10)}>Generate 10</Button>
                </div>
              ))}
            </div>
            <Panel innerClassName="p-3">
              <div className="mb-2 flex items-center justify-between text-xs text-muted">
                <span>Dataset: <b className="text-ink">{samples.length}</b> images ({drawnCount} drawn by you) · shown at the model&apos;s 28×28 resolution</span>
                {samples.length > 0 && (
                  <button className="flex items-center gap-1 hover:text-alert" onClick={() => setSamples([])}><Trash2 size={13} /> Clear all</button>
                )}
              </div>
              <div className="grid max-h-56 grid-cols-8 gap-1 overflow-y-auto sm:grid-cols-12">
                {samples.length === 0 && <div className="col-span-full py-8 text-center text-sm text-muted">No images yet. Draw some, or generate a batch.</div>}
                {samples.map((s) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={s.id} src={s.url} alt={SHAPE_LABEL[s.cls]} title={`${SHAPE_LABEL[s.cls]}${s.drawn ? " (drawn)" : ""}`} className={`aspect-square w-full rounded-sm [image-rendering:pixelated] ${s.drawn ? "ring-1 ring-sun" : ""}`} />
                ))}
              </div>
            </Panel>
            <div className="flex flex-wrap items-center justify-end gap-3">
              {!enough && <span className="text-sm text-muted">Need at least {MIN_PER_CLASS} of each shape.</span>}
              <Button variant="primary" disabled={!enough} onClick={() => setStage("train")}>
                Go to training <ArrowRight size={16} />
              </Button>
            </div>
          </div>
        </div>
      )}

      {stage === "train" && (
        <div className="grid w-full max-w-5xl gap-5 md:grid-cols-[1fr_minmax(0,320px)]">
          <Panel innerClassName="p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Eyebrow>Training · {samples.length} images · 20% held back</Eyebrow>
                <label className="mt-3 flex items-center gap-3 text-sm">
                  <span className="text-muted">Epochs</span>
                  <input type="range" min={5} max={30} value={epochs} disabled={training} onChange={(e) => setEpochs(+e.target.value)} className="w-40 accent-[#a78bfa]" />
                  <b className="w-6 tabular-nums">{epochs}</b>
                </label>
              </div>
              <Button variant="primary" disabled={training || !tfReady} icon={training || !tfReady ? <Loader2 size={16} className="animate-spin" /> : <Brain size={16} />} onClick={train}>
                {!tfReady ? "Loading TensorFlow…" : training ? `Training… epoch ${loss.length}/${epochs}` : trained ? "Train again" : "Start training"}
              </Button>
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <MetricChart title="Loss (how wrong)" values={loss} color="#ff7a59" maxX={epochs} />
              <MetricChart title="Validation accuracy" values={valAcc} color="#5dffb0" domain={[0, 1]} format={(v) => `${Math.round(v * 100)}%`} maxX={epochs} />
            </div>
            <p className="mt-4 text-sm text-muted">
              Each <b className="text-ink">epoch</b> is one pass through every training image. Loss should drop as the model learns. Validation accuracy is its score on images it has <i>never trained on</i>, like a practice exam. BYTE centers and resizes every drawing first (just like the famous MNIST digits), then adds a mirrored or flipped copy of each training image (<b className="text-ink">data augmentation</b>), so the model learns the shape, not where you drew it.
            </p>
          </Panel>

          <Panel tone={trained ? "holo" : "default"} innerClassName="p-4">
            <Eyebrow>Test your model</Eyebrow>
            {!trained ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center text-sm text-muted">
                <FloatingByte mood={training ? "excited" : "idle"} className="h-20 w-20" />
                {training ? "BYTE is studying your images…" : "Train the model, then draw a shape to test it."}
              </div>
            ) : (
              <>
                <div className="mt-3">
                  <DrawPad ref={testPad} onStroke={() => predict(testPad.current!.pixels())} />
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Button size="sm" icon={<Eraser size={14} />} onClick={() => { testPad.current?.clear(); setPrediction(null); }}>Clear</Button>
                  <Button
                    size="sm"
                    icon={<Sparkles size={14} />}
                    onClick={() => {
                      const c = SHAPE_CLASSES[Math.floor(Math.random() * 3)];
                      testPad.current?.generate(c);
                      predict(testPad.current!.pixels());
                    }}
                  >
                    Random
                  </Button>
                </div>
                <div className="mt-3 space-y-1.5">
                  {SHAPE_CLASSES.map((c, i) => (
                    <div key={c} className="flex items-center gap-2 text-xs">
                      <span className={`w-16 font-display font-bold uppercase tracking-wider ${i === top ? "text-ink" : "text-muted"}`}>{SHAPE_LABEL[c]}</span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-night-800">
                        <motion.div className="h-full rounded-full" style={{ background: SHAPE_COLOR[c] }} animate={{ width: `${(prediction?.[i] ?? 0) * 100}%` }} />
                      </div>
                      <span className="w-9 text-right tabular-nums text-muted">{prediction ? `${Math.round(prediction[i] * 100)}%` : "—"}</span>
                    </div>
                  ))}
                </div>
                {prediction && (
                  <p className="mt-2 text-sm">
                    BYTE says: <b style={{ color: SHAPE_COLOR[SHAPE_CLASSES[top]] }}>{SHAPE_LABEL[SHAPE_CLASSES[top]]}</b> ({Math.round(prediction[top] * 100)}% confident)
                  </p>
                )}
                <Button variant="reward" size="sm" className="mt-4 w-full" disabled={tests < 1} onClick={() => { setStage("results"); audio.play("reward"); }}>
                  {tests < 1 ? "Test it at least once" : "Finish"} <ArrowRight size={15} />
                </Button>
              </>
            )}
          </Panel>
        </div>
      )}

      {stage === "results" && (
        <ChallengeResults
          stars={stars}
          xp={xp}
          summary={`Validation accuracy ${Math.round(bestVal * 100)}% · ${samples.length} training images`}
          points={[
            "A computer sees an image as a grid of numbers: here, 28 × 28 brightness values.",
            SPARK_THE_NEURONS.learning.points[0],
            SPARK_THE_NEURONS.learning.points[2],
            "The model's confidence is a probability for each class. High confidence isn't always correct!",
          ]}
          extra={stars < 3 ? <p className="mt-4 text-center text-sm text-muted">Tip: 90%+ validation accuracy earns 3 stars. Try more images, your own drawings, or more epochs.</p> : undefined}
          onRetry={() => setStage("data")}
          onFinish={() => onFinish(stars, Math.round(bestVal * 100))}
        />
      )}
    </ChallengeFrame>
  );
}
