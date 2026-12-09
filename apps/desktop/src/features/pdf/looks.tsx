import { Circle, G, Path } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { VESSEL_SHAPES } from "../sheet/themed/vesselShapes";

/**
 * Visuais da ficha em PDF. "Clássico" é o PDF de sempre (papel branco, cor da edição nos
 * detalhes). Os outros levam a identidade de cada pacote para o papel: fontes, cores escurecidas
 * para imprimir bem, moldura com os cantos do pacote, símbolo nos títulos, moldura dos atributos e
 * o recipiente de PV. O papel continua claro (gasta pouca tinta) e nada depende só de cor.
 */
export type PdfLookId = "classic" | "bosque" | "arcano" | "forja" | "cripta";
export const PDF_LOOKS: PdfLookId[] = ["classic", "bosque", "arcano", "forja", "cripta"];

export interface FontRef {
  family: string;
  weight: number;
}

export interface PdfLook {
  id: PdfLookId;
  paper: string;
  panel: string;
  ink: string;
  soft: string;
  rule: string;
  /** Cor principal (títulos, marcas); `null` no clássico = cor da edição. */
  accent: string | null;
  /** Segunda cor (madeira, ouro, ferro, osso). */
  accent2: string;
  /** Títulos de seção e nome; subtítulos; números grandes. */
  display: FontRef;
  sub: FontRef;
  num: FontRef;
  /** Desenhos (viewBox 0 0 60 60 nos cantos, 0 0 10 10 no símbolo, 0 0 40 40 nos atributos). */
  corner?: (accent: string) => ReactNode;
  glyph?: (accent: string) => ReactNode;
  abilityFrame?: (accent: string) => ReactNode;
  vessel?: { body: string; top: number; bottom: number };
}

const ALEGREYA_800 = { family: "Alegreya", weight: 800 };
const CINZEL_700 = { family: "Cinzel", weight: 700 };

const leaf = "M5 0.6 C8.6 2.6 8.6 7.2 5 9.6 C1.4 7.2 1.4 2.6 5 0.6 Z";
const star4 = (cx: number, cy: number, r: number) => {
  const w = r * 0.28;
  return `M${cx} ${cy - r} L${cx + w} ${cy - w} L${cx + r} ${cy} L${cx + w} ${cy + w} L${cx} ${cy + r} L${cx - w} ${cy + w} L${cx - r} ${cy} L${cx - w} ${cy - w} Z`;
};
const skull =
  "M5 0.8 C7.8 0.8 9.2 2.8 9.2 5 C9.2 6.4 8.4 7.2 7.4 7.5 V9.2 H2.6 V7.5 C1.6 7.2 0.8 6.4 0.8 5 C0.8 2.8 2.2 0.8 5 0.8 Z";

