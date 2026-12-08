"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Circle, Target, Zap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { FloatingByte } from "@/components/characters/Avatar";
import { Button } from "@/components/ui/Button";
import { Eyebrow, Panel } from "@/components/ui/Panel";
import { ChallengeBrief, ChallengeFrame, ChallengeResults } from "@/components/hud/ChallengeKit";
import { BEST_DEGREE, CURVE_ERRORS, CURVE_TRAIN, CURVE_VALID, MAX_DEGREE, isGoodDegree } from "@/data/valley";
import { CHALLENGES, TOMORROWS_HARVEST, xpPreview } from "@/data/missions";
import { audio } from "@/lib/audio";
import { useGameStore } from "@/store/gameStore";

const DEF = CHALLENGES["pv-curve"];
type Stage = "brief" | "fit" | "results";
const TRAIN_C = "#ffc857";
const VALID_C = "#5ef2ff";
const CURVE_C = "#ff7a59";

function CurvePlot({ deg }: { deg: number }) {
  const W = 460;
  const H = 300;
  const pad = { l: 40, r: 12, t: 12, b: 34 };
  const sx = (x: number) => pad.l + (x / 60) * (W - pad.l - pad.r);
  const sy = (y: number) => pad.t + (1 - y / 240) * (H - pad.t - pad.b);
  const { f } = CURVE_ERRORS[deg];
  const path = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 240; i++) {
      const x = (i / 240) * 60;
      const y = Math.max(-40, Math.min(280, f(x)));
      pts.push(`${i ? "L" : "M"}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`);
    }
    return pts.join("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deg]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Sunflower height over 60 days with a degree ${deg} curve`}>
      <defs>
        <clipPath id="curve-plot"><rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} /></clipPath>
      </defs>
      {[0, 60, 120, 180, 240].map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={sy(t)} y2={sy(t)} stroke="#2c3a80" strokeDasharray={t ? "3 3" : undefined} opacity={0.6} />
          <text x={pad.l - 6} y={sy(t) + 3} fontSize={10} fill="#8f9bd0" textAnchor="end">{t}</text>
        </g>
      ))}
      {[0, 10, 20, 30, 40, 50, 60].map((t) => (
        <text key={t} x={sx(t)} y={H - pad.b + 14} fontSize={10} fill="#8f9bd0" textAnchor="middle">{t}</text>
      ))}
      <text x={(W + pad.l) / 2} y={H - 4} fontSize={10} fill="#8f9bd0" textAnchor="middle">Days since planting</text>
      <text x={10} y={(H - pad.b) / 2} fontSize={10} fill="#8f9bd0" textAnchor="middle" transform={`rotate(-90 10 ${(H - pad.b) / 2})`}>Sunflower height (cm)</text>
      <g clipPath="url(#curve-plot)">
        <motion.path d={path} fill="none" stroke={CURVE_C} strokeWidth={3} initial={false} animate={{ d: path }} transition={{ duration: 0.35 }} />
      </g>
      {CURVE_VALID.map((p, i) => (
        <circle key={`v${i}`} cx={sx(p.x)} cy={sy(p.y)} r={5} fill="none" stroke={VALID_C} strokeWidth={2.2}>
          <title>{`New flower: day ${p.x.toFixed(0)}, ${p.y.toFixed(0)} cm`}</title>
        </circle>
      ))}
      {CURVE_TRAIN.map((p, i) => (
        <circle key={`t${i}`} cx={sx(p.x)} cy={sy(p.y)} r={5} fill={TRAIN_C} stroke="#0a0f2c" strokeWidth={1.5}>
          <title>{`Training flower: day ${p.x.toFixed(0)}, ${p.y.toFixed(0)} cm`}</title>
        </circle>
      ))}
    </svg>
  );
}

