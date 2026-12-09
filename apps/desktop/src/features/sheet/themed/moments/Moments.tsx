import { characterLevel, type CharacterState, type DerivedSheet } from "@dnd/rules-engine";
import { useEffect, useRef, useState } from "react";
import { usePack } from "../../../../app/layout";
import { reducedMotion } from "../../../../components/portraitMotion";
import { sheetText } from "../../../../i18n/pt-BR/sheet";
import { useDiceState } from "../../../dice/DiceTray";
import { burst, draw, PACK_PARTICLES, rain, rise, seeded, step, type Particle } from "./particles";

const tt = sheetText.themed;

/** Duração do dado rolando no painel de Rolagem (RollPanel): o crítico aparece quando ele para. */
const DIE_LANDS_MS = 1300;

export type MomentKind = "crit" | "fumble" | "damage" | "heal" | "stable" | "dead" | "revive" | "levelup";

const MOMENT_MS: Record<MomentKind, number> = {
  crit: 2400,
  fumble: 2400,
  damage: 900,
  heal: 900,
  stable: 2400,
  dead: 3200,
  revive: 2400,
  levelup: 2400,
};

interface Shown {
  id: number;
  kind: MomentKind;
  text: string | null;
}

/**
 * Momentos animados da ficha temática (guia de design §1.3), com a cara de cada pacote. Uma camada
 * por cima da ficha, sem cliques (`pointer-events: none`) e escondida do leitor de tela — o que
 * aconteceu já está escrito na ficha (resultado da rolagem, PV, estado). Os momentos vêm das
 * mudanças: rolagem nova com 20 ou 1 natural, PV que caem ou sobem, estado (estável, morto, de volta)
 * e nível. Com "reduzir animações", nada se move; o que tem significado continua parado (a ficha em
 * cinza na morte, os selos de crítico no resultado).
 */
