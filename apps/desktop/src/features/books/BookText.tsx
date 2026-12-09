import { useEffect, useId, useState } from "react";
import { errorMessage, useServices } from "../../app/services";
import type { BookLink, LinkKind } from "../../data/storage";
import { bookTextStrings as t } from "../../i18n/pt-BR/books";

type Divergence = { fact: string; book: string; app: string };

/**
 * "Texto do livro" dentro da ficha (M26): o trecho do livro do jogador ligado a esta magia,
 * talento ou característica, com a página e o estado (extraído → revisado → validado).
 * Só leitura: nunca muda as regras que o app aplica. Carrega quando o jogador abre.
 */
export function BookText(props: {
  edition: "2014" | "2024";
  kind: LinkKind;
  entityKey: string;
  name: string;
  divergences?: (text: string) => Divergence[];
  /** Ficha: já mostra o começo do texto (sem botão para abrir); sem texto no livro, não mostra nada. */
  preview?: boolean;
}) {
  const { storage } = useServices();
  const regionId = useId();
  const editId = useId();
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState<BookLink | null | undefined>(undefined);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLink(await storage.findBookLink(props.edition, props.kind, props.entityKey));
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const save = async (text: string, status: BookLink["status"]) => {
    if (!link) return;
    try {
      await storage.updateBookLink(link.bookId, link.kind, link.key, text, status);
      setLink({ ...link, text, status });
      setEditing(null);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  useEffect(() => {
    if (!props.preview) return;
    let live = true;
    storage
      .findBookLink(props.edition, props.kind, props.entityKey)
      .then((l) => live && setLink(l))
      .catch((e: unknown) => live && setError(errorMessage(e)));
    return () => {
      live = false;
    };
  }, [props.preview, storage, props.edition, props.kind, props.entityKey]);

  const divergences = link && props.divergences ? props.divergences(link.text) : [];
  if (props.preview && !open) {
    if (!link) return null;
    return (
      <div className="book-text book-text-preview">
        <p className="book-text-clip" lang="pt-BR">
          {link.text}
        </p>
        <button
          type="button"
          className="btn btn-small btn-quiet book-text-more"
          aria-expanded={false}
          aria-controls={regionId}
          aria-label={t.show(props.name)}
          onClick={() => setOpen(true)}
        >
          {t.readAll}
        </button>
      </div>
    );
  }
  return (
    <div className="book-text">
      <button
        type="button"
        className="btn btn-small btn-quiet"
        aria-expanded={open}
        aria-controls={regionId}
        onClick={() => {
          setOpen(!open);
          if (!open && link === undefined) void load();
        }}
      >
        {open ? t.hide(props.name) : t.show(props.name)}
      </button>
      {open && (
        <div id={regionId} className="book-text-body">
          {error && (
            <p role="alert" className="alert">
              {t.failed(error)}
            </p>
          )}
          {link === undefined && !error && <p className="note">{t.loading}</p>}
          {link === null && <p className="note">{t.none(props.edition)}</p>}
          {link && (
            <>
              <p className="note">
                {t.where(link.bookTitle, link.label ?? String(link.page))} ·{" "}
                <span className="tag" data-status={link.status}>
                  {t.status[link.status]}
                </span>
              </p>
              {link.status === "extracted" && <p className="note">{t.unreviewed}</p>}
              {divergences.length > 0 && (
                <div role="alert" className="alert">
                  <p>{t.divergent}</p>
                  <ul>
                    {divergences.map((d) => (
                      <li key={d.fact}>{t.divergence(d.fact, d.book, d.app)}</li>
                    ))}
                  </ul>
                </div>
              )}
              {editing === null ? (
                <div className="page-text" lang="pt-BR" tabIndex={0} aria-label={t.textOf(props.name)}>
                  {link.text}
                </div>
              ) : (
                <div className="field">
                  <label htmlFor={editId}>{t.editLabel}</label>
                  <textarea
                    id={editId}
                    className="input"
                    rows={12}
                    value={editing}
                    onChange={(e) => setEditing(e.target.value)}
                  />
                </div>
              )}
              <div className="book-actions">
                {editing === null ? (
                  <>
                    <button type="button" className="btn btn-small" onClick={() => setEditing(link.text)}>
                      {t.edit}
                    </button>
                    {link.status === "extracted" && (
                      <button
                        type="button"
                        className="btn btn-small"
                        onClick={() => void save(link.text, "reviewed")}
                      >
                        {t.markReviewed}
                      </button>
                    )}
                    {link.status !== "validated" && (
                      <button
                        type="button"
                        className="btn btn-small"
                        onClick={() => void save(link.text, "validated")}
                      >
                        {t.validate}
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button type="button" className="btn btn-small" onClick={() => setEditing(null)}>
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      className="btn btn-small btn-primary"
                      disabled={!editing.trim()}
                      onClick={() => void save(editing, "reviewed")}
                    >
                      {t.saveEdit}
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
