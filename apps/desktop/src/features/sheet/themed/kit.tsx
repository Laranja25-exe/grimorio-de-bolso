import type { ReactNode } from "react";
import { usePack } from "../../../app/layout";
import { PanelFrame } from "./frame";
import { PACK_PIECES } from "./packPieces";

/*
 * Peças desenhadas da ficha temática do Bosque (copiadas dos protótipos do canvas, desenho nosso).
 * Só aparência: nenhum número sai daqui.
 */

/** Galho com folhas e frutinhas preso a um canto do painel. */
export function Vine(props: { corner: "tl" | "tr" | "bl" | "br" }) {
  const pack = usePack();
  if (pack === "arcano") return <StarCorner corner={props.corner} />;
  if (pack === "forja" || pack === "cripta")
    return (
      <svg
        className={`cv cv-${props.corner}`}
        aria-hidden="true"
        viewBox="0 0 86 86"
        dangerouslySetInnerHTML={{ __html: PACK_PIECES[pack].corner }}
      />
    );
  return (
    <svg className={`cv cv-${props.corner}`} aria-hidden="true" viewBox="0 0 86 86">
      <path
        d="M8 84 C8 58 10 38 20 24 C30 12 46 8 84 8"
        fill="none"
        stroke="#3a2716"
        strokeWidth="5"
        strokeLinecap="round"
      ></path>
      <path
        d="M8 84 C8 58 10 38 20 24 C30 12 46 8 84 8"
        fill="none"
        stroke="#7a5534"
        strokeWidth="3"
        strokeLinecap="round"
      ></path>
      <path
        d="M9.5 80 C9.5 58 12 40 21 27 C30 15 45 10.5 80 10"
        fill="none"
        stroke="#a8804f"
        strokeOpacity=".55"
        strokeWidth="1"
        strokeLinecap="round"
      ></path>
      <path
        d="M20 24 C24 30 30 30 32 26 C34 22 30 19 27 21 C25 22.5 26.5 25 28.5 24.5"
        fill="none"
        stroke="#7fb05a"
        strokeWidth="1.3"
        strokeLinecap="round"
      ></path>
      <g transform="translate(10 62) rotate(-115) scale(1.15)">
        <path d="M0 0 C3 -5 9 -7 15 -6 C13 -1 7 3 0 0 Z" fill="#7fb05a"></path>
        <path
          d="M0 0 C5 -2 9 -4 14 -5.6"
          stroke="#2f5226"
          strokeWidth=".8"
          fill="none"
          strokeLinecap="round"
        ></path>
        <path
          d="M2 -1 C5 -4 9 -5.5 13 -5.6"
          stroke="#c8f0a0"
          strokeOpacity=".35"
          strokeWidth=".6"
          fill="none"
        ></path>
      </g>
      <g transform="translate(9 46) rotate(-60) scale(1.0)">
        <path d="M0 0 C3 -5 9 -7 15 -6 C13 -1 7 3 0 0 Z" fill="#8fbf6a"></path>
        <path
          d="M0 0 C5 -2 9 -4 14 -5.6"
          stroke="#2f5226"
          strokeWidth=".8"
          fill="none"
          strokeLinecap="round"
        ></path>
        <path
          d="M2 -1 C5 -4 9 -5.5 13 -5.6"
          stroke="#c8f0a0"
          strokeOpacity=".35"
          strokeWidth=".6"
          fill="none"
        ></path>
      </g>
      <g transform="translate(15 32) rotate(-100) scale(0.9)">
        <path d="M0 0 C3 -5 9 -7 15 -6 C13 -1 7 3 0 0 Z" fill="#6f9a52"></path>
        <path
          d="M0 0 C5 -2 9 -4 14 -5.6"
          stroke="#2f5226"
          strokeWidth=".8"
          fill="none"
          strokeLinecap="round"
        ></path>
        <path
          d="M2 -1 C5 -4 9 -5.5 13 -5.6"
          stroke="#c8f0a0"
          strokeOpacity=".35"
          strokeWidth=".6"
          fill="none"
        ></path>
      </g>
      <g transform="translate(36 12) rotate(-150) scale(1.0)">
        <path d="M0 0 C3 -5 9 -7 15 -6 C13 -1 7 3 0 0 Z" fill="#8fbf6a"></path>
        <path
          d="M0 0 C5 -2 9 -4 14 -5.6"
          stroke="#2f5226"
          strokeWidth=".8"
          fill="none"
          strokeLinecap="round"
        ></path>
        <path
          d="M2 -1 C5 -4 9 -5.5 13 -5.6"
          stroke="#c8f0a0"
          strokeOpacity=".35"
          strokeWidth=".6"
          fill="none"
        ></path>
      </g>
      <g transform="translate(50 9) rotate(-30) scale(1.1)">
        <path d="M0 0 C3 -5 9 -7 15 -6 C13 -1 7 3 0 0 Z" fill="#7fb05a"></path>
        <path
          d="M0 0 C5 -2 9 -4 14 -5.6"
          stroke="#2f5226"
          strokeWidth=".8"
          fill="none"
          strokeLinecap="round"
        ></path>
        <path
          d="M2 -1 C5 -4 9 -5.5 13 -5.6"
          stroke="#c8f0a0"
          strokeOpacity=".35"
          strokeWidth=".6"
          fill="none"
        ></path>
      </g>
      <g transform="translate(66 8) rotate(-160) scale(0.85)">
        <path d="M0 0 C3 -5 9 -7 15 -6 C13 -1 7 3 0 0 Z" fill="#5f8a4a"></path>
        <path
          d="M0 0 C5 -2 9 -4 14 -5.6"
          stroke="#2f5226"
          strokeWidth=".8"
          fill="none"
          strokeLinecap="round"
        ></path>
        <path
          d="M2 -1 C5 -4 9 -5.5 13 -5.6"
          stroke="#c8f0a0"
          strokeOpacity=".35"
          strokeWidth=".6"
          fill="none"
        ></path>
      </g>
      <circle cx="24.5" cy="19" r="2.1" fill="#c94a5a"></circle>
      <circle cx="27.6" cy="17.4" r="1.7" fill="#a83a4a"></circle>
      <circle cx="25" cy="18.3" r=".6" fill="#ffd0d8"></circle>
    </svg>
  );
}

