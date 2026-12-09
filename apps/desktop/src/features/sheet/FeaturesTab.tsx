import { Fragment, useState } from "react";
import type { ContentPack } from "@dnd/content-schema";
import {
  choiceOptions,
  collect,
  featureGroups,
  planLevelUp,
  type ActiveChoice,
  type CharacterState,
  type FeatureGroup,
} from "@dnd/rules-engine";
import { ChoiceField } from "../creation/ChoiceField";
import { sheetText } from "../../i18n/pt-BR/sheet";
import { optionLabel } from "../creation/draft";
import { BookText } from "../books/BookText";
import { featureKey } from "../books/link";
import { useSheetLayout } from "../../app/layout";
import { Panel, SectionHead } from "./themed/kit";
import {
  classEmblem,
  featIcon,
  featureIcon,
  GameIcon,
  raceIcon,
  traitIcon,
  type IconSpec,
} from "./themed/gameicons/GameIcon";

const t = sheetText.features;

/**
 * Aba Características (prompt mestre §8): tudo o que o personagem tem, por origem e nível, com o
 * status do efeito (aplicado/parcial/pendente) e as escolhas feitas — e o que vem no próximo nível.
 */
export function FeaturesTab(props: {
  state: CharacterState;
  pack: ContentPack;
  /** Grava uma troca de escolha (Maestria em Arma, trocada após um Descanso Longo). */
  save?: (next: CharacterState, eventType: string, okText: string) => Promise<boolean>;
}) {
  const { state, pack } = props;
  const collected = collect(state, pack);
  const groups = featureGroups(state, pack);
  const next = sheetNext(state, pack);
  const themed = useSheetLayout() === "themed";
  const raceId = state.race.raceId;
  const featSummary = (entryId: string) =>
    pack.feats.find((f) => f.id === (entryId.split(":").pop() ?? entryId))?.summary ?? null;
  const iconOf = (g: FeatureGroup, entryId: string): IconSpec => {
    if (g.kind === "class" || g.kind === "subclass") return featureIcon(g.classId ?? "", entryId);
    if (g.kind === "feat") return featIcon(entryId.split(":").pop() ?? entryId);
    return traitIcon(raceId, entryId);
  };
  const headIcon = (g: FeatureGroup): IconSpec | null =>
    g.kind === "class" ? classEmblem(g.classId ?? "") : g.kind === "race" ? raceIcon(raceId) : null;

  if (themed) {
    const panels = groups.map((g, gi) => {
      const id = `tkf-${g.kind}-${gi}`;
      return (
        <Panel
          key={`${g.kind}-${g.title.en}`}
          as="section"
          shape={gi % 2 ? "r2" : "r1"}
          className="tk-feat-group"
          labelledBy={id}
        >
          <div className="tk-feat-top">
            {headIcon(g) && <GameIcon icon={headIcon(g)!} size={40} />}
            <SectionHead id={id}>
              <span className="tk-kind">{t.kinds[g.kind]}</span> {g.title.pt}
            </SectionHead>
          </div>
          <ul className="tk-feats">
            {g.entries.map((e) => (
              <li key={e.id} className="tk-feat" data-status={e.mechanics}>
                <div className="tk-feat-head">
                  <GameIcon icon={iconOf(g, e.id)} size={46} />
                  <span className="tk-feat-name">
                    <strong>{e.name.pt}</strong>
                    {e.level !== null && <span className="soft tk-feat-level">{t.level(e.level)}</span>}
                  </span>
                  <span className="tk-feat-status" data-status={e.mechanics} title={t.status[e.mechanics]}>
                    <svg aria-hidden="true" width="12" height="14" viewBox="0 0 26 30">
                      <path
                        d="M13 2 C22 10 24 18 13 28 C2 18 4 10 13 2 Z"
                        fill={
                          e.mechanics === "complete"
                            ? "var(--tk-accent, #8fbf6a)"
                            : e.mechanics === "partial"
                              ? "url(#tk-half)"
                              : "none"
                        }
                        stroke={
                          e.mechanics === "none"
                            ? "var(--tk-soft, #b9c4a8)"
                            : e.mechanics === "pending"
                              ? "var(--tk-gold-dim, #d8b56a)"
                              : "var(--tk-accent, #8fbf6a)"
                        }
                        strokeWidth="2.4"
                        strokeDasharray={e.mechanics === "pending" ? "4 3" : "none"}
                      />
                    </svg>
                    <span>{t.statusShort[e.mechanics]}</span>
                  </span>
                </div>
                {g.kind === "feat" && featSummary(e.id) && (
                  <p className="tk-feat-summary">{featSummary(e.id)}</p>
                )}
                {e.choices.map(({ choice, answer }) => (
                  <Fragment key={choice.id}>
                    <p className="tk-feat-choice">
                      <span>{t.chosen}:</span>{" "}
                      {answer.length ? (
                        summarize(answer, (oid) => optionLabel(choice, oid, pack))
                      ) : (
                        <em>{t.notChosen}</em>
                      )}
                    </p>
                    {choice.type === "weapon_mastery" && props.save && (
                      <MasteryEditor
                        active={collected.choices.find((c) => c.choice.id === choice.id)}
                        state={state}
                        pack={pack}
                        save={props.save}
                      />
                    )}
                    {choice.type === "option" &&
                      choice.classId &&
                      [...new Set(answer)]
                        .filter((oid) => oid.startsWith("livro-"))
                        .map((oid) => (
                          <BookText
                            key={oid}
                            edition={state.edition}
                            kind="feature"
                            entityKey={featureKey(choice.classId!, oid)}
                            name={choice.options.find((o) => o.id === oid)?.name.pt ?? oid}
                            preview
                          />
                        ))}
                  </Fragment>
                ))}
                {bookKey(g, e.id) && (
                  <BookText
                    edition={state.edition}
                    kind={g.kind === "feat" ? "feat" : "feature"}
                    entityKey={bookKey(g, e.id)!}
                    name={e.name.pt}
                    preview
                  />
                )}
              </li>
            ))}
          </ul>
        </Panel>
      );
    });
    const sizes = groups.map((g) => 2 + g.entries.reduce((n, e) => n + 1 + e.choices.length * 0.5, 0));
    const cols: [number[], number[]] = [[], []];
    const load = [0, 0];
    sizes.forEach((sz, i) => {
      const c = load[0]! <= load[1]! ? 0 : 1;
      cols[c].push(i);
      load[c]! += sz;
    });
    const nextPanel = (
      <Panel as="section" shape="r2" className="tk-feat-group tk-feat-next" labelledBy="tkf-next">
        <SectionHead id="tkf-next">{next ? t.next(next.characterLevel) : t.nextTitle}</SectionHead>
        {!next ? (
          <p className="soft tk-small">{t.maxLevel}</p>
        ) : next.gained.length === 0 && !next.improvement && !next.choosesSubclass ? (
          <p className="soft tk-small">{t.nextNone}</p>
        ) : (
          <ul className="tk-sprouts">
            {next.choosesSubclass && <li>{next.cls.subclassLabel.pt}</li>}
            {next.gained.map(({ feature }) => (
              <li key={feature.id}>{feature.name.pt}</li>
            ))}
            {next.improvement && (
              <li>
                {state.edition === "2014"
                  ? "Incremento no Valor de Habilidade"
                  : "Aumento no Valor de Atributo"}
              </li>
            )}
          </ul>
        )}
      </Panel>
    );
    return (
      <div className="tk-feat-cols">
        <div className="tk-col">{cols[0].map((i) => panels[i])}</div>
        <div className="tk-col">
          {cols[1].map((i) => panels[i])}
          {nextPanel}
        </div>
        <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
          <defs>
            <linearGradient id="tk-half" x1="0" y1="0" x2="1" y2="0">
              <stop offset=".5" stopColor="var(--tk-gold-dim, #d8b56a)" />
              <stop offset=".5" stopColor="transparent" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    );
  }

  return (
    <div className="features">
      {groups.map((g) => (
        <section key={`${g.kind}-${g.title.en}`} aria-labelledby={`fg-${g.kind}`} className="feature-group">
          <h2 id={`fg-${g.kind}`}>
            <span className="feature-kind">{t.kinds[g.kind]}</span> {g.title.pt}
          </h2>
          <ul>
            {g.entries.map((e) => (
              <li key={e.id} className="feature" data-status={e.mechanics}>
                <div className="feature-head">
                  {e.level !== null && <span className="feature-level">{t.level(e.level)}</span>}
                  <strong>{e.name.pt}</strong>
                  <span className="feature-status">{t.status[e.mechanics]}</span>
                </div>
                {bookKey(g, e.id) && (
                  <BookText
                    edition={state.edition}
                    kind={g.kind === "feat" ? "feat" : "feature"}
                    entityKey={bookKey(g, e.id)!}
                    name={e.name.pt}
                  />
                )}
                {e.choices.map(({ choice, answer }) => (
                  <Fragment key={choice.id}>
                    <p className="feature-choice">
                      {t.chosen}:{" "}
                      {answer.length ? (
                        summarize(answer, (id) => optionLabel(choice, id, pack))
                      ) : (
                        <em>{t.notChosen}</em>
                      )}
                    </p>
                    {choice.type === "weapon_mastery" && props.save && (
                      <MasteryEditor
                        active={collected.choices.find((c) => c.choice.id === choice.id)}
                        state={state}
                        pack={pack}
                        save={props.save}
                      />
                    )}
                    {/* Opções lidas do livro (Invocações, Manobras…): o texto de cada uma escolhida. */}
                    {choice.type === "option" &&
                      choice.classId &&
                      [...new Set(answer)]
                        .filter((id) => id.startsWith("livro-"))
                        .map((id) => (
                          <BookText
                            key={id}
                            edition={state.edition}
                            kind="feature"
                            entityKey={featureKey(choice.classId!, id)}
                            name={choice.options.find((o) => o.id === id)?.name.pt ?? id}
                          />
                        ))}
                  </Fragment>
                ))}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section aria-labelledby="fg-next" className="feature-group feature-next">
        {next ? (
          <>
            <h2 id="fg-next">{t.next(next.characterLevel)}</h2>
            {next.gained.length === 0 && !next.improvement && !next.choosesSubclass ? (
              <p className="note">{t.nextNone}</p>
            ) : (
              <ul>
                {next.choosesSubclass && <li>{next.cls.subclassLabel.pt}</li>}
                {next.gained.map(({ feature }) => (
                  <li key={feature.id}>{feature.name.pt}</li>
                ))}
                {next.improvement && (
                  <li>
                    {state.edition === "2014"
                      ? "Incremento no Valor de Habilidade"
                      : "Aumento no Valor de Atributo"}
                  </li>
                )}
              </ul>
            )}
          </>
        ) : (
          <p id="fg-next" className="note">
            {t.maxLevel}
          </p>
        )}
      </section>
    </div>
  );
}

/** Chave do texto do livro (M26): características de classe/subclasse e talentos. */
function bookKey(g: FeatureGroup, entryId: string): string | null {
  if ((g.kind === "class" || g.kind === "subclass") && g.classId && !entryId.startsWith("improvement-")) {
    return featureKey(g.classId, entryId);
  }
  if (g.kind === "feat") return entryId.split(":").pop() ?? null;
  // Traços de espécie/sub-raça lidos do livro do jogador (M33).
  if ((g.kind === "race" || g.kind === "subrace") && entryId.startsWith("livro-"))
    return featureKey("raca", entryId);
  return null;
}

/** "Força, Força" → "Força +2"; demais listas: separadas por vírgula. */
function summarize(answer: string[], label: (id: string) => string): string {
  const counts = new Map<string, number>();
  answer.forEach((a) => counts.set(a, (counts.get(a) ?? 0) + 1));
  const repeated = [...counts.values()].some((c) => c > 1);
  return [...counts.entries()]
    .map(([id, c]) => (repeated || c > 1 ? `${label(id)} +${c}` : label(id)))
    .join(", ");
}

/** Plano do próximo nível, ou `null` no nível 20. */
function sheetNext(state: CharacterState, pack: ContentPack) {
  try {
    return planLevelUp(state, pack, state.classes.length - 1);
  } catch {
    return null;
  }
}

/**
 * Troca das armas de Maestria em Arma (LdJ 2024: dá para trocar ao terminar um Descanso Longo).
 * A lista e a quantidade vêm do motor; a tela só edita a resposta.
 */
function MasteryEditor(props: {
  active: ActiveChoice | undefined;
  state: CharacterState;
  pack: ContentPack;
  save: (next: CharacterState, eventType: string, okText: string) => Promise<boolean>;
}) {
  const { active, state, pack } = props;
  const [draft, setDraft] = useState<string[] | null>(null);
  const themed = useSheetLayout() === "themed";
  if (!active) return null;
  const id = active.choice.id;
  if (draft === null)
    return (
      <button
        type="button"
        className={themed ? "plank tk-plank-m tk-feat-btn" : "btn btn-small"}
        onClick={() => setDraft(state.choices[id] ?? [])}
      >
        {t.masteryEdit}
      </button>
    );
  const options = choiceOptions(active.choice, pack, collect(state, pack), state);
  return (
    <div className="mastery-editor">
      <p className="note">{t.masteryHint}</p>
      <ChoiceField
        active={active}
        options={options}
        value={draft}
        alreadyHave={new Map()}
        pack={pack}
        onChange={setDraft}
      />
      <div className="dice-row">
        <button
          type="button"
          className="btn btn-small"
          onClick={() =>
            void props
              .save(
                { ...state, choices: { ...state.choices, [id]: draft } },
                "weapon-mastery-changed",
                t.masterySaved,
              )
              .then((ok) => ok && setDraft(null))
          }
        >
          {t.masterySave}
        </button>
        <button type="button" className="btn btn-small" onClick={() => setDraft(null)}>
          {t.masteryCancel}
        </button>
      </div>
    </div>
  );
}
