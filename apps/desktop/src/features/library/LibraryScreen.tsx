import * as Menu from "@radix-ui/react-dropdown-menu";
import * as ToggleGroup from "@radix-ui/react-toggle-group";
import { useEffect, useId, useMemo, useReducer, useState } from "react";
import { errorMessage, useServices } from "../../app/services";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { Portrait } from "../../components/Portrait";
import type { CharacterSummary, Profile } from "../../data/storage";
import { common, libraryText as t } from "../../i18n/pt-BR/common";
import { classesLabel, classFilterOptions, raceLabel } from "./catalog";
import { applyFilters, DEFAULT_FILTERS, isView, type LibraryFilters, type View } from "./filter";

const VIEW_PREF = "library.view";
const dateFmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

/** Biblioteca de personagens de um perfil: cards, lista e grade (prompt mestre §23). */
export function LibraryScreen({
  profile,
  onCreate,
  onOpen,
  flash = null,
}: {
  profile: Profile;
  onCreate: () => void;
  onOpen: (characterId: string) => void;
  flash?: string | null;
}) {
  const { storage, characters: service } = useServices();
  const [items, setItems] = useState<CharacterSummary[] | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [filters, setFilters] = useState<LibraryFilters>(DEFAULT_FILTERS);
  const [view, setView] = useState<View>("cards");
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(
    flash ? { kind: "ok", text: flash } : null,
  );
  const [deleting, setDeleting] = useState<CharacterSummary | null>(null);
  const ids = { search: useId(), edition: useId(), cls: useId(), sort: useId() };

  // Incrementar `version` recarrega a lista (após duplicar, arquivar, excluir…).
  const [version, reload] = useReducer((v: number) => v + 1, 0);

  useEffect(() => {
    let current = true;
    storage
      .listCharacters(profile.id, showArchived)
      .then((list) => current && setItems(list))
      .catch(
        (e: unknown) =>
          current && setMessage({ kind: "error", text: common.unexpectedError(errorMessage(e)) }),
      );
    return () => {
      current = false;
    };
  }, [storage, profile.id, showArchived, version]);

  useEffect(() => {
    storage
      .getPreference(profile.id, VIEW_PREF)
      .then((v) => isView(v) && setView(v))
      .catch(() => undefined); // preferência é conveniência: sem ela, usa o padrão
  }, [storage, profile.id]);

  const changeView = (v: string) => {
    if (!isView(v)) return;
    setView(v);
    void storage.setPreference(profile.id, VIEW_PREF, v).catch(() => undefined);
  };

  /** Executa uma ação e mostra o resultado; `null` = cancelada pelo usuário (sem mensagem). */
  const act = async (fn: () => Promise<string | null>) => {
    try {
      const text = await fn();
      if (text === null) return;
      setMessage({ kind: "ok", text });
      reload();
    } catch (e) {
      setMessage({ kind: "error", text: common.unexpectedError(errorMessage(e)) });
    }
  };

  const openSummary = (c: CharacterSummary) => onOpen(c.id);

  const shown = useMemo(() => (items ? applyFilters(items, filters) : []), [items, filters]);
  const filtering = JSON.stringify(filters) !== JSON.stringify({ ...DEFAULT_FILTERS, sort: filters.sort });

  const actions = (c: CharacterSummary) => {
    const archived = c.archivedAt !== null;
    return (
      <Menu.Root>
        <Menu.Trigger className="btn btn-quiet" aria-label={t.menu(c.name)}>
          ⋯
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content className="menu" align="end">
            <Menu.Item className="menu-item" onSelect={() => openSummary(c)}>
              {t.open}
            </Menu.Item>
            <Menu.Item
              className="menu-item"
              onSelect={() =>
                act(async () =>
                  t.duplicated((await service.duplicate(profile.id, c.id, t.copySuffix)).state.name),
                )
              }
            >
              {t.duplicate}
            </Menu.Item>
            <Menu.Item
              className="menu-item"
              onSelect={() =>
                act(async () => {
                  const file = await service.exportCharacter(profile.id, c.id, __APP_VERSION__);
                  const path = await storage.saveExport(file.fileName, file.contents);
                  return path === null ? null : t.exported(path);
                })
              }
            >
              {t.exportJson}
            </Menu.Item>
            <Menu.Item
              className="menu-item"
              onSelect={() =>
                act(async () => {
                  await storage.setCharacterArchived(profile.id, c.id, !archived);
                  return archived ? t.restoredMsg(c.name) : t.archivedMsg(c.name);
                })
              }
            >
              {archived ? t.unarchive : t.archive}
            </Menu.Item>
            {archived && (
              <Menu.Item className="menu-item danger" onSelect={() => setDeleting(c)}>
                {t.delete}
              </Menu.Item>
            )}
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
    );
  };

  const archivedTag = (c: CharacterSummary) =>
    c.archivedAt !== null && <span className="archived-tag">{t.archived}</span>;
  const race = (c: CharacterSummary) => raceLabel(c.edition, c.summary.raceId, c.summary.subraceId);

  return (
    <main className="page" aria-labelledby="library-title">
      <div className="page-head">
        <h1 id="library-title">{t.title}</h1>
        <button
          className="btn"
          onClick={() =>
            act(async () => {
              const text = await storage.openImport();
              if (text === null) return null;
              const { state } = await service.importCharacter(profile.id, text, t.importedSuffix);
              return t.imported(state.name);
            })
          }
        >
          {t.importJson}
        </button>
        <button className="btn btn-primary" onClick={onCreate}>
          {t.newCharacter}
        </button>
      </div>

      <div role="status" aria-live="polite">
        {message && <p className={message.kind === "error" ? "alert" : "note"}>{message.text}</p>}
      </div>

      <div className="toolbar" role="search">
        <div className="field search">
          <label htmlFor={ids.search}>{t.search}</label>
          <input
            id={ids.search}
            className="input"
            type="search"
            placeholder={t.searchPlaceholder}
            value={filters.query}
            onChange={(e) => setFilters({ ...filters, query: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor={ids.edition}>{t.edition}</label>
          <select
            id={ids.edition}
            className="select"
            value={filters.edition}
            onChange={(e) => setFilters({ ...filters, edition: e.target.value as LibraryFilters["edition"] })}
          >
            <option value="all">{t.allEditions}</option>
            <option value="2014">{common.edition("2014")}</option>
            <option value="2024">{common.edition("2024")}</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor={ids.cls}>{t.cls}</label>
          <select
            id={ids.cls}
            className="select"
            value={filters.classId}
            onChange={(e) => setFilters({ ...filters, classId: e.target.value })}
          >
            <option value="all">{t.allClasses}</option>
            {classFilterOptions().map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={ids.sort}>{t.sort}</label>
          <select
            id={ids.sort}
            className="select"
            value={filters.sort}
            onChange={(e) => setFilters({ ...filters, sort: e.target.value as LibraryFilters["sort"] })}
          >
            <option value="name">{t.sortName}</option>
            <option value="recent">{t.sortRecent}</option>
          </select>
        </div>
        <label className="check">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          {t.showArchived}
        </label>
        <ToggleGroup.Root
          type="single"
          className="view-toggle"
          value={view}
          onValueChange={changeView}
          aria-label={t.view}
        >
          <ToggleGroup.Item value="cards">{t.viewCards}</ToggleGroup.Item>
          <ToggleGroup.Item value="list">{t.viewList}</ToggleGroup.Item>
          <ToggleGroup.Item value="grid">{t.viewGrid}</ToggleGroup.Item>
        </ToggleGroup.Root>
      </div>

      {items && items.length > 0 && <p className="result-count">{t.count(shown.length, items.length)}</p>}

      {items?.length === 0 && (
        <section className="empty">
          <h2>{t.emptyTitle}</h2>
          <p>{t.emptyText}</p>
          <button className="btn btn-primary" onClick={onCreate}>
            {t.newCharacter}
          </button>
        </section>
      )}

      {items && items.length > 0 && shown.length === 0 && (
        <section className="empty">
          <h2>{t.noMatchTitle}</h2>
          <p>{t.noMatchText}</p>
          {filtering && (
            <button className="btn" onClick={() => setFilters({ ...DEFAULT_FILTERS, sort: filters.sort })}>
              {t.clearFilters}
            </button>
          )}
        </section>
      )}

      {shown.length > 0 && view === "cards" && (
        <ul className="cards">
          {shown.map((c) => (
            <li key={c.id} className="card">
              <Portrait
                profileId={profile.id}
                portrait={c.summary.portrait}
                frame={c.summary.portraitFrame}
                name={c.name}
                edition={c.edition}
              />
              <button className="link-button" onClick={() => openSummary(c)}>
                <span className="card-name">{c.name}</span>
                {archivedTag(c)}
                <p className="card-line">
                  {race(c)}, {classesLabel(c)}
                </p>
                <p className="card-line">
                  <span className="edition" data-edition={c.edition}>
                    {common.edition(c.edition)}
                  </span>
                </p>
              </button>
              {actions(c)}
            </li>
          ))}
        </ul>
      )}

      {shown.length > 0 && view === "list" && (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">{t.colName}</th>
              <th scope="col">{t.colRaceClass}</th>
              <th scope="col">{t.colLevel}</th>
              <th scope="col">{t.colEdition}</th>
              <th scope="col">{t.colUpdated}</th>
              <th scope="col">
                <span className="visually-hidden">{common.actions}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((c) => (
              <tr key={c.id}>
                <td>
                  <button className="link-button name-cell" onClick={() => openSummary(c)}>
                    <Portrait
                      profileId={profile.id}
                      portrait={c.summary.portrait}
                      frame={c.summary.portraitFrame}
                      name={c.name}
                      edition={c.edition}
                      size="s"
                    />
                    {c.name}
                    {archivedTag(c)}
                  </button>
                </td>
                <td>
                  {race(c)}, {classesLabel(c)}
                </td>
                <td>{c.summary.level}</td>
                <td>
                  <span className="edition" data-edition={c.edition}>
                    {c.edition}
                  </span>
                </td>
                <td>{dateFmt.format(c.updatedAt)}</td>
                <td>{actions(c)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {shown.length > 0 && view === "grid" && (
        <ul className="tiles">
          {shown.map((c) => (
            <li key={c.id} className="tile">
              <button className="link-button" onClick={() => openSummary(c)} aria-label={c.name}>
                <Portrait
                  profileId={profile.id}
                  portrait={c.summary.portrait}
                  frame={c.summary.portraitFrame}
                  name={c.name}
                  edition={c.edition}
                />
              </button>
              <span className="tile-name">
                {c.name}
                {archivedTag(c)}
              </span>
              <span className="edition" data-edition={c.edition}>
                {c.edition}
              </span>
              {actions(c)}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t.deleteTitle(deleting?.name ?? "")}
        description={t.deleteText}
        confirmLabel={t.delete}
        onConfirm={() =>
          deleting &&
          act(async () => {
            await storage.deleteCharacter(profile.id, deleting.id);
            return t.deletedMsg(deleting.name);
          })
        }
      />
    </main>
  );
}