/** Painel de casca (.pn) com galhos em dois cantos opostos. */
export function Panel(props: {
  shape?: "r1" | "r2";
  corners?: ["tl" | "tr" | "bl" | "br", "tl" | "tr" | "bl" | "br"];
  className?: string;
  style?: React.CSSProperties;
  labelledBy?: string;
  as?: "section" | "header" | "div" | "form";
  onSubmit?: (e: React.FormEvent) => void;
  /** Enfeite no meio da borda de cima (fornalha, velas…): só nos painéis com espaço acima. */
  ornament?: boolean;
  children: ReactNode;
}) {
  const Tag = props.as ?? "section";
  return (
    <Tag
      className={`pn ${props.shape ?? "r1"}${props.ornament ? " has-orn" : ""} ${props.className ?? ""}`}
      aria-labelledby={props.labelledBy}
      style={props.style}
      {...(props.onSubmit ? { onSubmit: props.onSubmit } : {})}
    >
      <PanelFrame ornament={props.ornament === true} />
      {props.children}
    </Tag>
  );
}

/** Folha pequena (marcador de proficiência, cabeçalho de seção). */
export function Leaf(props: { size?: number; fill?: string; vein?: string; style?: React.CSSProperties }) {
  const s = props.size ?? 12;
  return (
    <svg
      aria-hidden="true"
      width={s}
      height={(s * 14) / 12}
      viewBox="0 0 26 30"
      style={{ flex: "none", ...props.style }}
    >
      <path
        d="M13 2 C22 10 24 18 13 28 C2 18 4 10 13 2 Z"
        fill={props.fill ?? "var(--tk-accent, #8fbf6a)"}
      ></path>
      {props.vein !== "none" && (
        <path d="M13 6 V26" stroke={props.vein ?? "var(--tk-leaf-vein, #2d4a2c)"} strokeWidth="2"></path>
      )}
    </svg>
  );
}

/** Título de seção: folha, nome e um traço de madeira até a borda. */
export function SectionHead(props: { id: string; children: ReactNode; extra?: ReactNode }) {
  return (
    <div className="sh">
      <Leaf />
      <h2 id={props.id}>{props.children}</h2>
      <span className="ln" aria-hidden="true"></span>
      {props.extra}
    </div>
  );
}

export function Nail(props: { style: React.CSSProperties }) {
  return <span className="nail" style={props.style}></span>;
}

/** Anel de madeira da CA. */
/**
 * Moldura da CA, com o material de cada pacote: fatia de tronco (Bosque), selo prateado com estrelas
 * (Arcano), escudo de ferro com borda de latão e rebites (Forja) e medalhão de pedra rachada (Cripta).
 * O número fica por cima, no centro.
 */
