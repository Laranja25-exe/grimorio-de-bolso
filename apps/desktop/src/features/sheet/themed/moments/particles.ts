import type { SheetPack } from "../../../../app/layout";

/**
 * Partículas dos momentos animados (guia de design §1.3), por pacote: folhas no Bosque, estrelas no
 * Arcano, faíscas na Forja, chamas-fantasma na Cripta. "up" = momentos bons (crítico, cura, estável,
 * reviver, subir de nível); "down" = ruins (falha crítica, morte). Só desenho: nenhum efeito decide
 * resultado — o dado já foi sorteado quando o momento começa.
 */
export type Shape = "leaf" | "star" | "spark" | "wisp" | "drop" | "flake";

export interface Look {
  shape: Shape;
  colors: string[];
}

export const PACK_PARTICLES: Record<SheetPack, { up: Look; down: Look; dead: Look }> = {
  bosque: {
    up: { shape: "leaf", colors: ["#8fbf6a", "#c8f5a0", "#f0d27a", "#7fb05a"] },
    down: { shape: "leaf", colors: ["#8a6a3a", "#a5743a", "#6b4a2b", "#c46a5a"] },
    dead: { shape: "leaf", colors: ["#7a6a55", "#8f8170", "#5f5446"] },
  },
  arcano: {
    up: { shape: "star", colors: ["#f0d27a", "#fff2c4", "#dfe6ff", "#8fa8ff"] },
    down: { shape: "star", colors: ["#c45a6a", "#8a4a7a", "#ff9aa6"] },
    dead: { shape: "star", colors: ["#9aa0b4", "#6e7488", "#c8ccd8"] },
  },
  forja: {
    up: { shape: "spark", colors: ["#ffd27a", "#ff9a4a", "#fff0c0", "#ffb35c"] },
    down: { shape: "spark", colors: ["#c0461c", "#8a2a14", "#ff6a3a"] },
    dead: { shape: "flake", colors: ["#8a827b", "#6a625b", "#a8a19a"] },
  },
  cripta: {
    up: { shape: "wisp", colors: ["#7fe0a0", "#c8ffd8", "#4fb07a"] },
    down: { shape: "drop", colors: ["#b03040", "#8c1c2c", "#d8485a"] },
    dead: { shape: "wisp", colors: ["#9aa89e", "#6f7d73", "#c0cbc3"] },
  },
};

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  age: number;
  life: number;
  color: string;
  shape: Shape;
  gravity: number;
  drag: number;
}

/** Gerador simples e determinístico por chamada (as partículas não precisam de sorteio "bom"). */
export function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const pick = <T>(r: () => number, list: T[]): T => list[Math.floor(r() * list.length)]!;

/** Estouro a partir de um ponto (crítico, subir de nível, reviver). */
export function burst(look: Look, x: number, y: number, n: number, r: () => number, speed = 9): Particle[] {
  return Array.from({ length: n }, () => {
    const a = r() * Math.PI * 2;
    const v = speed * (0.35 + r() * 0.8);
    return particle(look, r, {
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - speed * 0.35,
      gravity: look.shape === "wisp" ? -0.04 : 0.16,
      drag: 0.965,
      life: 70 + r() * 60,
    });
  });
}

/** Chuva caindo do alto (falha crítica, morte). */
export function rain(look: Look, width: number, n: number, r: () => number, slow = false): Particle[] {
  return Array.from({ length: n }, () =>
    particle(look, r, {
      x: r() * width,
      y: -20 - r() * 120,
      vx: (r() - 0.5) * (slow ? 0.6 : 1.6),
      vy: (slow ? 0.5 : 1.5) + r() * (slow ? 0.8 : 2.2),
      gravity: look.shape === "wisp" ? 0 : slow ? 0.004 : 0.03,
      drag: 0.995,
      life: slow ? 420 + r() * 200 : 150 + r() * 80,
    }),
  );
}

/** Subindo de uma área (cura, estável). */
export function rise(look: Look, x: number, y: number, w: number, n: number, r: () => number): Particle[] {
  return Array.from({ length: n }, () =>
    particle(look, r, {
      x: x + (r() - 0.5) * w,
      y: y + (r() - 0.5) * 20,
      vx: (r() - 0.5) * 0.9,
      vy: -1.2 - r() * 2.2,
      gravity: look.shape === "spark" ? 0.02 : -0.01,
      drag: 0.99,
      life: 70 + r() * 60,
    }),
  );
}

function particle(
  look: Look,
  r: () => number,
  p: Pick<Particle, "x" | "y" | "vx" | "vy" | "gravity" | "drag" | "life">,
): Particle {
  const spark = look.shape === "spark";
  return {
    ...p,
    rot: r() * Math.PI * 2,
    vr: (r() - 0.5) * (spark ? 0 : 0.2),
    size: (spark ? 2 : look.shape === "flake" ? 2.5 : 6) + r() * (spark ? 1.5 : 6),
    age: 0,
    color: pick(r, look.colors),
    shape: look.shape,
  };
}

/** Um passo da simulação (~60 por segundo). Devolve as partículas ainda vivas. */
export function step(list: Particle[], height: number): Particle[] {
  const out: Particle[] = [];
  for (const p of list) {
    p.vx *= p.drag;
    p.vy = p.vy * p.drag + p.gravity;
    // Folhas e estrelas balançam ao cair.
    if (p.shape === "leaf" || p.shape === "star" || p.shape === "flake")
      p.vx += Math.sin(p.age / 14 + p.rot) * 0.04;
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vr;
    p.age += 1;
    if (p.age < p.life && p.y < height + 40 && p.y > -200) out.push(p);
  }
  return out;
}

/** Transparência: entra rápido, some no fim da vida. */
export const alphaOf = (p: Particle) => Math.min(1, p.age / 6) * Math.min(1, (p.life - p.age) / 30);

export function draw(ctx: CanvasRenderingContext2D, p: Particle) {
  const a = alphaOf(p);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(p.x, p.y);
  const s = p.size;
  switch (p.shape) {
    case "leaf": {
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(s * 0.8, 0, 0, s);
      ctx.quadraticCurveTo(-s * 0.8, 0, 0, -s);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.25)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.8);
      ctx.lineTo(0, s * 0.8);
      ctx.stroke();
      break;
    }
    case "star": {
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      const w = s * 0.28;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(w, -w);
      ctx.lineTo(s, 0);
      ctx.lineTo(w, w);
      ctx.lineTo(0, s);
      ctx.lineTo(-w, w);
      ctx.lineTo(-s, 0);
      ctx.lineTo(-w, -w);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "spark": {
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = p.color;
      ctx.lineCap = "round";
      ctx.lineWidth = s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-p.vx * 2.2, -p.vy * 2.2);
      ctx.stroke();
      break;
    }
    case "wisp": {
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s);
      g.addColorStop(0, p.color);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.8);
      ctx.bezierCurveTo(s * 0.9, -s * 0.6, s, s * 0.6, 0, s);
      ctx.bezierCurveTo(-s, s * 0.6, -s * 0.9, -s * 0.6, 0, -s * 1.8);
      ctx.fill();
      break;
    }
    case "drop": {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * 0.6, -s * 0.1, s * 0.6, s * 0.7, 0, s * 0.7);
      ctx.bezierCurveTo(-s * 0.6, s * 0.7, -s * 0.6, -s * 0.1, 0, -s);
      ctx.fill();
      break;
    }
    case "flake": {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}
