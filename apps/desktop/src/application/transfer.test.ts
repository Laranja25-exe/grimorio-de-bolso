import { beforeEach, describe, expect, it } from "vitest";
import { CHARACTER_SCHEMA_VERSION, emptyDetails } from "@dnd/rules-engine";
import { MemoryStorage } from "../data/memory-storage";
import { CharacterService, RuleViolationError } from "./characters";
import { buildExport, exportFileName, ImportError, parseExport, stableStringify } from "./transfer";

const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

/** Cenário 1 aprovado. */
const aldric = () =>
  ({
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: "22222222-2222-4222-8222-222222222222",
    edition: "2014",
    name: "Aldric",
    classes: [{ classId: "fighter", level: 1, subclassId: null, hitPointRolls: [] }],
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: "acolyte",
    abilityScores: { method: "point-buy", base: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 } },
    backgroundAbilityBonuses: null,
    choices: {
      "fighter-skills": ["athletics", "perception"],
      "human-language": ["elvish"],
      "acolyte-languages": ["dwarvish", "celestial"],
      "fighter-fighting-style": ["defense"],
    },
    portrait: null,
    portraitRig: null,
    portraitFrame: null,
    damageDefenses: [],
    cover: "none",
    rage: null,
    relentlessUses: 0,
    wildShape: null,
    knownForms: [],
    featSpells: {},
    progression: { mode: "milestone", xp: 0 },
    resources: {},
    hitDiceSpent: {},
    conditions: [],
    exhaustion: 0,
    death: { successes: 0, failures: 0, stable: false, dead: null },
    attacks: [],
    combat: null,
    inventory: [],
    coins: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
    spells: [],
    spellSlotsSpent: {},
    pactSlotsSpent: 0,
    concentration: null,
    homebrew: { features: [], adjustments: [], overrides: {} },
    optionalRules: { feats: false },
    hitPoints: { current: 7, temporary: 2 },
    details: { ...emptyDetails(), backstory: "Criado em um mosteiro." },
  }) as const;

describe("formato de exportação", () => {
  it("chaves em ordem estável (o mesmo conteúdo gera o mesmo texto)", () => {
    expect(stableStringify({ b: 1, a: { d: [2, { z: 1, y: 2 }], c: null } })).toBe(
      '{"a":{"c":null,"d":[2,{"y":2,"z":1}]},"b":1}',
    );
  });

  it("ida e volta preserva o personagem e o retrato exatamente", async () => {
    const text = await buildExport(aldric() as never, PNG, "0.0.1");
    const back = await parseExport(text);
    expect(back.character).toEqual(aldric());
    expect(back.portrait).toBe(PNG);
  });

  it("detecta qualquer alteração no arquivo (integridade)", async () => {
    const file = JSON.parse(await buildExport(aldric() as never, null, "0.0.1"));
    file.character.abilityScores.base.str = 18;
    await expect(parseExport(JSON.stringify(file))).rejects.toThrow(/alterado ou está corrompido/);
  });

  it("recusa JSON inválido, arquivos de outro formato e versões mais novas", async () => {
    await expect(parseExport("{ não é json")).rejects.toBeInstanceOf(ImportError);
    await expect(parseExport('{"format":"outra-coisa"}')).rejects.toThrow(/não é uma ficha exportada/);
    const file = JSON.parse(await buildExport(aldric() as never, null, "0.0.1"));
    file.formatVersion = 99;
    await expect(parseExport(JSON.stringify(file))).rejects.toThrow(/versão mais nova/);
  });

  it("nome de arquivo seguro para o Windows", () => {
    expect(exportFileName({ ...aldric(), name: 'Al:dr/ic "O" <Bravo>' } as never)).toBe(
      "Al_dr_ic _O_ _Bravo_ (D&D 2014).json",
    );
  });
});

describe("CharacterService — exportar e importar (cenário obrigatório)", () => {
  let storage: MemoryStorage;
  let service: CharacterService;
  let a: string;
  let b: string;
  beforeEach(async () => {
    storage = new MemoryStorage({ dialogs: { pickImage: async () => PNG } });
    service = new CharacterService(storage);
    a = (await storage.createProfile("A", null)).id;
    b = (await storage.createProfile("B", null)).id;
  });

  it("exportar → importar em outro perfil: estado e ficha idênticos, retrato incluído", async () => {
    const portrait = await storage.importPortrait(a);
    const original = await service.create(a, { ...aldric(), portrait });
    const file = await service.exportCharacter(a, aldric().id, "0.0.1");
    expect(file.fileName).toBe("Aldric (D&D 2014).json");

    const imported = await service.importCharacter(b, file.contents, "(importado)");
    expect(imported.state.id).toBe(aldric().id); // ID livre no perfil B: mantido
    expect({ ...imported.state, portrait: null }).toEqual({ ...original.state, portrait: null });
    expect(imported.sheet).toEqual(original.sheet);
    expect(await storage.readPortrait(b, imported.state.portrait!)).toBe(PNG);
    expect((await storage.characterHistory(b, aldric().id)).map((e) => e.type)).toEqual(["imported"]);
  });

  it("importar no mesmo perfil vira cópia — nunca sobrescreve", async () => {
    await service.create(a, aldric());
    const file = await service.exportCharacter(a, aldric().id, "0.0.1");
    const copy = await service.importCharacter(a, file.contents, "(importado)");
    expect(copy.state.id).not.toBe(aldric().id);
    expect(copy.state.name).toBe("Aldric (importado)");
    expect((await storage.getCharacter(a, aldric().id)).revision).toBe(1);
    expect(await storage.listCharacters(a, false)).toHaveLength(2);
  });

  it("ficha íntegra mas que viola as regras é recusada pelo motor e nada é gravado", async () => {
    const broken = {
      ...aldric(),
      choices: { ...aldric().choices, "fighter-skills": ["athletics", "insight"] },
    };
    const text = await buildExport(broken as never, PNG, "0.0.1");
    await expect(service.importCharacter(b, text, "(importado)")).rejects.toBeInstanceOf(RuleViolationError);
    expect(await storage.listCharacters(b, true)).toEqual([]);
  });
});
