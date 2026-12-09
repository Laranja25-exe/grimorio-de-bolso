// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, CharacterStateSchema, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";

type User = ReturnType<typeof userEvent.setup>;

const aldric = (
  level: number,
  extra: Record<string, unknown> = {},
  choices: Record<string, string[]> = {},
  subclassId: string | null = null,
) => ({
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000b2",
  name: "Aldric",
  edition: "2014",
  classes: [{ classId: "fighter", level, subclassId, hitPointRolls: Array(level - 1).fill(null) }],
  race: { raceId: "human", subraceId: null, size: "medium" },
  backgroundId: "acolyte",
  abilityScores: { method: "point-buy", base: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 } },
  backgroundAbilityBonuses: null,
  choices: {
    "fighter-skills": ["athletics", "perception"],
    "human-language": ["elvish"],
    "acolyte-languages": ["dwarvish", "celestial"],
    "fighter-fighting-style": ["defense"],
    ...choices,
  },
  hitPoints: { current: null, temporary: 0 },
  details: emptyDetails(),
  ...extra,
});

async function openSheet(user: User, state: object) {
  const storage = new MemoryStorage();
  const profile = await storage.createProfile("Rafa", null);
  await new CharacterService(storage).create(profile.id, state);
  render(<App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: /^Aldric Humano/ }));
  await screen.findByRole("heading", { name: "Aldric" });
  const stored = async () => {
    const [c] = await storage.listCharacters(profile.id, false);
    return CharacterStateSchema.parse((await storage.getCharacter(profile.id, c!.id)).state);
  };
  const history = async () => await storage.characterHistory(profile.id, (await stored()).id);
  return { stored, history };
}

describe("Progressão por XP e marco (pela interface)", () => {
  it("troca para XP, soma XP e avisa quando o XP já permite subir", async () => {
    const user = userEvent.setup();
    const { stored, history } = await openSheet(user, aldric(1));
    await user.click(screen.getByRole("radio", { name: "Por pontos de experiência (XP)" }));
    expect(await screen.findByText("Progressão por XP ativada.")).toBeInTheDocument();

    await user.type(await screen.findByLabelText("Adicionar XP"), "950");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(await screen.findByText("XP atualizado: 950.")).toBeInTheDocument();
    expect(screen.getByText("XP: 950")).toBeInTheDocument();
    expect(screen.getByText(/O XP já permite subir até o nível 3\./)).toBeInTheDocument();
    expect((await stored()).progression).toEqual({ mode: "xp", xp: 950 });
    expect((await history()).map((e) => e.type)).toEqual(
      expect.arrayContaining(["progression-mode", "xp-changed"]),
    );
  });

  it("XP inválido não é gravado; negativo corrige sem passar de zero", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, aldric(1, { progression: { mode: "xp", xp: 100 } }));
    const input = screen.getByLabelText("Adicionar XP");
    await user.type(input, "abc");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(screen.getByText("Digite um número inteiro.")).toBeInTheDocument();
    expect((await stored()).progression.xp).toBe(100);
    await user.clear(input);
    await user.type(input, "-500");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    await screen.findByText("XP atualizado: 0.");
  });

  it("subir sem XP suficiente exige confirmar o ajuste manual, e o histórico marca isso", async () => {
    const user = userEvent.setup();
    const { history } = await openSheet(user, aldric(1, { progression: { mode: "xp", xp: 100 } }));
    await user.click(screen.getByRole("button", { name: "Subir de nível" }));
    expect(await screen.findByRole("heading", { name: "Ajuste manual de nível" })).toBeInTheDocument();
    const confirm = screen.getByRole("button", { name: "Confirmar: subir para o nível 2" });
    expect(confirm).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: "O mestre autorizou subir de nível mesmo assim" }));
    await user.click(confirm);
    await screen.findByText("Aldric subiu para o nível 2.");
    // A ficha mostra o aviso permanente de ajuste manual.
    expect(screen.getByText(/Ajuste manual: o nível 2 exige 300 XP/)).toBeInTheDocument();
    const levelUp = (await history()).find((e) => e.type === "level-up")!;
    expect(levelUp.payload).toMatchObject({ from: 1, to: 2, mode: "xp", manual: true });
  });

  it("por marco, subir nunca pede autorização", async () => {
    const user = userEvent.setup();
    await openSheet(user, aldric(1));
    await user.click(screen.getByRole("button", { name: "Subir de nível" }));
    await screen.findByRole("heading", { name: "Aldric: nível 1 → 2" });
    expect(screen.queryByRole("heading", { name: "Ajuste manual de nível" })).not.toBeInTheDocument();
  });
});

describe("Aba Características", () => {
  it("lista por origem e nível, com escolhas e status, e mostra o próximo nível", async () => {
    const user = userEvent.setup();
    await openSheet(user, aldric(4, {}, { "fighter-asi-4": ["str", "str"] }, "champion"));
    await user.click(screen.getByRole("tab", { name: "Características" }));

    const cls = screen.getByRole("region", { name: "Classe Guerreiro" });
    const items = within(cls)
      .getAllByRole("listitem")
      .map((li) => li.querySelector("strong")!.textContent);
    expect(items).toEqual([
      "Estilo de Luta",
      "Retomar o Fôlego",
      "Surto de Ação (um uso)",
      "Incremento no Valor de Habilidade",
    ]);
    expect(within(cls).getByText("Escolha: Defesa")).toBeInTheDocument();
    expect(within(cls).getByText("Escolha: Força +2")).toBeInTheDocument();
    // Desde 04/12/2026 o Guerreiro 4 não tem nada pendente: Estilo de Luta (Defesa), Retomar o Fôlego
    // (cura pelo botão), Surto de Ação (contador de usos) e o aumento de atributo.
    expect(within(cls).queryAllByText("Efeito ainda não aplicado")).toHaveLength(0);
    expect(within(cls).getAllByText("Efeito aplicado na ficha")).toHaveLength(4);

    expect(screen.getByRole("region", { name: "Subclasse Campeão" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Raça Humano" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Antecedente Acólito" })).toBeInTheDocument();
    const next = screen.getByRole("region", { name: "No próximo nível (5)" });
    expect(within(next).getByText("Ataque Extra")).toBeInTheDocument();
  });
});
