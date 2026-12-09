import type { CharacterState } from "@dnd/rules-engine";

/**
 * Retrato vivo (guia de design §1.4): só aparência, calculado a partir do tempo.
 * As posições vêm de `state.portraitRig`, em frações (0–1) do quadrado central do retrato.
 */
export type PortraitRig = NonNullable<CharacterState["portraitRig"]>;

/** Estado do personagem que o retrato mostra. */
export type Vital = "ok" | "low" | "down" | "dead";

export const DEFAULT_RIG: PortraitRig = {
  eyes: [
    { x: 0.4, y: 0.42 },
    { x: 0.6, y: 0.42 },
  ],
  neck: { x: 0.5, y: 0.74 },
  skin: "#e8b89c",
  breath: 50,
  sway: 50,
  blink: "normal",
};

/** Intervalo entre piscadas, em ms (mínimo e variação). */
export const BLINK_GAP: Record<Exclude<PortraitRig["blink"], "off">, [number, number]> = {
  rare: [6000, 5000],
  normal: [3200, 3200],
  often: [1600, 1800],
};

const DEFAULT_EYE = { x: 0.5, y: 0.42 };

export interface Geometry {
  /** Cabeça: elipse (centro e raios) e o ponto de giro (pescoço). */
  head: { cx: number; cy: number; rx: number; ry: number };
  pivot: { x: number; y: number };
  /** Pálpebras: canto superior esquerdo, tamanho e inclinação (graus). */
  lids: { x: number; y: number; w: number; h: number; angle: number }[];
}

export function rigGeometry(rig: PortraitRig): Geometry {
  const e0 = rig.eyes[0] ?? DEFAULT_EYE;
  const e1 = rig.eyes[1] ?? DEFAULT_EYE;
  const [a, b] = e0.x <= e1.x ? [e0, e1] : [e1, e0];
  const d = Math.max(0.02, Math.hypot(b.x - a.x, b.y - a.y));
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const top = mid.y - 1.55 * d;
  const bottom = Math.max(rig.neck.y, mid.y + 0.5 * d);
  const w = 0.56 * d;
  const h = 0.42 * d;
  return {
    head: {
      cx: (mid.x + rig.neck.x) / 2,
      cy: (top + bottom) / 2,
      rx: 1.4 * d,
      ry: ((bottom - top) / 2) * 1.06,
    },
    pivot: rig.neck,
    // A pálpebra fechada cobre o olho inteiro: do alto da íris até um pouco abaixo do meio do olho.
    lids: [a, b].map((e) => ({ x: e.x - w / 2, y: e.y - h * 0.5, w, h, angle })),
  };
}

export interface Pose {
  /** Deslocamentos em fração do tamanho do retrato; giro em graus; pálpebra 0 (aberta) a 1. */
  bodyY: number;
  bodyScaleY: number;
  headY: number;
  sway: number;
  close: number;
}

/** Abertura da pálpebra numa piscada que começou em `at` (fecha em 70 ms, abre em 100 ms). */
export function lidAt(now: number, at: number): number {
  const d = now - at;
  if (d < 0 || d > 170) return 0;
  return d < 70 ? d / 70 : 1 - (d - 70) / 100;
}

/**
 * Pose no instante `now` (ms). Respira mais rápido com PV baixo, devagar e de olhos fechados
 * caído; morto fica imóvel. Com "reduzir animações" nada se move, mas os olhos fechados continuam.
 */
export function poseAt(
  now: number,
  rig: PortraitRig,
  vital: Vital,
  blinks: { at: number; second: number },
  reduce: boolean,
): Pose {
  const asleep = vital === "down" || vital === "dead";
  const closedForGood = asleep ? 1 : 0;
  if (reduce || vital === "dead") {
    return { bodyY: 0, bodyScaleY: 1, headY: asleep ? 0.01 : 0, sway: asleep ? 3 : 0, close: closedForGood };
  }
  const t = now / 1000;
  const rate = vital === "down" ? 0.45 : vital === "low" ? 1.7 : 1;
  const kb = rig.breath / 50;
  const ks = rig.sway / 50;
  const br = Math.sin(((t * Math.PI * 2) / 4.2) * rate) * 0.5 + 0.5;
  const sw = asleep ? 0 : Math.sin((t * Math.PI * 2) / 6.8) * 0.9 + Math.sin((t * Math.PI * 2) / 2.9) * 0.25;
  const blink =
    rig.blink === "off" ? 0 : Math.min(1, Math.max(lidAt(now, blinks.at), lidAt(now, blinks.second)));
  return {
    bodyY: -br * 0.0055 * kb,
    bodyScaleY: 1 + br * 0.012 * kb,
    headY: -br * 0.0075 * kb + (asleep ? 0.01 : 0),
    sway: sw * 1.1 * ks + (asleep ? 3 : 0),
    close: asleep ? 1 : blink,
  };
}

export function vitalOf(state: CharacterState, max: number, status: string): Vital {
  if (state.death.dead || status === "dead") return "dead";
  if (status === "dying" || status === "stable") return "down";
  const hp = state.hitPoints.current ?? max;
  if (hp <= 0) return "down";
  return hp <= max / 4 ? "low" : "ok";
}

