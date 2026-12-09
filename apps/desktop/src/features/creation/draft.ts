import type { Choice, ContentPack, Edition } from "@dnd/content-schema";
import {
  ABILITIES,
  CHARACTER_SCHEMA_VERSION,
  collect,
  emptyDetails,
  type Ability,
  type ActiveChoice,
  type CharacterState,
  type SourceRef,
  type ValidationIssue,
  MASTERY_NAMES,
} from "@dnd/rules-engine";

/**
 * Lógica do assistente de criação, separada da tela para ser testada.
 * O rascunho tem a MESMA forma do estado salvo; campos ainda não escolhidos ficam vazios ("" ou 0)
 * e o motor aponta o que falta (modo estrito).
 */

export const STEPS = [
  "edition",
  "race",
  "background",
  "class",
  "abilities",
  "spells",
  "equipment",
  "details",
  "review",
] as const;
export type StepId = (typeof STEPS)[number];

export function newDraft(edition: Edition): CharacterState {
  return {
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: crypto.randomUUID(),
    edition,
    name: "",
    classes: [{ classId: "", level: 1, subclassId: null, hitPointRolls: [] }],
    race: { raceId: "", subraceId: null, size: "medium" },
    backgroundId: "",
    abilityScores: {
      method: "point-buy",
      base: Object.fromEntries(ABILITIES.map((a) => [a, 8])) as Record<Ability, number>,
    },
    backgroundAbilityBonuses: edition === "2024" ? {} : null,
    choices: {},
    portrait: null,
    portraitRig: null,
    portraitFrame: null,
    damageDefenses: [],
    cover: "none",
    rage: null,
    relentlessUses: 0,
    wildShape: null,
    knownForms: [],
    featSpells: {},
    progression: { mode: "milestone", xp: 0 },
    resources: {},
    hitDiceSpent: {},
    conditions: [],
    exhaustion: 0,
    death: { successes: 0, failures: 0, stable: false, dead: null },
    attacks: [],
    combat: null,
    inventory: [],
    coins: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
    spells: [],
    spellSlotsSpent: {},
    pactSlotsSpent: 0,
    concentration: null,
    homebrew: { features: [], adjustments: [], overrides: {} },
    optionalRules: { feats: false },
    hitPoints: { current: null, temporary: 0 },
    details: emptyDetails(),
  };
}

/**
 * Em qual passo cada escolha aparece. Antecedente vem ANTES da classe: assim, ao escolher as perícias
 * da classe, o jogador já vê (desativadas) as que o antecedente e a raça concedem.
 */
export function stepForSource(source: SourceRef, choice: Choice): StepId {
  if (choice.type === "expertise") return "class";
  switch (source.kind) {
    case "race":
    case "subrace":
      return "race";
    case "background":
    case "feat":
      return "background";
    case "rule":
      return "background"; // regra de criação: idiomas (2024)
    case "class":
    case "class-feature":
    case "subclass":
      return "class";
    default:
      return "review";
  }
}

export function stepForIssue(issue: ValidationIssue, choices: ActiveChoice[]): StepId {
  const p = issue.path;
  if (p.startsWith("race")) return "race";
  if (p.startsWith("classes")) return "class";
  if (p.startsWith("backgroundId")) return "background";
  if (p.startsWith("abilityScores") || p.startsWith("backgroundAbilityBonuses")) return "abilities";
  if (p === "edition") return "edition";
  if (p.startsWith("choices.")) {
    const id = p.slice("choices.".length);
    const active = choices.find((c) => c.choice.id === id);
    return active ? stepForSource(active.source, active.choice) : "review";
  }
  return "review";
}

/** Remove respostas a escolhas que deixaram de existir (ex.: trocou a raça). */
export function pruneChoices(state: CharacterState, pack: ContentPack): CharacterState {
  const active = new Set(collect(state, pack).choices.map((c) => c.choice.id));
  const entries = Object.entries(state.choices).filter(([id]) => active.has(id));
  if (entries.length === Object.keys(state.choices).length) return state;
  return { ...state, choices: Object.fromEntries(entries) };
}

export const ABILITY_LABELS: Record<Ability, { short: string; long: string }> = {
  str: { short: "FOR", long: "Força" },
  dex: { short: "DES", long: "Destreza" },
  con: { short: "CON", long: "Constituição" },
  int: { short: "INT", long: "Inteligência" },
  wis: { short: "SAB", long: "Sabedoria" },
  cha: { short: "CAR", long: "Carisma" },
};

