import * as Dialog from "@radix-ui/react-dialog";
import { useId, useState, type FormEvent } from "react";
import { common } from "../i18n/pt-BR/common";

/** Diálogo com um campo de nome (criar/renomear). Erros de validação aparecem junto ao campo. */
export function NameDialog(props: {
  open: boolean;
  title: string;
  label: string;
  help?: string;
  initial?: string;
  submitLabel: string;
  maxLength: number;
  onSubmit: (name: string) => Promise<void>;
  onOpenChange: (open: boolean) => void;
}) {
  const [name, setName] = useState(props.initial ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputId = useId();
  const helpId = useId();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await props.onSubmit(name);
      props.onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog.Root
      open={props.open}
      onOpenChange={(open) => {
        if (open) setName(props.initial ?? "");
        setError(null);
        props.onOpenChange(open);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="dialog" aria-describedby={props.help ? helpId : undefined}>
          <Dialog.Title>{props.title}</Dialog.Title>
          <form onSubmit={submit} className="field">
            <label htmlFor={inputId}>{props.label}</label>
            <input
              id={inputId}
              className="input"
              value={name}
              maxLength={props.maxLength}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={error ? true : undefined}
              autoFocus
            />
            {props.help && (
              <p id={helpId} className="note">
                {props.help}
              </p>
            )}
            {error && (
              <p role="alert" className="alert">
                {error}
              </p>
            )}
            <div className="dialog-actions">
              <Dialog.Close className="btn" type="button">
                {common.cancel}
              </Dialog.Close>
              <button className="btn btn-primary" type="submit" disabled={busy || name.trim() === ""}>
                {props.submitLabel}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
