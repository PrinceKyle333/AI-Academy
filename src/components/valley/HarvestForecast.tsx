"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, CloudSun, Play, Square, SquareCheck, X } from "lucide-react";
import { useState } from "react";
import { FloatingByte } from "@/components/characters/Avatar";
import { Button } from "@/components/ui/Button";
import { Eyebrow, Panel } from "@/components/ui/Panel";
import { ChallengeBrief, ChallengeFrame, ChallengeResults } from "@/components/hud/ChallengeKit";
import { BEST_FORECAST_ERR, FEATURES, TRAIN_FIELDS, VALID_FIELDS, fitForecast, forecastStars } from "@/data/valley";
import { CHALLENGES, TOMORROWS_HARVEST, xpPreview } from "@/data/missions";
import { audio } from "@/lib/audio";
import { useGameStore } from "@/store/gameStore";

const DEF = CHALLENGES["pv-forecast"];
type Stage = "brief" | "pick" | "results";

interface Run {
  feats: string[];
  trainErr: number;
  validErr: number;
  validPred: number[];
}

function PredVsActual({ run }: { run: Run }) {
  const W = 300;
  const H = 260;
  const pad = { l: 36, r: 10, t: 10, b: 32 };
  const lo = 0;
  const hi = 20;
  const sx = (v: number) => pad.l + ((v - lo) / (hi - lo)) * (W - pad.l - pad.r);
  const sy = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b);
  const c = (v: number) => Math.min(hi, Math.max(lo, v));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Predicted versus real harvest for the validation fields">
      {[0, 5, 10, 15, 20].map((t) => (
        <g key={t}>
          <line x1={sx(lo)} x2={sx(hi)} y1={sy(t)} y2={sy(t)} stroke="#2c3a80" strokeDasharray={t ? "3 3" : undefined} opacity={0.5} />
          <text x={pad.l - 6} y={sy(t) + 3} fontSize={10} fill="#8f9bd0" textAnchor="end">{t}</text>
          <text x={sx(t)} y={H - pad.b + 14} fontSize={10} fill="#8f9bd0" textAnchor="middle">{t}</text>
        </g>
      ))}
      <line x1={sx(lo)} y1={sy(lo)} x2={sx(hi)} y2={sy(hi)} stroke="#5dffb0" strokeDasharray="5 4" opacity={0.7} />
      <text x={sx(hi) - 4} y={sy(hi) + 14} fontSize={10} fill="#5dffb0" textAnchor="end">perfect</text>
      <text x={(W + pad.l) / 2} y={H - 3} fontSize={10} fill="#8f9bd0" textAnchor="middle">Real harvest (tons)</text>
      <text x={10} y={(H - pad.b) / 2} fontSize={10} fill="#8f9bd0" textAnchor="middle" transform={`rotate(-90 10 ${(H - pad.b) / 2})`}>Forecast (tons)</text>
      {VALID_FIELDS.map((f, i) => (
        <g key={f.name}>
          <line x1={sx(f.harvest)} x2={sx(f.harvest)} y1={sy(f.harvest)} y2={sy(c(run.validPred[i]))} stroke="#ff7a59" opacity={0.5} />
          <circle cx={sx(f.harvest)} cy={sy(c(run.validPred[i]))} r={5} fill="#ffc857" stroke="#0a0f2c" strokeWidth={1.5}>
            <title>{`${f.name} field: real ${f.harvest} t, forecast ${run.validPred[i].toFixed(1)} t`}</title>
          </circle>
        </g>
      ))}
    </svg>
  );
}

