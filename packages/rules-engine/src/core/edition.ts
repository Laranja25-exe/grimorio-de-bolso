/**
 * Edições suportadas. Todo conteúdo e todo personagem carregam exatamente uma.
 * As regras de 2014 e 2024 nunca são misturadas automaticamente (prompt mestre §4, ADR-001).
 */
export const EDITIONS = ["2014", "2024"] as const;
export type Edition = (typeof EDITIONS)[number];

export function isEdition(value: unknown): value is Edition {
  return typeof value === "string" && (EDITIONS as readonly string[]).includes(value);
}
