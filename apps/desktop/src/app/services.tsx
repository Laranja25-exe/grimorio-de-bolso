import {
  BackgroundSchema,
  FeatSchema,
  BookOptionListSchema,
  BookSubclassSchema,
  BookSubraceSchema,
  RaceSchema,
  SpellSchema,
  type Background,
  type Class,
  type ContentPack,
  type Edition,
  type Feat,
  type Spell,
  type Subclass,
  BeastSchema,
  type Beast,
} from "@dnd/content-schema";
import {
  BOOK_OPTION_MECHANICS,
  BOOK_SUBCLASS_MECHANICS,
  OPTION_LIST_RULES,
  SRD,
  SUBCLASS_CASTERS,
} from "@dnd/content-srd";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { CharacterService } from "../application/characters";
import type { BookContent, Storage } from "../data/storage";
import { CryptoRng, type Rng } from "@dnd/rules-engine";

/** Conteúdo em uso no app: o do SRD mais o que foi lido dos livros do jogador (M33). */
export interface ContentState {
  packs: Record<Edition, ContentPack>;
  /** Itens que vieram dos livros, por `edição:tipo:id` (para o selo "do seu livro"). */
  fromBooks: Map<string, BookContent>;
  /** Recarrega depois de ler um livro ou mudar a edição dele. */
  reload: () => Promise<void>;
}

interface Services {
  storage: Storage;
  characters: CharacterService;
  /** Fonte de aleatoriedade das rolagens: criptográfica no app, controlável nos testes (prompt mestre §14). */
  rng: Rng;
  content: ContentState;
}

const ServicesContext = createContext<Services | null>(null);

export const bookKeyOf = (edition: Edition, kind: BookContent["kind"], id: string) =>
  `${edition}:${kind}:${id}`;

const normalizeName = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

/**
 * Regras conferidas de subclasses do livro (BOOK_SUBCLASS_MECHANICS): junta pelo nome da subclasse e
 * de cada característica. O que não tem regra cadastrada fica como veio do livro.
 */
function bookSubclassSpells(edition: Edition, classId: string, subclass: Subclass) {
  return BOOK_SUBCLASS_MECHANICS[edition].find(
    (r) => r.classId === classId && r.subclass.test(normalizeName(subclass.name.pt)),
  )?.spells;
}

function applyBookMechanics(edition: Edition, cls: Class, subclass: Subclass): Subclass {
  const rules = BOOK_SUBCLASS_MECHANICS[edition].find(
    (r) => r.classId === cls.id && r.subclass.test(normalizeName(subclass.name.pt)),
  );
  if (!rules) return subclass;
  return {
    ...subclass,
    features: subclass.features.map((f) => {
      const p = rules.features[normalizeName(f.name.pt)];
      if (!p) return f;
      const patch = typeof p === "function" ? p(cls) : p;
      return {
        ...f,
        mechanics: patch.mechanics,
        effects: [...f.effects, ...(patch.effects ?? [])],
        choices: [...f.choices, ...(patch.choices ?? [])],
      };
    }),
  };
}