export function CaRing() {
  const pack = usePack();
  const box = { "aria-hidden": true, width: 98, height: 98, viewBox: "0 0 96 96" } as const;
  const at = { position: "absolute", inset: "0" } as const;
  if (pack === "forja")
    return (
      <svg {...box} style={at} data-ca={pack}>
        <path
          d="M12 9 H84 V43 C84 67 68 83 48 92 C28 83 12 67 12 43 Z"
          fill="#2d2a27"
          stroke="#c9a046"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M19 15 H77 V43 C77 62 64 75 48 83 C32 75 19 62 19 43 Z"
          fill="#383330"
          stroke="#5c524b"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M22 18 H50 C40 30 30 48 24 60 C21 54 22 47 22 43 Z" fill="#ffffff" opacity=".05" />
        {[
          [18, 14],
          [78, 14],
          [16, 46],
          [80, 46],
          [48, 86],
        ].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r="2.6" fill="#8a6b2c" />
            <circle cx={x! - 0.7} cy={y! - 0.7} r="1" fill="#f0d27a" />
          </g>
        ))}
      </svg>
    );
  if (pack === "arcano")
    return (
      <svg {...box} style={at} data-ca={pack}>
        <circle cx="48" cy="48" r="42" fill="#1c2238" stroke="#c8d0e8" strokeWidth="2.2" />
        <circle cx="48" cy="48" r="37" fill="none" stroke="#8fa8ff" strokeWidth="1" opacity=".7" />
        <circle cx="48" cy="48" r="30" fill="none" stroke="#2e3756" strokeWidth="1" />
        {[0, 90, 180, 270].map((deg) => (
          <path
            key={deg}
            transform={`rotate(${deg} 48 48)`}
            d="M48 1 L50.2 6.8 L56 9 L50.2 11.2 L48 17 L45.8 11.2 L40 9 L45.8 6.8 Z"
            fill="#f0d27a"
          />
        ))}
      </svg>
    );
  if (pack === "cripta")
    return (
      <svg {...box} style={at} data-ca={pack}>
        <path
          d="M48 4 C70 3 92 20 92 46 C93 72 72 92 47 92 C22 93 4 72 4 47 C3 22 25 4 48 4 Z"
          fill="#282c2a"
          stroke="#8f8a7a"
          strokeWidth="3"
        />
        <path
          d="M48 12 C66 11 84 26 84 47 C84 68 67 84 47 84 C27 84 12 67 12 47 C12 27 29 12 48 12 Z"
          fill="none"
          stroke="#404442"
          strokeWidth="1.4"
        />
        <path
          d="M70 9 L64 20 L68 27 L61 34 M8 58 L17 60 L21 68"
          fill="none"
          stroke="#121413"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="48" cy="88" r="2.4" fill="#7fe0a0" opacity=".8" />
      </svg>
    );
  return (
    <svg {...box} style={at} data-ca={pack}>
      <path
        d="M48 3 C74 2 94 22 93 48 C94 76 72 94 48 93 C22 94 2 74 3 48 C2 22 22 2 48 3 Z"
        fill="var(--tk-ring-bg, #3b2a1c)"
        stroke="var(--tk-wood, #7a5534)"
        strokeWidth="3"
      ></path>
      <circle
        cx="48"
        cy="48"
        r="36"
        fill="none"
        stroke="var(--tk-ring-line, #5a4029)"
        strokeWidth="1.2"
      ></circle>
      <circle
        cx="48"
        cy="48"
        r="27"
        fill="none"
        stroke="var(--tk-ring-line, #5a4029)"
        strokeWidth="1"
      ></circle>
      <circle
        cx="48"
        cy="48"
        r="18"
        fill="none"
        stroke="var(--tk-ring-line, #5a4029)"
        strokeWidth=".8"
      ></circle>
    </svg>
  );
}

/** Moldura de galhos do retrato. */
export function PortraitRing() {
  return (
    <svg
      aria-hidden="true"
      width="124"
      height="124"
      viewBox="0 0 124 124"
      style={{ position: "absolute", left: "13px", top: "13px" }}
    >
      <path
        d="M62 2 C40 6 20 18 10 38 M62 2 C84 6 104 18 114 38 M10 86 C20 106 40 118 62 122 C84 118 104 106 114 86"
        fill="none"
        stroke="var(--tk-wood, #7a5534)"
        strokeWidth="5"
        strokeLinecap="round"
      ></path>
      <circle
        cx="62"
        cy="62"
        r="47"
        fill="none"
        stroke="var(--tk-gold-dim, #d8b56a)"
        strokeWidth="1.6"
      ></circle>
      <path
        d="M20 46 C14 40 14 32 20 30 C24 36 24 42 20 46 Z M104 46 C110 40 110 32 104 30 C100 36 100 42 104 46 Z"
        fill="var(--tk-accent, #8fbf6a)"
      ></path>
    </svg>
  );
}

