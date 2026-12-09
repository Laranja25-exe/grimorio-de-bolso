/**
 * Brasão da ficha temática, no padrão da prancha "Brasão e sua evolução" (canvas):
 * escudo com borda de metal, campo com padrão losangulado e a carga da classe desenhada
 * como peça de metal (corpo, nervuras escuras e um reflexo).
 *
 * - Níveis antes da subclasse: só a carga da classe, grande.
 * - Com subclasse: ganha o chefe (faixa de cima) com três estrelas; no Círculo da Lua, a lua
 *   com estrelas, como no protótipo.
 * - Multiclasse: o escudo se parte ao meio; a classe de maior nível fica à esquerda (lado de
 *   honra) e a segunda à direita.
 */
import { useId } from "react";

type Charge = { body: string; detail?: string; light?: string; sw?: number; dw?: number; evenodd?: boolean };

/** Raios de um sol: triângulos em volta do centro. */
function sunRays(n: number, inner: number, outer: number, half: number): string {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n - Math.PI / 2;
    const p = (r: number, da: number) =>
      `${(Math.cos(a + da) * r).toFixed(2)} ${(Math.sin(a + da) * r).toFixed(2)}`;
    d += `M${p(inner, -half)} L${p(outer, 0)} L${p(inner, half)} Z `;
  }
  return d;
}

/** Estrela de cinco pontas (molete). */
function mullet(cx: number, cy: number, r: number): string {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rr = i % 2 ? r * 0.42 : r;
    d += `${i ? "L" : "M"}${(cx + Math.cos(a) * rr).toFixed(2)} ${(cy + Math.sin(a) * rr).toFixed(2)} `;
  }
  return d + "Z";
}

