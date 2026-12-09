import { SRD } from "@dnd/content-srd";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { errorMessage, useServices } from "../../app/services";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import {
  toBase64,
  type Book,
  type BookPage,
  type OcrStatus,
  type SearchHit,
  type Storage,
} from "../../data/storage";
import type { DetectedTable } from "./extract";
import { booksText as t } from "../../i18n/pt-BR/books";
import { ocrPageText } from "./extract";
import { identifyBook, type BookIdentity } from "./identify";
import { findLinks, linkEntities } from "./link";
import { bookSpells, isSpellListPage } from "./content";
import { bookBackgrounds, bookFeats } from "./origins";
import { bookBeasts } from "./beasts";
import { bookRaces, bookSubclasses } from "./classes";
import { bookOptionLists } from "./options";

type Suggestion = BookIdentity;
type Status = { kind: "ok" | "error"; text: string } | null;

/**
 * Liga as magias, talentos e características da edição do livro ao texto lido (M26).
 * Os trechos revisados ou validados pelo jogador são mantidos pelo armazenamento.
 */
export async function linkBook(storage: Storage, book: Book) {
  if (!book.edition) return null;
  const pages = await storage.bookPages(book.id);
  // M33: magias do livro que não estão no SRD entram no app como "do seu livro, não revisado".
  let listPages: Array<{ number: number; text: string }> = [];
  const listNumbers =
    book.edition === "2014" ? pages.filter((p) => isSpellListPage(p.text)).map((p) => p.number) : [];
  if (listNumbers.length) {
    const { readColumns } = await import("./reader");
    listPages = await readColumns(await storage.bookBytes(book.id), listNumbers);
  }
  const srd = SRD[book.edition];
  const fromBook = bookSpells(pages, book.edition, srd, listPages);
  // Etapa 2: talentos (2024) e antecedentes; o talento de origem pode ser um talento do livro.
  const feats = bookFeats(pages, book.edition, srd);
  const backgrounds = bookBackgrounds(pages, book.edition, srd, [
    ...srd.feats,
    ...feats.map((f) => f.entity),
  ]);
  // Etapas 3 e 4: espécies/sub-raças e subclasses (com o nível de cada característica).
  const races = bookRaces(pages, book.edition, srd);
  // As tabelas de magias das subclasses podem citar magias que só existem no livro.
  const subclasses = bookSubclasses(pages, book.edition, srd, [
    ...srd.spells,
    ...fromBook.map((s) => s.spell),
  ]);
  // Invocações Místicas, Metamagia, Manobras e Disciplinas Elementais (Manobras/Disciplinas são de uma subclasse).
  const optionLists = bookOptionLists(pages, book.edition, srd, subclasses);
  // Feras (Manual dos Monstros, Guia de Volo) para a Forma Selvagem.
  const beasts = bookBeasts(pages, srd);
  await storage.saveBookContent(book.id, [
    ...fromBook.map((s) => ({ kind: "spell" as const, entityId: s.spell.id, page: s.page, data: s.spell })),
    ...feats.map((f) => ({ kind: "feat" as const, entityId: f.entity.id, page: f.page, data: f.entity })),
    ...backgrounds.map((b) => ({
      kind: "background" as const,
      entityId: b.entity.id,
      page: b.page,
      data: b.entity,
    })),
    ...races.map((r) => ({ kind: "species" as const, entityId: r.entityId, page: r.page, data: r.data })),
    ...subclasses.map((c) => ({
      kind: "subclass" as const,
      entityId: c.entityId,
      page: c.page,
      data: c.data,
    })),
    ...optionLists.map((o) => ({
      kind: "options" as const,
      entityId: o.entityId,
      page: o.page,
      data: o.data,
    })),
    ...beasts.map((b) => ({ kind: "beast" as const, entityId: b.entityId, page: b.page, data: b.data })),
  ]);
  const found = findLinks(pages, linkEntities(SRD[book.edition]));
  const report = await storage.saveBookLinks(book.id, [
    ...found.map(({ kind, key, page, text }) => ({ kind, key, page, text })),
    ...fromBook.map((s) => ({ kind: "spell" as const, key: s.spell.id, page: s.page, text: s.text })),
    ...feats.map((f) => ({ kind: "feat" as const, key: f.entity.id, page: f.page, text: f.text })),
    ...[...races, ...subclasses, ...optionLists].flatMap((x) =>
      x.texts.map((t) => ({ kind: "feature" as const, key: t.key, page: t.page, text: t.text })),
    ),
  ]);
  const count = (k: string) => found.filter((f) => f.kind === k).length;
  return {
    spells: count("spell"),
    feats: count("feat"),
    features: count("feature"),
    kept: report.kept,
    newSpells: fromBook.length,
    newFeats: feats.length,
    newBackgrounds: backgrounds.length,
    newSpecies: races.length,
    newSubclasses: subclasses.length,
    newOptionLists: optionLists.length,
    newBeasts: beasts.length,
  };
}

