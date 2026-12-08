"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Circle, FastForward, MousePointerClick, Move, Shuffle, Users, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FloatingByte } from "@/components/characters/Avatar";
import { Button } from "@/components/ui/Button";
import { Eyebrow, Panel } from "@/components/ui/Panel";
import { ChallengeBrief, ChallengeFrame, ChallengeResults } from "@/components/hud/ChallengeKit";
import { ORCHARD, ORCHARD_KINDS, assign, moveCenters, spread, type Pt } from "@/data/valley";
import { CHALLENGES, TOMORROWS_HARVEST, xpPreview } from "@/data/missions";
import { audio } from "@/lib/audio";
import { useGameStore } from "@/store/gameStore";

const DEF = CHALLENGES["pv-cluster"];
type Stage = "brief" | "play" | "results";
const COLORS = ["#ff6fb5", "#5dffb0", "#ffc857", "#5ef2ff", "#a78bfa"];
const KS = [2, 3, 4, 5];

const W = 420;
const H = 380;
const PAD = { l: 36, r: 10, t: 10, b: 32 };
const sx = (x: number) => PAD.l + (x / 10) * (W - PAD.l - PAD.r);
const sy = (y: number) => PAD.t + (1 - y / 10) * (H - PAD.t - PAD.b);
const ix = (px: number) => ((px - PAD.l) / (W - PAD.l - PAD.r)) * 10;
const iy = (py: number) => (1 - (py - PAD.t) / (H - PAD.t - PAD.b)) * 10;

function randomCenters(k: number): Pt[] {
  return Array.from({ length: k }, () => ORCHARD[Math.floor(Math.random() * ORCHARD.length)]).map((p) => ({ x: p.x + (Math.random() - 0.5) * 0.4, y: p.y + (Math.random() - 0.5) * 0.4 }));
}

function ElbowChart({ data, k }: { data: Partial<Record<number, number>>; k: number }) {
  const w = 280;
  const h = 150;
  const pad = { l: 34, r: 8, t: 8, b: 26 };
  const max = Math.max(60, ...Object.values(data).map((v) => v ?? 0)) * 1.12;
  const bw = 34;
  const bx = (kk: number) => pad.l + ((kk - 2) / 3) * (w - pad.l - pad.r - bw);
  const by = (v: number) => pad.t + (1 - v / max) * (h - pad.t - pad.b);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Spread of the groups for each number of groups you tried">
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={w - pad.r} y1={by(max * t)} y2={by(max * t)} stroke="#2c3a80" strokeDasharray={t ? "3 3" : undefined} opacity={0.6} />
          <text x={pad.l - 5} y={by(max * t) + 3} fontSize={9} fill="#8f9bd0" textAnchor="end">{Math.round(max * t)}</text>
        </g>
      ))}
      {KS.map((kk) => {
        const v = data[kk];
        return (
          <g key={kk}>
            {v !== undefined && (
              <motion.rect x={bx(kk)} width={bw} initial={{ y: by(0), height: 0 }} animate={{ y: by(v), height: by(0) - by(v) }} rx={3} fill="#ffc857" opacity={kk === k ? 1 : 0.6}>
                <title>{`k = ${kk}: spread ${v.toFixed(1)}`}</title>
              </motion.rect>
            )}
            {v !== undefined && <text x={bx(kk) + bw / 2} y={by(v) - 4} fontSize={9} fill="#e8ecff" textAnchor="middle">{v.toFixed(0)}</text>}
            <text x={bx(kk) + bw / 2} y={h - pad.b + 13} fontSize={10} fill={kk === k ? "#e8ecff" : "#8f9bd0"} fontWeight={kk === k ? 700 : 400} textAnchor="middle">k={kk}</text>
          </g>
        );
      })}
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

