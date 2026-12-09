import { usePack } from "../../../app/layout";
import { FRAME_ART } from "./frameArt";

/*
 * Borda dos painéis da ficha temática (quadro "Borda C1 em cada tema"): a própria linha é
 * desenhada no material do pacote (prata com runas andando, galho com cipó, ferro, pedra) e os
 * cantos, o enfeite do topo e o da base ficam centrados em cima dela. Só aparência.
 */

/** Padrões das bordas: uma vez por página (os painéis só apontam para eles). */
export function FrameDefs() {
  const pack = usePack();
  return (
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      focusable="false"
      style={{ position: "absolute" }}
      dangerouslySetInnerHTML={{ __html: `<defs>${FRAME_ART[pack].defs}</defs>` }}
    />
  );
}

const SIDES = ["t", "b", "l", "r"] as const;
const CORNERS = ["tl", "tr", "bl", "br"] as const;

export function PanelFrame(props: { ornament?: boolean }) {
  const pack = usePack();
  const art = FRAME_ART[pack];
  return (
    <span
      className="fx"
      aria-hidden="true"
      style={{ "--fx-h": `${art.h}px`, "--fx-t": `${art.tile}px` } as React.CSSProperties}
    >
      {SIDES.map((side) => {
        const vertical = side === "l" || side === "r";
        return (
          <span key={side} className={`fx-edge fx-${side}`}>
            <span
              className={`fx-track${art.move ? (vertical ? " fx-mv-v" : " fx-mv-h") : ""}${side === "b" || side === "r" ? " fx-rev" : ""}`}
              style={art.move ? { animationDuration: art.move } : undefined}
            >
              <svg width="100%" height="100%">
                <rect width="100%" height="100%" fill={`url(#fx-${pack}-${vertical ? "v" : "h"})`} />
              </svg>
            </span>
          </span>
        );
      })}
      {CORNERS.map((c) => (
        <span
          key={c}
          className={`fx-cn fx-${c}`}
          style={{ transform: art.corners[c].transform }}
          dangerouslySetInnerHTML={{ __html: art.corners[c].svg }}
        />
      ))}
      {props.ornament && (
        <span
          className="fx-mid fx-top"
          style={art.top.style}
          dangerouslySetInnerHTML={{ __html: art.top.svg }}
        />
      )}
      <span
        className="fx-mid fx-bot"
        style={art.bottom.style}
        dangerouslySetInnerHTML={{ __html: art.bottom.svg }}
      />
    </span>
  );
}
