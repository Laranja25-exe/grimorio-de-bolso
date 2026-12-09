import { useEffect, useId, useState } from "react";
import { errorMessage, useServices } from "../../app/services";
import type { Profile, ProtectionStatus } from "../../data/storage";
import { protectionText as t } from "../../i18n/pt-BR/protection";
import { emptySecret, SecretFields, SecretInput, secretProblem, type SecretDraft } from "./SecretFields";

/** Perfil protegido e trancado (M32): senha/PIN, ou o código de recuperação + um segredo novo. */
export function UnlockScreen(props: {
  profile: Profile;
  status: ProtectionStatus;
  notice?: string | null;
  onUnlocked: () => void;
  onCancel: () => void;
}) {
  const { storage } = useServices();
  const title = useId();
  const [mode, setMode] = useState<"secret" | "recover">("secret");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [fresh, setFresh] = useState<SecretDraft>(emptySecret(props.status.kind ?? "pin"));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [waitUntil, setWaitUntil] = useState<number | null>(props.status.waitUntil);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (waitUntil === null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [waitUntil]);
  const waiting = waitUntil !== null && waitUntil > now ? Math.ceil((waitUntil - now) / 1000) : 0;

  const attempt = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      props.onUnlocked();
    } catch (e) {
      setError(errorMessage(e));
      setSecret("");
      const st = await storage.protectionStatus(props.profile.id).catch(() => null);
      setWaitUntil(st?.waitUntil ?? null);
      setNow(Date.now());
    } finally {
      setBusy(false);
    }
  };

  const freshProblem = secretProblem(fresh);
  return (
    <main className="page unlock" aria-labelledby={title}>
      <h1 id={title}>{t.unlockTitle(props.profile.name)}</h1>
      {props.notice && (
        <p className="note" role="status">
          {props.notice}
        </p>
      )}
      <p className="note">{t.unlockIntro}</p>
      <p className="alert" role="alert" hidden={!error && !waiting}>
        {waiting ? t.wait(waiting) : error}
      </p>

      {mode === "secret" ? (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            if (secret) void attempt(() => storage.unlockProfile(props.profile.id, secret));
          }}
        >
          <SecretInput
            kind={props.status.kind}
            label={props.status.kind ? t.secret(props.status.kind) : t.current}
            value={secret}
            onChange={setSecret}
            autoFocus
            autoComplete="current-password"
          />
          <div className="book-actions">
            <button type="submit" className="btn btn-primary" disabled={busy || !secret || waiting > 0}>
              {busy ? t.unlocking : t.unlock}
            </button>
            <button type="button" className="btn" onClick={props.onCancel}>
              {t.cancel}
            </button>
          </div>
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => {
              setMode("recover");
              setError(null);
            }}
          >
            {t.forgot}
          </button>
          {props.status.tiedToWindows && <p className="note">{t.tiedToWindows}</p>}
        </form>
      ) : (
        <form
          className="panel"
          aria-label={t.recoverTitle}
          onSubmit={(e) => {
            e.preventDefault();
            if (!freshProblem && code)
              void attempt(() => storage.recoverProfile(props.profile.id, code, fresh.kind, fresh.secret));
          }}
        >
          <h2 className="section-title">{t.recoverTitle}</h2>
          <p className="note">{t.recoverIntro}</p>
          <CodeInput value={code} onChange={setCode} />
          <SecretFields value={fresh} onChange={setFresh} />
          {fresh.confirm && freshProblem && <p className="note">{freshProblem}</p>}
          <div className="book-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy || !code || !!freshProblem || waiting > 0}
            >
              {busy ? t.unlocking : t.recover}
            </button>
            <button type="button" className="btn" onClick={() => setMode("secret")}>
              {t.backToSecret}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}

function CodeInput(props: { value: string; onChange: (v: string) => void }) {
  const id = useId();
  const help = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{t.code}</label>
      <input
        id={id}
        className="input"
        autoComplete="off"
        spellCheck={false}
        autoCapitalize="characters"
        maxLength={40}
        aria-describedby={help}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
      <p id={help} className="note">
        {t.codeHelp}
      </p>
    </div>
  );
}
