import { useEffect, useRef, useState } from "react";
import { usePack, useSheetLayout } from "../../app/layout";
import { reducedMotion } from "../../components/portraitMotion";
import { diceOf, type DieLook } from "./dice3d";
import { useDiceState } from "./DiceTray";
import { DiceOverlay } from "./DiceOverlay";

/*
 * Dados 3D de verdade por cima da ficha (opção "Dados 3D por cima da ficha"), com física: usa a
 * biblioteca dice-box-threejs (MIT, empacotada no app, funciona offline). O número já foi sorteado
 * pelo motor do app; a biblioteca só faz o dado cair com essa face para cima ("2d6@3,5"). Sem
 * WebGL, cai para os dados desenhados em SVG (DiceOverlay).
 */

const COLORS: Record<DieLook, { foreground: string; background: string; outline: string; material: string }> =
  {
    bosque: { foreground: "#fff1d6", background: "#7a4f2a", outline: "#2a1a10", material: "wood" },
    arcano: { foreground: "#fff3c4", background: "#3a4ab8", outline: "#0e1324", material: "glass" },
    forja: { foreground: "#ffd08a", background: "#5c524b", outline: "#1a0c08", material: "metal" },
    cripta: { foreground: "#1e2a22", background: "#d8d2bc", outline: "#7fe0a0", material: "plastic" },
    plain: { foreground: "#ffffff", background: "#2f4f9a", outline: "#0b1a3e", material: "plastic" },
  };
const HOLD_MS = 1800;
const FADE_MS = 400;

interface Box {
  roll: (notation: string) => Promise<unknown>;
  clearDice: () => void;
  updateConfig: (c: Record<string, unknown>) => Promise<void>;
}

export function ThreeDiceOverlay() {
  const dice = useDiceState();
  const themedPack = usePack();
  const look: DieLook = useSheetLayout() === "themed" ? themedPack : "plain";
  const last = dice?.last ?? null;
  const on = dice?.anim === "3d";
  const host = useRef<HTMLDivElement>(null);
  const box = useRef<Promise<Box | null> | null>(null);
  // Sem WebGL (computador muito antigo, testes): usa os dados desenhados em SVG.
  const [failed, setFailed] = useState(
    () => typeof window === "undefined" || !("WebGLRenderingContext" in window),
  );
  const [visible, setVisible] = useState<"hidden" | "shown" | "fading">("hidden");

  // A caixa é criada uma vez (a biblioteca só é carregada quando a opção está ligada).
  const getBox = (): Promise<Box | null> => {
    if (box.current) return box.current;
    box.current = (async () => {
      try {
        const id = "dice-box-3d";
        if (host.current) host.current.id = id;
        const mod = await import("@3d-dice/dice-box-threejs");
        const DiceBox = mod.default as unknown as new (
          sel: string,
          cfg: Record<string, unknown>,
        ) => Box & {
          initialize: () => Promise<void>;
        };
        const b = new DiceBox(`#${id}`, {
          sounds: false,
          shadows: true,
          theme_surface: "default",
          theme_customColorset: { name: `dnd-${look}`, texture: "none", ...COLORS[look] },
          light_intensity: 0.9,
          gravity_multiplier: 400,
          baseScale: 125,
          strength: 1.3,
        });
        await b.initialize();
        return b;
      } catch {
        setFailed(true);
        return null;
      }
    })();
    return box.current;
  };

  useEffect(() => {
    if (!on || !last || reducedMotion() || failed) return;
    const list = diceOf(last.result, 8);
    if (!list.length) return;
    // Agrupa por tipo, na ordem: "1d20+1d20@12,5" (vantagem), "2d6+1d8@3,5,7".
    const groups: Array<{ sides: number; values: number[] }> = [];
    for (const d of list) {
      const g = groups.at(-1);
      if (g && g.sides === d.sides) g.values.push(d.value);
      else groups.push({ sides: d.sides, values: [d.value] });
    }
    const notation =
      groups.map((g) => `${g.values.length}d${g.sides}`).join("+") +
      "@" +
      groups.flatMap((g) => g.values).join(",");
    let alive = true;
    let hide: ReturnType<typeof setTimeout> | undefined;
    let fade: ReturnType<typeof setTimeout> | undefined;
    const seq = last.seq;
    const settle = dice?.setSettling;
    settle?.(seq);
    // Garantia: se a física travar, o resultado aparece mesmo assim.
    const safety = setTimeout(() => settle?.(null), 6000);
    void getBox().then(async (b) => {
      if (!b || !alive) {
        settle?.(null);
        return;
      }
      setVisible("shown");
      try {
        await b.roll(notation);
      } catch {
        settle?.(null);
        return;
      }
      settle?.(null);
      if (!alive) return;
      fade = setTimeout(() => setVisible("fading"), HOLD_MS);
      hide = setTimeout(() => {
        setVisible("hidden");
        b.clearDice();
      }, HOLD_MS + FADE_MS);
    });
    return () => {
      alive = false;
      clearTimeout(hide);
      clearTimeout(fade);
      clearTimeout(safety);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- uma vez por rolagem nova
  }, [on, last, failed]);

  if (!on) return null;
  if (failed) return <DiceOverlay />;
  return (
    <div
      ref={host}
      className="dice-overlay dice-overlay-3d"
      aria-hidden="true"
      data-state={visible}
      style={{ opacity: visible === "shown" ? 1 : 0 }}
    />
  );
}
