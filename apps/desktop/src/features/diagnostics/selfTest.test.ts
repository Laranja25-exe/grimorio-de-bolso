import { describe, expect, it } from "vitest";
import { runSelfTest } from "./selfTest";

describe("M30 — diagnóstico dos módulos", () => {
  it("conteúdo das duas edições, motor (cenário 1) e aleatoriedade conferem", () => {
    const checks = runSelfTest();
    expect(checks.map((c) => c.id)).toEqual(["content-2014", "content-2024", "engine", "random"]);
    for (const c of checks) expect(c.ok, `${c.id}: ${c.detail}`).toBe(true);
    expect(checks[0]!.detail).toMatch(/12 classes/);
    expect(checks[2]!.detail).toMatch(/cenário 1 confere \(8 valores\)/);
  });
});
