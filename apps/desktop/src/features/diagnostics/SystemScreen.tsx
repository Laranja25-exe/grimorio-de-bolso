import { useEffect, useId, useState } from "react";
import { errorMessage, useServices } from "../../app/services";
import type { AppInfo, Diagnostics, InstallerCheck } from "../../data/storage";
import { systemText as t } from "../../i18n/pt-BR/system";
import { buildReport, formatBytes } from "./report";
import { IconCredits } from "./IconCredits";
import { runSelfTest, type ModuleCheck } from "./selfTest";

type Busy = null | "check" | "install" | "diagnose" | "export" | "clean";

/** Sistema (M30): versão, atualização manual conferida, diagnóstico e registros. */
export function SystemScreen(props: { onBack: () => void }) {
  const { storage } = useServices();
  const ids = { title: useId(), update: useId(), diag: useId(), logs: useId() };
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [installer, setInstaller] = useState<{ path: string; check: InstallerCheck } | null>(null);
  const [result, setResult] = useState<{
    d: Diagnostics;
    modules: ModuleCheck[];
    names: Map<string, string>;
    orphans: { files: number; bytes: number };
  } | null>(null);
  const [debug, setDebug] = useState(false);
  const [logs, setLogs] = useState<string[] | null>(null);

  useEffect(() => {
    let alive = true;
    storage
      .appInfo()
      .then((i) => alive && setInfo(i))
      .catch(() => undefined);
    storage
      .diagnose()
      .then((d) => alive && setDebug(d.debugLogging))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [storage]);

  async function guarded(kind: Busy, work: () => Promise<void>) {
    setBusy(kind);
    setStatus(null);
    try {
      await work();
    } catch (e) {
      setStatus({ kind: "error", text: t.error(errorMessage(e)) });
      void storage.log("warn", `Sistema: ${errorMessage(e)}`);
    } finally {
      setBusy(null);
    }
  }

  const pick = () =>
    guarded("check", async () => {
      const path = await storage.pickInstaller();
      if (!path) return;
      setInstaller({ path, check: await storage.checkInstaller(path) });
    });

  const install = () =>
    guarded("install", async () => {
      if (!installer) return;
      const n = await storage.installUpdate(installer.path);
      setStatus({ kind: "ok", text: t.installed(n) });
    });

  const diagnose = () =>
    guarded("diagnose", async () => {
      const [d, profiles, orphans] = await Promise.all([
        storage.diagnose(),
        storage.listProfiles(true),
        storage.orphanPortraits(),
      ]);
      setDebug(d.debugLogging);
      setResult({
        d,
        modules: runSelfTest(),
        names: new Map(profiles.map((p) => [p.id, p.name])),
        orphans: {
          files: orphans.reduce((n, o) => n + o.files, 0),
          bytes: orphans.reduce((n, o) => n + o.bytes, 0),
        },
      });
    });

  const clean = () =>
    guarded("clean", async () => {
      const n = await storage.cleanOrphanPortraits();
      setResult((r) => r && { ...r, orphans: { files: 0, bytes: 0 } });
      setStatus({ kind: "ok", text: t.orphansCleaned(n) });
    });

  const exportReport = () =>
    guarded("export", async () => {
      const [i, d, lines] = await Promise.all([storage.appInfo(), storage.diagnose(), storage.logTail(300)]);
      const text = buildReport({
        info: i,
        diagnostics: d,
        modules: runSelfTest(),
        logs: lines,
        generatedAt: new Date(),
      });
      const day = new Date().toISOString().slice(0, 10);
      const path = await storage.saveText(t.exportTitle, `relatorio-dnd-companion-${day}.txt`, text);
      if (path) setStatus({ kind: "ok", text: t.exported(path) });
    });

  const problems = result
    ? result.modules.filter((m) => !m.ok).length +
      result.d.databases.filter(
        (db) => db.integrity !== "ok" || db.foreignKeyProblems !== 0 || db.version !== db.supportedVersion,
      ).length
    : 0;
  const c = installer?.check;

  return (
    <main className="page system" aria-labelledby={ids.title}>
      <div className="page-head">
        <h1 id={ids.title}>{t.title}</h1>
        <button type="button" className="btn" onClick={props.onBack}>
          {t.back}
        </button>
      </div>
      <div role="status" aria-live="polite">
        {status && <p className={status.kind === "ok" ? "note" : "alert"}>{status.text}</p>}
      </div>

      <section className="choice" aria-label={t.about}>
        <dl className="system-facts">
          <dt>{t.version}</dt>
          <dd>{info ? t.versionBuild(info.version, __APP_BUILD__) : "…"}</dd>
          <dt>{t.system}</dt>
          <dd>{info ? `${info.os} ${info.arch}` : "…"}</dd>
          {result && (
            <>
              <dt>{t.dataDir}</dt>
              <dd className="system-path">{result.d.dataDir}</dd>
            </>
          )}
        </dl>
      </section>

      <section className="choice" aria-labelledby={ids.update}>
        <h2 id={ids.update}>{t.update}</h2>
        <p className="note">{t.updateIntro}</p>
        <button type="button" className="btn" onClick={pick} disabled={busy !== null}>
          {busy === "check" ? t.checking : t.pickInstaller}
        </button>
        {c && (
          <div className="installer-check">
            <p>
              <strong>{c.fileName}</strong> ({formatBytes(c.sizeBytes)})
            </p>
            <p className={c.signature === "ok" ? "note" : "alert"}>
              <span aria-hidden="true">{c.signature === "ok" ? "✓ " : "✗ "}</span>
              {t.signature[c.signature]}
            </p>
            <p className={c.comparison === "older" || c.comparison === "unknown" ? "alert" : "note"}>
              {t.comparison[c.comparison](c.version ?? "?", c.currentVersion)}
            </p>
            {c.signature === "ok" && (c.comparison === "newer" || c.comparison === "same") && (
              <>
                <p className="note">{t.installHint}</p>
                <button type="button" className="btn btn-primary" onClick={install} disabled={busy !== null}>
                  {busy === "install" ? t.installing : t.install}
                </button>
              </>
            )}
          </div>
        )}
      </section>

      <section className="choice" aria-labelledby={ids.diag}>
        <h2 id={ids.diag}>{t.diagnostics}</h2>
        <p className="note">{t.diagnosticsIntro}</p>
        <button type="button" className="btn" onClick={diagnose} disabled={busy !== null}>
          {busy === "diagnose" ? t.running : t.run}
        </button>
        {result && (
          <>
            <p className={problems === 0 ? "note" : "alert"}>
              <strong>{problems === 0 ? t.allOk : t.problems(problems)}</strong>
            </p>
            <h3>{t.modules}</h3>
            <ul className="check-list">
              {result.modules.map((m) => (
                <CheckItem key={m.id} ok={m.ok} name={t.moduleNames[m.id]} detail={m.detail} />
              ))}
            </ul>
            <h3>{t.databases}</h3>
            <ul className="check-list">
              {result.d.databases.map((db, i) => {
                const ok =
                  db.integrity === "ok" && db.foreignKeyProblems === 0 && db.version === db.supportedVersion;
                const name =
                  db.kind === "profile"
                    ? t.dbProfile(result.names.get(db.profileId ?? "") ?? (db.profileId ?? "").slice(0, 8))
                    : t.dbNames[db.kind];
                const problemsText = [
                  db.integrity === "ok" ? t.integrityOk : db.integrity,
                  ...(db.foreignKeyProblems ? [t.fkProblems(db.foreignKeyProblems)] : []),
                ].join(" · ");
                return (
                  <CheckItem
                    key={`${db.kind}-${db.profileId ?? i}`}
                    ok={ok}
                    name={name}
                    detail={`${problemsText} · ${t.dbDetail(
                      `${db.version ?? "?"}/${db.supportedVersion}`,
                      db.records,
                      formatBytes(db.sizeBytes),
                    )}`}
                  />
                );
              })}
            </ul>
            <h3>{t.folders}</h3>
            <ul className="check-list">
              {result.d.folders.map((f) => (
                <li key={f.name}>
                  <strong>{t.folderNames[f.name]}</strong>: {t.folderDetail(f.files, formatBytes(f.bytes))}
                </li>
              ))}
            </ul>
            <h3>{t.orphans}</h3>
            {result.orphans.files === 0 ? (
              <p className="note">{t.orphansNone}</p>
            ) : (
              <>
                <p>{t.orphansFound(result.orphans.files, formatBytes(result.orphans.bytes))}</p>
                <button type="button" className="btn" onClick={clean} disabled={busy !== null}>
                  {t.orphansClean}
                </button>
                <p className="note">{t.orphansHint}</p>
              </>
            )}
          </>
        )}
      </section>

      <section className="choice" aria-labelledby={ids.logs}>
        <h2 id={ids.logs}>{t.logs}</h2>
        <p className="note">{t.logsIntro}</p>
        <label className="choice-option">
          <input
            type="checkbox"
            checked={debug}
            onChange={(e) => {
              const on = e.target.checked;
              void guarded(null, async () => {
                await storage.setDebugLogging(on);
                setDebug(on);
              });
            }}
          />
          <span>
            <strong>{t.debug}</strong>
            <br />
            <span className="note">{t.debugHint}</span>
          </span>
        </label>
        <div className="button-row">
          <button
            type="button"
            className="btn"
            onClick={() => void guarded(null, async () => setLogs(await storage.logTail(200)))}
          >
            {t.showLogs}
          </button>
          <button type="button" className="btn" onClick={exportReport} disabled={busy !== null}>
            {t.export}
          </button>
        </div>
        <p className="note">{t.exportHint}</p>
        {logs && (
          <pre className="log-view" tabIndex={0} aria-label={t.logsLabel}>
            {logs.length ? logs.join("\n") : t.noLogs}
          </pre>
        )}
      </section>

      <IconCredits />
    </main>
  );
}

function CheckItem(props: { ok: boolean; name: string; detail: string }) {
  return (
    <li data-ok={props.ok}>
      <span className="check-mark" aria-hidden="true">
        {props.ok ? "✓" : "✗"}
      </span>{" "}
      <strong>{props.name}</strong> — <span>{props.ok ? t.ok : t.fail}</span>: {props.detail}
    </li>
  );
}
