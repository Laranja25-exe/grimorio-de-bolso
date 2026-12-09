import type { ContentPack, Spell } from "@dnd/content-schema";
import {
  damageExpression,
  featureGroups,
  feetToMeters,
  type CharacterState,
  type DerivedSheet,
} from "@dnd/rules-engine";
import { common, meters, signed } from "../../i18n/pt-BR/common";
import { creationText } from "../../i18n/pt-BR/creation";
import { SCHOOL_NAMES } from "../../i18n/pt-BR/spells";
import { ABILITY_LABELS, optionLabel } from "../creation/draft";
import { effectText } from "../homebrew/targets";
import { className, raceLabel, weaponLabel } from "../library/catalog";

/**
 * Modelo da ficha impressa (M24): tudo já calculado pelo motor e escrito em português.
 * O PDF só desenha este modelo — nenhuma regra é recalculada aqui.
 */
export interface PdfSheet {
  edition: "2014" | "2024";
  name: string;
  subtitle: string;
  editionLabel: string;
  identity: Array<{ label: string; value: string }>;
  portrait: string | null;
  /** `hp`: só no quadro dos PV, para o desenho do recipiente nos visuais. */
  vitals: Array<{ label: string; value: string; note?: string; hp?: { current: number; max: number } }>;
  abilities: Array<{
    short: string;
    name: string;
    score: number;
    mod: string;
    save: string;
    saveProficient: boolean;
  }>;
  skills: Array<{ name: string; ability: string; value: string; mark: "" | "proficient" | "expertise" }>;
  passives: Array<{ label: string; value: string }>;
  proficiencies: Array<{ label: string; value: string }>;
  state: string[];
  attacks: Array<{ name: string; toHit: string; damage: string; note: string }>;
  resources: Array<{ name: string; value: string; recovery: string }>;
  spellcasting: null | {
    classes: Array<{ name: string; line: string }>;
    slots: string;
    spells: Array<{
      level: string;
      items: Array<{ name: string; detail: string; status: string; favorite: boolean }>;
    }>;
  };
  inventory: {
    items: Array<{ name: string; quantity: number; weight: string; flags: string }>;
    coins: string;
    load: string;
  };
  features: Array<{ title: string; entries: Array<{ name: string; detail: string }> }>;
  story: Array<{ label: string; text: string }>;
  footer: string;
}

