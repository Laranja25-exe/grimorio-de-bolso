/**
 * Texto que aparece na tela: ignora o que só existe para leitores de tela
 * (`.visually-hidden`, M29), que entra no nome acessível mas não é visível.
 */
export function visibleText(el: Element): string {
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll(".visually-hidden").forEach((n) => n.remove());
  return (copy.textContent ?? "").trim();
}
