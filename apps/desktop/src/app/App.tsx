import type { Rng } from "@dnd/rules-engine";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { useEffect, useMemo, useRef, useState } from "react";
import { MemoryStorage } from "../data/memory-storage";
import type { Profile, ProtectionStatus, Storage } from "../data/storage";
import { TauriStorage } from "../data/tauri-storage";
import { LibraryScreen } from "../features/library/LibraryScreen";
import { ProfilesScreen } from "../features/profiles/ProfilesScreen";
import { CreationWizard } from "../features/creation/CreationWizard";
import { SheetScreen } from "../features/sheet/SheetScreen";
import { LevelUpScreen } from "../features/progression/LevelUpScreen";
import { common, profilesText } from "../i18n/pt-BR/common";
import { ServicesProvider } from "./services";
import { useAppearance } from "./appearance";
import { SheetLayoutContext, SheetPackContext } from "./layout";
import { SheetPrefsContext, useSheetPrefsStore } from "./sheetPrefs";
import { sheetLayoutOf, sheetPackOf } from "../themes/themes";
import { AppearanceScreen } from "../features/appearance/AppearanceScreen";
import { appearanceText } from "../i18n/pt-BR/appearance";
import { booksText } from "../i18n/pt-BR/books";
import { BooksScreen } from "../features/books/BooksScreen";
import { BackupsScreen } from "../features/backups/BackupsScreen";
import { backupsText } from "../i18n/pt-BR/backups";
import { MainScreenActive, ShortcutsProvider, useAccessibility, useShortcut } from "./accessibility";
import { ariaKeys, type ShortcutAction } from "./accessibility-model";
import { AccessibilityScreen } from "../features/accessibility/AccessibilityScreen";
import { accessibilityText } from "../i18n/pt-BR/accessibility";
import { SystemScreen } from "../features/diagnostics/SystemScreen";
import { systemText } from "../i18n/pt-BR/system";
import { protectionText } from "../i18n/pt-BR/protection";
import { UnlockScreen } from "../features/protection/UnlockScreen";
import { AUTO_LOCK_DEFAULT, AUTO_LOCK_KEY, ProtectionScreen } from "../features/protection/ProtectionScreen";

type Overlay = "appearance" | "books" | "backups" | "accessibility" | "system" | "protection";

interface AppInfo {
  storageOk: boolean;
  storageError: string | null;
}

type Boot = { kind: "loading" } | { kind: "ready" } | { kind: "error"; message: string };