export function reducedMotion(): boolean {
  if (typeof document === "undefined") return true;
  const m = document.documentElement.dataset.motion;
  if (m === "reduce") return true;
  if (m === "show") return false;
  return (
    typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Escurece ou clareia uma cor #rrggbb (f < 1 escurece). */
export function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) =>
    Math.round(Math.max(0, Math.min(255, f < 1 ? v * f : v + (255 - v) * (f - 1)))),
  );
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

type Rgb = [number, number, number];

const lum = (p: Rgb) => 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2];

/**
 * Cor de pele entre os pixels em volta dos olhos. Fica com os que parecem pele (vermelho > verde >
 * azul, nem escuros nem rosados demais), o que deixa de fora cabelo, cílios, sombra e fundo, e tira a
 * média do meio deles (por brilho), sem os extremos. Sem pixels de pele suficientes, usa o meio de
 * todos.
 */
export function pickSkin(pixels: Rgb[]): string | null {
  const skin = pixels.filter(([r, g, b]) => lum([r, g, b]) > 70 && r > g && g > b + 4 && r - b < 150);
  return middleColor(skin.length >= 8 ? skin : pixels);
}

/** Média do meio dos pixels (por brilho), sem os extremos: tira traços, cílios e brilhos. */
export function middleColor(pixels: Rgb[]): string | null {
  if (!pixels.length) return null;
  const pool = pixels.slice().sort((p, q) => lum(p) - lum(q));
  const from = Math.floor(pool.length * 0.3);
  const mid = pool.slice(from, Math.max(from + 1, Math.ceil(pool.length * 0.7)));
  const avg = [0, 1, 2].map((i) => mid.reduce((acc, p) => acc + p[i]!, 0) / mid.length);
  return `#${avg.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
}

/**
 * Conta-gotas: a cor no ponto (fx, fy, frações do quadrado do retrato) que o jogador tocou, pela
 * média do meio de um pedacinho em volta (um traço do desenho no meio não estraga a cor).
 */
export function colorAt(
  img: HTMLImageElement,
  square: { x: number; y: number; side: number },
  fx: number,
  fy: number,
): string | null {
  try {
    if (!img.naturalWidth || !img.naturalHeight) return null;
    const r = Math.max(2, square.side * 0.008);
    const N = 9;
    const canvas = document.createElement("canvas");
    canvas.width = N;
    canvas.height = N;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    const cx = square.x + fx * square.side;
    const cy = square.y + fy * square.side;
    ctx.drawImage(img, cx - r, cy - r, 2 * r, 2 * r, 0, 0, N, N);
    const data = ctx.getImageData(0, 0, N, N).data;
    const out: Rgb[] = [];
    for (let i = 0; i < N * N; i++) out.push([data[i * 4] ?? 0, data[i * 4 + 1] ?? 0, data[i * 4 + 2] ?? 0]);
    return middleColor(out);
  } catch {
    return null;
  }
}

/**
 * Cor da pálpebra tirada da imagem: pele acima dos olhos, abaixo deles (bochechas) e entre eles,
 * lida no quadrado do retrato (o enquadramento, ou o quadrado central sem ele).
 */
export function sampleSkin(
  img: HTMLImageElement,
  rig: PortraitRig,
  square?: { x: number; y: number; side: number },
): string | null {
  try {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) return null;
    const sq = square ?? { x: (w - Math.min(w, h)) / 2, y: (h - Math.min(w, h)) / 2, side: Math.min(w, h) };
    const g = rigGeometry(rig);
    const [a, b] = g.lids;
    if (!a || !b) return null;
    // Recorte em volta dos olhos, com boa resolução mesmo se o rosto for pequeno na imagem.
    const left = Math.min(a.x, b.x) - a.w;
    const top = Math.min(a.y, b.y) - a.h * 2;
    const span = Math.max(b.x + b.w - left + a.w, a.h * 6);
    const N = 96;
    const canvas = document.createElement("canvas");
    canvas.width = N;
    canvas.height = N;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(
      img,
      sq.x + left * sq.side,
      sq.y + top * sq.side,
      span * sq.side,
      span * sq.side,
      0,
      0,
      N,
      N,
    );
    const data = ctx.getImageData(0, 0, N, N).data;
    const at = (fx: number, fy: number): Rgb | null => {
      const x = Math.round(((fx - left) / span) * N);
      const y = Math.round(((fy - top) / span) * N);
      if (x < 0 || y < 0 || x >= N || y >= N) return null;
      const i = (y * N + x) * 4;
      return [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0];
    };
    const out: Rgb[] = [];
    const zone = (x0: number, y0: number, x1: number, y1: number) => {
      for (let k = 0; k <= 6; k++)
        for (let j = 0; j <= 6; j++) {
          const p = at(x0 + ((x1 - x0) * j) / 6, y0 + ((y1 - y0) * k) / 6);
          if (p) out.push(p);
        }
    };
    for (const lid of [a, b]) {
      zone(lid.x + lid.w * 0.2, lid.y - lid.h * 0.5, lid.x + lid.w * 0.8, lid.y); // acima do olho
      zone(lid.x + lid.w * 0.2, lid.y + lid.h * 1.6, lid.x + lid.w * 0.8, lid.y + lid.h * 2.4); // bochecha
    }
    zone(a.x + a.w, Math.min(a.y, b.y), b.x, Math.max(a.y, b.y) + a.h); // entre os olhos
    return pickSkin(out);
  } catch {
    return null; // imagem "suja" para o canvas ou sem suporte: fica a cor escolhida à mão
  }
}
