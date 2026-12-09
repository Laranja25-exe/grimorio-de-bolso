import type { SheetRollResult } from "@dnd/rules-engine";

/*
 * Dados em 3D desenhados em SVG (d4, d6, d8, d10, d12 e d20): só enfeite. O número já foi sorteado
 * pelo motor; o dado gira e para com a face desse número para a frente.
 */

export type V3 = [number, number, number];
type M3 = [V3, V3, V3];
export interface Face {
  v: number[];
  n: V3;
  num: number;
}
export interface Solid {
  V: V3[];
  faces: Face[];
  /** Escala para os dados terem tamanho parecido na tela. */
  scale: number;
}

const norm = (v: V3): V3 => {
  const l = Math.hypot(...v);
  return v.map((x) => x / l) as V3;
};
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Faces a partir das normais: os vértices mais longe na direção de cada normal, em volta dela. */
function solid(V: V3[], normals: V3[], scale: number, nums?: number[]): Solid {
  const faces: Face[] = normals.map((raw) => {
    const n = norm(raw);
    const best = Math.max(...V.map((p) => dot(p, n)));
    const idx = V.map((p, i) => [i, dot(p, n)] as const)
      .filter(([, d]) => best - d < 1e-6)
      .map(([i]) => i);
    // Ordena em volta da normal para o polígono não se cruzar.
    const c = idx.reduce<V3>((s, i) => [s[0] + V[i]![0], s[1] + V[i]![1], s[2] + V[i]![2]], [0, 0, 0]);
    const cc = c.map((x) => x / idx.length) as V3;
    const u = norm([V[idx[0]!]![0] - cc[0], V[idx[0]!]![1] - cc[1], V[idx[0]!]![2] - cc[2]]);
    const w = cross(n, u);
    idx.sort((a, b) => {
      const pa: V3 = [V[a]![0] - cc[0], V[a]![1] - cc[1], V[a]![2] - cc[2]];
      const pb: V3 = [V[b]![0] - cc[0], V[b]![1] - cc[1], V[b]![2] - cc[2]];
      return Math.atan2(dot(pa, w), dot(pa, u)) - Math.atan2(dot(pb, w), dot(pb, u));
    });
    return { v: idx, n, num: 0 };
  });
  // Numeração: faces opostas somam (lados + 1), como nos dados de verdade.
  const sides = faces.length;
  if (nums) faces.forEach((f, i) => (f.num = nums[i]!));
  else {
    let k = 1;
    for (const f of faces) {
      if (f.num) continue;
      const opp = faces.find((g) => !g.num && g !== f && dot(f.n, g.n) < -0.999);
      f.num = k;
      if (opp) opp.num = sides + 1 - k;
      k++;
    }
  }
  return { V, faces, scale };
}

const PHI = (1 + Math.sqrt(5)) / 2;
const signs = [1, -1];

