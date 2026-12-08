"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Circle, Inbox, ShieldAlert, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { FloatingByte } from "@/components/characters/Avatar";
import { Button } from "@/components/ui/Button";
import { Eyebrow, Panel } from "@/components/ui/Panel";
import { ChallengeBrief, ChallengeFrame, ChallengeResults } from "@/components/hud/ChallengeKit";
import { FILTER_GOALS, MESSAGES, confusion } from "@/data/city";
import { CHALLENGES, WHO_GOES_THERE, xpPreview } from "@/data/missions";
import { audio } from "@/lib/audio";
import { useGameStore } from "@/store/gameStore";

const DEF = CHALLENGES["cc-filter"];
type Stage = "brief" | "tune" | "results";
const SPAM = "#ff5e7a";
const REAL = "#5ef2ff";

function ScoreStrip({ threshold }: { threshold: number }) {
  const W = 560;
  const H = 120;
  const pad = 16;
  const sx = (v: number) => pad + v * (W - pad * 2);
  // Stack dots that sit close together so none overlap.
  const placed: { x: number; y: number; m: (typeof MESSAGES)[number] }[] = [];
  [...MESSAGES].sort((a, b) => a.score - b.score).forEach((m) => {
    const x = sx(m.score);
    let row = 0;
    while (placed.some((p) => Math.abs(p.x - x) < 13 && p.y === row)) row++;
    placed.push({ x, y: row, m });
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Spam scores of all messages with the blocking threshold">
      <rect x={sx(threshold)} y={8} width={sx(1) - sx(threshold)} height={H - 34} fill={SPAM} opacity={0.08} />
      <line x1={pad} x2={W - pad} y1={H - 26} y2={H - 26} stroke="#2c3a80" />
      {[0, 0.25, 0.5, 0.75, 1].map((t) => (
        <text key={t} x={sx(t)} y={H - 10} fontSize={10} fill="#8f9bd0" textAnchor="middle">{Math.round(t * 100)}%</text>
      ))}
      {placed.map(({ x, y, m }) => (
        <circle key={m.id} cx={x} cy={H - 36 - y * 14} r={5.5} fill={m.spam ? SPAM : REAL} stroke="#0a0f2c" strokeWidth={1.5} opacity={m.score >= threshold ? 1 : 0.55}>
          <title>{`${m.from}: "${m.text}" · spam score ${Math.round(m.score * 100)}% · ${m.spam ? "really spam" : "real message"}`}</title>
        </circle>
      ))}
      <line x1={sx(threshold)} x2={sx(threshold)} y1={4} y2={H - 22} stroke="#ffc857" strokeWidth={2.5} />
      <text x={sx(threshold) + (threshold > 0.8 ? -6 : 6)} y={16} fontSize={11} fontWeight={700} fill="#ffc857" textAnchor={threshold > 0.8 ? "end" : "start"}>
        block ≥ {Math.round(threshold * 100)}%
      </text>
    </svg>
  );
}

function Cell({ label, value, good, sub }: { label: string; value: number; good: boolean; sub: string }) {
  return (
    <div className={`chamfer-sm p-3 ${good ? "bg-leaf/10" : value > 0 ? "bg-alert/10" : "bg-night-800"}`}>
      <div className={`font-display text-2xl font-bold tabular-nums ${good ? "text-leaf" : value > 0 ? "text-alert" : "text-muted"}`}>{value}</div>
      <div className="text-xs font-semibold">{label}</div>
      <div className="text-[11px] text-muted">{sub}</div>
    </div>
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

export function SpamFilter({ onExit, onFinish }: { onExit: () => void; onFinish: (stars: number, score: number) => void }) {
  const [stage, setStage] = useState<Stage>("brief");
  const [threshold, setThreshold] = useState(0.3);
  const [goals, setGoals] = useState({ catch: false, safe: false, accurate: false });
  const record = useGameStore((s) => s.missions[DEF.id]);

  const c = confusion(threshold);
  const now = {
    catch: c.caught >= FILTER_GOALS.catchAll,
    safe: c.fp === FILTER_GOALS.safe && c.caught >= FILTER_GOALS.balancedCatch,
    accurate: c.accuracy >= FILTER_GOALS.accuracy,
  };

  // Goals stay ticked once reached.
  useEffect(() => {
    if ((now.catch && !goals.catch) || (now.safe && !goals.safe) || (now.accurate && !goals.accurate)) {
      audio.play("correct");
      setGoals({ catch: goals.catch || now.catch, safe: goals.safe || now.safe, accurate: goals.accurate || now.accurate });
    }
  }, [now.catch, now.safe, now.accurate, goals]);

  const score = Object.values(goals).filter(Boolean).length;
  const stars = Math.max(1, score);
  const xp = xpPreview(DEF.id, stars, record);
  const blocked = MESSAGES.filter((m) => m.score >= threshold);
  const realBlocked = blocked.filter((m) => !m.spam);

  const byte =
    realBlocked.length > 0
      ? { mood: "sad" as const, text: `Uh oh, ${realBlocked.map((m) => m.from).slice(0, 2).join(" and ")}${realBlocked.length > 2 ? " and others" : ""} got blocked. Those are false positives: real messages marked as spam.` }
      : c.fn > 4
        ? { mood: "confused" as const, text: `No real messages blocked, but ${c.fn} spam messages are sneaking into the inbox. Those are false negatives.` }
        : { mood: "happy" as const, text: "Nice balance! Every threshold trades one kind of mistake for the other." };

  return (
    <ChallengeFrame
      theme="city"
      eyebrow="Classification City · Message Tower"
      title="Spam Filter"
      onExit={onExit}
      stats={stage === "tune" ? [{ label: "Goals", value: `${score}/3`, className: "text-leaf" }] : undefined}
    >
      {stage === "brief" && (
        <ChallengeBrief concept="Thresholds & mistakes" startLabel="Climb the Message Tower" onStart={() => setStage("tune")}>
          <p>
            The Message Tower&apos;s spam filter is a trained classifier. It gives every message a <b className="text-alert">spam score</b> from 0% to 100%. But it doesn&apos;t decide on its own: it blocks everything above a <b className="text-sun">threshold</b> that someone has to choose.
          </p>
          <p>
            Set it too low and real messages get blocked (<b>false positives</b>). Set it too high and spam slips through (<b>false negatives</b>).
          </p>
          <p className="text-base text-muted">Here are 20 labeled test messages. Slide the threshold and hit all three targets.</p>
        </ChallengeBrief>
      )}

      {stage === "tune" && (
        <div className="grid w-full max-w-6xl gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="flex flex-col gap-4">
            <Panel innerClassName="p-4">
              <div className="flex items-center justify-between">
                <Eyebrow>Spam score of each message</Eyebrow>
                <div className="flex gap-3 text-xs text-muted">
                  <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: SPAM }} /> Really spam</span>
                  <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: REAL }} /> Real message</span>
                </div>
              </div>
              <ScoreStrip threshold={threshold} />
              <label className="mt-1 flex items-center gap-3 text-sm">
                <span className="text-muted">Threshold</span>
                <input type="range" min={0.05} max={0.95} step={0.01} value={threshold} onChange={(e) => setThreshold(+e.target.value)} className="flex-1 accent-[#ffc857]" aria-label="Spam threshold" />
                <b className="w-12 tabular-nums">{Math.round(threshold * 100)}%</b>
              </label>
            </Panel>
            <div className="grid grid-cols-2 gap-4">
              <Panel innerClassName="p-3">
                <div className="flex items-center gap-1.5"><ShieldAlert size={14} className="text-alert" /><Eyebrow>Spam folder ({blocked.length})</Eyebrow></div>
                <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto pr-1 text-xs">
                  {blocked.map((m) => (
                    <li key={m.id} className={`rounded px-2 py-1 ${m.spam ? "bg-night-800 text-muted" : "bg-alert/15 text-ink"}`}>
                      <b className={m.spam ? "" : "text-alert"}>{m.from}</b>: {m.text}
                    </li>
                  ))}
                </ul>
              </Panel>
              <Panel innerClassName="p-3">
                <div className="flex items-center gap-1.5"><Inbox size={14} className="text-holo" /><Eyebrow>Inbox ({MESSAGES.length - blocked.length})</Eyebrow></div>
                <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto pr-1 text-xs">
                  {MESSAGES.filter((m) => m.score < threshold).map((m) => (
                    <li key={m.id} className={`rounded px-2 py-1 ${m.spam ? "bg-alert/15 text-ink" : "bg-night-800 text-muted"}`}>
                      <b className={m.spam ? "text-alert" : ""}>{m.from}</b>: {m.text}
                    </li>
                  ))}
                </ul>
              </Panel>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <Panel innerClassName="p-4">
              <Eyebrow>Confusion matrix</Eyebrow>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Cell label="Spam caught" value={c.tp} good sub="true positives" />
                <Cell label="Real blocked" value={c.fp} good={false} sub="false positives" />
                <Cell label="Spam missed" value={c.fn} good={false} sub="false negatives" />
                <Cell label="Real delivered" value={c.tn} good sub="true negatives" />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div className="chamfer-sm bg-night-800 p-2.5">
                  <div className="text-[11px] uppercase tracking-wider text-muted">Spam caught</div>
                  <b className="font-display text-lg tabular-nums">{Math.round(c.caught * 100)}%</b>
                </div>
                <div className="chamfer-sm bg-night-800 p-2.5">
                  <div className="text-[11px] uppercase tracking-wider text-muted">Accuracy</div>
                  <b className="font-display text-lg tabular-nums">{Math.round(c.accuracy * 100)}%</b>
                </div>
              </div>
            </Panel>
            <div className="flex items-start gap-3">
              <FloatingByte mood={byte.mood} className="h-14 w-14 shrink-0" />
              <AnimatePresence mode="wait">
                <motion.p key={byte.text} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm leading-relaxed">{byte.text}</motion.p>
              </AnimatePresence>
            </div>
            <ul className="space-y-1.5">
              <Goal done={goals.catch}>Catch at least {Math.round(FILTER_GOALS.catchAll * 100)}% of the spam</Goal>
              <Goal done={goals.safe}>Block zero real messages while still catching {Math.round(FILTER_GOALS.balancedCatch * 100)}%+ of the spam</Goal>
              <Goal done={goals.accurate}>Reach {Math.round(FILTER_GOALS.accuracy * 100)}% accuracy</Goal>
            </ul>
            <Button variant="reward" disabled={score === 0} onClick={() => { setStage("results"); audio.play("reward"); }}>
              {score === 0 ? "Hit a target to finish" : "Finish"} {score > 0 && <Zap size={15} />}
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
            "A classifier usually outputs a score, and a threshold turns that score into a decision.",
            "False positives wrongly say 'yes' (a real message blocked). False negatives wrongly say 'no' (spam let through).",
            "Moving the threshold trades one kind of mistake for the other. You can't always remove both.",
            WHO_GOES_THERE.learning.points[4],
          ]}
          onRetry={() => setStage("tune")}
          onFinish={() => onFinish(stars, score)}
        />
      )}
    </ChallengeFrame>
  );
}
