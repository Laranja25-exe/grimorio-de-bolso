import { spellsText as st } from "../../../i18n/pt-BR/spells";
import { SCHOOL_ICONS, SLOT_PATHS } from "./icons";

/** Linha de espaços de magia (folhas, cristais, escudos…): clicar gasta ou devolve. */
export type SlotRow = {
  kind: "shared" | "pact";
  level: number;
  label: string;
  shape: string;
  available: number;
  max: number;
};

export function SlotRows(props: { rows: SlotRow[]; onToggle: (r: SlotRow, spend: boolean) => void }) {
  return (
    <>
      {props.rows.map((r) => {
        const p = SLOT_PATHS[r.shape] ?? SLOT_PATHS.leaf!;
        return (
          <div
            key={`${r.kind}-${r.level}`}
            className="tk-slot-row"
            role="group"
            aria-label={st.slotCount(r.available, r.max) + " — " + r.label}
          >
            <span className="tk-slot-label">{r.label}</span>
            <span className="tk-slot-leaves">
              {Array.from({ length: r.max }, (_, i) => {
                const on = i < r.available;
                return (
                  <button
                    key={i}
                    type="button"
                    className="b tk-slot"
                    data-on={on}
                    aria-label={on ? st.spendSlot(r.label) : st.restoreSlot(r.label)}
                    onClick={() => props.onToggle(r, on)}
                  >
                    <svg aria-hidden="true" width="24" height="28" viewBox="0 0 26 30">
                      <path
                        d={p.d}
                        fill={on ? "var(--tk-accent, #8fbf6a)" : "none"}
                        stroke={on ? "var(--tk-accent-hi, #c8f0a0)" : "var(--tk-off, #8a6a4a)"}
                        strokeWidth="1.4"
                        strokeDasharray={on ? "none" : "3 2"}
                      />
                      {on && p.detail && (
                        <path
                          d={p.detail}
                          stroke="var(--tk-leaf-vein, #2d4a2c)"
                          strokeWidth="1.2"
                          fill="none"
                        />
                      )}
                    </svg>
                  </button>
                );
              })}
            </span>
            <span className="soft tk-slot-count">{st.slotCount(r.available, r.max)}</span>
          </div>
        );
      })}
    </>
  );
}

/** Selo redondo da escola de magia. */
export function SchoolSeal(props: { school: string; size?: number }) {
  const ic = SCHOOL_ICONS[props.school] ?? SCHOOL_ICONS.evocation!;
  const s = props.size ?? 38;
  return (
    <svg aria-hidden="true" width={s} height={s} viewBox="-20 -20 40 40" style={{ flex: "none" }}>
      <circle r="18" fill="var(--tk-seal-bg, #2a1d12)" stroke={ic.color} strokeWidth="2" />
      <circle r="14" fill="none" stroke="var(--tk-ring-line, #5a4029)" strokeWidth="1" />
      <path
        d={ic.d}
        fill="none"
        stroke={ic.color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="scale(1.15)"
      />
    </svg>
  );
}
