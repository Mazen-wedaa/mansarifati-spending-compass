/** Browser-only OCR: canvas preprocessing + tesseract.js (ara+eng), one reused worker. */
import type { Worker } from "tesseract.js";

let workerPromise: Promise<Worker> | null = null;
let progressCb: ((p: number) => void) | undefined;

function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = import("tesseract.js").then(({ createWorker }) =>
      createWorker("ara+eng", 1, {
        logger: (m: { status: string; progress: number }) => {
          if (!progressCb) return;
          // loading phases count for the first 30%, recognition for the rest
          if (m.status === "recognizing text") progressCb(0.3 + m.progress * 0.7);
          else progressCb(Math.min(0.3, m.progress * 0.3));
        },
      }),
    );
    workerPromise.catch(() => {
      workerPromise = null;
    });
  }
  return workerPromise;
}

async function loadImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function otsu(gray: Uint8ClampedArray): number {
  const hist = new Array<number>(256).fill(0);
  for (const g of gray) hist[g] = (hist[g] ?? 0) + 1;
  const total = gray.length;
  let sumAll = 0;
  for (let i = 0; i < 256; i++) sumAll += i * (hist[i] ?? 0);
  let sumB = 0, wB = 0, best = 0, thr = 128;
  for (let i = 0; i < 256; i++) {
    wB += hist[i] ?? 0;
    if (!wB) continue;
    const wF = total - wB;
    if (!wF) break;
    sumB += i * (hist[i] ?? 0);
    const mB = sumB / wB, mF = (sumAll - sumB) / wF;
    const between = wB * wF * (mB - mF) ** 2;
    if (between > best) { best = between; thr = i; }
  }
  return thr;
}

/** Returns a canvas with black text on white, table borders removed. */
export function preprocess(img: HTMLImageElement): HTMLCanvasElement {
  const scale = img.naturalWidth < 1000 ? 1000 / img.naturalWidth : 1;
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0; i < w * h; i++) {
    gray[i] = 0.299 * px[i * 4]! + 0.587 * px[i * 4 + 1]! + 0.114 * px[i * 4 + 2]!;
  }
  const thr = otsu(gray);
  // ink = 1 for text pixels. Bankak receipts are light text on a green gradient:
  // if most pixels are dark, the bright ones are the text (invert).
  let bright = 0;
  for (const g of gray) if (g > thr) bright++;
  const textIsBright = bright < gray.length / 2;
  const ink = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) ink[i] = (gray[i]! > thr) === textIsBright ? 1 : 0;

  // remove long horizontal / vertical runs (cell borders)
  const hMax = w * 0.5, vMax = w * 0.08;
  for (let y = 0; y < h; y++) {
    let s = -1;
    for (let x = 0; x <= w; x++) {
      const on = x < w && ink[y * w + x] === 1;
      if (on && s < 0) s = x;
      if (!on && s >= 0) {
        if (x - s > hMax) for (let k = s; k < x; k++) ink[y * w + k] = 0;
        s = -1;
      }
    }
  }
  for (let x = 0; x < w; x++) {
    let s = -1;
    for (let y = 0; y <= h; y++) {
      const on = y < h && ink[y * w + x] === 1;
      if (on && s < 0) s = y;
      if (!on && s >= 0) {
        if (y - s > vMax) for (let k = s; k < y; k++) ink[k * w + x] = 0;
        s = -1;
      }
    }
  }
  for (let i = 0; i < w * h; i++) {
    const v = ink[i] ? 0 : 255;
    px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v;
    px[i * 4 + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

interface Word { text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }

/** Keep words in the left 62% (value column), rebuild lines by y position. */
export function wordsToLines(words: Word[], width: number): string[] {
  const kept = words
    .filter((wd) => wd.text.trim() && (wd.bbox.x0 + wd.bbox.x1) / 2 <= width * 0.62)
    .map((wd) => ({ ...wd, yc: (wd.bbox.y0 + wd.bbox.y1) / 2, hgt: wd.bbox.y1 - wd.bbox.y0 }))
    .sort((a, b) => a.yc - b.yc);
  const lines: (typeof kept)[] = [];
  for (const wd of kept) {
    const last = lines[lines.length - 1];
    const ref = last?.[0];
    if (last && ref && Math.abs(wd.yc - ref.yc) < Math.max(ref.hgt, wd.hgt) * 0.6) last.push(wd);
    else lines.push([wd]);
  }
  return lines.map((ln) => {
    const arabic = ln.filter((wd) => /[\u0600-\u06FF]/.test(wd.text)).length > ln.length / 2;
    ln.sort((a, b) => (arabic ? b.bbox.x0 - a.bbox.x0 : a.bbox.x0 - b.bbox.x0));
    return ln.map((wd) => wd.text.trim()).join(" ");
  });
}

export async function ocrReceiptLines(file: File, onProgress?: (p: number) => void): Promise<string[]> {
  progressCb = onProgress;
  try {
    onProgress?.(0);
    const [img, worker] = await Promise.all([loadImage(file), getWorker()]);
    const canvas = preprocess(img);
    const { data } = await worker.recognize(canvas);
    onProgress?.(1);
    const words = ((data as unknown as { words?: Word[] }).words ?? []) as Word[];
    return wordsToLines(words, canvas.width);
  } finally {
    progressCb = undefined;
  }
}
