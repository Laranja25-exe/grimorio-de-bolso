import * as Dialog from "@radix-ui/react-dialog";
import type { ContentPack } from "@dnd/content-schema";
import {
  deriveSheet,
  planLongRest,
  planShortRest,
  type CharacterState,
  type RestPlan,
} from "@dnd/rules-engine";
import { useId, useMemo, useState } from "react";
import { useServices } from "../../app/services";
import { signed } from "../../i18n/pt-BR/common";
import { resourcesText as t } from "../../i18n/pt-BR/resources";

/**
 * Tela de descanso com prévia "antes → depois" (prompt mestre §10). O motor calcula o plano;
 * nada é gravado antes de "Concluir". No curto, os dados de vida são gastos um a um (dado do app ou
 * valor de um dado físico).
 */
export function RestDialog(props: {
  kind: "short" | "long";
  state: CharacterState;
  pack: ContentPack;
  onClose: () => void;
  onConfirm: (next: CharacterState, payload: Record<string, unknown>) => Promise<void>;
}) {
  const { rng } = useServices();
  const { state, pack, kind } = props;
  const [rolls, setRolls] = useState<Array<{ die: number; roll: number }>>([]);
  /** Canção do Descanso (Bardo 2014): o dado extra, só depois de gastar algum Dado de Vida. */
  const [songRoll, setSongRoll] = useState<number | null>(null);
  const song = useMemo(
    () => (kind === "short" ? deriveSheet(state, pack).songOfRest : null),
    [kind, state, pack],
  );
  const [busy, setBusy] = useState(false);
  const plan: RestPlan = useMemo(
    () =>
      kind === "short"
        ? planShortRest(state, pack, rolls, rolls.length ? songRoll : null)
        : planLongRest(state, pack),
    [kind, state, pack, rolls, songRoll],
  );
  const sheetNow = useMemo(() => deriveSheet(plan.next, pack), [plan.next, pack]);

  return (
    <Dialog.Root open onOpenChange={(open) => !open && props.onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="dialog rest-dialog">
          <Dialog.Title>{kind === "short" ? t.shortTitle : t.longTitle}</Dialog.Title>
          <Dialog.Description>
            {kind === "short" ? `${t.shortIntro} ${t.shortMin(state.edition)}` : t.longIntro(state.edition)}
          </Dialog.Description>

          {plan.refused && (
            <p role="alert" className="alert">
              {t.refused(plan.refused.pt)}
            </p>
          )}

          {kind === "short" && !plan.refused && (
            <div className="rest-dice">
              {sheetNow.hitDice.every((h) => h.available === 0) && <p className="note">{t.noDiceLeft}</p>}
              {sheetNow.hitDice
                .filter((h) => h.available > 0)
                .map((h) => (
                  <HitDieRoller
                    key={h.die}
                    die={h.die}
                    onRoll={(roll) => setRolls((r) => [...r, { die: h.die, roll }])}
                    roll={() => rng.roll(h.die)}
                  />
                ))}
              {plan.spends.length > 0 && (
                <>
                  <ol className="history-list">
                    {plan.spends.map((s, i) => (
                      <li key={i}>{t.spendLine(s.die, s.roll, signed(s.con), s.healed)}</li>
                    ))}
                  </ol>
                  <button
                    type="button"
                    className="btn btn-small"
                    onClick={() => setRolls((r) => r.slice(0, -1))}
                  >
                    {t.undoLast}
                  </button>
                </>
              )}
              {song && plan.spends.length > 0 && (
                <div className="rest-song">
                  <p className="note">{t.songIntro(song.source.name.pt, song.die)}</p>
                  {plan.song ? (
                    <p>
                      {t.songRolled(song.source.name.pt, plan.song.roll)}{" "}
                      <button type="button" className="btn btn-small" onClick={() => setSongRoll(null)}>
                        {t.undoLast}
                      </button>
                    </p>
                  ) : (
                    <HitDieRoller
                      die={song.die}
                      roll={() => rng.roll(song.die)}
                      onRoll={(v) => setSongRoll(v)}
                    />
                  )}
                </div>
              )}
            </div>
          )}

          <Preview plan={plan} />

          <div className="dialog-actions">
            <Dialog.Close className="btn">{t.cancel}</Dialog.Close>
            <button
              type="button"
              className="btn btn-primary"
              disabled={plan.refused !== null || busy}
              onClick={async () => {
                setBusy(true);
                await props.onConfirm(plan.next, {
                  hitPoints: plan.hitPoints,
                  spends: plan.spends.map((s) => ({ die: s.die, roll: s.roll, healed: s.healed })),
                  song: plan.song ? { die: plan.song.die, roll: plan.song.roll } : null,
                  resources: plan.resources.map((r) => r.id),
                  spellSlots: plan.spellSlots.map((r) => r.name.pt),
                });
                setBusy(false);
              }}
            >
              {kind === "short" ? t.confirmShort : t.confirmLong}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function HitDieRoller(props: { die: number; roll: () => number; onRoll: (roll: number) => void }) {
  const [manual, setManual] = useState("");
  const [error, setError] = useState<string | null>(null);
  const id = useId();
  return (
    <div className="dice-row">
      <button type="button" className="btn" onClick={() => props.onRoll(props.roll())}>
        {t.rollDie(props.die)}
      </button>
      <label htmlFor={id}>{t.manualLabel(props.die)}</label>
      <input
        id={id}
        className="input resource-amount"
        inputMode="numeric"
        value={manual}
        onChange={(e) => setManual(e.target.value)}
      />
      <button
        type="button"
        className="btn btn-small"
        disabled={!manual.trim()}
        onClick={() => {
          const v = Number(manual);
          if (!Number.isInteger(v) || v < 1 || v > props.die) {
            setError(t.manualInvalid(props.die));
            return;
          }
          setError(null);
          setManual("");
          props.onRoll(v);
        }}
      >
        {t.useManual}
      </button>
      {error && (
        <span role="alert" className="alert">
          {error}
        </span>
      )}
    </div>
  );
}

function Preview({ plan }: { plan: RestPlan }) {
  const rows: Array<[string, string, string]> = [];
  if (plan.hitPoints.before !== plan.hitPoints.after) {
    rows.push([
      t.rowHp,
      `${plan.hitPoints.before}/${plan.hitPoints.max}`,
      `${plan.hitPoints.after}/${plan.hitPoints.max}`,
    ]);
  }
  if (plan.temporary.before !== plan.temporary.after) {
    rows.push([t.rowTemp, String(plan.temporary.before), String(plan.temporary.after)]);
  }
  if (plan.exhaustion.before !== plan.exhaustion.after) {
    rows.push([t.rowExhaustion, String(plan.exhaustion.before), String(plan.exhaustion.after)]);
  }
  for (const h of plan.hitDice) {
    if (h.before !== h.after)
      rows.push([t.rowDice(h.die), `${h.before}/${h.count}`, `${h.after}/${h.count}`]);
  }
  for (const r of plan.resources) rows.push([r.name.pt, `${r.before}/${r.max}`, `${r.after}/${r.max}`]);
  for (const r of plan.spellSlots) rows.push([r.name.pt, `${r.before}/${r.max}`, `${r.after}/${r.max}`]);
  return (
    <section aria-label={t.preview}>
      <h3 className="mini-title">{t.preview}</h3>
      {rows.length === 0 ? (
        <p className="note">{t.nothingChanges}</p>
      ) : (
        <table className="ability-table rest-preview">
          <thead>
            <tr>
              <th scope="col">{t.colWhat}</th>
              <th scope="col">{t.colBefore}</th>
              <th scope="col">{t.colAfter}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([what, before, after]) => (
              <tr key={what}>
                <th scope="row">{what}</th>
                <td>{before}</td>
                <td>
                  <span aria-hidden="true">→ </span>
                  {after}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
