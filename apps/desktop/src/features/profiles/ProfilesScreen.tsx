import * as Menu from "@radix-ui/react-dropdown-menu";
import { useEffect, useReducer, useState } from "react";
import { errorMessage, useServices } from "../../app/services";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { NameDialog } from "../../components/NameDialog";
import type { Profile } from "../../data/storage";
import { common, profilesText as t } from "../../i18n/pt-BR/common";
import { protectionText } from "../../i18n/pt-BR/protection";

/** Seleção e gestão de perfis locais (prompt mestre §19). */
export function ProfilesScreen({ onOpen }: { onOpen: (profile: Profile) => void }) {
  const { storage } = useServices();
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<Profile | null>(null);
  const [deleting, setDeleting] = useState<Profile | null>(null);
  const [locked, setLocked] = useState<Set<string>>(new Set());

  // Incrementar `version` recarrega a lista (após criar, renomear, arquivar…).
  const [version, reload] = useReducer((v: number) => v + 1, 0);

  useEffect(() => {
    let current = true;
    storage
      .listProfiles(showArchived)
      .then(async (list) => {
        if (!current) return;
        setProfiles(list);
        // Marca os perfis protegidos (M32), sem abrir nenhum.
        const st = await Promise.all(list.map((p) => storage.protectionStatus(p.id).catch(() => null)));
        if (current) setLocked(new Set(list.filter((_, i) => st[i]?.protected).map((p) => p.id)));
      })
      .catch((e: unknown) => current && setError(errorMessage(e)));
    return () => {
      current = false;
    };
  }, [storage, showArchived, version]);

  const act = async (fn: () => Promise<unknown>) => {
    setError(null);
    setNotice(null);
    try {
      const result = await fn();
      if (typeof result === "string") setNotice(result);
      reload();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const createDialog = (
    <NameDialog
      open={creating}
      onOpenChange={setCreating}
      title={t.createTitle}
      label={t.nameLabel}
      help={t.nameHelp}
      submitLabel={t.create}
      maxLength={80}
      onSubmit={async (name) => {
        const p = await storage.createProfile(name, null);
        reload();
        onOpen(p);
      }}
    />
  );

  return (
    <main className="page" aria-labelledby="profiles-title">
      <div className="page-head">
        <h1 id="profiles-title">{t.title}</h1>
        <label className="check">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          {t.showArchived}
        </label>
        <button
          className="btn"
          title={t.restoreHelp}
          onClick={() =>
            act(async () => {
              const p = await storage.restoreProfile();
              return p ? t.restoreDone(p.name) : null;
            })
          }
        >
          {t.restore}
        </button>
        <button className="btn btn-primary" onClick={() => setCreating(true)}>
          {t.create}
        </button>
      </div>
      <div role="status" aria-live="polite">
        {notice && <p className="note">{notice}</p>}
      </div>

      {error && (
        <p role="alert" className="alert">
          {common.unexpectedError(error)}
        </p>
      )}

      {profiles?.length === 0 && (
        <section className="empty">
          <h2>{t.emptyTitle}</h2>
          <p>{t.emptyText}</p>
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            {t.create}
          </button>
        </section>
      )}

      {profiles && profiles.length > 0 && (
        <ul className="profile-list">
          {profiles.map((p) => {
            const archived = p.archivedAt !== null;
            return (
              <li key={p.id} className="profile" data-archived={archived}>
                <button className="profile-open" onClick={() => onOpen(p)} disabled={archived}>
                  <span className="visually-hidden">{t.openPrefix}</span>{" "}
                  <span className="seal seal-s" aria-hidden="true">
                    {[...p.name][0]?.toLocaleUpperCase("pt-BR")}
                  </span>
                  <span className="profile-name">
                    {p.name}
                    {archived && (
                      <>
                        {" "}
                        <span className="archived-tag">{t.archived}</span>
                      </>
                    )}
                    {locked.has(p.id) && (
                      <>
                        {" "}
                        <span className="protected-tag">
                          <span aria-hidden="true">🔒 </span>
                          {protectionText.protectedTag}
                        </span>
                      </>
                    )}
                  </span>
                </button>
                <Menu.Root>
                  <Menu.Trigger className="btn btn-quiet" aria-label={t.menu(p.name)}>
                    ⋯
                  </Menu.Trigger>
                  <Menu.Portal>
                    <Menu.Content className="menu" align="end">
                      <Menu.Item className="menu-item" onSelect={() => setRenaming(p)}>
                        {t.rename}
                      </Menu.Item>
                      <Menu.Item
                        className="menu-item"
                        onSelect={() =>
                          act(async () => {
                            const r = await storage.backupProfile(p.id);
                            return r ? t.backupDone(p.name, r.folder, r.characterCount) : null;
                          })
                        }
                      >
                        {t.backup}
                      </Menu.Item>
                      <Menu.Item
                        className="menu-item"
                        onSelect={() => act(() => storage.setProfileArchived(p.id, !archived))}
                      >
                        {archived ? t.unarchive : t.archive}
                      </Menu.Item>
                      {archived && (
                        <Menu.Item className="menu-item danger" onSelect={() => setDeleting(p)}>
                          {t.delete}
                        </Menu.Item>
                      )}
                    </Menu.Content>
                  </Menu.Portal>
                </Menu.Root>
              </li>
            );
          })}
        </ul>
      )}

      {createDialog}
      <NameDialog
        key={renaming?.id ?? "none"}
        open={renaming !== null}
        onOpenChange={(open) => !open && setRenaming(null)}
        title={t.renameTitle}
        label={t.nameLabel}
        initial={renaming?.name ?? ""}
        submitLabel={common.save}
        maxLength={80}
        onSubmit={async (name) => {
          await storage.updateProfile(renaming!.id, name, renaming!.avatar);
          reload();
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={t.deleteTitle(deleting?.name ?? "")}
        description={t.deleteText}
        confirmLabel={t.delete}
        onConfirm={() => deleting && act(() => storage.deleteProfile(deleting.id))}
      />
    </main>
  );
}
