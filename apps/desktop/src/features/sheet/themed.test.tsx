// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { CHARACTER_SCHEMA_VERSION, CharacterStateSchema, emptyDetails, type Rng } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";
import { crestClass } from "./themed/crest";

/** Lia, Druida 5 (2024), no visual Bosque Ancestral: a ficha usa o formato temático. */
const lia = {
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "00000000-0000-4000-8000-0000000000e1",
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
  hitPoints: { current: 31, temporary: 0 },
  details: emptyDetails(),
  spells: [{ spellId: "moonbeam", classId: "druid", prepared: true, favorite: true, note: "" }],
};

const fixed = (...values: number[]): Rng => ({
  roll: () => {
    const v = values.shift();
    if (v === undefined) throw new Error("acabaram os valores do dado de teste");
    return v;
  },
});

async function open(style: string, rng?: Rng) {
  const storage = new MemoryStorage();
  const profile = await storage.createProfile("Rafa", null);
  await storage.setPreference(profile.id, "appearance", {
    style,
    mode: "dark",
    accent: "theme",
    custom: { light: null, dark: null },
  });
  await new CharacterService(storage).create(profile.id, lia);
  const user = userEvent.setup();
  render(rng ? <App storage={storage} rng={rng} /> : <App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: /^Lia Elfo/ }));
  await screen.findByRole("heading", { name: /Lia/, level: 1 });
  const stored = async () => {
    const [c] = await storage.listCharacters(profile.id, false);
    return CharacterStateSchema.parse((await storage.getCharacter(profile.id, c!.id)).state);
  };
  return { user, stored };
}