const CHARGES: Record<string, Charge> = {
  // Druida: carvalho (igual ao protótipo)
  druid: {
    body: "M0 -21 C4 -18 7 -16 6 -12 C10 -13 13 -10 10 -6 C14 -6 15 -2 11 0 C15 1 15 5 11 6 C13 10 10 13 6 11 C6 15 3 17 1 16 L1.4 23 L-1.4 23 L-1 16 C-3 17 -6 15 -6 11 C-10 13 -13 10 -11 6 C-15 5 -15 1 -11 0 C-15 -2 -14 -6 -10 -6 C-13 -10 -10 -13 -6 -12 C-7 -16 -4 -18 0 -21 Z",
    detail: "M0 -16 V19 M0 -8 L5 -11 M0 -8 L-5 -11 M0 -1 L7 -3 M0 -1 L-7 -3 M0 6 L6 5 M0 6 L-6 5",
    light: "M-3 -15 C-6 -12 -7 -9 -6 -6",
  },
  // Paladino: espada erguida (protótipo)
  paladin: {
    body: "M-2.4 -24 L0 -29 L2.4 -24 V7 H-2.4 Z M-11 7 C-7 5 7 5 11 7 C9 10 -9 10 -11 7 Z M-1.7 10 H1.7 V20 H-1.7 Z M0 20 A3 3 0 1 1 -0.01 20 Z",
    detail: "M0 -23 V5 M-1.7 13 H1.7 M-1.7 16 H1.7",
    light: "M-1.2 -22 V4",
    dw: 0.6,
  },
  // Guerreiro: espadas cruzadas (protótipo)
  fighter: {
    body: "M-17 -19 L-14 -21 L9 6 L6 8 Z M-4 8 L8 -4 L11 -1 L-1 11 Z M8 7 L13 12 L11 14 L6 9 Z M17 -19 L14 -21 L-9 6 L-6 8 Z M4 8 L-8 -4 L-11 -1 L1 11 Z M-8 7 L-13 12 L-11 14 L-6 9 Z",
    detail: "M-15 -19 L7 7 M15 -19 L-7 7",
    dw: 0.6,
  },
  // Bárbaro: machado de duas lâminas
  barbarian: {
    body: "M-1.8 -15 L0 -25 L1.8 -15 V23 C1.8 25 -1.8 25 -1.8 23 Z M-1.8 -14 C-6 -15 -10 -18 -14 -22 C-19 -14 -19 -2 -14 5 C-10 1 -6 -2 -1.8 -3 Z M1.8 -14 C6 -15 10 -18 14 -22 C19 -14 19 -2 14 5 C10 1 6 -2 1.8 -3 Z",
    detail:
      "M-14 -18 C-16.5 -11 -16.5 -3 -13.5 2 M14 -18 C16.5 -11 16.5 -3 13.5 2 M-1.8 8 H1.8 M-1.8 12 H1.8 M-1.8 16 H1.8",
    light: "M-12 -16 C-9 -15 -6 -14 -4 -13 M0.6 -20 V20",
    dw: 0.7,
  },
  // Bardo: lira
  bard: {
    body: "M-3 17 C-13 13 -16 3 -14 -6 C-13 -12 -15 -17 -19 -21 C-11 -22 -8 -15 -9 -7 C-10 1 -8 9 -1 13 Z M3 17 C13 13 16 3 14 -6 C13 -12 15 -17 19 -21 C11 -22 8 -15 9 -7 C10 1 8 9 1 13 Z M-13 -9 H13 V-5.6 H-13 Z M-9 13 H9 C9 17 7 20 0 20 C-7 20 -9 17 -9 13 Z",
    detail: "M-5 -5.6 V13 M0 -5.6 V13 M5 -5.6 V13 M-7 16.5 H7",
    light: "M-15 -4 C-15 3 -13 8 -9 11",
    dw: 0.7,
  },
  // Clérigo: sol em esplendor
  cleric: {
    body: sunRays(12, 10.5, 23, 0.2) + "M0 -10 A10 10 0 1 1 -0.01 -10 Z",
    detail: "M0 -6.5 A6.5 6.5 0 1 1 -0.01 -6.5",
    light: "M-6 -6 A8.5 8.5 0 0 1 3 -8",
    sw: 0.8,
    dw: 0.7,
  },
  // Monge: flor de lótus
  monk: {
    body: "M0 -21 C7 -13 7 -1 0 9 C-7 -1 -7 -13 0 -21 Z M-1 9 C-5 -1 -13 -7 -21 -6 C-20 4 -11 10 -1 9 Z M1 9 C5 -1 13 -7 21 -6 C20 4 11 10 1 9 Z M-17 11 C-8 15 8 15 17 11 C13 19 -13 19 -17 11 Z",
    detail: "M0 -15 V5 M-5 2 C-9 -1 -13 -3 -17 -4 M5 2 C9 -1 13 -3 17 -4 M-10 14.5 H10",
    light: "M-2 -16 C-4 -12 -4 -6 -3 -2",
    dw: 0.7,
  },
  // Guardião: arco com flecha
  ranger: {
    body: "M-8 -23 C11 -14 11 14 -8 23 L-6.4 20 C7 12 7 -12 -6.4 -20 Z M-19 -1 H11 V1 H-19 Z M21 0 L11 -5.5 L13 0 L11 5.5 Z M-17 -1 L-23 -7 L-15 -1 Z M-17 1 L-23 7 L-15 1 Z",
    detail: "M-7.2 -21 V21",
    light: "M-3 -17 C3 -10 4 -4 4 0",
    dw: 0.6,
  },
  // Ladino: máscara de ladrão sobre a adaga
  rogue: {
    body: "M-2.6 2 H2.6 L0.5 24 H-0.5 Z M-23 -6 C-17 -14 -7 -12 0 -8 C7 -12 17 -14 23 -6 C21 5 12 9 4 5 C2 4 -2 4 -4 5 C-12 9 -21 5 -23 -6 Z M-15 -4 C-12 -8 -8 -7 -5.5 -3 C-8.5 -1 -12.5 -1 -15 -4 Z M15 -4 C12 -8 8 -7 5.5 -3 C8.5 -1 12.5 -1 15 -4 Z M-1.6 -12 V-21 H1.6 V-12 Z M0 -26.5 A3 3 0 1 1 -0.01 -26.5 Z",
    evenodd: true,
    detail: "M0 8 V21 M-20 -6 C-22 -10 -24 -11 -26 -10 M20 -6 C22 -10 24 -11 26 -10",
    light: "M-19 -7 C-15 -11 -9 -11 -4 -8",
    dw: 0.7,
  },
  // Feiticeiro: chama
  sorcerer: {
    body: "M0 -24 C10 -13 15 -3 11 8 C9 15 5 20 0 21 C-5 20 -9 15 -11 8 C-14 -1 -9 -9 -4 -15 C-4 -8 -1 -4 2 -6 C5 -11 3 -18 0 -24 Z",
    detail: "M0 18 C-5 15 -6 9 -4 4 C-3 7 -1 8 0 6 C2 2 1 -2 -1 -5 C5 -1 7 6 4 12 C3 15 2 17 0 18",
    light: "M-8 4 C-9 -1 -7 -6 -4 -10",
    dw: 0.7,
  },
  // Bruxo: olho com raios
  warlock: {
    body: "M-22 2 C-12 -11 12 -11 22 2 C12 15 -12 15 -22 2 Z M-15 2 C-8 9 8 9 15 2 C8 -5 -8 -5 -15 2 Z M0 -4 A6 6 0 1 1 -0.01 -4 Z M-1.6 -12 L0 -21 L1.6 -12 Z M-8 -10.5 L-12 -18.5 L-5.6 -11.5 Z M8 -10.5 L12 -18.5 L5.6 -11.5 Z",
    detail: "M0 -1 V5",
    light: "M-16 0 C-10 -6 -4 -8 2 -8",
    dw: 1.4,
  },
  // Mago: livro aberto com estrela
  wizard: {
    body:
      "M-21 4 C-13 0 -5 1 -0.6 6 V23 C-5 19 -13 18 -21 21 Z M21 4 C13 0 5 1 0.6 6 V23 C5 19 13 18 21 21 Z " +
      mullet(0, -11, 11),
    detail:
      "M-17 8.5 C-12 7 -7 7.5 -3.5 10 M-17 13 C-12 11.5 -7 12 -3.5 14.5 M17 8.5 C12 7 7 7.5 3.5 10 M17 13 C12 11.5 7 12 3.5 14.5",
    light: "M-2 -16 L-1 -10",
    dw: 0.6,
  },
};