/** Anel dourado girando em volta do retrato enquanto há Concentração. */
export function ConcentrationRing() {
  return (
    <span className="tk-conc-ring" aria-hidden="true">
      <svg
        aria-hidden="true"
        width="150"
        height="150"
        viewBox="0 0 150 150"
        style={{ position: "absolute", inset: "0", filter: "drop-shadow(0 0 6px rgba(240,210,122,.8))" }}
      >
        <g transform={`rotate(0 75 75)`}>
          <circle cx="75" cy="75" r="72" fill="none" stroke="#f0d27a" strokeWidth="1.4"></circle>
          <circle
            cx="75"
            cy="75"
            r="66"
            fill="none"
            stroke="#f0d27a"
            strokeWidth=".8"
            strokeDasharray="2 6"
          ></circle>
          <g stroke="#fff3c4" strokeWidth="1.6" fill="none">
            <path d="M75 1 V9 M71 5 H79"></path>
            <path d="M149 75 H141 M145 71 V79"></path>
            <path d="M75 149 V141 M71 145 L79 141"></path>
            <path d="M1 75 H9 M5 71 L9 79"></path>
            <path d="M127 23 L121 29 M122 21 L129 28"></path>
            <path d="M23 127 L29 121 M21 122 L28 129"></path>
          </g>
        </g>
      </svg>
    </span>
  );
}