describe("Ficha temática (visual com pacote)", () => {
  it("Bosque: cabeçalho, três colunas e a bandeja completa só em “Dados e histórico”", async () => {
    const { user } = await open("bosque");
    expect(document.querySelector(".tk-head")).not.toBeNull();
    expect(document.querySelector(".tk-main")).not.toBeNull();
    expect(screen.getByRole("heading", { name: "Pontos de vida" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Atributos" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Perícias" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Magia e recursos" })).toBeInTheDocument();
    expect(document.querySelectorAll(".tk-slot").length).toBe(9);
    expect(screen.queryByRole("region", { name: "Rolagens" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Dados e histórico" }));
    expect(await screen.findByRole("region", { name: "Rolagens" })).toBeInTheDocument();
  });

  it("perícias: as proficientes primeiro, depois as outras; brasão da classe de maior nível", async () => {
    await open("bosque");
    const skills = [...document.querySelectorAll(".tk-skill")];
    expect(skills).toHaveLength(18);
    expect(skills.slice(0, 5).every((li) => li.getAttribute("data-prof") === "true")).toBe(true);
    expect(document.querySelector(".tk-skill-divider")).not.toBeNull();
    expect(
      crestClass([
        { classId: "fighter", level: 3 },
        { classId: "druid", level: 5 },
      ]),
    ).toBe("druid");
    expect(crestClass([])).toBeUndefined();
  });

  it("aba Principal: habilidades com as placas das pranchas e detalhes ao tocar", async () => {
    const { user } = await open("bosque");
    expect(screen.getByRole("heading", { name: "Habilidades" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Companheiro Selvagem: ver detalhes" }));
    const pop = await screen.findByRole("dialog");
    expect(within(pop).getByText("Companheiro Selvagem")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    // Forma Selvagem é recurso: aparece nos recursos, com a placa, e não repete nas habilidades.
    expect(screen.queryByRole("button", { name: "Forma Selvagem: ver detalhes" })).toBeNull();
    expect(document.querySelectorAll(".tk-res .gi").length).toBeGreaterThan(0);
  });

  it("Arcano Estelar: mesma ficha e funções, com as peças do pacote (cantos de estrela, selo rúnico)", async () => {
    const { user, stored } = await open("arcano", fixed(12));
    expect(document.documentElement.dataset.theme).toBe("arcano");
    expect(document.querySelector(".tk-head")).not.toBeNull();
    // Borda de prata com runas (moldura do pacote) e selo rúnico (não tronco).
    expect(document.querySelector("pattern#fx-arcano-h")).not.toBeNull();
    expect(document.querySelectorAll(".tk-head > .fx .fx-cn")).toHaveLength(4);
    expect(document.querySelector(".logsvg radialGradient#tk-sealbg")).not.toBeNull();
    await user.click(screen.getByRole("button", { name: /^Rolar Percepção,/ }));
    await waitFor(() => expect(document.querySelector(".tk-result .tk-medal")!.textContent).toBe("19"), {
      timeout: 3000,
    });
    await user.click(screen.getByRole("button", { name: "Condições" }));
    await user.click(await screen.findByRole("button", { name: /^Envenenado/ }));
    expect((await stored()).conditions.map((c) => c.id)).toEqual(["poisoned"]);
  });

  it.each([
    ["forja", "tk-forja-shmet"],
    ["cripta", "tk-cripta-stmed"],
  ])("%s: ficha temática com as peças da própria prancha", async (style, sealGradient) => {
    await open(style);
    expect(document.documentElement.dataset.theme).toBe(style);
    expect(document.querySelector(".tk-head")).not.toBeNull();
    expect(document.querySelector(`pattern#fx-${style}-h`)).not.toBeNull();
    expect(document.querySelector(".tk-head > .fx .fx-top")).not.toBeNull();
    expect(document.querySelector(`.logsvg #${sealGradient}`)).not.toBeNull();
    expect(document.querySelector(`.tk-flask[data-vessel="${style}"]`)).not.toBeNull();
  });

  it("estilo sem pacote continua com a ficha em blocos", async () => {
    await open("medieval");
    expect(document.querySelector(".tk-head")).toBeNull();
    expect(document.querySelector(".sheet-head")).not.toBeNull();
  });

  it("as funções continuam: rolar perícia, condições, PV, espaço de magia e as outras opções em ⋯", async () => {
    const { user, stored } = await open("bosque", fixed(12));
    await user.click(screen.getByRole("button", { name: /^Rolar Percepção,/ }));
    await waitFor(() => expect(document.querySelector(".tk-result .tk-medal")!.textContent).toBe("19"), {
      timeout: 3000,
    });

    await user.click(screen.getByRole("button", { name: "Condições" }));
    await user.click(await screen.findByRole("button", { name: /^Envenenado/ }));
    expect((await stored()).conditions.map((c) => c.id)).toEqual(["poisoned"]);
    await user.keyboard("{Escape}");

    await user.type(screen.getByLabelText("Quantidade"), "5");
    await user.click(screen.getByRole("button", { name: "Dano" }));
    expect(await screen.findByText(/26/)).toBeInTheDocument();
    expect((await stored()).hitPoints.current).toBe(26);

    await user.click(screen.getByText("Editar PV à mão"));
    const current = screen.getByLabelText("PV atuais");
    await user.clear(current);
    await user.type(current, "20");
    await user.click(screen.getByRole("button", { name: "Salvar PV" }));
    expect(await screen.findByText(/PV salvos|Pontos de vida salvos/)).toBeInTheDocument();
    expect((await stored()).hitPoints.current).toBe(20);

    await user.click(document.querySelector<HTMLButtonElement>(".tk-more")!);
    const more = await screen.findByRole("dialog");
    expect(within(more).getByRole("button", { name: "Voltar um nível" })).toBeInTheDocument();
    expect(within(more).getByRole("button", { name: "Escolher retrato" })).toBeInTheDocument();
  });

  it("outras abas com as peças do Bosque: tábuas de ataque, magias, inventário e características", async () => {
    const { user, stored } = await open("bosque", fixed(15, 12));
    const tab = (name: string) => user.click(screen.getByRole("tab", { name }));

    await tab("Combate");
    expect(document.querySelectorAll(".tk-weapon").length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: /^Rolar acerto do ataque/ }));
    await waitFor(() => expect(document.querySelector(".tk-roll-strip .tk-medal")).not.toBeNull(), {
      timeout: 3000,
    });
    await user.click(screen.getByRole("button", { name: "Rolar iniciativa e começar" }));
    expect(await screen.findByRole("list", { name: "Neste turno" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Usar ação" }));
    expect((await stored()).combat?.used.action).toBe(true);

    await tab("Magias");
    expect(document.querySelectorAll(".tk-spell-row").length).toBeGreaterThan(0);
    expect(document.querySelectorAll(".tk-slot").length).toBe(9);

    await tab("Inventário");
    expect(screen.getByRole("heading", { name: "Moedas" })).toBeInTheDocument();

    await tab("Características");
    expect(document.querySelectorAll(".tk-feat").length).toBeGreaterThan(3);
    const axeResult = await axe.run(document.body, { rules: { "color-contrast": { enabled: false } } });
    expect(axeResult.violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 120)}`)).toEqual([]);
  });

  it("momentos animados: crítico com 20 natural, dano no recipiente; nada com “reduzir animações”", async () => {
    const { user } = await open("bosque", fixed(20, 7));
    await user.click(screen.getByRole("button", { name: /^Rolar Percepção,/ }));
    const crit = await waitFor(
      () => {
        const m = document.querySelector(".tk-moment");
        expect(m).not.toBeNull();
        return m!;
      },
      { timeout: 3000 },
    );
    expect(crit.getAttribute("data-kind")).toBe("crit");
    expect(crit.textContent).toMatch(/Crítico/i);
    expect(document.querySelector(".tk-moments")!.getAttribute("aria-hidden")).toBe("true");

    await user.type(screen.getByLabelText("Quantidade"), "5");
    await user.click(screen.getByRole("button", { name: "Dano" }));
    await waitFor(() =>
      expect(document.querySelector(".tk-moment")!.getAttribute("data-kind")).toBe("damage"),
    );
    expect(document.querySelector(".tk-flask")!.getAttribute("data-hit")).toMatch(/^damage-/);

    document.documentElement.dataset.motion = "reduce";
    try {
      await waitFor(() => expect(document.querySelector(".tk-moment")).toBeNull(), { timeout: 2000 });
      await user.click(screen.getByRole("button", { name: /^Rolar Percepção,/ }));
      await new Promise((r) => setTimeout(r, 50));
      expect(document.querySelector(".tk-moment")).toBeNull();
    } finally {
      delete document.documentElement.dataset.motion;
    }
  });

  it("“Foi crítico (2 falhas)” só aparece a 0 PV, onde muda algo", async () => {
    const { user } = await open("forja");
    expect(screen.queryByLabelText(/Foi crítico/)).toBeNull();
    expect(document.querySelector(".tk-ca svg")!.getAttribute("data-ca")).toBe("forja");
    await user.type(screen.getByLabelText("Quantidade"), "31");
    await user.click(screen.getByRole("button", { name: "Dano" }));
    expect(await screen.findByLabelText(/Foi crítico/)).toBeInTheDocument();
  });

  it("ficha cinza quando o personagem morre", async () => {
    const { user } = await open("bosque");
    expect(document.querySelector(".tk-page")!.getAttribute("data-vital")).toBe("ok");
    await user.type(screen.getByLabelText("Quantidade"), "80");
    await user.click(screen.getByRole("button", { name: "Dano" }));
    await waitFor(() => expect(document.querySelector(".tk-page")!.getAttribute("data-vital")).toBe("dead"));
    expect(document.querySelector(".tk-moment")!.getAttribute("data-kind")).toBe("dead");
  });

  it("sem problemas de acessibilidade automáticos (axe)", async () => {
    await open("bosque");
    const result = await axe.run(document.body, { rules: { "color-contrast": { enabled: false } } });
    expect(result.violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 120)}`)).toEqual([]);
  });
});
