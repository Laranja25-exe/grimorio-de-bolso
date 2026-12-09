import { describe, expect, it } from "vitest";
import { cracksOpen, shardLanding } from "./flasks";

describe("rachaduras do recipiente de PV", () => {
  it("uma a cada quarto de vida perdido", () => {
    expect(cracksOpen(40, 40, 0)).toBe(0);
    expect(cracksOpen(29, 40, 0)).toBe(1);
    expect(cracksOpen(19, 40, 0)).toBe(2);
    expect(cracksOpen(9, 40, 0)).toBe(3);
  });
  it("em 0 PV, mais uma por falha no teste contra a morte (até 6)", () => {
    expect(cracksOpen(0, 40, 0)).toBe(3);
    expect(cracksOpen(0, 40, 2)).toBe(5);
    expect(cracksOpen(0, 40, 3)).toBe(6);
  });
});

describe("cacos no chão", () => {
  it("cada caco para menor, ao pé do recipiente e dentro da largura dele", async () => {
    const { VESSEL_FX } = await import("./vesselFx");
    for (const fx of Object.values(VESSEL_FX)) {
      const land = shardLanding(fx.shards, 158);
      expect(land).toHaveLength(fx.shards.length);
      fx.shards.forEach((sh, i) => {
        const pts = sh.pts
          .trim()
          .split(/\s+/)
          .map((p) => p.split(",").map(Number));
        const xs = pts.map((p) => p[0]!);
        const ys = pts.map((p) => p[1]!);
        const cx = (Math.min(...xs) + Math.max(...xs)) / 2 + land[i]!.dx;
        const cy = (Math.min(...ys) + Math.max(...ys)) / 2 + land[i]!.dy;
        expect(land[i]!.s).toBeLessThan(1);
        expect(cx).toBeGreaterThan(14);
        expect(cx).toBeLessThan(106);
        expect(cy).toBeGreaterThan(140);
        expect(cy).toBeLessThanOrEqual(158);
      });
    }
  });
});
