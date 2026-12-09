import type { ContentPack } from "@dnd/content-schema";
import { HOMEBREW_TARGETS, type HomebrewTarget } from "@dnd/rules-engine";
import { ABILITY_LABELS } from "../creation/draft";

const FIXED: Record<string, string> = {
  ac: "Classe de Armadura",
  initiative: "Iniciativa",
  speed: "Deslocamento",
  "hp-max": "PV máximos",
  "save:all": "Todas as resistências",
  attack: "Ataques (todas as armas e desarmado)",
  damage: "Dano (todas as armas e desarmado)",
  "spell-dc": "CD de magia",
  "spell-attack": "Ataque de magia",
};

/** Rótulo em português de um valor que Homebrew e ajustes podem afetar. */
export function targetLabel(target: HomebrewTarget, pack: ContentPack): string {
  if (FIXED[target]) return FIXED[target];
  const [kind, id] = target.split(":") as [string, string];
  if (kind === "ability") return ABILITY_LABELS[id as keyof typeof ABILITY_LABELS].long;
  if (kind === "save") return `Resistência de ${ABILITY_LABELS[id as keyof typeof ABILITY_LABELS].long}`;
  return `Perícia: ${pack.skills.find((s) => s.id === id)?.name.pt ?? id}`;
}

export const targetOptions = (pack: ContentPack) =>
  HOMEBREW_TARGETS.map((t) => ({ value: t, label: targetLabel(t, pack) }));

/** Texto de um efeito: "+1 Classe de Armadura", "+3 m Deslocamento". */
export function effectText(e: { target: HomebrewTarget; value: number }, pack: ContentPack): string {
  const sign = e.value > 0 ? "+" : "−";
  const abs = Math.abs(e.value);
  const n = e.target === "speed" ? `${((abs / 5) * 1.5).toLocaleString("pt-BR")} m` : String(abs);
  return `${sign}${n} ${targetLabel(e.target, pack)}`;
}
