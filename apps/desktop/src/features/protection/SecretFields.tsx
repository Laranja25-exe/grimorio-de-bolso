import { useId } from "react";
import type { SecretKind } from "../../data/storage";
import { protectionText as t } from "../../i18n/pt-BR/protection";

export interface SecretDraft {
  kind: SecretKind;
  secret: string;
  confirm: string;
}

export const emptySecret = (kind: SecretKind = "pin"): SecretDraft => ({ kind, secret: "", confirm: "" });

/** Mesmas regras do Rust (`validate_secret`): só para avisar antes de enviar. */
export function secretProblem(d: SecretDraft): string | null {
  if (d.kind === "pin" && !/^\d{6,12}$/.test(d.secret)) return t.secretHelp("pin");
  if (d.kind === "password" && [...d.secret].length < 8) return t.secretHelp("password");
  if (d.secret !== d.confirm) return t.mismatch;
  return null;
}

/** Campo de senha ou PIN (o PIN abre o teclado numérico e não aceita letras). */
export function SecretInput(props: {
  kind: SecretKind | null;
  label: string;
  value: string;
  onChange: (v: string) => void;
  help?: string;
  autoFocus?: boolean;
  autoComplete?: string;
}) {
  const id = useId();
  const help = useId();
  const pin = props.kind === "pin";
  return (
    <div className="field">
      <label htmlFor={id}>{props.label}</label>
      <input
        id={id}
        className="input"
        type="password"
        inputMode={pin ? "numeric" : "text"}
        pattern={pin ? "[0-9]*" : undefined}
        maxLength={pin ? 12 : 256}
        autoComplete={props.autoComplete ?? "off"}
        spellCheck={false}
        autoFocus={props.autoFocus}
        aria-describedby={props.help ? help : undefined}
        value={props.value}
        onChange={(e) => props.onChange(pin ? e.target.value.replace(/\D/g, "") : e.target.value)}
      />
      {props.help && (
        <p id={help} className="note">
          {props.help}
        </p>
      )}
    </div>
  );
}

/** Escolha do tipo (senha ou PIN) + o segredo duas vezes. */
export function SecretFields(props: {
  value: SecretDraft;
  onChange: (d: SecretDraft) => void;
  legend?: string;
}) {
  const d = props.value;
  const name = useId();
  return (
    <>
      <fieldset className="choice">
        <legend>{props.legend ?? t.kindLegend}</legend>
        {(["pin", "password"] as const).map((k) => (
          <label key={k} className="check">
            <input
              type="radio"
              name={name}
              checked={d.kind === k}
              onChange={() => props.onChange(emptySecret(k))}
            />
            {t.kinds[k]}
          </label>
        ))}
      </fieldset>
      <SecretInput
        kind={d.kind}
        label={t.secret(d.kind)}
        help={t.secretHelp(d.kind)}
        value={d.secret}
        autoComplete="new-password"
        onChange={(secret) => props.onChange({ ...d, secret })}
      />
      <SecretInput
        kind={d.kind}
        label={t.confirm(d.kind)}
        value={d.confirm}
        autoComplete="new-password"
        onChange={(confirm) => props.onChange({ ...d, confirm })}
      />
    </>
  );
}
