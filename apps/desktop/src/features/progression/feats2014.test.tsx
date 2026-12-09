// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CHARACTER_SCHEMA_VERSION, CharacterStateSchema, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";

/** Aldric 2014 nível 5: +2 FOR no nível 4, 44 PV. */
const aldric = () => ({
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000f1",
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
});

describe("Talentos de 2014 (regra opcional, pela interface)", () => {
  it("liga a regra, troca o Incremento por Robusto (44 → 54 PV) e não deixa desligar com talento", async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage();
    const profile = await storage.createProfile("Rafa", null);
    await new CharacterService(storage).create(profile.id, aldric());
    render(<App storage={storage} />);
    await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
    await user.click(await screen.findByRole("button", { name: /^Aldric Humano/ }));
    await screen.findByRole("heading", { name: "Aldric" });
    const stored = async () => {
      const [c] = await storage.listCharacters(profile.id, false);
      return CharacterStateSchema.parse((await storage.getCharacter(profile.id, c!.id)).state);
    };

    const rule = screen.getByRole("checkbox", { name: /Usar talentos no lugar do Incremento/ });
    expect(rule).not.toBeChecked();
    await user.click(rule);
    expect(await screen.findByText(/Regra opcional de talentos ligada/)).toBeInTheDocument();
    expect((await stored()).choices["fighter-feat-4"]).toEqual(["ability-score-improvement"]);

    await user.click(screen.getByRole("tab", { name: "Características" }));
    const editor = screen.getByRole("region", { name: "Talentos (regra opcional do LdJ 2014)" });
    await user.click(within(editor).getByText("Talentos (regra opcional do LdJ 2014)"));
    await user.selectOptions(within(editor).getByRole("combobox", { name: /Guerreiro nível 4/ }), "tough");
    expect(within(editor).getByText(/PV máximos aumentam em 2 por nível/)).toBeInTheDocument();
    await user.click(within(editor).getByRole("button", { name: "Salvar talentos" }));
    expect(await screen.findByText("Talentos salvos.")).toBeInTheDocument();
    expect((await stored()).choices["fighter-feat-4"]).toEqual(["tough"]);

    await user.click(screen.getByRole("tab", { name: "Principal" }));
    expect(screen.getByRole("button", { name: /^Pontos de vida: 54\./ })).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: /Usar talentos no lugar do Incremento/ }));
    expect(
      await screen.findByText(
        "Antes de desligar, troque estes talentos pelo Incremento no Valor de Habilidade: Robusto.",
      ),
    ).toBeInTheDocument();
    expect((await stored()).optionalRules.feats).toBe(true);
  });
});
