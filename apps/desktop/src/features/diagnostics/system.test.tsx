// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { MemoryStorage } from "../../data/memory-storage";
import { CharacterService } from "../../application/characters";
import { CHARACTER_SCHEMA_VERSION, emptyDetails } from "@dnd/rules-engine";

async function setup(storage = new MemoryStorage()) {
  const user = userEvent.setup();
  render(<App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Sistema" }));
  await screen.findByRole("heading", { level: 1, name: "Sistema" });
  return { storage, user };
}

describe("Sistema (M30)", () => {
  it("diagnóstico: módulos e bancos conferidos, com o nome do perfil e problema destacado", async () => {
    const storage = new MemoryStorage();
    await storage.createProfile("Rafa", null);
    const ana = await storage.createProfile("Ana", null);
    storage.brokenProfiles.add(ana.id);
    const { user } = await setup(storage);
    expect(screen.getByText("0.0.0-dev (build teste)")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Conferir agora" }));
    expect(await screen.findByText("1 problema encontrado.")).toBeInTheDocument();
    const motor = screen.getByText("Motor de regras").closest("li")!;
    expect(motor).toHaveTextContent("OK: motor");
    expect(motor).toHaveTextContent("cenário 1 confere");
    expect(screen.getByText("Perfil Rafa").closest("li")).toHaveTextContent("OK: íntegro");
    const broken = screen.getByText("Perfil Ana").closest("li")!;
    expect(broken).toHaveTextContent("Problema: file is not a database");
    expect(broken).toHaveAttribute("data-ok", "false");
  });

  it("depuração ampliada, últimos registros e relatório técnico sem nomes de perfis", async () => {
    const storage = new MemoryStorage();
    await storage.createProfile("Rafa", null);
    const { user } = await setup(storage);
    await user.click(screen.getByRole("checkbox", { name: /Depuração ampliada/ }));
    expect((await storage.diagnose()).debugLogging).toBe(true);

    await user.click(screen.getByRole("button", { name: "Mostrar últimos registros" }));
    expect(await screen.findByLabelText("Últimos registros")).toHaveTextContent("depuração ampliada ligada");

    await user.click(screen.getByRole("button", { name: "Exportar relatório técnico" }));
    const saved = await screen.findByText(/Relatório salvo em/);
    const path = saved.textContent!.match(/em (.+)\.$/)![1]!;
    const text = storage.files.get(path)!;
    expect(text).toContain("Grimório de Bolso — relatório técnico");
    expect(text).toContain("OK engine:");
    expect(text).toContain("Depuração ampliada: ligada");
    expect(text).not.toContain("Rafa");
  });

  it("atualização: recusa sem assinatura, alterado ou mais antigo; com assinatura faz backup e instala", async () => {
    let next = "";
    const storage = new MemoryStorage({ dialogs: { openFile: async () => next } });
    const p = await storage.createProfile("Rafa", null);
    const base = { sizeBytes: 5_000_000, version: "0.5.0", comparison: "newer" as const };
    storage.installers.set("a.exe", { ...base, fileName: "a.exe", signature: "missing" });
    storage.installers.set("b.exe", { ...base, fileName: "b.exe", signature: "invalid" });
    storage.installers.set("c.exe", {
      ...base,
      fileName: "c.exe",
      signature: "ok",
      version: "0.3.0",
      comparison: "older",
    });
    storage.installers.set("d.exe", {
      ...base,
      fileName: "Grimório de Bolso_0.5.0_x64-setup.exe",
      signature: "ok",
    });
    const { user } = await setup(storage);
    const pick = async (path: string) => {
      next = path;
      await user.click(screen.getByRole("button", { name: "Escolher instalador baixado" }));
    };

    await pick("a.exe");
    expect(await screen.findByText(/Falta o arquivo .sig/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Fazer backup e instalar" })).not.toBeInTheDocument();
    await pick("b.exe");
    expect(await screen.findByText(/A assinatura não confere/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Fazer backup e instalar" })).not.toBeInTheDocument();
    await pick("c.exe");
    expect(await screen.findByText(/Voltar de versão não é permitido/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Fazer backup e instalar" })).not.toBeInTheDocument();

    await pick("d.exe");
    expect(await screen.findByText(/Assinatura conferida/)).toBeInTheDocument();
    expect(screen.getByText("Versão 0.5.0 (você usa a 0.0.0-dev).")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Fazer backup e instalar" }));
    expect(await screen.findByText(/Backup de 1 perfil feito/)).toBeInTheDocument();
    expect(storage.installed).toEqual(["d.exe"]);
    expect(await storage.listBackups(p.id)).toHaveLength(1);
  });

  it("Alt+S abre e fecha o Sistema, mesmo sem perfil aberto", async () => {
    const user = userEvent.setup();
    render(<App storage={new MemoryStorage()} />);
    await screen.findByRole("button", { name: "Sistema" });
    await user.keyboard("{Alt>}s{/Alt}");
    expect(await screen.findByRole("heading", { level: 1, name: "Sistema" })).toBeInTheDocument();
    await user.keyboard("{Alt>}s{/Alt}");
    expect(screen.queryByRole("heading", { level: 1, name: "Sistema" })).not.toBeInTheDocument();
  });

  it("retratos sem uso há mais de um dia vão para a lixeira do app; o da ficha fica (B-09)", async () => {
    let clock = 1_000;
    let pick = "data:image/png;base64,AAAA";
    const storage = new MemoryStorage({ now: () => clock, dialogs: { pickImage: async () => pick } });
    const p = await storage.createProfile("Rafa", null);
    const used = await storage.importPortrait(p.id);
    pick = "data:image/png;base64,BBBB";
    await storage.importPortrait(p.id); // trocado depois: ninguém usa
    await new CharacterService(storage).create(p.id, {
      schemaVersion: CHARACTER_SCHEMA_VERSION,
      id: "00000000-0000-4000-8000-0000000000b9",
      name: "Aldric",
      edition: "2014",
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
      hitPoints: { current: null, temporary: 0 },
      details: emptyDetails(),
      portrait: used,
    });
    clock += 2 * 24 * 60 * 60 * 1000;
    const { user } = await setup(storage);
    await user.click(screen.getByRole("button", { name: "Conferir agora" }));
    expect(await screen.findByText(/1 retrato que nenhuma ficha usa/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mover para a lixeira do app" }));
    expect(await screen.findByText("1 retrato movido para a lixeira do app.")).toBeInTheDocument();
    expect(screen.getByText("Nenhum retrato sem uso.")).toBeInTheDocument();
    expect(await storage.readPortrait(p.id, used!)).toBe("data:image/png;base64,AAAA");
    expect(storage.trashedPortraits).toHaveLength(1);
  });
});
