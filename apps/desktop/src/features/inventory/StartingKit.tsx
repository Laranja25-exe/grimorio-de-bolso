import type { ContentPack, KitEntry, StartingEquipment } from "@dnd/content-schema";
import {
  applyStartingKit,
  kitCandidates,
  kitGold,
  kitProblem,
  kitSlots,
  type CharacterState,
  type KitSelection,
} from "@dnd/rules-engine";
import * as Dialog from "@radix-ui/react-dialog";
import { useId, useState } from "react";
import { useServices } from "../../app/services";
import { common } from "../../i18n/pt-BR/common";
import { kitText as t } from "../../i18n/pt-BR/inventory";
import type { Save } from "../combat/CombatPanel";

/** Equipamento inicial escolhido: o da classe (de entrada) e o do antecedente. */
export interface KitValue {
  cls: KitSelection | null;
  bg: KitSelection | null;
}

/** Os kits do personagem: o da primeira classe (a de entrada) e o do antecedente. */
export function kitsOf(state: CharacterState, pack: ContentPack) {
  const cls = pack.classes.find((c) => c.id === state.classes[0]?.classId);
  const bg = pack.backgrounds.find((b) => b.id === state.backgroundId);
  return {
    cls: cls ? { name: cls.name.pt, kit: cls.startingEquipment ?? null } : null,
    bg: bg ? { name: bg.name.pt, kit: bg.startingEquipment ?? null } : null,
  };
}

type ItemsSelection = Extract<KitSelection, { mode: "items" }>;

/** Começa na primeira opção de cada grupo, com as vagas "à sua escolha" vazias. */
export function emptySelection(kit: StartingEquipment | null): ItemsSelection | null {
  if (!kit) return null;
  return {
    mode: "items",
    groups: kit.groups.map((g) => ({ option: 0, picks: kitSlots(g.options[0]!.items).map(() => "") })),
  };
}

export function initialKitValue(state: CharacterState, pack: ContentPack): KitValue {
  const k = kitsOf(state, pack);
  return { cls: emptySelection(k.cls?.kit ?? null), bg: emptySelection(k.bg?.kit ?? null) };
}

/** O que ainda falta escolher, em texto, ou `null` quando está tudo escolhido. */
export function kitValueProblem(state: CharacterState, pack: ContentPack, value: KitValue): string | null {
  const k = kitsOf(state, pack);
  for (const [part, sel] of [
    [k.cls, value.cls],
    [k.bg, value.bg],
  ] as const) {
    if (!part?.kit || !sel) continue;
    const p = kitProblem(pack, part.kit, sel);
    if (p) return `${part.name}: ${p}`;
  }
  return null;
}

/** Coloca o equipamento escolhido na ficha (classe e antecedente). */
export function applyKitValue(state: CharacterState, pack: ContentPack, value: KitValue): CharacterState {
  const k = kitsOf(state, pack);
  const uid = () => crypto.randomUUID();
  let next = state;
  if (k.cls?.kit && value.cls) next = applyStartingKit(next, pack, k.cls.kit, value.cls, uid);
  if (k.bg?.kit && value.bg) next = applyStartingKit(next, pack, k.bg.kit, value.bg, uid);
  return next;
}

function entryText(pack: ContentPack, e: KitEntry): string {
  if ("any" in e)
    return t.yourChoice(e.quantity > 1 ? t.anyMany(e.quantity, t.anyPlural[e.any]) : t.any[e.any]);
  const name = "item" in e ? (pack.items.find((i) => i.id === e.item)?.name.pt ?? e.item) : e.name.pt;
  return e.quantity > 1 ? `${e.quantity} × ${name}` : name;
}

