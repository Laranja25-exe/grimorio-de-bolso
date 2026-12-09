// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, CharacterStateSchema, emptyDetails, type Rng } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";

type User = ReturnType<typeof userEvent.setup>;

const fixed = (...values: number[]): Rng => ({
  roll: () => {
    const v = values.shift();
    if (v === undefined) throw new Error("acabaram os valores do dado de teste");
    return v;
  },
});

/** Aldric 2014 nível 5 (cenário 4): 44 PV, 5d10, Retomar o Fôlego e Surto de Ação. */
const aldric = (extra: Record<string, unknown> = {}) => ({
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000d4",
  name: "Aldric",
  edition: "2014",
  classes: [
    { classId: "fighter", level: 5, subclassId: "champion", hitPointRolls: [null, null, null, null] },
  ],
  race: { raceId: "human", subraceId: null, size: "medium" },
  backgroundId: "acolyte",
  abilityScores: { method: "point-buy", base: { str: 15, dex: 13, con: 14, int: 8, wis: 12, cha: 10 } },
  backgroundAbilityBonuses: null,
  choices: {
    "fighter-skills": ["athletics", "perception"],
    "human-language": ["elvish"],
    "acolyte-languages": ["dwarvish", "celestial"],
    "fighter-fighting-style": ["defense"],
    "fighter-asi-4": ["str", "str"],
  },
  hitPoints: { current: null, temporary: 0 },
  details: emptyDetails(),
  ...extra,
});

async function openSheet(user: User, state: object, rng?: Rng) {
  const storage = new MemoryStorage();
  const profile = await storage.createProfile("Rafa", null);
  await new CharacterService(storage).create(profile.id, state);
  render(rng ? <App storage={storage} rng={rng} /> : <App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: /^Aldric Humano/ }));
  await screen.findByRole("heading", { name: "Aldric" });
  const stored = async () => {
    const [c] = await storage.listCharacters(profile.id, false);
    return CharacterStateSchema.parse((await storage.getCharacter(profile.id, c!.id)).state);
  };
  const history = async () =>
    (await storage.characterHistory(profile.id, (await stored()).id)).map((e) => e.type);
  return { stored, history };
}
const panel = () => screen.getByRole("region", { name: "Recursos e descansos" });
const row = (name: string) => within(panel()).getByText(name).closest("li") as HTMLElement;

