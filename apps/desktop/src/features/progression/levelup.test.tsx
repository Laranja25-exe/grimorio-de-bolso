// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SRD } from "@dnd/content-srd";
import {
  CHARACTER_SCHEMA_VERSION,
  CharacterStateSchema,
  deriveSheet,
  emptyDetails,
  type Rng,
} from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";

type User = ReturnType<typeof userEvent.setup>;

/** Cenário 1 aprovado (Aldric, Guerreiro Humano 2014), no nível pedido. */
const aldric = (level: number, choices: Record<string, string[]> = {}, subclassId: string | null = null) => ({
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000a1",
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
});

async function openSheet(user: User, state: object, rng?: Rng) {
  const storage = new MemoryStorage();
  const profile = await storage.createProfile("Rafa", null);
  await new CharacterService(storage).create(profile.id, state);
  render(<App storage={storage} {...(rng ? { rng } : {})} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: /^Aldric Humano/ }));
  await screen.findByRole("heading", { name: "Aldric" });
  return { storage, profile };
}
const preview = (label: string) => {
  const row = within(screen.getByRole("table")).getByRole("rowheader", { name: label }).closest("tr")!;
  return [...row.querySelectorAll("td")].map((td) => td.textContent);
};
const stored = async (storage: MemoryStorage, profileId: string) => {
  const [c] = await storage.listCharacters(profileId, false);
  return CharacterStateSchema.parse((await storage.getCharacter(profileId, c!.id)).state);
};

