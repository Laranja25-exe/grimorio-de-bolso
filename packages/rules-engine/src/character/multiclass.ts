import type { Class, ContentPack, Name } from "@dnd/content-schema";
import type { Ability } from "../core/abilities";
import type { CharacterState } from "./state";

/**
 * Multiclasse (prompt mestre §13, marco M20). Pré-requisito nas duas edições: 13 no(s) atributo(s)
 * primário(s) da nova classe E de todas as classes atuais (LdJ 2014 cap. 6, p. 165; LdJ 2024 cap. 2,
 * p. 44). O Guerreiro aceita Força OU Destreza; Monge, Paladino e Patrulheiro exigem os dois.
 */
export const MULTICLASS_MINIMUM = 13;

export const ABILITY_NAMES_PT: Record<Ability, string> = {
  str: "Força",
  dex: "Destreza",
  con: "Constituição",
  int: "Inteligência",
  wis: "Sabedoria",
  cha: "Carisma",
};

export interface PrerequisiteCheck {
  classId: string;
  name: Name;
  mode: "any" | "all";
  requirements: Array<{ ability: Ability; score: number; ok: boolean }>;
  ok: boolean;
  /** "Força 13 ou Destreza 13". */
  text: string;
}

export function prerequisiteOf(cls: Class, scores: Record<Ability, { total: number }>): PrerequisiteCheck {
  const { mode, abilities } = cls.primaryAbilities;
  const requirements = abilities.map((ability) => {
    const score = scores[ability].total;
    return { ability, score, ok: score >= MULTICLASS_MINIMUM };
  });
  const ok = mode === "any" ? requirements.some((r) => r.ok) : requirements.every((r) => r.ok);
  const text = abilities
    .map((a) => `${ABILITY_NAMES_PT[a]} ${MULTICLASS_MINIMUM}`)
    .join(mode === "any" ? " ou " : " e ");
  return { classId: cls.id, name: cls.name, mode, requirements, ok, text };
}

/** Mensagem de um pré-requisito não atendido, com os valores atuais. */
export function prerequisiteMessage(check: PrerequisiteCheck): string {
  const have = check.requirements.map((r) => `${ABILITY_NAMES_PT[r.ability]} ${r.score}`).join(", ");
  return `Multiclasse com ${check.name.pt} exige ${check.text} (você tem ${have}).`;
}

/**
 * Confere o pré-requisito de todas as classes do personagem mais a nova. Só se aplica a quem tem (ou
 * vai ter) mais de uma classe: uma classe única não tem pré-requisito.
 */
export function multiclassChecks(
  state: CharacterState,
  pack: ContentPack,
  scores: Record<Ability, { total: number }>,
  newClassId?: string,
): PrerequisiteCheck[] {
  const ids = [...state.classes.map((c) => c.classId), ...(newClassId ? [newClassId] : [])];
  if (ids.length < 2) return [];
  return ids.flatMap((id) => {
    const cls = pack.classes.find((c) => c.id === id);
    return cls ? [prerequisiteOf(cls, scores)] : [];
  });
}
