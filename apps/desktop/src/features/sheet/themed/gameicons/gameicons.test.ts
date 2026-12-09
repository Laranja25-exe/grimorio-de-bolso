import { describe, expect, it } from "vitest";
import { featIcon, featureIcon, itemIcon, KEYWORDS, keywordGlyph, POOL, traitIcon } from "./GameIcon";
import { AUTHOR_NAMES, GLYPH_AUTHOR } from "./authors";
import { GLYPHS } from "./glyphs";
import { BOOK, EMBLEMS, EXTRA, FEATS, FEATURES, GENERIC_ITEM, ITEMS, RACES, SUBRACES, TRAITS } from "./map";

describe("ícones do game-icons (pranchas do canvas)", () => {
  it("todo desenho usado existe e tem autor creditado", () => {
    const maps = [EMBLEMS, EXTRA, FEATS, FEATURES, ITEMS, RACES, SUBRACES, TRAITS, BOOK];
    const used = new Set([
      ...maps.flatMap((m) => Object.values(m).map((s) => s[0])),
      GENERIC_ITEM[0],
      ...KEYWORDS.map(([, g]) => g),
      ...Object.values(POOL).flat(),
    ]);
    for (const g of used) {
      expect(GLYPHS[g], g).toBeTruthy();
      expect(AUTHOR_NAMES[GLYPH_AUTHOR[g]!], g).toBeTruthy();
    }
  });

  it("usa o ícone da prancha e cai para a versão-base ou para o genérico", () => {
    expect(featureIcon("barbarian", "rage")).toMatchObject({ glyph: "heartburn", shape: "sq" });
    expect(featureIcon("barbarian", "unarmored-defense").shape).toBe("ci");
    expect(featureIcon("bard", "bardic-inspiration-d8").glyph).toBe(
      featureIcon("bard", "bardic-inspiration").glyph,
    );
    expect(featureIcon("druid", "spellcasting").glyph).toBe("spell-book");
    expect(featureIcon("druid", "improvement-4").glyph).toBe("upgrade");
    expect(traitIcon("elf", "wood-elf").glyph).toBe(traitIcon("elf", "wood-elf-lineage-spells").glyph);
    expect(featIcon("livro-x").glyph).toBe(BOOK.feat![0]);
    expect(itemIcon("yew-wand").color).toBe("#3f8a4a");
    expect(itemIcon(null).glyph).toBe(GENERIC_ITEM[0]);
  });

  it("características do livro: ícone pelo nome, sem repetir o emblema da classe", () => {
    const ids = [
      "livro-mestre-de-batalha-superioridade-em-combate",
      "livro-mestre-de-batalha-estudioso-da-guerra",
      "livro-mestre-de-batalha-conheca-seu-inimigo",
      "livro-mestre-de-batalha-aparar",
    ];
    const glyphs = ids.map((id) => featureIcon("fighter", id).glyph);
    expect(glyphs).toEqual(["rolling-dices", "scroll-unfurled", "eye-target", "shield-reflect"]);
    expect(keywordGlyph("livro-kit-de-ferramentas")).toBe("toolbox");
    // Sem palavra conhecida: desenho da classe, nunca o emblema repetido.
    expect(featureIcon("fighter", "livro-xyz").glyph).not.toBe("crossed-swords");
  });
});
