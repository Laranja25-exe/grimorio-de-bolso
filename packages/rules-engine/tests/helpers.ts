import type { Ability } from "../src";
import { CHARACTER_SCHEMA_VERSION, CharacterStateSchema, emptyDetails, type CharacterState } from "../src";

type Scores = [str: number, dex: number, con: number, int: number, wis: number, cha: number];

export const scores = (...v: Scores): Record<Ability, number> => ({
  str: v[0],
  dex: v[1],
  con: v[2],
  int: v[3],
  wis: v[4],
  cha: v[5],
});

/** Monta um estado de personagem válido pelo schema (falha o teste se o estado em si estiver malformado). */
export function character(
  partial: Pick<CharacterState, "edition" | "race" | "backgroundId" | "abilityScores" | "choices"> & {
    classId: string;
    subclassId?: string | null;
    level?: number;
    /** PV de cada nível depois do 1º (`null` = fixo). Padrão: todos fixos. */
    hitPointRolls?: Array<number | null>;
    backgroundAbilityBonuses?: CharacterState["backgroundAbilityBonuses"];
  },
): CharacterState {
  return CharacterStateSchema.parse({
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: "00000000-0000-4000-8000-000000000001",
    name: "Teste",
    edition: partial.edition,
    classes: [
      {
        classId: partial.classId,
        level: partial.level ?? 1,
        subclassId: partial.subclassId ?? null,
        hitPointRolls: partial.hitPointRolls ?? [],
      },
    ],
    race: partial.race,
    backgroundId: partial.backgroundId,
    abilityScores: partial.abilityScores,
    backgroundAbilityBonuses: partial.backgroundAbilityBonuses ?? null,
    choices: partial.choices,
    hitPoints: { current: null, temporary: 0 },
    details: emptyDetails(),
  });
}