const D4 = (() => {
  const V: V3[] = [
    [1, 1, 1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
  ];
  // Cada face mostra o número do vértice oposto (o d4 não tem face oposta).
  return solid(
    V,
    V.map((p) => p.map((x) => -x) as V3),
    0.78,
    [1, 2, 3, 4],
  );
})();
const D6 = solid(
  signs.flatMap((x) => signs.flatMap((y) => signs.map((z) => [x, y, z] as V3))),
  [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ],
  0.66,
);
const D8 = solid(
  [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ].map((p) => p.map((x) => x * 1.35) as V3),
  signs.flatMap((x) => signs.flatMap((y) => signs.map((z) => [x, y, z] as V3))),
  0.82,
);
const ICOSA_V: V3[] = [
  ...signs.flatMap((a) => signs.map((b) => [0, a * PHI, b] as V3)),
  ...signs.flatMap((a) => signs.map((b) => [a * PHI, b, 0] as V3)),
  ...signs.flatMap((a) => signs.map((b) => [a, 0, b * PHI] as V3)),
];
const DODECA_V: V3[] = [
  ...signs.flatMap((x) => signs.flatMap((y) => signs.map((z) => [x, y, z] as V3))),
  ...signs.flatMap((a) => signs.map((b) => [0, a / PHI, b * PHI] as V3)),
  ...signs.flatMap((a) => signs.map((b) => [a / PHI, b * PHI, 0] as V3)),
  ...signs.flatMap((a) => signs.map((b) => [a * PHI, 0, b / PHI] as V3)),
];
const D12 = solid(DODECA_V, ICOSA_V, 0.62);
const D20 = solid(ICOSA_V, DODECA_V, 0.6);
const D10 = (() => {
  // Trapezoedro pentagonal: anel de 10 vértices em zigue-zague e dois polos; a altura dos polos é
  // a que deixa cada face (pipa) plana.
  const a = 0.12;
  const c36 = Math.cos(Math.PI / 5);
  const h = (a * (1 + c36)) / (1 - c36);
  const ring: V3[] = Array.from({ length: 10 }, (_, i) => {
    const t = (i * Math.PI) / 5;
    return [Math.cos(t), Math.sin(t), i % 2 ? -a : a];
  });
  const V: V3[] = [...ring, [0, 0, h], [0, 0, -h]];
  const faces: Face[] = [];
  for (let k = 0; k < 5; k++) {
    const top = [10, 2 * k, 2 * k + 1, (2 * k + 2) % 10];
    const bot = [11, 2 * k + 1, (2 * k + 2) % 10, (2 * k + 3) % 10].reverse();
    for (const v of [top, bot]) {
      const p = v.map((i) => V[i]!);
      const n = norm(
        cross(
          [p[1]![0] - p[0]![0], p[1]![1] - p[0]![1], p[1]![2] - p[0]![2]],
          [p[2]![0] - p[0]![0], p[2]![1] - p[0]![1], p[2]![2] - p[0]![2]],
        ),
      );
      const center = p.reduce<V3>((s, q) => [s[0] + q[0], s[1] + q[1], s[2] + q[2]], [0, 0, 0]);
      faces.push({ v, n: dot(n, center) < 0 ? (n.map((x) => -x) as V3) : n, num: 0 });
    }
  }
  // 1–10: cada face de cima com a de baixo do outro lado somando 11.
  faces.forEach((f, i) => (f.num = i % 2 === 0 ? i / 2 + 1 : 10 - (i - 1) / 2));
  return { V: V.map((p) => p.map((x) => x * 1.25) as V3), faces, scale: 0.85 };
})();

export const SOLIDS: Record<number, Solid> = { 4: D4, 6: D6, 8: D8, 10: D10, 12: D12, 20: D20 };

const rot = (ax: V3, ang: number): M3 => {
  const c = Math.cos(ang),
    s = Math.sin(ang),
    u = 1 - c;
  const [x, y, z] = ax;
  return [
    [u * x * x + c, u * x * y - s * z, u * x * z + s * y],
    [u * x * y + s * z, u * y * y + c, u * y * z - s * x],
    [u * x * z - s * y, u * y * z + s * x, u * z * z + c],
  ];
};
const mul = (A: M3, B: M3): M3 =>
  A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j]! + r[1] * B[1][j]! + r[2] * B[2][j]!)) as M3;