export function OrchardGroups({ onExit, onFinish }: { onExit: () => void; onFinish: (stars: number, score: number) => void }) {
  const [stage, setStage] = useState<Stage>("brief");
  const [k, setK] = useState(3);
  const [centers, setCenters] = useState<Pt[]>([]);
  const [labels, setLabels] = useState<number[] | null>(null);
  const [nextStep, setNextStep] = useState<"assign" | "move">("assign");
  const [converged, setConverged] = useState(false);
  const [rounds, setRounds] = useState(0);
  const [elbow, setElbow] = useState<Partial<Record<number, number>>>({});
  const [goals, setGoals] = useState({ run: false, compare: false, answer: false });
  const [answerMsg, setAnswerMsg] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const autoRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const record = useGameStore((s) => s.missions[DEF.id]);

  const ready = centers.length === k;
  const currentSpread = labels && ready ? spread(ORCHARD, labels, centers) : null;
  const tried = Object.keys(elbow).length;

  useEffect(() => () => { if (autoRef.current) clearInterval(autoRef.current); }, []);

  const reset = (kk = k, start: Pt[] = []) => {
    if (autoRef.current) clearInterval(autoRef.current);
    autoRef.current = null;
    setK(kk);
    setCenters(start);
    setLabels(null);
    setNextStep("assign");
    setConverged(false);
    setRounds(0);
    setAnswerMsg(null);
  };

  const finishRun = (c: Pt[], l: number[]) => {
    setConverged(true);
    const s = spread(ORCHARD, l, c);
    setElbow((e) => {
      const n = { ...e, [c.length]: Math.min(e[c.length] ?? Infinity, s) };
      if (Object.keys(n).length >= 3) setGoals((g) => ({ ...g, compare: true }));
      return n;
    });
    setGoals((g) => ({ ...g, run: true }));
    audio.play("levelup");
  };

  // One k-means step. Returns false once nothing changes any more.
  const step = (state: { centers: Pt[]; labels: number[] | null; next: "assign" | "move" }) => {
    if (state.next === "assign") {
      const l = assign(ORCHARD, state.centers);
      const same = !!state.labels && l.every((v, i) => v === state.labels![i]);
      return { centers: state.centers, labels: l, next: "move" as const, done: same };
    }
    return { centers: moveCenters(ORCHARD, state.labels!, state.centers), labels: state.labels, next: "assign" as const, done: false };
  };

  const doStep = () => {
    if (!ready || converged) return;
    const r = step({ centers, labels, next: nextStep });
    setCenters(r.centers);
    setLabels(r.labels);
    setNextStep(r.next);
    if (r.next === "assign") setRounds((n) => n + 1);
    audio.play(r.next === "move" ? "blip" : "click");
    if (r.done) finishRun(r.centers, r.labels!);
  };

  const runAll = () => {
    if (!ready || converged || autoRef.current) return;
    let st = { centers, labels, next: nextStep };
    autoRef.current = setInterval(() => {
      const r = step(st);
      st = { centers: r.centers, labels: r.labels, next: r.next };
      setCenters(r.centers);
      setLabels(r.labels);
      setNextStep(r.next);
      if (r.next === "assign") setRounds((n) => n + 1);
      if (r.done) {
        clearInterval(autoRef.current!);
        autoRef.current = null;
        finishRun(r.centers, r.labels!);
      }
    }, 380);
  };

  const placeCenter = (e: React.MouseEvent<SVGSVGElement>) => {
    if (ready || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    const x = ix(px);
    const y = iy(py);
    if (x < 0 || x > 10 || y < 0 || y > 10) return;
    audio.play("blip");
    setCenters((c) => [...c, { x, y }]);
  };

  const answer = (n: number) => {
    if (n === ORCHARD_KINDS) {
      setGoals((g) => ({ ...g, answer: true }));
      setAnswerMsg(null);
      audio.play("levelup");
    } else {
      setAnswerMsg(n < ORCHARD_KINDS ? `With ${n} groups, some groups are still really spread out. Look where the bars stop dropping fast.` : `${n} groups is barely better than ${n - 1}. Extra groups just slice real groups in half. Find the "elbow" where the drop slows down.`);
      audio.play("wrong");
    }
  };

  const score = Object.values(goals).filter(Boolean).length;
  const stars = Math.max(1, score);
  const xp = xpPreview(DEF.id, stars, record);

  const byte = answerMsg
    ? { mood: "confused" as const, text: answerMsg }
    : !ready
      ? { mood: "idle" as const, text: `Click the orchard to plant ${k - centers.length} more flag${k - centers.length === 1 ? "" : "s"}: the starting centers. Or let me drop them randomly.` }
      : converged
        ? { mood: "happy" as const, text: `Settled after ${rounds} round${rounds === 1 ? "" : "s"}! The centers stopped moving. ${tried < 3 ? "Now try another k and compare the spread." : "Check the chart: where does adding groups stop helping much?"}` }
        : nextStep === "assign"
          ? { mood: "idle" as const, text: "Step 1: every tree joins the flag closest to it." }
          : { mood: "excited" as const, text: "Step 2: every flag moves to the middle of its trees. Then we repeat!" };

  return (
    <ChallengeFrame
      theme="valley"
      eyebrow="Prediction Valley · Orchard Barn"
      title="Orchard Groups"
      onExit={onExit}
      stats={stage === "play" ? [{ label: "Goals", value: `${score}/3`, className: "text-leaf" }] : undefined}
    >
      {stage === "brief" && (
        <ChallengeBrief concept="Clustering (unsupervised learning)" startLabel="Walk into the orchard" onStart={() => setStage("play")}>
          <p>
            Juniper measured the fruit on 54 old trees: how <b className="text-sun">big</b> and how <b className="text-sun">sweet</b>. Nobody remembers which kind of tree is which, so there are <i>no labels</i> at all.
          </p>
          <p>
            Finding groups in unlabeled data is called <b className="text-sun">clustering</b>, a kind of <b>unsupervised learning</b>. <b className="text-sun">k-means</b> does it with flags: every tree joins its nearest flag, every flag moves to the middle of its trees, repeat.
          </p>
          <p className="text-base text-muted">Run k-means, compare different numbers of groups (k), then tell Juniper how many kinds of tree the orchard really has.</p>
        </ChallengeBrief>
      )}

      {stage === "play" && (
        <div className="grid w-full max-w-6xl gap-5 lg:grid-cols-[1.25fr_1fr]">
          <Panel innerClassName="p-4">
            <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className={`w-full ${ready ? "" : "cursor-crosshair"}`} onClick={placeCenter} role="img" aria-label="Orchard trees by fruit size and sweetness, with k-means flags">
              {[0, 2.5, 5, 7.5, 10].map((t) => (
                <g key={t}>
                  <line x1={sx(0)} x2={sx(10)} y1={sy(t)} y2={sy(t)} stroke="#2c3a80" strokeDasharray={t ? "3 3" : undefined} opacity={0.5} />
                  <line y1={sy(0)} y2={sy(10)} x1={sx(t)} x2={sx(t)} stroke="#2c3a80" strokeDasharray={t ? "3 3" : undefined} opacity={0.5} />
                  <text x={sx(t)} y={H - PAD.b + 14} fontSize={10} fill="#8f9bd0" textAnchor="middle">{t}</text>
                  <text x={PAD.l - 6} y={sy(t) + 3} fontSize={10} fill="#8f9bd0" textAnchor="end">{t}</text>
                </g>
              ))}
              <text x={(W + PAD.l) / 2} y={H - 3} fontSize={10} fill="#8f9bd0" textAnchor="middle">Fruit size (cm)</text>
              <text x={10} y={(H - PAD.b) / 2} fontSize={10} fill="#8f9bd0" textAnchor="middle" transform={`rotate(-90 10 ${(H - PAD.b) / 2})`}>Sweetness</text>
              {labels &&
                ORCHARD.map((p, i) => (
                  <line key={`l${i}`} x1={sx(p.x)} y1={sy(p.y)} x2={sx(centers[labels[i]].x)} y2={sy(centers[labels[i]].y)} stroke={COLORS[labels[i]]} strokeOpacity={0.18} />
                ))}
              {ORCHARD.map((p, i) => (
                <motion.circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={5} animate={{ fill: labels ? COLORS[labels[i]] : "#8f9bd0" }} stroke="#0a0f2c" strokeWidth={1.3} />
              ))}
              {centers.map((c, i) => (
                <motion.g key={`c${i}`} initial={false} animate={{ x: sx(c.x), y: sy(c.y) }} transition={{ type: "spring", stiffness: 120, damping: 16 }}>
                  <line x1={0} y1={0} x2={0} y2={-22} stroke="#e8ecff" strokeWidth={2} />
                  <path d="M0 -22 L14 -17 L0 -12 Z" fill={COLORS[i]} stroke="#0a0f2c" strokeWidth={1.2} />
                  <circle r={4} fill={COLORS[i]} stroke="#0a0f2c" strokeWidth={1.5} />
                </motion.g>
              ))}
            </svg>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-sm">
              <span className="text-muted">Round {rounds}{currentSpread !== null && <> · spread <b className="tabular-nums text-ink">{currentSpread.toFixed(1)}</b></>}</span>
              {!ready && <span className="flex items-center gap-1.5 text-xs text-sun"><MousePointerClick size={14} /> Click to plant flags ({centers.length}/{k})</span>}
            </div>
          </Panel>

          <div className="flex flex-col gap-4">
            <Panel innerClassName="p-4">
              <Eyebrow>Number of groups (k)</Eyebrow>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {KS.map((v) => (
                  <button key={v} onClick={() => { audio.play("click"); reset(v); }} className={`chamfer-sm py-2 font-display text-sm font-bold transition ${k === v ? "bg-sun text-night-950" : "bg-night-800 text-muted hover:text-ink"}`}>
                    k = {v}
                  </button>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                <Button size="sm" icon={<Shuffle size={14} />} onClick={() => reset(k, randomCenters(k))}>Random</Button>
                <Button size="sm" variant="primary" icon={nextStep === "assign" ? <Users size={14} /> : <Move size={14} />} disabled={!ready || converged} onClick={doStep}>
                  {nextStep === "assign" ? "Assign" : "Move"}
                </Button>
                <Button size="sm" icon={<FastForward size={14} />} disabled={!ready || converged} onClick={runAll}>Run</Button>
              </div>
              <div className="mt-4">
                <div className="text-xs uppercase tracking-wider text-muted">Spread after settling (lower = tighter groups)</div>
                <ElbowChart data={elbow} k={k} />
              </div>
            </Panel>
            <div className="flex items-start gap-3">
              <FloatingByte mood={byte.mood} className="h-14 w-14 shrink-0" />
              <AnimatePresence mode="wait">
                <motion.p key={byte.text} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm leading-relaxed">{byte.text}</motion.p>
              </AnimatePresence>
            </div>
            <ul className="space-y-1.5">
              <Goal done={goals.run}>Run k-means until the flags stop moving</Goal>
              <Goal done={goals.compare}>Compare at least 3 different values of k</Goal>
              <Goal done={goals.answer}>Tell Juniper how many kinds of tree there are</Goal>
            </ul>
            {goals.compare && !goals.answer && (
              <div className="chamfer-sm bg-night-800 p-3">
                <div className="text-xs text-muted">How many kinds of fruit tree grow here?</div>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {KS.map((v) => (
                    <button key={v} onClick={() => answer(v)} className="chamfer-sm bg-night-700 py-2 font-display font-bold transition hover:bg-sun hover:text-night-950">{v}</button>
                  ))}
                </div>
              </div>
            )}
            <Button variant="reward" disabled={score === 0} onClick={() => { setStage("results"); audio.play("reward"); }}>
              {score === 0 ? "Run k-means to finish" : "Finish"} {score > 0 && <Zap size={15} />}
            </Button>
          </div>
        </div>
      )}

      {stage === "results" && (
        <ChallengeResults
          stars={stars}
          xp={xp}
          summary={`${score}/3 targets hit`}
          points={[
            TOMORROWS_HARVEST.learning.points[4],
            "k-means repeats two steps: join the nearest center, then move each center to the middle of its group.",
            "More groups always means less spread, so look for the 'elbow' where adding groups stops helping much.",
            "The groups have no names. A human still has to look at them and decide what they mean (apples? pears? plums?).",
          ]}
          onRetry={() => setStage("play")}
          onFinish={() => onFinish(stars, score)}
        />
      )}
    </ChallengeFrame>
  );
}
