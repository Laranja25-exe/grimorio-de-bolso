import { useId, useState } from "react";
import {
  DEFAULT_SHEET_PREFS,
  moveTab,
  SHEET_SECTIONS,
  toggleSection,
  toggleTab,
  type SheetPrefs,
} from "../../app/sheetPrefs";
import { sheetLayoutText as t } from "../../i18n/pt-BR/appearance";
import { sheetText } from "../../i18n/pt-BR/sheet";

/**
 * Ordem e visibilidade das abas e seções opcionais da ficha (B-23). Mover é por botões (teclado e
 * leitor de tela), não só arrastando. Cada mudança vale na hora e fica no perfil.
 */
export function SheetPrefsEditor(props: {
  prefs: SheetPrefs;
  onChange: (next: SheetPrefs) => Promise<void>;
}) {
  const { prefs } = props;
  const ids = { title: useId(), tabs: useId() };
  const [status, setStatus] = useState("");
  const change = (next: SheetPrefs) => {
    setStatus("");
    void props.onChange(next).then(() => setStatus(t.saved));
  };
  const label = (tab: SheetPrefs["order"][number]) => sheetText.tabs[tab];

  return (
    <section className="sheet-prefs" aria-labelledby={ids.title}>
      <h2 id={ids.title} className="section-title">
        {t.title}
      </h2>
      <p className="note">{t.intro}</p>
      <p className="visually-hidden" role="status">
        {status}
      </p>
      <h3 id={ids.tabs}>{t.tabs}</h3>
      <ol className="sheet-prefs-tabs" aria-labelledby={ids.tabs}>
        {prefs.order.map((tab, i) => {
          const shown = !prefs.hiddenTabs.includes(tab);
          return (
            <li key={tab} data-hidden={!shown}>
              <span className="sheet-prefs-name">{label(tab)}</span>
              {tab === "main" ? (
                <span className="note">{t.mainAlways}</span>
              ) : (
                <label className="choice-option">
                  <input
                    type="checkbox"
                    checked={shown}
                    aria-label={t.show(label(tab))}
                    onChange={(e) => change(toggleTab(prefs, tab, e.target.checked))}
                  />
                  <span aria-hidden="true">{t.showShort}</span>
                </label>
              )}
              <button
                type="button"
                className="btn btn-small"
                aria-label={t.up(label(tab))}
                disabled={i === 0}
                onClick={() => change(moveTab(prefs, tab, -1))}
              >
                ↑
              </button>
              <button
                type="button"
                className="btn btn-small"
                aria-label={t.down(label(tab))}
                disabled={i === prefs.order.length - 1}
                onClick={() => change(moveTab(prefs, tab, 1))}
              >
                ↓
              </button>
            </li>
          );
        })}
      </ol>
      <fieldset className="choice">
        <legend>{t.sections}</legend>
        {SHEET_SECTIONS.map((s) => (
          <label key={s} className="choice-option">
            <input
              type="checkbox"
              checked={!prefs.hiddenSections.includes(s)}
              onChange={(e) => change(toggleSection(prefs, s, e.target.checked))}
            />
            <span>{t.sectionNames[s]}</span>
          </label>
        ))}
      </fieldset>
      <button type="button" className="btn" onClick={() => change(DEFAULT_SHEET_PREFS)}>
        {t.reset}
      </button>
    </section>
  );
}
