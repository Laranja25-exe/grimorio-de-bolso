import { beforeEach, describe, expect, it } from "vitest";
import { MemoryStorage } from "./memory-storage";
import { StorageError, type SaveCharacterInput, type Storage } from "./storage";

/*
 * Testes de contrato da camada de dados. Espelham os testes Rust de `src-tauri/src/storage`
 * (mesmas regras, mesmos códigos de erro), executados aqui contra a implementação em memória.
 */

const ID = "11111111-1111-4111-8111-111111111111";
const save = (name: string, edition = "2014", eventType = "created"): SaveCharacterInput => ({
  state: { schemaVersion: 1, id: ID, name, edition },
  summary: {
    raceId: "human",
    subraceId: null,
    classes: [{ classId: "fighter", level: 1, subclassId: null }],
    level: 1,
  },
  eventType,
  eventPayload: {},
});

async function expectCode(p: Promise<unknown>, code: StorageError["code"]) {
  await expect(p).rejects.toBeInstanceOf(StorageError);
  await expect(p).rejects.toMatchObject({ code });
}

describe("Storage (contrato) — MemoryStorage", () => {
  let s: Storage;
  let profile: string;
  beforeEach(async () => {
    s = new MemoryStorage();
    profile = (await s.createProfile("Jogador", null)).id;
  });

  it("perfis: criação com nome aparado, ordenação e validação", async () => {
    await s.createProfile("  ana  ", "a.png");
    expect((await s.listProfiles(false)).map((p) => p.name)).toEqual(["ana", "Jogador"]);
    await expectCode(s.createProfile("   ", null), "invalid");
    await expectCode(s.updateProfile("../../etc", "x", null), "invalid");
  });

  it("perfis: excluir exige arquivar antes", async () => {
    await expectCode(s.deleteProfile(profile), "invalid");
    await s.setProfileArchived(profile, true);
    expect(await s.listProfiles(false)).toEqual([]);
    await s.deleteProfile(profile);
    expect(await s.listProfiles(true)).toEqual([]);
  });

  it("personagem: criar, atualizar com revisão e registrar histórico", async () => {
    expect((await s.saveCharacter(profile, save("Thorin"), null)).revision).toBe(1);
    const updated = await s.saveCharacter(profile, save("Thorin II", "2014", "edited"), 1);
    expect(updated.revision).toBe(2);
    expect((updated.state as { name: string }).name).toBe("Thorin II");
    expect((await s.characterHistory(profile, ID)).map((e) => [e.revision, e.type])).toEqual([
      [1, "created"],
      [2, "edited"],
    ]);
  });

  it("personagem: revisão desatualizada é conflito, não sobrescrita", async () => {
    await s.saveCharacter(profile, save("A"), null);
    await s.saveCharacter(profile, save("B", "2014", "edited"), 1);
    await expectCode(s.saveCharacter(profile, save("C", "2014", "edited"), 1), "revision-conflict");
    expect((await s.getCharacter(profile, ID)).name).toBe("B");
  });

  it("personagem: edição não muda; criação não duplica; estado inconsistente é recusado", async () => {
    await s.saveCharacter(profile, save("A"), null);
    await expectCode(s.saveCharacter(profile, save("A", "2024", "edited"), 1), "invalid");
    await expectCode(s.saveCharacter(profile, save("A"), null), "already-exists");
    await expectCode(s.saveCharacter(profile, save("A", "5e"), null), "invalid");
    await expectCode(s.saveCharacter(profile, save("A", "2014", "Created!"), null), "invalid");
  });

  it("personagem: arquivar antes de excluir; histórico removido junto", async () => {
    await s.saveCharacter(profile, save("A"), null);
    await expectCode(s.deleteCharacter(profile, ID), "invalid");
    await s.setCharacterArchived(profile, ID, true);
    expect(await s.listCharacters(profile, false)).toEqual([]);
    expect(await s.listCharacters(profile, true)).toHaveLength(1);
    await s.deleteCharacter(profile, ID);
    expect(await s.listCharacters(profile, true)).toEqual([]);
    expect(await s.characterHistory(profile, ID)).toEqual([]);
  });

  it("perfis são isolados", async () => {
    const other = (await s.createProfile("Outro", null)).id;
    await s.saveCharacter(profile, save("A"), null);
    expect(await s.listCharacters(other, true)).toEqual([]);
    await expectCode(s.getCharacter(other, ID), "not-found");
    await s.saveCharacter(other, save("B", "2024"), null);
    expect((await s.getCharacter(profile, ID)).name).toBe("A");
  });

  it("preferências são por perfil e validam a chave", async () => {
    const other = (await s.createProfile("Outro", null)).id;
    expect(await s.getPreference(profile, "library.view")).toBeNull();
    await s.setPreference(profile, "library.view", "list");
    await s.setPreference(profile, "library.view", "grid");
    expect(await s.getPreference(profile, "library.view")).toBe("grid");
    expect(await s.getPreference(other, "library.view")).toBeNull();
    await expectCode(s.setPreference(profile, "DROP TABLE", 1), "invalid");
  });

  it("dados devolvidos são cópias (alterar o retorno não altera o armazenado)", async () => {
    const rec = await s.saveCharacter(profile, save("A"), null);
    (rec.state as { name: string }).name = "Hackeado";
    expect((await s.getCharacter(profile, ID)).name).toBe("A");
  });

  it("rolagens: histórico pessoal tem as privadas; o compartilhado não; limpar e excluir apagam", async () => {
    await s.saveCharacter(profile, save("A"), null);
    await s.addRoll(profile, ID, false, { kind: "d20", total: 11 });
    await s.addRoll(profile, ID, true, { kind: "d20", total: 3 });
    await s.addRoll(profile, null, false, { kind: "expression", total: 7 });
    expect((await s.listRolls(profile, ID, 50)).map((r) => r.data.total)).toEqual([3, 11]);
    expect((await s.listRolls(profile, null, 50)).map((r) => r.data.total)).toEqual([7, 11]);
    await expect(s.addRoll(profile, "nao-e-uuid", false, {})).rejects.toMatchObject({ code: "invalid" });
    expect(await s.clearRolls(profile, ID)).toBe(2);
    expect((await s.listRolls(profile, null, 50)).map((r) => r.data.total)).toEqual([7]);
  });
});
