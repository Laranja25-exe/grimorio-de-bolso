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
  id: "00000000-0000-4000-8000-0000000000a7",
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
  return { stored, history, storage, profile };
}
const tray = () => screen.getByRole("region", { name: "Rolagens" });
const lastTotal = () => tray().querySelector(".dice-last .roll-total")!.textContent;
async function openTab(user: User, name: string) {
  await user.click(screen.getByRole("tab", { name }));
}

describe("Combate e ataques (pela interface)", () => {
  it("começa pela iniciativa, usa a ação, anda e encerra o turno descontando a duração da condição", async () => {
    const user = userEvent.setup();
    const { stored, history } = await openSheet(
      user,
      aldric({ conditions: [{ id: "poisoned", note: "", rounds: 1 }] }),
      fixed(12, 9),
    );
    await openTab(user, "Combate");
    const panel = screen.getByRole("region", { name: "Combate" });
    await user.click(within(panel).getByRole("button", { name: "Rolar iniciativa e começar" }));
    // Envenenado: desvantagem na iniciativa — 12 e 9, fica 9; +2 = 11
    expect(await screen.findByText("Combate começou: iniciativa 11.")).toBeInTheDocument();
    expect(within(panel).getByText("Rodada 1")).toBeInTheDocument();
    await user.click(within(panel).getByRole("button", { name: "Usar ação" }));
    expect(await within(panel).findByRole("button", { name: "Desfazer ação" })).toBeInTheDocument();
    await user.type(within(panel).getByLabelText("Metros a andar"), "6");
    await user.click(within(panel).getByRole("button", { name: "Andar" }));
    expect(await within(panel).findByText(/3 m de 9 m restantes/)).toBeInTheDocument();
    await user.click(within(panel).getByRole("button", { name: "Encerrar turno" }));
    expect(await screen.findByText("Turno encerrado. Rodada 2. Terminou: Envenenado.")).toBeInTheDocument();
    const s = await stored();
    expect([s.conditions, s.combat]).toEqual([
      [],
      {
        round: 2,
        initiative: 11,
        used: { action: false, bonus: false, reaction: false },
        movedFt: 0,
        recklessRound: null,
      },
    ]);
    expect(await history()).toEqual(
      expect.arrayContaining(["combat-started", "turn-slot-used", "moved", "turn-ended"]),
    );
    await user.click(within(panel).getByRole("button", { name: "Encerrar combate" }));
    expect((await screen.findAllByText("Combate encerrado.")).length).toBeGreaterThan(0);
  });

  it("Paralisado: ações bloqueadas com o motivo", async () => {
    const user = userEvent.setup();
    await openSheet(
      user,
      aldric({
        conditions: [{ id: "paralyzed", note: "", rounds: null }],
        combat: {
          round: 3,
          initiative: 10,
          used: { action: false, bonus: false, reaction: false },
          movedFt: 0,
        },
      }),
    );
    await openTab(user, "Combate");
    const panel = screen.getByRole("region", { name: "Combate" });
    expect(within(panel).getByText("Paralisado: sem ações, ações bônus nem reações.")).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "Usar reação" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Rolar acerto do ataque: Ataque desarmado" })).toBeDisabled();
  });

  it("desarmado do Campeão: 19 é crítico e o dano crítico vale para o próximo botão", async () => {
    const user = userEvent.setup();
    await openSheet(user, aldric(), fixed(19));
    await openTab(user, "Combate");
    const attacks = screen.getByRole("region", { name: "Ataques" });
    expect(within(attacks).getByText("crítico com 19–20")).toBeInTheDocument();
    await user.click(
      within(attacks).getByRole("button", { name: "Rolar acerto do ataque: Ataque desarmado" }),
    );
    expect(lastTotal()).toBe("26"); // 19 + 7
    expect(within(attacks).getByText("Acerto crítico!")).toBeInTheDocument();
    await user.click(within(attacks).getByRole("button", { name: "Rolar dano crítico: Ataque desarmado" }));
    expect(lastTotal()).toBe("5"); // 1 + FOR 4: sem dados para dobrar
  });

  it("vantagem escolhida na bandeja vale para o botão de ataque (e volta a Normal)", async () => {
    const user = userEvent.setup();
    await openSheet(user, aldric(), fixed(3, 17, 5));
    await openTab(user, "Combate");
    await user.click(screen.getByRole("radio", { name: "Vantagem" }));
    const attacks = screen.getByRole("region", { name: "Ataques" });
    await user.click(
      within(attacks).getByRole("button", { name: "Rolar acerto do ataque: Ataque desarmado" }),
    );
    expect(lastTotal()).toBe("24"); // maior de 3 e 17, + 7
    expect(screen.getByRole("radio", { name: "Normal" })).toBeChecked();
    await user.click(
      within(attacks).getByRole("button", { name: "Rolar acerto do ataque: Ataque desarmado" }),
    );
    expect(lastTotal()).toBe("12"); // 5 + 7, um dado só
  });

  it("ataque personalizado: valida os dados, calcula bônus e dano, rola e remove", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, aldric(), fixed(14, 6));
    await openTab(user, "Combate");
    const attacks = screen.getByRole("region", { name: "Ataques" });
    await user.click(within(attacks).getByRole("button", { name: "Novo ataque" }));
    const form = within(attacks).getByRole("form", { name: "Ataque personalizado" });
    await user.type(within(form).getByLabelText("Nome"), "Espada longa");
    await user.type(within(form).getByLabelText("Dados de dano"), "1d8kh1");
    await user.click(within(form).getByRole("button", { name: "Salvar ataque" }));
    expect(within(form).getByRole("alert").textContent).toMatch(/^Dados de dano inválidos/);
    await user.clear(within(form).getByLabelText("Dados de dano"));
    await user.type(within(form).getByLabelText("Dados de dano"), "1d8");
    await user.type(within(form).getByLabelText("Tipo de dano"), "Cortante");
    await user.click(within(form).getByRole("button", { name: "Salvar ataque" }));
    expect(await screen.findByText("Ataque salvo: Espada longa.")).toBeInTheDocument();
    expect((await stored()).attacks[0]).toMatchObject({
      name: "Espada longa",
      ability: "str",
      proficient: true,
      damage: "1d8",
    });

    const row = within(attacks).getByText("Espada longa").closest("li") as HTMLElement;
    expect(within(row).getByText("Ajuste manual")).toBeInTheDocument();
    expect(within(row).getByText("Dano 1d8+4 Cortante")).toBeInTheDocument();
    await user.click(within(row).getByRole("button", { name: "Rolar acerto do ataque: Espada longa" }));
    expect(lastTotal()).toBe("21"); // 14 + 7
    await user.click(within(row).getByRole("button", { name: "Rolar dano: Espada longa" }));
    expect(lastTotal()).toBe("10"); // 6 + 4
    await user.click(within(row).getByRole("button", { name: "Remover Espada longa" }));
    expect(await screen.findByText("Ataque removido: Espada longa.")).toBeInTheDocument();
    expect((await stored()).attacks).toEqual([]);
  });

  it("aba Combate (era o modo de jogo): o que se usa na mesa num lugar só", async () => {
    const user = userEvent.setup();
    await openSheet(user, aldric({ hitPoints: { current: 30, temporary: 0 } }));
    expect(screen.queryByRole("button", { name: "Modo de jogo" })).toBeNull();
    await openTab(user, "Combate");
    for (const name of ["Combate", "Ataques", "Condições", "Recursos e descansos", "Dano e cura"]) {
      expect(screen.getByRole("region", { name })).toBeInTheDocument();
    }
    // Testes de resistência na própria aba, com rolagem.
    const saves = screen.getByRole("region", { name: "Testes de resistência" });
    expect(within(saves).getAllByRole("button")).toHaveLength(6);
    await user.type(screen.getByLabelText("Quantidade"), "4");
    await user.click(screen.getByRole("button", { name: "Sofrer dano" }));
    expect(await screen.findByText("Sofreu 4 de dano.")).toBeInTheDocument();
    expect(screen.getByLabelText("PV atuais")).toHaveValue(26);
  });

  it("ataque de oportunidade: gasta a reação e rola o ataque corpo a corpo", async () => {
    const user = userEvent.setup();
    const { stored, history } = await openSheet(
      user,
      aldric({
        combat: {
          round: 1,
          initiative: 10,
          used: { action: true, bonus: false, reaction: false },
          movedFt: 0,
        },
      }),
      fixed(11),
    );
    await openTab(user, "Combate");
    const attacks = screen.getByRole("region", { name: "Ataques" });
    const oa = within(attacks).getByRole("button", { name: "Ataque de oportunidade: Ataque desarmado" });
    await user.click(oa);
    expect(lastTotal()).toBe("18"); // 11 + 7
    expect(
      await screen.findByText("Ataque de oportunidade com Ataque desarmado (reação usada)."),
    ).toBeInTheDocument();
    expect((await stored()).combat!.used.reaction).toBe(true);
    expect(await history()).toContain("opportunity-attack");
    expect(oa).toBeDisabled();
  });

  it("sem combate não há ataque de oportunidade", async () => {
    const user = userEvent.setup();
    await openSheet(user, aldric());
    await openTab(user, "Combate");
    expect(screen.queryByRole("button", { name: /^Ataque de oportunidade/ })).toBeNull();
  });

  it("cobertura soma na CA; defesa anotada muda o dano do tipo escolhido", async () => {
    const user = userEvent.setup();
    const { stored } = await openSheet(user, aldric());
    await openTab(user, "Combate");
    const defenses = screen.getByRole("region", { name: "Defesas" });
    await user.selectOptions(within(defenses).getByLabelText("Cobertura"), "half");
    expect(await screen.findByText("Cobertura: Meia (+2).")).toBeInTheDocument();
    expect((await stored()).cover).toBe("half");

    await user.click(within(defenses).getByRole("button", { name: "Anotar defesa" }));
    await user.selectOptions(within(defenses).getByLabelText("Tipo de dano"), "fire");
    await user.type(within(defenses).getByLabelText("De onde vem (opcional)"), "anel");
    await user.click(within(defenses).getByRole("button", { name: "Anotar" }));
    expect(await screen.findByText("Anotada: Resistência: fogo.")).toBeInTheDocument();
    expect(within(defenses).getByText("Resistência: fogo")).toBeInTheDocument();

    await openTab(user, "Principal");
    const health = screen.getByRole("region", { name: "Dano e cura" });
    await user.type(within(health).getByLabelText("Quantidade"), "9");
    await user.selectOptions(within(health).getByLabelText("Tipo"), "fire");
    expect(within(health).getByText("9 → 4 (resistência: Ajuste manual: anel)")).toBeInTheDocument();
    await user.click(within(health).getByRole("button", { name: "Sofrer dano" }));
    expect(await screen.findByText(/Dano \(fogo\): 9 → 4/)).toBeInTheDocument();
    expect((await stored()).hitPoints.current).toBe(44 - 4);

    await openTab(user, "Combate");
    const again = screen.getByRole("region", { name: "Defesas" });
    await user.click(within(again).getByRole("button", { name: "Remover Resistência: fogo" }));
    expect(await screen.findByText("Removida: Resistência: fogo.")).toBeInTheDocument();
    expect((await stored()).damageDefenses).toEqual([]);
  });
});