const FIELDS: Record<string, string> = {
  barbarian: "#8a1f1a", // goles
  bard: "#4f2468", // púrpura
  cleric: "#1f3c7a", // blau
  druid: "#24552f", // sinople
  fighter: "#6a1a2a", // sanguíneo
  monk: "#1f4a4a",
  paladin: "#1f3c7a",
  ranger: "#24552f",
  rogue: "#1d1b1a", // sable
  sorcerer: "#8a1f1a",
  warlock: "#4f2468",
  wizard: "#1f3c7a",
};

const MOON =
  "M5 -13.08 A14 14 0 1 0 5 13.08 A14 14 0 0 1 5 -13.08 Z M12 -10 L13 -7 L16 -6 L13 -5 L12 -2 L11 -5 L8 -6 L11 -7 Z M15 6 L15.8 8 L18 8.8 L15.8 9.6 L15 12 L14.2 9.6 L12 8.8 L14.2 8 Z";

const SHIELD = "M6 6 H94 V56 C94 92 72 110 50 120 C28 110 6 92 6 56 Z";

export type CrestClass = { classId: string; level: number; subclassId?: string | null | undefined };

/** Classes do brasão, da de maior nível para a menor (empate: a ordem da ficha). */
export function crestClasses<T extends { level: number }>(classes: readonly T[]): T[] {
  return [...classes].sort((a, b) => b.level - a.level);
}

/** A classe principal do brasão (a de maior nível). */
export function crestClass(classes: readonly { classId: string; level: number }[]): string | undefined {
  return crestClasses(classes)[0]?.classId;
}

