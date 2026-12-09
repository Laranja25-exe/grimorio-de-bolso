import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  deriveSheet,
  initiativeRefresh,
  performClassAction,
  spendResource,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/*
 * Monge completo (04/12/2026). Conferido nos Livros do Jogador em português:
 * - 2014: Rajada de Golpes, Defesa Paciente, Passo do Vento (1 chi, Ação Bônus); CD de Chi = 8 +
 *   proficiência + Sabedoria; Defletir Projéteis 1d10 + Des + nível; Queda Lenta 5 × nível; Ataque
 *   Atordoante (1 chi, Constituição); Pureza Corporal (imune a venenos); Corpo Vazio (4 chi; 8 para
 *   Projeção Astral); Autoaperfeiçoamento (sem chi ao rolar iniciativa: 4). Mão Aberta: Integridade
 *   Corporal 3 × nível, Palma Vibrante (3 chi; 10d10 necrótico).
 * - 2024: Foco (Desengajar/Correr grátis; 1 ponto para as versões completas); Metabolismo Incomum
 *   (iniciativa: todos os pontos e dado de Artes Marciais + nível em PV); Defletir Ataques; Foco
 *   Aprimorado (três golpes; PV temporários = 2 dados de Artes Marciais); Foco Perfeito (volta a 4);
 *   Defesa Superior (3 pontos). Mão Espalmada: Integridade Corporal (dado + Sab, usos = Sab), Palma
 *   Vibrante (4 pontos; 10d12 Energético).
 */
const monk = (edition: "2014" | "2024", level: number) =>
  character({
    edition,
    classId: "monk",
    level,
    subclassId: level >= 3 ? (edition === "2014" ? "open-hand" : "warrior-of-the-open-hand") : null,
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "soldier",
    // Destreza 16, Sabedoria 16 (+1 do Humano 2014 em tudo).
    abilityScores: { method: "manual", base: scores(10, 16, 14, 8, 16, 10) },
    choices: {},
  });
const pack = (s: CharacterState) => SRD[s.edition];
const sheetOf = (s: CharacterState) => deriveSheet(s, pack(s));
const act = (s: CharacterState, id: string) => sheetOf(s).classActions.find((a) => a.id === id);
const available = (s: CharacterState, id: string) => sheetOf(s).resources.find((r) => r.id === id)!.available;

describe("Monge 2014", () => {
  it("chi: três ações de Ação Bônus e a CD de Chi (8 + 2 + Sab 3 = 13)", () => {
    const s = monk("2014", 2);
    const sheet = sheetOf(s);
    expect(
      ["flurry-of-blows", "patient-defense", "step-of-the-wind"].map(
        (id) => sheet.classActions.find((a) => a.id === id)?.slot,
      ),
    ).toEqual(["bonus", "bonus", "bonus"]);
    expect(sheet.featureDcs.find((d) => d.id === "ki-dc")!.value.total).toBe(13);
    const { next } = performClassAction(s, sheet, "flurry-of-blows");
    expect(available(next, "ki")).toBe(1);
  });

  it("Defletir Projéteis: 1d10 + Des + nível; Queda Lenta: 5 × nível; Ataque Atordoante com a CD", () => {
    expect(act(monk("2014", 5), "deflect-missiles")?.expr).toBe("1d10+8");
    expect(act(monk("2014", 5), "slow-fall")).toMatchObject({ pool: 25, poolKind: "reduce" });
    expect(act(monk("2014", 5), "stunning-strike")).toMatchObject({ resourceId: "ki", dc: 14 });
  });

  it("Corpo Vazio gasta 4 chi (8 para Projeção Astral)", () => {
    const s = monk("2014", 18);
    expect(act(s, "empty-body")?.cost).toBe(4);
    const { next } = performClassAction(s, sheetOf(s), "empty-body-astral");
    expect(available(next, "ki")).toBe(10);
  });

  it("Pureza Corporal: imune a Envenenado e a dano venenoso", () => {
    const sheet = sheetOf(monk("2014", 10));
    expect(sheet.conditionImmunities.map((c) => c.id)).toContain("poisoned");
  });

  it("Autoaperfeiçoamento: só volta a 4 se o chi acabou", () => {
    const s = monk("2014", 20);
    const sheet = sheetOf(s);
    const empty = spendResource(s, sheet, "ki", 20);
    expect(available(initiativeRefresh(empty, sheetOf(empty)).next, "ki")).toBe(4);
    const some = spendResource(s, sheet, "ki", 18);
    expect(available(initiativeRefresh(some, sheetOf(some)).next, "ki")).toBe(2);
  });

  it("Mão Aberta: Integridade Corporal cura 3 × nível; Palma Vibrante 3 chi e 10d10", () => {
    expect(act(monk("2014", 6), "wholeness-of-body-heal")).toMatchObject({ pool: 18, poolKind: "self-heal" });
    expect(act(monk("2014", 17), "quivering-palm")?.cost).toBe(3);
    expect(act(monk("2014", 17), "quivering-palm-end")?.expr).toBe("10d10");
  });

  it("nada pendente: o que não está na ficha fica marcado como da mesa", () => {
    const sheet = sheetOf(monk("2014", 20));
    expect(
      sheet.pending.filter((p) => p.source.id.startsWith("monk/") || p.source.id.startsWith("open-hand/")),
    ).toEqual([]);
    expect(sheet.manual.map((m) => m.name.pt)).toContain("Tranquilidade");
    expect(sheet.evasion).not.toBeNull();
  });
});