/** No app: SQLite via Tauri. No navegador (desenvolvimento): armazenamento em memória, sem persistência. */
export function App({ storage: injected, rng }: { storage?: Storage; rng?: Rng }) {
  const tauri = isTauri();
  const storage = useMemo(
    () => injected ?? (tauri ? new TauriStorage() : new MemoryStorage()),
    [injected, tauri],
  );
  const demo = import.meta.env.DEV && !tauri && !injected && location.search.includes("demo");
  const [boot, setBoot] = useState<Boot>(() =>
    (tauri && !injected) || demo ? { kind: "loading" } : { kind: "ready" },
  );
  useEffect(() => {
    if (!demo) return;
    void import("../dev/demo")
      .then((m) => m.seedDemo(storage as MemoryStorage))
      .then(() => setBoot({ kind: "ready" }));
  }, [demo, storage]);
  const [profile, setProfile] = useState<Profile | null>(null);
  // Proteção (M32): o perfil trancado espera na tela de destrancar; só depois vira o perfil ativo.
  const [gate, setGate] = useState<{
    profile: Profile;
    status: ProtectionStatus;
    notice: string | null;
  } | null>(null);
  const [prot, setProt] = useState<ProtectionStatus | null>(null);
  const [autoLock, setAutoLock] = useState(AUTO_LOCK_DEFAULT);
  // Aparência e Livros ficam por cima: a tela de baixo continua montada (nada se perde, nem um rascunho).
  const [overlay, setOverlay] = useState<null | Overlay>(null);
  const toggle = (o: Overlay) => setOverlay(overlay === o ? null : o);
  const access = useAccessibility(storage, profile?.id ?? null);
  const look = useAppearance(storage, profile?.id ?? null, access.accessibility.highContrast);
  const sheetPrefs = useSheetPrefsStore(storage, profile?.id ?? null);
  const keys = access.accessibility.shortcuts;
  const ready = boot.kind === "ready";
  // Medição de desempenho (M31): avisa o Rust quando a primeira tela foi pintada. Fora do modo de
  // medição do CI o comando não faz nada.
  useEffect(() => {
    if (!tauri || injected || !ready) return;
    requestAnimationFrame(() =>
      requestAnimationFrame(
        () => void invoke("perf_ready", { frontendMs: performance.now() }).catch(() => undefined),
      ),
    );
  }, [tauri, injected, ready]);
  const [updatedFrom, setUpdatedFrom] = useState<{ from: string; to: string } | null>(null);
  useEffect(() => {
    if (!ready) return;
    storage
      .appInfo()
      .then((i) => i.previousVersion && setUpdatedFrom({ from: i.previousVersion, to: i.version }))
      .catch(() => undefined);
  }, [ready, storage]);
  // Erros inesperados da interface vão para os registros (M30), sem dados da ficha.
  useEffect(() => {
    const onError = (e: ErrorEvent) => void storage.log("error", `${e.message} (${e.filename}:${e.lineno})`);
    const onRejection = (e: PromiseRejectionEvent) =>
      void storage.log(
        "error",
        `promessa rejeitada: ${e.reason instanceof Error ? e.reason.message : String(e.reason)}`,
      );
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, [storage]);
  const [screen, setScreen] = useState<
    | { kind: "library"; flash: string | null }
    | { kind: "create" }
    | { kind: "sheet"; characterId: string; flash?: string | null }
    | { kind: "levelup"; characterId: string; targetLevel: number | null; step: number }
  >({
    kind: "library",
    flash: null,
  });

  const enterProfile = (p: Profile, status: ProtectionStatus | null) => {
    setGate(null);
    setProt(status);
    setProfile(p);
    setScreen({ kind: "library", flash: null });
  };
  const openProfile = async (p: Profile) => {
    const status = await storage.protectionStatus(p.id).catch(() => null);
    if (status?.locked) setGate({ profile: p, status, notice: null });
    else enterProfile(p, status);
  };
  const lockNow = async (notice: string | null) => {
    if (!profile) return;
    const p = profile;
    await storage.lockProfile(p.id).catch(() => undefined);
    const status = await storage.protectionStatus(p.id).catch(() => null);
    setOverlay(null);
    setProfile(null);
    setProt(null);
    if (status) setGate({ profile: p, status, notice });
  };
  const leaveProfile = async () => {
    if (profile && prot?.protected) await storage.lockProfile(profile.id).catch(() => undefined);
    setOverlay(null);
    setProfile(null);
    setProt(null);
  };
  // Tempo para trancar sozinho (preferência do perfil; padrão 15 min).
  useEffect(() => {
    if (!profile || !prot?.protected) return;
    let alive = true;
    storage
      .getPreference(profile.id, AUTO_LOCK_KEY)
      .then((v) => alive && setAutoLock(typeof v === "number" ? v : AUTO_LOCK_DEFAULT))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [storage, profile, prot?.protected]);
  // Tranca depois de `autoLock` minutos sem tecla, clique, toque ou rolagem.
  const lockRef = useRef(lockNow);
  useEffect(() => {
    lockRef.current = lockNow;
  });
  useEffect(() => {
    if (!profile || !prot?.protected || autoLock <= 0) return;
    let last = Date.now();
    const touch = () => {
      last = Date.now();
    };
    const events = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const;
    for (const e of events) window.addEventListener(e, touch, { passive: true });
    const timer = setInterval(() => {
      if (Date.now() - last >= autoLock * 60_000) void lockRef.current(protectionText.lockedNotice);
    }, 5_000);
    return () => {
      for (const e of events) window.removeEventListener(e, touch);
      clearInterval(timer);
    };
  }, [profile, prot?.protected, autoLock]);

  useEffect(() => {
    if (!tauri || injected) return;
    invoke<AppInfo>("app_info")
      .then((info) =>
        setBoot(info.storageOk ? { kind: "ready" } : { kind: "error", message: info.storageError ?? "" }),
      )
      .catch((e: unknown) => setBoot({ kind: "error", message: String(e) }));
  }, [tauri, injected]);

  return (
    <ServicesProvider storage={storage} rng={rng}>
      <ShortcutsProvider shortcuts={keys}>
        <GlobalShortcuts
          toggle={toggle}
          ready={ready}
          hasProfile={profile !== null}
          booted={boot.kind !== "loading"}
        />
        <div className="app-frame">
          <a className="skip-link" href="#conteudo">
            {accessibilityText.skip}
          </a>
          <header className="topbar">
            <span className="brand">{common.appName}</span>
            {ready && (
              <OverlayButton id="books" action="open.books" overlay={overlay} toggle={toggle} keys={keys}>
                {booksText.open}
              </OverlayButton>
            )}
            {profile && (
              <>
                <span>{profile.name}</span>
                <OverlayButton
                  id="backups"
                  action="open.backups"
                  overlay={overlay}
                  toggle={toggle}
                  keys={keys}
                >
                  {backupsText.open}
                </OverlayButton>
                <OverlayButton
                  id="appearance"
                  action="open.appearance"
                  overlay={overlay}
                  toggle={toggle}
                  keys={keys}
                >
                  {appearanceText.open}
                </OverlayButton>
                <OverlayButton
                  id="accessibility"
                  action="open.accessibility"
                  overlay={overlay}
                  toggle={toggle}
                  keys={keys}
                >
                  {accessibilityText.open}
                </OverlayButton>
                {prot && (
                  <button
                    className="btn"
                    aria-pressed={overlay === "protection"}
                    onClick={() => toggle("protection")}
                  >
                    {protectionText.open}
                  </button>
                )}
                {prot?.protected && (
                  <button className="btn" title={protectionText.lockHelp} onClick={() => void lockNow(null)}>
                    {protectionText.lock}
                  </button>
                )}
                <button className="btn" onClick={() => void leaveProfile()}>
                  {profilesText.switchProfile}
                </button>
              </>
            )}
            {boot.kind !== "loading" && (
              <OverlayButton id="system" action="open.system" overlay={overlay} toggle={toggle} keys={keys}>
                {systemText.open}
              </OverlayButton>
            )}
          </header>
          <div id="conteudo" tabIndex={-1}>
            {!tauri && !injected && <p className="note page">{common.browserPreview}</p>}
            {boot.kind === "error" && overlay === null && (
              <main className="page">
                <div role="alert" className="alert">
                  <strong>{common.storageError}.</strong> {boot.message}
                </div>
                <p className="note">{common.storageErrorHelp}</p>
              </main>
            )}
            {boot.kind === "ready" && overlay === "books" && <BooksScreen onBack={() => setOverlay(null)} />}
            {boot.kind === "ready" && profile && overlay === "backups" && (
              <BackupsScreen profile={profile} onBack={() => setOverlay(null)} />
            )}
            {boot.kind === "ready" && profile && prot && overlay === "protection" && (
              <ProtectionScreen
                profile={profile}
                status={prot}
                autoLock={autoLock}
                onAutoLock={setAutoLock}
                onStatus={setProt}
                onBack={() => setOverlay(null)}
              />
            )}
            {boot.kind === "ready" && profile && overlay === "appearance" && (
              <AppearanceScreen
                appearance={look.appearance}
                systemDark={look.systemDark}
                highContrast={access.accessibility.highContrast}
                onChange={look.update}
                sheetPrefs={sheetPrefs}
                onBack={() => setOverlay(null)}
              />
            )}
            {updatedFrom && (
              <p className="note page update-note" role="status">
                {systemText.updated(updatedFrom.from, updatedFrom.to)}{" "}
                <button type="button" className="btn btn-small" onClick={() => setUpdatedFrom(null)}>
                  {systemText.dismiss}
                </button>
              </p>
            )}
            {boot.kind !== "loading" && overlay === "system" && (
              <SystemScreen onBack={() => setOverlay(null)} />
            )}
            {boot.kind === "ready" && profile && overlay === "accessibility" && (
              <AccessibilityScreen
                accessibility={access.accessibility}
                onChange={access.update}
                onBack={() => setOverlay(null)}
              />
            )}
            <MainScreenActive.Provider value={overlay === null}>
              <div hidden={overlay !== null}>
                {boot.kind === "ready" && !profile && gate && (
                  <UnlockScreen
                    key={gate.profile.id}
                    profile={gate.profile}
                    status={gate.status}
                    notice={gate.notice}
                    onUnlocked={() =>
                      void storage
                        .protectionStatus(gate.profile.id)
                        .then((st) => enterProfile(gate.profile, st))
                        .catch(() => enterProfile(gate.profile, null))
                    }
                    onCancel={() => setGate(null)}
                  />
                )}
                {boot.kind === "ready" && !profile && !gate && (
                  <ProfilesScreen onOpen={(p) => void openProfile(p)} />
                )}
                {boot.kind === "ready" && profile && screen.kind === "library" && (
                  <LibraryScreen
                    key={`${profile.id}-${screen.flash ?? ""}`}
                    profile={profile}
                    flash={screen.flash}
                    onCreate={() => setScreen({ kind: "create" })}
                    onOpen={(characterId) => setScreen({ kind: "sheet", characterId })}
                  />
                )}
                {boot.kind === "ready" && profile && screen.kind === "create" && (
                  <CreationWizard
                    profile={profile}
                    onDone={(flash, levelUp) =>
                      setScreen(
                        levelUp
                          ? {
                              kind: "levelup",
                              characterId: levelUp.characterId,
                              targetLevel: levelUp.targetLevel,
                              step: 0,
                            }
                          : { kind: "library", flash },
                      )
                    }
                  />
                )}
                {boot.kind === "ready" && profile && screen.kind === "sheet" && (
                  <SheetLayoutContext.Provider value={sheetLayoutOf(look.appearance.style)}>
                    <SheetPackContext.Provider value={sheetPackOf(look.appearance.style)}>
                      <SheetPrefsContext.Provider value={sheetPrefs.prefs}>
                        <SheetScreen
                          key={screen.characterId}
                          profile={profile}
                          characterId={screen.characterId}
                          flash={screen.flash ?? null}
                          onBack={() => setScreen({ kind: "library", flash: null })}
                          onLevelUp={() =>
                            setScreen({
                              kind: "levelup",
                              characterId: screen.characterId,
                              targetLevel: null,
                              step: 0,
                            })
                          }
                        />
                      </SheetPrefsContext.Provider>
                    </SheetPackContext.Provider>
                  </SheetLayoutContext.Provider>
                )}
                {boot.kind === "ready" && profile && screen.kind === "levelup" && (
                  <LevelUpScreen
                    key={`${screen.characterId}-${screen.step}`}
                    profile={profile}
                    characterId={screen.characterId}
                    targetLevel={screen.targetLevel}
                    onCancel={() => setScreen({ kind: "sheet", characterId: screen.characterId })}
                    onDone={(flash, next) =>
                      setScreen(
                        next
                          ? { kind: "levelup", ...next, step: screen.step + 1 }
                          : { kind: "sheet", characterId: screen.characterId, flash },
                      )
                    }
                  />
                )}
              </div>
            </MainScreenActive.Provider>
          </div>
        </div>
      </ShortcutsProvider>
    </ServicesProvider>
  );
}

/** Botão da barra do topo que abre uma tela por cima; mostra o atalho na dica e ao leitor de tela. */
function OverlayButton(props: {
  id: Overlay;
  action: ShortcutAction;
  overlay: Overlay | null;
  toggle: (o: Overlay) => void;
  keys: Record<ShortcutAction, string | null>;
  children: string;
}) {
  const combo = props.keys[props.action];
  return (
    <button
      className="btn"
      aria-pressed={props.overlay === props.id}
      aria-keyshortcuts={ariaKeys(combo)}
      title={combo ? `${props.children} (${combo})` : undefined}
      onClick={() => props.toggle(props.id)}
    >
      {props.children}
    </button>
  );
}

/** Atalhos que valem em qualquer tela (M29). */
function GlobalShortcuts(props: {
  toggle: (o: Overlay) => void;
  ready: boolean;
  hasProfile: boolean;
  booted: boolean;
}) {
  useShortcut("open.system", () => props.toggle("system"), props.booted);
  useShortcut("open.books", () => props.toggle("books"), props.ready);
  useShortcut("open.backups", () => props.toggle("backups"), props.hasProfile);
  useShortcut("open.appearance", () => props.toggle("appearance"), props.hasProfile);
  useShortcut("open.accessibility", () => props.toggle("accessibility"), props.hasProfile);
  return null;
}
