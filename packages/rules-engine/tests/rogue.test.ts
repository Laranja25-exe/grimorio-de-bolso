import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  addItem,
  checkContext,
  deriveSheet,
  rollCheck,
  setEquipped,
  type CharacterState,
  type Rng,
} from "../src";
import { character, scores } from "./helpers";

/*
 * Ladino completo (05/12/2026).
 * - 2014 (SRD 5.1): Ataque Furtivo 1d6 a cada dois níveis, arma de acuidade ou à distância; Ação
 *   Ardilosa; Esquiva Sobrenatural; Evasão; Talento Confiável (d20 mínimo 10 em perícia proficiente);
 *   Golpe de Sorte. Ladrão: Mãos Rápidas, Furtividade Suprema (vantagem em Furtividade movendo metade).
 * - 2024 (Livro do Jogador em português): Mira Firme; Golpe Astuto (CD = 8 + Des + proficiência;
 *   Envenenar, Tropeço, Retirada); Golpes Sujos (Aturdir, Nocaute, Obscurecer); Talento Confiável no 7º.
 */
const rogue = (edition: "2014" | "2024", level: number) =>
  character({
    edition,
    classId: "rogue",
    level,
    subclassId: level >= 3 ? "thief" : null,
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "soldier",
    abilityScores: { method: "manual", base: scores(10, 16, 14, 12, 12, 10) },
    choices: {},
  });
const fixedRng = (values: number[]): Rng => ({
  roll: () => {
    const v = values.shift();
    if (v === undefined) throw new Error("sem valores");
    return v;
  },
});
const sheetOf = (s: CharacterState) => deriveSheet(s, SRD[s.edition]);
const armed = (s: CharacterState, itemId: string) =>
  setEquipped(addItem(s, SRD[s.edition], "w", itemId), SRD[s.edition], "w", true).next;
const line = (s: CharacterState, name: string) => sheetOf(s).attacks.find((a) => a.name.pt === name);

describe("Ataque Furtivo", () => {
  it("1d6 no 1º, 3d6 no 5º, 10d6 no 19º; botão na linha da arma", () => {
    const dice = (l: number) =>
      line(armed(rogue("2014", l), "rapier"), "Rapieira")?.extras?.find((x) => x.id === "sneak-attack")?.dice;
    expect([1, 5, 19].map(dice)).toEqual(["1d6", "3d6", "10d6"]);
  });

  it("só arma de acuidade ou à distância: não aparece na clava grande", () => {
    const club = line(armed(rogue("2014", 5), "greatclub"), "Clava Grande");
    expect(club?.extras?.some((x) => x.id === "sneak-attack") ?? false).toBe(false);
  });
});

describe("Ladino 2014", () => {
  it("Ação Ardilosa e Esquiva Sobrenatural; Evasão no 7º", () => {
    const sheet = sheetOf(rogue("2014", 7));
    expect(sheet.classActions.filter((a) => a.id.startsWith("cunning-")).map((a) => a.slot)).toEqual([
      "bonus",
      "bonus",
      "bonus",
    ]);
    expect(sheet.classActions.find((a) => a.id === "uncanny-dodge")?.slot).toBe("reaction");
    expect(sheet.evasion).not.toBeNull();
    expect(sheetOf(rogue("2014", 6)).evasion).toBeNull();
  });

  it("Talento Confiável: um 3 no d20 vale 10 numa perícia proficiente", () => {
    const s = { ...rogue("2014", 11) };
    const sheet = sheetOf(s);
    const skill = Object.entries(sheet.skills).find(([, v]) => v.proficient)![0];
    const r = rollCheck(
      checkContext(s, SRD["2014"], sheet, { kind: "skill", id: skill }),
      "normal",
      fixedRng([3]),
    );
    expect(r.total).toBe(10 + sheet.skills[skill]!.total);
    expect(r.floor?.rolled).toBe(3 + sheet.skills[skill]!.total);
    // Sem o talento (10º), fica o 3.
    const s10 = rogue("2014", 10);
    const r10 = rollCheck(
      checkContext(s10, SRD["2014"], sheetOf(s10), { kind: "skill", id: skill }),
      "normal",
      fixedRng([3]),
    );
    expect(r10.total).toBe(3 + sheetOf(s10).skills[skill]!.total);
  });

  it("nada pendente no 20º", () => {
    const sheet = sheetOf(rogue("2014", 20));
    expect(
      sheet.pending.filter((p) => p.source.id.startsWith("rogue/") || p.source.id.startsWith("thief/")),
    ).toEqual([]);
  });
});

describe("Ladino 2024", () => {
  it("Golpe Astuto com a CD de Destreza; Golpes Sujos no 14º", () => {
    const s = rogue("2024", 14);
    const sheet = sheetOf(s);
    const dc = sheet.featureDcs.find((d) => d.id === "cunning-strike-dc")!.value.total;
    expect(dc).toBe(8 + sheet.abilities.dex.modifier + 5);
    expect(sheet.classActions.find((a) => a.id === "devious-knock-out")?.dc).toBe(dc);
    expect(sheetOf(rogue("2024", 13)).classActions.some((a) => a.id === "devious-knock-out")).toBe(false);
  });

  it("Talento Confiável já no 7º; Mira Firme no 3º", () => {
    expect(sheetOf(rogue("2024", 7)).reliableTalent?.value).toBe(10);
    expect(sheetOf(rogue("2024", 3)).classActions.find((a) => a.id === "steady-aim")?.slot).toBe("bonus");
  });

  it("nada pendente no 20º", () => {
    const sheet = sheetOf(rogue("2024", 20));
    expect(
      sheet.pending.filter((p) => p.source.id.startsWith("rogue/") || p.source.id.startsWith("thief/")),
    ).toEqual([]);
  });
});
