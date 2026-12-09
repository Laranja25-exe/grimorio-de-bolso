import type { ContentPack, Spell } from "@dnd/content-schema";
import {
  deriveSheet,
  forgetSpell,
  learnSpell,
  setPrepared,
  SpellError,
  type CastingClass,
  type CharacterState,
  type DerivedSheet,
} from "@dnd/rules-engine";
import { useId, useState } from "react";
import { pickerText as t, SCHOOL_NAMES, spellsText } from "../../i18n/pt-BR/spells";
import { withBookMark } from "../creation/draft";
import { FeatSpellSetup } from "./FeatSpellSetup";

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Escolha de magias na criação e ao subir de nível: para cada classe que conjura, quantas magias
 * cabem (truques, conhecidas/preparadas, grimório do Mago) e a lista da classe até o círculo que ela
 * já conjura. Toda conta e todo limite vêm do motor (o mesmo da aba Magias); a tela só marca.
 */
export function SpellPicker(props: {
  state: CharacterState;
  pack: ContentPack;
  onChange: (next: CharacterState) => void;
  /** Ficha antes de subir de nível: mostra o que este nível acrescenta. */
  before?: DerivedSheet;
}) {
  const sheet = deriveSheet(props.state, props.pack);
  const casters = sheet.spellcasting.classes;
  if (!casters.length && !sheet.spellcasting.featSetup.length) return <p className="empty">{t.none}</p>;
  return (
    <div className="spell-picker">
      <p className="hint">{t.intro}</p>
      <FeatSpellSetup
        state={props.state}
        pack={props.pack}
        sheet={sheet}
        apply={(next) => props.onChange(next)}
      />
      {casters.map((c) => (
        <CasterPicker key={c.classId} {...props} sheet={sheet} caster={c} />
      ))}
    </div>
  );
}