export function HarvestForecast({ onExit, onFinish }: { onExit: () => void; onFinish: (stars: number, score: number) => void }) {
  const [stage, setStage] = useState<Stage>("brief");
  const [sel, setSel] = useState<string[]>([]);
  const [run, setRun] = useState<Run | null>(null);
  const [log, setLog] = useState<Run[]>([]);
  const record = useGameStore((s) => s.missions[DEF.id]);

  const junk = run ? run.feats.filter((f) => !FEATURES.find((d) => d.id === f)!.useful).length : 0;
  const stars = run ? forecastStars(run.validErr, junk) : 1;
  const score = run ? Math.round(Math.min(1, BEST_FORECAST_ERR / run.validErr) * 100) : 0;
  const xp = xpPreview(DEF.id, stars, record);
  const stale = !run || run.feats.join() !== [...sel].sort().join();

  const toggle = (id: string) => {
    audio.play("click");
    setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  const go = () => {
    const feats = [...sel].sort();
    const r = { feats, ...fitForecast(feats) };
    setRun(r);
    setLog((l) => [r, ...l.filter((x) => x.feats.join() !== feats.join())].slice(0, 6));
    audio.play("confirm");
  };

  const byte = !run
    ? { mood: "idle" as const, text: "Pick the clues you think matter, then run the forecast. The model learns from 12 fields and is checked on 12 others." }
    : run.validErr > run.trainErr * 1.6
      ? { mood: "confused" as const, text: "Hmm! The training error is tiny but the new fields are way off. Some clues might be teaching the model noise." }
      : stars === 3
        ? { mood: "excited" as const, text: "That forecast is spot on, and only uses clues that really matter. Juniper will love this!" }
        : run.validErr <= BEST_FORECAST_ERR * 1.08
          ? { mood: "happy" as const, text: "Great accuracy! But is every clue really needed? A simpler model that's just as good is better." }
          : { mood: "idle" as const, text: "Not bad. Is a useful clue missing? Think about what plants actually need." };

  return (
    <ChallengeFrame
      theme="valley"
      eyebrow="Prediction Valley · Weather Station"
      title="Harvest Forecast"
      onExit={onExit}
      stats={stage === "pick" && run ? [{ label: "Validation error", value: `${run.validErr.toFixed(2)} t`, className: stars === 3 ? "text-leaf" : "text-sun" }] : undefined}
    >
      {stage === "brief" && (
        <ChallengeBrief concept="Choosing features" startLabel="Open the weather station" onStart={() => setStage("pick")}>
          <p>
            Every spring, the valley&apos;s farmers ask Juniper how much <b className="text-sun">wheat</b> each field will grow. Juniper&apos;s notebook has a lot of clues about every field, but not all of them matter.
          </p>
          <p>
            The clues a model uses are called <b className="text-sun">features</b>. Good features are actually related to the answer. Useless ones can make a model <i>worse</i>, because it starts learning noise.
          </p>
          <p className="text-base text-muted">Choose clues, run the forecast, and compare the error on training fields with the error on new fields.</p>
        </ChallengeBrief>
      )}

      {stage === "pick" && (
        <div className="grid w-full max-w-6xl gap-5 lg:grid-cols-[1fr_1.1fr]">
          <div className="flex flex-col gap-4">
            <Panel innerClassName="p-4">
              <Eyebrow>Clues in Juniper&apos;s notebook</Eyebrow>
              <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
                {FEATURES.map((f) => {
                  const on = sel.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      onClick={() => toggle(f.id)}
                      aria-pressed={on}
                      className={`chamfer-sm flex items-center gap-2 px-3 py-2.5 text-left text-sm transition ${on ? "bg-sun/15 text-ink ring-1 ring-sun/60" : "bg-night-800 text-muted hover:text-ink"}`}
                    >
                      {on ? <SquareCheck size={16} className="shrink-0 text-sun" /> : <Square size={16} className="shrink-0" />}
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </Panel>
            <Panel innerClassName="p-3">
              <Eyebrow>Training fields (first 6 of 12)</Eyebrow>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-xs tabular-nums">
                  <thead>
                    <tr className="text-muted">
                      <th className="px-1.5 py-1 text-left font-semibold">Field</th>
                      {FEATURES.map((f) => (
                        <th key={f.id} className={`px-1.5 py-1 text-right font-semibold ${sel.includes(f.id) ? "text-sun" : ""}`}>{f.label.split(" ")[0]}</th>
                      ))}
                      <th className="px-1.5 py-1 text-right font-semibold text-leaf">Harvest</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TRAIN_FIELDS.slice(0, 6).map((d) => (
                      <tr key={d.name} className="border-t border-line/40">
                        <td className="px-1.5 py-1">{d.name}</td>
                        {FEATURES.map((f) => (
                          <td key={f.id} className={`px-1.5 py-1 text-right ${sel.includes(f.id) ? "text-ink" : "text-muted/70"}`}>{d.x[f.id]}</td>
                        ))}
                        <td className="px-1.5 py-1 text-right font-semibold text-leaf">{d.harvest} t</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
            <Button variant="primary" icon={<Play size={16} />} disabled={!sel.length || !stale} onClick={go}>
              {!sel.length ? "Pick at least one clue" : stale ? "Run the forecast" : "Forecast is up to date"}
            </Button>
          </div>

          <div className="flex flex-col gap-4">
            <Panel innerClassName="p-4">
              <div className="flex items-center gap-2"><CloudSun size={16} className="text-sun" /><Eyebrow>Forecast vs reality: 12 new fields</Eyebrow></div>
              {run ? (
                <div className="mt-2 grid items-center gap-3 sm:grid-cols-[1fr_150px]">
                  <PredVsActual run={run} />
                  <div className="space-y-2">
                    <div className="chamfer-sm bg-night-800 p-2.5">
                      <div className="text-[11px] uppercase tracking-wider text-muted">Training error</div>
                      <b className="font-display text-lg tabular-nums">{run.trainErr.toFixed(2)} t</b>
                    </div>
                    <div className="chamfer-sm bg-night-800 p-2.5">
                      <div className="text-[11px] uppercase tracking-wider text-muted">Error on new fields</div>
                      <b className={`font-display text-lg tabular-nums ${stars === 3 ? "text-leaf" : "text-sun"}`}>{run.validErr.toFixed(2)} t</b>
                    </div>
                    <p className="text-[11px] leading-snug text-muted">Average miss, in tons. Dots on the dashed line are perfect forecasts.</p>
                  </div>
                </div>
              ) : (
                <div className="grid h-56 place-items-center text-sm text-muted">Run a forecast to see how it does on fields it has never seen.</div>
              )}
            </Panel>
            {log.length > 1 && (
              <Panel innerClassName="p-3">
                <Eyebrow>Your recent forecasts</Eyebrow>
                <ul className="mt-2 space-y-1 text-xs">
                  {log.map((r) => (
                    <li key={r.feats.join()} className="flex items-center justify-between gap-2">
                      <span className="truncate text-muted">{r.feats.map((f) => FEATURES.find((d) => d.id === f)!.label).join(" + ")}</span>
                      <span className="shrink-0 tabular-nums">train {r.trainErr.toFixed(2)} · <b className="text-sun">new {r.validErr.toFixed(2)}</b></span>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
            <div className="flex items-start gap-3">
              <FloatingByte mood={byte.mood} className="h-14 w-14 shrink-0" />
              <AnimatePresence mode="wait">
                <motion.p key={byte.text} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm leading-relaxed">{byte.text}</motion.p>
              </AnimatePresence>
            </div>
            <Button variant="reward" disabled={!run || stale} onClick={() => { setStage("results"); audio.play("reward"); }}>
              {!run ? "Run a forecast to finish" : stale ? "Run your new clues first" : "Send forecast to Juniper"}
            </Button>
          </div>
        </div>
      )}

      {stage === "results" && run && (
        <ChallengeResults
          stars={stars}
          xp={xp}
          summary={`average miss ${run.validErr.toFixed(2)} t on new fields`}
          points={[TOMORROWS_HARVEST.learning.points[0], TOMORROWS_HARVEST.learning.points[1], "Always judge a model on data it hasn't trained on. Training error alone can fool you."]}
          extra={
            <div className="mt-5 chamfer-sm bg-night-800/80 p-4">
              <Eyebrow>Which clues really matter?</Eyebrow>
              <ul className="mt-2 space-y-1.5 text-sm">
                {FEATURES.map((f) => (
                  <li key={f.id} className="flex items-start gap-2">
                    {f.useful ? <Check size={15} className="mt-0.5 shrink-0 text-leaf" /> : <X size={15} className="mt-0.5 shrink-0 text-alert" />}
                    <span>
                      <b className={run.feats.includes(f.id) ? "text-sun" : ""}>{f.label}</b>
                      {run.feats.includes(f.id) ? " (you used it)" : ""}: <span className="text-muted">{f.why}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          }
          onRetry={() => setStage("pick")}
          onFinish={() => onFinish(stars, score)}
        />
      )}
    </ChallengeFrame>
  );
}
