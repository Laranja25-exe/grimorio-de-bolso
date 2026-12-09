import type { ContentPack } from "@dnd/content-schema";
import { deriveSheet } from "./derive";
import { applyHealing } from "./health";
import { ResourceError, spendResource } from "./rest";
import type { CharacterState } from "./state";

/**
 * Recursos que curam quem usa (pendência B-15). O motor diz o que rolar e quanto somar; a tela rola
 * (ou o jogador digita o dado físico) e `healWithResource` gasta o uso e aplica a cura de uma vez.
 * - Retomar o Fôlego / Recuperar Fôlego (Guerreiro, 2014 e 2024): 1d10 + nível de Guerreiro.
 * - Integridade Corporal (Mão Aberta): 2014 = 3 × nível de Monge, sem dado; 2024 = dado de Artes
 *   Marciais + modificador de Sabedoria (mínimo 1 PV).
 */
export interface ResourceHealing {
  /** Dado a rolar ("1d10") ou `null` quando a cura é fixa. */
  dice: string | null;
  bonus: number;
  /** Cura mínima (2024 Integridade Corporal: 1). */
  min: number;
  /** "1d10 + 5" / "15". */
  text: string;
}

const levelIn = (state: CharacterState, classId: string) =>
  state.classes.find((c) => c.classId === classId)?.level ?? 0;
const MARTIAL_ARTS_2024: Array<[number, number]> = [
  [1, 6],
  [5, 8],
  [11, 10],
  [17, 12],
];

export function resourceHealing(
  state: CharacterState,
  pack: ContentPack,
  resourceId: string,
): ResourceHealing | null {
  const text = (dice: string | null, bonus: number) =>
    dice ? `${dice}${bonus ? ` ${bonus > 0 ? "+" : "−"} ${Math.abs(bonus)}` : ""}` : String(bonus);
  if (resourceId === "second-wind") {
    const bonus = levelIn(state, "fighter");
    return { dice: "1d10", bonus, min: 0, text: text("1d10", bonus) };
  }
  if (resourceId === "wholeness-of-body") {
    const monk = levelIn(state, "monk");
    if (state.edition === "2014") return { dice: null, bonus: 3 * monk, min: 0, text: text(null, 3 * monk) };
    const die = MARTIAL_ARTS_2024.filter(([l]) => l <= monk).at(-1)![1];
    const wis = deriveSheet(state, pack).abilities.wis.modifier;
    return { dice: `1d${die}`, bonus: wis, min: 1, text: text(`1d${die}`, wis) };
  }
  return null;
}

/** Gasta um uso e cura: `rolled` é o resultado do dado (ignorado quando a cura é fixa). */
export function healWithResource(
  state: CharacterState,
  pack: ContentPack,
  resourceId: string,
  rolled: number | null,
): { next: CharacterState; healed: number; before: number; after: number; max: number } {
  const heal = resourceHealing(state, pack, resourceId);
  if (!heal) throw new ResourceError("unknown-resource", "Este recurso não cura.");
  let roll = 0;
  if (heal.dice) {
    const faces = Number(heal.dice.split("d")[1]);
    if (rolled === null || !Number.isInteger(rolled) || rolled < 1 || rolled > faces) {
      throw new ResourceError("invalid-amount", `Valor ${rolled ?? "—"} impossível em ${heal.dice}.`);
    }
    roll = rolled;
  }
  const amount = Math.max(heal.min, roll + heal.bonus);
  const spent = spendResource(state, deriveSheet(state, pack), resourceId);
  const r = applyHealing(spent, pack, Math.max(1, amount));
  return { next: r.next, healed: r.after - r.before, before: r.before, after: r.after, max: r.max };
}
