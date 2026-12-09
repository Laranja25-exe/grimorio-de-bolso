import { describe, expect, it } from "vitest";
import type { Choice, ContentPack, Edition, Effect } from "@dnd/content-schema";
import { SRD } from "../src";

const EDITIONS: Edition[] = ["2014", "2024"];

/** Coleta todas as referências a IDs feitas por efeitos e escolhas de um pacote. */
function collectRefs(pack: ContentPack) {
  const refs: Array<{ where: string; kind: string; id: string }> = [];
  const fromEffect = (where: string, e: Effect) => {
    if (e.type === "proficiency") refs.push({ where, kind: e.kind, id: e.id });
    if (e.type === "skill_ability_bonus") e.skills.forEach((id) => refs.push({ where, kind: "skill", id }));
  };
  const fromChoice = (where: string, c: Choice) => {
    if (c.type === "proficiency" && Array.isArray(c.from))
      c.from.forEach((id) => refs.push({ where, kind: c.kind, id }));
    if (c.type === "language" && Array.isArray(c.from))
      c.from.forEach((id) => refs.push({ where, kind: "language", id }));
    if (c.type === "expertise") c.extraToolIds.forEach((id) => refs.push({ where, kind: "tool", id }));
    if (c.type === "option")
      c.options.forEach((o) => o.effects.forEach((e) => fromEffect(`${where}/${o.id}`, e)));
  };
  const fromFeature = (where: string, f: { id: string; effects: Effect[]; choices: Choice[] }) => {
    f.effects.forEach((e) => fromEffect(`${where}/${f.id}`, e));
    f.choices.forEach((c) => fromChoice(`${where}/${f.id}`, c));
  };
  for (const r of pack.races) {
    r.effects.forEach((e) => fromEffect(`race:${r.id}`, e));
    r.choices.forEach((c) => fromChoice(`race:${r.id}`, c));
    for (const t of r.traits) {
      t.effects.forEach((e) => fromEffect(`race:${r.id}/${t.id}`, e));
      t.choices.forEach((c) => fromChoice(`race:${r.id}/${t.id}`, c));
    }
    for (const s of r.subraces) {
      s.effects.forEach((e) => fromEffect(`subrace:${s.id}`, e));
      s.traits.forEach((t) => t.effects.forEach((e) => fromEffect(`subrace:${s.id}/${t.id}`, e)));
    }
  }
  for (const c of pack.classes) {
    c.armor.forEach((id) => refs.push({ where: `class:${c.id}`, kind: "armor", id }));
    c.tools.forEach((id) => refs.push({ where: `class:${c.id}`, kind: "tool", id }));
    c.weapons.forEach(
      (w) => w.type === "weapon" && refs.push({ where: `class:${c.id}`, kind: "weapon", id: w.id }),
    );
    c.choices.forEach((ch) => fromChoice(`class:${c.id}`, ch));
    c.features.forEach((f) => fromFeature(`class:${c.id}`, f));
    c.subclasses.forEach((sc) => sc.features.forEach((f) => fromFeature(`subclass:${sc.id}`, f)));
  }
  for (const b of pack.backgrounds) {
    b.skills.forEach((id) => refs.push({ where: `background:${b.id}`, kind: "skill", id }));
    b.tools.forEach((id) => refs.push({ where: `background:${b.id}`, kind: "tool", id }));
    b.choices.forEach((ch) => fromChoice(`background:${b.id}`, ch));
    if (b.originFeat) refs.push({ where: `background:${b.id}`, kind: "feat", id: b.originFeat.id });
  }
  return refs;
}

