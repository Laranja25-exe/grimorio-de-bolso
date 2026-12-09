import * as Popover from "@radix-ui/react-popover";
import type { ContentPack } from "@dnd/content-schema";
import { featureGroups, type CharacterState, type DerivedSheet } from "@dnd/rules-engine";
import { sheetText } from "../../../i18n/pt-BR/sheet";
import { BookText } from "../../books/BookText";
import { featureKey } from "../../books/link";
import { CLASS_COLORS } from "./gameicons/map";
import { classEmblem, featureIcon, GameIcon } from "./gameicons/GameIcon";

const t = sheetText.features;
const tt = sheetText.themed;

/**
 * Habilidades que você usa (placas quadradas e octogonais das pranchas), por classe, como no
 * painel "Combate e habilidades" do protótipo do Ladino/Guerreiro. As passivas ficam na aba
 * Características; as que têm usos aparecem nos recursos, com a mesma placa.
 */
export function ThemedAbilities(props: { state: CharacterState; sheet: DerivedSheet; pack: ContentPack }) {
  const { state, sheet, pack } = props;
  const resourceIds = new Set(sheet.resources.map((r) => r.id));
  const groups = featureGroups(state, pack).filter((g) => g.kind === "class" || g.kind === "subclass");
  const byClass = new Map<
    string,
    {
      title: string;
      sub: string | null;
      entries: { id: string; name: string; level: number | null; mechanics: string }[];
    }
  >();
  for (const g of groups) {
    const cid = g.classId ?? "";
    const level = state.classes.find((c) => c.classId === cid)?.level;
    const cur = byClass.get(cid) ?? { title: "", sub: null, entries: [] };
    if (g.kind === "class") cur.title = level ? `${g.title.pt} ${level}` : g.title.pt;
    else cur.sub = g.title.pt;
    for (const e of g.entries) {
      if (resourceIds.has(e.id)) continue;
      if (featureIcon(cid, e.id).shape === "ci") continue;
      cur.entries.push({ id: e.id, name: e.name.pt, level: e.level, mechanics: e.mechanics });
    }
    byClass.set(cid, cur);
  }
  const list = [...byClass.entries()].filter(([, v]) => v.entries.length > 0);
  if (!list.length) return null;
  return (
    <div className="tk-abils">
      <h3 className="tk-subhead">{tt.featuresUse}</h3>
      {list.map(([cid, g]) => {
        const em = classEmblem(cid);
        const color = CLASS_COLORS[cid]?.[0] ?? "#a8802a";
        return (
          <div key={cid} className="tk-abil-group" style={{ borderLeftColor: color }}>
            <p className="tk-abil-head">
              {em && <GameIcon icon={em} size={26} />}
              <strong>{g.title}</strong>
              {g.sub && <span className="soft"> · {g.sub}</span>}
            </p>
            <ul className="tk-abil-list">
              {g.entries.map((e) => (
                <li key={e.id}>
                  <Popover.Root>
                    <Popover.Trigger className="b tk-abil" aria-label={tt.abilityMore(e.name)}>
                      <GameIcon icon={featureIcon(cid, e.id)} size={28} />
                      <span>{e.name}</span>
                    </Popover.Trigger>
                    <Popover.Portal>
                      <Popover.Content
                        className="tk-pop pn r1 tk-abil-pop"
                        sideOffset={8}
                        collisionPadding={12}
                      >
                        <div className="tk-abil-pop-head">
                          <GameIcon icon={featureIcon(cid, e.id)} size={56} />
                          <span>
                            <strong>{e.name}</strong>
                            <span className="soft">
                              {e.level !== null ? `${t.level(e.level)} · ` : ""}
                              {t.status[e.mechanics as keyof typeof t.status]}
                            </span>
                          </span>
                        </div>
                        {!e.id.startsWith("improvement-") && (
                          <BookText
                            edition={state.edition}
                            kind="feature"
                            entityKey={featureKey(cid, e.id)}
                            name={e.name}
                          />
                        )}
                      </Popover.Content>
                    </Popover.Portal>
                  </Popover.Root>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
