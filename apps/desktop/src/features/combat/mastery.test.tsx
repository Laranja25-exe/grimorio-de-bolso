// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SRD } from "@dnd/content-srd";
import {
  addItem,
  CHARACTER_SCHEMA_VERSION,
  CharacterStateSchema,
  emptyDetails,
  setEquipped,
  type CharacterState,
} from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";

/** Ladina 2024 nível 1 criada antes da Maestria em Arma existir: sem a escolha, com Rapieira na mão. */
function nyx(): CharacterState {
  const pack = SRD["2024"];
  const s = CharacterStateSchema.parse({
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: "00000000-0000-4000-8000-0000000000b1",
    name: "Nyx",
    edition: "2024",
    classes: [{ classId: "rogue", level: 1, subclassId: null, hitPointRolls: [] }],
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: "soldier",
    abilityScores: { method: "manual", base: { str: 10, dex: 16, con: 14, int: 10, wis: 12, cha: 8 } },
    backgroundAbilityBonuses: { dex: 1, con: 1, str: 1 },
    choices: {},
    hitPoints: { current: null, temporary: 0 },
    details: emptyDetails(),
  });
  return setEquipped(addItem(s, pack, "rap", "rapier"), pack, "rap", true).next;
}

describe("Maestria em Arma (pela interface)", () => {
  it("ficha antiga sem a escolha abre e salva; trocar as armas libera o efeito no ataque", async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage();
    const profile = await storage.createProfile("Rafa", null);
    const state = nyx();
    const service = new CharacterService(storage);
    // Preenche as demais escolhas obrigatórias com o que o motor aceitar.
    const filled = await fillRequired(state);
    await service.create(profile.id, filled);
    render(<App storage={storage} />);
    await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
    await user.click(await screen.findByRole("button", { name: /^Nyx Human/ }));
    await screen.findByRole("heading", { name: "Nyx" });

    await user.click(screen.getByRole("tab", { name: "Características" }));
    await user.click(screen.getByRole("button", { name: "Trocar armas da maestria" }));
    await user.click(screen.getByRole("checkbox", { name: "Rapieira — Afligir" }));
    await user.click(screen.getByRole("checkbox", { name: "Arco Curto — Afligir" }));
    await user.click(screen.getByRole("button", { name: "Salvar armas" }));
    expect(await screen.findByText("Armas da Maestria em Arma atualizadas.")).toBeInTheDocument();

    const [c] = await storage.listCharacters(profile.id, false);
    const saved = CharacterStateSchema.parse((await storage.getCharacter(profile.id, c!.id)).state);
    expect(saved.choices["rogue-weapon-mastery"]).toEqual(["rapier", "shortbow"]);

    await user.click(screen.getByRole("tab", { name: "Combate" }));
    expect(screen.getByText("Maestria: Afligir")).toBeInTheDocument();
  });
});

async function fillRequired(s: CharacterState): Promise<CharacterState> {
  const { collect, choiceOptions, deriveSheet, fixedProficiencies } = await import("@dnd/rules-engine");
  const pack = SRD["2024"];
  let cur = s;
  for (let i = 0; i < 5; i++) {
    const col = collect(cur, pack);
    const choices = { ...cur.choices };
    const used = new Set([...fixedProficiencies(col).keys()].map((k) => k.split(":").pop()!));
    Object.values(choices).forEach((v) => v.forEach((x) => used.add(x)));
    for (const { choice } of col.choices) {
      if (choice.type === "weapon_mastery" || choices[choice.id]?.length) continue;
      const n =
        choice.type === "option"
          ? (choice.choose ?? 1)
          : choice.type === "ability_increase"
            ? choice.points
            : choice.choose;
      const pick =
        choice.type === "ability_increase" || choice.type === "ability_bonus" || choice.type === "expertise"
          ? choiceOptions(choice, pack, col, cur).slice(0, n)
          : choiceOptions(choice, pack, col, cur)
              .filter((x) => !used.has(x))
              .slice(0, n);
      pick.forEach((x) => used.add(x));
      choices[choice.id] = pick;
    }
    cur = { ...cur, choices };
  }
  const errors = deriveSheet(cur, pack).issues.filter((i) => i.severity === "error");
  if (errors.length) throw new Error(errors.map((e) => e.message).join(" "));
  return cur;
}