/** SRD + magias, talentos e antecedentes dos livros válidos (o SRD vence se o id repetir; item estragado é ignorado). */
export function mergeBookContent(edition: Edition, items: BookContent[]): ContentPack {
  const base = SRD[edition];
  const take = <T extends { id: string }>(
    kind: BookContent["kind"],
    existing: T[],
    parse: (d: unknown) => { success: boolean; data?: T },
  ): T[] => {
    const ids = new Set(existing.map((x) => x.id));
    const out: T[] = [];
    for (const it of items) {
      if (it.kind !== kind || ids.has(it.entityId)) continue;
      const parsed = parse(it.data);
      if (!parsed.success || parsed.data?.id !== it.entityId) continue;
      ids.add(it.entityId);
      out.push(parsed.data);
    }
    return out;
  };
  const spells = take<Spell>("spell", base.spells, (d) => SpellSchema.safeParse(d));
  const feats = take<Feat>("feat", base.feats, (d) => FeatSchema.safeParse(d));
  const backgrounds = take<Background>("background", base.backgrounds, (d) => BackgroundSchema.safeParse(d));
  // Espécies novas (2024) e sub-raças novas de raças que o app já tem (2014).
  const races = base.races.map((r) => ({ ...r, subraces: [...r.subraces] }));
  let changed = false;
  for (const it of items) {
    if (it.kind !== "species") continue;
    const race = RaceSchema.safeParse(it.data);
    if (race.success) {
      if (race.data.id === it.entityId && !races.some((r) => r.id === race.data.id)) {
        races.push(race.data);
        changed = true;
      }
      continue;
    }
    const sub = BookSubraceSchema.safeParse(it.data);
    const parent = sub.success ? races.find((r) => r.id === sub.data.raceId) : undefined;
    if (sub.success && parent?.subraceLabel && !parent.subraces.some((s) => s.id === sub.data.subrace.id)) {
      parent.subraces.push(sub.data.subrace);
      changed = true;
    }
  }
  // Subclasses novas, junto das que a classe já tem (com as magias de subclasse).
  const subclassSpells = [...base.subclassSpells];
  const classes = base.classes.map((c) => ({ ...c, subclasses: [...c.subclasses] }));
  for (const it of items) {
    if (it.kind !== "subclass") continue;
    const sub = BookSubclassSchema.safeParse(it.data);
    const cls = sub.success ? classes.find((c) => c.id === sub.data.classId) : undefined;
    if (sub.success && cls && !cls.subclasses.some((s) => s.id === sub.data.subclass.id)) {
      // Cavaleiro Arcano/Místico e Trapaceiro Arcano: a subclasse do livro tem "Conjuração" no nível 3;
      // a tabela de conjuração vem das regras (content-srd).
      const caster = SUBCLASS_CASTERS[edition][cls.id];
      const casts =
        caster &&
        !cls.spellcasting &&
        sub.data.subclass.features.some(
          (f) => f.level === caster.startsAtLevel && /^conjuracao$/.test(normalizeName(f.name.pt)),
        );
      const withRules = applyBookMechanics(edition, cls, sub.data.subclass);
      cls.subclasses.push(casts ? { ...withRules, spellcasting: caster } : withRules);
      // Magias da subclasse: só as que existem no conteúdo desta edição (SRD + livros).
      // A lista conferida nas regras vence a lida do livro (traduções dão o mesmo nome a magias diferentes).
      const fixed = bookSubclassSpells(edition, cls.id, sub.data.subclass);
      const table = fixed
        ? {
            classId: cls.id,
            subclassId: sub.data.subclass.id,
            mode: "prepared" as const,
            choiceId: null,
            lists: { all: fixed },
          }
        : sub.data.spells;
      if (table && table.classId === cls.id && table.subclassId === sub.data.subclass.id) {
        const known = new Set([...base.spells, ...spells].map((x) => x.id));
        const lists = Object.fromEntries(
          Object.entries(table.lists).map(([k, rows]) => [
            k,
            rows
              .map(([lvl, ids]) => [lvl, ids.filter((id) => known.has(id))] as [number, string[]])
              .filter(([, ids]) => ids.length),
          ]),
        );
        subclassSpells.push({ ...table, lists });
      }
      changed = true;
    }
  }
  // Feras do livro (Forma Selvagem): só as que o conteúdo aberto não tem.
  const beasts = take<Beast>("beast", base.beasts ?? [], (d) => BeastSchema.safeParse(d));
  // Listas de opções (Invocações, Metamagia, Manobras, Disciplinas): viram escolhas nos níveis das regras.
  for (const it of items) {
    if (it.kind !== "options") continue;
    const parsed = BookOptionListSchema.safeParse(it.data);
    if (!parsed.success || parsed.data.edition !== edition) continue;
    const list = parsed.data;
    const rule = OPTION_LIST_RULES[edition][list.kind];
    const cls = classes.find((c) => c.id === list.classId);
    if (!rule || rule.classId !== list.classId || !cls) continue;
    const sub = list.subclassId ? cls.subclasses.find((x) => x.id === list.subclassId) : null;
    if (list.subclassId && !sub) continue; // a subclasse do livro não está aqui
    const holder = sub ?? cls;
    if (holder.features.some((f) => f.id.startsWith(`${list.id}-escolha-`))) continue;
    // A Metamagia já vem do conteúdo aberto, com as ações e os custos: a lista do livro não repete.
    const native = holder.features.some((f) =>
      f.choices.some((c) => c.type === "option" && c.id.startsWith(`${list.classId}-${list.kind}`)),
    );
    if (native) continue;
    // Mecânica conferida de cada opção, pelo nome (Explosão Agonizante, Visão Diabólica…).
    const spellIds = new Set(spells.map((x) => x.id).concat(base.spells.map((x) => x.id)));
    const rules = BOOK_OPTION_MECHANICS[edition][list.kind] ?? {};
    const withRules = list.options.map((o): (typeof list.options)[number] => {
      const r = rules[normalizeName(o.name.pt)];
      if (!r) return o;
      const effects = (r.effects ?? []).filter(
        (e) => e.type !== "always_prepared" || e.spells.every((id) => spellIds.has(id)),
      );
      return { ...o, effects: [...o.effects, ...effects], mechanics: r.mechanics };
    });
    let known = 0;
    const added = rule.counts.map(([level, total]) => {
      const n = total - known;
      known = total;
      return {
        id: `${list.id}-escolha-${level}`,
        name: { pt: `${list.name.pt}: ${known === n ? `escolha ${n}` : `mais ${n}`}`, en: list.name.en },
        level,
        effects: [],
        choices: [
          {
            id: `${list.id}-${level}`,
            type: "option" as const,
            label: list.name,
            choose: n,
            classId: list.classId,
            // Manobras: cada uma gasta um Dado de Superioridade e vira ação na aba Combate.
            options:
              list.kind === "maneuvers"
                ? withRules.map((o) => ({ ...o, effects: [...o.effects, { type: "maneuver" as const }] }))
                : withRules,
          },
        ],
        mechanics: "complete" as const,
      };
    });
    // Com a lista do livro, as Invocações Místicas passam a funcionar na ficha.
    const marked = holder.features.map((f) =>
      list.kind === "invocations" && f.id === "eldritch-invocations"
        ? { ...f, mechanics: "complete" as const }
        : f,
    );
    const features = [...marked, ...added].sort((a, b) => a.level - b.level);
    if (sub) {
      const i = cls.subclasses.indexOf(sub);
      cls.subclasses[i] = { ...sub, features };
    } else {
      cls.features = features;
    }
    changed = true;
  }
  if (!spells.length && !feats.length && !backgrounds.length && !beasts.length && !changed) return base;
  return {
    ...base,
    spells: [...base.spells, ...spells],
    feats: [...base.feats, ...feats],
    backgrounds: [...base.backgrounds, ...backgrounds],
    races: changed ? races : base.races,
    classes: changed ? classes : base.classes,
    subclassSpells,
    beasts: [...(base.beasts ?? []), ...beasts],
  };
}