describe("Recursos e descansos (pela interface)", () => {
  it("mostra usos e dados de vida; usar grava o gasto e é recusado sem usos", async () => {
    const user = userEvent.setup();
    const { stored, history } = await openSheet(user, aldric());
    expect(within(panel()).getByText("5/5 (d10)")).toBeInTheDocument();
    expect(within(row("Surto de Ação")).getByText("1 de 1")).toBeInTheDocument();
    expect(
      within(row("Retomar o Fôlego")).getByText("Recupera tudo no descanso curto ou longo"),
    ).toBeInTheDocument();

    await user.click(within(panel()).getByRole("button", { name: "Usar Surto de Ação" }));
    expect(await screen.findByText("Surto de Ação: uso registrado.")).toBeInTheDocument();
    expect((await stored()).resources).toEqual({ "action-surge": 1 });
    expect(await history()).toContain("resource-spent");
    expect(within(row("Surto de Ação")).getByText("0 de 1")).toBeInTheDocument();
    expect(within(panel()).getByRole("button", { name: "Usar Surto de Ação" })).toBeDisabled();

    await user.click(within(panel()).getByRole("button", { name: "Recuperar Surto de Ação" }));
    expect(await within(row("Surto de Ação")).findByText("1 de 1")).toBeInTheDocument();
  });

  it("cenário 9: descanso curto com 2 dados (3 e 8), prévia antes → depois e gravação", async () => {
    const user = userEvent.setup();
    const { stored, history } = await openSheet(
      user,
      aldric({
        hitPoints: { current: 20, temporary: 0 },
        resources: { "second-wind": 1, "action-surge": 1 },
      }),
      fixed(3, 8),
    );
    await user.click(within(panel()).getByRole("button", { name: "Descanso curto" }));
    const dialog = await screen.findByRole("dialog", { name: "Descanso curto" });
    await user.click(within(dialog).getByRole("button", { name: "Rolar 1d10" }));
    await user.click(within(dialog).getByRole("button", { name: "Rolar 1d10" }));
    expect(within(dialog).getByText("1d10: 3 +2 → 5 PV")).toBeInTheDocument();
    expect(within(dialog).getByText("1d10: 8 +2 → 10 PV")).toBeInTheDocument();

    const preview = within(dialog).getByRole("region", { name: "Prévia" });
    const line = (what: string) =>
      [...within(preview).getByRole("rowheader", { name: what }).parentElement!.querySelectorAll("td")].map(
        (td) => td.textContent,
      );
    expect(line("Pontos de vida")).toEqual(["20/44", "→ 35/44"]);
    expect(line("Dados de vida (d10)")).toEqual(["5/5", "→ 3/5"]);
    expect(line("Retomar o Fôlego")).toEqual(["0/1", "→ 1/1"]);
    expect(line("Surto de Ação")).toEqual(["0/1", "→ 1/1"]);

    await user.click(within(dialog).getByRole("button", { name: "Concluir descanso curto" }));
    expect(await screen.findByText("Descanso curto concluído.")).toBeInTheDocument();
    const s = await stored();
    expect([s.hitPoints.current, s.hitDiceSpent, s.resources]).toEqual([35, { d10: 2 }, {}]);
    expect(await history()).toContain("rest-short");
    expect(within(panel()).getByText("3/5 (d10)")).toBeInTheDocument();
    expect(screen.getByLabelText("PV atuais")).toHaveValue(35);
  });

  it("dado físico: valor fora do dado é recusado; desfazer remove o último", async () => {
    const user = userEvent.setup();
    await openSheet(user, aldric({ hitPoints: { current: 20, temporary: 0 } }));
    await user.click(within(panel()).getByRole("button", { name: "Descanso curto" }));
    const dialog = await screen.findByRole("dialog", { name: "Descanso curto" });
    const input = within(dialog).getByLabelText("Valor tirado no d10 (dado físico)");
    await user.type(input, "11");
    await user.click(within(dialog).getByRole("button", { name: "Usar valor" }));
    expect(within(dialog).getByRole("alert").textContent).toBe("Digite um número inteiro de 1 a 10.");
    await user.clear(input);
    await user.type(input, "6");
    await user.click(within(dialog).getByRole("button", { name: "Usar valor" }));
    expect(within(dialog).getByText("1d10: 6 +2 → 8 PV")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Desfazer último dado" }));
    expect(within(dialog).queryByText("1d10: 6 +2 → 8 PV")).toBeNull();
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("cenário 10: descanso longo (2014 recupera metade dos dados) e recusa com 0 PV", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(
      user,
      aldric({
        hitPoints: { current: 12, temporary: 5 },
        hitDiceSpent: { d10: 4 },
        resources: { "second-wind": 1 },
      }),
    );
    await user.click(within(panel()).getByRole("button", { name: "Descanso longo" }));
    const dialog = await screen.findByRole("dialog", { name: "Descanso longo" });
    const preview = within(dialog).getByRole("region", { name: "Prévia" });
    expect(within(preview).getByRole("rowheader", { name: "PV temporários" })).toBeInTheDocument();
    expect(
      [
        ...within(preview)
          .getByRole("rowheader", { name: "Dados de vida (d10)" })
          .parentElement!.querySelectorAll("td"),
      ].map((td) => td.textContent),
    ).toEqual(["1/5", "→ 3/5"]);
    await user.click(within(dialog).getByRole("button", { name: "Concluir descanso longo" }));
    expect(await screen.findByText("Descanso longo concluído.")).toBeInTheDocument();
    const s = await stored();
    expect([s.hitPoints, s.hitDiceSpent, s.resources]).toEqual([
      { current: null, temporary: 0 },
      { d10: 2 },
      {},
    ]);
  });

  it("com 0 PV o descanso longo é recusado e o botão de concluir fica desativado", async () => {
    const user = userEvent.setup();
    await openSheet(user, aldric({ hitPoints: { current: 0, temporary: 0 } }));
    await user.click(within(panel()).getByRole("button", { name: "Descanso longo" }));
    const dialog = await screen.findByRole("dialog", { name: "Descanso longo" });
    expect(within(dialog).getByRole("alert").textContent).toMatch(/pelo menos 1 PV/);
    expect(within(dialog).getByRole("button", { name: "Concluir descanso longo" })).toBeDisabled();
  });
});
