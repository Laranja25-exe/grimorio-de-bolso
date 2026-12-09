import { CharacterStateSchema } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { DEFAULT_RIG, lidAt, poseAt, rigGeometry, shade, vitalOf } from "./portraitMotion";

const noBlink = { at: -9999, second: -9999 };

describe("Retrato vivo — cálculos", () => {
  it("geometria: cabeça entre o topo e o pescoço, gira no pescoço, pálpebras sobre os olhos", () => {
    const g = rigGeometry(DEFAULT_RIG);
    expect(g.pivot).toEqual(DEFAULT_RIG.neck);
    expect(g.head.cy + g.head.ry).toBeGreaterThanOrEqual(DEFAULT_RIG.neck.y);
    expect(g.head.cy - g.head.ry).toBeLessThan(DEFAULT_RIG.eyes[0]!.y);
    expect(g.lids).toHaveLength(2);
    for (const [i, lid] of g.lids.entries()) {
      const eye = DEFAULT_RIG.eyes[i]!;
      expect(eye.x).toBeGreaterThan(lid.x);
      expect(eye.x).toBeLessThan(lid.x + lid.w);
      expect(eye.y).toBeGreaterThan(lid.y);
      expect(eye.y).toBeLessThan(lid.y + lid.h);
      expect(lid.angle).toBeCloseTo(0);
    }
  });

  it("olhos marcados ao contrário dão a mesma geometria; olhos inclinados inclinam a pálpebra", () => {
    const swapped = { ...DEFAULT_RIG, eyes: [DEFAULT_RIG.eyes[1]!, DEFAULT_RIG.eyes[0]!] };
    expect(rigGeometry(swapped)).toEqual(rigGeometry(DEFAULT_RIG));
    const tilted = {
      ...DEFAULT_RIG,
      eyes: [
        { x: 0.4, y: 0.4 },
        { x: 0.6, y: 0.44 },
      ],
    };
    expect(rigGeometry(tilted).lids[0]!.angle).toBeGreaterThan(5);
  });

  it("piscada: fecha em 70 ms, abre em 100 ms", () => {
    expect(lidAt(1000, 1000)).toBe(0);
    expect(lidAt(1070, 1000)).toBe(1);
    expect(lidAt(1120, 1000)).toBeCloseTo(0.5);
    expect(lidAt(1200, 1000)).toBe(0);
  });

  it("normal respira e balança; PV baixo respira mais rápido", () => {
    const a = poseAt(1000, DEFAULT_RIG, "ok", noBlink, false);
    const b = poseAt(2000, DEFAULT_RIG, "ok", noBlink, false);
    expect(a.bodyY).not.toBe(b.bodyY);
    expect(a.sway).not.toBe(b.sway);
    expect(a.close).toBe(0);
    // Ciclo de 4,2 s; com PV baixo, 1,7 vez mais rápido: no mesmo instante, fases diferentes.
    const ok = poseAt(1500, DEFAULT_RIG, "ok", noBlink, false).bodyY;
    const low = poseAt(1500, DEFAULT_RIG, "low", noBlink, false).bodyY;
    expect(Math.abs(low - ok)).toBeGreaterThan(0.002);
  });

  it("caído: olhos fechados e cabeça inclinada; morto: imóvel e de olhos fechados", () => {
    const down = poseAt(3000, DEFAULT_RIG, "down", noBlink, false);
    expect(down.close).toBe(1);
    expect(down.sway).toBe(3);
    const dead1 = poseAt(1000, DEFAULT_RIG, "dead", noBlink, false);
    const dead2 = poseAt(5000, DEFAULT_RIG, "dead", noBlink, false);
    expect(dead1).toEqual(dead2);
    expect(dead1.close).toBe(1);
  });

  it("reduzir animações: nada se move, mas o significado (olhos fechados) continua", () => {
    const a = poseAt(1000, DEFAULT_RIG, "ok", { at: 1000, second: -9999 }, true);
    expect(a).toEqual({ bodyY: 0, bodyScaleY: 1, headY: 0, sway: 0, close: 0 });
    expect(poseAt(1000, DEFAULT_RIG, "down", noBlink, true).close).toBe(1);
  });

  it("intensidade zero e piscar desligado: parado e de olhos abertos", () => {
    const still = { ...DEFAULT_RIG, breath: 0, sway: 0, blink: "off" as const };
    const p = poseAt(1735, still, "ok", { at: 1700, second: -9999 }, false);
    expect(p.bodyY === 0).toBe(true);
    expect(p.sway === 0).toBe(true);
    expect(p.close).toBe(0);
  });

  it("estado vem dos PV e da morte", () => {
    const base = { hitPoints: { current: 40, temporary: 0 }, death: { dead: null } };
    type S = Parameters<typeof vitalOf>[0];
    expect(vitalOf(base as unknown as S, 40, "ok")).toBe("ok");
    expect(vitalOf({ ...base, hitPoints: { current: 10, temporary: 0 } } as unknown as S, 40, "ok")).toBe(
      "low",
    );
    expect(vitalOf(base as unknown as S, 40, "dying")).toBe("down");
    expect(vitalOf(base as unknown as S, 40, "stable")).toBe("down");
    expect(vitalOf({ ...base, death: { dead: "failures" } } as unknown as S, 40, "dead")).toBe("dead");
  });

  it("cor da pálpebra: tons mais claros e mais escuros", () => {
    expect(shade("#808080", 0.5)).toBe("#404040");
    expect(shade("#808080", 2)).toBe("#ffffff");
  });

  it("ficha: marcações opcionais (fichas antigas valem) e validadas", () => {
    const shape = CharacterStateSchema.shape.portraitRig;
    expect(shape.parse(undefined)).toBeNull();
    expect(shape.parse(DEFAULT_RIG)).toEqual(DEFAULT_RIG);
    expect(shape.safeParse({ ...DEFAULT_RIG, eyes: [{ x: 0.5, y: 0.5 }] }).success).toBe(false);
    expect(shape.safeParse({ ...DEFAULT_RIG, neck: { x: 1.5, y: 0.5 } }).success).toBe(false);
    expect(shape.safeParse({ ...DEFAULT_RIG, skin: "red" }).success).toBe(false);
    expect(shape.safeParse({ ...DEFAULT_RIG, blink: "sempre" }).success).toBe(false);
  });
});
