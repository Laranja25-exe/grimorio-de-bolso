import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import { collect, deriveSheet, performClassAction, type CharacterState } from "../src";
import { character, scores } from "./helpers";

/*
 * Patrulheiro completo (05/12/2026).
 * - 2014: SRD 5.1 (o livro de referência traz o Patrulheiro Revisado, uma variante). Inimigo
 *   favorito (1º, 6º, 14º) com idioma; terreno favorito (1º, 6º, 10º); Consciência Primitiva (ação +
 *   espaço de patrulheiro); Desaparecer (Esconder como Ação Bônus). Caçador: Presa do Caçador, Táticas
 *   Defensivas, Ataque Múltiplo, Defesa de Caçador Superior (uma opção cada).
 * - 2024 (Livro do Jogador em português): Inimigo Favorito (Marca do Predador sem espaço 2/3/4/5/6
 *   vezes); Errante (+3 m sem Armadura Pesada); Incansável (1d8 + Sab de PV temporários, Sab usos); Véu
 *   da Natureza (Sab usos). Caçador: Presa do Caçador, Táticas Defensivas, Defesa do Caçador Superior.
 */
const ranger = (edition: "2014" | "2024", level: number, choices: Record<string, string[]> = {}) =>
  character({
    edition,
    classId: "ranger",
    level,
    subclassId: level >= 3 ? "hunter" : null,
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: edition === "2014" ? "acolyte" : "soldier",
    abilityScores: { method: "manual", base: scores(10, 16, 14, 8, 16, 10) },
    choices,
  });
const sheetOf = (s: CharacterState) => deriveSheet(s, SRD[s.edition]);
const act = (s: CharacterState, id: string) => sheetOf(s).classActions.find((a) => a.id === id);
const choiceIds = (s: CharacterState) => collect(s, SRD[s.edition]).choices.map((c) => c.choice.id);

describe("Patrulheiro 2014", () => {
  it("inimigo favorito e terreno favorito: novas escolhas no 6º, 10º e 14º", () => {
    expect(choiceIds(ranger("2014", 1))).toEqual(
      expect.arrayContaining([
        "ranger-favored-enemy-1",
        "ranger-favored-enemy-language-1",
        "ranger-favored-terrain-1",
      ]),
    );
    const at14 = choiceIds(ranger("2014", 14));
    for (const id of ["ranger-favored-enemy-6", "ranger-favored-enemy-14", "ranger-favored-terrain-10"])
      expect(at14).toContain(id);
  });

  it("Consciência Primitiva gasta um espaço de magia à escolha", () => {
    const s = ranger("2014", 5);
    const { next } = performClassAction(s, sheetOf(s), "primeval-awareness", {
      slotLevel: 2,
      pack: SRD["2014"],
    });
    expect(sheetOf(next).spellcasting.slots.find((x) => x.level === 2)!.spent).toBe(1);
  });

  it("Caçador: cada opção escolhida vira ação ou dano extra", () => {
    const s = ranger("2014", 15, {
      "hunter-prey": ["colossus-slayer"],
      "hunter-multiattack": ["volley"],
      "hunter-superior-defense": ["uncanny-dodge"],
    });
    const sheet = sheetOf(s);
    expect(sheet.classActions.map((a) => a.id)).toEqual(
      expect.arrayContaining(["volley", "uncanny-dodge", "vanish"]),
    );
    expect(sheet.classActions.map((a) => a.id)).not.toContain("whirlwind-attack");
  });

  it("nada pendente no 20º", () => {
    const sheet = sheetOf(ranger("2014", 20));
    expect(
      sheet.pending.filter((p) => p.source.id.startsWith("ranger/") || p.source.id.startsWith("hunter/")),
    ).toEqual([]);
  });
});

describe("Guardião 2024", () => {
  it("Inimigo Favorito: Marca do Predador sempre preparada; 2, 3, 4, 5 e 6 usos sem espaço", () => {
    const uses = (l: number) =>
      sheetOf(ranger("2024", l)).resources.find((r) => r.id === "favored-enemy")!.max;
    expect([1, 5, 9, 13, 17].map(uses)).toEqual([2, 3, 4, 5, 6]);
    expect(sheetOf(ranger("2024", 1)).spellcasting.alwaysPrepared.map((a) => a.spellId)).toContain(
      "hunters-mark",
    );
  });

  it("Errante: +3 m de deslocamento a partir do 6º", () => {
    expect(sheetOf(ranger("2024", 6)).speedFt.total - sheetOf(ranger("2024", 5)).speedFt.total).toBe(10);
  });

  it("Incansável: 1d8 + Sabedoria de PV temporários, usos = Sabedoria; Véu da Natureza", () => {
    const s = ranger("2024", 14);
    expect(act(s, "tireless-temp")).toMatchObject({ expr: "1d8+3", selfRoll: "temp-hp" });
    expect(sheetOf(s).resources.find((r) => r.id === "natures-veil")!.max).toBe(3);
  });

  it("só o Errante fica parcial no 20º (Escalada e Natação iguais ao Deslocamento ficam com a mesa)", () => {
    const sheet = sheetOf(ranger("2024", 20));
    expect(
      sheet.pending
        .filter((p) => p.source.id.startsWith("ranger/") || p.source.id.startsWith("hunter/"))
        .map((p) => p.source.id),
    ).toEqual(["ranger/roving"]);
  });
});
