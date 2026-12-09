import { useCallback, useEffect, useId, useState } from "react";
import { errorMessage, useServices } from "../../app/services";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import type { AutoBackupSettings, BackupEntry, Profile } from "../../data/storage";
import { backupsText as t } from "../../i18n/pt-BR/backups";

type Status = { kind: "ok" | "error"; text: string } | null;
const INTERVALS = [6, 24, 72, 168];
const KEEP = [5, 10, 20, 30];

/**
 * Backups do perfil (M27, prompt mestre §20): backup automático (liga/desliga, frequência,
 * quantos guardar, cópia extra), "Fazer backup agora" e o histórico com conferir e restaurar.
 */
export function BackupsScreen(props: { profile: Profile; onBack: () => void }) {
  const { storage } = useServices();
  const ids = { title: useId(), every: useId(), keep: useId(), history: useId() };
  const [settings, setSettings] = useState<AutoBackupSettings | null>(null);
  const [draft, setDraft] = useState<AutoBackupSettings | null>(null);
  const [list, setList] = useState<BackupEntry[]>([]);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [restoring, setRestoring] = useState<BackupEntry | null>(null);

  const reload = useCallback(async () => {
    const [s, l] = await Promise.all([
      storage.getAutoBackup(props.profile.id),
      storage.listBackups(props.profile.id),
    ]);
    setSettings(s);
    setDraft(s);
    setList(l);
  }, [storage, props.profile.id]);

  useEffect(() => {
    let alive = true;
    Promise.all([storage.getAutoBackup(props.profile.id), storage.listBackups(props.profile.id)])
      .then(([s, l]) => {
        if (!alive) return;
        setSettings(s);
        setDraft(s);
        setList(l);
      })
      .catch((e) => alive && setStatus({ kind: "error", text: t.failed(errorMessage(e)) }));
    return () => {
      alive = false;
    };
  }, [storage, props.profile.id]);

  const guarded = async (fn: () => Promise<void>) => {
    setBusy(true);
    setStatus(null);
    try {
      await fn();
    } catch (e) {
      setStatus({ kind: "error", text: t.failed(errorMessage(e)) });
    } finally {
      setBusy(false);
      await reload().catch(() => undefined);
    }
  };

  const dirty =
    !!settings &&
    !!draft &&
    (["enabled", "intervalHours", "keep", "extraDir"] as const).some((k) => settings[k] !== draft[k]);

  return (
    <main className="page backups" aria-labelledby={ids.title}>
      <div className="page-head">
        <h1 id={ids.title}>{t.title}</h1>
        <button type="button" className="btn" onClick={props.onBack}>
          {t.back}
        </button>
      </div>
      <p className="note">{t.intro(props.profile.name)}</p>
      <p
        className={status?.kind === "error" ? "alert" : "note"}
        role={status?.kind === "error" ? "alert" : "status"}
      >
        {status?.text ?? ""}
      </p>

      {settings && draft && (
        <section className="panel" aria-label={t.auto}>
          <h2 className="section-title">{t.auto}</h2>
          <p className="note">
            {settings.lastRunAt ? t.lastRun(t.date(settings.lastRunAt)) : t.never}
            {settings.lastExtraAt ? ` ${t.lastExtra(t.date(settings.lastExtraAt))}` : ""}
          </p>
          {settings.lastError && (
            <p className="alert" role="alert">
              {t.problem(settings.lastError)}
            </p>
          )}
          <label className="check">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
            />{" "}
            {t.enabled}
          </label>
          <div className="backup-fields">
            <div className="field">
              <label htmlFor={ids.every}>{t.every}</label>
              <select
                id={ids.every}
                className="input"
                value={draft.intervalHours}
                disabled={!draft.enabled}
                onChange={(e) => setDraft({ ...draft, intervalHours: Number(e.target.value) })}
              >
                {[...new Set([...INTERVALS, draft.intervalHours])].map((h) => (
                  <option key={h} value={h}>
                    {t.intervals[h] ?? `A cada ${h} horas`}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor={ids.keep}>{t.keep}</label>
              <select
                id={ids.keep}
                className="input"
                value={draft.keep}
                onChange={(e) => setDraft({ ...draft, keep: Number(e.target.value) })}
              >
                {[...new Set([...KEEP, draft.keep])].map((n) => (
                  <option key={n} value={n}>
                    {t.keepOption(n)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="note">{t.howItWorks}</p>
          <h3 className="mini-title">{t.extra}</h3>
          <p className="note">{draft.extraDir ?? t.extraNone}</p>
          <div className="book-actions">
            <button
              type="button"
              className="btn btn-small"
              onClick={() =>
                void storage
                  .pickFolder(t.extra)
                  .then((dir) => dir && setDraft((d) => (d ? { ...d, extraDir: dir } : d)))
                  .catch((e) => setStatus({ kind: "error", text: t.failed(errorMessage(e)) }))
              }
            >
              {t.extraChoose}
            </button>
            {draft.extraDir && (
              <button
                type="button"
                className="btn btn-small btn-quiet"
                onClick={() => setDraft({ ...draft, extraDir: null })}
              >
                {t.extraRemove}
              </button>
            )}
          </div>
          <p className="note">{t.extraHint}</p>
          <div className="book-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!dirty || busy}
              onClick={() =>
                void guarded(async () => {
                  const { enabled, intervalHours, keep, extraDir } = draft;
                  await storage.setAutoBackup(props.profile.id, { enabled, intervalHours, keep, extraDir });
                  setStatus({ kind: "ok", text: t.saved });
                })
              }
            >
              {t.save}
            </button>
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={() =>
                void guarded(async () => {
                  setStatus({ kind: "ok", text: t.working });
                  const r = await storage.backupNow(props.profile.id);
                  setStatus(
                    r.extraError
                      ? {
                          kind: "error",
                          text: `${t.done(r.local?.characterCount ?? 0, false)} ${t.problem(r.extraError)}`,
                        }
                      : { kind: "ok", text: t.done(r.local?.characterCount ?? 0, !!r.extra) },
                  );
                })
              }
            >
              {t.now}
            </button>
          </div>
        </section>
      )}

      <section aria-labelledby={ids.history}>
        <h2 id={ids.history} className="section-title">
          {t.history}
        </h2>
        {list.length === 0 ? (
          <p className="empty">{t.historyEmpty}</p>
        ) : (
          <ul className="backup-list">
            {list.map((b) => {
              const when = t.date(b.createdAt);
              return (
                <li key={b.folder} className="backup-item">
                  <div>
                    <strong>{when}</strong> · {t.where[b.location]} · {t.kind(b.auto)} ·{" "}
                    {t.characters(b.characterCount)}
                    <p className="note backup-folder">{b.folder}</p>
                  </div>
                  <div className="book-actions">
                    <button
                      type="button"
                      className="btn btn-small"
                      aria-label={t.verifyLabel(when)}
                      disabled={busy}
                      onClick={() =>
                        void guarded(async () => {
                          await storage.verifyBackup(b.folder);
                          setStatus({ kind: "ok", text: t.verified(when) });
                        })
                      }
                    >
                      {t.verify}
                    </button>
                    <button
                      type="button"
                      className="btn btn-small"
                      aria-label={t.restoreLabel(when)}
                      disabled={busy}
                      onClick={() => setRestoring(b)}
                    >
                      {t.restore}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={restoring !== null}
        onOpenChange={(open) => !open && setRestoring(null)}
        title={restoring ? t.restoreTitle(t.date(restoring.createdAt)) : ""}
        description={t.restoreBody}
        confirmLabel={t.restore}
        onConfirm={() => {
          const b = restoring;
          setRestoring(null);
          if (!b) return;
          void guarded(async () => {
            const p = await storage.restoreBackup(b.folder);
            setStatus({ kind: "ok", text: t.restored(p.name) });
          });
        }}
      />
    </main>
  );
}