const kg = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} kg`;
const nameIn = (list: Array<{ id: string; name: { pt: string } }>, id: string) =>
  list.find((x) => x.id === id)?.name.pt ?? id;
const circle = (n: number) => (n === 0 ? "Truques" : `${n}º círculo`);

export function buildPdfSheet(
  state: CharacterState,
  sheet: DerivedSheet,
  pack: ContentPack,
  options: { portrait: string | null; now: Date },
): PdfSheet {
  const ed = state.edition;
  const multi = state.classes.length > 1;
  const classLine = state.classes
    .map((c) => {
      const cls = pack.classes.find((x) => x.id === c.classId);
      const sub = cls?.subclasses.find((s) => s.id === c.subclassId);
      return `${className(ed, c.classId)} ${c.level}${sub ? ` (${sub.name.pt})` : ""}`;
    })
    .join(" / ");
  const race = raceLabel(ed, state.race.raceId, state.race.subraceId);

  const hpMax = sheet.hitPointsMax.total;
  const hpCurrent = state.hitPoints.current ?? hpMax;

  const vitals: PdfSheet["vitals"] = [
    { label: "CA", value: String(sheet.armorClass.total), note: sheet.armorClass.formula.pt },
    {
      label: "PV atuais / máximos",
      value: `${hpCurrent} / ${hpMax}`,
      hp: { current: hpCurrent, max: hpMax },
    },
    { label: "PV temporários", value: String(state.hitPoints.temporary) },
    { label: "Iniciativa", value: signed(sheet.initiative.total) },
    { label: "Deslocamento", value: meters(feetToMeters(sheet.speedFt.total)) },
    { label: "Proficiência", value: signed(sheet.proficiencyBonus.total) },
    {
      label: "Dados de Vida",
      value: sheet.hitDice.map((h) => `${h.available}/${h.count} d${h.die}`).join(" · "),
    },
  ];
  if (sheet.darkvisionFt)
    vitals.push({ label: "Visão no Escuro", value: meters(feetToMeters(sheet.darkvisionFt)) });

  const abilities = (Object.keys(ABILITY_LABELS) as Array<keyof typeof ABILITY_LABELS>).map((a) => ({
    short: ABILITY_LABELS[a].short,
    name: ABILITY_LABELS[a].long,
    score: sheet.abilities[a].total,
    mod: signed(sheet.abilities[a].modifier),
    save: signed(sheet.savingThrows[a].total),
    saveProficient: sheet.savingThrows[a].proficient,
  }));

  const skills = pack.skills.map((s) => {
    const v = sheet.skills[s.id]!;
    return {
      name: s.name.pt,
      ability: ABILITY_LABELS[s.ability].short,
      value: signed(v.total),
      mark: (v.expertise
        ? "expertise"
        : v.proficient
          ? "proficient"
          : "") as PdfSheet["skills"][number]["mark"],
    };
  });

  const passives = [
    { label: "Percepção passiva", value: String(sheet.passive.perception.total) },
    { label: "Investigação passiva", value: String(sheet.passive.investigation.total) },
    { label: "Intuição passiva", value: String(sheet.passive.insight.total) },
  ];

  const none = "nenhuma";
  const proficiencies = [
    {
      label: "Armaduras",
      value: sheet.proficiencies.armor.map((x) => nameIn(pack.proficiencies, x.id)).join(", ") || none,
    },
    {
      label: "Armas",
      value: sheet.proficiencies.weapons.map((w) => weaponLabel(w.weapon, pack)).join(", ") || none,
    },
    {
      label: "Ferramentas",
      value: sheet.proficiencies.tools.map((x) => nameIn(pack.proficiencies, x.id)).join(", ") || none,
    },
    {
      label: "Idiomas",
      value: sheet.proficiencies.languages.map((x) => nameIn(pack.languages, x.id)).join(", ") || none,
    },
  ];
  if (sheet.feats.length) {
    proficiencies.push({
      label: "Talentos",
      value: sheet.feats
        .map((f) => {
          const v = pack.feats.find((x) => x.id === f.id)?.variants.find((x) => x.id === f.variant);
          return v ? `${f.name.pt} (${v.name.pt})` : f.name.pt;
        })
        .join(", "),
    });
  }

  // Situação atual: vida, condições, Exaustão e Concentração.
  const stateLines: string[] = [];
  if (sheet.dead) stateLines.push(`Morto — ${sheet.dead.pt}`);
  else if (sheet.health.status === "dying")
    stateLines.push(
      `Morrendo: ${sheet.health.successes} sucesso(s), ${sheet.health.failures} falha(s) nos testes contra a morte`,
    );
  else if (sheet.health.status === "stable") stateLines.push("Estável (0 PV)");
  for (const c of sheet.conditions) {
    const extra = [
      c.impliedBy.length ? `por ${c.impliedBy.map((n) => n.pt).join(", ")}` : "",
      c.rounds !== null ? `${c.rounds} rodada(s)` : "",
      c.note,
    ].filter(Boolean);
    stateLines.push(`${c.rule.name.pt}${extra.length ? ` (${extra.join("; ")})` : ""}`);
  }
  if (state.exhaustion > 0) stateLines.push(`Exaustão ${state.exhaustion}`);
  if (sheet.spellcasting.concentration) {
    stateLines.push(`Concentração: ${sheet.spellcasting.concentration.name.pt}`);
  }

  const attacks = sheet.attacks.map((a) => ({
    name: a.name.pt,
    toHit: signed(a.toHit.total),
    damage: [damageExpression(a, false) ?? "—", a.damage?.type ?? ""].filter(Boolean).join(" "),
    note: [a.critMin < 20 ? `crítico em ${a.critMin}–20` : "", a.note].filter(Boolean).join("; "),
  }));

  const resources = sheet.resources.map((r) => ({
    name: r.name.pt,
    value: r.max === null ? "ilimitado" : `${r.available} de ${r.max}`,
    recovery:
      r.shortRest === "all"
        ? "descanso curto ou longo"
        : r.shortRest === "one"
          ? "1 no descanso curto; todos no longo"
          : "descanso longo",
  }));

  const sc = sheet.spellcasting;
  let spellcasting: PdfSheet["spellcasting"] = null;
  if (sc.classes.length) {
    const rows: Array<{ spell: Spell; status: string; favorite: boolean; classId: string }> = [];
    for (const e of state.spells) {
      const spell = pack.spells.find((s) => s.id === e.spellId);
      const caster = sc.classes.find((c) => c.classId === e.classId);
      if (!spell) continue;
      const always = sc.alwaysPrepared.find((a) => a.classId === e.classId && a.spellId === e.spellId);
      const status = always
        ? `sempre preparada (${always.source.pt})`
        : spell.level === 0 || caster?.mode === "known"
          ? "conhecida"
          : e.prepared
            ? "preparada"
            : caster?.ritual === "book"
              ? "no grimório"
              : "não preparada";
      rows.push({ spell, status, favorite: e.favorite, classId: e.classId });
    }
    for (const a of sc.alwaysPrepared) {
      if (rows.some((r) => r.classId === a.classId && r.spell.id === a.spellId)) continue;
      const spell = pack.spells.find((s) => s.id === a.spellId);
      if (spell)
        rows.push({
          spell,
          status: `sempre preparada (${a.source.pt})`,
          favorite: false,
          classId: a.classId,
        });
    }
    rows.sort(
      (a, b) => a.spell.level - b.spell.level || a.spell.name.pt.localeCompare(b.spell.name.pt, "pt-BR"),
    );
    const byLevel = new Map<number, typeof rows>();
    for (const r of rows) byLevel.set(r.spell.level, [...(byLevel.get(r.spell.level) ?? []), r]);
    const slotText = [
      ...sc.slots.map((s) => `${s.level}º: ${s.available}/${s.max}`),
      ...(sc.pact ? [`Pacto (${sc.pact.level}º): ${sc.pact.available}/${sc.pact.max}`] : []),
    ].join(" · ");
    spellcasting = {
      classes: sc.classes.map((c) => ({
        name: c.name.pt,
        line: [
          `CD ${c.saveDc.total}`,
          `ataque ${signed(c.attack.total)}`,
          ABILITY_LABELS[c.ability].long,
          `truques ${c.cantrips.chosen}/${c.cantrips.max}`,
          `${c.mode === "known" ? "conhecidas" : "preparadas"} ${c.spells.chosen}/${c.spells.max}`,
        ].join(" · "),
      })),
      slots: slotText || "sem espaços de magia",
      spells: [...byLevel.entries()].map(([level, list]) => ({
        level: circle(level),
        items: list.map(({ spell, status, favorite, classId }) => {
          const comps = [
            spell.components.verbal ? "V" : "",
            spell.components.somatic ? "S" : "",
            spell.components.material ? "M" : "",
          ]
            .filter(Boolean)
            .join(", ");
          return {
            name: spell.name.pt,
            detail: [
              SCHOOL_NAMES[ed][spell.school],
              spell.castingTime.pt,
              spell.range,
              comps,
              spell.duration,
              spell.concentration ? "Concentração" : "",
              spell.ritual ? "Ritual" : "",
              multi ? className(ed, classId) : "",
            ]
              .filter(Boolean)
              .join(" · "),
            status,
            favorite,
          };
        }),
      })),
    };
  }

  const eq = sheet.equipment;
  const coins = (["pp", "gp", "ep", "sp", "cp"] as const)
    .filter((k) => state.coins[k] > 0)
    .map((k) => `${state.coins[k].toLocaleString("pt-BR")} ${COIN[k]}`)
    .join(", ");
  const inventory = {
    items: eq.entries.map((e) => ({
      name: e.name.pt,
      quantity: e.entry.quantity,
      weight: kg(e.weightKg),
      flags: [
        e.entry.equipped ? "equipado" : "",
        e.entry.attuned ? "sintonizado" : "",
        e.entry.charges ? `${e.entry.charges.current}/${e.entry.charges.max} cargas` : "",
        e.entry.custom ? "personalizado" : "",
      ]
        .filter(Boolean)
        .join(", "),
    })),
    coins: coins || "nenhuma moeda",
    load: `${kg(eq.weightKg)} de ${kg(eq.capacityKg)} · sintonia ${eq.attuned}/3`,
  };

  const features = featureGroups(state, pack).map((g) => ({
    title: g.kind === "feat" ? g.title.pt : `${KIND[ed][g.kind]}: ${g.title.pt}`,
    entries: g.entries.map((e) => ({
      name: `${e.level !== null ? `${e.level}º — ` : ""}${e.name.pt}`,
      detail: e.choices
        .filter((c) => c.answer.length)
        .map(
          (c) =>
            `${"label" in c.choice ? c.choice.label.pt : "Escolha"}: ${c.answer.map((id) => optionLabel(c.choice, id, pack)).join(", ")}`,
        )
        .join(" · "),
    })),
  }));
  if (state.homebrew.features.length || state.homebrew.adjustments.length) {
    features.push({
      title: "Homebrew e ajustes manuais",
      entries: [
        ...state.homebrew.features.map((f) => ({ name: `${f.name} (Homebrew)`, detail: f.description })),
        ...state.homebrew.adjustments.map((a) => ({
          name: `Ajuste manual: ${effectText(a, pack)}`,
          detail: a.note,
        })),
      ],
    });
  }

  const d = state.details;
  const story = (["personality", "ideals", "bonds", "flaws", "appearance", "backstory", "notes"] as const)
    .filter((k) => d[k].trim())
    .map((k) => ({ label: creationText.details[k] as string, text: d[k].trim() }));

  const background = pack.backgrounds.find((b) => b.id === state.backgroundId)?.name.pt ?? state.backgroundId;
  const identity = [
    { label: ed === "2014" ? "Raça" : "Espécie", value: race },
    { label: "Antecedente", value: background },
    { label: "Nível", value: String(sheet.level) },
  ];
  if (d.alignment.trim()) identity.push({ label: "Tendência", value: d.alignment.trim() });
  if (state.progression.mode === "xp")
    identity.push({ label: "XP", value: state.progression.xp.toLocaleString("pt-BR") });

  const date = options.now.toLocaleDateString("pt-BR");
  return {
    edition: ed,
    name: state.name,
    subtitle: `${race} · ${classLine}`,
    editionLabel: common.edition(ed),
    identity,
    portrait: options.portrait,
    vitals,
    abilities,
    skills,
    passives,
    proficiencies,
    state: stateLines,
    attacks,
    resources,
    spellcasting,
    inventory,
    features,
    story,
    footer: `Grimório de Bolso · ${state.name} · ${common.edition(ed)} · gerado em ${date}`,
  };
}

const COIN = { pp: "PL", gp: "PO", ep: "PE", sp: "PP", cp: "PC" } as const;
const KIND = {
  "2014": {
    class: "Classe",
    subclass: "Subclasse",
    race: "Raça",
    subrace: "Sub-raça",
    background: "Antecedente",
    feat: "Talento",
  },
  "2024": {
    class: "Classe",
    subclass: "Subclasse",
    race: "Espécie",
    subrace: "Linhagem",
    background: "Antecedente",
    feat: "Talento",
  },
} as const;