function CasterPicker(props: {
  state: CharacterState;
  pack: ContentPack;
  onChange: (next: CharacterState) => void;
  before?: DerivedSheet;
  sheet: DerivedSheet;
  caster: CastingClass;
}) {
  const { state, pack, caster, sheet } = props;
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const ids = { title: useId(), search: useId() };
  const prev = props.before?.spellcasting.classes.find((c) => c.classId === caster.classId);
  const book = caster.spellbook !== null;
  const always = new Set(
    sheet.spellcasting.alwaysPrepared.filter((a) => a.classId === caster.classId).map((a) => a.spellId),
  );
  const mine = new Map(state.spells.filter((s) => s.classId === caster.classId).map((s) => [s.spellId, s]));

  const q = fold(query.trim());
  const list = pack.spells
    .filter(
      (s) =>
        (s.classes.includes(caster.spellList) ||
          caster.extraLists.some((l) => s.classes.includes(l)) ||
          caster.expanded.includes(s.id)) &&
        s.level <= caster.maxSpellLevel &&
        !always.has(s.id) &&
        (!q || fold(s.name.pt).includes(q) || fold(s.name.en).includes(q)),
    )
    .sort((a, b) => a.level - b.level || a.name.pt.localeCompare(b.name.pt, "pt-BR"));

  const run = (fn: () => CharacterState) => {
    setError(null);
    try {
      props.onChange(fn());
    } catch (e) {
      if (e instanceof SpellError) setError(e.message);
      else throw e;
    }
  };
  const cantripsFull = caster.cantrips.chosen >= caster.cantrips.max;
  const spellsFull = caster.spells.chosen >= caster.spells.max;

  const toggle = (s: Spell) => {
    if (mine.has(s.id)) return run(() => forgetSpell(state, caster.classId, s.id));
    // Mago: entra no grimório sem preparar (prepara-se depois, até o limite).
    return run(() => learnSpell(state, pack, caster.classId, s.id, !book));
  };

  const groups = new Map<number, Spell[]>();
  for (const s of list) groups.set(s.level, [...(groups.get(s.level) ?? []), s]);

  return (
    <section className="caster-picker" aria-labelledby={ids.title}>
      <h3 id={ids.title}>
        {caster.feat ? caster.name.pt : t.heading(caster.name.pt, caster.classLevel)} ·{" "}
        <span className="muted">{spellsText.maxCircle(caster.maxSpellLevel)}</span>
      </h3>
      <ul className="picker-counts" aria-live="polite">
        <li data-done={cantripsFull}>
          {t.cantrips(caster.cantrips.chosen, caster.cantrips.max)}
          {prev && caster.cantrips.max > prev.cantrips.max && (
            <span className="badge">{t.gained(caster.cantrips.max - prev.cantrips.max)}</span>
          )}
        </li>
        <li data-done={spellsFull}>
          {caster.mode === "known"
            ? t.known(caster.spells.chosen, caster.spells.max)
            : t.prepared(caster.spells.chosen, caster.spells.max)}
          {prev && caster.spells.max > prev.spells.max && (
            <span className="badge">{t.gained(caster.spells.max - prev.spells.max)}</span>
          )}
        </li>
        {caster.spellbook && (
          <li data-done={caster.spellbook.count >= caster.spellbook.fromLevels}>
            {t.spellbook(caster.spellbook.count, caster.spellbook.fromLevels)}
          </li>
        )}
        {prev && caster.maxSpellLevel > prev.maxSpellLevel && <li>{t.newCircle(caster.maxSpellLevel)}</li>}
        {caster.schools && (
          <li data-done={caster.schools.anySchoolUsed >= caster.schools.anySchool}>
            {t.schools(
              caster.schools.schools.map((x) => (SCHOOL_NAMES[state.edition][x] ?? x).toLowerCase()),
              caster.schools.anySchoolUsed,
              caster.schools.anySchool,
            )}
          </li>
        )}
      </ul>
      {caster.spellbook && <p className="hint">{t.spellbookHint}</p>}
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      <label htmlFor={ids.search} className="visually-hidden">
        {t.search(caster.name.pt)}
      </label>
      <input
        id={ids.search}
        className="input"
        type="search"
        placeholder={t.search(caster.name.pt)}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {caster.grants.map((g) => (
        <GrantPicker key={g.id} grant={g} caster={caster} state={state} pack={pack} run={run} />
      ))}
      {caster.arcanum.map((a) => {
        const options = pack.spells
          .filter((sp) => sp.level === a.level && sp.classes.includes(caster.spellList))
          .sort((x, y) => x.name.pt.localeCompare(y.name.pt, "pt-BR"));
        return (
          <fieldset key={`arcanum-${a.level}`} className="picker-group">
            <legend>{t.arcanum(a.level)}</legend>
            <p className="hint">{t.arcanumHint}</p>
            <ul>
              {options.map((sp) => (
                <li key={sp.id}>
                  <label>
                    <input
                      type="radio"
                      name={`${ids.title}-arcanum-${a.level}`}
                      checked={a.spellId === sp.id}
                      onChange={() =>
                        run(() => {
                          const cleared = a.spellId ? forgetSpell(state, caster.classId, a.spellId) : state;
                          return learnSpell(cleared, pack, caster.classId, sp.id, false);
                        })
                      }
                    />{" "}
                    {withBookMark(sp.id, sp.name.pt)}
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        );
      })}
      {[...groups].map(([level, spells]) => {
        const full = level === 0 ? cantripsFull : !book && spellsFull;
        return (
          <fieldset key={level} className="picker-group">
            <legend>{level === 0 ? spellsText.cantripLevel : spellsText.circle(level)}</legend>
            <ul>
              {spells.map((s) => {
                const entry = mine.get(s.id);
                const checked = Boolean(entry);
                return (
                  <li key={s.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={checked}
                        // Cheio: só dá para tirar (a mensagem diz o limite).
                        aria-disabled={!checked && full}
                        onChange={() => toggle(s)}
                      />{" "}
                      {withBookMark(s.id, s.name.pt)}
                    </label>
                    {book && checked && level > 0 && (
                      <label className="picker-prepare">
                        <input
                          type="checkbox"
                          checked={entry!.prepared}
                          onChange={() =>
                            run(() => setPrepared(state, pack, caster.classId, s.id, !entry!.prepared))
                          }
                        />{" "}
                        {t.prepare}
                      </label>
                    )}
                  </li>
                );
              })}
            </ul>
          </fieldset>
        );
      })}
    </section>
  );
}

/** Segredos Mágicos / Descobertas Mágicas: magias de outras listas, com a conta da característica. */
function GrantPicker(props: {
  grant: CastingClass["grants"][number];
  caster: CastingClass;
  state: CharacterState;
  pack: ContentPack;
  run: (fn: () => CharacterState) => void;
}) {
  const { grant, caster, state, pack } = props;
  const [query, setQuery] = useState("");
  const searchId = useId();
  const mine = state.spells.filter((s) => s.classId === caster.classId && s.grant === grant.id);
  const q = fold(query.trim());
  const fromLists = (s: Spell) => grant.from === "any" || grant.from.some((l) => s.classes.includes(l));
  // Mostra as já escolhidas e, com busca, as que dá para pegar (até o círculo que a classe conjura).
  const options = pack.spells
    .filter(
      (s) =>
        mine.some((m) => m.spellId === s.id) ||
        (q.length >= 2 && fromLists(s) && s.level <= caster.maxSpellLevel && fold(s.name.pt).includes(q)),
    )
    .sort((a, b) => a.level - b.level || a.name.pt.localeCompare(b.name.pt, "pt-BR"))
    .slice(0, 40);
  const full = grant.used >= grant.max;
  return (
    <fieldset className="picker-group">
      <legend>{t.grant(grant.name.pt, grant.used, grant.max)}</legend>
      <p className="hint">{t.grantHint(grant.from === "any", grant.counts)}</p>
      <label htmlFor={searchId} className="visually-hidden">
        {t.grantSearch(grant.name.pt)}
      </label>
      <input
        id={searchId}
        className="input"
        type="search"
        placeholder={t.grantSearch(grant.name.pt)}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ul>
        {options.map((s) => {
          const checked = mine.some((m) => m.spellId === s.id);
          const other =
            !checked && state.spells.some((m) => m.classId === caster.classId && m.spellId === s.id);
          return (
            <li key={s.id}>
              <label>
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={other}
                  aria-disabled={!checked && full}
                  onChange={() =>
                    props.run(() =>
                      checked
                        ? forgetSpell(state, caster.classId, s.id)
                        : learnSpell(state, pack, caster.classId, s.id, true, grant.id),
                    )
                  }
                />{" "}
                {withBookMark(s.id, s.name.pt)} (
                {s.level === 0 ? spellsText.cantripLevel : spellsText.circle(s.level)})
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
