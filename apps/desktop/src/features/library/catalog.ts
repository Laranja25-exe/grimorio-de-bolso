import type { ContentPack, Edition, WeaponProficiency } from "@dnd/content-schema";
import { SRD } from "@dnd/content-srd";
import type { CharacterSummary } from "../../data/storage";

/** Nomes exibidos a partir dos IDs guardados (na terminologia da edição do personagem — ADR-003). */
export function raceLabel(edition: Edition, raceId: string, subraceId: string | null): string {
  const race = SRD[edition].races.find((r) => r.id === raceId);
  if (!race) return raceId;
  const sub = race.subraces.find((s) => s.id === subraceId);
  // Sub-raças de 2014 já incluem o nome da raça ("Anão da Colina"); linhagens de 2024 não ("Drow").
  if (!sub) return race.name.pt;
  return edition === "2014" ? sub.name.pt : `${race.name.pt} (${sub.name.pt})`;
}

export function className(edition: Edition, classId: string): string {
  return SRD[edition].classes.find((c) => c.id === classId)?.name.pt ?? classId;
}

export function classesLabel(c: CharacterSummary): string {
  return c.summary.classes.map((k) => `${className(c.edition, k.classId)} ${k.level}`).join(" / ");
}

/** Opções do filtro de classe: mesmo ID nas duas edições; mostra os dois nomes quando diferem. */
export function classFilterOptions(): Array<{ id: string; label: string }> {
  return SRD["2024"].classes
    .map((c2024) => {
      const n2014 = className("2014", c2024.id);
      const label = n2014 === c2024.name.pt ? n2014 : `${n2014} / ${c2024.name.pt}`;
      return { id: c2024.id, label };
    })
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
}

/** Rótulo de uma proficiência com armas (categoria, categoria com propriedade ou arma específica). */
export function weaponLabel(w: WeaponProficiency, pack: ContentPack): string {
  if (w.type === "category") return w.category === "simple" ? "Armas simples" : "Armas marciais";
  if (w.type === "category-with-property") {
    return `Armas marciais com ${w.anyOfProperties.map((p) => (p === "finesse" ? "Acuidade" : "Leve")).join(" ou ")}`;
  }
  return pack.proficiencies.find((p) => p.id === w.id)?.name.pt ?? w.id;
}
