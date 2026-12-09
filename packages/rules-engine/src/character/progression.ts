import type { Class, ContentPack, Feature, Name } from "@dnd/content-schema";
import { proficiencyBonus } from "../core/abilities";
import { RULESETS } from "../rulesets";
import { collect, type ActiveChoice } from "./collect";
import { deriveSheet } from "./derive";
import { multiclassChecks, prerequisiteMessage, type PrerequisiteCheck } from "./multiclass";
import { characterLevel, type CharacterState } from "./state";

/**
 * ProgressionEngine (prompt mestre §10): subir e voltar nível sobre o MESMO estado de escolhas.
 * Nada aqui grava — a aplicação mostra a prévia (deriveSheet do estado novo), pede as escolhas e só
 * salva depois da confirmação. As regras de cada edição continuam no conteúdo e em `rulesets/`.
 */
export interface LevelUpPlan {
  classIndex: number;
  cls: Class;
  /** Nível da classe antes e depois. */
  from: number;
  to: number;
  /** Nível total do personagem depois. */
  characterLevel: number;
  /** Dado de vida e valor fixo (média arredondada para cima) do novo nível. */
  hitDie: number;
  fixedHitPoints: number;
  /** Características de classe e de subclasse desbloqueadas exatamente no novo nível. */
  gained: Array<{ feature: Feature; subclass: Name | null }>;
  /** O novo nível é o de escolher a subclasse. */
  choosesSubclass: boolean;
  /** O novo nível concede aumento de atributo (2014) ou talento (2024). */
  improvement: boolean;
  proficiencyBonus: { before: number; after: number };
}

export class ProgressionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProgressionError";
  }
}

function classAt(state: CharacterState, pack: ContentPack, classIndex: number) {
  const entry = state.classes[classIndex];
  const cls = entry && pack.classes.find((c) => c.id === entry.classId);
  if (!entry || !cls) throw new ProgressionError("Classe do personagem não encontrada nesta edição.");
  return { entry, cls };
}

/** O que o próximo nível da classe concede. Lança erro no nível 20. */
export function planLevelUp(state: CharacterState, pack: ContentPack, classIndex = 0): LevelUpPlan {
  const { entry, cls } = classAt(state, pack, classIndex);
  const total = characterLevel(state);
  if (total >= 20) throw new ProgressionError("O personagem já está no nível 20, o máximo.");
  const to = entry.level + 1;
  const subclass = cls.subclasses.find((s) => s.id === entry.subclassId) ?? null;
  const choosesSubclass = to === cls.subclassLevel;
  // Na subida em que a subclasse é escolhida, ainda não se sabe qual: mostra-se só a de classe.
  const subFeatures = choosesSubclass ? [] : (subclass?.features ?? []);
  return {
    classIndex,
    cls,
    from: entry.level,
    to,
    characterLevel: total + 1,
    hitDie: cls.hitDie,
    fixedHitPoints: cls.hitDie / 2 + 1,
    gained: [
      ...cls.features.filter((f) => f.level === to).map((feature) => ({ feature, subclass: null })),
      ...subFeatures.filter((f) => f.level === to).map((feature) => ({ feature, subclass: subclass!.name })),
    ],
    choosesSubclass,
    improvement: cls.improvementLevels.includes(to),
    proficiencyBonus: { before: proficiencyBonus(total), after: proficiencyBonus(total + 1) },
  };
}

/**
 * Estado do personagem um nível acima, com PV fixos no novo nível (a tela troca por uma rolagem
 * se o jogador quiser). As escolhas do novo nível ficam sem resposta até o jogador decidir.
 */
export function applyLevelUp(state: CharacterState, pack: ContentPack, classIndex = 0): CharacterState {
  planLevelUp(state, pack, classIndex); // valida (nível 20, classe existente)
  return {
    ...state,
    classes: state.classes.map((c, i) =>
      i === classIndex ? { ...c, level: c.level + 1, hitPointRolls: [...c.hitPointRolls, null] } : c,
    ),
  };
}

