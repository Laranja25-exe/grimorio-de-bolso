import * as Popover from "@radix-ui/react-popover";
import type { Contribution, DerivedValue } from "@dnd/rules-engine";
import { createContext, useContext, type ReactNode } from "react";
import { signed } from "../../i18n/pt-BR/common";
import { sheetText as t } from "../../i18n/pt-BR/sheet";

/** Edição da ficha aberta: o rótulo "Oficial D&D 2014/2024" das origens (M21). */
export const EditionContext = createContext<"2014" | "2024" | null>(null);

/**
 * Mostra de onde vem um valor (prompt mestre §4: "CA 17 — como foi calculada?").
 * O próprio valor é o botão; o painel lista cada contribuição com a sua origem.
 */
export function Explain(props: {
  label: string;
  /** Prefixo lido pelo leitor de tela, quando o conteúdo visível já repete parte do rótulo. */
  spokenLabel?: string;
  total: number;
  contributions: Contribution[];
  children: ReactNode;
  /** Valores que não são bônus (ex.: PV, CA) aparecem sem sinal. */
  absolute?: boolean;
  formula?: string;
  /** Valor sobrescrito à mão: o oficial calculado (M21). */
  official?: DerivedValue | undefined;
}) {
  const edition = useContext(EditionContext);
  const kinds = new Set(props.contributions.map((c) => c.source.kind));
  return (
    <Popover.Root>
      {/* O nome acessível vem do próprio conteúdo visível (WCAG 2.5.3): rótulo
          oculto + o que está na tela + a dica, em vez de um aria-label diferente. */}
      <Popover.Trigger className="explain-trigger">
        <span className="visually-hidden">{t.explainLabel(props.spokenLabel ?? props.label)}</span>{" "}
        {props.children}
        <span className="visually-hidden">{t.explainHint}</span>
        {props.official && <span className="manual-mark"> {t.manualMark}</span>}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="explain" sideOffset={6} collisionPadding={12}>
          <p className="explain-title">{props.label}</p>
          {props.formula && <p className="note">{props.formula}</p>}
          <table>
            <tbody>
              {props.contributions.map((c, i) => (
                <tr key={`${c.source.kind}-${c.source.id}-${i}`}>
                  <th scope="row">
                    {c.source.name.pt}
                    {(c.source.kind === "homebrew" || c.source.kind === "manual") && (
                      <span className="badge origin" data-origin={c.source.kind}>
                        {c.source.kind === "homebrew" ? t.originHomebrew : t.originManual}
                      </span>
                    )}
                  </th>
                  <td>{i === 0 && props.absolute ? c.value : signed(c.value)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">{t.total}</th>
                <td>{props.absolute ? props.total : signed(props.total)}</td>
              </tr>
            </tfoot>
          </table>
          {props.official && (
            <p className="note">
              {t.officialWould(props.absolute ? String(props.official.total) : signed(props.official.total))}
            </p>
          )}
          {[...kinds].some((k) => k !== "homebrew" && k !== "manual") && (
            <p className="note">{t.originOfficial(edition)}</p>
          )}
          <Popover.Arrow className="explain-arrow" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
