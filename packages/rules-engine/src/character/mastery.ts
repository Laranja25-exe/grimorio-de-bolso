import type {
  Ability,
  ContentPack,
  Name,
  WeaponItem,
  WeaponMastery,
  WeaponProficiency,
} from "@dnd/content-schema";
import type { SourceRef } from "../core/contributions";
import type { Collected } from "./collect";
import { weaponProficient } from "./equipment";
import type { CharacterState } from "./state";

/**
 * Propriedades de maestria de arma (LdJ 2024, cap. 6, "Propriedades de Maestria"). Nomes como no
 * livro em português do usuário; a regra de cada uma está resumida com as nossas palavras.
 * Só existem em 2024: personagens de 2014 nunca têm maestria.
 */
export const MASTERY_NAMES: Record<WeaponMastery, Name> = {
  cleave: { pt: "Trespassar", en: "Cleave" },
  graze: { pt: "Garantido", en: "Graze" },
  nick: { pt: "Ágil", en: "Nick" },
  push: { pt: "Empurrar", en: "Push" },
  sap: { pt: "Drenar", en: "Sap" },
  slow: { pt: "Lentidão", en: "Slow" },
  topple: { pt: "Derrubar", en: "Topple" },
  vex: { pt: "Afligir", en: "Vex" },
};

/** Quando o efeito acontece. */
export type MasteryTrigger = "hit" | "hit-damage" | "miss" | "light-extra";

export interface MasteryInfo {
  id: WeaponMastery;
  name: Name;
  trigger: MasteryTrigger;
  /** O que acontece, em uma frase, já com os números do personagem. */
  summary: string;
  /** Teste de resistência que a maestria força (Derrubar). */
  save: { ability: Ability; dc: number } | null;
  /** Dano fixo da maestria (Garantido: o modificador do ataque; 0 se não for positivo). */
  damage: number | null;
  /** Maestria escolhida pelo personagem para este tipo de arma (senão, só informativa). */
  source: SourceRef;
}

/** Proficiências em arma do personagem (mesma regra de `derive`), para filtrar as escolhas. */
export function weaponProficienciesOf(
  collected: Collected,
  state: CharacterState,
  pack: ContentPack,
): WeaponProficiency[] {
  const out: WeaponProficiency[] = [];
  const add = (kind: string, id: string) => {
    if (kind !== "weapon") return;
    if (id === "simple-weapons") out.push({ type: "category", category: "simple" });
    else if (id === "martial-weapons") out.push({ type: "category", category: "martial" });
    else out.push({ type: "weapon", id });
  };
  collected.resolved.classes.forEach(({ cls }, i) => {
    if (cls) out.push(...(i === 0 ? cls.weapons : cls.multiclass.weapons));
  });
  for (const g of collected.granted) if (g.effect.type === "proficiency") add(g.effect.kind, g.effect.id);
  for (const { choice } of collected.choices) {
    if (choice.type === "proficiency" && choice.kind === "weapon")
      (state.choices[choice.id] ?? []).forEach((id) => add("weapon", id));
  }
  void pack;
  return out;
}

/** Armas (tipos) que podem ser escolhidas numa escolha de Maestria em Arma. */
export function masteryWeaponOptions(
  choice: { meleeOnly: boolean; requiresProficiency: boolean },
  pack: ContentPack,
  collected: Collected,
  state: CharacterState,
): string[] {
  const profs = choice.requiresProficiency ? weaponProficienciesOf(collected, state, pack) : null;
  return pack.items
    .filter((i): i is WeaponItem => i.kind === "weapon")
    .filter((w) => w.mastery !== null)
    .filter((w) => !choice.meleeOnly || !w.ranged)
    .filter((w) => profs === null || weaponProficient(w, profs))
    .map((w) => w.id);
}

/** Tipos de arma com maestria liberada, com a escolha que liberou cada um. */
export function masteredWeapons(collected: Collected, state: CharacterState): Map<string, SourceRef> {
  const out = new Map<string, SourceRef>();
  for (const { choice, source } of collected.choices) {
    if (choice.type !== "weapon_mastery") continue;
    for (const id of state.choices[choice.id] ?? []) if (!out.has(id)) out.set(id, source);
  }
  return out;
}

const metres = (ft: number) => `${((ft / 5) * 1.5).toLocaleString("pt-BR")} m`;

/**
 * Efeito da maestria de uma arma para um ataque, com os números do personagem.
 * `abilityMod`: modificador usado no ataque; `pb`: bônus de proficiência.
 */
export function masteryInfo(
  mastery: WeaponMastery,
  abilityMod: number,
  pb: number,
  source: SourceRef,
): MasteryInfo {
  const name = MASTERY_NAMES[mastery];
  const base = { id: mastery, name, source, save: null, damage: null };
  switch (mastery) {
    case "vex":
      return {
        ...base,
        trigger: "hit-damage",
        summary:
          "Acertou e causou dano: vantagem no seu próximo ataque contra essa criatura até o fim do seu próximo turno.",
      };
    case "sap":
      return {
        ...base,
        trigger: "hit",
        summary:
          "Acertou: a criatura tem desvantagem na próxima jogada de ataque dela antes do início do seu próximo turno.",
      };
    case "slow":
      return {
        ...base,
        trigger: "hit-damage",
        summary: `Acertou e causou dano: pode reduzir o deslocamento da criatura em ${metres(10)} até o início do seu próximo turno (não acumula com outra Lentidão).`,
      };
    case "push":
      return {
        ...base,
        trigger: "hit",
        summary: `Acertou: pode empurrar a criatura até ${metres(10)} para longe de você, se ela for Grande ou menor.`,
      };
    case "topple": {
      const dc = 8 + abilityMod + pb;
      return {
        ...base,
        trigger: "hit",
        save: { ability: "con", dc },
        summary: `Acertou: pode forçar uma salvaguarda de Constituição CD ${dc}; se falhar, a criatura fica Caída.`,
      };
    }
    case "graze": {
      const dmg = Math.max(0, abilityMod);
      return {
        ...base,
        trigger: "miss",
        damage: dmg,
        summary:
          dmg > 0
            ? `Errou: ainda causa ${dmg} de dano do mesmo tipo da arma.`
            : "Errou: causaria dano igual ao modificador do ataque, mas ele não é positivo.",
      };
    }
    case "cleave":
      return {
        ...base,
        trigger: "hit",
        summary: `Acertou corpo a corpo: pode atacar uma segunda criatura a até ${metres(5)} da primeira e ao seu alcance; esse dano não soma o modificador (a menos que seja negativo). Uma vez por turno.`,
      };
    case "nick":
      return {
        ...base,
        trigger: "light-extra",
        summary:
          "O ataque extra da propriedade Leve pode ser feito como parte da ação Atacar, sem gastar a Ação Bônus. Uma vez por turno.",
      };
  }
}
