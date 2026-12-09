import { useId, useState } from "react";
import { errorMessage, useServices } from "../../app/services";
import type { Profile, ProtectionStatus } from "../../data/storage";
import { protectionText as t } from "../../i18n/pt-BR/protection";
import { emptySecret, SecretFields, SecretInput, secretProblem, type SecretDraft } from "./SecretFields";

export const AUTO_LOCK_KEY = "protection.auto-lock-minutes";
export const AUTO_LOCK_DEFAULT = 15;
const AUTO_LOCK_OPTIONS = [5, 15, 30, 60, 0];

type Status = { kind: "ok" | "error"; text: string } | null;

/**
 * Proteção dos dados do perfil (M32, prompt mestre §19): ligar com senha ou PIN, mostrar o código
 * de recuperação uma única vez, trancar sozinho, trocar o segredo, gerar código novo, desligar.
 */
export function ProtectionScreen(props: {
  profile: Profile;
  status: ProtectionStatus;
  autoLock: number;
  onAutoLock: (minutes: number) => void;
  onStatus: (s: ProtectionStatus) => void;
  onBack: () => void;
}) {
  const { storage } = useServices();
  const ids = { title: useId(), autoLock: useId() };
  const pid = props.profile.id;
  const [draft, setDraft] = useState<SecretDraft>(emptySecret());
  const [understood, setUnderstood] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [kept, setKept] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [current, setCurrent] = useState({ change: "", code: "", disable: "" });
  const [next, setNext] = useState<SecretDraft>(emptySecret(props.status.kind ?? "pin"));

  const refresh = async () => props.onStatus(await storage.protectionStatus(pid));
  const run = async (fn: () => Promise<string | void>) => {
    setBusy(true);
    setStatus(null);
    try {
      const text = await fn();
      if (text) setStatus({ kind: "ok", text });
    } catch (e) {
      setStatus({ kind: "error", text: t.failed(errorMessage(e)) });
    } finally {
      setBusy(false);
      await refresh().catch(() => undefined);
    }
  };

  const message = (
    <p
      className={status?.kind === "error" ? "alert" : "note"}
      role={status?.kind === "error" ? "alert" : "status"}
    >
      {busy ? t.working : (status?.text ?? "")}
    </p>
  );

  // O código aparece uma vez, logo depois de ligar ou de gerar um novo.
  if (code) {
    return (
      <main className="page protection" aria-labelledby={ids.title}>
        <h1 id={ids.title}>{t.codeTitle}</h1>
        <section className="panel">
          <p>{t.codeText}</p>
          <p className="recovery-code" aria-label={t.code}>
            {code}
          </p>
          <p className="note">{t.codeWhere}</p>
          <div className="book-actions">
            <button
              type="button"
              className="btn"
              onClick={() =>
                void navigator.clipboard
                  ?.writeText(code)
                  .then(() => setStatus({ kind: "ok", text: t.copied }))
                  .catch(() => undefined)
              }
            >
              {t.copy}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() =>
                run(async () => {
                  const path = await storage.saveText(
                    t.saveFileTitle,
                    "codigo-de-recuperacao-dnd-companion.txt",
                    t.fileText(props.profile.name, code),
                  );
                  return path ? t.savedFile(path) : undefined;
                })
              }
            >
              {t.saveFile}
            </button>
          </div>
          {message}
          <label className="check">
            <input type="checkbox" checked={kept} onChange={(e) => setKept(e.target.checked)} /> {t.codeKept}
          </label>
          <div className="book-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!kept}
              onClick={() => {
                setCode(null);
                setKept(false);
                setStatus(null);
              }}
            >
              {t.done}
            </button>
          </div>
        </section>
      </main>
    );
  }

  const head = (
    <div className="page-head">
      <h1 id={ids.title}>{t.title}</h1>
      <button type="button" className="btn" onClick={props.onBack}>
        {t.back}
      </button>
    </div>
  );

  if (!props.status.protected) {
    const problem = secretProblem(draft);
    return (
      <main className="page protection" aria-labelledby={ids.title}>
        {head}
        <p className="note">{t.intro(props.profile.name)}</p>
        <p className="note">{t.booksOut}</p>
        {message}
        <form
          className="panel"
          aria-label={t.enable}
          onSubmit={(e) => {
            e.preventDefault();
            if (problem || !understood) return;
            void run(async () => {
              setCode(await storage.enableProtection(pid, draft.kind, draft.secret));
              setDraft(emptySecret());
              setUnderstood(false);
            });
          }}
        >
          <SecretFields value={draft} onChange={setDraft} />
          {draft.confirm && problem && <p className="note">{problem}</p>}
          <p className="alert">{t.warning}</p>
          <label className="check">
            <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} />{" "}
            {t.understood}
          </label>
          <div className="book-actions">
            <button type="submit" className="btn btn-primary" disabled={busy || !!problem || !understood}>
              {busy ? t.enabling : t.enable}
            </button>
          </div>
        </form>
      </main>
    );
  }

  const kind = props.status.kind ?? "pin";
  const nextProblem = secretProblem(next);
  return (
    <main className="page protection" aria-labelledby={ids.title}>
      {head}
      <p className="note">{t.on(kind)}</p>
      {props.status.tiedToWindows && <p className="note">{t.tiedToWindows}</p>}
      <p className="note">{t.backupsNote}</p>
      {message}

      <section className="panel">
        <div className="field">
          <label htmlFor={ids.autoLock}>{t.autoLock}</label>
          <select
            id={ids.autoLock}
            className="input"
            value={props.autoLock}
            onChange={(e) => {
              const minutes = Number(e.target.value);
              void run(async () => {
                await storage.setPreference(pid, AUTO_LOCK_KEY, minutes);
                props.onAutoLock(minutes);
                return t.autoLockSaved;
              });
            }}
          >
            {AUTO_LOCK_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {t.autoLockOptions[m]}
              </option>
            ))}
          </select>
        </div>
      </section>

      <form
        className="panel"
        aria-label={t.change}
        onSubmit={(e) => {
          e.preventDefault();
          if (nextProblem || !current.change) return;
          void run(async () => {
            await storage.changeSecret(pid, current.change, next.kind, next.secret);
            setCurrent({ ...current, change: "" });
            setNext(emptySecret(next.kind));
            return t.changed;
          });
        }}
      >
        <h2 className="section-title">{t.change}</h2>
        <SecretInput
          kind={kind}
          label={t.current}
          value={current.change}
          autoComplete="current-password"
          onChange={(v) => setCurrent({ ...current, change: v })}
        />
        <SecretFields value={next} onChange={setNext} legend={t.newKind} />
        {next.confirm && nextProblem && <p className="note">{nextProblem}</p>}
        <div className="book-actions">
          <button type="submit" className="btn" disabled={busy || !!nextProblem || !current.change}>
            {t.changeSave}
          </button>
        </div>
      </form>

      <form
        className="panel"
        aria-label={t.newCode}
        onSubmit={(e) => {
          e.preventDefault();
          if (!current.code) return;
          void run(async () => {
            setCode(await storage.newRecoveryCode(pid, current.code));
            setCurrent({ ...current, code: "" });
          });
        }}
      >
        <h2 className="section-title">{t.newCode}</h2>
        <p className="note">{t.newCodeHelp}</p>
        <SecretInput
          kind={kind}
          label={t.current}
          value={current.code}
          autoComplete="current-password"
          onChange={(v) => setCurrent({ ...current, code: v })}
        />
        <div className="book-actions">
          <button type="submit" className="btn" disabled={busy || !current.code}>
            {t.newCodeGo}
          </button>
        </div>
      </form>

      <form
        className="panel"
        aria-label={t.disable}
        onSubmit={(e) => {
          e.preventDefault();
          if (!current.disable) return;
          void run(async () => {
            await storage.disableProtection(pid, current.disable);
            setCurrent({ change: "", code: "", disable: "" });
            return t.disabled;
          });
        }}
      >
        <h2 className="section-title">{t.disable}</h2>
        <p className="note">{t.disableHelp}</p>
        <SecretInput
          kind={kind}
          label={t.current}
          value={current.disable}
          autoComplete="current-password"
          onChange={(v) => setCurrent({ ...current, disable: v })}
        />
        <div className="book-actions">
          <button type="submit" className="btn btn-danger" disabled={busy || !current.disable}>
            {t.disableGo}
          </button>
        </div>
      </form>
    </main>
  );
}
