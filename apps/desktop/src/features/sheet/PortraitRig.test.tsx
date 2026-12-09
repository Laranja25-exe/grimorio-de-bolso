// @vitest-environment jsdom
import "../../test/setup-dom";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { CHARACTER_SCHEMA_VERSION, CharacterStateSchema, emptyDetails } from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { CharacterService } from "../../application/characters";
import { MemoryStorage } from "../../data/memory-storage";

const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

async function open(style?: string) {
  const storage = new MemoryStorage();
  const profile = await storage.createProfile("Rafa", null);
  if (style)
    await storage.setPreference(profile.id, "appearance", {
      style,
      mode: "dark",
      accent: "theme",
      custom: { light: null, dark: null },
    });
  const portrait = await storage.savePortraitData(profile.id, PNG);
  await new CharacterService(storage).create(profile.id, {
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: "00000000-0000-4000-8000-0000000000f1",
    name: "Lia",
    edition: "2024",
    classes: [{ classId: "druid", level: 1, subclassId: null, hitPointRolls: [] }],
    race: { raceId: "elf", subraceId: "wood-elf", size: "medium" },
    backgroundId: "sage",
    abilityScores: {
      method: "standard-array",
      base: { str: 8, dex: 13, con: 14, int: 12, wis: 15, cha: 10 },
    },
    backgroundAbilityBonuses: { wis: 2, con: 1 },
    choices: {
      "elf-keen-senses": ["perception"],
      "druid-skills": ["insight", "nature"],
      "creation-languages": ["elvish", "halfling"],
      "druid-primal-order": ["warden"],
    },
    portrait,
    hitPoints: { current: 10, temporary: 0 },
    details: emptyDetails(),
  });
  const user = userEvent.setup();
  render(<App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: /^Lia Elfo/ }));
  await screen.findByRole("heading", { name: /Lia/, level: 1 });
  const stored = async () => {
    const [c] = await storage.listCharacters(profile.id, false);
    return CharacterStateSchema.parse((await storage.getCharacter(profile.id, c!.id)).state);
  };
  return { user, stored };
}