/** Error by degree for the degrees you've tried. Two series on one shared axis. */
function ErrorChart({ tried, deg }: { tried: number[]; deg: number }) {
  const W = 300;
  const H = 170;
  const pad = { l: 30, r: 8, t: 10, b: 26 };
  const cap = 30;
  const sx = (d: number) => pad.l + (d / MAX_DEGREE) * (W - pad.l - pad.r);
  const sy = (e: number) => pad.t + (1 - Math.min(cap, e) / cap) * (H - pad.t - pad.b);
  const ds = [...tried].sort((a, b) => a - b);
  const line = (key: "trainErr" | "validErr") => ds.map((d, i) => `${i ? "L" : "M"}${sx(d)},${sy(CURVE_ERRORS[d][key])}`).join("");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Training and validation error for each curve degree you tried">
      {[0, 10, 20, 30].map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={sy(t)} y2={sy(t)} stroke="#2c3a80" strokeDasharray={t ? "3 3" : undefined} opacity={0.6} />
          <text x={pad.l - 5} y={sy(t) + 3} fontSize={9} fill="#8f9bd0" textAnchor="end">{t === cap ? `${t}+` : t}</text>
        </g>
      ))}
      {Array.from({ length: MAX_DEGREE + 1 }, (_, d) => (
        <text key={d} x={sx(d)} y={H - pad.b + 13} fontSize={9} fill={d === deg ? "#e8ecff" : "#8f9bd0"} fontWeight={d === deg ? 700 : 400} textAnchor="middle">{d}</text>
      ))}
      <text x={(W + pad.l) / 2} y={H - 2} fontSize={9} fill="#8f9bd0" textAnchor="middle">Curve degree (wiggliness)</text>
      <line x1={sx(deg)} x2={sx(deg)} y1={pad.t} y2={H - pad.b} stroke="#e8ecff" opacity={0.25} />
      <path d={line("trainErr")} fill="none" stroke={TRAIN_C} strokeWidth={2} strokeDasharray="5 4" />
      <path d={line("validErr")} fill="none" stroke={VALID_C} strokeWidth={2.5} />
      {ds.map((d) => (
        <g key={d}>
          <circle cx={sx(d)} cy={sy(CURVE_ERRORS[d].trainErr)} r={3} fill={TRAIN_C} />
          <circle cx={sx(d)} cy={sy(CURVE_ERRORS[d].validErr)} r={3.5} fill={VALID_C} stroke="#0a0f2c" />
        </g>
      ))}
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