/** Nome exibido de uma opção de escolha. */
/** Itens lidos do livro do jogador (M33) têm id `livro-…`: o nome ganha a marca "do seu livro". */
export const isFromBook = (id: string) => id.startsWith("livro-");
export const withBookMark = (id: string, name: string) => (isFromBook(id) ? `${name} (do seu livro)` : name);

export function optionLabel(choice: Choice, id: string, pack: ContentPack): string {
  const named = (list: Array<{ id: string; name: { pt: string } }>) =>
    list.find((x) => x.id === id)?.name.pt ?? id;
  switch (choice.type) {
    case "option": {
      const o = choice.options.find((x) => x.id === id);
      if (!o) return id;
      // Pré-requisito à vista: "Lâmina Sedenta (nível 5; Pacto da Lâmina)".
      const pre = [
        o.prerequisite?.minLevel ? `nível ${o.prerequisite.minLevel}` : "",
        o.prerequisite?.text ?? "",
      ]
        .filter(Boolean)
        .join("; ");
      return pre ? `${o.name.pt} (${pre})` : o.name.pt;
    }
    case "ability_bonus":
    case "ability_increase":
      return ABILITY_LABELS[id as Ability]?.long ?? id;
    case "feat":
      return withBookMark(id, named(pack.feats));
    case "language":
      return named(pack.languages);
    case "expertise":
      return pack.skills.find((s) => s.id === id)?.name.pt ?? named(pack.proficiencies);
    case "weapon_mastery": {
      // "Rapieira — Afligir": o tipo de arma e a maestria que ele libera.
      const w = pack.items.find((i) => i.id === id);
      const m = w?.kind === "weapon" && w.mastery ? MASTERY_NAMES[w.mastery].pt : null;
      return w ? (m ? `${w.name.pt} — ${m}` : w.name.pt) : id;
    }
    case "proficiency":
      if (choice.kind === "skill") return named(pack.skills);
      if (choice.kind === "language") return named(pack.languages);
      if (choice.kind === "skill_or_tool") {
        return pack.skills.find((s) => s.id === id)?.name.pt ?? named(pack.proficiencies);
      }
      return named(pack.proficiencies);
  }
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Instrução da escolha ("Escolha 2 perícias"). */
export function choicePrompt(choice: Choice): string {
  switch (choice.type) {
    case "option":
      return (choice.choose ?? 1) > 1
        ? `Escolha ${choice.choose} opções de ${choice.label.pt}`
        : `Escolha uma opção de ${choice.label.pt}`;
    case "ability_bonus":
      return `Escolha ${plural(choice.choose, "atributo", "atributos")} para +${choice.value}`;
    case "ability_increase":
      return choice.points === 1
        ? `Escolha 1 atributo para +1 (máximo ${choice.cap})`
        : `Aumente um atributo em 2 ou dois atributos em 1 (máximo ${choice.cap})`;
    case "feat":
      return "Escolha 1 talento";
    case "language":
      return `Escolha ${plural(choice.choose, "idioma", "idiomas")}`;
    case "expertise":
      return `Escolha ${plural(choice.choose, "proficiência", "proficiências")} para dobrar o bônus`;
    case "weapon_mastery":
      return `Escolha ${plural(choice.choose, "tipo de arma", "tipos de arma")} para usar a maestria${choice.meleeOnly ? " (corpo a corpo)" : ""}${choice.requiresProficiency ? " (com proficiência)" : ""}. Dá para trocar após um Descanso Longo`;
    case "proficiency": {
      const nouns = {
        skill: ["perícia", "perícias"],
        tool: ["ferramenta ou instrumento", "ferramentas ou instrumentos"],
        language: ["idioma", "idiomas"],
        armor: ["armadura", "armaduras"],
        weapon: ["arma", "armas"],
        saving_throw: ["teste de resistência", "testes de resistência"],
        skill_or_tool: ["perícia ou ferramenta", "perícias ou ferramentas"],
      } as const;
      const [one, many] = nouns[choice.kind];
      return `Escolha ${plural(choice.choose, one, many)}`;
    }
  }
}

/** Quantas respostas a escolha exige (escolhas de opção sempre exigem 1). */
export const choiceCount = (choice: Choice) =>
  choice.type === "option"
    ? (choice.choose ?? 1)
    : choice.type === "ability_increase"
      ? choice.points
      : choice.choose;
