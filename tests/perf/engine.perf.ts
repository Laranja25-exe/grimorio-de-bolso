/**
 * Medição do motor de regras (M31, prompt mestre §25). Roda no CI do Windows a cada versão e
 * imprime JSON: quanto custa recalcular a ficha inteira e rolar dados. A abertura do app é medida
 * à parte, no próprio app (`tests/perf/measure-app.ps1`).
 * Uso: `pnpm perf:engine` (opcional: caminho de saída como argumento).
 */
import { writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";

const { SRD } = await import("../../packages/content-srd/src/index.ts");
const engine = await import("../../packages/rules-engine/src/index.ts");
const {
  applyAddClass,
  applyLevelUp,
  CHARACTER_SCHEMA_VERSION,
  CharacterStateSchema,
  CryptoRng,
  deriveSheet,
  emptyDetails,
  rollExpression,
} = engine;

const p14 = SRD["2014"];

/** Cenário 15 aprovado: Druida 5 / Guerreiro 3 (2014), montado pelo motor de progressão. */
function scenario15() {
  let s = CharacterStateSchema.parse({
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: "00000000-0000-4000-8000-0000000000f5",
    name: "Medição",
    edition: "2014",
    classes: [{ classId: "druid", level: 5, subclassId: "land", hitPointRolls: [null, null, null, null] }],
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: "acolyte",
    abilityScores: {
      method: "standard-array",
      base: { str: 13, dex: 12, con: 14, int: 10, wis: 15, cha: 8 },
    },
    backgroundAbilityBonuses: null,
    choices: {
      "human-language": ["elvish"],
      "druid-skills": ["medicine", "nature"],
      "druid-asi-4": ["wis", "wis"],
      "druid-land-terrain": ["forest"],
      "acolyte-languages": ["dwarvish", "celestial"],
    },
    hitPoints: { current: null, temporary: 0 },
    details: emptyDetails(),
  });
  s = applyAddClass(s, p14, "fighter");
  s = applyLevelUp(s, p14, 1);
  s = applyLevelUp(s, p14, 1);
  return {
    ...s,
    classes: s.classes.map((c, i) => (i === 1 ? { ...c, subclassId: "champion" } : c)),
    choices: { ...s.choices, "fighter-fighting-style": ["defense"] },
  };
}

function bench(n: number, fn: () => unknown) {
  for (let i = 0; i < Math.min(50, n); i++) fn(); // aquecimento
  const times: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = performance.now();
    fn();
    times.push(performance.now() - a);
  }
  times.sort((x, y) => x - y);
  const round = (v: number) => Math.round(v * 1000) / 1000;
  return {
    runs: n,
    medianMs: round(times[Math.floor(n / 2)]!),
    p95Ms: round(times[Math.floor(n * 0.95)]!),
  };
}

const state = scenario15();
const rng = new CryptoRng();
const result = {
  node: process.version,
  platform: `${process.platform} ${process.arch}`,
  deriveSheet: bench(1000, () => deriveSheet(state, p14)),
  roll8d6: bench(10_000, () => rollExpression("8d6+3", rng)),
};
const json = JSON.stringify(result, null, 2);
console.log(json);
if (process.argv[2]) writeFileSync(process.argv[2], json);
