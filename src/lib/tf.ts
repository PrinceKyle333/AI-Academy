/**
 * TensorFlow.js is large, so it is only loaded when a lab station opens.
 * Every lab trains real models in the browser (WebGL when available, CPU otherwise).
 */
export type TF = typeof import("@tensorflow/tfjs");

let pending: Promise<TF> | null = null;

export function loadTf(): Promise<TF> {
  if (!pending) {
    pending = import("@tensorflow/tfjs").then(async (tf) => {
      try {
        await tf.setBackend("webgl");
      } catch {
        await tf.setBackend("cpu");
      }
      await tf.ready();
      return tf;
    });
  }
  return pending;
}

/** Deterministic random numbers, so datasets look the same on every visit. */
export function seeded(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Standard-normal sample from a uniform generator (Box–Muller). */
export function gauss(r: () => number) {
  const u = Math.max(1e-9, r());
  const v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));
