"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { PAD, clearPad, drawRandomShape, padToPixels, type ShapeClass } from "./shapes";

export interface DrawPadHandle {
  pixels: () => Float32Array;
  clear: () => void;
  generate: (kind: ShapeClass) => void;
  canvas: () => HTMLCanvasElement | null;
}

/** A 196px black canvas you draw on with a thick white marker (mouse, pen or touch). */
export const DrawPad = forwardRef<DrawPadHandle, { onStroke?: () => void; className?: string }>(function DrawPad({ onStroke, className = "" }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<[number, number] | null>(null);

  const ctx = () => canvas.current?.getContext("2d", { willReadFrequently: true }) ?? null;

  useEffect(() => {
    const c = ctx();
    if (c) clearPad(c);
  }, []);

  useImperativeHandle(ref, () => ({
    pixels: () => padToPixels(canvas.current!),
    clear: () => {
      const c = ctx();
      if (c) clearPad(c);
    },
    generate: (kind) => {
      const c = ctx();
      if (c) drawRandomShape(c, kind);
    },
    canvas: () => canvas.current,
  }));

  const pos = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * PAD, ((e.clientY - r.top) / r.height) * PAD];
  };

  const line = (a: [number, number], b: [number, number]) => {
    const c = ctx();
    if (!c) return;
    c.strokeStyle = "#fff";
    c.lineWidth = 14;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(b[0], b[1]);
    c.stroke();
  };

  return (
    <canvas
      ref={canvas}
      width={PAD}
      height={PAD}
      aria-label="Drawing pad"
      className={`aspect-square w-full cursor-crosshair touch-none rounded-lg ring-1 ring-line ${className}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drawing.current = true;
        const p = pos(e);
        last.current = p;
        line(p, p);
      }}
      onPointerMove={(e) => {
        if (!drawing.current || !last.current) return;
        const p = pos(e);
        line(last.current, p);
        last.current = p;
      }}
      onPointerUp={() => {
        if (drawing.current) onStroke?.();
        drawing.current = false;
        last.current = null;
      }}
      onPointerCancel={() => {
        drawing.current = false;
        last.current = null;
      }}
    />
  );
});
