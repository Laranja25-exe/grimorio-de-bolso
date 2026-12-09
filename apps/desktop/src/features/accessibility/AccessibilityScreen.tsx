import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import {
  assignShortcut,
  comboFromEvent,
  DEFAULT_SHORTCUTS,
  SHORTCUT_ACTIONS,
  TEXT_SIZES,
  type Accessibility,
  type MotionPref,
  type ShortcutAction,
} from "../../app/accessibility-model";
import { accessibilityText as t } from "../../i18n/pt-BR/accessibility";

const MODIFIER_KEYS = new Set(["Control", "Alt", "Shift", "Meta", "AltGraph"]);

/** Ajustes de acessibilidade do perfil (M29, prompt mestre §24). */
export function AccessibilityScreen(props: {
  accessibility: Accessibility;
  onChange: (next: Accessibility) => Promise<void>;
  onBack: () => void;
}) {
  const a = props.accessibility;
  const ids = { title: useId(), size: useId(), motion: useId(), shortcuts: useId() };
  const [status, setStatus] = useState<string | null>(null);
  const [capturing, setCapturing] = useState<ShortcutAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const captureRef = useRef<HTMLInputElement>(null);
  const changeButtons = useRef(new Map<ShortcutAction, HTMLButtonElement>());

  useEffect(() => {
    if (capturing) captureRef.current?.focus();
  }, [capturing]);

  const change = (next: Accessibility, done: string = t.saved) => {
    setStatus(null);
    void props.onChange(next).then(() => setStatus(done));
  };

  const stopCapture = (action: ShortcutAction) => {
    setCapturing(null);
    // O foco volta para o botão "Alterar" da mesma linha.
    requestAnimationFrame(() => changeButtons.current.get(action)?.focus());
  };

  const onCaptureKey = (action: ShortcutAction, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab") return; // não prende o teclado: sair do campo cancela
    e.preventDefault();
    e.stopPropagation(); // nenhum atalho do app dispara enquanto se escolhe um novo
    if (e.key === "Escape") return stopCapture(action);
    if (MODIFIER_KEYS.has(e.key)) return;
    const combo = comboFromEvent(e);
    if (!combo) return setError(t.needsModifier);
    const result = assignShortcut(a.shortcuts, action, combo);
    if (!result.ok) {
      setError(result.reason === "reserved" ? t.reserved(combo) : t.taken(combo, t.actions[result.by]));
      return;
    }
    setError(null);
    change({ ...a, shortcuts: result.shortcuts });
    stopCapture(action);
  };

  return (
    <main className="page accessibility" aria-labelledby={ids.title}>
      <div className="page-head">
        <h1 id={ids.title}>{t.title}</h1>
        <button type="button" className="btn" onClick={props.onBack}>
          {t.back}
        </button>
      </div>
      <p className="note">{t.intro}</p>
      <p className="visually-hidden" role="status">
        {status ?? ""}
      </p>

      <fieldset className="choice">
        <legend id={ids.size}>{t.textSize}</legend>
        <div className="choice-options">
          {TEXT_SIZES.map((size) => (
            <label key={size} className="choice-option">
              <input
                type="radio"
                name={ids.size}
                value={size}
                checked={a.textSize === size}
                onChange={() => change({ ...a, textSize: size })}
              />
              <span>{t.textSizes[size]}</span>
            </label>
          ))}
        </div>
        <p className="note">{t.sample}</p>
      </fieldset>

      <fieldset className="choice">
        <legend>{t.contrast}</legend>
        <label className="choice-option">
          <input
            type="checkbox"
            checked={a.highContrast}
            onChange={(e) => change({ ...a, highContrast: e.target.checked })}
          />
          <span>
            <strong>{t.highContrast}</strong>
            <br />
            <span className="note">{t.highContrastHint}</span>
          </span>
        </label>
      </fieldset>

      <fieldset className="choice">
        <legend id={ids.motion}>{t.motion}</legend>
        <div className="choice-options">
          {(["auto", "reduce", "show"] as MotionPref[]).map((m) => (
            <label key={m} className="choice-option">
              <input
                type="radio"
                name={ids.motion}
                value={m}
                checked={a.motion === m}
                onChange={() => change({ ...a, motion: m })}
              />
              <span>{t.motions[m]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <section className="choice shortcuts" aria-labelledby={ids.shortcuts}>
        <h2 id={ids.shortcuts}>{t.shortcuts}</h2>
        <p className="note">{t.shortcutsHint}</p>
        <table className="shortcut-table">
          <thead>
            <tr>
              <th scope="col">{t.action}</th>
              <th scope="col">{t.combo}</th>
              <th scope="col">
                <span className="visually-hidden">{t.changeShort}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {SHORTCUT_ACTIONS.map((action) => {
              const combo = a.shortcuts[action];
              const name = t.actions[action];
              return (
                <tr key={action}>
                  <th scope="row">{name}</th>
                  <td>
                    {capturing === action ? (
                      <input
                        ref={captureRef}
                        className="shortcut-capture"
                        readOnly
                        aria-label={t.captureLabel(name)}
                        aria-describedby={error ? `${ids.shortcuts}-error` : undefined}
                        placeholder={t.capture}
                        onKeyDown={(e) => onCaptureKey(action, e)}
                        onBlur={() => setCapturing(null)}
                      />
                    ) : combo ? (
                      <kbd>{combo}</kbd>
                    ) : (
                      <span className="note">{t.none}</span>
                    )}
                  </td>
                  <td className="shortcut-actions">
                    <button
                      type="button"
                      className="btn btn-small"
                      ref={(el) => {
                        if (el) changeButtons.current.set(action, el);
                      }}
                      aria-label={t.change(name)}
                      onClick={() => {
                        setError(null);
                        setCapturing(action);
                      }}
                    >
                      {t.changeShort}
                    </button>
                    {combo && (
                      <button
                        type="button"
                        className="btn btn-small btn-quiet"
                        aria-label={t.remove(name)}
                        onClick={() => change({ ...a, shortcuts: { ...a.shortcuts, [action]: null } })}
                      >
                        {t.removeShort}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {error && (
          <p id={`${ids.shortcuts}-error`} className="alert" role="alert">
            {error}
          </p>
        )}
        <button
          type="button"
          className="btn"
          onClick={() => change({ ...a, shortcuts: { ...DEFAULT_SHORTCUTS } }, t.restored)}
        >
          {t.restore}
        </button>
      </section>
    </main>
  );
}
