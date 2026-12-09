import type { Effect, Name } from "@dnd/content-schema";
import type { MechanicsPatch } from "./progression";

type ResourceEffect = Extract<Effect, { type: "resource" }>;
type Max = ResourceEffect["max"];

type ActionEffect = Extract<Effect, { type: "resource_action" }>;
/** Ação de classe (aparece em "Ações de classe" com o gasto, o turno e o dado). */
export const classAction = (
  id: string,
  name: Name,
  resourceId: string,
  slot: ActionEffect["slot"],
  summary: string,
  extra: Partial<Omit<ActionEffect, "type" | "id" | "name" | "resource" | "slot" | "summary">> = {},
): ActionEffect => ({
  type: "resource_action",
  id,
  name,
  resource: resourceId,
  slot,
  roll: false,
  spend: "always",
  summary,
  ...extra,
});

/** Monta o efeito de recurso (marco M14). Descanso longo sempre recupera tudo. */
export const resource = (
  id: string,
  name: Name,
  max: Max,
  shortRest: ResourceEffect["shortRest"],
  extra: {
    unit?: ResourceEffect["unit"];
    shortRestAllFromLevel?: number;
    die?: Array<[number, number]>;
  } = {},
): ResourceEffect => ({
  type: "resource",
  id,
  name,
  unit: extra.unit ?? "uses",
  max,
  shortRest,
  ...(extra.shortRestAllFromLevel ? { shortRestAllFromLevel: extra.shortRestAllFromLevel } : {}),
  ...(extra.die ? { die: extra.die } : {}),
});
export const table = (...steps: Array<[number, number | null]>): Max => ({ kind: "table", steps });
export const byAbility = (ability: "cha" | "wis" | "int", plus = 0, min = 1): Max => ({
  kind: "ability",
  ability,
  plus,
  min,
});
export const byLevel = (multiplier = 1): Max => ({ kind: "class-level", multiplier });

/** Patch que só registra o recurso. `mechanics`: "complete" quando contar usos é toda a mecânica. */
export const tracks = (
  effect: ResourceEffect,
  mechanics: MechanicsPatch["mechanics"] = "partial",
): MechanicsPatch => ({
  mechanics,
  effects: [effect],
});
/** Característica cujo efeito já está na tabela de outro recurso (ex.: "Surto de Ação (dois usos)"). */
export const coveredBy: MechanicsPatch = { mechanics: "complete" };

/** Junta dois conjuntos de patches; a mesma característica em ambos é erro de autoria. */
export function combinePatches(
  a: Record<string, Record<string, MechanicsPatch>>,
  b: Record<string, Record<string, MechanicsPatch>>,
): Record<string, Record<string, MechanicsPatch>> {
  const out: Record<string, Record<string, MechanicsPatch>> = {};
  for (const cls of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const left = a[cls] ?? {};
    const right = b[cls] ?? {};
    for (const id of Object.keys(right)) {
      if (id in left) throw new Error(`patch duplicado: ${cls}/${id}`);
    }
    out[cls] = { ...left, ...right };
  }
  return out;
}
