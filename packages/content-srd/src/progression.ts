import type { Class, Feature, Name } from "@dnd/content-schema";
import { feature, n } from "./common";

/**
 * Linha de progressão: [nível, id, nome pt-BR, nome em inglês].
 * Os nomes pt-BR vêm das tabelas de classe e dos cabeçalhos de subclasse dos Livros do Jogador
 * do usuário; os níveis seguem o SRD (conferidos com as tabelas dos livros — divergências em
 * `documentation/content/verificacao-progressao-m9.md`).
 */
export type Row = readonly [level: number, id: string, pt: string, en: string];

/** Características além do nível 1 ainda sem efeito mecânico: aparecem na ficha como pendentes. */
export const rows = (list: readonly Row[]): Feature[] =>
  // A Dádiva Épica é uma escolha de talento resolvida pelo motor: a característica em si não tem pendência.
  list.map(([level, id, pt, en]) =>
    feature(id, n(pt, en), level, id === "epic-boon" ? "complete" : "pending"),
  );

export interface ClassProgression {
  /** Características do nível 2 em diante (as de nível 1 estão em `features.ts`, com seus efeitos). */
  features: Feature[];
  /**
   * Níveis com "Incremento no Valor de Habilidade" (2014) ou "Aumento no Valor de Atributo" (2024).
   * A regra de cada edição (aumento direto ou talento) fica no motor.
   */
  improvementLevels: number[];
  /** Subclasse do SRD: características de todos os níveis (inclusive as de nível 1, se houver). */
  subclass: { id: string; name: Name; features: Feature[] };
}

/** XP mínimo de cada nível (1 → 0 … 20 → 355.000). Igual nas duas edições (tabelas de Avanço). */
export const XP_BY_LEVEL = [
  0, 300, 900, 2_700, 6_500, 14_000, 23_000, 34_000, 48_000, 64_000, 85_000, 100_000, 120_000, 140_000,
  165_000, 195_000, 225_000, 265_000, 305_000, 355_000,
] as const;

/**
 * Junta as características de nível 1 (`features.ts`, com efeitos) à progressão dos níveis 2–20.
 * A subclasse do SRD é mesclada com a de nível 1 já existente (mesmo id), ou criada.
 */
/** Efeitos/escolhas de uma característica (de qualquer nível) que já tem mecânica aplicada pelo motor. */
export type MechanicsPatch = Pick<Feature, "mechanics"> & Partial<Pick<Feature, "effects" | "choices">>;

export function mergeProgression(
  cls: Omit<Class, "improvementLevels">,
  prog: ClassProgression,
  patches: Record<string, MechanicsPatch> = {},
): Class {
  const patch = (f: Feature): Feature => {
    const p = patches[f.id];
    return p ? { ...f, ...p } : f;
  };
  const level1 = cls.subclasses.find((s) => s.id === prog.subclass.id);
  if (cls.subclasses.length > 0 && !level1) {
    throw new Error(`${cls.id}: subclasse de nível 1 diferente da subclasse do SRD (${prog.subclass.id})`);
  }
  return {
    ...cls,
    features: [...cls.features.map(patch), ...prog.features.map(patch)],
    improvementLevels: prog.improvementLevels,
    subclasses: [
      {
        id: prog.subclass.id,
        name: level1?.name ?? prog.subclass.name,
        features: [...(level1?.features ?? []).map(patch), ...prog.subclass.features.map(patch)],
      },
    ],
  };
}

/** Garante que todo patch aponta para uma característica existente (erro de digitação = falha no build). */
export function checkPatches(classes: Class[], patches: Record<string, Record<string, MechanicsPatch>>) {
  for (const [classId, byFeature] of Object.entries(patches)) {
    const cls = classes.find((c) => c.id === classId);
    const ids = new Set(
      [...(cls?.features ?? []), ...(cls?.subclasses ?? []).flatMap((s) => s.features)].map((f) => f.id),
    );
    for (const featureId of Object.keys(byFeature)) {
      if (!ids.has(featureId))
        throw new Error(`patch de mecânica sem característica: ${classId}/${featureId}`);
    }
  }
}
