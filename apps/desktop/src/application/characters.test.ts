import { beforeEach, describe, expect, it } from "vitest";
import { CHARACTER_SCHEMA_VERSION, emptyDetails } from "@dnd/rules-engine";
import { MemoryStorage } from "../data/memory-storage";
import { StorageError } from "../data/storage";
import { CharacterService, RuleViolationError } from "./characters";

/** Guerreiro Humano 2014 — cenário 1 aprovado (documentation/tests/cenarios-v0.1.md). */
const fighter = () => ({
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
  } as Record<string, string[]>,
  hitPoints: { current: null, temporary: 0 },
  details: emptyDetails(),
});

describe("CharacterService — salvar passa pelo motor de regras", () => {
  let storage: MemoryStorage;
  let service: CharacterService;
  let profile: string;
  beforeEach(async () => {
    storage = new MemoryStorage();
    service = new CharacterService(storage);
    profile = (await storage.createProfile("Jogador", null)).id;
  });

  it("cria um personagem válido e devolve a ficha calculada", async () => {
    const { record, sheet } = await service.create(profile, fighter());
    expect(record.revision).toBe(1);
    expect(record.summary).toEqual({
      raceId: "human",
      subraceId: null,
      classes: [{ classId: "fighter", level: 1, subclassId: null, hitPointRolls: [] }],
      level: 1,
      portrait: null,
      portraitFrame: null,
    });
    expect(sheet.hitPointsMax.total).toBe(12);
  });

  it("recusa personagem que viola regras — e NÃO grava nada", async () => {
    const bad = fighter();
    bad.choices["fighter-skills"] = ["athletics", "insight"]; // Intuição já vem do Acólito
    await expect(service.create(profile, bad)).rejects.toBeInstanceOf(RuleViolationError);
    expect(await storage.listCharacters(profile, true)).toEqual([]);
  });

  it("recusa estado malformado (schema)", async () => {
    await expect(service.create(profile, { ...fighter(), edition: "5e" })).rejects.toThrow();
    expect(await storage.listCharacters(profile, true)).toEqual([]);
  });

  it("descarta respostas órfãs antes de gravar", async () => {
    const c = fighter();
    c.choices["wizard-skills"] = ["arcana", "history"];
    const { state } = await service.create(profile, c);
    expect(Object.keys(state.choices)).not.toContain("wizard-skills");
    const stored = await storage.getCharacter(profile, c.id);
    expect(Object.keys((stored.state as { choices: object }).choices)).not.toContain("wizard-skills");
  });

  it("ida e volta: o que foi salvo recarrega idêntico e gera a mesma ficha", async () => {
    const created = await service.create(profile, fighter());
    const loaded = await service.load(profile, fighter().id);
    expect(loaded.state).toEqual(created.state);
    expect(loaded.sheet).toEqual(created.sheet);
  });

  it("duplicar cria uma cópia independente, com novo ID e origem registrada", async () => {
    await service.create(profile, fighter());
    const copy = await service.duplicate(profile, fighter().id, "(cópia)");
    expect(copy.state.id).not.toBe(fighter().id);
    expect(copy.state.name).toBe("Aldric (cópia)");
    expect(copy.sheet).toEqual((await service.load(profile, fighter().id)).sheet);
    expect(await storage.characterHistory(profile, copy.state.id)).toEqual([
      expect.objectContaining({ type: "duplicated", payload: { from: fighter().id } }),
    ]);
    expect(await storage.listCharacters(profile, false)).toHaveLength(2);
  });

  it("atualização usa revisão e registra o evento", async () => {
    await service.create(profile, fighter());
    const renamed = { ...fighter(), name: "Aldric, o Bravo" };
    const { record } = await service.update(profile, renamed, 1);
    expect(record.revision).toBe(2);
    await expect(service.update(profile, renamed, 1)).rejects.toBeInstanceOf(StorageError);
    expect((await storage.characterHistory(profile, fighter().id)).map((e) => e.type)).toEqual([
      "created",
      "edited",
    ]);
  });

  it("pendência que a ficha já tinha não impede gravar dano; um erro novo continua bloqueando", async () => {
    await service.create(profile, fighter());
    // Escolha que ficou em aberto (ex.: conteúdo do livro chegou depois): gravada fora do serviço.
    const pending = { ...fighter(), choices: { ...fighter().choices } };
    delete pending.choices["fighter-fighting-style"];
    await storage.saveCharacter(
      profile,
      {
        state: pending as never,
        summary: (await storage.listCharacters(profile, true))[0]!.summary,
        eventType: "edited",
        eventPayload: {},
      },
      1,
    );
    const hurt = { ...pending, hitPoints: { current: 5, temporary: 0 } };
    const { record } = await service.update(profile, hurt, 2, "damage-taken");
    expect(record.revision).toBe(3);
    const worse = { ...hurt, choices: { ...hurt.choices, "fighter-skills": ["athletics", "insight"] } };
    await expect(service.update(profile, worse, 3)).rejects.toBeInstanceOf(RuleViolationError);
  });
});
