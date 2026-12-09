import { useId } from "react";
import { systemText as t } from "../../i18n/pt-BR/system";
import { AUTHOR_NAMES, GLYPH_AUTHOR } from "../sheet/themed/gameicons/authors";

/**
 * Créditos dos desenhos do game-icons.net (CC BY 3.0 pede o nome de cada autor). A lista vem
 * do mesmo arquivo gerado que o app usa, então cada desenho que aparece no app está aqui.
 */
export function IconCredits() {
  const id = useId();
  const byAuthor = new Map<string, string[]>();
  for (const [glyph, folder] of Object.entries(GLYPH_AUTHOR)) {
    const name = AUTHOR_NAMES[folder] ?? folder;
    byAuthor.set(name, [...(byAuthor.get(name) ?? []), glyph]);
  }
  const authors = [...byAuthor.entries()].sort((a, b) => b[1].length - a[1].length);
  return (
    <section className="choice" aria-labelledby={id}>
      <h2 id={id}>{t.creditsTitle}</h2>
      <p>{t.creditsIntro}</p>
      <p className="note">{t.creditsLicense}</p>
      <ul className="credits-list">
        {authors.map(([name, glyphs]) => (
          <li key={name}>
            <details>
              <summary>
                {t.creditsBy(name)} — {t.creditsCount(glyphs.length)}
                {name === "Zeromancer" ? ` (${t.creditsCc0})` : ""}
              </summary>
              <p className="note">{glyphs.sort().join(", ")}</p>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
