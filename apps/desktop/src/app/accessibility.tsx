import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Storage } from "../data/storage";
import {
  applyAccessibility,
  comboFromEvent,
  DEFAULT_ACCESSIBILITY,
  DEFAULT_SHORTCUTS,
  parseAccessibility,
  type Accessibility,
  type ShortcutAction,
  type Shortcuts,
} from "./accessibility-model";

export const ACCESSIBILITY_PREF = "accessibility";
const LAST_KEY = "dndc.accessibility";

/** Último ajuste usado neste computador, para a tela de perfis já abrir legível. */
function lastUsed(): Accessibility {
  try {
    return parseAccessibility(JSON.parse(localStorage.getItem(LAST_KEY) ?? "null"));
  } catch {
    return DEFAULT_ACCESSIBILITY;
  }
}

/** Ajustes de acessibilidade do perfil aberto (M29): carrega, aplica no documento e grava. */
export function useAccessibility(storage: Storage, profileId: string | null) {
  const [value, setValue] = useState<Accessibility>(lastUsed);

  useEffect(() => {
    if (!profileId) return;
    let alive = true;
    storage
      .getPreference(profileId, ACCESSIBILITY_PREF)
      .then((raw) => alive && setValue(parseAccessibility(raw)))
      .catch(() => alive && setValue(DEFAULT_ACCESSIBILITY));
    return () => {
      alive = false;
    };
  }, [storage, profileId]);

  useEffect(() => {
    applyAccessibility(value);
    try {
      localStorage.setItem(LAST_KEY, JSON.stringify(value));
    } catch {
      /* sem armazenamento do navegador: a tela de perfis fica no padrão */
    }
  }, [value]);

  const update = useCallback(
    async (next: Accessibility) => {
      setValue(next);
      if (profileId) await storage.setPreference(profileId, ACCESSIBILITY_PREF, next);
    },
    [storage, profileId],
  );

  return { accessibility: value, update };
}

const ShortcutsContext = createContext<Shortcuts>(DEFAULT_SHORTCUTS);

/** Falso enquanto uma tela (Livros, Aparência…) cobre a principal: atalhos da ficha não disparam. */
export const MainScreenActive = createContext(true);

export function ShortcutsProvider(props: { shortcuts: Shortcuts; children: ReactNode }) {
  return <ShortcutsContext.Provider value={props.shortcuts}>{props.children}</ShortcutsContext.Provider>;
}

/** Combinação atual de uma ação (para mostrar a dica e preencher aria-keyshortcuts). */
export const useShortcutCombo = (action: ShortcutAction) => useContext(ShortcutsContext)[action];

/**
 * Executa `handler` quando a combinação da ação é pressionada. Quem captura uma combinação
 * nova (tela de Acessibilidade) para a propagação do evento, e o atalho não dispara.
 */
export function useShortcut(action: ShortcutAction, handler: () => void, enabled = true) {
  const combo = useShortcutCombo(action);
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => {
    if (!enabled || !combo) return;
    const on = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat) return;
      if (comboFromEvent(e) !== combo) return;
      e.preventDefault();
      ref.current();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [combo, enabled]);
}
