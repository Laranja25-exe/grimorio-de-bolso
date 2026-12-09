import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Storage } from "../data/storage";

/**
 * Organização da ficha por perfil (prompt mestre §23, B-23): ordem das abas, abas escondidas e
 * seções opcionais escondidas. Só aparência: nada disso muda cálculo ou regra.
 */
export const SHEET_TABS = ["main", "combat", "spells", "inventory", "features", "story"] as const;
export type SheetTab = (typeof SHEET_TABS)[number];

/** Seções que podem sair sem deixar buraco na ficha. */
export const SHEET_SECTIONS = ["roll", "abilities", "passives", "pending"] as const;
export type SheetSection = (typeof SHEET_SECTIONS)[number];

export interface SheetPrefs {
  order: SheetTab[];
  hiddenTabs: SheetTab[];
  hiddenSections: SheetSection[];
}

export const SHEET_PREFS = "sheet-layout";
export const DEFAULT_SHEET_PREFS: SheetPrefs = { order: [...SHEET_TABS], hiddenTabs: [], hiddenSections: [] };

const isTab = (x: unknown): x is SheetTab => SHEET_TABS.includes(x as SheetTab);
const isSection = (x: unknown): x is SheetSection => SHEET_SECTIONS.includes(x as SheetSection);

/** Lê a preferência gravada: ignora o que não reconhece, completa a ordem e nunca esconde a Principal. */
export function parseSheetPrefs(raw: unknown): SheetPrefs {
  if (!raw || typeof raw !== "object") return DEFAULT_SHEET_PREFS;
  const r = raw as Record<string, unknown>;
  const list = (x: unknown) => (Array.isArray(x) ? x : []);
  const order = [...new Set(list(r.order).filter(isTab))];
  for (const tab of SHEET_TABS) if (!order.includes(tab)) order.push(tab);
  return {
    order,
    hiddenTabs: [...new Set(list(r.hiddenTabs).filter(isTab))].filter((t) => t !== "main"),
    hiddenSections: [...new Set(list(r.hiddenSections).filter(isSection))],
  };
}

/** Abas que aparecem, na ordem escolhida. */
export const visibleTabs = (p: SheetPrefs) => p.order.filter((t) => !p.hiddenTabs.includes(t));

/** Move a aba uma posição (−1 = para cima/esquerda). */
export function moveTab(p: SheetPrefs, tab: SheetTab, delta: -1 | 1): SheetPrefs {
  const i = p.order.indexOf(tab);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= p.order.length) return p;
  const order = [...p.order];
  [order[i], order[j]] = [order[j]!, order[i]!];
  return { ...p, order };
}

export function toggleTab(p: SheetPrefs, tab: SheetTab, show: boolean): SheetPrefs {
  if (tab === "main") return p;
  const hiddenTabs = show ? p.hiddenTabs.filter((t) => t !== tab) : [...new Set([...p.hiddenTabs, tab])];
  return { ...p, hiddenTabs };
}

export function toggleSection(p: SheetPrefs, section: SheetSection, show: boolean): SheetPrefs {
  const hiddenSections = show
    ? p.hiddenSections.filter((s) => s !== section)
    : [...new Set([...p.hiddenSections, section])];
  return { ...p, hiddenSections };
}

export function useSheetPrefsStore(storage: Storage, profileId: string | null) {
  // Guardada junto com o perfil a que pertence: trocar de perfil mostra o padrão até ler a dele.
  const [loaded, setLoaded] = useState<{ profileId: string; prefs: SheetPrefs } | null>(null);
  useEffect(() => {
    if (!profileId) return;
    let alive = true;
    storage
      .getPreference(profileId, SHEET_PREFS)
      .then((raw) => alive && setLoaded({ profileId, prefs: parseSheetPrefs(raw) }))
      .catch(() => alive && setLoaded({ profileId, prefs: DEFAULT_SHEET_PREFS }));
    return () => {
      alive = false;
    };
  }, [storage, profileId]);
  const prefs = loaded && loaded.profileId === profileId ? loaded.prefs : DEFAULT_SHEET_PREFS;
  const update = useCallback(
    async (next: SheetPrefs) => {
      if (!profileId) return;
      setLoaded({ profileId, prefs: next });
      await storage.setPreference(profileId, SHEET_PREFS, next);
    },
    [storage, profileId],
  );
  return { prefs, update };
}

export const SheetPrefsContext = createContext<SheetPrefs>(DEFAULT_SHEET_PREFS);
export const useSheetPrefs = () => useContext(SheetPrefsContext);
/** A seção está à mostra? */
export const useShowSection = (s: SheetSection) => !useSheetPrefs().hiddenSections.includes(s);
