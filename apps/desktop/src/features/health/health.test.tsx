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
  id: "00000000-0000-4000-8000-0000000000f6",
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
const panel = () => screen.getByRole("region", { name: "Dano e cura" });
const amount = () => within(panel()).getByLabelText("Quantidade");

describe("Dano, cura e morte (pela interface) — cenário 11", () => {
  it("PV temporários absorvem primeiro; cair a 0 deixa Inconsciente com testes contra a morte", async () => {
    const user = userEvent.setup();
    const { stored, history } = await openSheet(user, aldric({ hitPoints: { current: 6, temporary: 5 } }));
    await user.type(amount(), "7");
    await user.click(within(panel()).getByRole("button", { name: "Sofrer dano" }));
    expect(await screen.findByText("Sofreu 7 de dano: 5 dos PV temporários e 2 dos PV.")).toBeInTheDocument();
    expect((await stored()).hitPoints).toEqual({ current: 4, temporary: 0 });

    await user.type(amount(), "10");
    await user.click(within(panel()).getByRole("button", { name: "Sofrer dano" }));
    expect(await screen.findByText(/Caiu a 0 PV: Inconsciente/)).toBeInTheDocument();
    expect(within(panel()).getByRole("group", { name: "Testes contra a morte" })).toBeInTheDocument();
    const conditions = screen.getByRole("region", { name: "Condições" });
    expect(within(conditions).getByText("Inconsciente", { selector: "strong" })).toBeInTheDocument();
    expect(within(conditions).getByText("por 0 PV")).toBeInTheDocument();
    expect(await history()).toContain("damage-taken");
  });

  it("testes contra a morte pelo dado do app: 12, 7 e 1 = morto; desfazer volta a morrer", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(
      user,
      aldric({ hitPoints: { current: 0, temporary: 0 } }),
      fixed(12, 7, 1),
    );
    const roll = () => within(panel()).getByRole("button", { name: "Rolar teste contra a morte" });
    await user.click(roll());
    expect(await screen.findByText("Teste contra a morte: sucesso.")).toBeInTheDocument();
    await user.click(roll());
    expect(await screen.findByText("Teste contra a morte: falha.")).toBeInTheDocument();
    await user.click(roll());
    expect(await screen.findByText("Terceira falha: morreu.")).toBeInTheDocument();
    expect(within(panel()).getByText("Morto (três falhas em testes contra a morte).")).toBeInTheDocument();
    expect(within(panel()).queryByRole("button", { name: "Sofrer dano" })).toBeNull();
    expect(screen.getByRole("button", { name: "Salvar PV" })).toBeDisabled();
    expect((await stored()).death).toEqual({ successes: 1, failures: 3, stable: false, dead: "failures" });
    // a rolagem também aparece no painel de rolagens
    expect(
      within(screen.getByRole("region", { name: "Rolagens" })).getByText("Teste contra a morte"),
    ).toBeInTheDocument();

    await user.click(within(panel()).getByRole("button", { name: "Desfazer morte" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Desfazer a morte?" });
    await user.click(within(dialog).getByRole("button", { name: "Desfazer morte" }));
    expect(await screen.findByText("Morte desfeita: 0 PV, morrendo.")).toBeInTheDocument();
  });

  it("dado físico: 20 natural volta com 1 PV; cura com 0 PV acorda", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, aldric({ hitPoints: { current: 0, temporary: 0 } }));
    await user.type(within(panel()).getByLabelText("Valor tirado no d20 (dado físico)"), "20");
    await user.click(within(panel()).getByRole("button", { name: "Usar valor" }));
    expect(await screen.findByText(/^20 natural: recuperou 1 PV/)).toBeInTheDocument();
    const s = await stored();
    expect([s.hitPoints.current, s.conditions]).toEqual([1, [{ id: "prone", note: "", rounds: null }]]);
  });

  it("estabilizar; curar 5 com 0 PV acorda com 5 PV", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, aldric({ hitPoints: { current: 0, temporary: 0 } }));
    await user.click(within(panel()).getByRole("button", { name: "Estabilizar" }));
    expect(await screen.findByText("Estabilizado.")).toBeInTheDocument();
    expect(within(panel()).queryByRole("button", { name: "Rolar teste contra a morte" })).toBeNull();
    await user.type(amount(), "5");
    await user.click(within(panel()).getByRole("button", { name: "Curar" }));
    expect(await screen.findByText("Curado: 0 → 5/44 PV. Acordou (continua Caído).")).toBeInTheDocument();
    expect((await stored()).death.stable).toBe(false);
  });

  it("morte instantânea: com 6 PV sofre 50", async () => {
    const user = userEvent.setup();
    await openSheet(user, aldric({ hitPoints: { current: 6, temporary: 0 } }));
    await user.type(amount(), "50");
    await user.click(within(panel()).getByRole("button", { name: "Sofrer dano" }));
    expect(await screen.findByText(/Morte instantânea/)).toBeInTheDocument();
    expect(within(panel()).getByText("Morto (morte instantânea por dano maciço).")).toBeInTheDocument();
  });
});
