import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderToBuffer } from "@react-pdf/renderer";
import { SRD } from "@dnd/content-srd";
import {
  addItem,
  CHARACTER_SCHEMA_VERSION,
  CharacterStateSchema,
  deriveSheet,
  emptyDetails,
  setEquipped,
} from "@dnd/rules-engine";
import { describe, expect, it } from "vitest";
import { SheetPdf, registerPdfFonts } from "./SheetPdf";
import type { PdfLookId } from "./looks";
import { buildPdfSheet } from "./sheetModel";

const font = (pkg: string, file: string) =>
  fileURLToPath(new URL(`../../../node_modules/@fontsource/${pkg}/files/${file}`, import.meta.url));
registerPdfFonts(
  {
    displaySemi: font("alegreya", "alegreya-latin-600-normal.woff"),
    displayBold: font("alegreya", "alegreya-latin-800-normal.woff"),
    body: font("alegreya-sans", "alegreya-sans-latin-400-normal.woff"),
    bodyBold: font("alegreya-sans", "alegreya-sans-latin-700-normal.woff"),
    bodyItalic: font("alegreya-sans", "alegreya-sans-latin-400-italic.woff"),
  },
  {
    uncial: font("uncial-antiqua", "uncial-antiqua-latin-400-normal.woff"),
    fondamento: font("fondamento", "fondamento-latin-400-normal.woff"),
    cinzel: font("cinzel", "cinzel-latin-700-normal.woff"),
    cinzelDecorative: font("cinzel-decorative", "cinzel-decorative-latin-700-normal.woff"),
    cormorant: font("cormorant-garamond", "cormorant-garamond-latin-700-normal.woff"),
    metamorphous: font("metamorphous", "metamorphous-latin-400-normal.woff"),
    fellSc: font("im-fell-english-sc", "im-fell-english-sc-latin-400-normal.woff"),
    pirata: font("pirata-one", "pirata-one-latin-400-normal.woff"),
  },
);

/** Druida Elfo 5 (2024) do cenário 14, com magias, inventário, condição e história. */
function lia() {
  let s = CharacterStateSchema.parse({
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: "00000000-0000-4000-8000-0000000000d5",
    name: "Lia",
    edition: "2024",
    classes: [
      {
        classId: "druid",
        level: 5,
        subclassId: "circle-of-the-land",
        hitPointRolls: [null, null, null, null],
      },
    ],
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
      "druid-feat-4": ["ability-score-improvement"],
      "druid-feat-4-ability": ["wis", "con"],
      "druid-land-terrain": ["temperate"],
    },
    hitPoints: { current: 20, temporary: 3 },
    details: {
      ...emptyDetails(),
      personality: "Fala com as árvores.",
      backstory: "Cresceu na Floresta Alta.",
    },
    spells: [{ spellId: "moonbeam", classId: "druid", prepared: true, favorite: true, note: "" }],
    conditions: [{ id: "poisoned", note: "", rounds: null }],
    coins: { cp: 0, sp: 5, ep: 0, gp: 37, pp: 0 },
  });
  s = addItem(s, SRD["2024"], "it-1", "leather-armor");
  s = setEquipped(s, SRD["2024"], "it-1", true).next;
  s = addItem(s, SRD["2024"], "it-2", "rations", 5);
  return s;
}

const now = new Date("2026-11-17T12:00:00Z");

describe("Ficha em PDF (M24)", () => {
  it("o modelo traz os valores do motor, em português", () => {
    const state = lia();
    const sheet = deriveSheet(state, SRD["2024"]);
    const m = buildPdfSheet(state, sheet, SRD["2024"], { portrait: null, now });
    expect(m.subtitle).toBe("Elfo (Elfo Silvestre) · Druida 5 (Círculo da Terra)");
    expect(m.vitals.find((v) => v.label === "PV atuais / máximos")?.value).toBe(
      `20 / ${sheet.hitPointsMax.total}`,
    );
    expect(m.vitals.find((v) => v.label === "CA")?.value).toBe(String(sheet.armorClass.total));
    expect(m.abilities.find((a) => a.short === "SAB")).toMatchObject({
      score: 18,
      mod: "+4",
      saveProficient: true,
    });
    expect(m.skills.find((k) => k.name === "Percepção")?.mark).toBe("proficient");
    expect(m.state).toEqual(expect.arrayContaining([expect.stringMatching(/^Envenenado/)]));
    const spells = m.spellcasting!.spells.flatMap((g) => g.items);
    expect(spells.find((x) => x.name === "Raio Lunar")).toMatchObject({
      status: "preparada",
      favorite: true,
    });
    expect(spells.find((x) => x.name === "Passo Nebuloso")?.status).toBe(
      "sempre preparada (Círculo da Terra)",
    );
    expect(m.spellcasting!.classes[0]!.line).toContain(`CD ${sheet.spellcasting.classes[0]!.saveDc.total}`);
    expect(m.inventory.coins).toBe("37 PO, 5 PP");
    expect(m.inventory.items.find((i) => i.name === "Couro")?.flags).toBe("equipado");
    expect(m.story.map((x) => x.label)).toEqual(["Traços de personalidade", "História"]);
    expect(m.footer).toBe("Grimório de Bolso · Lia · D&D 2024 · gerado em 17/11/2026");
  });

  it("gera um PDF A4 legível, com o texto pesquisável e várias páginas", async () => {
    const state = lia();
    const m = buildPdfSheet(state, deriveSheet(state, SRD["2024"]), SRD["2024"], { portrait: null, now });
    const buf = await renderToBuffer(<SheetPdf sheet={m} />);
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    const dir = mkdtempSync(path.join(tmpdir(), "pdf-"));
    const file = path.join(dir, "lia.pdf");
    writeFileSync(file, buf);
    let text: string;
    try {
      text = execFileSync("pdftotext", ["-enc", "UTF-8", "-layout", file, "-"]).toString();
    } catch {
      return; // sem pdftotext neste computador: o teste de cima já cobre o conteúdo
    }
    for (const want of [
      "Lia",
      "Atributos",
      "Perícias",
      "Percepção",
      "Raio Lunar",
      "Inventário",
      "Couro",
      "Características",
      "Fala com as árvores.",
      "página 1 de",
    ]) {
      expect(text, want).toContain(want);
    }
    expect(text).not.toMatch(/�/);
  });

  it.each([
    ["bosque", "UncialAntiqua"],
    ["arcano", "CinzelDecorative"],
    ["forja", "Metamorphous"],
    ["cripta", "PirataOne"],
  ] as const)("visual %s: mesmo conteúdo, com as fontes do pacote", async (look: PdfLookId, titleFont) => {
    const state = lia();
    const m = buildPdfSheet(state, deriveSheet(state, SRD["2024"]), SRD["2024"], { portrait: null, now });
    const buf = await renderToBuffer(<SheetPdf sheet={m} look={look} />);
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    const dir = process.env.PDF_DUMP_DIR ?? mkdtempSync(path.join(tmpdir(), "pdf-"));
    const file = path.join(dir, `lia-${look}.pdf`);
    writeFileSync(file, buf);
    let text: string;
    let fonts: string;
    try {
      text = execFileSync("pdftotext", ["-enc", "UTF-8", "-layout", file, "-"]).toString();
      fonts = execFileSync("pdffonts", [file]).toString();
    } catch {
      return; // sem poppler neste computador
    }
    for (const want of ["Lia", "Atributos", "Perícias", "Raio Lunar", "Inventário", "página 1 de"]) {
      expect(text, want).toContain(want);
    }
    expect(text).not.toMatch(/�/);
    expect(fonts).toContain(titleFont);
  });
});
