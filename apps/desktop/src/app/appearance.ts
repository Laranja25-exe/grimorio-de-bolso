import { useCallback, useEffect, useState } from "react";
import type { Storage } from "../data/storage";
import { applyAppearance, DEFAULT_APPEARANCE, parseAppearance, type Appearance } from "../themes/themes";

export const APPEARANCE_PREF = "appearance";
const LAST_KEY = "dndc.appearance";

const systemDark = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)").matches
    : false;

/** Último tema usado neste computador, só para a primeira tela (antes de abrir um perfil). */
function lastUsed(): Appearance {
  try {
    return parseAppearance(JSON.parse(localStorage.getItem(LAST_KEY) ?? "null"));
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

/**
 * Aparência do perfil aberto (M23). Carrega a preferência do perfil, aplica no documento,
 * acompanha o modo do sistema no "Automático" e grava cada mudança.
 */
export function useAppearance(storage: Storage, profileId: string | null, highContrast = false) {
  const [appearance, setAppearance] = useState<Appearance>(lastUsed);
  const [dark, setDark] = useState(systemDark);

  useEffect(() => {
    if (!profileId) return;
    let alive = true;
    storage
      .getPreference(profileId, APPEARANCE_PREF)
      .then((raw) => alive && setAppearance(parseAppearance(raw)))
      .catch(() => alive && setAppearance(DEFAULT_APPEARANCE));
    return () => {
      alive = false;
    };
  }, [storage, profileId]);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = (e: MediaQueryListEvent) => setDark(e.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);

  useEffect(() => {
    applyAppearance(appearance, dark, document.documentElement, highContrast);
    try {
      localStorage.setItem(LAST_KEY, JSON.stringify(appearance));
    } catch {
      /* sem armazenamento do navegador: só a primeira tela fica no padrão */
    }
  }, [appearance, dark, highContrast]);

  const update = useCallback(
    async (next: Appearance) => {
      setAppearance(next);
      if (profileId) await storage.setPreference(profileId, APPEARANCE_PREF, next);
    },
    [storage, profileId],
  );

  return { appearance, systemDark: dark, update };
}