/** Fatia de tronco dos atributos. */
export function Trunk(props: { rot: number }) {
  const pack = usePack();
  if (pack === "arcano") return <RuneSeal rot={props.rot} />;
  if (pack === "forja" || pack === "cripta")
    return (
      <svg
        className="logsvg"
        aria-hidden="true"
        width="92"
        height="92"
        viewBox="0 0 116 116"
        style={{ position: "absolute", inset: "0" }}
        dangerouslySetInnerHTML={{ __html: PACK_PIECES[pack].seal.replace("{{rot}}", String(props.rot)) }}
      />
    );
  return (
    <svg
      className="logsvg"
      aria-hidden="true"
      width="92"
      height="92"
      viewBox="0 0 116 116"
      style={{ position: "absolute", inset: "0" }}
    >
      <g transform={`rotate(${props.rot} 58 58)`}>
        <ellipse cx="58" cy="62" rx="54" ry="52" fill="#000" opacity=".35"></ellipse>
        <path
          d="M112.5 58.0 L112.7 63.4 L111.8 68.7 L110.1 73.8 L107.9 78.7 L105.5 83.4 L102.8 87.9 L99.5 92.1 L95.7 95.7 L91.4 98.7 L86.9 101.3 L82.4 103.7 L77.9 106.0 L73.2 108.2 L68.3 109.8 L63.2 110.6 L58.0 110.4 L52.9 109.6 L47.9 108.6 L43.0 107.6 L37.9 106.4 L32.9 104.9 L28.1 102.7 L23.8 99.7 L19.8 96.2 L16.2 92.3 L12.8 88.2 L9.7 83.8 L7.3 79.0 L5.8 73.8 L5.4 68.5 L5.8 63.1 L6.5 58.0 L7.2 53.0 L7.8 48.0 L8.6 43.0 L10.0 38.1 L12.0 33.4 L14.6 29.0 L17.6 24.8 L20.8 20.8 L24.2 16.8 L28.0 13.1 L32.4 10.2 L37.3 8.1 L42.4 6.7 L47.6 5.8 L52.8 5.1 L58.0 4.4 L63.3 4.2 L68.6 4.6 L73.7 6.1 L78.5 8.5 L82.9 11.4 L87.0 14.5 L91.0 17.8 L94.8 21.2 L98.1 25.1 L100.9 29.3 L103.2 33.9 L105.2 38.5 L107.2 43.1 L109.3 47.8 L111.3 52.8 Z"
          fill="#3b2614"
          stroke="#1e1208"
          strokeWidth="2"
        ></path>
        <path d="M110.0 58.0 L104.5 58.9" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M106.5 76.8 L101.0 75.7" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M99.0 90.0 L94.1 87.3" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M91.5 97.8 L87.2 94.2" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M83.1 103.5 L79.6 99.2" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M70.3 108.5 L68.1 103.4" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M52.0 109.7 L51.7 104.1" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M33.3 103.8 L35.1 98.5" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M20.2 93.7 L23.6 89.3" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M13.1 84.3 L17.4 80.7" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M9.0 75.3 L13.9 72.6" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M6.3 63.2 L11.6 61.7" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M7.4 46.0 L13.0 46.4" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M15.5 28.1 L20.5 30.5" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M28.0 15.5 L31.9 19.5" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M39.5 9.4 L42.3 14.2" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M49.1 6.8 L51.0 12.0" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M60.4 6.1 L61.1 11.6" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M76.0 9.2 L75.0 14.7" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M92.6 19.2 L89.7 23.9" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M104.1 34.0 L99.7 37.4" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path d="M108.9 47.6 L103.7 49.6" stroke="#1e1208" strokeWidth="1.3" strokeLinecap="round"></path>
        <path
          d="M104.0 58.0 L103.4 63.1 L102.3 68.1 L100.9 73.0 L98.9 77.7 L96.3 82.0 L93.0 85.9 L89.4 89.4 L85.6 92.7 L81.7 95.7 L77.5 98.4 L72.8 100.3 L67.9 101.4 L62.9 101.9 L58.0 102.0 L53.0 102.1 L48.0 101.8 L43.0 100.9 L38.2 99.2 L33.7 96.7 L29.4 93.8 L25.5 90.5 L21.9 86.8 L19.0 82.5 L17.0 77.7 L15.9 72.7 L15.2 67.8 L14.5 62.9 L14.0 58.0 L13.9 53.0 L14.6 48.1 L16.0 43.3 L17.9 38.7 L20.1 34.2 L22.6 29.8 L25.7 25.7 L29.5 22.3 L33.8 19.5 L38.4 17.3 L43.1 15.4 L47.9 13.7 L52.9 12.4 L58.0 12.0 L63.1 12.6 L68.0 14.1 L72.7 16.0 L77.2 18.1 L81.5 20.5 L85.6 23.4 L89.1 26.9 L92.3 30.7 L95.2 34.6 L98.1 38.7 L100.8 43.0 L102.9 47.8 L104.0 52.8 Z"
          fill="#d2a66a"
        ></path>
        <path
          d="M96.4 60.0 L96.0 65.3 L94.6 70.3 L92.6 75.2 L90.3 79.8 L87.6 84.2 L84.2 88.2 L80.1 91.4 L75.6 93.9 L71.0 96.1 L66.2 98.2 L61.3 99.9 L56.0 100.7 L50.7 100.4 L45.5 99.4 L40.4 97.8 L35.5 95.4 L31.3 92.2 L27.8 88.2 L24.9 83.8 L22.3 79.5 L19.7 75.0 L17.7 70.3 L16.6 65.2 L16.4 60.0 L16.6 54.8 L17.3 49.6 L18.7 44.5 L21.0 39.8 L24.1 35.5 L27.6 31.6 L31.4 27.9 L35.6 24.6 L40.3 22.2 L45.5 20.9 L50.8 20.6 L56.0 20.7 L61.1 21.1 L66.2 22.1 L71.0 23.8 L75.5 26.2 L80.0 28.7 L84.4 31.6 L88.4 35.1 L91.6 39.5 L93.7 44.4 L95.0 49.6 L95.9 54.7 Z"
          fill="#b98852"
        ></path>
        <path
          d="M63.0 61.0 L63.6 62.4 L63.4 63.7 L62.6 64.9 L61.8 66.0 L60.9 66.9 L59.8 67.5 L58.4 67.8 L57.3 68.0 L56.2 68.6 L55.0 69.0 L53.8 68.6 L52.7 68.0 L51.6 67.8 L50.2 67.5 L49.1 66.9 L48.2 66.0 L47.4 64.9 L46.6 63.7 L46.4 62.4 L47.0 61.0 L47.8 59.9 L48.2 58.8 L48.4 57.6 L48.9 56.5 L49.6 55.6 L50.3 54.6 L51.2 53.5 L52.3 52.8 L53.7 52.8 L55.0 53.0 L56.3 52.8 L57.7 52.8 L58.8 53.5 L59.7 54.6 L60.4 55.6 L61.1 56.5 L61.6 57.6 L61.8 58.8 L62.2 59.9 Z"
          fill="none"
          stroke="#7d5330"
          strokeOpacity="0.35"
          strokeWidth="1.1"
        ></path>
        <path
          d="M70.0 60.5 L69.8 62.7 L69.2 64.9 L67.9 66.8 L66.5 68.4 L65.2 70.1 L63.8 71.7 L61.8 72.7 L59.7 73.0 L57.7 73.5 L55.6 74.4 L53.3 74.9 L51.0 74.5 L48.9 73.7 L46.8 72.6 L45.0 71.1 L44.1 68.9 L43.8 66.5 L43.3 64.5 L42.5 62.6 L42.0 60.5 L42.1 58.4 L42.6 56.3 L43.0 54.1 L43.8 52.0 L45.4 50.3 L47.3 49.1 L49.1 47.7 L51.0 46.4 L53.3 45.8 L55.6 46.4 L57.7 47.2 L59.7 47.9 L61.6 48.7 L63.3 50.0 L64.8 51.3 L66.8 52.4 L68.8 53.8 L70.0 55.8 L70.2 58.2 Z"
          fill="none"
          stroke="#7d5330"
          strokeOpacity="0.41"
          strokeWidth="1.1"
        ></path>
        <path
          d="M75.9 60.0 L75.5 63.1 L75.0 66.1 L73.6 68.9 L71.5 71.1 L69.5 73.3 L67.7 75.8 L65.6 78.4 L62.7 80.1 L59.5 80.8 L56.2 81.0 L52.9 80.7 L49.9 79.4 L47.4 77.3 L45.2 75.2 L42.7 73.5 L40.3 71.6 L38.6 69.0 L37.7 66.0 L36.7 63.1 L35.9 60.0 L36.0 56.8 L36.9 53.7 L38.0 50.7 L39.2 47.6 L41.2 45.0 L44.1 43.4 L47.4 42.7 L50.4 42.0 L53.2 41.2 L56.2 41.0 L59.2 41.2 L62.2 41.4 L65.6 41.6 L68.7 42.8 L71.0 45.2 L72.6 48.1 L74.3 50.8 L75.7 53.7 L76.2 56.8 Z"
          fill="none"
          stroke="#7d5330"
          strokeOpacity="0.47"
          strokeWidth="1.1"
        ></path>
        <path
          d="M81.6 59.5 L80.9 63.3 L80.7 67.3 L80.4 71.5 L79.0 75.6 L76.1 78.8 L72.7 81.3 L69.0 83.5 L65.0 84.8 L60.8 84.9 L56.8 84.3 L52.9 84.2 L48.9 83.9 L45.1 82.5 L41.9 80.0 L39.0 77.3 L35.9 74.7 L33.2 71.5 L31.5 67.7 L30.5 63.7 L29.6 59.5 L29.6 55.2 L31.2 51.2 L34.1 47.9 L36.9 45.1 L39.4 42.1 L42.1 39.3 L45.4 37.2 L49.0 35.4 L52.7 33.5 L56.8 32.3 L61.0 32.8 L64.9 34.5 L68.7 36.2 L72.5 37.9 L75.8 40.5 L78.0 44.1 L79.6 47.9 L81.0 51.6 L81.9 55.5 Z"
          fill="none"
          stroke="#7d5330"
          strokeOpacity="0.53"
          strokeWidth="1.1"
        ></path>
        <path
          d="M91.0 59.0 L90.7 64.3 L88.8 69.2 L86.6 73.9 L83.8 78.2 L80.1 81.7 L75.7 84.2 L71.5 86.6 L67.2 89.0 L62.4 90.5 L57.4 90.3 L52.6 89.3 L47.8 88.7 L42.7 87.8 L38.1 85.6 L34.1 82.3 L30.5 78.6 L27.3 74.3 L25.7 69.3 L26.1 64.0 L27.0 59.0 L27.4 54.3 L27.9 49.4 L29.5 44.8 L32.1 40.6 L34.8 36.4 L38.1 32.4 L42.4 29.6 L47.4 28.2 L52.4 27.3 L57.4 26.3 L62.6 26.1 L67.5 27.8 L71.8 30.7 L75.7 33.8 L79.3 37.1 L82.3 40.9 L84.4 45.3 L86.6 49.5 L89.3 54.0 Z"
          fill="none"
          stroke="#7d5330"
          strokeOpacity="0.59"
          strokeWidth="1.1"
        ></path>
        <path
          d="M96.6 58.5 L96.1 64.5 L93.9 70.2 L91.1 75.4 L88.3 80.5 L84.7 85.2 L79.9 88.6 L74.5 90.9 L69.3 93.2 L63.9 96.0 L58.0 97.7 L51.8 97.4 L45.8 96.0 L40.0 93.9 L34.8 90.5 L31.1 85.4 L28.5 79.9 L25.9 74.9 L22.9 69.9 L21.0 64.4 L20.6 58.5 L21.0 52.6 L21.6 46.7 L23.4 40.9 L26.8 35.8 L31.0 31.5 L35.2 27.1 L40.0 23.1 L45.8 21.0 L52.0 20.9 L58.0 21.7 L63.7 22.4 L69.3 23.7 L74.5 26.2 L79.5 29.0 L84.8 31.7 L90.0 35.2 L93.6 40.4 L95.2 46.4 L96.0 52.5 Z"
          fill="none"
          stroke="#7d5330"
          strokeOpacity="0.65"
          strokeWidth="1.1"
        ></path>
        <circle cx="55" cy="61" r="2.4" fill="#6b4524"></circle>
        <path
          d="M104.0 58.0 L103.4 63.1 L102.3 68.1 L100.9 73.0 L98.9 77.7 L96.3 82.0 L93.0 85.9 L89.4 89.4 L85.6 92.7 L81.7 95.7 L77.5 98.4 L72.8 100.3 L67.9 101.4 L62.9 101.9 L58.0 102.0 L53.0 102.1 L48.0 101.8 L43.0 100.9 L38.2 99.2 L33.7 96.7 L29.4 93.8 L25.5 90.5 L21.9 86.8 L19.0 82.5 L17.0 77.7 L15.9 72.7 L15.2 67.8 L14.5 62.9 L14.0 58.0 L13.9 53.0 L14.6 48.1 L16.0 43.3 L17.9 38.7 L20.1 34.2 L22.6 29.8 L25.7 25.7 L29.5 22.3 L33.8 19.5 L38.4 17.3 L43.1 15.4 L47.9 13.7 L52.9 12.4 L58.0 12.0 L63.1 12.6 L68.0 14.1 L72.7 16.0 L77.2 18.1 L81.5 20.5 L85.6 23.4 L89.1 26.9 L92.3 30.7 L95.2 34.6 L98.1 38.7 L100.8 43.0 L102.9 47.8 L104.0 52.8 Z"
          fill="none"
          stroke="#f3d9a4"
          strokeOpacity=".45"
          strokeWidth="1.2"
        ></path>
      </g>
      <path
        d="M22 40 C30 22 50 14 70 16"
        fill="none"
        stroke="#fff6dc"
        strokeOpacity=".22"
        strokeWidth="3"
        strokeLinecap="round"
      ></path>
    </svg>
  );
}

