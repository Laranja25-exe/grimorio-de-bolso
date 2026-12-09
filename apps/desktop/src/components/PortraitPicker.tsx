import { useState } from "react";
import { errorMessage, useServices } from "../app/services";
import { portraitText as t } from "../i18n/pt-BR/common";

/** Escolher, trocar ou remover o retrato. A imagem é copiada e validada pela camada de dados. */
export function PortraitPicker(props: {
  profileId: string;
  value: string | null;
  onChange: (portrait: string | null) => void;
}) {
  const { storage } = useServices();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function pick() {
    setBusy(true);
    setError(null);
    try {
      const name = await storage.importPortrait(props.profileId);
      if (name) props.onChange(name);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="portrait-picker">
      <button className="btn" onClick={() => void pick()} disabled={busy}>
        {props.value ? t.change : t.choose}
      </button>
      {props.value && (
        <button className="btn btn-quiet" onClick={() => props.onChange(null)}>
          {t.remove}
        </button>
      )}
      {error && (
        <p role="alert" className="alert">
          {t.error(error)}
        </p>
      )}
    </div>
  );
}
