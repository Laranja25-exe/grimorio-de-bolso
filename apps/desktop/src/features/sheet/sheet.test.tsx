// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, CharacterStateSchema, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";

/** Cenário 1 aprovado (documentation/tests/cenarios-v0.1.md). */
const aldric = {
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-00000000000a",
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
};

const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

async function openSheet(pickImage?: () => Promise<string | null>) {
  const user = userEvent.setup();
  const storage = new MemoryStorage(pickImage ? { dialogs: { pickImage } } : {});
  const profile = await storage.createProfile("Rafa", null);
  await new CharacterService(storage).create(profile.id, aldric);
  render(<App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: /^Aldric Humano/ }));
  await screen.findByRole("heading", { level: 1, name: "Aldric" });
  return { user, storage, profile };
}

const stored = async (storage: MemoryStorage, profileId: string) =>
  CharacterStateSchema.parse((await storage.getCharacter(profileId, aldric.id)).state);

describe("Ficha — aba Principal", () => {
  it("mostra os valores aprovados do cenário 1 e explica cada um", async () => {
    const { user } = await openSheet();

    const ac = screen.getByRole("button", { name: "Classe de Armadura: 12. Ver como foi calculado" });
    await user.click(ac);
    const pop = await screen.findByRole("dialog");
    expect(within(pop).getByText("Sem armadura: 10 + DES")).toBeInTheDocument();
    const rows = within(pop)
      .getAllByRole("row")
      .map((r) => r.textContent);
    expect(rows).toEqual(["Base sem armadura10", "Destreza+2", "Total12"]);
    await user.keyboard("{Escape}");

    expect(screen.getByRole("button", { name: "Força: +3 16. Ver como foi calculado" })).toHaveTextContent(
      "+3 16",
    );
    expect(screen.getByRole("button", { name: "Atletismo: +5. Ver como foi calculado" })).toHaveTextContent(
      "+5",
    );
    expect(
      screen.getByRole("button", { name: "Força: Resistência +5. Ver como foi calculado" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Percepção passiva: 13. Ver como foi calculado" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Comum, Élfico, Anão, Celestial")).toBeInTheDocument();
    // Guerreiro 1 com Defesa: Estilo de Luta e Retomar o Fôlego já têm efeito (04/12/2026).
    expect(screen.queryByRole("heading", { name: "Ainda sem efeito aplicado" })).toBeNull();
  });

  it("explica a Força com a origem de cada parcela (valor-base + Humano)", async () => {
    const { user } = await openSheet();
    await user.click(screen.getByRole("button", { name: "Força: +3 16. Ver como foi calculado" }));
    const rows = within(await screen.findByRole("dialog"))
      .getAllByRole("row")
      .map((r) => r.textContent);
    expect(rows).toEqual(["Valor-base15", "Humano+1", "Total16"]);
  });

  it("edita PV atuais e temporários, salva com revisão e recusa valores fora da faixa", async () => {
    const { user, storage, profile } = await openSheet();
    const current = screen.getByLabelText("PV atuais");
    const save = screen.getByRole("button", { name: "Salvar PV" });
    expect(current).toHaveValue(12);
    expect(save).toBeDisabled();

    await user.clear(current);
    await user.type(current, "13"); // acima do máximo
    expect(save).toBeDisabled();

    await user.clear(current);
    await user.type(current, "7");
    await user.clear(screen.getByLabelText("PV temporários"));
    await user.type(screen.getByLabelText("PV temporários"), "4");
    await user.click(save);

    expect(await screen.findByText("Pontos de vida salvos.")).toBeInTheDocument();
    const state = await stored(storage, profile.id);
    expect(state.hitPoints).toEqual({ current: 7, temporary: 4 });
    expect((await storage.characterHistory(profile.id, aldric.id)).map((e) => e.type)).toEqual([
      "created",
      "hp-changed",
    ]);
  });

  it("conflito: se a ficha mudou em outro lugar, não sobrescreve e oferece recarregar", async () => {
    const { user, storage, profile } = await openSheet();
    // Outra janela salva antes (revisão 1 → 2).
    await new CharacterService(storage).update(profile.id, { ...aldric, name: "Aldric de outra janela" }, 1);

    await user.clear(screen.getByLabelText("PV atuais"));
    await user.type(screen.getByLabelText("PV atuais"), "5");
    await user.click(screen.getByRole("button", { name: "Salvar PV" }));

    expect(await screen.findByText(/alterada em outro lugar/)).toBeInTheDocument();
    expect((await stored(storage, profile.id)).hitPoints.current).toBeNull();
    await user.click(screen.getByRole("button", { name: "Recarregar" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Aldric de outra janela" }),
    ).toBeInTheDocument();
  });

  it("aba Magias de quem não conjura explica o motivo", async () => {
    const { user } = await openSheet();
    await user.click(screen.getByRole("tab", { name: "Magias" }));
    expect(screen.getByText("Este personagem ainda não conjura magias.")).toBeInTheDocument();
  });
});

describe("Ficha — Personalidade e História", () => {
  it("edita nome e história; só salva quando há alterações", async () => {
    const { user, storage, profile } = await openSheet();
    await user.click(screen.getByRole("tab", { name: "Personalidade e História" }));
    const save = screen.getByRole("button", { name: "Salvar alterações" });
    expect(save).toBeDisabled();

    await user.type(screen.getByLabelText("História"), "Criado em um mosteiro.");
    expect(screen.getByText("Há alterações não salvas.")).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Nome"));
    await user.type(screen.getByLabelText("Nome"), "Aldric, o Bravo");
    await user.click(save);

    expect(await screen.findByRole("heading", { level: 1, name: "Aldric, o Bravo" })).toBeInTheDocument();
    const state = await stored(storage, profile.id);
    expect(state.details.backstory).toBe("Criado em um mosteiro.");
  });
});

describe("Retrato", () => {
  it("escolher retrato salva na ficha e aparece na biblioteca", async () => {
    const { user, storage, profile } = await openSheet(async () => PNG);
    await user.click(screen.getByRole("button", { name: "Escolher retrato" }));
    expect(await screen.findByText("Retrato atualizado.")).toBeInTheDocument();

    const state = await stored(storage, profile.id);
    expect(state.portrait).toMatch(/^[0-9a-f-]{36}\.png$/);
    await waitFor(() => expect(document.querySelector("img.portrait")).toHaveAttribute("src", PNG));

    await user.click(screen.getByRole("button", { name: "Voltar à biblioteca" }));
    await waitFor(() => expect(document.querySelector(".card img.portrait")).toHaveAttribute("src", PNG));

    // Remover volta ao selo
    await user.click(screen.getByRole("button", { name: /^Aldric Humano/ }));
    await user.click(await screen.findByRole("button", { name: "Remover retrato" }));
    await screen.findByText("Retrato atualizado.");
    expect((await stored(storage, profile.id)).portrait).toBeNull();
  });

  it("arquivo que não é imagem mostra erro e não altera a ficha", async () => {
    const { user, storage, profile } = await openSheet(async () => "data:text/plain;base64,b2k=");
    await user.click(screen.getByRole("button", { name: "Escolher retrato" }));
    expect(await screen.findByText(/não é uma imagem PNG, JPEG ou WebP/)).toBeInTheDocument();
    expect((await stored(storage, profile.id)).portrait).toBeNull();
  });
});
