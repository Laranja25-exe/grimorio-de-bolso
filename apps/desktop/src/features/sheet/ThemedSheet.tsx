import type { ContentPack } from "@dnd/content-schema";
import type { CharacterState } from "@dnd/rules-engine";
import type { LoadedCharacter } from "../../application/characters";
import { sheetText as t } from "../../i18n/pt-BR/sheet";
import { PassivesSection, PendingSection } from "./MainSections";
import { useShowSection } from "../../app/sheetPrefs";
import { HitPoints } from "./SheetScreen";
import { AttributesPanel, HpPanel, MagicPanel, SkillsPanel } from "./themed/Panels";
import { RollPanel } from "./themed/RollPanel";

type Save = (
  next: CharacterState,
  eventType: string,
  okText: string,
  payload?: Record<string, unknown>,
) => Promise<boolean>;

/**
 * Aba Principal da ficha temática (protótipo "BosqueDefinitivo"): Pontos de vida | Atributos,
 * Perícias e Rolagem | Magia e recursos. Tudo o que a ficha em blocos faz continua aqui, com o
 * mesmo motor e os mesmos painéis; o que é formulário abre ao clicar.
 */
export function ThemedMain(props: {
  loaded: LoadedCharacter;
  pack: ContentPack;
  save: Save;
  onLevelUp: () => void;
}) {
  const showRoll = useShowSection("roll");
  const showPassives = useShowSection("passives");
  const showPending = useShowSection("pending");
  const { state, sheet } = props.loaded;
  const { pack } = props;
  const errors = sheet.issues.filter((i) => i.severity === "error");

  return (
    <div className="tk-main">
      {errors.length > 0 && (
        <section className="alert tk-wide" aria-labelledby="issues-title">
          <h2 id="issues-title" className="mini-title">
            {t.issuesTitle}
          </h2>
          <ul>
            {errors.map((i) => (
              <li key={`${i.code}-${i.path}`}>{i.message}</li>
            ))}
          </ul>
        </section>
      )}

      <HpPanel
        state={state}
        sheet={sheet}
        pack={pack}
        save={props.save}
        editor={
          <HitPoints
            key={props.loaded.record.revision}
            vessel={false}
            state={state}
            max={sheet.hitPointsMax}
            pack={pack}
            dead={sheet.health.status === "dead"}
            save={props.save}
          />
        }
      />

      <div className="tk-mid">
        <AttributesPanel sheet={sheet} />
        <div className={showRoll ? "tk-mid-row" : "tk-mid-row tk-mid-solo"}>
          <SkillsPanel sheet={sheet} pack={pack} />
          {showRoll && <RollPanel />}
        </div>
      </div>

      <MagicPanel state={state} sheet={sheet} pack={pack} save={props.save} onLevelUp={props.onLevelUp} />

      {showPassives && (
        <details className="tk-wide tk-details tk-extra">
          <summary>{t.themed.passives}</summary>
          <PassivesSection sheet={sheet} pack={pack} />
        </details>
      )}
      {showPending && (
        <div className="tk-wide">
          <PendingSection sheet={sheet} />
        </div>
      )}
    </div>
  );
}