/** "[[Bola]] de Fogo" → partes, com os termos achados marcados. */
function snippetParts(snippet: string) {
  return snippet
    .split(/(\[\[.*?\]\])/g)
    .map((part, i) =>
      part.startsWith("[[") ? <mark key={i}>{part.slice(2, -2)}</mark> : <span key={i}>{part}</span>,
    );
}

/**
 * Biblioteca de livros em PDF (M25–M26, prompt mestre §17): importar (cópia + hash), ler o texto,
 * confirmar a edição, ligar ao conteúdo do app, buscar e conferir as páginas lidas.
 * Do computador, não do perfil.
 */
export function BooksScreen(props: { onBack: () => void }) {
  const { storage, content } = useServices();
  const titleId = useId();
  const searchId = useId();
  const [books, setBooks] = useState<Book[] | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [progress, setProgress] = useState<{ page: number; total: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [viewing, setViewing] = useState<{ id: string; page: number } | null>(null);
  const [removing, setRemoving] = useState<Book | null>(null);
  const [suggestions, setSuggestions] = useState<Record<string, Suggestion>>({});
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[] | null>(null);

  const [ocr, setOcr] = useState<OcrStatus | null>(null);
  const [ocrRunning, setOcrRunning] = useState(false);
  const stopOcr = useRef(false);
  useEffect(() => {
    storage
      .ocrStatus()
      .then(setOcr)
      .catch(() => setOcr(null));
  }, [storage]);
  const reload = useCallback(async () => setBooks(await storage.listBooks()), [storage]);
  /** Liga o texto e o conteúdo do livro e atualiza o conteúdo em uso no app (M33). */
  const link = async (b: Book) => {
    const r = await linkBook(storage, b);
    await content.reload();
    return r;
  };
  // Livros já lidos e ainda sem edição: reconhece pelo texto guardado.
  useEffect(() => {
    let alive = true;
    for (const b of books ?? []) {
      if (b.extractedAt === null || b.edition || b.id in suggestions) continue;
      storage
        .bookPages(b.id)
        .then((pages) => alive && setSuggestions((s) => ({ ...s, [b.id]: identifyBook(pages, b.title) })))
        .catch(() => undefined);
    }
    return () => {
      alive = false;
    };
  }, [books, storage, suggestions]);
  useEffect(() => {
    storage
      .listBooks()
      .then(setBooks)
      .catch((e) => setStatus({ kind: "error", text: t.failed(errorMessage(e)) }));
  }, [storage]);

  const doneText = (saved: Book, linked: Awaited<ReturnType<typeof linkBook>>) =>
    [
      t.readDone(saved.title, saved.pageCount ?? 0, saved.pagesWithText ?? 0, saved.edition === null),
      linked ? t.linked(linked) : "",
    ]
      .filter(Boolean)
      .join(" ");

  const read = async (book: Book) => {
    setProgress({ page: 0, total: book.pageCount ?? 0 });
    const { readBook } = await import("./reader");
    const result = await readBook(await storage.bookBytes(book.id), (page, total) =>
      setProgress({ page, total }),
    );
    // Ler de novo não joga fora o que já foi lido de imagem (M28) nas páginas que seguem sem texto.
    const before = book.pageCount !== null ? await storage.bookPages(book.id) : [];
    const fromImage = new Map(
      before.filter((p) => p.source === "ocr" && p.text.trim()).map((p) => [p.number, p.text]),
    );
    const saved = await storage.saveBookPages(
      book.id,
      result.pageCount,
      result.pages.map(({ number, label, chapter, text }) =>
        !text.trim() && fromImage.has(number)
          ? { number, label, chapter, text: fromImage.get(number)!, source: "ocr" as const }
          : { number, label, chapter, text },
      ),
    );
    // Qual livro é e de qual edição (M33): sugestão para o jogador confirmar com um clique.
    setSuggestions((s) => ({
      ...s,
      [book.id]: identifyBook(result.pages, `${book.title} ${result.title ?? ""}`),
    }));
    return { saved, linked: await link(saved) };
  };

  const guarded = async (fn: () => Promise<void>) => {
    setBusy(true);
    setStatus(null);
    try {
      await fn();
    } catch (e) {
      setStatus({ kind: "error", text: t.failed(errorMessage(e)) });
    } finally {
      setBusy(false);
      setProgress(null);
      await reload().catch(() => undefined);
    }
  };

  const importBook = () =>
    guarded(async () => {
      setStatus({ kind: "ok", text: t.importing });
      const book = await storage.importBook();
      if (!book) {
        setStatus(null);
        return;
      }
      const { saved, linked } = await read(book);
      setStatus({ kind: "ok", text: doneText(saved, linked) });
      setEditing(book.id);
    });

  /** Lê as páginas sem texto com o reconhecimento do Windows, página por página (M28). */
  const readImages = (book: Book) =>
    guarded(async () => {
      if (!ocr?.available) return;
      const empty = (await storage.bookPages(book.id)).filter((p) => !p.text.trim()).map((p) => p.number);
      if (!empty.length) return;
      stopOcr.current = false;
      setOcrRunning(true);
      const { openForOcr } = await import("./reader");
      const doc = await openForOcr(await storage.bookBytes(book.id));
      let read = 0;
      let saved = book;
      try {
        for (const [i, n] of empty.entries()) {
          if (stopOcr.current) break;
          setProgress({ page: i + 1, total: empty.length });
          const img = await doc.render(n, ocr.maxDimension);
          const result = await storage.ocrPage(img.png);
          const text = ocrPageText(result.words, img.width, img.height);
          if (text.trim()) {
            saved = await storage.saveOcrPage(book.id, n, text);
            read++;
          }
        }
      } finally {
        await doc.close();
        setOcrRunning(false);
      }
      const linked = read > 0 ? await link(saved) : null;
      setStatus({
        kind: "ok",
        text: [
          stopOcr.current ? t.ocr.stopped(read) : t.ocr.done(read, empty.length),
          linked ? t.linked(linked) : "",
        ]
          .filter(Boolean)
          .join(" "),
      });
    });

  const search = async (q: string) => {
    if (!q.trim()) {
      setHits(null);
      return;
    }
    try {
      setHits(await storage.searchBooks(q, 50));
    } catch (e) {
      setStatus({ kind: "error", text: t.failed(errorMessage(e)) });
    }
  };

  return (
    <main className="page books" aria-labelledby={titleId}>
      <div className="page-head">
        <h1 id={titleId}>{t.title}</h1>
        <button type="button" className="btn" onClick={props.onBack}>
          {t.back}
        </button>
      </div>
      <p className="note">{t.intro}</p>
      <div className="toolbar">
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void importBook()}>
          {t.import}
        </button>
      </div>
      {progress && progress.total > 0 && (
        <div className="book-progress">
          <progress
            max={progress.total}
            value={progress.page}
            aria-label={(ocrRunning ? t.ocr.progress : t.reading)(progress.page, progress.total)}
          />
          <span className="note">
            {(ocrRunning ? t.ocr.progress : t.reading)(progress.page, progress.total)}
          </span>
          {ocrRunning && (
            <button type="button" className="btn btn-small" onClick={() => (stopOcr.current = true)}>
              {t.ocr.stop}
            </button>
          )}
        </div>
      )}
      <p
        className={status?.kind === "error" ? "alert" : "note"}
        role={status?.kind === "error" ? "alert" : "status"}
      >
        {status?.text ?? ""}
      </p>

      {books && books.some((b) => b.pageCount !== null) && (
        <form
          role="search"
          className="book-search"
          onSubmit={(e) => {
            e.preventDefault();
            void search(query);
          }}
        >
          <label htmlFor={searchId}>{t.search.label}</label>
          <input
            id={searchId}
            className="input"
            type="search"
            value={query}
            placeholder={t.search.placeholder}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="btn">
            {t.search.submit}
          </button>
        </form>
      )}
      {hits && (
        <section aria-label={t.search.results} className="search-results">
          <p className="note">{t.search.count(hits.length)}</p>
          <ul>
            {hits.map((h) => (
              <li key={`${h.bookId}-${h.page}`}>
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => setViewing({ id: h.bookId, page: h.page })}
                >
                  {t.search.where(h.bookTitle, h.chapter, h.label ?? String(h.page))}
                </button>
                <p className="snippet">{snippetParts(h.snippet)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {books && books.length === 0 && <p className="empty">{t.empty}</p>}
      <ul className="book-list">
        {books?.map((b) => (
          <li key={b.id} className="book">
            <div className="book-head">
              <strong>{b.title}</strong>{" "}
              {b.edition ? (
                <span className="edition" data-edition={b.edition}>
                  {t.edition(b.edition)}
                </span>
              ) : (
                <span className="tag tag-warning">{t.editionUnknown}</span>
              )}
            </div>
            <p className="note">
              {b.pageCount !== null ? t.pages(b.pageCount, b.pagesWithText ?? 0) : t.notRead} ·{" "}
              {t.size(b.sizeBytes)} · {b.originalName}
            </p>
            {b.extractedAt !== null && <p className="note">{t.extractedNote}</p>}
            {b.pageCount !== null && (b.pagesWithText ?? 0) < b.pageCount && (
              <div className="ocr-box">
                <p className="note">{t.ocr.missing(b.pageCount - (b.pagesWithText ?? 0))}</p>
                {ocr?.available ? (
                  <>
                    {!ocr.portuguese && <p className="note">{t.ocr.notPortuguese(ocr.language ?? "?")}</p>}
                    <button
                      type="button"
                      className="btn btn-small"
                      aria-label={t.ocr.run(b.title)}
                      disabled={busy}
                      onClick={() => void readImages(b)}
                    >
                      {t.ocr.runShort}
                    </button>
                  </>
                ) : (
                  <p className="note">{t.ocr.unavailable}</p>
                )}
              </div>
            )}
            {b.extractedAt !== null && !b.edition && suggestions[b.id]?.edition ? (
              <div className="identified" role="group" aria-label={t.identified.label(b.title)}>
                <p>
                  {t.identified.text(suggestions[b.id]!.title ?? t.edition(suggestions[b.id]!.edition!))}{" "}
                  <span className="note">({suggestions[b.id]!.reason})</span>
                </p>
                <button
                  type="button"
                  className="btn btn-small btn-primary"
                  disabled={busy}
                  onClick={() =>
                    void guarded(async () => {
                      const id = suggestions[b.id]!;
                      // O nome só muda se ainda for o do arquivo.
                      const fileName = b.originalName.replace(/\.pdf$/i, "");
                      const saved = await storage.updateBook(b.id, {
                        title: id.title && b.title === fileName ? id.title : b.title,
                        edition: id.edition,
                        origin: b.origin,
                      });
                      const linked = saved.pageCount !== null ? await link(saved) : null;
                      await reload();
                      setStatus({
                        kind: "ok",
                        text: [t.identified.done(saved.title), linked ? t.linked(linked) : ""]
                          .filter(Boolean)
                          .join(" "),
                      });
                    })
                  }
                >
                  {t.identified.confirm(suggestions[b.id]!.edition!)}
                </button>
              </div>
            ) : (
              b.extractedAt !== null && !b.edition && <p className="note">{t.linkNeedsEdition}</p>
            )}
            <div className="book-actions">
              <button
                type="button"
                className="btn btn-small"
                aria-label={t.edit(b.title)}
                aria-expanded={editing === b.id}
                onClick={() => setEditing(editing === b.id ? null : b.id)}
              >
                {t.editShort}
              </button>
              <button
                type="button"
                className="btn btn-small"
                aria-label={t.viewPages(b.title)}
                aria-expanded={viewing?.id === b.id}
                disabled={b.pageCount === null}
                onClick={() => setViewing(viewing?.id === b.id ? null : { id: b.id, page: 1 })}
              >
                {t.viewPagesShort}
              </button>
              <button
                type="button"
                className="btn btn-small"
                aria-label={t.reread(b.title)}
                disabled={busy}
                onClick={() =>
                  void guarded(async () => {
                    const { saved, linked } = await read(b);
                    setStatus({ kind: "ok", text: doneText(saved, linked) });
                  })
                }
              >
                {t.rereadShort}
              </button>
              <button
                type="button"
                className="btn btn-small btn-quiet"
                aria-label={t.remove(b.title)}
                disabled={busy}
                onClick={() => setRemoving(b)}
              >
                {t.removeShort}
              </button>
            </div>
            {editing === b.id && (
              <BookForm
                book={b}
                suggestion={suggestions[b.id] ?? null}
                onCancel={() => setEditing(null)}
                onSave={(data) =>
                  guarded(async () => {
                    const saved = await storage.updateBook(b.id, data);
                    setEditing(null);
                    // Edição nova (ou confirmada agora): liga o conteúdo dessa edição ao livro.
                    const linked =
                      saved.edition && saved.edition !== b.edition && saved.pageCount !== null
                        ? await link(saved)
                        : null;
                    setStatus({
                      kind: "ok",
                      text: [t.form.saved(saved.title), linked ? t.linked(linked) : ""]
                        .filter(Boolean)
                        .join(" "),
                    });
                  })
                }
              />
            )}
            {viewing?.id === b.id && b.pageCount !== null && (
              <PageViewer
                key={`${b.id}-${viewing.page}`}
                book={b}
                pageCount={b.pageCount}
                start={viewing.page}
                onClose={() => setViewing(null)}
              />
            )}
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={removing ? t.removeTitle(removing.title) : ""}
        description={t.removeBody}
        confirmLabel={t.removeShort}
        onConfirm={() => {
          const book = removing;
          setRemoving(null);
          if (!book) return;
          void guarded(async () => {
            await storage.removeBook(book.id);
            if (viewing?.id === book.id) setViewing(null);
            setHits(null);
            setStatus({ kind: "ok", text: t.removed(book.title) });
          });
        }}
      />
    </main>
  );
}

function BookForm(props: {
  book: Book;
  suggestion: Suggestion | null;
  onCancel: () => void;
  onSave: (data: { title: string; edition: Book["edition"]; origin: string }) => Promise<void>;
}) {
  const ids = { title: useId(), edition: useId(), origin: useId() };
  const [title, setTitle] = useState(props.book.title);
  const [edition, setEdition] = useState<Book["edition"]>(props.book.edition);
  const [origin, setOrigin] = useState(props.book.origin);
  const s = props.suggestion;
  return (
    <form
      className="book-form"
      aria-label={t.edit(props.book.title)}
      onSubmit={(e) => {
        e.preventDefault();
        void props.onSave({ title, edition, origin });
      }}
    >
      <div className="field">
        <label htmlFor={ids.title}>{t.form.title}</label>
        <input
          id={ids.title}
          className="input"
          value={title}
          maxLength={200}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <fieldset className="choice">
        <legend id={ids.edition}>{t.form.edition}</legend>
        {s && (
          <p className="choice-prompt note">
            {s.edition ? t.form.suggestion(s.edition, s.reason) : t.form.noSuggestion(s.reason)}
          </p>
        )}
        <div className="choice-options">
          {(["2014", "2024", null] as const).map((e) => (
            <label key={e ?? "none"} className="choice-option">
              <input type="radio" name={ids.edition} checked={edition === e} onChange={() => setEdition(e)} />
              <span>{e ? t.form.editions[e] : t.form.editions.none}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor={ids.origin}>{t.form.origin}</label>
        <input
          id={ids.origin}
          className="input"
          value={origin}
          maxLength={500}
          onChange={(e) => setOrigin(e.target.value)}
        />
      </div>
      <div className="dialog-actions">
        <button type="button" className="btn" onClick={props.onCancel}>
          {t.form.cancel}
        </button>
        <button type="submit" className="btn btn-primary">
          {t.form.save}
        </button>
      </div>
    </form>
  );
}

function PageViewer(props: { book: Book; pageCount: number; start: number; onClose: () => void }) {
  const { storage } = useServices();
  const inputId = useId();
  const titleId = useId();
  const [number, setNumber] = useState(props.start);
  const [page, setPage] = useState<BookPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [tables, setTables] = useState<DetectedTable[] | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const showImage = async () => {
    if (image) return setImage(null);
    try {
      const { renderPage } = await import("./reader");
      const img = await renderPage(await storage.bookBytes(props.book.id), number);
      setImage(`data:image/png;base64,${toBase64(img.png)}`);
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  const showTables = async () => {
    if (tables) return setTables(null);
    try {
      const { readPageTables } = await import("./reader");
      setTables(await readPageTables(await storage.bookBytes(props.book.id), number));
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  const copy = async (t2: DetectedTable, n: number) => {
    const { tableToTsv } = await import("./extract");
    await navigator.clipboard.writeText(tableToTsv(t2));
    setNote(t.viewer.copied(n));
  };

  useEffect(() => {
    let alive = true;
    storage
      .bookPage(props.book.id, number)
      .then((p) => alive && (setError(null), setPage(p)))
      .catch((e) => alive && (setPage(null), setError(errorMessage(e))));
    return () => {
      alive = false;
    };
  }, [storage, props.book.id, number]);

  const go = (n: number) => {
    // Outra página: a imagem e as tabelas abertas eram da anterior.
    setImage(null);
    setTables(null);
    setNote(null);
    setNumber(Math.min(props.pageCount, Math.max(1, n)));
  };
  return (
    <section className="page-viewer" aria-labelledby={titleId}>
      <h3 id={titleId} className="mini-title">
        {t.viewer.title(props.book.title)}
      </h3>
      <div className="dice-row">
        <button type="button" className="btn btn-small" disabled={number <= 1} onClick={() => go(number - 1)}>
          {t.viewer.previous}
        </button>
        <label htmlFor={inputId}>{t.viewer.page}</label>
        <input
          id={inputId}
          className="input page-input"
          type="number"
          min={1}
          max={props.pageCount}
          value={number}
          onChange={(e) => go(Number(e.target.value) || 1)}
        />
        <span className="note">/ {props.pageCount}</span>
        <button
          type="button"
          className="btn btn-small"
          disabled={number >= props.pageCount}
          onClick={() => go(number + 1)}
        >
          {t.viewer.next}
        </button>
        <button type="button" className="btn btn-small btn-quiet" onClick={props.onClose}>
          {t.viewer.close}
        </button>
      </div>
      {error && (
        <p role="alert" className="alert">
          {t.failed(error)}
        </p>
      )}
      {page && (
        <>
          <p className="note">
            {page.label && page.label !== String(page.number) ? `${t.viewer.printed(page.label)} · ` : ""}
            {page.chapter ? t.viewer.chapter(page.chapter) : t.viewer.noChapter} ·{" "}
            <span className="tag">{t.viewer.status[page.status]}</span>
          </p>
          {page.source === "ocr" && <p className="note tag-warning">{t.viewer.fromImage}</p>}
          <div className="dice-row">
            <button
              type="button"
              className="btn btn-small"
              aria-pressed={!!image}
              onClick={() => void showImage()}
            >
              {image ? t.viewer.hideImage : t.viewer.showImage}
            </button>
            {page.source === "text" && page.text && (
              <button
                type="button"
                className="btn btn-small"
                aria-pressed={!!tables}
                onClick={() => void showTables()}
              >
                {tables ? t.viewer.hideTables : t.viewer.tables}
              </button>
            )}
          </div>
          <p className="note" role="status">
            {note ?? ""}
          </p>
          {tables && (
            <div className="book-tables">
              {tables.length === 0 ? (
                <p className="note">{t.viewer.tablesNone}</p>
              ) : (
                <>
                  <p className="note tag-warning">{t.viewer.tablesNote}</p>
                  {tables.map((tb, i) => (
                    <div key={i} className="book-table">
                      <table>
                        <caption>
                          {t.viewer.tableCaption(i + 1, tb.rows.length, tb.rows[0]?.length ?? 0)}{" "}
                          <button
                            type="button"
                            className="btn btn-small"
                            aria-label={t.viewer.copyTable(i + 1)}
                            onClick={() => void copy(tb, i + 1)}
                          >
                            {t.viewer.copyTableShort}
                          </button>
                        </caption>
                        <tbody>
                          {tb.rows.map((r, ri) => (
                            <tr key={ri}>
                              {r.map((c, ci) => (
                                <td key={ci}>{c}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
          {image && <img className="page-image" src={image} alt={t.viewer.imageAlt(page.number)} />}
          {page.text ? (
            <div
              className="page-text"
              lang="pt-BR"
              tabIndex={0}
              aria-label={`${t.viewer.page} ${page.number}`}
            >
              {page.text}
            </div>
          ) : (
            <p className="note">{t.viewer.noText}</p>
          )}
        </>
      )}
    </section>
  );
}