export function Moments(props: { state: CharacterState; sheet: DerivedSheet }) {
  const pack = usePack();
  const look = PACK_PARTICLES[pack];
  const dice = useDiceState();
  const canvas = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particle[]>([]);
  const raf = useRef(0);
  const ambient = useRef(false);
  const counter = useRef(0);
  const [shown, setShown] = useState<Shown | null>(null);

  const status = props.sheet.health.status;
  const hp = props.state.hitPoints.current ?? props.sheet.hitPointsMax.total;
  const level = characterLevel(props.state);

  // Laço de desenho: roda enquanto houver partículas (ou a chuva lenta da morte).
  const run = () => {
    if (raf.current) return;
    let last = performance.now();
    let acc = 0;
    let dropT = 0;
    const r = seeded(Date.now());
    const frame = (now: number) => {
      const c = canvas.current;
      const ctx = c?.getContext("2d");
      if (!c || !ctx) {
        raf.current = 0;
        return;
      }
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      acc += Math.min(100, now - last);
      dropT += now - last;
      last = now;
      while (acc >= 16) {
        particles.current = step(particles.current, h);
        acc -= 16;
      }
      if (ambient.current && dropT > 450) {
        dropT = 0;
        particles.current.push(...rain(look.dead, w, 2, r, true));
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const p of particles.current) draw(ctx, p);
      if (particles.current.length || ambient.current) raf.current = requestAnimationFrame(frame);
      else raf.current = 0;
    };
    raf.current = requestAnimationFrame(frame);
  };

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const play = (kind: MomentKind, text: string | null = null) => {
    if (reducedMotion()) return;
    counter.current += 1;
    setShown({ id: counter.current, kind, text });
    const w = window.innerWidth;
    const h = window.innerHeight;
    const r = seeded(counter.current * 7919 + Date.now());
    const flask = document.querySelector(".tk-flask")?.getBoundingClientRect();
    const fx = flask ? flask.left + flask.width / 2 : w * 0.15;
    const fy = flask ? flask.top + flask.height * 0.55 : h * 0.5;
    const add = (list: Particle[]) => particles.current.push(...list);
    switch (kind) {
      case "crit":
        add(burst(look.up, w / 2, h * 0.42, 110, r, 12));
        break;
      case "fumble":
        add(rain(look.down, w, 70, r));
        break;
      case "levelup":
        add(burst(look.up, w / 2, h * 0.45, 90, r, 10));
        break;
      case "revive":
        add(rise(look.up, w / 2, h * 0.85, w * 0.25, 80, r));
        break;
      case "stable":
        add(rise(look.up, fx, fy, 90, 36, r));
        break;
      case "heal":
        add(rise(look.up, fx, fy, 70, 22, r));
        break;
      case "dead":
        add(rain(look.dead, w, 40, r, true));
        break;
      case "damage":
        break;
    }
    run();
  };

  // Rolagem nova com 20 ou 1 natural: crítico ou falha, quando o dado para de rolar. Só as rolagens
  // feitas depois de a ficha abrir (o contador começa no que já havia).
  const pendingMoment = useRef<{ seq: number; kind: "crit" | "fumble" } | null>(null);
  const lastSeq = useRef(dice?.last?.seq ?? 0);
  useEffect(() => {
    const last = dice?.last;
    if (!last || last.seq <= lastSeq.current) return;
    lastSeq.current = last.seq;
    const r = last.result;
    if (r.kind !== "d20") return;
    const kind = r.natural === 20 ? "crit" : r.natural === 1 ? "fumble" : null;
    if (!kind) return;
    // Dados 3D por cima da ficha: espera o dado parar (o efeito abaixo dispara).
    if (dice?.anim === "3d" && !reducedMotion() && "WebGLRenderingContext" in window) {
      pendingMoment.current = { seq: last.seq, kind };
      // Sem dado 3D na tela (sem WebGL), o aviso sai mesmo assim depois de um tempo.
      const fallback = setTimeout(() => {
        if (pendingMoment.current?.seq !== last.seq) return;
        pendingMoment.current = null;
        play(kind, kind === "crit" ? tt.crit : tt.fumble);
      }, 6500);
      return () => clearTimeout(fallback);
    }
    const delay = dice?.animate && !reducedMotion() ? DIE_LANDS_MS : 0;
    const timer = setTimeout(() => play(kind, kind === "crit" ? tt.crit : tt.fumble), delay);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só quando chega uma rolagem nova
  }, [dice?.last?.seq]);
  useEffect(() => {
    const p = pendingMoment.current;
    if (!p || dice?.settling === p.seq) return;
    pendingMoment.current = null;
    play(p.kind, p.kind === "crit" ? tt.crit : tt.fumble);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- quando o dado 3D para
  }, [dice?.settling]);

  // Mudanças da ficha: PV, estado e nível (a primeira leitura só guarda os valores).
  const prev = useRef<{ id: string; hp: number; status: string; level: number } | null>(null);
  useEffect(() => {
    const before = prev.current;
    prev.current = { id: props.state.id, hp, status, level };
    if (!before || before.id !== props.state.id) return;
    if (level > before.level) play("levelup", tt.moments.level(level));
    else if (before.status !== "dead" && status === "dead") play("dead", tt.moments.dead);
    else if (before.status === "dead" && status !== "dead") play("revive", tt.moments.revived);
    else if (before.status === "dying" && status === "stable") play("stable", tt.moments.stable);
    else if (hp < before.hp) play("damage");
    else if (hp > before.hp) play("heal");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reage às mudanças de PV, estado e nível
  }, [props.state.id, hp, status, level]);

  // O texto e o clarão somem no fim da animação (mesmas durações do CSS em moments.css). Por tempo, e
  // não pelo fim da animação, porque com "reduzir animações" ligado no meio ela não chega ao fim.
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(null), MOMENT_MS[shown.kind] + 100);
    return () => clearTimeout(timer);
  }, [shown]);

  // Morto: folhas secas (cinzas, estrelas apagadas…) caindo devagar enquanto durar.
  useEffect(() => {
    ambient.current = status === "dead" && !reducedMotion();
    if (ambient.current) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- liga e desliga com o estado
  }, [status]);

  return (
    <div className="tk-moments" aria-hidden="true">
      <canvas ref={canvas} className="tk-moments-canvas" />
      {shown && (
        <div key={shown.id} className="tk-moment" data-kind={shown.kind}>
          <div className="tk-moment-fx" />
          {shown.text && <div className="tk-moment-text">{shown.text}</div>}
        </div>
      )}
    </div>
  );
}
