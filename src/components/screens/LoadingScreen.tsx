"use client";

import { useEffect, useState } from "react";
import { LogoMark } from "@/components/ui/Logo";

const TIPS = [
  "BYTE fact: An AI model is only as good as the data it learns from.",
  "Training data is like practice questions. Testing data is the real exam.",
  "Machine learning is a kind of AI that learns patterns from examples.",
  "Every image is just a grid of numbers to a computer.",
  "Hidden data shards are scattered across every region. Keep your eyes open!",
  "A label is the right answer attached to an example. No labels, no learning!",
  "Too blurry to tell? Don't guess. A wrong label teaches the model a mistake.",
  "A balanced dataset has plenty of examples of every class.",
  "An epoch is one full pass through the training data.",
  "Learning rate too high? Your loss will explode. Too low? Training takes forever.",
  "Hidden layers let neural networks learn curvy patterns.",
  "Check the daily missions every day to build your streak!",
  "A decision tree is just a chain of yes/no questions.",
  "k-nearest neighbors: you are what your neighbors are.",
  "Blocking a real message is a false positive. Missing spam is a false negative.",
  "A perfect score on training data can be a warning sign: overfitting!",
  "Clustering finds groups in data that nobody labeled.",
];

export function LoadingScreen({ label = "Loading", progress }: { label?: string; progress?: number }) {
  const [tip, setTip] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTip((t) => (t + 1) % TIPS.length), 3200);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-6 bg-night-950 px-6 text-center">
      <LogoMark className="h-16 w-16 animate-pulse" />
      <div className="font-display text-sm font-semibold uppercase tracking-[0.3em] text-holo">{label}…</div>
      <div className="h-1.5 w-64 overflow-hidden rounded-full bg-night-800">
        <div
          className={`h-full rounded-full bg-gradient-to-r from-holo to-nebula transition-all duration-300 ${progress === undefined ? "w-1/3 animate-pulse" : ""}`}
          style={progress !== undefined ? { width: `${Math.round(progress * 100)}%` } : undefined}
        />
      </div>
      <p className="max-w-sm text-sm text-muted">{TIPS[tip]}</p>
    </div>
  );
}