export const LOOKS: Record<PdfLookId, PdfLook> = {
  classic: {
    id: "classic",
    paper: "#ffffff",
    panel: "#f7f8fa",
    ink: "#1b2233",
    soft: "#4a5368",
    rule: "#c9cfd9",
    accent: null,
    accent2: "#4a5368",
    display: ALEGREYA_800,
    sub: { family: "Alegreya", weight: 600 },
    num: ALEGREYA_800,
  },
  bosque: {
    id: "bosque",
    paper: "#f8f6ee",
    panel: "#f0ede0",
    ink: "#1f2a1c",
    soft: "#4f5a45",
    rule: "#cdc8ad",
    accent: "#3f6b2a",
    accent2: "#7a5534",
    display: { family: "Uncial Antiqua", weight: 400 },
    sub: { family: "Fondamento", weight: 400 },
    num: CINZEL_700,
    corner: (a) => (
      <G>
        <Path
          d="M3 58 C3 34 10 16 30 8 C40 4 50 3 58 3"
          stroke="#7a5534"
          strokeWidth={2.2}
          fill="none"
          strokeLinecap="round"
        />
        <Path d="M10 34 C4 30 4 24 9 22 C12 26 12 30 10 34 Z" fill={a} />
        <Path d="M24 14 C22 8 26 4 31 5 C30 10 28 13 24 14 Z" fill={a} />
        <Path d="M44 7 C46 2 52 1 55 4 C51 7 48 8 44 7 Z" fill={a} />
        <Circle cx={17} cy={19} r={1.7} fill="#9a3b2e" />
        <Circle cx={20} cy={17} r={1.4} fill="#9a3b2e" />
      </G>
    ),
    glyph: (a) => (
      <G>
        <Path d={leaf} fill={a} />
        <Path d="M5 1.6 V8.6" stroke="#f8f6ee" strokeWidth={0.5} />
      </G>
    ),
    abilityFrame: () => (
      <G>
        <Circle cx={20} cy={20} r={18} fill="#efe6d2" stroke="#7a5534" strokeWidth={1.8} />
        <Circle cx={20} cy={20} r={14.5} fill="none" stroke="#a8804f" strokeWidth={0.5} />
        <Circle cx={20} cy={20} r={11} fill="none" stroke="#a8804f" strokeWidth={0.4} />
      </G>
    ),
    vessel: VESSEL_SHAPES.bosque,
  },
  arcano: {
    id: "arcano",
    paper: "#f6f7fc",
    panel: "#eceffa",
    ink: "#1a1f36",
    soft: "#48517a",
    rule: "#c4cae2",
    accent: "#3a4fb0",
    accent2: "#a8841f",
    display: { family: "Cinzel Decorative", weight: 700 },
    sub: { family: "Cormorant Garamond", weight: 700 },
    num: CINZEL_700,
    corner: (a) => (
      <G>
        <Path d="M4 58 V22 Q4 4 22 4 H58" stroke={a} strokeWidth={1.3} fill="none" />
        <Path d="M9 58 V26 Q9 9 26 9 H58" stroke="#a8841f" strokeWidth={0.7} fill="none" />
        <Path d={star4(6.5, 6.5, 6.5)} fill="#c9a23a" />
        <Circle cx={30} cy={15} r={0.9} fill={a} />
        <Circle cx={15} cy={30} r={0.9} fill={a} />
      </G>
    ),
    glyph: () => <Path d={star4(5, 5, 4.8)} fill="#a8841f" />,
    abilityFrame: (a) => (
      <G>
        <Circle cx={20} cy={20} r={18} fill="#eceffa" stroke={a} strokeWidth={1.2} />
        <Circle cx={20} cy={20} r={15} fill="none" stroke="#a8841f" strokeWidth={0.6} />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const r = (deg * Math.PI) / 180;
          return (
            <Path
              key={deg}
              d={`M${20 + Math.cos(r) * 15} ${20 + Math.sin(r) * 15} L${20 + Math.cos(r) * 18} ${20 + Math.sin(r) * 18}`}
              stroke={a}
              strokeWidth={0.8}
            />
          );
        })}
      </G>
    ),
    vessel: VESSEL_SHAPES.arcano,
  },
  forja: {
    id: "forja",
    paper: "#f7f4ef",
    panel: "#efe9e1",
    ink: "#231d19",
    soft: "#574e47",
    rule: "#cbc2b8",
    accent: "#b0501a",
    accent2: "#6e6259",
    display: { family: "Metamorphous", weight: 400 },
    sub: { family: "IM Fell English SC", weight: 400 },
    num: CINZEL_700,
    corner: () => (
      <G>
        <Path d="M2 2 H56 V11 H11 V56 H2 Z" fill="#a39a92" stroke="#5c524b" strokeWidth={0.8} />
        {(
          [
            [6.5, 6.5],
            [30, 6.5],
            [50, 6.5],
            [6.5, 30],
            [6.5, 50],
          ] as const
        ).map(([x, y]) => (
          <Circle key={`${x}-${y}`} cx={x} cy={y} r={2} fill="#b8902e" stroke="#5c524b" strokeWidth={0.5} />
        ))}
      </G>
    ),
    glyph: (a) => (
      <G>
        <Path d="M5 0.6 L9.4 5 L5 9.4 L0.6 5 Z" fill="#6e6259" />
        <Circle cx={5} cy={5} r={1.7} fill={a} />
      </G>
    ),
    abilityFrame: () => (
      <G>
        <Path
          d="M5 4 H35 V19 C35 28.5 28 34.5 20 37.5 C12 34.5 5 28.5 5 19 Z"
          fill="#ece6de"
          stroke="#6e6259"
          strokeWidth={1.8}
        />
        <Circle cx={9} cy={8} r={1.3} fill="#b8902e" />
        <Circle cx={31} cy={8} r={1.3} fill="#b8902e" />
      </G>
    ),
    vessel: VESSEL_SHAPES.forja,
  },
  cripta: {
    id: "cripta",
    paper: "#f5f4ef",
    panel: "#ecebe3",
    ink: "#1c1f1c",
    soft: "#4e544d",
    rule: "#c8c8bd",
    accent: "#2c7449",
    accent2: "#8c1c2c",
    display: { family: "Pirata One", weight: 400 },
    sub: { family: "Alegreya", weight: 800 },
    num: CINZEL_700,
    corner: () => (
      <G>
        <Path d="M20 5 H52 M5 20 V52" stroke="#c9c2aa" strokeWidth={3.4} strokeLinecap="round" />
        <Path d="M20 5 H52 M5 20 V52" stroke="#857e68" strokeWidth={0.5} fill="none" />
        <Circle cx={53.5} cy={3.2} r={2.4} fill="#c9c2aa" stroke="#857e68" strokeWidth={0.5} />
        <Circle cx={53.5} cy={6.8} r={2.4} fill="#c9c2aa" stroke="#857e68" strokeWidth={0.5} />
        <Circle cx={3.2} cy={53.5} r={2.4} fill="#c9c2aa" stroke="#857e68" strokeWidth={0.5} />
        <Circle cx={6.8} cy={53.5} r={2.4} fill="#c9c2aa" stroke="#857e68" strokeWidth={0.5} />
        <G transform="translate(1 1) scale(1.6)">
          <Path d={skull} fill="#e9e4d2" stroke="#6d6a5c" strokeWidth={0.4} />
          <Circle cx={3.6} cy={4.8} r={1} fill="#2c7449" />
          <Circle cx={6.4} cy={4.8} r={1} fill="#2c7449" />
        </G>
      </G>
    ),
    glyph: () => (
      <G>
        <Path d={skull} fill="#6d6a5c" />
        <Circle cx={3.6} cy={4.8} r={1} fill="#f5f4ef" />
        <Circle cx={6.4} cy={4.8} r={1} fill="#f5f4ef" />
      </G>
    ),
    abilityFrame: () => (
      <G>
        <Circle cx={20} cy={20} r={18} fill="#ecebe2" stroke="#857e68" strokeWidth={1.6} />
        <Circle cx={20} cy={20} r={15} fill="none" stroke="#b5ae98" strokeWidth={0.5} />
        <Path d="M29 6 L26 11 L29 13 L25 18" stroke="#9a9480" strokeWidth={0.6} fill="none" />
      </G>
    ),
    vessel: VESSEL_SHAPES.cripta,
  },
};

/** Faixa do líquido no recipiente de PV para o valor atual (0 = vazio). */
export function vesselLevel(v: { top: number; bottom: number }, current: number, max: number): number {
  const ratio = max > 0 ? Math.max(0, Math.min(1, current / max)) : 0;
  return v.top + (1 - ratio) * (v.bottom - v.top);
}
