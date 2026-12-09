import { useId } from "react";

/**
 * Frasco de PV (pacotes temáticos, guia de design §1.2): só desenho, escondido nos estilos sem
 * pacote. O número continua no campo ao lado; aqui só a altura do líquido mostra a proporção.
 * Envenenado deixa o líquido verde em qualquer visual. PV temporários são uma faixa por cima.
 */
export function HpVessel(props: { current: number; max: number; temporary: number; poisoned: boolean }) {
  const clip = useId();
  const ratio = props.max > 0 ? Math.max(0, Math.min(1, props.current / props.max)) : 0;
  const temp = props.max > 0 ? Math.min(1 - ratio, props.temporary / props.max) : 0;
  const low = ratio > 0 && ratio <= 0.25;
  return (
    <svg
      className="hp-vessel"
      viewBox="0 0 60 84"
      aria-hidden="true"
      data-poisoned={props.poisoned}
      data-low={low}
      data-empty={ratio === 0}
    >
      <defs>
        <clipPath id={clip}>
          <path d="M24 6 h12 v14 c12 5 20 16 20 32 c0 17 -12 28 -26 28 s-26 -11 -26 -28 c0 -16 8 -27 20 -32 Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect className="hp-vessel-back" x="0" y="0" width="60" height="84" />
        <rect
          className="hp-vessel-liquid"
          x="0"
          y="0"
          width="60"
          height="84"
          style={{ transform: `scaleY(${ratio})` }}
        />
        <rect
          className="hp-vessel-temp"
          x="0"
          y="0"
          width="60"
          height="84"
          style={{ transform: `translateY(${-ratio * 84}px) scaleY(${temp})` }}
        />
        <ellipse className="hp-vessel-shine" cx="20" cy="50" rx="5" ry="14" />
      </g>
      <path
        className="hp-vessel-glass"
        d="M24 6 h12 v14 c12 5 20 16 20 32 c0 17 -12 28 -26 28 s-26 -11 -26 -28 c0 -16 8 -27 20 -32 Z"
      />
      <rect className="hp-vessel-cork" x="21" y="1" width="18" height="8" rx="2" />
    </svg>
  );
}