describe("Subir de nível (pela interface)", () => {
  it("1 → 2 com PV fixos: mostra o que ganha e a prévia, só grava ao confirmar e registra no histórico", async () => {
    const user = userEvent.setup();
    const { storage, profile } = await openSheet(user, aldric(1));
    await user.click(screen.getByRole("button", { name: "Subir de nível" }));

    expect(await screen.findByRole("heading", { name: "Aldric: nível 1 → 2" })).toBeInTheDocument();
    expect(screen.getByText("Surto de Ação (um uso)")).toBeInTheDocument();
    expect(preview("PV máximos")).toEqual(["12", "20"]); // + 6 (fixo d10) + 2 (CON)
    expect(preview("Nível")).toEqual(["1", "2"]);
    expect((await stored(storage, profile.id)).classes[0]!.level).toBe(1); // nada gravado ainda

    await user.click(screen.getByRole("button", { name: "Confirmar: subir para o nível 2" }));
    expect(await screen.findByText("Aldric subiu para o nível 2.")).toBeInTheDocument();
    const saved = await stored(storage, profile.id);
    expect(saved.classes[0]).toMatchObject({ level: 2, hitPointRolls: [null] });
    const history = await storage.characterHistory(profile.id, saved.id);
    expect(history.map((e) => e.type)).toContain("level-up");
  });

  it("PV rolados com o dado do app (aleatoriedade controlada no teste)", async () => {
    const user = userEvent.setup();
    const sevens: Rng = { roll: () => 7 };
    const { storage, profile } = await openSheet(user, aldric(1), sevens);
    await user.click(screen.getByRole("button", { name: "Subir de nível" }));
    await user.click(await screen.findByRole("radio", { name: "Rolar 1d10" }));
    // Sem rolar ainda: não dá para confirmar.
    expect(screen.getByRole("button", { name: "Confirmar: subir para o nível 2" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Rolar" }));
    expect(screen.getByText("Resultado: 7")).toBeInTheDocument();
    expect(preview("PV máximos")).toEqual(["12", "21"]);
    await user.click(screen.getByRole("button", { name: "Confirmar: subir para o nível 2" }));
    await screen.findByText("Aldric subiu para o nível 2.");
    expect((await stored(storage, profile.id)).classes[0]!.hitPointRolls).toEqual([7]);
  });

  it("dado físico: resultado impossível no d10 bloqueia a confirmação", async () => {
    const user = userEvent.setup();
    await openSheet(user, aldric(1));
    await user.click(screen.getByRole("button", { name: "Subir de nível" }));
    await user.click(
      await screen.findByRole("radio", { name: "Digitar o resultado de um dado físico (1 a 10)" }),
    );
    const input = screen.getByLabelText("Resultado do dado");
    await user.type(input, "11");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("button", { name: "Confirmar: subir para o nível 2" })).toBeDisabled();
    await user.clear(input);
    await user.type(input, "4");
    expect(preview("PV máximos")).toEqual(["12", "18"]);
    expect(screen.getByRole("button", { name: "Confirmar: subir para o nível 2" })).toBeEnabled();
  });

  it("2 → 3 exige a subclasse; 3 → 4 exige o aumento de atributo (+2 FOR = cenário 4)", async () => {
    const user = userEvent.setup();
    const { storage, profile } = await openSheet(user, aldric(2));
    await user.click(screen.getByRole("button", { name: "Subir de nível" }));
    expect(await screen.findByRole("heading", { name: "Escolha: Arquétipo Marcial" })).toBeInTheDocument();
    const confirm3 = screen.getByRole("button", { name: "Confirmar: subir para o nível 3" });
    expect(confirm3).toBeDisabled();
    await user.click(screen.getByRole("radio", { name: "Campeão" }));
    await user.click(confirm3);
    await screen.findByText("Aldric subiu para o nível 3.");

    await user.click(screen.getByRole("button", { name: "Subir de nível" }));
    await screen.findByRole("heading", { name: "Aldric: nível 3 → 4" });
    const confirm4 = screen.getByRole("button", { name: "Confirmar: subir para o nível 4" });
    expect(confirm4).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Aumentar Força" }));
    await user.click(screen.getByRole("button", { name: "Aumentar Força" }));
    expect(screen.getByRole("button", { name: "Aumentar Constituição" })).toBeDisabled(); // 2 de 2 pontos
    expect(preview("Força")).toEqual(["16", "18"]);
    expect(preview("Atletismo")).toEqual(["+5", "+6"]);
    await user.click(confirm4);
    await screen.findByText("Aldric subiu para o nível 4.");
    const saved = await stored(storage, profile.id);
    expect(saved.choices["fighter-asi-4"]).toEqual(["str", "str"]);
    expect(saved.classes[0]!.subclassId).toBe("champion");
  });

  it("2014 no nível 4: dá para ligar a regra opcional de talentos ali mesmo e pegar um talento", async () => {
    const user = userEvent.setup();
    const { storage, profile } = await openSheet(user, aldric(3, {}, "champion"));
    await user.click(screen.getByRole("button", { name: "Subir de nível" }));
    await screen.findByRole("heading", { name: "Aldric: nível 3 → 4" });
    const rule = screen.getByRole("checkbox", { name: /Usar talentos no lugar do Incremento/ });
    expect(rule).not.toBeChecked();
    expect(screen.getByText(/trocar o Incremento por um talento é regra opcional/)).toBeInTheDocument();
    await user.click(rule);
    await user.click(screen.getByRole("radio", { name: /^Alerta/ }));
    await user.click(screen.getByRole("button", { name: "Confirmar: subir para o nível 4" }));
    await screen.findByText("Aldric subiu para o nível 4.");
    const saved = await stored(storage, profile.id);
    expect(saved.optionalRules.feats).toBe(true);
    expect(saved.choices["fighter-feat-4"]).toEqual(["alert"]);
  });

  it("voltar um nível pede confirmação e desfaz exatamente o último nível", async () => {
    const user = userEvent.setup();
    const { storage, profile } = await openSheet(
      user,
      aldric(4, { "fighter-asi-4": ["str", "str"] }, "champion"),
    );
    await user.click(screen.getByRole("button", { name: "Voltar um nível" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Voltar Aldric para o nível 3?" });
    await user.click(within(dialog).getByRole("button", { name: "Voltar um nível" }));
    expect(await screen.findByText("Aldric voltou para o nível 3.")).toBeInTheDocument();
    const saved = await stored(storage, profile.id);
    expect(saved.classes[0]).toMatchObject({ level: 3, subclassId: "champion", hitPointRolls: [null, null] });
    expect(saved.choices["fighter-asi-4"]).toBeUndefined(); // escolha do nível 4 descartada
    expect(deriveSheet(saved, SRD["2014"]).abilities.str.total).toBe(16);
  });

  it("cancelar não grava nada", async () => {
    const user = userEvent.setup();
    const { storage, profile } = await openSheet(user, aldric(1));
    await user.click(screen.getByRole("button", { name: "Subir de nível" }));
    await user.click(await screen.findByRole("button", { name: "Cancelar" }));
    await screen.findByRole("heading", { name: "Aldric" });
    await waitFor(async () => expect((await stored(storage, profile.id)).classes[0]!.level).toBe(1));
  });

  it("criação em nível alto: o assistente cria no 1 e emenda as subidas até o nível inicial escolhido", async () => {
    const user = userEvent.setup();
    const storage = new MemoryStorage();
    const profile = await storage.createProfile("Rafa", null);
    render(<App storage={storage} />);
    await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
    await user.click((await screen.findAllByRole("button", { name: "Novo personagem" }))[0]!);
    const next = () => user.click(screen.getByRole("button", { name: "Próximo" }));
    const pick = async (g: string, ...labels: string[]) => {
      for (const l of labels)
        await user.click(within(screen.getByRole("group", { name: g })).getByLabelText(new RegExp(`^${l}`)));
    };
    await user.click(await screen.findByRole("radio", { name: /D&D 2014/ }));
    await next();
    await user.selectOptions(screen.getByRole("combobox", { name: "Raça" }), "human");
    await pick("Humano", "Élfico");
    await next();
    await user.selectOptions(screen.getByRole("combobox", { name: "Antecedente" }), "acolyte");
    await pick("Acólito", "Anão", "Celestial");
    await next();
    await user.selectOptions(screen.getByRole("combobox", { name: "Classe" }), "fighter");
    await pick("Guerreiro", "Atletismo", "Percepção");
    await pick("Estilo de Luta", "Defesa");
    await user.selectOptions(screen.getByRole("combobox", { name: "Nível inicial" }), "3");
    await next();
    for (const [ability, times] of [
      ["Força", 7],
      ["Destreza", 5],
      ["Constituição", 6],
      ["Sabedoria", 4],
      ["Carisma", 2],
    ] as const) {
      for (let i = 0; i < times; i++)
        await user.click(screen.getByRole("button", { name: `Aumentar ${ability}` }));
    }
    await next();
    await next(); // Magias (o Guerreiro não conjura)
    await next(); // Equipamento: ainda falta escolher
    await user.type(screen.getByLabelText("Nome do personagem"), "Aldric");
    await next();
    // Com o equipamento inicial pela metade, "Criar" fica bloqueado (antes sumia em silêncio).
    expect(screen.getByRole("button", { name: "Criar personagem" })).toBeDisabled();
    expect(screen.getByText(/^Equipamento inicial —/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ir para Equipamento" }));
    await user.click(screen.getByRole("checkbox", { name: /^Pular/ }));
    await next();
    await next();
    await user.click(screen.getByRole("button", { name: "Criar personagem" }));

    // Subida 1 → 2, depois 2 → 3 (com a subclasse), sem voltar à biblioteca no meio.
    expect(await screen.findByRole("heading", { name: "Aldric: nível 1 → 2" })).toBeInTheDocument();
    expect(screen.getByText("Subindo até o nível 3 (agora: 1)")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Confirmar: subir para o nível 2" }));
    expect(await screen.findByRole("heading", { name: "Aldric: nível 2 → 3" })).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Campeão" }));
    await user.click(screen.getByRole("button", { name: "Confirmar: subir para o nível 3" }));
    expect(await screen.findByText("Aldric subiu para o nível 3.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Aldric" })).toBeInTheDocument(); // terminou na ficha

    const saved = await stored(storage, profile.id);
    expect(saved.classes[0]).toMatchObject({ level: 3, subclassId: "champion" });
    expect(deriveSheet(saved, SRD["2014"]).hitPointsMax.total).toBe(28); // 12 + 8 + 8
  });

  it("multiclasse: entra em Clérigo (pré-requisito conferido), PV fixo do d8 e subclasse do 1º nível", async () => {
    const user = userEvent.setup();
    const { storage, profile } = await openSheet(user, aldric(1));
    await user.click(screen.getByRole("button", { name: "Subir de nível" }));
    await screen.findByRole("heading", { name: "Aldric: nível 1 → 2" });

    // Mago: INT 9 — recusado, com o motivo
    const select = screen.getByLabelText("Nova classe");
    expect(
      within(select).getByRole("option", { name: "Mago — pré-requisito não atendido" }),
    ).toBeInTheDocument();
    await user.selectOptions(select, "wizard");
    expect(
      screen.getByText("Multiclasse com Mago exige Inteligência 13 (você tem Inteligência 9)."),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Nova classe (multiclasse)" })).toBeDisabled();

    // Clérigo: SAB 13 e FOR 16 — permitido
    await user.selectOptions(select, "cleric");
    expect(screen.getByRole("radio", { name: "Nova classe (multiclasse)" })).toBeChecked();
    expect(screen.getByText("O que você ganha: Clérigo nível 1 (nova classe)")).toBeInTheDocument();
    expect(
      screen.getByText(
        /Pré-requisitos atendidos — Guerreiro: Força 13 ou Destreza 13; Clérigo: Sabedoria 13/,
      ),
    ).toBeInTheDocument();
    expect(preview("PV máximos")).toEqual(["12", "19"]); // + 5 (fixo d8) + 2 (CON)
    await user.click(screen.getByRole("radio", { name: "Domínio da Vida" }));
    await user.click(screen.getByRole("button", { name: "Confirmar: subir para o nível 2" }));
    expect(await screen.findByText("Aldric subiu para o nível 2.")).toBeInTheDocument();
    const saved = await stored(storage, profile.id);
    expect(saved.classes.map((c) => [c.classId, c.level, c.subclassId, c.hitPointRolls])).toEqual([
      ["fighter", 1, null, []],
      ["cleric", 1, "life-domain", [null]],
    ]);
    expect(await screen.findByText(/Guerreiro 1 \/ Clérigo 1 \(Domínio da Vida\)/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voltar um nível de Clérigo" })).toBeInTheDocument();
  });
});
