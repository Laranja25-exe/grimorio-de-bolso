/**
 * Diagnóstico dos módulos (M30, prompt mestre §26): confere que o conteúdo SRD das duas edições
 * carregou e que o motor de regras ainda calcula o cenário 1 aprovado
 * (documentation/tests/cenarios-v0.1.md) com os valores de referência. Roda no próprio app,
 * em milissegundos, sem gravar nada.
 */
import { SRD } from "@dnd/content-srd";
import {
  CHARACTER_SCHEMA_VERSION,
  CharacterStateSchema,
  deriveSheet,
  emptyDetails,
  RULES_ENGINE_VERSION,
} from "@dnd/rules-engine";

export interface ModuleCheck {
  id: "content-2014" | "content-2024" | "engine" | "random";
  ok: boolean;
  /** Resumo para a tela e o relatório (contagens ou o que divergiu). */
  detail: string;
}

/** Cenário 1 aprovado: Guerreiro humano nível 1 (2014). */
const SCENARIO_1 = {
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-00000000d1a6",
  name: "Diagnóstico",
  edition: "2014",
  classes: [{ classId: "fighter", level: 1, subclassId: null, hitPointRolls: [] }],
  race: { raceId: "human", subraceId: null, size: "medium" },
  backgroundId: "acolyte",
  abilityScores: { method: "point-buy", base: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 } },
  backgroundAbilityBonuses: null,
  choices: {
    "fighter-skills": ["athletics", "perception"],
    "human-language": ["elvish"],
    "acolyte-languages": ["dwarvish", "celestial"],
    "fighter-fighting-style": ["defense"],
  },
  hitPoints: { current: null, temporary: 0 },
  details: emptyDetails(),
};

/** Valores de referência do cenário 1 (tabela "Valores derivados"). */
const EXPECTED = {
  "PV máximos": 12,
  CA: 12,
  Iniciativa: 2,
  "Deslocamento (pés)": 30,
  "Bônus de proficiência": 2,
  Força: 16,
  Atletismo: 5,
  "Percepção passiva": 13,
} as const;

function contentCheck(edition: "2014" | "2024"): ModuleCheck {
  try {
    const p = SRD[edition];
    const counts = {
      espécies: p.races.length,
      classes: p.classes.length,
      antecedentes: p.backgrounds.length,
      talentos: p.feats.length,
      itens: p.items.length,
      magias: p.spells.length,
    };
    const ok = p.edition === edition && p.classes.length === 12 && p.spells.length > 0 && p.races.length > 0;
    return {
      id: edition === "2014" ? "content-2014" : "content-2024",
      ok,
      detail: Object.entries(counts)
        .map(([k, v]) => `${v} ${k}`)
        .join(", "),
    };
  } catch (e) {
    return { id: edition === "2014" ? "content-2014" : "content-2024", ok: false, detail: String(e) };
  }
}

function engineCheck(): ModuleCheck {
  try {
    const sheet = deriveSheet(CharacterStateSchema.parse(SCENARIO_1), SRD["2014"]);
    const got: Record<keyof typeof EXPECTED, number> = {
      "PV máximos": sheet.hitPointsMax.total,
      CA: sheet.armorClass.total,
      Iniciativa: sheet.initiative.total,
      "Deslocamento (pés)": sheet.speedFt.total,
      "Bônus de proficiência": sheet.proficiencyBonus.total,
      Força: sheet.abilities.str.total,
      Atletismo: sheet.skills.athletics!.total,
      "Percepção passiva": sheet.passive.perception.total,
    };
    const wrong = (Object.keys(EXPECTED) as Array<keyof typeof EXPECTED>).filter(
      (k) => got[k] !== EXPECTED[k],
    );
    return {
      id: "engine",
      ok: wrong.length === 0,
      detail:
        wrong.length === 0
          ? `motor ${RULES_ENGINE_VERSION}: cenário 1 confere (${Object.keys(EXPECTED).length} valores)`
          : wrong.map((k) => `${k}: ${got[k]} (esperado ${EXPECTED[k]})`).join("; "),
    };
  } catch (e) {
    return { id: "engine", ok: false, detail: String(e) };
  }
}

/** Fonte de aleatoriedade do sistema (usada nas rolagens). */
function randomCheck(): ModuleCheck {
  const ok = typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function";
  return { id: "random", ok, detail: ok ? "crypto.getRandomValues disponível" : "indisponível" };
}

export function runSelfTest(): ModuleCheck[] {
  return [contentCheck("2014"), contentCheck("2024"), engineCheck(), randomCheck()];
}