function ChargeG(props: { c: Charge; tf: string; metal: string }) {
  const { c } = props;
  return (
    <g transform={props.tf}>
      <path
        d={c.body}
        fillRule={c.evenodd ? "evenodd" : "nonzero"}
        fill={props.metal}
        stroke="#1e160e"
        strokeWidth={c.sw ?? 0.9}
        strokeLinejoin="round"
      />
      {c.detail && (
        <path
          d={c.detail}
          fill="none"
          stroke="#1e160e"
          strokeOpacity=".75"
          strokeWidth={c.dw ?? 0.8}
          strokeLinecap="round"
        />
      )}
      {c.light && (
        <path
          d={c.light}
          fill="none"
          stroke="#ffffff"
          strokeOpacity=".55"
          strokeWidth={c.dw ?? 0.8}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

export function Crest(props: { label: string; classes: readonly CrestClass[]; size?: number }) {
  const uid = useId().replace(/:/g, "");
  const ids = { gold: `cg${uid}`, bevel: `cb${uid}`, diaper: `cd${uid}`, clip: `cc${uid}` };
  const metal = `url(#${ids.gold})`;
  const ordered = crestClasses(props.classes);
  const first = ordered[0];
  const second = ordered[1];
  const charge = (id: string | undefined) => CHARGES[id ?? ""] ?? CHARGES.druid!;
  const field = FIELDS[first?.classId ?? ""] ?? FIELDS.druid!;
  const field2 = second ? (FIELDS[second.classId] ?? field) : field;
  const split = !!second;
  const chief = !!first?.subclassId;
  const moon = first?.subclassId === "circle-of-the-moon";
  const w = props.size ?? 52;

  // Posição da carga: grande no escudo inteiro; menor abaixo do chefe; lado a lado quando partido.
  const chargeY = chief ? 76 : 62;
  const chargeS = chief ? (split ? 1.05 : 1.6) : split ? 1.2 : 2.05;

  return (
    <svg
      role="img"
      aria-label={props.label}
      width={w}
      height={(w * 124) / 100}
      viewBox="0 0 100 124"
      style={{ flex: "none" }}
    >
      <defs>
        <linearGradient id={ids.gold} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6cf" />
          <stop offset=".3" stopColor="#e8c46a" />
          <stop offset=".62" stopColor="#9a7420" />
          <stop offset=".85" stopColor="#f3d88a" />
          <stop offset="1" stopColor="#b8892a" />
        </linearGradient>
        <linearGradient id={ids.bevel} x1="0" y1="0" x2=".7" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".32" />
          <stop offset=".45" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity=".45" />
        </linearGradient>
        <pattern id={ids.diaper} width="10" height="10" patternUnits="userSpaceOnUse">
          <path
            d="M5 0 L10 5 L5 10 L0 5 Z"
            fill="none"
            stroke="#ffffff"
            strokeOpacity=".09"
            strokeWidth=".8"
          />
          <circle cx="5" cy="5" r=".9" fill="#ffffff" fillOpacity=".12" />
        </pattern>
        <clipPath id={ids.clip}>
          <path d={SHIELD} />
        </clipPath>
      </defs>
      <path d={SHIELD} fill="#000000" opacity=".35" transform="translate(3 5)" />
      <g clipPath={`url(#${ids.clip})`}>
        <rect x="-10" y="-10" width="130" height="160" fill={field} />
        {split && <rect x="50" y="-10" width="70" height="160" fill={field2} />}
        <rect x="-10" y="-10" width="130" height="160" fill={`url(#${ids.diaper})`} />
        {chief && (
          <>
            <rect x="-10" y="-10" width="130" height="46" fill="#000000" fillOpacity=".32" />
            <path d="M-10 36 H120" stroke={metal} strokeWidth="1.8" />
            <path d="M-10 33 H120" stroke="#000000" strokeOpacity=".3" strokeWidth="1" />
            {moon ? (
              <ChargeG
                c={{ body: MOON, light: "M-4 -10 C-9 -5 -9 3 -5 9" }}
                tf="translate(50 20) scale(.95)"
                metal={metal}
              />
            ) : (
              <path
                d={mullet(28, 21, 7) + mullet(50, 19, 8) + mullet(72, 21, 7)}
                fill={metal}
                stroke="#1e160e"
                strokeWidth=".8"
                strokeLinejoin="round"
              />
            )}
          </>
        )}
        {split && <path d={`M50 ${chief ? 36 : -10} V150`} stroke={metal} strokeWidth="1.8" />}
        {split ? (
          <>
            <ChargeG
              c={charge(first?.classId)}
              tf={`translate(29 ${chargeY + 2}) scale(${chargeS})`}
              metal={metal}
            />
            <ChargeG
              c={charge(second?.classId)}
              tf={`translate(71 ${chargeY + 2}) scale(${chargeS})`}
              metal={metal}
            />
          </>
        ) : (
          <ChargeG
            c={charge(first?.classId)}
            tf={`translate(50 ${chargeY}) scale(${chargeS})`}
            metal={metal}
          />
        )}
        <rect x="-10" y="-10" width="130" height="160" fill={`url(#${ids.bevel})`} />
      </g>
      <path d={SHIELD} fill="none" stroke={metal} strokeWidth="5" />
      <path
        d={SHIELD}
        fill="none"
        stroke="#1e160e"
        strokeWidth="1"
        transform="translate(50 62) scale(.93) translate(-50 -62)"
      />
    </svg>
  );
}
