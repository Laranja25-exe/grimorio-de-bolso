import type { ContentPack, Item } from "@dnd/content-schema";
import {
  addCustomItem,
  addItem,
  addPack,
  changeCharges,
  damageTypeName,
  InventoryError,
  removeItem,
  setAttuned,
  setCoins,
  setEquipped,
  setQuantity,
  type CharacterState,
  type DerivedSheet,
} from "@dnd/rules-engine";
import { useId, useMemo, useState } from "react";
import { inventoryText as t } from "../../i18n/pt-BR/inventory";
import { homebrewText as hb } from "../../i18n/pt-BR/homebrew";
import { EffectsEditor, parseEffects, type EffectDraft } from "../homebrew/HomebrewPanel";
import { effectText } from "../homebrew/targets";
import type { Save } from "../combat/CombatPanel";
import { useSheetLayout } from "../../app/layout";
import { StartingKitButton } from "./StartingKit";
import { Panel, SectionHead } from "../sheet/themed/kit";
import { GameIcon, itemIcon } from "../sheet/themed/gameicons/GameIcon";

const kg = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} kg`;
/** Preço em PC → texto com a maior moeda exata (PO, PP ou PC), como nas tabelas dos livros. */
const price = (cp: number) =>
  cp === 0
    ? ""
    : cp % 100 === 0
      ? `${(cp / 100).toLocaleString("pt-BR")} po`
      : cp % 10 === 0
        ? `${cp / 10} pp`
        : `${cp} pc`;
const newUid = () => `it-${crypto.randomUUID().slice(0, 12)}`;
const COINS = ["pp", "gp", "ep", "sp", "cp"] as const;
/** Metal da moeda no visual temático: [face, borda, letra]. */
const COIN_METAL: Record<(typeof COINS)[number], [string, string, string]> = {
  pp: ["#dfe4ec", "#7a828f", "#3a404a"],
  gp: ["#e8c46a", "#8a6416", "#4a3206"],
  ep: ["#cfd6a0", "#7a7a3a", "#3a3a10"],
  sp: ["#c8ccd4", "#6a707a", "#2a2e36"],
  cp: ["#c8865a", "#6a3a1c", "#2e1606"],
};

function describe(item: Item, edition: "2014" | "2024"): string {
  if (item.kind === "gear") {
    return [t.gearCategories[item.category], item.bundle ? t.bundle(item.bundle) : ""]
      .filter(Boolean)
      .join(", ");
  }
  if (item.kind === "weapon") {
    const dmg = item.damage ? `${item.damage.dice} ${damageTypeName(edition, item.damage.type)}` : "";
    return [dmg, item.versatileDice ? `versátil ${item.versatileDice}` : ""].filter(Boolean).join(", ");
  }
  const ac =
    item.category === "shield"
      ? `+${item.baseAc}`
      : `${item.baseAc}${item.dexBonus ? (item.maxDex === null ? " + DES" : ` + DES (máx. ${item.maxDex})`) : ""}`;
  return [
    t.details.armor(ac),
    item.strMin ? t.details.str(item.strMin) : "",
    item.stealthDisadvantage ? t.details.stealth : "",
  ]
    .filter(Boolean)
    .join(", ");
}

/** Conteúdo de um pacote, em texto ("Mochila, 10× Tocha…"). */
function packList(
  contents: NonNullable<Extract<Item, { kind: "gear" }>["contents"]>,
  pack: ContentPack,
): string {
  return contents
    .map((c) => {
      const name =
        "itemId" in c ? (pack.items.find((x) => x.id === c.itemId)?.name.pt ?? c.itemId) : c.name.pt;
      return c.quantity > 1 ? `${c.quantity}× ${name}` : name;
    })
    .join(", ");
}

/** Aba Inventário (prompt mestre §12, marco M18): itens, equipar, sintonia, cargas, moedas e peso. */
export function InventoryTab(props: {
  state: CharacterState;
  sheet: DerivedSheet;
  pack: ContentPack;
  save: Save;
}) {
  const { state, sheet, pack } = props;
  const eq = sheet.equipment;
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => void) => {
    setError(null);
    try {
      fn();
    } catch (e) {
      if (e instanceof InventoryError) setError(e.message);
      else throw e;
    }
  };
  const over = eq.weightKg > eq.capacityKg;
  const themed = useSheetLayout() === "themed";

  if (themed) {
    type Row = (typeof eq.entries)[number];
    const equip = ({ entry }: Row, label: string) =>
      run(() => {
        const r = setEquipped(state, pack, entry.uid, !entry.equipped);
        const msg = entry.equipped
          ? t.unequippedDone(label)
          : r.unequipped
            ? t.swapped(label, r.unequipped.pt)
            : t.equippedDone(label);
        void props.save(r.next, entry.equipped ? "item-unequipped" : "item-equipped", msg, {
          uid: entry.uid,
        });
      });
    const attune = ({ entry }: Row, label: string) =>
      run(
        () =>
          void props.save(
            setAttuned(state, entry.uid, !entry.attuned),
            "item-attunement",
            entry.attuned ? t.unattunedDone(label) : t.attunedDone(label),
            { uid: entry.uid, attuned: !entry.attuned },
          ),
      );
    const charge = ({ entry }: Row, label: string, delta: 1 | -1) =>
      run(() => {
        const next = changeCharges(state, entry.uid, delta);
        const c = next.inventory.find((x) => x.uid === entry.uid)!.charges!;
        void props.save(next, "item-charges", t.chargesDone(label, c.current, c.max), {
          uid: entry.uid,
          delta,
        });
      });
    const remove = ({ entry }: Row, label: string) =>
      run(
        () =>
          void props.save(removeItem(state, entry.uid), "item-removed", t.removed(label), { uid: entry.uid }),
      );
    const quantity = ({ entry }: Row, label: string, q: number) =>
      run(
        () =>
          void props.save(setQuantity(state, entry.uid, q), "item-quantity", t.quantityDone(label, q), {
            uid: entry.uid,
            quantity: q,
          }),
      );
    const loadPct = eq.capacityKg ? Math.min(100, (eq.weightKg / eq.capacityKg) * 100) : 0;
    return (
      <div className="tk-cols tk-cols-inv">
        <Panel as="section" shape="r1" className="tk-bag" labelledBy="tk-bag" corners={["tl", "br"]}>
          <SectionHead id="tk-bag">{t.title}</SectionHead>
          {eq.entries.length === 0 ? (
            <p className="soft tk-small">{t.empty}</p>
          ) : (
            <ul className="tk-items">
              {eq.entries.map((row) => {
                const { entry, item, name, weightKg } = row;
                const label = name.pt;
                const equippable = item?.kind === "weapon" || item?.kind === "armor" || !!entry.custom;
                return (
                  <li key={entry.uid} className="tk-item" data-equipped={entry.equipped}>
                    <GameIcon icon={itemIcon(entry.custom ? null : entry.itemId)} size={42} />
                    <span className="tk-item-text">
                      <strong>{label}</strong>
                      <span className="soft">
                        {[
                          item ? describe(item, state.edition) : t.details.custom,
                          entry.custom?.note,
                          kg(weightKg),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      <span className="tk-tags">
                        {entry.equipped && (
                          <span className="tk-tag" data-kind="ready">
                            {t.equipped}
                          </span>
                        )}
                        {entry.attuned && (
                          <span className="tk-tag" data-kind="ready">
                            {t.attuned}
                          </span>
                        )}
                        {entry.charges && (
                          <span className="tk-tag">
                            {t.charges(entry.charges.current, entry.charges.max)}
                          </span>
                        )}
                        {entry.custom?.effects.length ? (
                          <span
                            className="tk-tag"
                            title={entry.custom.effects.map((e) => effectText(e, pack)).join(", ")}
                          >
                            Homebrew
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className="tk-item-acts">
                      <QuantityInput
                        className="tk-stone num tk-qty"
                        label={t.quantity(label)}
                        value={entry.quantity}
                        onSave={(q) => quantity(row, label, q)}
                      />
                      {equippable && (
                        <button
                          type="button"
                          className="plank tk-plank-m tk-equip"
                          data-on={entry.equipped}
                          aria-pressed={entry.equipped}
                          aria-label={entry.equipped ? t.unequip(label) : t.equip(label)}
                          onClick={() => equip(row, label)}
                        >
                          {entry.equipped ? t.unequipShort : t.equipShort}
                        </button>
                      )}
                      {entry.custom?.requiresAttunement && (
                        <button
                          type="button"
                          className="plank tk-plank-m"
                          aria-pressed={entry.attuned}
                          aria-label={entry.attuned ? t.unattune(label) : t.attune(label)}
                          onClick={() => attune(row, label)}
                        >
                          {entry.attuned ? t.unattuneShort : t.attuneShort}
                        </button>
                      )}
                      {entry.charges && (
                        <>
                          <button
                            type="button"
                            className="b tk-round"
                            aria-label={t.useCharge(label)}
                            disabled={entry.charges.current === 0}
                            onClick={() => charge(row, label, -1)}
                          >
                            <span aria-hidden="true">−</span>
                          </button>
                          <button
                            type="button"
                            className="b tk-round"
                            aria-label={t.regainCharge(label)}
                            disabled={entry.charges.current === entry.charges.max}
                            onClick={() => charge(row, label, 1)}
                          >
                            <span aria-hidden="true">+</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="b tk-round tk-round-bad"
                        aria-label={t.remove(label)}
                        title={t.remove(label)}
                        onClick={() => remove(row, label)}
                      >
                        <span aria-hidden="true">✕</span>
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {error && (
            <p role="alert" className="tk-alert">
              {error}
            </p>
          )}
        </Panel>
        <div className="tk-col">
          <Panel as="section" shape="r2" className="tk-load" labelledBy="tk-load" corners={["tr", "bl"]}>
            <SectionHead id="tk-load">{t.loadTitle}</SectionHead>
            <div className="tk-move">
              <span className="tk-move-label">{t.weight}</span>
              <span
                className="tk-track"
                data-over={over}
                role="meter"
                aria-label={t.weight}
                aria-valuemin={0}
                aria-valuemax={eq.capacityKg}
                aria-valuenow={eq.weightKg}
              >
                <span style={{ width: `${loadPct}%` }} />
              </span>
              <span className="tk-move-left soft">{t.weightValue(kg(eq.weightKg), kg(eq.capacityKg))}</span>
            </div>
            {over && <p className="tk-alert">{t.overCapacity}</p>}
            <div className="tk-attune">
              <span className="tk-move-label">{t.attunement}</span>
              <span className="tk-gems" role="img" aria-label={t.attunementValue(eq.attuned)}>
                {[0, 1, 2].map((i) => (
                  <svg key={i} aria-hidden="true" width="22" height="26" viewBox="-11 -13 22 26">
                    <path
                      d="M0 -12 L9 -3 L0 12 L-9 -3 Z"
                      fill={i < eq.attuned ? "#b48cf0" : "none"}
                      stroke={i < eq.attuned ? "#e8d8ff" : "var(--tk-off, #8a6a4a)"}
                      strokeWidth="1.4"
                      strokeDasharray={i < eq.attuned ? "none" : "3 2"}
                    />
                    {i < eq.attuned && (
                      <path
                        d="M-9 -3 H9 M0 -12 L-3 -3 L0 12 L3 -3 Z"
                        stroke="#4a2f78"
                        strokeWidth=".9"
                        fill="none"
                      />
                    )}
                  </svg>
                ))}
              </span>
              <span className="soft tk-small">{t.attunementValue(eq.attuned)}</span>
            </div>
          </Panel>
          <Coins state={state} save={props.save} themed />
        </div>
        <Panel as="section" shape="r2" className="tk-addpanel" labelledBy="tk-add" corners={["tl", "br"]}>
          <SectionHead id="tk-add" extra={<StartingKitButton state={state} pack={pack} save={props.save} />}>
            {t.addTitle}
          </SectionHead>
          <Catalog state={state} pack={pack} save={props.save} onError={setError} themed />
          <CustomItemForm state={state} pack={pack} save={props.save} />
        </Panel>
      </div>
    );
  }

  return (
    <div className="inventory">
      <dl className="facts inventory-summary">
        <div className="fact-row">
          <dt>{t.weight}</dt>
          <dd>
            {t.weightValue(kg(eq.weightKg), kg(eq.capacityKg))}{" "}
            {over && <strong className="alert-inline">{t.overCapacity}</strong>}
          </dd>
        </div>
        <div className="fact-row">
          <dt>{t.attunement}</dt>
          <dd>{t.attunementValue(eq.attuned)}</dd>
        </div>
      </dl>

      <section aria-label={t.title}>
        <h2 className="section-title">{t.title}</h2>
        {eq.entries.length === 0 ? (
          <p className="note">{t.empty}</p>
        ) : (
          <table className="ability-table inventory-table">
            <thead>
              <tr>
                <th scope="col">{t.cols.name}</th>
                <th scope="col">{t.cols.qty}</th>
                <th scope="col">{t.cols.weight}</th>
                <th scope="col">{t.cols.state}</th>
                <th scope="col">{t.cols.actions}</th>
              </tr>
            </thead>
            <tbody>
              {eq.entries.map(({ entry, item, name, weightKg }) => {
                const label = name.pt;
                const equippable = item?.kind === "weapon" || item?.kind === "armor" || !!entry.custom;
                return (
                  <tr key={entry.uid} data-equipped={entry.equipped}>
                    <th scope="row">
                      {label}
                      <span className="note">
                        {" "}
                        {item ? describe(item, state.edition) : t.details.custom}
                        {entry.custom?.note ? ` · ${entry.custom.note}` : ""}
                        {entry.custom?.effects.length ? (
                          <>
                            {" · "}
                            {entry.custom.effects.map((e) => effectText(e, pack)).join(", ")}{" "}
                            <span className="badge origin">Homebrew</span>
                          </>
                        ) : null}
                      </span>
                    </th>
                    <td>
                      <QuantityInput
                        label={t.quantity(label)}
                        value={entry.quantity}
                        onSave={(q) =>
                          run(
                            () =>
                              void props.save(
                                setQuantity(state, entry.uid, q),
                                "item-quantity",
                                t.quantityDone(label, q),
                                { uid: entry.uid, quantity: q },
                              ),
                          )
                        }
                      />
                    </td>
                    <td>{kg(weightKg)}</td>
                    <td>
                      {entry.equipped && <span className="tag">{t.equipped}</span>}{" "}
                      {entry.attuned && <span className="tag">{t.attuned}</span>}{" "}
                      {entry.charges && (
                        <span className="note">{t.charges(entry.charges.current, entry.charges.max)}</span>
                      )}
                    </td>
                    <td className="inventory-actions">
                      {equippable && (
                        <button
                          type="button"
                          className="btn btn-small"
                          aria-pressed={entry.equipped}
                          aria-label={entry.equipped ? t.unequip(label) : t.equip(label)}
                          onClick={() =>
                            run(() => {
                              const r = setEquipped(state, pack, entry.uid, !entry.equipped);
                              const msg = entry.equipped
                                ? t.unequippedDone(label)
                                : r.unequipped
                                  ? t.swapped(label, r.unequipped.pt)
                                  : t.equippedDone(label);
                              void props.save(
                                r.next,
                                entry.equipped ? "item-unequipped" : "item-equipped",
                                msg,
                                { uid: entry.uid },
                              );
                            })
                          }
                        >
                          {entry.equipped ? "Desequipar" : "Equipar"}
                        </button>
                      )}
                      {entry.custom?.requiresAttunement && (
                        <button
                          type="button"
                          className="btn btn-small"
                          aria-pressed={entry.attuned}
                          aria-label={entry.attuned ? t.unattune(label) : t.attune(label)}
                          onClick={() =>
                            run(
                              () =>
                                void props.save(
                                  setAttuned(state, entry.uid, !entry.attuned),
                                  "item-attunement",
                                  entry.attuned ? t.unattunedDone(label) : t.attunedDone(label),
                                  { uid: entry.uid, attuned: !entry.attuned },
                                ),
                            )
                          }
                        >
                          {entry.attuned ? "Desfazer sintonia" : "Sintonizar"}
                        </button>
                      )}
                      {entry.charges && (
                        <>
                          <button
                            type="button"
                            className="btn btn-small"
                            aria-label={t.useCharge(label)}
                            disabled={entry.charges.current === 0}
                            onClick={() =>
                              run(() => {
                                const next = changeCharges(state, entry.uid, -1);
                                const c = next.inventory.find((x) => x.uid === entry.uid)!.charges!;
                                void props.save(
                                  next,
                                  "item-charges",
                                  t.chargesDone(label, c.current, c.max),
                                  { uid: entry.uid, delta: -1 },
                                );
                              })
                            }
                          >
                            −
                          </button>
                          <button
                            type="button"
                            className="btn btn-small"
                            aria-label={t.regainCharge(label)}
                            disabled={entry.charges.current === entry.charges.max}
                            onClick={() =>
                              run(() => {
                                const next = changeCharges(state, entry.uid, 1);
                                const c = next.inventory.find((x) => x.uid === entry.uid)!.charges!;
                                void props.save(
                                  next,
                                  "item-charges",
                                  t.chargesDone(label, c.current, c.max),
                                  { uid: entry.uid, delta: 1 },
                                );
                              })
                            }
                          >
                            +
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="btn btn-small"
                        aria-label={t.remove(label)}
                        onClick={() =>
                          run(
                            () =>
                              void props.save(
                                removeItem(state, entry.uid),
                                "item-removed",
                                t.removed(label),
                                { uid: entry.uid },
                              ),
                          )
                        }
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}
      </section>

      <Coins state={state} save={props.save} />
      <div className="kit-launch">
        <StartingKitButton state={state} pack={pack} save={props.save} />
      </div>
      <Catalog state={state} pack={pack} save={props.save} onError={setError} />
      <CustomItemForm state={state} pack={pack} save={props.save} />
    </div>
  );
}

function QuantityInput(props: {
  label: string;
  value: number;
  onSave: (n: number) => void;
  className?: string;
}) {
  const [v, setV] = useState(String(props.value));
  const n = Number(v);
  const valid = Number.isInteger(n) && n >= 1 && n <= 99_999;
  return (
    <input
      className={props.className ?? "input num inventory-qty"}
      inputMode="numeric"
      aria-label={props.label}
      aria-invalid={!valid || undefined}
      value={v}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => valid && n !== props.value && props.onSave(n)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && valid && n !== props.value) props.onSave(n);
      }}
    />
  );
}

function Coins(props: { state: CharacterState; save: Save; themed?: boolean }) {
  const [coins, setLocal] = useState(props.state.coins);
  const ids = useId();
  const changed = COINS.some((c) => coins[c] !== props.state.coins[c]);
  const valid = COINS.every((c) => Number.isInteger(coins[c]) && coins[c] >= 0);
  const submit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    if (valid) void props.save(setCoins(props.state, coins), "coins-changed", t.coinsSaved, { ...coins });
  };
  if (props.themed)
    return (
      <Panel
        as="form"
        shape="r1"
        className="tk-coins"
        labelledBy="tk-coins"
        corners={["tl", "br"]}
        onSubmit={submit}
      >
        <SectionHead id="tk-coins">{t.coins}</SectionHead>
        <div className="tk-coin-list">
          {COINS.map((c) => (
            <span key={c} className="tk-coin">
              <svg aria-hidden="true" width="34" height="34" viewBox="-17 -17 34 34">
                <circle r="15.5" fill={COIN_METAL[c][0]} stroke={COIN_METAL[c][1]} strokeWidth="1.5" />
                <circle
                  r="12"
                  fill="none"
                  stroke={COIN_METAL[c][1]}
                  strokeOpacity=".6"
                  strokeWidth="1"
                  strokeDasharray="1.5 1.5"
                />
                <text
                  y="4.5"
                  textAnchor="middle"
                  fontSize="11"
                  fontFamily="Cinzel, Georgia, serif"
                  fontWeight="800"
                  fill={COIN_METAL[c][2]}
                >
                  {t.coinShort[c]}
                </text>
              </svg>
              <label htmlFor={`${ids}-${c}`}>{t.coinMetal[c]}</label>
              <input
                id={`${ids}-${c}`}
                className="tk-stone num tk-stone-s"
                inputMode="numeric"
                value={String(coins[c])}
                onChange={(e) => setLocal({ ...coins, [c]: Number(e.target.value.replace(/\D/g, "") || 0) })}
              />
            </span>
          ))}
        </div>
        <button type="submit" className="plank sprout tk-plank-m" disabled={!changed || !valid}>
          {t.saveCoins}
        </button>
      </Panel>
    );
  return (
    <form
      className="coins"
      aria-label={t.coins}
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) void props.save(setCoins(props.state, coins), "coins-changed", t.coinsSaved, { ...coins });
      }}
    >
      <h2 className="section-title">{t.coins}</h2>
      <div className="dice-row">
        {COINS.map((c) => (
          <span key={c} className="coin">
            <label htmlFor={`${ids}-${c}`}>{t.coinNames[c]}</label>
            <input
              id={`${ids}-${c}`}
              className="input num"
              inputMode="numeric"
              value={String(coins[c])}
              onChange={(e) => setLocal({ ...coins, [c]: Number(e.target.value.replace(/\D/g, "") || 0) })}
            />
          </span>
        ))}
        <button type="submit" className="btn" disabled={!changed || !valid}>
          {t.saveCoins}
        </button>
      </div>
    </form>
  );
}

function Catalog(props: {
  state: CharacterState;
  pack: ContentPack;
  save: Save;
  onError: (m: string | null) => void;
  themed?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"all" | "weapon" | "armor" | "gear" | "tool" | "pack">("all");
  const ids = { q: useId(), k: useId() };
  const results = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("pt-BR");
    return props.pack.items
      .filter(
        (i) =>
          kind === "all" ||
          (kind === "tool" || kind === "pack"
            ? i.kind === "gear" && i.category === kind
            : kind === "gear"
              ? i.kind === "gear" && i.category !== "tool" && i.category !== "pack"
              : i.kind === kind),
      )
      .filter(
        (i) => !q || i.name.pt.toLocaleLowerCase("pt-BR").includes(q) || i.name.en.toLowerCase().includes(q),
      )
      .sort((a, b) => a.name.pt.localeCompare(b.name.pt, "pt-BR"));
  }, [props.pack.items, query, kind]);
  const add = (i: Item) => {
    props.onError(null);
    if (i.kind === "gear" && i.contents) {
      const { state, added } = addPack(props.state, props.pack, i.id, newUid);
      void props.save(state, "pack-opened", t.packAdded(i.name.pt, added), { itemId: i.id });
      return;
    }
    void props.save(
      addItem(props.state, props.pack, newUid(), i.id, (i.kind === "gear" && i.bundle) || 1),
      "item-added",
      t.added(i.name.pt),
      { itemId: i.id },
    );
  };
  if (props.themed)
    return (
      <div className="tk-catalog-inv">
        <div className="tk-filters">
          <label htmlFor={ids.q} className="tk-field tk-field-grow">
            <span>{t.search}</span>
            <input id={ids.q} className="tk-input" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <label htmlFor={ids.k} className="tk-field">
            <span>{t.filter}</span>
            <select
              id={ids.k}
              className="tk-input"
              value={kind}
              onChange={(e) => setKind(e.target.value as typeof kind)}
            >
              {(["all", "weapon", "armor", "gear", "tool", "pack"] as const).map((k) => (
                <option key={k} value={k}>
                  {t.filters[k]}
                </option>
              ))}
            </select>
          </label>
        </div>
        {results.length === 0 ? (
          <p className="soft tk-small">{t.noResults}</p>
        ) : (
          <ul className="tk-items tk-catalog-items">
            {results.map((i) => (
              <li key={i.id} className="tk-item">
                <GameIcon icon={itemIcon(i.id)} size={36} />
                <span className="tk-item-text">
                  <strong>{i.name.pt}</strong>
                  <span className="soft">
                    {[
                      describe(i, props.state.edition),
                      i.kind === "gear" && i.contents ? t.packContents(packList(i.contents, props.pack)) : "",
                      kg(i.kind === "gear" && i.bundle ? i.weightKg * i.bundle : i.weightKg),
                      price(i.costCp),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <button
                  type="button"
                  className="plank tk-plank-m"
                  aria-label={i.kind === "gear" && i.contents ? t.addPack(i.name.pt) : t.add(i.name.pt)}
                  onClick={() => add(i)}
                >
                  {t.addShort}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  return (
    <details className="catalog">
      <summary>{t.catalog}</summary>
      <div className="dice-row">
        <label htmlFor={ids.q}>{t.search}</label>
        <input id={ids.q} className="input" value={query} onChange={(e) => setQuery(e.target.value)} />
        <label htmlFor={ids.k}>{t.filter}</label>
        <select
          id={ids.k}
          className="input"
          value={kind}
          onChange={(e) => setKind(e.target.value as typeof kind)}
        >
          {(["all", "weapon", "armor", "gear", "tool", "pack"] as const).map((k) => (
            <option key={k} value={k}>
              {t.filters[k]}
            </option>
          ))}
        </select>
      </div>
      {results.length === 0 ? (
        <p className="note">{t.noResults}</p>
      ) : (
        <ul className="catalog-list">
          {results.map((i) => (
            <li key={i.id}>
              <span>
                <strong>{i.name.pt}</strong>{" "}
                <span className="note">
                  {[
                    describe(i, props.state.edition),
                    i.kind === "gear" && i.contents ? t.packContents(packList(i.contents, props.pack)) : "",
                    kg(i.kind === "gear" && i.bundle ? i.weightKg * i.bundle : i.weightKg),
                    price(i.costCp),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <button
                type="button"
                className="btn btn-small"
                aria-label={i.kind === "gear" && i.contents ? t.addPack(i.name.pt) : t.add(i.name.pt)}
                onClick={() => {
                  props.onError(null);
                  if (i.kind === "gear" && i.contents) {
                    const { state, added } = addPack(props.state, props.pack, i.id, newUid);
                    void props.save(state, "pack-opened", t.packAdded(i.name.pt, added), { itemId: i.id });
                    return;
                  }
                  void props.save(
                    addItem(props.state, props.pack, newUid(), i.id, (i.kind === "gear" && i.bundle) || 1),
                    "item-added",
                    t.added(i.name.pt),
                    { itemId: i.id },
                  );
                }}
              >
                +
              </button>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}

function CustomItemForm(props: { state: CharacterState; pack: ContentPack; save: Save }) {
  const empty = { name: "", weight: "0", qty: "1", charges: "", attune: false, note: "" };
  const [f, setF] = useState(empty);
  const [effects, setEffects] = useState<EffectDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const id = useId();
  return (
    <details className="catalog">
      <summary>{t.customTitle}</summary>
      <form
        className="attack-form"
        aria-label={t.customTitle}
        onSubmit={(e) => {
          e.preventDefault();
          const w = Number(f.weight.replace(",", "."));
          const q = Number(f.qty);
          const c = f.charges.trim() ? Number(f.charges) : null;
          if (
            !f.name.trim() ||
            !(w >= 0) ||
            !Number.isInteger(q) ||
            q < 1 ||
            (c !== null && (!Number.isInteger(c) || c < 1))
          ) {
            setError(t.invalidCustom);
            return;
          }
          const parsed = parseEffects(effects);
          if (!parsed) {
            setError(hb.invalidEffect);
            return;
          }
          setError(null);
          const next = addCustomItem(
            props.state,
            newUid(),
            {
              name: f.name.trim(),
              weightKg: w,
              requiresAttunement: f.attune,
              note: f.note.trim(),
              effects: parsed,
            },
            q,
            c ? { current: c, max: c } : null,
          );
          void props
            .save(next, "item-added", t.added(f.name.trim()), { custom: f.name.trim() })
            .then((ok) => {
              if (ok) {
                setF(empty);
                setEffects([]);
              }
            });
        }}
      >
        <p className="note">{t.customHint}</p>
        <div className="form-grid">
          <label htmlFor={`${id}-n`}>{t.customName}</label>
          <input
            id={`${id}-n`}
            className="input"
            maxLength={60}
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
          <label htmlFor={`${id}-w`}>{t.customWeight}</label>
          <input
            id={`${id}-w`}
            className="input num"
            inputMode="decimal"
            value={f.weight}
            onChange={(e) => setF({ ...f, weight: e.target.value })}
          />
          <label htmlFor={`${id}-q`}>{t.customQty}</label>
          <input
            id={`${id}-q`}
            className="input num"
            inputMode="numeric"
            value={f.qty}
            onChange={(e) => setF({ ...f, qty: e.target.value })}
          />
          <label htmlFor={`${id}-c`}>{t.customCharges}</label>
          <input
            id={`${id}-c`}
            className="input num"
            inputMode="numeric"
            value={f.charges}
            onChange={(e) => setF({ ...f, charges: e.target.value })}
          />
          <label htmlFor={`${id}-o`}>{t.customNote}</label>
          <input
            id={`${id}-o`}
            className="input"
            maxLength={500}
            value={f.note}
            onChange={(e) => setF({ ...f, note: e.target.value })}
          />
        </div>
        <label className="choice-option">
          <input
            type="checkbox"
            checked={f.attune}
            onChange={(e) => setF({ ...f, attune: e.target.checked })}
          />
          <span>{t.customAttune}</span>
        </label>
        <EffectsEditor pack={props.pack} rows={effects} onChange={setEffects} />
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary">
          {t.customAdd}
        </button>
      </form>
    </details>
  );
}