function optionText(pack: ContentPack, items: KitEntry[], gp: number): string {
  const parts = items.map((e) => entryText(pack, e));
  if (gp) parts.push(t.gp(gp));
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} e ${parts.at(-1)}` : (parts[0] ?? "");
}

/** Escolha do equipamento inicial de uma parte (classe ou antecedente). */
function KitPart(props: {
  title: string;
  kit: StartingEquipment | null;
  pack: ContentPack;
  value: KitSelection | null;
  onChange: (v: KitSelection) => void;
}) {
  const { kit, pack, value } = props;
  const { rng } = useServices();
  const base = useId();
  if (!kit || !value) {
    return (
      <section className="kit-part" aria-label={props.title}>
        <h3>{props.title}</h3>
        <p className="note">{t.none}</p>
      </section>
    );
  }
  const items: ItemsSelection = value.mode === "items" ? value : emptySelection(kit)!;
  const setItems = (groups: ItemsSelection["groups"]) => props.onChange({ mode: "items", groups });
  const w = kit.wealth;
  const rollWealth = () => {
    if (!w) return;
    let sum = 0;
    for (let i = 0; i < w.count; i++) sum += rng.roll(w.sides);
    props.onChange({ mode: "wealth", gp: sum * w.multiplier });
  };

  return (
    <section className="kit-part" aria-label={props.title}>
      <h3>{props.title}</h3>
      {w && (
        <fieldset className="kit-mode">
          <legend className="visually-hidden">{t.modeLegend}</legend>
          <label>
            <input
              type="radio"
              name={`${base}-mode`}
              checked={value.mode === "items"}
              onChange={() => props.onChange(items)}
            />
            {t.useItems}
          </label>
          <label>
            <input
              type="radio"
              name={`${base}-mode`}
              checked={value.mode === "wealth"}
              onChange={() => props.onChange({ mode: "wealth", gp: 0 })}
            />
            {t.useWealth(`${w.count}d${w.sides}${w.multiplier > 1 ? ` × ${w.multiplier}` : ""}`)}
          </label>
        </fieldset>
      )}
      {value.mode === "wealth" && w ? (
        <div className="kit-wealth">
          <label htmlFor={`${base}-gp`}>{t.wealthAmount}</label>
          <input
            id={`${base}-gp`}
            className="input num"
            inputMode="numeric"
            value={value.gp || ""}
            onChange={(e) => props.onChange({ mode: "wealth", gp: Number(e.target.value) || 0 })}
          />
          <button type="button" className="btn" onClick={rollWealth}>
            {t.roll}
          </button>
        </div>
      ) : (
        kit.groups.map((g, gi) => {
          const choice = items.groups[gi]!;
          const option = g.options[choice.option]!;
          const slots = kitSlots(option.items);
          return (
            <fieldset key={gi} className="kit-group">
              <legend>{g.options.length > 1 ? t.chooseOne : t.always}</legend>
              {g.options.length > 1 ? (
                g.options.map((o, oi) => (
                  <label key={oi} className="kit-option">
                    <input
                      type="radio"
                      name={`${base}-g${gi}`}
                      checked={choice.option === oi}
                      onChange={() =>
                        setItems(
                          items.groups.map((c, i) =>
                            i === gi ? { option: oi, picks: kitSlots(o.items).map(() => "") } : c,
                          ),
                        )
                      }
                    />
                    <span>
                      {g.options.length <= 3 && <strong>{t.letter(oi)}</strong>}{" "}
                      {optionText(pack, o.items, o.gp)}
                    </span>
                  </label>
                ))
              ) : (
                <p className="kit-fixed">{optionText(pack, option.items, option.gp)}</p>
              )}
              {slots.map((cat, si) => (
                <div key={si} className="kit-pick">
                  <label htmlFor={`${base}-g${gi}-s${si}`}>{t.pick(t.any[cat])}</label>
                  <select
                    id={`${base}-g${gi}-s${si}`}
                    className="input"
                    value={choice.picks[si] ?? ""}
                    onChange={(e) =>
                      setItems(
                        items.groups.map((c, i) =>
                          i === gi
                            ? { ...c, picks: c.picks.map((p, k) => (k === si ? e.target.value : p)) }
                            : c,
                        ),
                      )
                    }
                  >
                    <option value="">{t.choose}</option>
                    {kitCandidates(pack, cat).map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.name.pt}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </fieldset>
          );
        })
      )}
      {value.mode === "items" && <p className="note">{t.goldTotal(kitGold(kit, value))}</p>}
    </section>
  );
}

/** Escolha do equipamento inicial da classe e do antecedente (criação e inventário). */
export function StartingKitPicker(props: {
  state: CharacterState;
  pack: ContentPack;
  value: KitValue;
  onChange: (v: KitValue) => void;
}) {
  const k = kitsOf(props.state, props.pack);
  return (
    <div className="kit">
      <p className="note">{t.help}</p>
      {k.cls && (
        <KitPart
          title={t.classTitle(k.cls.name)}
          kit={k.cls.kit}
          pack={props.pack}
          value={props.value.cls}
          onChange={(cls) => props.onChange({ ...props.value, cls })}
        />
      )}
      {k.bg && (
        <KitPart
          title={t.bgTitle(k.bg.name)}
          kit={k.bg.kit}
          pack={props.pack}
          value={props.value.bg}
          onChange={(bg) => props.onChange({ ...props.value, bg })}
        />
      )}
    </div>
  );
}

/** Botão do inventário: escolher e adicionar o equipamento inicial a um personagem já criado. */
export function StartingKitButton(props: { state: CharacterState; pack: ContentPack; save: Save }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="btn">{t.open}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="dialog kit-dialog" aria-describedby={undefined}>
          <KitDialogBody {...props} close={() => setOpen(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function KitDialogBody(props: { state: CharacterState; pack: ContentPack; save: Save; close: () => void }) {
  const [value, setValue] = useState<KitValue>(() => initialKitValue(props.state, props.pack));
  const [busy, setBusy] = useState(false);
  const problem = kitValueProblem(props.state, props.pack, value);
  const add = async () => {
    setBusy(true);
    try {
      const next = applyKitValue(props.state, props.pack, value);
      await props.save(next, "starting-equipment", t.added(next.coins.gp - props.state.coins.gp));
      props.close();
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Dialog.Title>{t.title}</Dialog.Title>
      {props.state.inventory.length > 0 && <p className="note">{t.adds}</p>}
      <StartingKitPicker state={props.state} pack={props.pack} value={value} onChange={setValue} />
      {problem && (
        <p className="note" role="status">
          {problem}
        </p>
      )}
      <div className="dialog-actions">
        <Dialog.Close className="btn" type="button">
          {common.cancel}
        </Dialog.Close>
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || !!problem}
          onClick={() => void add()}
        >
          {t.add}
        </button>
      </div>
    </>
  );
}