export function ShortRestIcon() {
  return (
    <svg aria-hidden="true" width="30" height="30" viewBox="-12 -12 24 24">
      <path
        d="M-3.2 -9.5 C-8.4 -9.5 -10.6 -5.4 -10.6 -1.4 C-10.6 1.8 -9.2 4 -7.6 5.4 L-7.6 10 L-0.8 10 L-0.8 7.4 C0.6 7.4 1.8 6.8 1.8 5.2 L1.8 3.8 L3.6 3.1 L2 1.1 L3 0.2 C2.8 -5.6 0.6 -9.5 -3.2 -9.5 Z"
        fill="#cfe9ff"
      ></path>
      <path
        d="M-6.6 -6.8 C-5 -8.6 -2.4 -9 -0.4 -8"
        fill="none"
        stroke="#ffffff"
        strokeOpacity=".7"
        strokeWidth="1"
        strokeLinecap="round"
      ></path>
      <path
        d="M-3.8 -2.4 C-2.9 -1.4 -1.4 -1.4 -0.5 -2.4"
        fill="none"
        stroke="#2a4a66"
        strokeWidth="1.1"
        strokeLinecap="round"
      ></path>
      <path
        d="M-4.2 -4.2 C-3 -4.9 -1.5 -4.9 -0.4 -4.3"
        fill="none"
        stroke="#2a4a66"
        strokeWidth=".8"
        strokeLinecap="round"
        opacity=".6"
      ></path>
      <path
        d="M4.4 1.6 C6.6 1.6 7.6 0 9 -1 C10.4 -2 11.8 -1 11.4 0.4 C11 1.6 9.6 1.6 9.2 0.8"
        fill="none"
        stroke="#9ad0ff"
        strokeWidth="1.4"
        strokeLinecap="round"
      ></path>
      <path
        d="M4.6 4.4 C7 5 8.6 4.2 10.6 5.6"
        fill="none"
        stroke="#9ad0ff"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity=".75"
      ></path>
      <path
        d="M4.4 -1.2 C5.8 -1.8 6.6 -2.8 7.2 -4"
        fill="none"
        stroke="#9ad0ff"
        strokeWidth="1"
        strokeLinecap="round"
        opacity=".5"
      ></path>
    </svg>
  );
}

