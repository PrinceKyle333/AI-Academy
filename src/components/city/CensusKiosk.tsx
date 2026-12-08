"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Lock, UserRound, X } from "lucide-react";
import { useState } from "react";
import { FloatingByte } from "@/components/characters/Avatar";
import { Button } from "@/components/ui/Button";
import { Eyebrow, Panel } from "@/components/ui/Panel";
import { ChallengeBrief, ChallengeFrame, ChallengeResults } from "@/components/hud/ChallengeKit";
import { CITIZENS, GUILDS, NEWCOMERS, dist, nearest, vote, type Guild } from "@/data/city";
import { CHALLENGES, WHO_GOES_THERE, starsForMistakes, xpPreview } from "@/data/missions";
import { audio } from "@/lib/audio";
import { useGameStore } from "@/store/gameStore";

const DEF = CHALLENGES["cc-knn"];
type Stage = "brief" | "play" | "results";
const KS = [1, 3, 5, 15];
/** Each newcomer's real guild: what a sensible 5-neighbor vote finds, outliers and all. */
const TRUTH: Guild[] = NEWCOMERS.map((n) => vote(n, 5));

function Map2D({ who, k, locked }: { who: (typeof NEWCOMERS)[number]; k: number; locked: boolean }) {
  const W = 420;
  const H = 360;
  const pad = { l: 36, r: 10, t: 10, b: 32 };
  const sx = (x: number) => pad.l + (x / 20) * (W - pad.l - pad.r);
  const sy = (y: number) => pad.t + (1 - y / 20) * (H - pad.t - pad.b);
  const near = nearest(who, k);
  const radius = dist(near[near.length - 1], who);
  const result = vote(who, k);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Map of citizens with ${who.name} and their ${k} nearest neighbors`}>
      {[0, 5, 10, 15, 20].map((t) => (
        <g key={t}>
          <line x1={sx(0)} x2={sx(20)} y1={sy(t)} y2={sy(t)} stroke="#2c3a80" strokeDasharray={t ? "3 3" : undefined} opacity={0.5} />
          <line y1={sy(0)} y2={sy(20)} x1={sx(t)} x2={sx(t)} stroke="#2c3a80" strokeDasharray={t ? "3 3" : undefined} opacity={0.5} />
          <text x={sx(t)} y={H - pad.b + 14} fontSize={10} fill="#8f9bd0" textAnchor="middle">{t}</text>
          <text x={pad.l - 6} y={sy(t) + 3} fontSize={10} fill="#8f9bd0" textAnchor="end">{t}</text>
        </g>
      ))}
      <text x={(W + pad.l) / 2} y={H - 3} fontSize={10} fill="#8f9bd0" textAnchor="middle">Hours outdoors per week</text>
      <text x={10} y={(H - pad.b) / 2} fontSize={10} fill="#8f9bd0" textAnchor="middle" transform={`rotate(-90 10 ${(H - pad.b) / 2})`}>Hours at a screen per week</text>

      <motion.circle
        cx={sx(who.x)}
        cy={sy(who.y)}
        animate={{ r: (radius / 20) * (W - pad.l - pad.r) + 6 }}
        transition={{ type: "spring", stiffness: 140, damping: 18 }}
        fill={GUILDS[result].color}
        fillOpacity={0.08}
        stroke={GUILDS[result].color}
        strokeDasharray="4 4"
        strokeOpacity={0.7}
      />
      {near.map((c, i) => (
        <line key={i} x1={sx(who.x)} y1={sy(who.y)} x2={sx(c.x)} y2={sy(c.y)} stroke={GUILDS[c.guild].color} strokeOpacity={0.55} strokeWidth={1.5} />
      ))}
      {CITIZENS.map((c, i) => {
        const isNear = near.includes(c);
        return (
          <circle key={i} cx={sx(c.x)} cy={sy(c.y)} r={isNear ? 6 : 4.5} fill={GUILDS[c.guild].color} fillOpacity={isNear ? 1 : 0.55} stroke="#0a0f2c" strokeWidth={isNear ? 2 : 1.2}>
            <title>{`${GUILDS[c.guild].label}: ${c.x.toFixed(1)} h outdoors, ${c.y.toFixed(1)} h at a screen`}</title>
          </circle>
        );
      })}
      <g transform={`translate(${sx(who.x)} ${sy(who.y)})`}>
        <rect x={-9} y={-9} width={18} height={18} rx={4} fill={locked ? GUILDS[TRUTH[NEWCOMERS.indexOf(who)]].color : "#e8ecff"} stroke="#0a0f2c" strokeWidth={2} transform="rotate(45)" />
        <text y={-16} fontSize={12} fontWeight={700} fill="#e8ecff" textAnchor="middle" stroke="#0a0f2c" strokeWidth={3} paintOrder="stroke">{who.name}</text>
      </g>
    </svg>
  );
}

export function CensusKiosk({ onExit, onFinish }: { onExit: () => void; onFinish: (stars: number, score: number) => void }) {
  const [stage, setStage] = useState<Stage>("brief");
  const [round, setRound] = useState(0);
  const [k, setK] = useState(1);
  const [locked, setLocked] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const record = useGameStore((s) => s.missions[DEF.id]);

  const who = NEWCOMERS[round];
  const guess = who ? vote(who, k) : "garden";
  const counts = who ? nearest(who, k).reduce((a, c) => ((a[c.guild] = (a[c.guild] ?? 0) + 1), a), {} as Partial<Record<Guild, number>>) : {};
  const correct = results.filter(Boolean).length;
  const mistakes = results.length - correct;
  const stars = starsForMistakes(mistakes);
  const xp = xpPreview(DEF.id, stars, record);

  const lockIn = () => {
    const ok = guess === TRUTH[round];
    setLocked(true);
    setResults((r) => [...r, ok]);
    audio.play(ok ? "correct" : "wrong");
  };

  const next = () => {
    if (round + 1 >= NEWCOMERS.length) {
      setStage("results");
      audio.play("reward");
      return;
    }
    setRound((r) => r + 1);
    setLocked(false);
  };

  const restart = () => {
    setRound(0);
    setK(1);
    setLocked(false);
    setResults([]);
    setStage("play");
  };

  const lastOk = results[results.length - 1];
  const byte = locked
    ? lastOk
      ? { mood: "happy" as const, text: `${who.name} really is one of the ${GUILDS[TRUTH[round]].label}! The neighbors got it right.` }
      : { mood: "confused" as const, text: `Oops: ${who.name} is actually one of the ${GUILDS[TRUTH[round]].label}. ${k === 1 ? "With k = 1, a single odd neighbor fooled us." : "The vote went the wrong way this time."}` }
    : k === 1
      ? { mood: "idle" as const, text: "k = 1 trusts only the single closest citizen. Fast, but one odd neighbor can fool it." }
      : k >= 15
        ? { mood: "idle" as const, text: "k = 15 asks half the town! Very stable, but faraway citizens get a vote too." }
        : { mood: "happy" as const, text: `k = ${k}: the ${k} closest citizens vote. More voters means one oddball can't decide alone.` };

  return (
    <ChallengeFrame
      theme="city"
      eyebrow="Classification City · Census Kiosk"
      title="Who Lives Where?"
      onExit={onExit}
      progress={stage === "play" ? results.length / NEWCOMERS.length : undefined}
      stats={stage === "play" ? [{ label: "Newcomer", value: `${round + 1}/${NEWCOMERS.length}` }, { label: "Correct", value: correct, className: "text-leaf" }] : undefined}
    >
      {stage === "brief" && (
        <ChallengeBrief concept="Nearest neighbors" startLabel="Open the census" onStart={() => setStage("play")}>
          <p>
            New citizens are arriving, and the census has to place each one in a guild: <b style={{ color: GUILDS.garden.color }}>Gardeners</b>, <b style={{ color: GUILDS.code.color }}>Coders</b> or <b style={{ color: GUILDS.music.color }}>Musicians</b>.
          </p>
          <p>
            <b className="text-[#ff8fcf]">k-nearest neighbors</b> classifies a newcomer by finding the <b>k</b> most similar citizens it already knows and letting them vote. People who spend their time alike tend to be alike.
          </p>
          <p className="text-base text-muted">For each newcomer, choose k, watch the vote, then lock it in. Some newcomers live next to an oddball...</p>
        </ChallengeBrief>
      )}

      {stage === "play" && who && (
        <div className="grid w-full max-w-5xl gap-5 md:grid-cols-[1.3fr_1fr]">
          <Panel innerClassName="p-4">
            <Map2D who={who} k={k} locked={locked} />
            <div className="mt-1 flex flex-wrap justify-center gap-4 text-xs text-muted">
              {(Object.keys(GUILDS) as Guild[]).map((g) => (
                <span key={g} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: GUILDS[g].color }} /> {GUILDS[g].label}</span>
              ))}
            </div>
          </Panel>
          <div className="flex flex-col gap-4">
            <Panel innerClassName="p-5">
              <div className="flex items-center gap-2">
                <UserRound size={18} className="text-[#ff8fcf]" />
                <span className="font-display text-lg font-bold">{who.name}</span>
              </div>
              <p className="mt-1 text-sm text-muted">{who.note}</p>
              <p className="mt-1 text-xs tabular-nums text-muted">{who.x.toFixed(1)} h outdoors · {who.y.toFixed(1)} h at a screen</p>

              <Eyebrow className="mt-4">How many neighbors vote? (k)</Eyebrow>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {KS.map((v) => (
                  <button
                    key={v}
                    disabled={locked}
                    onClick={() => { audio.play("click"); setK(v); }}
                    className={`chamfer-sm py-2 font-display text-sm font-bold transition disabled:opacity-50 ${k === v ? "bg-[#ff6fb5] text-night-950" : "bg-night-800 text-muted hover:text-ink"}`}
                  >
                    k = {v}
                  </button>
                ))}
              </div>

              <div className="mt-4 chamfer-sm bg-night-800 p-3">
                <div className="text-xs uppercase tracking-wider text-muted">The vote</div>
                <div className="mt-2 space-y-1.5">
                  {(Object.keys(GUILDS) as Guild[]).map((g) => (
                    <div key={g} className="flex items-center gap-2 text-sm">
                      <span className="w-24" style={{ color: GUILDS[g].color }}>{GUILDS[g].label}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-night-900">
                        <motion.div className="h-full rounded-full" style={{ background: GUILDS[g].color }} animate={{ width: `${((counts[g] ?? 0) / k) * 100}%` }} />
                      </div>
                      <span className="w-6 text-right tabular-nums">{counts[g] ?? 0}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-sm">Verdict: <b style={{ color: GUILDS[guess].color }}>{GUILDS[guess].label}</b></p>
              </div>
            </Panel>

            <div className="flex items-start gap-3">
              <FloatingByte mood={byte.mood} className="h-14 w-14 shrink-0" />
              <AnimatePresence mode="wait">
                <motion.p key={byte.text} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm leading-relaxed">{byte.text}</motion.p>
              </AnimatePresence>
            </div>

            {!locked ? (
              <Button variant="primary" icon={<Lock size={16} />} onClick={lockIn}>Lock in: {GUILDS[guess].label}</Button>
            ) : (
              <Button variant={lastOk ? "primary" : "secondary"} icon={lastOk ? <Check size={16} /> : <X size={16} />} onClick={next}>
                {round + 1 >= NEWCOMERS.length ? "See results" : "Next newcomer"} <ArrowRight size={16} />
              </Button>
            )}
          </div>
        </div>
      )}

      {stage === "results" && (
        <ChallengeResults
          stars={stars}
          xp={xp}
          summary={`${correct}/${NEWCOMERS.length} newcomers placed correctly`}
          points={[
            WHO_GOES_THERE.learning.points[3],
            "k is how many neighbors get a vote. It's a setting you choose, not something the model learns.",
            "k = 1 is easily fooled by a single unusual example (an outlier).",
            "A medium k is usually safest: enough voters to outvote oddballs, but all of them still nearby.",
          ]}
          onRetry={restart}
          onFinish={() => onFinish(stars, correct)}
        />
      )}
    </ChallengeFrame>
  );
}
