// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, CharacterStateSchema, emptyDetails, type Rng } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";
import { visibleText } from "../../test/visible-text";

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
  id: "00000000-0000-4000-8000-0000000000e5",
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
const panel = () => screen.getByRole("region", { name: "Condições" });
const tray = () => screen.getByRole("region", { name: "Rolagens" });

describe("Condições (pela interface)", () => {
  it("cenário 7: Envenenado dá desvantagem em Atletismo com o motivo; remover volta ao normal", async () => {
    const user = userEvent.setup();
    const { stored, history } = await openSheet(user, aldric(), fixed(15, 4, 12));
    await user.selectOptions(within(panel()).getByLabelText("Condição"), "Envenenado");
    await user.type(within(panel()).getByLabelText("Duração ou origem (opcional)"), "picada de aranha");
    await user.click(within(panel()).getByRole("button", { name: "Adicionar condição" }));
    expect(await screen.findByText("Envenenado: condição adicionada.")).toBeInTheDocument();
    expect((await stored()).conditions).toEqual([{ id: "poisoned", note: "picada de aranha", rounds: null }]);
    expect(await history()).toContain("condition-added");
    expect(
      within(panel()).getByText("Desvantagem em jogadas de ataque e testes de atributo."),
    ).toBeInTheDocument();
    expect(visibleText(screen.getByText("Percepção passiva").closest("div")!)).toBe("Percepção passiva 9"); // 14 − 5

    await user.click(screen.getByRole("button", { name: "Rolar Atletismo" }));
    const last = tray().querySelector(".dice-last") as HTMLElement;
    expect(last.querySelector(".roll-total")!.textContent).toBe("11");
    expect(within(last).getByText("Desvantagem: Envenenado")).toBeInTheDocument();

    await user.click(within(panel()).getByRole("button", { name: "Remover Envenenado" }));
    expect(await within(panel()).findByText("Nenhuma condição ativa.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Rolar Atletismo" }));
    expect(last.querySelector(".roll-total")!.textContent).toBe("19");
  });

  it("Paralisado traz Incapacitado (marcado como trazido), falha automática em resistência de Destreza", async () => {
    const user = userEvent.setup();
    await openSheet(user, aldric(), fixed(18));
    await user.selectOptions(within(panel()).getByLabelText("Condição"), "Paralisado");
    await user.click(within(panel()).getByRole("button", { name: "Adicionar condição" }));
    expect(await within(panel()).findByText("por Paralisado")).toBeInTheDocument();
    expect(within(panel()).queryByRole("button", { name: "Remover Incapacitado" })).toBeNull();
    expect(screen.getByText("Deslocamento").closest("div")!.textContent).toContain("0 m");
    await user.click(screen.getByRole("button", { name: "Rolar resistência de Destreza" }));
    expect(within(tray()).getByText("Falha automática: Paralisado.")).toBeInTheDocument();
  });

  it("cenário 8 (2014): Exaustão sobe com explicação; o nível 6 pede confirmação e marca morte", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, aldric({ exhaustion: 5 }));
    expect(within(panel()).getByText("Deslocamento 0")).toBeInTheDocument();
    await user.click(within(panel()).getByRole("button", { name: "Aumentar Exaustão" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Exaustão no nível 6?" });
    await user.click(within(dialog).getByRole("button", { name: "Ir para o nível 6" }));
    expect(await within(panel()).findByText(/^Morto \(Exaustão nível 6\)/)).toBeInTheDocument();
    expect((await stored()).exhaustion).toBe(6);
    await user.click(within(panel()).getByRole("button", { name: "Diminuir Exaustão" }));
    expect(await within(panel()).findByText("Nível 5")).toBeInTheDocument();
  });

  it("descanso longo mostra a Exaustão na prévia e diminui 1 nível", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, aldric({ exhaustion: 1 }));
    await user.click(screen.getByRole("button", { name: "Descanso longo" }));
    const dialog = await screen.findByRole("dialog", { name: "Descanso longo" });
    const row = within(dialog).getByRole("rowheader", { name: "Exaustão" }).parentElement!;
    expect([...row.querySelectorAll("td")].map((td) => td.textContent)).toEqual(["1", "→ 0"]);
    await user.click(within(dialog).getByRole("button", { name: "Concluir descanso longo" }));
    await screen.findByText("Descanso longo concluído.");
    expect((await stored()).exhaustion).toBe(0);
  });
});