describe.each(EDITIONS)("SRD %s — integridade", (edition) => {
  const pack = SRD[edition];

  it("todo item pertence à edição do pacote", () => {
    const all = [
      ...pack.skills,
      ...pack.proficiencies,
      ...pack.languages,
      ...pack.races,
      ...pack.classes,
      ...pack.backgrounds,
      ...pack.feats,
    ];
    expect(all.length).toBeGreaterThan(0);
    for (const item of all) expect(item.edition, `${item.kind}:${item.id}`).toBe(edition);
  });

  it("IDs são únicos dentro de cada tipo", () => {
    for (const list of [
      pack.skills,
      pack.proficiencies,
      pack.languages,
      pack.races,
      pack.classes,
      pack.backgrounds,
      pack.feats,
    ]) {
      const ids = list.map((x) => x.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("toda referência aponta para um item existente na MESMA edição", () => {
    const known: Record<string, Set<string>> = {
      skill: new Set(pack.skills.map((s) => s.id)),
      saving_throw: new Set(["str", "dex", "con", "int", "wis", "cha"]),
      language: new Set(pack.languages.map((l) => l.id)),
      feat: new Set(pack.feats.map((f) => f.id)),
      armor: new Set(pack.proficiencies.filter((p) => p.category === "armor").map((p) => p.id)),
      weapon: new Set(
        pack.proficiencies
          .filter((p) => p.category === "weapon" || p.category === "weapon-category")
          .map((p) => p.id),
      ),
      tool: new Set(
        pack.proficiencies
          .filter((p) => !["armor", "weapon", "weapon-category"].includes(p.category))
          .map((p) => p.id),
      ),
    };
    const broken = collectRefs(pack).filter((r) => !known[r.kind]?.has(r.id));
    expect(broken).toEqual([]);
  });

  it("escolhas são satisfazíveis (escolher N de uma lista com pelo menos N opções)", () => {
    const choices: Array<[string, Choice]> = [
      ...pack.races.flatMap((r) => [
        ...r.choices.map((c) => [r.id, c] as [string, Choice]),
        ...r.traits.flatMap((t) => t.choices.map((c) => [`${r.id}/${t.id}`, c] as [string, Choice])),
      ]),
      ...pack.classes.flatMap((c) => c.choices.map((ch) => [c.id, ch] as [string, Choice])),
      ...pack.backgrounds.flatMap((b) => b.choices.map((ch) => [b.id, ch] as [string, Choice])),
    ];
    for (const [where, c] of choices) {
      if (
        (c.type === "proficiency" || c.type === "language" || c.type === "ability_bonus") &&
        Array.isArray(c.from)
      ) {
        expect(c.from.length, where).toBeGreaterThanOrEqual(c.choose);
        expect(new Set(c.from).size, `${where}: opções duplicadas`).toBe(c.from.length);
      }
    }
  });

  it("variantes de talento referenciadas por antecedentes existem", () => {
    for (const b of pack.backgrounds) {
      if (!b.originFeat?.variant) continue;
      const feat = pack.feats.find((f) => f.id === b.originFeat!.id);
      expect(
        feat?.variants.map((v) => v.id),
        b.id,
      ).toContain(b.originFeat.variant);
    }
  });

  it("toda escolha de talento tem ao menos uma opção na categoria pedida", () => {
    const featChoices = [
      ...pack.races.flatMap((r) => r.traits.flatMap((t) => t.choices)),
      ...pack.classes.flatMap((c) => c.features.flatMap((f) => f.choices)),
    ].filter((c) => c.type === "feat");
    for (const c of featChoices) {
      if (c.type !== "feat") continue;
      expect(pack.feats.filter((f) => f.category === c.category).length, c.id).toBeGreaterThan(0);
    }
  });

  it("cada classe tem exatamente a subclasse do SRD, e nenhuma característica dela antes do nível de subclasse", () => {
    for (const c of pack.classes) {
      expect(c.subclasses, c.id).toHaveLength(1);
      for (const f of c.subclasses[0]!.features) {
        expect(f.level, `${c.id}/${f.id}`).toBeGreaterThanOrEqual(c.subclassLevel);
      }
      // A primeira característica da subclasse chega exatamente no nível em que ela é escolhida.
      expect(Math.min(...c.subclasses[0]!.features.map((f) => f.level)), c.id).toBe(c.subclassLevel);
    }
  });

  it("progressão: características de nível 1 a 20, ids únicos, ordenadas por nível", () => {
    for (const c of pack.classes) {
      const all = [...c.features, ...c.subclasses.flatMap((s) => s.features)];
      expect(
        c.features.some((f) => f.level === 1),
        c.id,
      ).toBe(true);
      expect(new Set(all.map((f) => f.id)).size, `${c.id}: ids repetidos`).toBe(all.length);
      for (const list of [c.features, c.subclasses[0]!.features]) {
        const levels = list.map((f) => f.level);
        expect(levels, c.id).toEqual([...levels].sort((a, b) => a - b));
      }
    }
  });

  it("aumentos de atributo: níveis válidos, crescentes, e diferentes por classe/edição como nos livros", () => {
    const levels = (ed: Edition, id: string) => SRD[ed].classes.find((c) => c.id === id)!.improvementLevels;
    for (const c of pack.classes) {
      expect(c.improvementLevels, c.id).toEqual([...new Set(c.improvementLevels)].sort((a, b) => a - b));
    }
    expect(levels("2014", "wizard")).toEqual([4, 8, 12, 16, 19]);
    expect(levels("2014", "fighter")).toEqual([4, 6, 8, 12, 14, 16, 19]);
    expect(levels("2014", "rogue")).toEqual([4, 8, 10, 12, 16, 19]);
    expect(levels("2024", "wizard")).toEqual([4, 8, 12, 16]); // 19 = Dádiva Épica
    expect(levels("2024", "fighter")).toEqual([4, 6, 8, 12, 14, 16]);
    expect(levels("2024", "rogue")).toEqual([4, 8, 10, 12, 16]);
  });

  it("2024: toda classe tem a Dádiva Épica no nível 19; 2014 não tem", () => {
    for (const c of pack.classes) {
      const boon = c.features.find((f) => f.id === "epic-boon");
      if (c.edition === "2024") expect(boon?.level, c.id).toBe(19);
      else expect(boon, c.id).toBeUndefined();
    }
  });

  it("tem as 18 perícias e as 12 classes", () => {
    expect(pack.skills).toHaveLength(18);
    expect(pack.classes).toHaveLength(12);
  });
});

describe("separação de edições", () => {
  it("2014 não tem talentos de origem nem aumento de atributo por antecedente", () => {
    // Os talentos de 2014 (regra opcional, B-11) são todos "gerais": nada de origem, estilo ou Dádiva.
    expect(SRD["2014"].feats.map((f) => f.category)).toEqual(SRD["2014"].feats.map(() => "general"));
    expect(SRD["2014"].feats).toHaveLength(43); // 42 do LdJ 2014 + o próprio Incremento no Valor de Habilidade
    for (const b of SRD["2014"].backgrounds) {
      expect(b.abilityOptions).toBeNull();
      expect(b.originFeat).toBeNull();
    }
  });

  it("2024 não tem aumento de atributo vindo da raça", () => {
    for (const r of SRD["2024"].races) {
      const all = [...r.effects, ...r.subraces.flatMap((s) => s.effects)];
      expect(
        all.filter((e) => e.type === "ability_bonus"),
        r.id,
      ).toEqual([]);
      expect(
        r.choices.filter((c) => c.type === "ability_bonus"),
        r.id,
      ).toEqual([]);
    }
  });

  it("todo antecedente de 2024 oferece exatamente 3 atributos distintos e um talento de origem", () => {
    for (const b of SRD["2024"].backgrounds) {
      expect(new Set(b.abilityOptions).size, b.id).toBe(3);
      expect(b.originFeat, b.id).not.toBeNull();
    }
  });
});

describe("Pacotes de equipamento (B-22)", () => {
  it("cada edição tem os 7 pacotes, todo item do conteúdo existe e não é outro pacote", () => {
    for (const ed of EDITIONS) {
      const items = SRD[ed].items;
      const packs = items.filter((i) => i.kind === "gear" && i.category === "pack");
      expect(packs.map((p) => p.id).sort(), ed).toEqual([
        "burglars-pack",
        "diplomats-pack",
        "dungeoneers-pack",
        "entertainers-pack",
        "explorers-pack",
        "priests-pack",
        "scholars-pack",
      ]);
      for (const p of packs) {
        if (p.kind !== "gear") continue;
        for (const c of p.contents ?? []) {
          if (!("itemId" in c)) continue;
          const item = items.find((i) => i.id === c.itemId);
          expect(item, `${ed} ${p.id} → ${c.itemId}`).toBeDefined();
          expect(item!.kind === "gear" && item!.category === "pack", `${p.id} dentro de pacote`).toBe(false);
        }
      }
    }
  });

  it("preços e conteúdo conferidos nos livros: Explorador 10 PO; Sacerdote 19 PO (2014) e 33 PO (2024)", () => {
    const get = (ed: Edition, id: string) => SRD[ed].items.find((i) => i.id === id)!;
    expect(get("2014", "explorers-pack").costCp).toBe(1000);
    expect(get("2024", "explorers-pack").costCp).toBe(1000);
    expect(get("2014", "priests-pack").costCp).toBe(1900);
    expect(get("2024", "priests-pack").costCp).toBe(3300);
    const explorer24 = get("2024", "explorers-pack");
    expect(explorer24.kind === "gear" && explorer24.contents).toContainEqual({ itemId: "oil", quantity: 2 });
    const explorer14 = get("2014", "explorers-pack");
    expect(explorer14.kind === "gear" && explorer14.contents).toContainEqual({
      itemId: "mess-kit",
      quantity: 1,
    });
    expect(get("2024", "explorers-pack").name.pt).toBe("Kit de Aventureiro");
    expect(get("2014", "dungeoneers-pack").name.pt).toBe("Pacote de Aventureiro");
  });
});