export function LongRestIcon() {
  return (
    <svg aria-hidden="true" width="30" height="30" viewBox="-12 -13 24 25">
      <ellipse cx="0" cy="9.5" rx="10" ry="2" fill="#ff9a4a" opacity=".25"></ellipse>
      <g transform="rotate(-18 0 7)">
        <rect x="-10" y="5.4" width="20" height="3.6" rx="1.8" fill="#7a4a24"></rect>
        <circle cx="9" cy="7.2" r="1.8" fill="#c8945a"></circle>
        <circle cx="9" cy="7.2" r=".8" fill="#7a4a24"></circle>
      </g>
      <g transform="rotate(18 0 7)">
        <rect x="-10" y="5.4" width="20" height="3.6" rx="1.8" fill="#8a5a2b"></rect>
        <circle cx="-9" cy="7.2" r="1.8" fill="#d8a46a"></circle>
        <circle cx="-9" cy="7.2" r=".8" fill="#8a5a2b"></circle>
      </g>
      <path
        d="M0 -11 C3 -7 7 -4 6.5 1 C6.2 4.5 3.5 6.5 0 6.5 C-3.5 6.5 -6.2 4.5 -6.5 1 C-6.8 -2.5 -4.5 -4.5 -3.2 -7 C-2.6 -4.5 -1.6 -3.6 -0.6 -3.4 C-1.4 -6 -1 -8.6 0 -11 Z"
        fill="#ff6a24"
      ></path>
      <path
        d="M0.6 -6.5 C3 -3.6 4.4 -1.4 4.2 1.4 C4 4 2.2 5.4 0 5.4 C-2.4 5.4 -4 3.8 -4 1.6 C-4 -0.6 -2.6 -1.8 -1.8 -3.4 C-1.2 -1.8 -0.4 -1.2 0.4 -1.2 C0 -3 0 -4.8 0.6 -6.5 Z"
        fill="#ffb23c"
      ></path>
      <path
        d="M0.3 -1.5 C1.8 0 2.4 1.4 2.2 2.8 C2 4.2 1 4.8 0 4.8 C-1.2 4.8 -2 4 -2 2.8 C-2 1.4 -1 0.6 0.3 -1.5 Z"
        fill="#fff1b8"
      ></path>
      <circle cx="-5" cy="-8" r=".7" fill="#ffd27a"></circle>
      <circle cx="5.5" cy="-9.5" r=".55" fill="#ffd27a"></circle>
      <circle cx="3" cy="-12" r=".45" fill="#ffe8a8"></circle>
    </svg>
  );
}

