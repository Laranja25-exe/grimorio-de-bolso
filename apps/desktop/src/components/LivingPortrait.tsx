import { frameStyle, type PortraitFrame } from "./portraitFrame";
import { useEffect, useRef, type CSSProperties } from "react";
import {
  BLINK_GAP,
  poseAt,
  reducedMotion,
  rigGeometry,
  shade,
  type PortraitRig,
  type Vital,
} from "./portraitMotion";

const pct = (v: number) => `${(v * 100).toFixed(2)}%`;

/**
 * Retrato que respira, balança a cabeça e pisca (guia de design §1.4). Duas camadas da mesma
 * imagem: o corpo, que sobe e desce, e a cabeça (recortada em elipse de borda suave), que gira em
 * torno do pescoço e leva as pálpebras. A pose é escrita em variáveis CSS a cada quadro, sem
 * re-renderizar o React.
 */
export function LivingPortrait(props: {
  src: string;
  rig: PortraitRig;
  vital: Vital;
  className: string;
  edition?: "2014" | "2024";
  /** Enquadramento: o quadrado da imagem que aparece (as marcas são frações dele). */
  frame?: PortraitFrame | null | undefined;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { rig, vital } = props;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const blinks = { at: -9999, second: -9999, next: performance.now() + 1500 };
    let raf = 0;
    const frame = (now: number) => {
      const reduce = reducedMotion();
      if (!reduce && rig.blink !== "off" && vital !== "down" && vital !== "dead" && now > blinks.next) {
        const [min, spread] = BLINK_GAP[rig.blink];
        blinks.at = now;
        blinks.second = Math.random() < 0.18 ? now + 260 : -9999; // às vezes pisca duas vezes
        blinks.next = now + min + Math.random() * spread;
      }
      const p = poseAt(now, rig, vital, blinks, reduce);
      el.style.setProperty("--lv-by", String(p.bodyY));
      el.style.setProperty("--lv-bsy", String(p.bodyScaleY));
      el.style.setProperty("--lv-hy", String(p.headY));
      el.style.setProperty("--lv-sw", `${p.sway}deg`);
      el.style.setProperty("--lv-close", String(p.close));
      // Parado (reduzir animações ou morto): um quadro basta.
      if (!reduce && vital !== "dead") raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [rig, vital]);

  const view = frameStyle(props.frame);
  const g = rigGeometry(rig);
  const mask = `radial-gradient(ellipse ${pct(g.head.rx)} ${pct(g.head.ry)} at ${pct(g.head.cx)} ${pct(g.head.cy)}, #000 74%, transparent 100%)`;
  const headStyle: CSSProperties = {
    maskImage: mask,
    WebkitMaskImage: mask,
    transformOrigin: `${pct(g.pivot.x)} ${pct(g.pivot.y)}`,
  };
  const lidColor = {
    "--lv-skin": rig.skin,
    "--lv-skin-hi": shade(rig.skin, 1.12),
    "--lv-skin-lo": shade(rig.skin, 0.9),
    "--lv-lash": shade(rig.skin, 0.32),
  } as CSSProperties;

  return (
    <div
      ref={ref}
      className={`${props.className} portrait-living`}
      data-vital={vital}
      data-edition={props.edition}
      aria-hidden="true"
    >
      <div className="lv-body">
        <img src={props.src} alt="" style={view} />
      </div>
      <div className="lv-head" style={headStyle}>
        <img src={props.src} alt="" style={view} />
        {g.lids.map((l, i) => (
          <span
            key={i}
            className="lv-lid"
            style={{
              ...lidColor,
              left: pct(l.x),
              top: pct(l.y),
              width: pct(l.w),
              height: pct(l.h),
              transform: `rotate(${l.angle.toFixed(1)}deg)`,
            }}
          >
            <i />
          </span>
        ))}
      </div>
    </div>
  );
}