const ap = (M: M3, v: V3): V3 => M.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) as V3;
const toFront = (nv: V3): M3 => {
  const c = nv[2];
  if (c > 0.9999)
    return [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
  if (c < -0.9999) return rot([1, 0, 0], Math.PI);
  const l = Math.hypot(nv[1], nv[0]);
  return rot([nv[1] / l, -nv[0] / l, 0], Math.acos(c));
};
const LIGHT = norm([-0.45, -0.6, 0.66]);

/** Giro de um dado (sorteado a partir da rolagem, para a animação não depender de outro acaso). */
export interface Spin {
  ax1: V3;
  ax2: V3;
  a1: number;
  a2: number;
  twist: number;
}
export function spinFor(seed: number): Spin {
  const rnd = (k: number) => {
    const x = Math.sin(seed + k * 233.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const u = (k: number): V3 => {
    const z = rnd(k) * 2 - 1,
      a = rnd(k + 1) * Math.PI * 2,
      r = Math.sqrt(1 - z * z);
    return [r * Math.cos(a), r * Math.sin(a), z];
  };
  return {
    ax1: u(1),
    ax2: u(3),
    a1: (5 + rnd(5) * 3) * Math.PI,
    a2: (2 + rnd(6) * 2) * Math.PI,
    twist: (rnd(7) - 0.5) * 0.7,
  };
}

export type DieLook = "bosque" | "arcano" | "forja" | "cripta" | "plain";
const COLORS: Record<DieLook, { base: [number, number, number]; spec: [number, number, number]; k: number }> =
  {
    bosque: { base: [150, 96, 52], spec: [255, 255, 255], k: 1 },
    arcano: { base: [86, 98, 210], spec: [190, 200, 255], k: 2.2 },
    forja: { base: [120, 112, 106], spec: [255, 200, 140], k: 2.6 },
    cripta: { base: [196, 186, 160], spec: [200, 255, 220], k: 1.6 },
    plain: { base: [70, 96, 160], spec: [220, 230, 255], k: 1.8 },
  };

/** Um dado: polígonos e números já projetados (t de 0 a 1: girando → parado). */
export function DieShape(props: {
  sides: number;
  value: number;
  spin: Spin;
  t: number;
  cx: number;
  cy: number;
  size: number;
  look: DieLook;
}) {
  const g = SOLIDS[props.sides] ?? SOLIDS[20]!;
  const e = 1 - Math.pow(1 - props.t, 3);
  const target = g.faces.find((f) => f.num === props.value) ?? g.faces[0]!;
  const s = props.spin;
  const Rm = mul(
    mul(rot(s.ax1, s.a1 * (1 - e)), rot(s.ax2, s.a2 * (1 - e))),
    mul(rot([0, 0, 1], s.twist), toFront(target.n)),
  );
  const S = props.size * g.scale;
  const col = COLORS[props.look];
  const visible = g.faces
    .map((f) => ({ f, nn: ap(Rm, f.n) }))
    .filter((x) => x.nn[2] > 0.005)
    .sort((a, b) => a.nn[2] - b.nn[2]);
  return (
    <g>
      {visible.map(({ f, nn }, i) => {
        const pts = f.v.map((vi) => ap(Rm, g.V[vi]!));
        const lam = Math.max(0, dot(nn, LIGHT));
        const sh = 0.32 + 0.82 * lam;
        const sp = Math.pow(lam, 18) * 0.2;
        const rgb = col.base.map((c, k) => Math.min(255, Math.round(c * sh + col.spec[k]! * sp * col.k)));
        const c3 = [0, 1, 2].map((a) => pts.reduce((sum, p) => sum + p[a]!, 0) / pts.length);
        return (
          <g key={i}>
            <path
              d={
                "M" +
                pts
                  .map((p) => `${(props.cx + p[0] * S).toFixed(1)} ${(props.cy + p[1] * S).toFixed(1)}`)
                  .join(" L") +
                " Z"
              }
              fill={`rgb(${rgb.join(",")})`}
              stroke="var(--tk-die-line, #2a1a10)"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            {nn[2] > 0.3 && (
              <text
                x={props.cx + c3[0]! * S}
                y={props.cy + c3[1]! * S}
                fontSize={props.size * (g.faces.length >= 12 ? 0.42 : 0.55) * Math.pow(nn[2], 0.7)}
                textAnchor="middle"
                dominantBaseline="central"
                className="num"
                fill="var(--tk-die-text, #fff1d6)"
                opacity={Math.min(1, (nn[2] - 0.3) * 2.5)}
                style={{ paintOrder: "stroke", stroke: "rgba(20,10,5,.8)", strokeWidth: 1.2 }}
              >
                {f.num === 6 || f.num === 9 ? `${f.num}.` : f.num}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Os dados de uma rolagem, para desenhar (d100 vira dois d10: dezena e unidade). Até `max`. */
export function diceOf(r: SheetRollResult, max = 6): Array<{ sides: number; value: number; kept: boolean }> {
  const out: Array<{ sides: number; value: number; kept: boolean }> = [];
  if (r.kind === "d20") {
    r.dice.forEach((v, i) => out.push({ sides: 20, value: v, kept: i === r.keptIndex }));
  } else {
    for (const term of r.terms) {
      const m = /d(\d+)/i.exec(term.text);
      if (!m) continue;
      const sides = Number(m[1]);
      for (const v of term.rolls) {
        if (sides === 100) {
          const tens = Math.floor((v % 100) / 10);
          out.push({ sides: 10, value: tens === 0 ? 10 : tens, kept: true });
          out.push({ sides: 10, value: v % 10 === 0 ? 10 : v % 10, kept: true });
        } else if (SOLIDS[sides]) out.push({ sides, value: v, kept: true });
      }
    }
  }
  return out.slice(0, max);
}
