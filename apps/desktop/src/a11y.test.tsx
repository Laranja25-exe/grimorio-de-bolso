// @vitest-environment jsdom
import "./test/setup-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { CHARACTER_SCHEMA_VERSION, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "./app/App";
import { CharacterService } from "./application/characters";
import { MemoryStorage } from "./data/memory-storage";

async function audit(label: string) {
  const result = await axe.run(document.body, {
    // jsdom não calcula cores nem layout: contraste é conferido em themes.test.ts.
    rules: { "color-contrast": { enabled: false } },
  });
  const problems = result.violations.map(
    (v) =>
      `${label} — ${v.id}: ${v.help}\n    ${v.nodes
        .slice(0, 3)
        .map((n) => n.html.slice(0, 160))
        .join("\n    ")}`,
  );
  return problems;
}

const lia = {
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000d5",
  name: "Lia",
  edition: "2024",
  classes: [
    { classId: "druid", level: 5, subclassId: "circle-of-the-land", hitPointRolls: [null, null, null, null] },
  ],
  race: { raceId: "elf", subraceId: "wood-elf", size: "medium" },
  backgroundId: "sage",
  abilityScores: { method: "standard-array", base: { str: 8, dex: 13, con: 14, int: 12, wis: 15, cha: 10 } },
  backgroundAbilityBonuses: { wis: 2, con: 1 },
  choices: {
    "elf-keen-senses": ["perception"],
    "druid-skills": ["insight", "nature"],
    "creation-languages": ["elvish", "halfling"],
    "druid-primal-order": ["warden"],
    "druid-feat-4": ["ability-score-improvement"],
    "druid-feat-4-ability": ["wis", "con"],
    "druid-land-terrain": ["temperate"],
  },
  hitPoints: { current: null, temporary: 0 },
  details: emptyDetails(),
  spells: [{ spellId: "moonbeam", classId: "druid", prepared: true, favorite: true, note: "" }],
};

describe("Acessibilidade (M29): auditoria automática axe em todas as telas", () => {
  it("perfis, biblioteca, ficha (todas as abas), livros, backups, aparência, acessibilidade e sistema", async () => {
    const storage = new MemoryStorage();
    const profile = await storage.createProfile("Rafa", null);
    await new CharacterService(storage).create(profile.id, lia);
    const user = userEvent.setup();
    render(<App storage={storage} />);
    const problems: string[] = [];

    await screen.findByRole("button", { name: "Abrir o perfil Rafa" });
    problems.push(...(await audit("Perfis")));
    await user.click(screen.getByRole("button", { name: "Abrir o perfil Rafa" }));
    await screen.findByRole("button", { name: /^Lia / });
    problems.push(...(await audit("Biblioteca")));

    await user.click(screen.getByRole("button", { name: /^Lia / }));
    await screen.findByRole("heading", { name: "Lia" });
    for (const tab of screen.getAllByRole("tab").map((t) => t.textContent!)) {
      await user.click(screen.getByRole("tab", { name: tab }));
      problems.push(...(await audit(`Ficha — ${tab}`)));
    }

    for (const [button, label] of [
      ["Livros", "Livros"],
      ["Backups", "Backups"],
      ["Aparência", "Aparência"],
      ["Acessibilidade", "Acessibilidade"],
      ["Sistema", "Sistema"],
    ] as const) {
      await user.click(screen.getByRole("button", { name: button }));
      await screen.findByRole("heading", { name: label === "Livros" ? "Biblioteca de livros" : label });
      if (label === "Sistema") {
        await user.click(screen.getByRole("button", { name: "Conferir agora" }));
        await screen.findByText("Tudo certo.");
        await user.click(screen.getByRole("button", { name: "Mostrar últimos registros" }));
      }
      problems.push(...(await audit(label)));
      await user.click(screen.getByRole("button", { name: "Voltar" }));
    }
    expect(problems).toEqual([]);
  });
});