/** Injeta a camada de dados nas telas (Tauri no app; memória nos testes e no navegador). */
export function ServicesProvider({
  storage,
  rng,
  children,
}: {
  storage: Storage;
  rng?: Rng | undefined;
  children: ReactNode;
}) {
  const characters = useMemo(() => new CharacterService(storage), [storage]);
  const [loaded, setLoaded] = useState<{
    packs: Record<Edition, ContentPack>;
    fromBooks: Map<string, BookContent>;
  }>({
    packs: SRD,
    fromBooks: new Map(),
  });

  /** Lê o conteúdo dos livros das duas edições e monta os pacotes (sem mexer no estado). */
  const load = useCallback(async () => {
    const [c14, c24] = await Promise.all([storage.bookContent("2014"), storage.bookContent("2024")]);
    const packs = { "2014": mergeBookContent("2014", c14), "2024": mergeBookContent("2024", c24) };
    const fromBooks = new Map(
      [...c14.map((c) => ["2014", c] as const), ...c24.map((c) => ["2024", c] as const)].map(([ed, c]) => [
        bookKeyOf(ed, c.kind, c.entityId),
        c,
      ]),
    );
    return { packs, fromBooks };
  }, [storage]);
  const apply = useCallback(
    (next: { packs: Record<Edition, ContentPack>; fromBooks: Map<string, BookContent> }) => {
      characters.setPacks(next.packs);
      setLoaded(next);
    },
    [characters],
  );
  const reload = useCallback(async () => {
    try {
      apply(await load());
    } catch {
      // Sem biblioteca (armazenamento indisponível): o app segue só com o SRD.
    }
  }, [load, apply]);

  useEffect(() => {
    load()
      .then(apply)
      .catch(() => undefined);
  }, [load, apply]);

  const value = useMemo(
    () => ({
      storage,
      characters,
      rng: rng ?? new CryptoRng(),
      content: { ...loaded, reload },
    }),
    [storage, characters, rng, loaded, reload],
  );
  return <ServicesContext.Provider value={value}>{children}</ServicesContext.Provider>;
}

export function useServices(): Services {
  const s = useContext(ServicesContext);
  if (!s) throw new Error("useServices fora de ServicesProvider");
  return s;
}

/** Conteúdo da edição (SRD + livros do jogador). */
export function usePack(edition: Edition): ContentPack {
  return useServices().content.packs[edition];
}

/** Mensagem legível para qualquer erro (sem esconder o detalhe técnico). */
export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : String(e));