describe("Retrato vivo", () => {
  it("marca os olhos pelo teclado, salva na ficha e o retrato passa a ser vivo", async () => {
    const { user, stored } = await open();
    expect((await stored()).portraitRig).toBeNull();
    expect(document.querySelector(".portrait-living")).toBeNull();

    await user.click(await screen.findByRole("button", { name: "Retrato vivo…" }));
    const dialog = await screen.findByRole("dialog", { name: "Retrato vivo" });
    const pin = await within(dialog).findByRole("button", { name: /^Olho da esquerda: 40% da esquerda/ });
    pin.focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}{ArrowDown}");
    expect(pin).toHaveAccessibleName("Olho da esquerda: 42% da esquerda, 43% do topo");
    expect(pin).toHaveAttribute("aria-pressed", "true");

    await user.selectOptions(within(dialog).getByLabelText("Piscar"), "rare");
    const result = await axe.run(dialog, { rules: { "color-contrast": { enabled: false } } });
    expect(result.violations.map((v) => v.id)).toEqual([]);

    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
    await screen.findByText("Retrato vivo salvo.");
    const rig = (await stored()).portraitRig;
    expect(rig?.eyes[0]?.x).toBeCloseTo(0.42);
    expect(rig?.eyes[0]?.y).toBeCloseTo(0.425);
    expect(rig?.blink).toBe("rare");
    await waitFor(() => expect(document.querySelector(".sheet-head .portrait-living")).not.toBeNull());
    expect(document.querySelectorAll(".sheet-head .lv-lid")).toHaveLength(2);
  });

  it("desligar volta ao retrato parado", async () => {
    const { user, stored } = await open();
    await user.click(await screen.findByRole("button", { name: "Retrato vivo…" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Salvar" }));
    await screen.findByText("Retrato vivo salvo.");
    await user.click(await screen.findByRole("button", { name: "Retrato vivo…" }));
    await user.click(
      within(await screen.findByRole("dialog")).getByRole("button", { name: "Desligar retrato vivo" }),
    );
    await screen.findByText("Retrato vivo desligado.");
    expect((await stored()).portraitRig).toBeNull();
    await waitFor(() => expect(document.querySelector(".portrait-living")).toBeNull());
  });

  it("na ficha temática o retrato vivo fica no cabeçalho, com o estado do personagem", async () => {
    const { user } = await open("forja");
    await user.click(screen.getByRole("button", { name: /^Mais opções da ficha/ }));
    await user.click(await screen.findByRole("button", { name: "Retrato vivo…" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(document.querySelector(".tk-portrait .portrait-living")).not.toBeNull());
    expect(document.querySelector(".tk-portrait .portrait-living")).toHaveAttribute("data-vital", "ok");
  });

  it("enquadrar aproxima o rosto e as marcas do retrato vivo acompanham", async () => {
    // O jsdom não carrega imagens: finge uma de 1080 × 1274 (corpo inteiro, rosto em cima).
    const proto = HTMLImageElement.prototype as unknown as Record<string, unknown>;
    const saved = Object.getOwnPropertyDescriptors(HTMLImageElement.prototype);
    Object.defineProperty(proto, "naturalWidth", { configurable: true, get: () => 1080 });
    Object.defineProperty(proto, "naturalHeight", { configurable: true, get: () => 1274 });
    proto.decode = () => Promise.resolve();
    try {
      const { user, stored } = await open();
      await user.click(await screen.findByRole("button", { name: "Retrato vivo…" }));
      let dialog = await screen.findByRole("dialog", { name: "Retrato vivo" });
      await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
      await screen.findByText("Retrato vivo salvo.");
      const before = (await stored()).portraitRig!;

      await user.click(screen.getByRole("button", { name: "Enquadrar…" }));
      dialog = await screen.findByRole("dialog", { name: "Enquadrar retrato" });
      const square = await within(dialog).findByRole("button", {
        name: /^Quadrado do retrato: centro a 50%/,
      });
      const zoom = within(dialog).getByLabelText("Aproximar");
      // Aproximar 2× e levar o quadrado para cima, com o teclado.
      fireEvent.change(zoom, { target: { value: "2" } });
      square.focus();
      await user.keyboard("{Shift>}{ArrowUp}{ArrowUp}{ArrowUp}{/Shift}");
      expect(square.getAttribute("aria-label")).toMatch(/38% do topo/);
      const result = await axe.run(dialog, { rules: { "color-contrast": { enabled: false } } });
      expect(result.violations.map((v) => v.id)).toEqual([]);

      await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
      await screen.findByText(/Enquadramento salvo\./);
      const after = await stored();
      expect(after.portraitFrame).not.toBeNull();
      const f = after.portraitFrame!;
      expect((f.x1 - f.x0) * 1080).toBeCloseTo((f.y1 - f.y0) * 1274); // continua quadrado
      // O olho continua no mesmo ponto da imagem, agora em frações do quadrado novo.
      const side = (f.x1 - f.x0) * 1080;
      const eyeX = f.x0 * 1080 + after.portraitRig!.eyes[0]!.x * side;
      expect(eyeX).toBeCloseTo(before.eyes[0]!.x * 1080, 0);
      const img = document.querySelector<HTMLImageElement>(".sheet-head .lv-body img")!;
      expect(parseFloat(img.style.width)).toBeGreaterThan(100);
    } finally {
      for (const k of ["naturalWidth", "naturalHeight", "decode"]) {
        const d = saved[k];
        if (d) Object.defineProperty(HTMLImageElement.prototype, k, d);
        else delete proto[k];
      }
    }
  });

  it("conta-gotas: “Pegar da imagem” espera um toque na imagem e não move a marca", async () => {
    const { user } = await open();
    await user.click(await screen.findByRole("button", { name: "Retrato vivo…" }));
    const dialog = await screen.findByRole("dialog", { name: "Retrato vivo" });
    const pin = await within(dialog).findByRole("button", { name: /^Olho da esquerda:/ });
    const before = pin.getAttribute("aria-label");
    const pick = within(dialog).getByRole("button", { name: "Pegar da imagem" });
    await user.click(pick);
    expect(within(dialog).getByRole("button", { name: "Cancelar conta-gotas" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(within(dialog).getByRole("status")).toHaveTextContent(/Toque num pedaço de pele/);
    const area = within(dialog).getByRole("group", { name: "Imagem para marcar" });
    fireEvent.pointerDown(area, { clientX: 5, clientY: 5 });
    expect(within(dialog).getByRole("button", { name: "Pegar da imagem" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(pin.getAttribute("aria-label")).toBe(before);
    expect(within(dialog).getByRole("button", { name: "Automático" })).toBeInTheDocument();
  });
});
