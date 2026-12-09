import { SRD } from "@dnd/content-srd";
import { suggestEdition } from "./extract";

/**
 * Reconhecer o livro (M33): qual livro é e de qual edição, pelo texto inteiro. Só sugere — o
 * jogador confirma com um clique (a edição do livro nunca é decidida sozinha, M25).
 *
 * Marcas conferidas nos livros de referência (18/11/2026):
 * - 2024: "Xº círculo" nas magias (616×), "Aumento no Valor de Atributo" (127×), "Dádiva Épica",
 *   "Talento de Origem", "Valores de Atributo:", "Tipo de Criatura:", "Espécie";
 * - 2014: "magia de X° nível" (185×), "Incremento no Valor de Habilidade" (72×), "Raça" (143×).
 * - Livro do Jogador: os capítulos das 12 classes e o capítulo de magias.
 */
export interface BookIdentity {
  /** "Livro do Jogador" quando tem as classes e as magias; `null` se não deu para saber. */
  kind: "players-handbook" | null;
  edition: "2014" | "2024" | null;
  /** Nome sugerido ("Livro do Jogador (2024)"). */
  title: string | null;
  reason: string;
}

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const MARKS: Record<"2014" | "2024", Array<[RegExp, number]>> = {
  "2024": [
    [/\d\s*[º°o]\s*circulo/g, 1],
    [/aumento no valor de atributo/g, 1],
    [/dadiva epica/g, 2],
    [/talento de origem/g, 5],
    [/valores de atributo:/g, 5],
    [/tipo de criatura:/g, 5],
    [/\bespecies?\b/g, 1],
  ],
  "2014": [
    [/magias? de \d\s*[º°o]\s*nivel/g, 1],
    [/incremento no valor de habilidade/g, 1],
    [/\bracas?\b/g, 1],
  ],
};

/** Livros de 2014 reconhecidos pelo nome nas primeiras páginas. */
const SUPPLEMENTS_2014: Array<[RegExp, string]> = [
  [/xanathar/, "Guia de Xanathar para Todas as Coisas"],
  [/tasha/, "Caldeirão de Tasha para Tudo"],
  [/\bvolo\b/, "Guia de Volo para Monstros"],
  [/manual[\s_-]+dos[\s_-]+monstros/, "Manual dos Monstros"],
  [/mordenkainen/, "Tomo de Inimigos de Mordenkainen"],
];

export function identifyBook(pages: Array<{ text: string }>, title = ""): BookIdentity {
  const text = plain(pages.map((p) => p.text).join("\n"));
  const score = (ed: "2014" | "2024") =>
    MARKS[ed].reduce((acc, [re, w]) => acc + (text.match(re) ?? []).length * w, 0);
  const s14 = score("2014");
  const s24 = score("2024");
  let edition: "2014" | "2024" | null = null;
  if (Math.max(s14, s24) >= 30 && Math.max(s14, s24) >= 3 * Math.min(s14, s24))
    edition = s24 > s14 ? "2024" : "2014";

  // Livro do Jogador: título sozinho numa linha com o nome de quase todas as classes.
  const lines = new Set(text.split("\n").map((l) => l.trim()));
  const classes = SRD["2024"].classes.filter((c) => {
    const names = [c.name.pt, ...SRD["2014"].classes.filter((x) => x.id === c.id).map((x) => x.name.pt)].map(
      plain,
    );
    return names.some((n) => lines.has(n) || lines.has(`${n}${n}`) || lines.has(`o ${n}`));
  }).length;
  const spells = (text.match(/\n\s*(truque de \p{L}+|\d\s*[º°o]\s*(circulo|nivel)[, ])/gu) ?? []).length;
  const phb = classes >= 10 && spells >= 100;

  // Suplementos de 2014 (a tradução às vezes usa "círculo" e "Espécie", que parecem 2024).
  // Primeiro o nome do arquivo; depois o que aparece antes nas primeiras páginas (o Tasha cita o
  // Xanathar logo no começo, o Volo cita o Manual dos Monstros).
  const first = (text: string) =>
    SUPPLEMENTS_2014.map(([re, name]) => [text.search(re), name] as const)
      .filter(([at]) => at >= 0)
      .sort((x, y) => x[0] - y[0])[0];
  const supplement =
    first(plain(title)) ??
    first(
      plain(
        pages
          .slice(0, 4)
          .map((p) => p.text)
          .join("\n"),
      ),
    );
  if (supplement && !phb)
    return {
      kind: null,
      edition: "2014",
      title: supplement[1],
      reason: `é o ${supplement[1]}, um livro de 2014`,
    };
  // Pouco texto: fica a pista mais simples (o título cita o ano; "Raça" × "Espécie" no começo).
  if (!edition) {
    const quick = suggestEdition(
      title,
      pages
        .slice(0, 12)
        .map((p) => p.text)
        .join("\n"),
    );
    if (quick.edition)
      return {
        kind: phb ? "players-handbook" : null,
        edition: quick.edition,
        title: null,
        reason: quick.reason,
      };
  }
  const reasons: string[] = [];
  if (phb) reasons.push(`tem os capítulos de ${classes} classes e ${spells} magias`);
  if (edition === "2024") reasons.push('usa "círculo" nas magias, "Espécie" e "Talento de Origem"');
  if (edition === "2014")
    reasons.push('usa "nível" nas magias, "Raça" e "Incremento no Valor de Habilidade"');
  return {
    kind: phb ? "players-handbook" : null,
    edition,
    title: phb && edition ? `Livro do Jogador (${edition})` : null,
    reason: reasons.length ? reasons.join("; ") : "não deu para saber pelo texto",
  };
}