export function LevelIcon() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="-10 -10 20 20">
      <path d="M0 9 V-3" stroke="var(--tk-accent-hi, #c8f5a0)" strokeWidth="2.2" strokeLinecap="round"></path>
      <path
        d="M-5 -2 L0 -8 L5 -2"
        fill="none"
        stroke="var(--tk-accent-hi, #c8f5a0)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      ></path>
      <path
        d="M0 3 C-5 2 -7 -1 -6 -4 C-3 -3 -1 0 0 3 Z M0 5 C5 4 7 1 6 -2 C3 -1 1 2 0 5 Z"
        fill="var(--tk-accent, #8fbf6a)"
        opacity=".7"
      ></path>
    </svg>
  );
}

// ───────────── Arcano (prancha "Fantasia arcana: ficha definitiva") ─────────────

/** Arco prateado duplo com estrela dourada de quatro pontas. */
function StarCorner(props: { corner: "tl" | "tr" | "bl" | "br" }) {
  return (
    <svg className={`cv cv-${props.corner}`} aria-hidden="true" viewBox="0 0 86 86">
      <path
        d="M6 84 C6 40 40 6 84 6"
        fill="none"
        stroke="#c8d0e8"
        strokeOpacity=".8"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path d="M16 84 C16 48 48 16 84 16" fill="none" stroke="#8fa8ff" strokeOpacity=".55" strokeWidth="1" />
      <path
        d="M16 4 L18.6 13.4 L28 16 L18.6 18.6 L16 28 L13.4 18.6 L4 16 L13.4 13.4 Z"
        fill="#f0d27a"
        stroke="#6a5418"
        strokeWidth=".6"
      />
      <circle cx="16" cy="16" r="2.2" fill="#fff8dc" />
      <g fill="#c8d0e8">
        <circle cx="10" cy="52" r="1.6" />
        <circle cx="52" cy="10" r="1.6" />
        <circle cx="22" cy="34" r="1.1" />
        <circle cx="34" cy="22" r="1.1" />
      </g>
      <path
        d="M7 66 l4 -3 M66 7 l-3 4 M9 74 h4 M74 9 v4"
        stroke="#8fa8ff"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Selo rúnico dos atributos (anéis prateados, marcas e estrela dourada). */
function RuneSeal(props: { rot: number }) {
  return (
    <svg
      className="logsvg"
      aria-hidden="true"
      width="92"
      height="92"
      viewBox="0 0 116 116"
      style={{ position: "absolute", inset: "0" }}
    >
      <defs>
        <radialGradient id="tk-sealbg" cx=".42" cy=".36" r=".7">
          <stop offset="0" stopColor="#2c3a6e" />
          <stop offset=".7" stopColor="#151b36" />
          <stop offset="1" stopColor="#0a0d1c" />
        </radialGradient>
      </defs>
      <g transform={`rotate(${props.rot} 58 58)`}>
        <circle cx="58" cy="61" r="54" fill="#000" opacity=".35" />
        <circle cx="58" cy="58" r="53" fill="url(#tk-sealbg)" stroke="#c8d0e8" strokeWidth="2.6" />
        <circle cx="58" cy="58" r="46" fill="none" stroke="#8fa8ff" strokeOpacity=".7" strokeWidth="1" />
        <circle
          cx="58"
          cy="58"
          r="49.5"
          fill="none"
          stroke="#8fa8ff"
          strokeOpacity=".35"
          strokeWidth="3"
          strokeDasharray="2 5"
        />
        <g stroke="#c8d0e8" strokeWidth="1.4" strokeLinecap="round">
          <path d="M58 12 v5 M58 99 v5 M12 58 h5 M99 58 h5" />
          <path d="M25.5 25.5 l3 3 M87.5 87.5 l3 3 M90.5 25.5 l-3 3 M25.5 90.5 l3 -3" />
        </g>
        <path
          d="M58 9 l1.6 3.4 l3.4 1.6 l-3.4 1.6 l-1.6 3.4 l-1.6 -3.4 l-3.4 -1.6 l3.4 -1.6 Z"
          fill="#f0d27a"
        />
        <circle cx="58" cy="58" r="30" fill="#8fa8ff" opacity=".08" />
      </g>
      <path
        d="M24 40 C32 24 50 16 70 18"
        fill="none"
        stroke="#ffffff"
        strokeOpacity=".16"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