describe("Monge 2024", () => {
  it("Foco: Desengajar e Correr grátis; versões completas gastam 1 ponto; CD de Foco", () => {
    const sheet = sheetOf(monk("2024", 2));
    expect(sheet.classActions.find((a) => a.id === "patient-defense-free")?.resourceId).toBe("none");
    expect(sheet.classActions.find((a) => a.id === "step-of-the-wind")?.resourceId).toBe("focus-points");
    expect(sheet.featureDcs.find((d) => d.id === "focus-dc")!.value.total).toBe(13);
  });

  it("Metabolismo Incomum: dado de Artes Marciais + nível e todos os Pontos de Foco de volta", () => {
    const s = monk("2024", 5);
    expect(act(s, "uncanny-metabolism-use")).toMatchObject({ expr: "1d8+5", selfRoll: "heal" });
    const spent = spendResource(s, sheetOf(s), "focus-points", 5);
    const { next } = performClassAction(spent, sheetOf(spent), "uncanny-metabolism-use");
    expect(available(next, "focus-points")).toBe(5);
    expect(available(next, "uncanny-metabolism")).toBe(0);
  });

  it("Defletir Ataques e redirecionar: 2 dados de Artes Marciais + Des, com a CD de Foco", () => {
    expect(act(monk("2024", 3), "deflect-attacks")?.expr).toBe("1d10+6");
    expect(act(monk("2024", 5), "deflect-attacks-redirect")).toMatchObject({ expr: "2d8+3", dc: 14 });
  });

  it("Foco Aprimorado (10º) troca as ações: três golpes e PV temporários na Defesa Paciente", () => {
    expect(act(monk("2024", 9), "flurry-of-blows")?.summary).toMatch(/^Dois/);
    expect(act(monk("2024", 10), "flurry-of-blows")?.summary).toMatch(/^Três/);
    expect(act(monk("2024", 10), "patient-defense")).toMatchObject({ expr: "2d8", selfRoll: "temp-hp" });
  });

  it("Foco Perfeito volta a 4 com 3 ou menos; Defesa Superior gasta 3", () => {
    const s = monk("2024", 18);
    const some = spendResource(s, sheetOf(s), "focus-points", 16);
    expect(available(initiativeRefresh(some, sheetOf(some)).next, "focus-points")).toBe(4);
    expect(act(s, "superior-defense")?.cost).toBe(3);
  });

  it("Mão Espalmada: Integridade Corporal dado + Sab (usos = Sab); Palma Vibrante 4 pontos e 10d12", () => {
    const s = monk("2024", 17);
    expect(act(s, "wholeness-of-body-heal")).toMatchObject({ expr: "1d12+3", slot: "bonus" });
    expect(sheetOf(s).resources.find((r) => r.id === "wholeness-of-body")!.max).toBe(3);
    expect(act(s, "quivering-palm")?.cost).toBe(4);
    expect(act(s, "quivering-palm-end")?.expr).toBe("10d12");
  });
});
