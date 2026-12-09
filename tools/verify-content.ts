/**
 * Verificação independente do conteúdo do SRD (marco M1).
 *
 * Uso:
 *   pnpm tsx tools/verify-content.ts --db <caminho do 5e-database/src> --book2014 <txt> --book2024 <txt>
 *
 * 1. Compara classes e raças com a base 5e-bits/5e-database (SRD em JSON, licença MIT).
 * 2. Confere se cada nome em pt-BR aparece no texto do Livro do Jogador da mesma edição
 *    (os textos dos livros ficam fora do repositório — ADR-001, D-02).
 *
 * Sai com código 1 se houver divergência não explicada.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ContentPack, Edition } from "@dnd/content-schema";
import { SRD } from "../packages/content-srd/src/index";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  if (i < 0 || !process.argv[i + 1]) throw new Error(`Parâmetro obrigatório: --${name}`);
  return process.argv[i + 1]!;
};

const db = arg("db");
const books: Record<Edition, string> = {
  "2014": normalize(readFileSync(arg("book2014"), "utf8")),
  "2024": normalize(readFileSync(arg("book2024"), "utf8")),
};

function normalize(s: string) {
  return s
    .normalize("NFC")
    .replace(/-\s*\n\s*/g, "") // hifenização de fim de linha
    .replace(/\s+/g, " ")
    .toLowerCase();
}

const load = (ed: Edition, file: string) => JSON.parse(readFileSync(join(db, ed, "en", file), "utf8"));
const problems: string[] = [];
const notes: string[] = [];

/** Divergências conhecidas e justificadas (o livro de referência prevalece sobre a base comunitária). */
const KNOWN: Record<string, string> = {
  "2024/fighter/skills.from":
    "a tabela Traços Básicos de Guerreiro (LdJ 2024, p. 127) inclui Persuasão; a base comunitária a omite.",
  "2024/rogue/skills.from":
    "a tabela Traços Básicos de Ladino (LdJ 2024, p. 137) NÃO inclui Atuação; a base comunitária a inclui.",
  "2024/wizard/skills.from":
    "a tabela Traços Básicos de Mago (LdJ 2024, p. 147) inclui Natureza; a base comunitária a omite.",
};

function check(key: string, ours: unknown, theirs: unknown) {
  const a = JSON.stringify(ours);
  const b = JSON.stringify(theirs);
  if (a === b) return;
  if (KNOWN[key]) notes.push(`${key}: diverge da base comunitária — ${KNOWN[key]}`);
  else problems.push(`${key}: nosso=${a} base=${b}`);
}

const strip = (id: string) => id.replace(/^skill-/, "").replace(/^saving-throw-/, "");
const sorted = (xs: string[]) => [...xs].sort();

// ───────────── 1. Classes ─────────────
for (const ed of ["2014", "2024"] as const) {
  const theirs = load(ed, "5e-SRD-Classes.json") as Array<Record<string, any>>;
  for (const c of SRD[ed].classes) {
    const t = theirs.find((x) => x.index === c.id);
    if (!t) {
      problems.push(`${ed} classe ${c.id}: ausente na base`);
      continue;
    }
    check(`${ed}/${c.id}/hitDie`, c.hitDie, t.hit_die);
    check(`${ed}/${c.id}/saves`, sorted(c.savingThrows), sorted(t.saving_throws.map((s: any) => s.index)));
    const skillChoice = c.choices.find((ch) => ch.type === "proficiency" && ch.kind === "skill");
    const tChoice = (t.proficiency_choices as any[]).find((pc) => JSON.stringify(pc).includes('"skill-'));
    if (skillChoice && skillChoice.type === "proficiency") {
      check(`${ed}/${c.id}/skills.choose`, skillChoice.choose, tChoice?.choose);
      if (Array.isArray(skillChoice.from)) {
        const tFrom = (tChoice?.from?.options ?? []).map((o: any) => strip(o.item?.index ?? ""));
        check(`${ed}/${c.id}/skills.from`, sorted(skillChoice.from), sorted(tFrom));
      }
    }
  }
}

// ───────────── 2. Raças ─────────────
for (const r of SRD["2014"].races) {
  const t = (load("2014", "5e-SRD-Races.json") as any[]).find((x) => x.index === r.id);
  if (!t) {
    problems.push(`2014 raça ${r.id}: ausente na base`);
    continue;
  }
  check(`2014/${r.id}/speed`, r.speedFt, t.speed);
  const ours = Object.fromEntries(
    r.effects.flatMap((e) => (e.type === "ability_bonus" ? [[e.ability, e.value]] : [])),
  );
  const theirsAsi = Object.fromEntries(t.ability_bonuses.map((b: any) => [b.ability_score.index, b.bonus]));
  check(`2014/${r.id}/asi`, ours, theirsAsi);
}
for (const r of SRD["2024"].races) {
  const t = (load("2024", "5e-SRD-Species.json") as any[]).find((x) => x.index === r.id);
  if (!t) {
    problems.push(`2024 raça ${r.id}: ausente na base`);
    continue;
  }
  check(`2024/${r.id}/speed`, r.speedFt, t.speed);
}