export function CurveFitter({ onExit, onFinish }: { onExit: () => void; onFinish: (stars: number, score: number) => void }) {
  const [stage, setStage] = useState<Stage>("brief");
  const [deg, setDeg] = useState(1);
  const [tried, setTried] = useState<number[]>([1]);
  const [goals, setGoals] = useState({ under: false, over: false, best: false });
  const [lockMsg, setLockMsg] = useState<string | null>(null);
  const record = useGameStore((s) => s.missions[DEF.id]);

  const e = CURVE_ERRORS[deg];
  const best = CURVE_ERRORS[BEST_DEGREE].validErr;
  const isUnder = deg <= 2 && e.trainErr > best * 1.5;
  const isOver = e.trainErr < best * 0.5 && e.validErr > best * 1.6;

  useEffect(() => {
    if (!tried.includes(deg)) setTried((t) => [...t, deg]);
    if ((isUnder && !goals.under) || (isOver && !goals.over)) {
      audio.play("correct");
      setGoals((g) => ({ ...g, under: g.under || isUnder, over: g.over || isOver }));
    }
  }, [deg, isUnder, isOver, goals, tried]);

  const score = Object.values(goals).filter(Boolean).length;
  const stars = Math.max(1, score);
  const xp = xpPreview(DEF.id, stars, record);

  const lock = () => {
    if (isGoodDegree(deg)) {
      setGoals((g) => ({ ...g, best: true }));
      setLockMsg(null);
      audio.play("levelup");
    } else {
      setLockMsg(e.validErr > e.trainErr * 1.5 ? "That curve memorized the training flowers. Look at how it misses the new ones." : "That curve is too simple to follow the S-shape. Try more wiggle room.");
      audio.play("wrong");
    }
  };

  const byte = isOver
    ? { mood: "confused" as const, text: `Degree ${deg} passes almost exactly through every training flower... but look at it swing between them! It memorized the noise. That's overfitting.` }
    : isUnder
      ? { mood: "sad" as const, text: `Degree ${deg} is too stiff to bend into the S-shape. It's wrong on old AND new flowers. That's underfitting.` }
      : isGoodDegree(deg)
        ? { mood: "excited" as const, text: "Ooh, this one follows the real growth pattern without chasing every bump. The new flowers agree!" }
        : { mood: "idle" as const, text: "Slide the degree. Watch both errors: the dashed training error and the solid error on new flowers." };

  return (
    <ChallengeFrame
      theme="valley"
      eyebrow="Prediction Valley · Old Observatory"
      title="Curve Fitter"
      onExit={onExit}
      stats={stage === "fit" ? [{ label: "Goals", value: `${score}/3`, className: "text-leaf" }] : undefined}
    >
      {stage === "brief" && (
        <ChallengeBrief concept="Overfitting & underfitting" startLabel="Look through the telescope" onStart={() => setStage("fit")}>
          <p>
            Juniper measured 10 <b className="text-sun">sunflowers</b> as they grew, and wants a curve that predicts how tall <i>any</i> sunflower will be on any day.
          </p>
          <p>
            The <b className="text-sun">degree</b> controls how wiggly the curve can be. Too stiff and it can&apos;t follow the pattern (<b>underfitting</b>). Too wiggly and it memorizes every measuring mistake (<b>overfitting</b>).
          </p>
          <p className="text-base text-muted">Hollow dots are 10 new sunflowers the curve never trains on. They are the real test.</p>
        </ChallengeBrief>
      )}

      {stage === "fit" && (
        <div className="grid w-full max-w-6xl gap-5 lg:grid-cols-[1.35fr_1fr]">
          <Panel innerClassName="p-4">
            <CurvePlot deg={deg} />
            <div className="mt-1 flex flex-wrap justify-center gap-4 text-xs text-muted">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: TRAIN_C }} /> Training flowers</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2" style={{ borderColor: VALID_C }} /> New flowers</span>
              <span className="flex items-center gap-1.5"><span className="h-0.5 w-5" style={{ background: CURVE_C }} /> Your curve</span>
            </div>
            <label className="mt-4 flex items-center gap-3 px-2 text-sm">
              <span className="text-muted">Degree</span>
              <input type="range" min={0} max={MAX_DEGREE} step={1} value={deg} onChange={(ev) => { setDeg(+ev.target.value); setLockMsg(null); }} className="flex-1 accent-[#ffc857]" aria-label="Curve degree" />
              <b className="w-6 tabular-nums">{deg}</b>
            </label>
          </Panel>

          <div className="flex flex-col gap-4">
            <Panel innerClassName="p-4">
              <div className="grid grid-cols-2 gap-2">
                <div className="chamfer-sm bg-night-800 p-2.5">
                  <div className="text-[11px] uppercase tracking-wider text-muted">Training error</div>
                  <b className="font-display text-lg tabular-nums" style={{ color: TRAIN_C }}>{e.trainErr.toFixed(1)} cm</b>
                </div>
                <div className="chamfer-sm bg-night-800 p-2.5">
                  <div className="text-[11px] uppercase tracking-wider text-muted">Error on new flowers</div>
                  <b className="font-display text-lg tabular-nums" style={{ color: VALID_C }}>{e.validErr.toFixed(1)} cm</b>
                </div>
              </div>
              <div className="mt-3">
                <ErrorChart tried={tried} deg={deg} />
                <div className="flex justify-center gap-4 text-[11px] text-muted">
                  <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed" style={{ borderColor: TRAIN_C }} /> Training error</span>
                  <span className="flex items-center gap-1.5"><span className="h-0.5 w-4" style={{ background: VALID_C }} /> Error on new flowers</span>
                </div>
              </div>
            </Panel>
            <div className="flex items-start gap-3">
              <FloatingByte mood={byte.mood} className="h-14 w-14 shrink-0" />
              <AnimatePresence mode="wait">
                <motion.p key={lockMsg ?? byte.text} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm leading-relaxed">{lockMsg ?? byte.text}</motion.p>
              </AnimatePresence>
            </div>
            <ul className="space-y-1.5">
              <Goal done={goals.under}>Find a curve that underfits</Goal>
              <Goal done={goals.over}>Find a curve that overfits</Goal>
              <Goal done={goals.best}>Lock in a curve that works best on the new flowers</Goal>
            </ul>
            <div className="grid grid-cols-2 gap-2">
              <Button icon={<Target size={16} />} disabled={goals.best && isGoodDegree(deg)} onClick={lock}>Lock in degree {deg}</Button>
              <Button variant="reward" disabled={score === 0} onClick={() => { setStage("results"); audio.play("reward"); }}>
                Finish {score > 0 && <Zap size={15} />}
              </Button>
            </div>
          </div>
        </div>
      )}

      {stage === "results" && (
        <ChallengeResults
          stars={stars}
          xp={xp}
          summary={`${score}/3 targets hit`}
          points={[
            TOMORROWS_HARVEST.learning.points[2],
            TOMORROWS_HARVEST.learning.points[3],
            "The sweet spot is where the error on new data is lowest, at the bottom of the 'U'.",
            "A perfect score on training data is a warning sign, not a victory.",
          ]}
          onRetry={() => setStage("fit")}
          onFinish={() => onFinish(stars, score)}
        />
      )}
    </ChallengeFrame>
  );
}
