import { describe, expect, it } from "vitest";
import { SOLIDS } from "./dice3d";

describe("dados em 3D", () => {
  it.each([4, 6, 8, 10, 12, 20])("d%i: uma face por número, faces planas", (sides) => {
    const g = SOLIDS[sides]!;
    expect(g.faces).toHaveLength(sides);
    expect(new Set(g.faces.map((f) => f.num))).toEqual(
      new Set(Array.from({ length: sides }, (_, i) => i + 1)),
    );
    for (const f of g.faces) {
      expect(f.v.length).toBeGreaterThanOrEqual(3);
      const d = f.v.map((i) => g.V[i]!).map((p) => p[0] * f.n[0] + p[1] * f.n[1] + p[2] * f.n[2]);
      for (const x of d) expect(Math.abs(x - d[0]!)).toBeLessThan(1e-6);
    }
  });
});
