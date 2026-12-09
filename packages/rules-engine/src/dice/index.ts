/**
 * DiceEngine básico (arquitetura §4.5).
 * - O resultado é calculado ANTES de qualquer animação; a interface só exibe o que já foi rolado.
 * - A fonte de aleatoriedade é injetada: `CryptoRng` em produção, `SeededRng` em testes (resultados reproduzíveis).
 */

export interface Rng {
  /** Inteiro uniforme em [1, sides]. */
  roll(sides: number): number;
}

function assertSides(sides: number) {
  if (!Number.isInteger(sides) || sides < 2 || sides > 1000) throw new RangeError(`Dado inválido: d${sides}`);
}

/** Web Crypto: disponível no WebView2 e no Node 22 (sem depender do DOM no motor). */
const webCrypto = () =>
  (globalThis as unknown as { crypto: { getRandomValues<T extends ArrayBufferView>(a: T): T } }).crypto;

/** Aleatoriedade criptográfica, sem viés de módulo (amostragem por rejeição). */
export class CryptoRng implements Rng {
  private readonly buffer = new Uint32Array(1);
  roll(sides: number): number {
    assertSides(sides);
    const limit = Math.floor(0x1_0000_0000 / sides) * sides;
    let x: number;
    do {
      webCrypto().getRandomValues(this.buffer);
      x = this.buffer[0]!;
    } while (x >= limit);
    return (x % sides) + 1;
  }
}

/** xoshiro128** com semente — determinístico, somente para testes e reprodução. */
export class SeededRng implements Rng {
  private s: [number, number, number, number];
  constructor(seed: number) {
    // splitmix32 para espalhar a semente nos 4 estados
    let z = seed >>> 0;
    const next = () => {
      z = (z + 0x9e3779b9) >>> 0;
      let t = z;
      t = Math.imul(t ^ (t >>> 16), 0x21f0aaad);
      t = Math.imul(t ^ (t >>> 15), 0x735a2d97);
      return (t ^ (t >>> 15)) >>> 0;
    };
    this.s = [next(), next(), next(), next()];
  }
  private nextU32(): number {
    const s = this.s;
    const result = Math.imul(rotl(Math.imul(s[1], 5), 7), 9) >>> 0;
    const t = (s[1] << 9) >>> 0;
    s[2] ^= s[0];
    s[3] ^= s[1];
    s[1] ^= s[2];
    s[0] ^= s[3];
    s[2] ^= t;
    s[3] = rotl(s[3], 11);
    return result;
  }
  roll(sides: number): number {
    assertSides(sides);
    const limit = Math.floor(0x1_0000_0000 / sides) * sides;
    let x: number;
    do x = this.nextU32();
    while (x >= limit);
    return (x % sides) + 1;
  }
}
const rotl = (x: number, k: number) => ((x << k) | (x >>> (32 - k))) >>> 0;

// ───────────────────────────── Expressões ─────────────────────────────

/** Termo de dados: NdM, com "manter maiores/menores" opcional (ex.: 4d6kh3). */
export interface DiceTerm {
  type: "dice";
  sign: 1 | -1;
  count: number;
  sides: number;
  keep: { mode: "highest" | "lowest"; count: number } | null;
}
export interface ConstantTerm {
  type: "constant";
  sign: 1 | -1;
  value: number;
}
export type Term = DiceTerm | ConstantTerm;

export class DiceExpressionError extends Error {}

/**
 * Interpreta expressões como "1d20+5", "2d6 + 1d4 - 1", "4d6kh3", "2d20kl1", "d100".
 * Sem espaços significativos; aceita "D" maiúsculo.
 */
export function parseDice(expression: string): Term[] {
  if (/[\dd]\s+[\dd]/i.test(expression)) {
    throw new DiceExpressionError(`Expressão inválida: falta um operador em "${expression.trim()}".`);
  }
  const src = expression.replace(/\s+/g, "").toLowerCase();
  if (!src) throw new DiceExpressionError("Expressão vazia.");
  const re = /([+-])?(?:(\d*)d(\d+)(?:k([hl])(\d+))?|(\d+))/y;
  const terms: Term[] = [];
  let pos = 0;
  while (pos < src.length) {
    re.lastIndex = pos;
    const m = re.exec(src);
    if (!m || m[0] === "" || (terms.length > 0 && !m[1])) {
      throw new DiceExpressionError(`Expressão inválida perto de "${src.slice(pos)}".`);
    }
    const sign = m[1] === "-" ? -1 : 1;
    if (m[3] !== undefined) {
      const count = m[2] ? Number(m[2]) : 1;
      const sides = Number(m[3]);
      if (count < 1 || count > 100) throw new DiceExpressionError(`Quantidade de dados inválida: ${count}.`);
      assertSidesOrThrow(sides);
      let keep: DiceTerm["keep"] = null;
      if (m[4]) {
        const k = Number(m[5]);
        if (k < 1 || k > count)
          throw new DiceExpressionError(`Não é possível manter ${k} de ${count} dados.`);
        keep = { mode: m[4] === "h" ? "highest" : "lowest", count: k };
      }
      terms.push({ type: "dice", sign, count, sides, keep });
    } else {
      terms.push({ type: "constant", sign, value: Number(m[6]) });
    }
    pos = re.lastIndex;
  }
  return terms;
}
function assertSidesOrThrow(sides: number) {
  try {
    assertSides(sides);
  } catch {
    throw new DiceExpressionError(`Dado inválido: d${sides}.`);
  }
}

export interface TermResult {
  term: Term;
  /** Todos os dados rolados (na ordem). */
  rolls: number[];
  /** Índices em `rolls` que foram mantidos. */
  kept: number[];
  subtotal: number;
}
export interface RollResult {
  expression: string;
  terms: TermResult[];
  total: number;
}

export function rollExpression(expression: string, rng: Rng): RollResult {
  const terms = parseDice(expression).map((term): TermResult => {
    if (term.type === "constant") return { term, rolls: [], kept: [], subtotal: term.sign * term.value };
    const rolls = Array.from({ length: term.count }, () => rng.roll(term.sides));
    let kept = rolls.map((_, i) => i);
    if (term.keep) {
      const order = [...kept].sort((a, b) =>
        term.keep!.mode === "highest" ? rolls[b]! - rolls[a]! || a - b : rolls[a]! - rolls[b]! || a - b,
      );
      kept = order.slice(0, term.keep.count).sort((a, b) => a - b);
    }
    const subtotal = term.sign * kept.reduce((acc, i) => acc + rolls[i]!, 0);
    return { term, rolls, kept, subtotal };
  });
  return { expression, terms, total: terms.reduce((acc, t) => acc + t.subtotal, 0) };
}

/** Teste de d20 com vantagem/desvantagem (ambas as edições: role 2d20 e use o maior/menor). */
export function rollD20(modifier: number, mode: "normal" | "advantage" | "disadvantage", rng: Rng) {
  const rolls = mode === "normal" ? [rng.roll(20)] : [rng.roll(20), rng.roll(20)];
  const chosen =
    mode === "advantage" ? Math.max(...rolls) : mode === "disadvantage" ? Math.min(...rolls) : rolls[0]!;
  return { rolls, chosen, modifier, total: chosen + modifier };
}

/** Gera um valor de atributo: 4d6, descartando o menor (2014 e 2024). */
export function rollAbilityScore(rng: Rng): RollResult {
  return rollExpression("4d6kh3", rng);
}