/**
 * Desfaz exatamente o último nível da classe: tira o registro de PV daquele nível e, se o nível
 * cair abaixo do de subclasse, a subclasse. As respostas de escolhas que deixam de existir são
 * descartadas pelo `CharacterService.check` ao salvar (e o histórico guarda o estado anterior).
 */
export function applyLevelDown(state: CharacterState, pack: ContentPack, classIndex = 0): CharacterState {
  const { entry, cls } = classAt(state, pack, classIndex);
  // Multiclasse: voltar o único nível de uma classe que não é a inicial remove a classe.
  if (entry.level === 1 && classIndex > 0) {
    return { ...state, classes: state.classes.filter((_, i) => i !== classIndex) };
  }
  if (entry.level <= 1) throw new ProgressionError("O personagem já está no nível 1.");
  const level = entry.level - 1;
  return {
    ...state,
    classes: state.classes.map((c, i) =>
      i === classIndex
        ? {
            ...c,
            level,
            hitPointRolls: c.hitPointRolls.slice(0, -1),
            subclassId: level < cls.subclassLevel ? null : c.subclassId,
          }
        : c,
    ),
  };
}

export interface AddClassPlan {
  cls: Class;
  /** Nível total do personagem depois. */
  characterLevel: number;
  hitDie: number;
  /** PV do novo nível: valor fixo (média arredondada para cima); nunca o máximo do 1º nível. */
  fixedHitPoints: number;
  /** Pré-requisitos conferidos (todas as classes atuais e a nova). */
  checks: PrerequisiteCheck[];
  /** Proficiências da tabela de multiclasse (sem resistências). */
  proficiencies: Class["multiclass"];
  gained: Feature[];
  choosesSubclass: boolean;
  proficiencyBonus: { before: number; after: number };
}

/**
 * Plano de entrar numa nova classe (multiclasse). Lança `ProgressionError` explicando o motivo quando
 * não é permitido: nível 20, classe repetida ou pré-requisito de atributo não atendido.
 */
export function planAddClass(state: CharacterState, pack: ContentPack, classId: string): AddClassPlan {
  const cls = pack.classes.find((c) => c.id === classId);
  if (!cls) throw new ProgressionError("Classe desconhecida nesta edição.");
  const total = characterLevel(state);
  if (total >= 20) throw new ProgressionError("O personagem já está no nível 20, o máximo.");
  if (state.classes.some((c) => c.classId === classId)) {
    throw new ProgressionError(`O personagem já tem níveis de ${cls.name.pt}: suba de nível nela.`);
  }
  const sheet = deriveSheet(state, pack);
  const checks = multiclassChecks(state, pack, sheet.abilities, classId);
  const failed = checks.filter((c) => !c.ok);
  if (failed.length) throw new ProgressionError(failed.map(prerequisiteMessage).join(" "));
  return {
    cls,
    characterLevel: total + 1,
    hitDie: cls.hitDie,
    fixedHitPoints: cls.hitDie / 2 + 1,
    checks,
    proficiencies: cls.multiclass,
    gained: cls.features.filter((f) => f.level === 1),
    choosesSubclass: cls.subclassLevel === 1,
    proficiencyBonus: { before: proficiencyBonus(total), after: proficiencyBonus(total + 1) },
  };
}

/** Estado com o 1º nível da nova classe (PV fixo; a tela troca por rolagem se o jogador quiser). */
export function applyAddClass(state: CharacterState, pack: ContentPack, classId: string): CharacterState {
  planAddClass(state, pack, classId);
  return {
    ...state,
    classes: [...state.classes, { classId, level: 1, subclassId: null, hitPointRolls: [null] }],
  };
}

/**
 * Escolhas que existem no estado `after` e não existiam em `before` — as do novo nível, inclusive
 * as que só aparecem depois de outra resposta (ex.: o aumento de atributo do talento escolhido).
 */
export function newChoices(before: CharacterState, after: CharacterState, pack: ContentPack): ActiveChoice[] {
  const old = new Set(collect(before, pack).choices.map((c) => c.choice.id));
  return collect(after, pack).choices.filter((c) => !old.has(c.choice.id));
}