// ───────────── 2b. Progressão: níveis das características e dos aumentos de atributo ─────────────
/** Nome em inglês comparável: sem "(...)", sem prefixo "Spellcasting:", minúsculo, sem apóstrofos. */
const enKey = (name: string) =>
  name
    .replace(/\s*\(.*?\)\s*/g, " ")
    .replace(/^Spellcasting:.*$/i, "Spellcasting")
    .replace(/['’]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
const unmatched: string[] = [];
for (const ed of ["2014", "2024"] as const) {
  const levels = load(ed, "5e-SRD-Levels.json") as Array<{
    level: number;
    class: { index: string };
    features?: Array<{ name: string }>;
  }>;
  for (const c of SRD[ed].classes) {
    const theirs = new Map<string, Set<number>>();
    const asi: number[] = [];
    for (const l of levels.filter((x) => x.class.index === c.id)) {
      for (const f of l.features ?? []) {
        if (f.name === "Ability Score Improvement") asi.push(l.level);
        const k = enKey(f.name);
        theirs.set(k, (theirs.get(k) ?? new Set()).add(l.level));
      }
    }
    check(
      `${ed}/${c.id}/improvementLevels`,
      c.improvementLevels,
      [...new Set(asi)].sort((a, b) => a - b),
    );
    for (const f of [...c.features, ...c.subclasses.flatMap((sc) => sc.features)]) {
      const lv = theirs.get(enKey(f.name.en));
      if (!lv) unmatched.push(`${ed} ${c.id}/${f.id} "${f.name.en}" (nível ${f.level})`);
      else if (!lv.has(f.level)) {
        check(
          `${ed}/${c.id}/${f.id}/level`,
          f.level,
          [...lv].sort((a, b) => a - b),
        );
      }
    }
  }
}

// ───────────── 3. Nomes pt-BR presentes nos livros ─────────────
function namesOf(pack: ContentPack): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  const add = (where: string, pt: string) => out.push([where, pt]);
  pack.skills.forEach((x) => add(`perícia ${x.id}`, x.name.pt));
  pack.proficiencies.forEach((x) => add(`proficiência ${x.id}`, x.name.pt));
  pack.languages.forEach((x) => add(`idioma ${x.id}`, x.name.pt));
  pack.classes.forEach((x) => {
    add(`classe ${x.id}`, x.name.pt);
    add(`classe ${x.id} (rótulo da subclasse)`, x.subclassLabel.pt);
    const features = [...x.features, ...x.subclasses.flatMap((sc) => sc.features)];
    x.subclasses.forEach((sc) => add(`subclasse ${sc.id}`, sc.name.pt));
    for (const f of features) {
      add(`característica ${x.id}/${f.id}`, f.name.pt);
      f.choices.forEach(
        (c) =>
          c.type === "option" && c.options.forEach((o) => add(`opção ${x.id}/${f.id}/${o.id}`, o.name.pt)),
      );
    }
  });
  pack.backgrounds.forEach((x) => add(`antecedente ${x.id}`, x.name.pt));
  pack.feats.forEach((x) => {
    add(`talento ${x.id}`, x.name.pt);
    x.variants.forEach((v) => add(`talento ${x.id}/${v.id}`, v.name.pt));
  });
  for (const r of pack.races) {
    add(`raça ${r.id}`, r.name.pt);
    if (r.subraceLabel) add(`raça ${r.id} (rótulo)`, r.subraceLabel.pt);
    r.traits.forEach((t) => add(`traço ${r.id}/${t.id}`, t.name.pt));
    r.choices.forEach(
      (c) => c.type === "option" && c.options.forEach((o) => add(`opção ${r.id}/${o.id}`, o.name.pt)),
    );
    r.traits.forEach((t) =>
      t.choices.forEach(
        (c) => c.type === "option" && c.options.forEach((o) => add(`opção ${r.id}/${o.id}`, o.name.pt)),
      ),
    );
    for (const s of r.subraces) {
      add(`sub-raça ${r.id}/${s.id}`, s.name.pt);
      s.traits.forEach((t) => t.name.pt !== s.name.pt && add(`traço ${s.id}/${t.id}`, t.name.pt));
    }
  }
  return out;
}

const missingNames: string[] = [];
for (const ed of ["2014", "2024"] as const) {
  for (const [where, pt] of namesOf(SRD[ed])) {
    if (books[ed].includes(normalize(pt))) continue;
    // Rótulos compostos da tabela: "Canalizar Divindade: Arma Sagrada", "Inimigo Favorito (aprimoramento)".
    const parts = pt
      .replace(/\s*\(.*?\)\s*$/, "")
      .split(": ")
      .filter((p) => p.length > 0);
    if (where.startsWith("característica") && parts.every((p) => books[ed].includes(normalize(p)))) continue;
    missingNames.push(`${ed} ${where}: "${pt}"`);
  }
}

// ───────────── Relatório ─────────────
console.log(`# Verificação do conteúdo SRD — ${new Date().toISOString().slice(0, 10)}\n`);
console.log(`## Divergências com a base comunitária: ${problems.length}`);
problems.forEach((p) => console.log(`- ${p}`));
console.log(`\n## Divergências justificadas: ${notes.length}`);
notes.forEach((p) => console.log(`- ${p}`));
console.log(
  `\n## Características sem correspondente direto na base (conferir na tabela do livro): ${unmatched.length}`,
);
unmatched.forEach((p) => console.log(`- ${p}`));
console.log(`\n## Nomes não encontrados no livro da edição: ${missingNames.length}`);
missingNames.forEach((p) => console.log(`- ${p}`));

process.exit(problems.length > 0 ? 1 : 0);
