/** Selo (ex-libris) com a inicial do nome; o anel indica a edição — que também aparece em texto ao lado. */
export function Seal({
  name,
  edition,
  small = false,
}: {
  name: string;
  edition: "2014" | "2024";
  small?: boolean;
}) {
  const initial = [...name.trim()][0]?.toLocaleUpperCase("pt-BR") ?? "?";
  return (
    <span className={small ? "seal seal-s" : "seal"} data-edition={edition} aria-hidden="true">
      {initial}
    </span>
  );
}