export interface XpStatus {
  mode: CharacterState["progression"]["mode"];
  xp: number;
  /** Nível que o XP atual permite (1–20). */
  levelByXp: number;
  /** XP necessário para o próximo nível (`null` no nível 20). */
  nextLevelXp: number | null;
  /** XP mínimo do nível atual do personagem. */
  currentLevelXp: number;
  /** Modo XP: o XP já permite subir pelo menos um nível. */
  canLevelUp: boolean;
  /** Modo XP: o personagem está acima do que o XP permite (ajuste manual). */
  aboveXp: boolean;
}

/** Situação de XP do personagem pela tabela de Avanço da edição. */
export function xpStatus(state: CharacterState): XpStatus {
  const table = RULESETS[state.edition].xpByLevel;
  const { mode, xp } = state.progression;
  const level = characterLevel(state);
  let levelByXp = 1;
  table.forEach((min, i) => {
    if (xp >= min) levelByXp = i + 1;
  });
  return {
    mode,
    xp,
    levelByXp,
    nextLevelXp: level < 20 ? table[level]! : null,
    currentLevelXp: table[Math.min(level, 20) - 1]!,
    canLevelUp: mode === "xp" && level < 20 && levelByXp > level,
    aboveXp: mode === "xp" && level > levelByXp,
  };
}

/**
 * Subir agora seria um ajuste manual? Só no modo XP, quando o XP não alcança o próximo nível.
 * Por marco, quem decide é o mestre: nunca é ajuste manual.
 */
export function levelUpNeedsAuthorization(state: CharacterState): boolean {
  const s = xpStatus(state);
  return s.mode === "xp" && s.nextLevelXp !== null && s.xp < s.nextLevelXp;
}

/**
 * Liga ou desliga a regra opcional de talentos do LdJ 2014 (B-11) sem perder o que já foi escolhido:
 * cada Incremento no Valor de Habilidade vira o "talento" Incremento (com as mesmas respostas) e
 * volta a ser Incremento ao desligar. Talentos de verdade não têm equivalente sem a regra: desligar
 * com eles na ficha é recusado (o jogador troca antes por Incremento), para nada sumir em silêncio.
 */
export function setOptionalFeats(
  state: CharacterState,
  pack: ContentPack,
  on: boolean,
): { next: CharacterState; dropped: Name[] } {
  if (state.edition !== "2014") throw new ProgressionError("A regra opcional de talentos é da edição 2014.");
  if (state.optionalRules.feats === on) return { next: state, dropped: [] };
  const choices = { ...state.choices };
  const dropped: Name[] = [];
  for (const entry of state.classes) {
    const cls = pack.classes.find((c) => c.id === entry.classId);
    if (!cls) continue;
    for (const l of cls.improvementLevels.filter((x) => x <= entry.level)) {
      const asi = `${cls.id}-asi-${l}`;
      const featId = `${cls.id}-feat-${l}`;
      if (on) {
        const answers = choices[asi];
        delete choices[asi];
        if (answers?.length) {
          choices[featId] = ["ability-score-improvement"];
          choices[`${featId}-ability`] = answers;
        }
      } else {
        const chosen = choices[featId]?.[0];
        const prefix = `${featId}-`;
        if (chosen === "ability-score-improvement" && choices[`${featId}-ability`]?.length) {
          choices[asi] = choices[`${featId}-ability`]!;
        } else if (chosen) {
          const feat = pack.feats.find((f) => f.id === chosen);
          if (feat) dropped.push(feat.name);
        }
        delete choices[featId];
        for (const key of Object.keys(choices)) if (key.startsWith(prefix)) delete choices[key];
      }
    }
  }
  if (dropped.length) {
    throw new ProgressionError(
      `Antes de desligar, troque estes talentos pelo Incremento no Valor de Habilidade: ${dropped.map((d) => d.pt).join(", ")}.`,
    );
  }
  return { next: { ...state, choices, optionalRules: { ...state.optionalRules, feats: on } }, dropped };
}
