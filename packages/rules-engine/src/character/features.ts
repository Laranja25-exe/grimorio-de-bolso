import type { Choice, ContentPack, Name, Trait } from "@dnd/content-schema";

type MechanicsStatus = Trait["mechanics"];
import { collect } from "./collect";
import type { CharacterState } from "./state";

/**
 * Catálogo de características do personagem (prompt mestre §8), agrupado por origem e só com o que
 * está desbloqueado na edição e no nível atuais. Cada entrada traz as escolhas feitas nela.
 */
export interface FeatureEntry {
  id: string;
  name: Name;
  /** Nível de desbloqueio (características de classe/subclasse e aumentos); `null` nas demais. */
  level: number | null;
  mechanics: MechanicsStatus;
  choices: Array<{ choice: Choice; answer: string[] }>;
}

export interface FeatureGroup {
  kind: "class" | "subclass" | "race" | "subrace" | "background" | "feat";
  title: Name;
  /** Classe dona do grupo (classe e subclasse), para ligar ao texto do livro. */
  classId?: string;
  entries: FeatureEntry[];
}

export function featureGroups(state: CharacterState, pack: ContentPack): FeatureGroup[] {
  const collected = collect(state, pack);
  const { resolved } = collected;
  const answer = (id: string) => state.choices[id] ?? [];
  const withAnswers = (choices: readonly Choice[]) =>
    choices.map((choice) => ({ choice, answer: answer(choice.id) }));
  const entry = (t: Trait, level: number | null): FeatureEntry => ({
    id: t.id,
    name: t.name,
    level,
    mechanics: t.mechanics,
    choices: withAnswers(t.choices),
  });
  const groups: FeatureGroup[] = [];

  resolved.classes.forEach(({ cls, level, subclass }) => {
    if (!cls) return;
    const entries: FeatureEntry[] = cls.features
      .filter((f) => f.level <= level)
      .map((f) => entry(f, f.level));
    // Aumentos de atributo / talentos (escolhas geradas pela regra da edição).
    for (const { choice, source } of collected.choices) {
      if (!source.id.startsWith(`${cls.id}/improvement-`) && source.id !== `${cls.id}/epic-boon`) continue;
      const lv = source.id.endsWith("epic-boon")
        ? (cls.features.find((f) => f.id === "epic-boon")?.level ?? 19)
        : Number(source.id.split("-").pop());
      if (source.id.endsWith("epic-boon")) {
        // A Dádiva Épica já é uma característica listada: só acrescenta a escolha a ela.
        entries.find((e) => e.id === "epic-boon")?.choices.push({ choice, answer: answer(choice.id) });
        continue;
      }
      entries.push({
        id: `improvement-${lv}`,
        name: { pt: resolved.ruleset.improvementName.pt, en: resolved.ruleset.improvementName.en },
        level: lv,
        mechanics: "complete",
        choices: [{ choice, answer: answer(choice.id) }],
      });
    }
    entries.sort((a, b) => (a.level ?? 0) - (b.level ?? 0));
    groups.push({ kind: "class", title: cls.name, classId: cls.id, entries });
    if (subclass) {
      groups.push({
        kind: "subclass",
        title: subclass.name,
        classId: cls.id,
        entries: subclass.features.filter((f) => f.level <= level).map((f) => entry(f, f.level)),
      });
    }
  });

  const { race, subrace, background } = resolved;
  if (race) {
    groups.push({
      kind: "race",
      title: race.name,
      entries: [
        ...race.traits.map((t) => entry(t, null)),
        ...(race.choices.length
          ? [
              {
                id: "race-choices",
                name: race.name,
                level: null,
                mechanics: "complete" as const,
                choices: withAnswers(race.choices),
              },
            ]
          : []),
      ],
    });
  }
  if (subrace) {
    groups.push({ kind: "subrace", title: subrace.name, entries: subrace.traits.map((t) => entry(t, null)) });
  }
  if (background) {
    groups.push({
      kind: "background",
      title: background.name,
      entries: [
        {
          id: background.id,
          name: background.name,
          level: null,
          mechanics: "complete",
          choices: withAnswers(background.choices),
        },
      ],
    });
  }
  if (collected.feats.length) {
    groups.push({
      kind: "feat",
      title: { pt: "Talentos", en: "Feats" },
      entries: collected.feats.map(({ feat, variant, viaChoice }) => {
        const prefix = viaChoice ?? feat.id;
        const v = feat.variants.find((x) => x.id === variant);
        return {
          id: `${prefix}:${feat.id}`,
          name: v
            ? { pt: `${feat.name.pt} (${v.name.pt})`, en: `${feat.name.en} (${v.name.en})` }
            : feat.name,
          level: null,
          mechanics: feat.mechanics,
          choices: feat.choices.map((c) => ({
            choice: { ...c, id: `${prefix}-${c.id}` },
            answer: answer(`${prefix}-${c.id}`),
          })),
        };
      }),
    });
  }
  return groups;
}
