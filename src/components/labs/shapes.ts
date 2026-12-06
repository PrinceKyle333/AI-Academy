/** Drawing + pixel helpers for the Vision Bench. Images are 28×28 grayscale, like the classic MNIST digits. */

export const PAD = 196; // drawing canvas size (7× the model input)
export const IMG = 28;

export type ShapeClass = "circle" | "square" | "triangle";
export const SHAPE_CLASSES: ShapeClass[] = ["circle", "square", "triangle"];
export const SHAPE_LABEL: Record<ShapeClass, string> = { circle: "Circle", square: "Square", triangle: "Triangle" };
export const SHAPE_COLOR: Record<ShapeClass, string> = { circle: "#5ef2ff", square: "#ff6fb5", triangle: "#ffc857" };

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function clearPad(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, PAD, PAD);
}

/** Draws a slightly wobbly, randomly placed shape in "marker" style, like a person would. */
export function drawRandomShape(ctx: CanvasRenderingContext2D, kind: ShapeClass) {
  clearPad(ctx);
  const r = rand(34, 66);
  const cx = rand(r + 14, PAD - r - 14);
  const cy = rand(r + 14, PAD - r - 14);
  const rot = rand(0, Math.PI * 2);
  const wob = () => rand(-r * 0.08, r * 0.08);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = rand(10, 16);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  if (kind === "circle") {
    const sx = rand(0.85, 1.15);
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const x = cx + Math.cos(a) * r * sx + wob() * 0.4;
      const y = cy + Math.sin(a) * r / sx + wob() * 0.4;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  } else {
    const n = kind === "square" ? 4 : 3;
    const pts = Array.from({ length: n }, (_, i) => {
      const a = rot + (i / n) * Math.PI * 2;
      return [cx + Math.cos(a) * r + wob(), cy + Math.sin(a) * r + wob()];
    });
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
  }
  ctx.stroke();
}

let scratch: HTMLCanvasElement | null = null;

/**
 * Turns the 196px pad into the 28×28 brightness grid the model sees. Like the classic MNIST digits,
 * the drawing is first cropped to its ink and scaled to fit a centered 20×20 box, so the model
 * learns the shape itself rather than where (or how big) it was drawn.
 */
export function padToPixels(src: HTMLCanvasElement): Float32Array {
  scratch ??= Object.assign(document.createElement("canvas"), { width: IMG, height: IMG });
  const c = scratch.getContext("2d", { willReadFrequently: true })!;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  c.fillStyle = "#000";
  c.fillRect(0, 0, IMG, IMG);

  const ink = src.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, src.width, src.height).data;
  let x0 = src.width, y0 = src.height, x1 = -1, y1 = -1;
  for (let y = 0; y < src.height; y++) {
    for (let x = 0; x < src.width; x++) {
      if (ink[(y * src.width + x) * 4] > 40) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 >= x0) {
    const bw = x1 - x0 + 1;
    const bh = y1 - y0 + 1;
    const k = 20 / Math.max(bw, bh);
    const dw = bw * k;
    const dh = bh * k;
    c.drawImage(src, x0, y0, bw, bh, (IMG - dw) / 2, (IMG - dh) / 2, dw, dh);
  }
  const data = c.getImageData(0, 0, IMG, IMG).data;
  const out = new Float32Array(IMG * IMG);
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4] / 255;
  return out;
}

/** Renders 28×28 pixels into a small data URL thumbnail (what the model actually "sees"). */
export function pixelsToUrl(px: Float32Array, tint = "#e8ecff"): string {
  const c = Object.assign(document.createElement("canvas"), { width: IMG, height: IMG });
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(IMG, IMG);
  const r = parseInt(tint.slice(1, 3), 16);
  const g = parseInt(tint.slice(3, 5), 16);
  const b = parseInt(tint.slice(5, 7), 16);
  for (let i = 0; i < px.length; i++) {
    img.data[i * 4] = r * px[i] + 10 * (1 - px[i]);
    img.data[i * 4 + 1] = g * px[i] + 15 * (1 - px[i]);
    img.data[i * 4 + 2] = b * px[i] + 44 * (1 - px[i]);
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

export const isBlank = (px: Float32Array) => px.reduce((a, v) => a + v, 0) < 4;

/**
 * Data augmentation: makes an extra training copy that is still the same shape (mirrored, flipped or
 * transposed and nudged a few pixels). Circles, squares and triangles keep their class under all of these,
 * so the model learns "what a triangle is" instead of memorising where each one was drawn.
 */
export function augment(px: Float32Array): Float32Array[] {
  const at = (src: Float32Array, x: number, y: number) => (x < 0 || y < 0 || x >= IMG || y >= IMG ? 0 : src[y * IMG + x]);
  const make = (f: (x: number, y: number) => number) => {
    const out = new Float32Array(IMG * IMG);
    for (let y = 0; y < IMG; y++) for (let x = 0; x < IMG; x++) out[y * IMG + x] = f(x, y);
    return out;
  };
  const shift = () => Math.round(rand(-2, 2));
  const views: ((x: number, y: number) => [number, number])[] = [
    (x, y) => [IMG - 1 - x, y], // mirror
    (x, y) => [x, IMG - 1 - y], // flip
    (x, y) => [y, x], // transpose
  ];
  // One random view per image: doubles the data without making training crawl.
  const v = views[Math.floor(Math.random() * views.length)];
  return [v].map((v) => {
    const dx = shift();
    const dy = shift();
    return make((x, y) => {
      const [sx, sy] = v(x - dx, y - dy);
      return at(px, sx, sy);
    });
  });
}
