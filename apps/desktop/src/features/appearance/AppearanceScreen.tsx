import { useId, useState } from "react";
import { appearanceText as t } from "../../i18n/pt-BR/appearance";
import {
  ACCENTS,
  contrastProblems,
  resolveMode,
  resolvePalette,
  THEME_ORDER,
  THEMES,
  type Accent,
  type Appearance,
  type CustomColors,
  type ThemeMode,
} from "../../themes/themes";
import { accessibilityText } from "../../i18n/pt-BR/accessibility";
import type { SheetPrefs } from "../../app/sheetPrefs";
import { SheetPrefsEditor } from "./SheetPrefsEditor";

const COLOR_KEYS = ["stone", "vellum", "ink", "lapis"] as const;

/**
 * Tela Aparência (M23): estilo, claro/escuro, cor de destaque e cores personalizadas do perfil.
 * Cada mudança vale na hora (o app inteiro é a prévia) e fica gravada no perfil.
 */
export function AppearanceScreen(props: {
  appearance: Appearance;
  systemDark: boolean;
  /** Alto contraste ligado em Acessibilidade (M29): as cores daqui ficam guardadas, sem efeito. */
  highContrast?: boolean;
  onChange: (next: Appearance) => Promise<void>;
  /** Organização da ficha (B-23); ausente = a seção não aparece. */
  sheetPrefs?: { prefs: SheetPrefs; update: (next: SheetPrefs) => Promise<void> };
  onBack: () => void;
}) {
  const { appearance: a, systemDark } = props;
  const mode = resolveMode(a.mode, systemDark);
  const dark = mode === "dark";
  const ids = { title: useId(), style: useId(), mode: useId(), accent: useId(), custom: useId() };
  const [status, setStatus] = useState<string | null>(null);
  const change = (next: Appearance) => {
    setStatus(null);
    void props.onChange(next).then(() => setStatus(t.saved));
  };
  const palette = resolvePalette(a, mode);
  const problems = contrastProblems(palette);
  const custom = a.custom[mode];
  const setCustom = (c: CustomColors | null) => change({ ...a, custom: { ...a.custom, [mode]: c } });

  return (
    <main className="page appearance" aria-labelledby={ids.title}>
      <div className="page-head">
        <h1 id={ids.title}>{t.title}</h1>
        <button type="button" className="btn" onClick={props.onBack}>
          {t.back}
        </button>
      </div>
      <p className="note">{t.intro}</p>
      {props.highContrast && <p className="alert">{accessibilityText.contrastOnInAppearance}</p>}
      <p className="visually-hidden" role="status">
        {status ?? ""}
      </p>

      <fieldset className="choice">
        <legend id={ids.style}>{t.style}</legend>
        <div className="theme-options">
          {THEME_ORDER.map((id) => {
            const def = THEMES[id];
            const p = resolvePalette({ ...a, style: id, custom: { light: null, dark: null } }, mode);
            return (
              <label key={id} className="theme-option" data-selected={a.style === id}>
                <span
                  className="theme-specimen"
                  aria-hidden="true"
                  style={{
                    background: p.stone,
                    color: p.ink,
                    borderColor: p.rule,
                    borderRadius: def.radius[1],
                  }}
                >
                  <span
                    className="theme-specimen-card"
                    style={{ background: p.vellum, borderRadius: def.radius[0], borderColor: p.rule }}
                  >
                    <span style={{ fontFamily: def.fontDisplay, fontSize: "1.6rem", lineHeight: 1 }}>Aa</span>
                    <span className="theme-specimen-row">
                      <span
                        className="theme-specimen-bar"
                        style={{ background: p.lapis, borderRadius: def.radius[0] }}
                      />
                      <span className="theme-specimen-dot" style={{ background: p.gold }} />
                      <span className="theme-specimen-dot" style={{ background: p.blood }} />
                    </span>
                  </span>
                </span>
                <input
                  type="radio"
                  name={ids.style}
                  value={id}
                  checked={a.style === id}
                  onChange={() => change({ ...a, style: id })}
                />
                <span>
                  <strong>{t.styles[id].name}</strong>
                  <br />
                  <span className="note">{t.styles[id].hint}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="choice">
        <legend id={ids.mode}>{t.mode}</legend>
        <div className="choice-options mode-options">
          {(["auto", "light", "dark"] as ThemeMode[]).map((m) => (
            <label key={m} className="choice-option">
              <input
                type="radio"
                name={ids.mode}
                value={m}
                checked={a.mode === m}
                onChange={() => change({ ...a, mode: m })}
              />
              <span>{t.modes[m]}</span>
            </label>
          ))}
        </div>
        {a.mode === "auto" && <p className="note">{t.nowShowing(dark)}</p>}
      </fieldset>

      <fieldset className="choice">
        <legend id={ids.accent}>{t.accent}</legend>
        <p className="choice-prompt note">{t.accentHint}</p>
        <div className="choice-options">
          {(Object.keys(ACCENTS) as Accent[]).map((k) => {
            const swatch = ACCENTS[k]?.[mode] ?? THEMES[a.style][mode].lapis;
            return (
              <label key={k} className="choice-option accent-option">
                <input
                  type="radio"
                  name={ids.accent}
                  value={k}
                  checked={a.accent === k}
                  onChange={() => change({ ...a, accent: k })}
                />
                <span className="swatch" aria-hidden="true" style={{ background: swatch }} />
                <span>{t.accents[k]}</span>
              </label>
            );
          })}
        </div>
        {custom && <p className="note">{t.accentOverridden}</p>}
      </fieldset>

      <fieldset className="choice">
        <legend id={ids.custom}>{t.custom}</legend>
        <p className="choice-prompt note">{t.customHint(dark)}</p>
        <label className="check">
          <input
            type="checkbox"
            checked={!!custom}
            onChange={(e) =>
              setCustom(
                e.target.checked
                  ? {
                      stone: palette.stone,
                      vellum: palette.vellum,
                      ink: palette.ink,
                      lapis: palette.lapis,
                    }
                  : null,
              )
            }
          />{" "}
          {t.customOn}
        </label>
        {custom && (
          <>
            <div className="color-fields">
              {COLOR_KEYS.map((k) => (
                <div key={k} className="field color-field">
                  <label htmlFor={`${ids.custom}-${k}`}>{t.colors[k]}</label>
                  <input
                    id={`${ids.custom}-${k}`}
                    type="color"
                    value={custom[k]}
                    onChange={(e) => setCustom({ ...custom, [k]: e.target.value })}
                  />
                  <code>{custom[k]}</code>
                </div>
              ))}
            </div>
            <button type="button" className="btn btn-small" onClick={() => setCustom(null)}>
              {t.customReset}
            </button>
          </>
        )}
        {problems.length === 0 ? (
          <p className="note">✓ {t.contrastOk}</p>
        ) : (
          <div role="alert" className="alert">
            <p>{t.contrastBad}</p>
            <ul>
              {problems.map((p) => (
                <li key={p.pair}>{t.contrastPair(p.pair, p.ratio)}</li>
              ))}
            </ul>
          </div>
        )}
      </fieldset>

      {props.sheetPrefs && (
        <SheetPrefsEditor prefs={props.sheetPrefs.prefs} onChange={props.sheetPrefs.update} />
      )}

      <section className="appearance-preview" aria-label={t.preview}>
        <h2 className="section-title">{t.preview}</h2>
        <div className="appearance-sample">
          <span className="seal seal-s" data-edition="2024">
            24
          </span>
          <span className="seal seal-s" data-edition="2014">
            14
          </span>
          <div>
            <h3>{t.sampleTitle}</h3>
            <p>{t.sampleText}</p>
            <p className="note">{t.sampleSoft}</p>
            <button type="button" className="btn btn-primary" tabIndex={-1}>
              {t.sampleButton}
            </button>{" "}
            <span className="alert-inline">{t.sampleAlert}</span>
          </div>
        </div>
      </section>
    </main>
  );
}
