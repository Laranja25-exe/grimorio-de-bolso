// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { MemoryStorage } from "../../data/memory-storage";

async function setup() {
  const storage = new MemoryStorage({ dialogs: { pickFolder: async () => "E:/pendrive" } });
  const profile = await storage.createProfile("Rafa", null);
  const user = userEvent.setup();
  render(<App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: "Backups" }));
  await screen.findByRole("heading", { name: "Backups" });
  return { storage, user, profile };
}

describe("Backups (M27)", () => {
  it("padrão ligado; muda frequência, quantos guardar e a cópia extra", async () => {
    const { storage, user, profile } = await setup();
    expect(await screen.findByText("Ainda não foi feito nenhum backup automático.")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Fazer backup automático" })).toBeChecked();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();

    await user.selectOptions(screen.getByLabelText("Frequência"), "A cada 6 horas");
    await user.selectOptions(screen.getByLabelText("Guardar os últimos"), "20 backups");
    await user.click(screen.getByRole("button", { name: "Escolher pasta" }));
    expect(await screen.findByText("E:/pendrive")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText("Configuração salva.")).toBeInTheDocument();
    expect(await storage.getAutoBackup(profile.id)).toMatchObject({
      intervalHours: 6,
      keep: 20,
      extraDir: "E:/pendrive",
    });
  });

  it("backup agora (com cópia extra), histórico, conferir e restaurar como perfil novo", async () => {
    const { storage, user, profile } = await setup();
    await storage.setAutoBackup(profile.id, {
      enabled: true,
      intervalHours: 24,
      keep: 10,
      extraDir: "E:/pendrive",
    });
    await user.click(screen.getByRole("button", { name: "Voltar" }));
    await user.click(screen.getByRole("button", { name: "Backups" }));

    await user.click(await screen.findByRole("button", { name: "Fazer backup agora" }));
    expect(
      await screen.findByText(/Backup feito e conferido \(0 personagens\), com a cópia extra\./),
    ).toBeInTheDocument();
    await screen.findByText(/Cópia extra · automático/);
    const items = [...document.querySelectorAll<HTMLElement>(".backup-item")];
    expect(items.map((i) => i.textContent)).toEqual(
      expect.arrayContaining([
        expect.stringContaining("Neste computador · automático"),
        expect.stringContaining("Cópia extra · automático"),
      ]),
    );
    const localItem = items.find((i) => i.textContent?.includes("Neste computador"))!;

    await user.click(within(localItem).getByRole("button", { name: /^Conferir o backup/ }));
    expect(await screen.findByText(/está íntegro\./)).toBeInTheDocument();

    await user.click(within(localItem).getByRole("button", { name: /^Restaurar o backup/ }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Restaurar" }),
    );
    expect(
      await screen.findByText('Restaurado como o perfil "Rafa (restaurado)". Troque de perfil para abri-lo.'),
    ).toBeInTheDocument();
    expect((await storage.listProfiles(false)).map((p) => p.name)).toContain("Rafa (restaurado)");
  });

  it("pendrive fora: o backup local vale e o aviso aparece; backup estragado é recusado", async () => {
    const { storage, user, profile } = await setup();
    await storage.setAutoBackup(profile.id, {
      enabled: true,
      intervalHours: 24,
      keep: 10,
      extraDir: "E:/pendrive",
    });
    storage.missingFolders.add("E:/pendrive");
    await user.click(await screen.findByRole("button", { name: "Fazer backup agora" }));
    expect(
      (await screen.findAllByText(/não está disponível \(pendrive ou HD fora\?\)/)).length,
    ).toBeGreaterThan(0);

    const [local] = await storage.listBackups(profile.id);
    storage.corruptBackups.add(local!.folder);
    await user.click(screen.getByRole("button", { name: /^Conferir o backup/ }));
    expect(await screen.findByText(/arquivo alterado ou corrompido/)).toBeInTheDocument();
  });
});
