import {
  ClipPath,
  Defs,
  Document,
  Font,
  G,
  Image,
  Page,
  Path,
  Rect,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import { LOOKS, vesselLevel, type PdfLook, type PdfLookId } from "./looks";
import type { PdfSheet } from "./sheetModel";

/**
 * Ficha em PDF do Grimório de Bolso (M24, prompt mestre §22). Identidade própria, pensada para papel:
 * fundo branco, tinta escura, a cor da edição só em detalhes (lápis-lazúli 2024, ouro velho 2014)
 * e marcas que não dependem de cor (círculo vazio, cheio e duplo nas perícias).
 */

export interface FontFiles {
  displayBold: string;
  displaySemi: string;
  body: string;
  bodyBold: string;
  bodyItalic: string;
}

/** Fontes dos visuais (cada uma só é lida do disco quando um PDF daquele visual é gerado). */
export interface LookFontFiles {
  uncial: string;
  fondamento: string;
  cinzel: string;
  cinzelDecorative: string;
  cormorant: string;
  metamorphous: string;
  fellSc: string;
  pirata: string;
}

let registered = false;
/** As fontes vêm embutidas no app (funciona offline). `files` diz onde estão em cada ambiente. */
export function registerPdfFonts(files: FontFiles, looks?: LookFontFiles) {
  if (registered) return;
  Font.register({
    family: "Alegreya",
    fonts: [
      { src: files.displaySemi, fontWeight: 600 },
      { src: files.displayBold, fontWeight: 800 },
    ],
  });
  Font.register({
    family: "Alegreya Sans",
    fonts: [
      { src: files.body, fontWeight: 400 },
      { src: files.bodyBold, fontWeight: 700 },
      { src: files.bodyItalic, fontWeight: 400, fontStyle: "italic" },
    ],
  });
  if (looks) {
    const one = (family: string, src: string, fontWeight = 400) =>
      Font.register({ family, fonts: [{ src, fontWeight }] });
    one("Uncial Antiqua", looks.uncial);
    one("Fondamento", looks.fondamento);
    one("Cinzel", looks.cinzel, 700);
    one("Cinzel Decorative", looks.cinzelDecorative, 700);
    one("Cormorant Garamond", looks.cormorant, 700);
    one("Metamorphous", looks.metamorphous);
    one("IM Fell English SC", looks.fellSc);
    one("Pirata One", looks.pirata);
  }
  // Não hifenizar palavras em português pela regra do inglês.
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}

const EDITION = { "2014": "#8a6416", "2024": "#2f4fa8" } as const;

const makeStyles = (L: PdfLook) =>
  StyleSheet.create({
    page: {
      fontFamily: "Alegreya Sans",
      backgroundColor: L.paper,
      fontSize: 9.5,
      color: L.ink,
      paddingTop: 34,
      paddingBottom: 46,
      paddingHorizontal: 36,
    },
    // Sem lineHeight na página nem em View: no react-pdf 4.9 isso some com o rodapé fixo e
    // espaça demais as linhas. Só os parágrafos longos ganham entrelinha.
    content: {},
    para: { lineHeight: 1.35 },
    header: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 12 },
    portrait: { width: 74, height: 74, borderRadius: 37, objectFit: "cover" },
    seal: {
      width: 74,
      height: 74,
      borderRadius: 37,
      borderWidth: 2.5,
      alignItems: "center",
      justifyContent: "center",
    },
    sealLetter: { fontFamily: L.num.family, fontWeight: L.num.weight, fontSize: 34 },
    name: { fontFamily: L.display.family, fontWeight: L.display.weight, fontSize: 26, lineHeight: 1.05 },
    subtitle: { fontSize: 11, marginTop: 2 },
    identity: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 4, color: L.soft },
    editionTag: {
      fontFamily: L.sub.family,
      fontWeight: L.sub.weight,
      fontSize: 11,
      borderWidth: 1.5,
      borderRadius: 4,
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    vitals: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12 },
    vital: {
      width: "23.6%",
      borderWidth: 1,
      borderColor: L.rule,
      borderRadius: 6,
      paddingVertical: 5,
      paddingHorizontal: 6,
      backgroundColor: L.panel,
    },
    vitalLabel: { fontSize: 7.5, color: L.soft, textTransform: "uppercase", letterSpacing: 0.4 },
    vitalValue: { fontFamily: L.num.family, fontWeight: L.num.weight, fontSize: 15, lineHeight: 1.2 },
    vitalNote: { fontSize: 7, color: L.soft },
    columns: { flexDirection: "row", gap: 14 },
    left: { width: 168 },
    right: { flex: 1 },
    h2: {
      fontFamily: L.display.family,
      fontWeight: L.display.weight,
      fontSize: 13,
      marginTop: 10,
      marginBottom: 4,
      paddingBottom: 2,
      borderBottomWidth: 1.2,
    },
    h2Row: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 10, marginBottom: 4 },
    h2Themed: { marginTop: 0, marginBottom: 0, paddingBottom: 0, borderBottomWidth: 0 },
    h2Line: { flex: 1, borderBottomWidth: 0.8, marginLeft: 4 },
    vitalHp: { flexDirection: "row", alignItems: "center" },
    abilityFramed: {
      width: 36,
      height: 34,
      alignItems: "center",
      justifyContent: "center",
      position: "relative",
    },
    abilitySvg: { position: "absolute", top: 0, left: 1 },
    abilityModFramed: { fontSize: 13, width: 36 },
    h3: { fontFamily: L.sub.family, fontWeight: L.sub.weight, fontSize: 11, marginTop: 6, marginBottom: 2 },
    ability: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: L.rule,
      borderRadius: 6,
      marginBottom: 4,
      paddingVertical: 4,
      paddingHorizontal: 6,
    },
    abilityMod: {
      fontFamily: L.num.family,
      fontWeight: L.num.weight,
      fontSize: 17,
      width: 36,
      textAlign: "center",
    },
    abilityName: { flex: 1 },
    abilityMeta: { fontSize: 8, color: L.soft },
    row: { flexDirection: "row", alignItems: "center", paddingVertical: 1.4 },
    dotOuter: {
      width: 7,
      height: 7,
      borderRadius: 3.5,
      borderWidth: 0.9,
      marginRight: 5,
      alignItems: "center",
      justifyContent: "center",
    },
    dotInner: { width: 3.4, height: 3.4, borderRadius: 1.7 },
    skillName: { flex: 1 },
    value: { width: 30, textAlign: "right", fontWeight: 700 },
    fact: { flexDirection: "row", marginBottom: 2 },
    factLabel: { width: 82, color: L.soft },
    factValue: { flex: 1 },
    table: { borderTopWidth: 0.6, borderColor: L.rule },
    tr: { flexDirection: "row", borderBottomWidth: 0.6, borderColor: L.rule, paddingVertical: 2.5 },
    th: { fontWeight: 700, fontSize: 8, color: L.soft },
    small: { fontSize: 8, color: L.soft },
    pill: { fontSize: 7.5, color: L.soft },
    footer: {
      position: "absolute",
      bottom: 22,
      left: 36,
      right: 36,
      flexDirection: "row",
      justifyContent: "space-between",
      fontSize: 7.5,
      color: L.soft,
      borderTopWidth: 0.6,
      borderColor: L.rule,
      paddingTop: 4,
    },
  });

type Styles = ReturnType<typeof makeStyles>;

function SkillMark(props: {
  mark: PdfSheet["skills"][number]["mark"];
  color: string;
  s: Styles;
  L: PdfLook;
}) {
  const { mark, color, s } = props;
  return (
    <View
      style={[
        s.dotOuter,
        { borderColor: mark ? color : props.L.soft, borderWidth: mark === "expertise" ? 2 : 0.9 },
      ]}
    >
      {mark && <View style={[s.dotInner, { backgroundColor: color }]} />}
    </View>
  );
}

/** Título de seção: no clássico, sublinhado na cor da edição; nos visuais, com o símbolo do pacote. */
function H2(props: { children: string; color: string; s: Styles; L: PdfLook }) {
  const { children, color, s, L } = props;
  if (!L.glyph)
    return (
      <Text style={[s.h2, { borderColor: color }]} minPresenceAhead={40}>
        {children}
      </Text>
    );
  return (
    <View style={s.h2Row} minPresenceAhead={40}>
      <Svg width={10} height={10} viewBox="0 0 10 10">
        {L.glyph(color)}
      </Svg>
      <Text style={[s.h2, s.h2Themed, { color }]}>{children}</Text>
      <View style={[s.h2Line, { borderColor: L.accent2 }]} />
    </View>
  );
}

/** Moldura da página com os cantos do pacote, em todas as páginas. */
function Frame(props: { L: PdfLook; color: string }) {
  const { L } = props;
  if (!L.corner) return null;
  const corner = L.corner(props.color);
  const at = [
    { top: 12, left: 12, t: "translate(0 0)" },
    { top: 12, right: 12, t: "translate(60 0) scale(-1 1)" },
    { bottom: 12, left: 12, t: "translate(0 60) scale(1 -1)" },
    { bottom: 12, right: 12, t: "translate(60 60) scale(-1 -1)" },
  ];
  return (
    <>
      <View
        fixed
        style={{
          position: "absolute",
          top: 18,
          left: 18,
          right: 18,
          bottom: 18,
          borderWidth: 0.8,
          borderColor: L.accent2,
        }}
      />
      {at.map(({ t, ...pos }, i) => (
        <Svg
          key={i}
          fixed
          width={44}
          height={44}
          viewBox="0 0 60 60"
          style={{ position: "absolute", ...pos }}
        >
          <G transform={t}>{corner}</G>
        </Svg>
      ))}
    </>
  );
}

/** Recipiente de PV do pacote, com o líquido na altura dos PV atuais. */
function Vessel(props: { L: PdfLook; current: number; max: number }) {
  const v = props.L.vessel;
  if (!v) return null;
  const y = vesselLevel(v, props.current, props.max);
  return (
    <Svg width={22} height={30} viewBox="0 0 120 162">
      <Defs>
        <ClipPath id="pdf-vessel">
          <Path d={v.body} />
        </ClipPath>
      </Defs>
      <Path d={v.body} fill={props.L.paper} />
      <G clipPath="url(#pdf-vessel)">
        <Rect x={0} y={y} width={120} height={170} fill={props.L.accent2} fillOpacity={0.55} />
      </G>
      <Path d={v.body} fill="none" stroke={props.L.ink} strokeWidth={6} />
    </Svg>
  );
}

export function SheetPdf({ sheet, look = "classic" }: { sheet: PdfSheet; look?: PdfLookId }) {
  const L = LOOKS[look];
  const s = makeStyles(L);
  const color = L.accent ?? EDITION[sheet.edition];
  return (
    <Document
      title={`${sheet.name} — ficha`}
      author="Grimório de Bolso"
      creator="Grimório de Bolso"
      language="pt-BR"
    >
      <Page size="A4" style={s.page} wrap>
        <Frame L={L} color={color} />
        <View style={s.footer} fixed>
          <Text>{sheet.footer}</Text>
          <Text render={({ pageNumber, totalPages }) => `página ${pageNumber} de ${totalPages}`} />
        </View>
        <View style={s.content}>
          {/* Cabeçalho */}
          <View style={s.header}>
            {sheet.portrait ? (
              <Image src={sheet.portrait} style={[s.portrait, { borderWidth: 2, borderColor: color }]} />
            ) : (
              <View style={[s.seal, { borderColor: color }]}>
                <Text style={[s.sealLetter, { color }]}>{sheet.name.charAt(0).toUpperCase()}</Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={[s.name, L.id === "classic" ? {} : { lineHeight: 1.3 }]}>{sheet.name}</Text>
              <Text style={s.subtitle}>{sheet.subtitle}</Text>
              <View style={s.identity}>
                {sheet.identity.map((i) => (
                  <Text key={i.label}>
                    {i.label}: <Text style={{ color: L.ink }}>{i.value}</Text>
                  </Text>
                ))}
              </View>
            </View>
            <Text style={[s.editionTag, { color, borderColor: color }]}>{sheet.editionLabel}</Text>
          </View>

          {/* Valores principais */}
          <View style={s.vitals}>
            {sheet.vitals.map((v) => (
              <View key={v.label} style={[s.vital, v.hp && L.vessel ? s.vitalHp : {}]}>
                {v.hp && L.vessel ? (
                  <>
                    <View style={{ flexGrow: 1 }}>
                      <Text style={s.vitalLabel}>{v.label}</Text>
                      <Text style={s.vitalValue}>{v.value}</Text>
                    </View>
                    <Vessel L={L} current={v.hp.current} max={v.hp.max} />
                  </>
                ) : (
                  <>
                    <Text style={s.vitalLabel}>{v.label}</Text>
                    <Text style={s.vitalValue}>{v.value}</Text>
                    {v.note ? <Text style={s.vitalNote}>{v.note}</Text> : null}
                  </>
                )}
              </View>
            ))}
          </View>

          {sheet.state.length > 0 && (
            <View style={{ marginBottom: 8 }} wrap={false}>
              <Text style={[s.h3, { color }]}>Situação atual</Text>
              <Text>{sheet.state.join(" · ")}</Text>
            </View>
          )}

          <View style={s.columns}>
            <View style={s.left}>
              <H2 color={color} s={s} L={L}>
                Atributos
              </H2>
              {sheet.abilities.map((a) => (
                <View key={a.short} style={s.ability} wrap={false}>
                  {L.abilityFrame ? (
                    <View style={s.abilityFramed}>
                      <Svg width={34} height={34} viewBox="0 0 40 40" style={s.abilitySvg}>
                        {L.abilityFrame(color)}
                      </Svg>
                      <Text style={[s.abilityMod, s.abilityModFramed]}>{a.mod}</Text>
                    </View>
                  ) : (
                    <Text style={s.abilityMod}>{a.mod}</Text>
                  )}
                  <View style={s.abilityName}>
                    <Text style={{ fontWeight: 700 }}>
                      {a.name} <Text style={s.abilityMeta}>{a.score}</Text>
                    </Text>
                    <Text style={s.abilityMeta}>
                      Resistência {a.save}
                      {a.saveProficient ? " · proficiente" : ""}
                    </Text>
                  </View>
                </View>
              ))}
              <H2 color={color} s={s} L={L}>
                Passivas
              </H2>
              {sheet.passives.map((p) => (
                <View key={p.label} style={s.row}>
                  <Text style={s.skillName}>{p.label}</Text>
                  <Text style={s.value}>{p.value}</Text>
                </View>
              ))}
            </View>
            <View style={s.right}>
              <H2 color={color} s={s} L={L}>
                Perícias
              </H2>
              {sheet.skills.map((k) => (
                <View key={k.name} style={s.row}>
                  <SkillMark mark={k.mark} color={color} s={s} L={L} />
                  <Text style={s.skillName}>
                    {k.name} <Text style={s.small}>({k.ability})</Text>
                  </Text>
                  <Text style={s.value}>{k.value}</Text>
                </View>
              ))}
              <Text style={[s.small, { marginTop: 3 }]}>
                Círculo cheio: proficiente. Círculo duplo: especialização.
              </Text>
            </View>
          </View>

          <H2 color={color} s={s} L={L}>
            Proficiências
          </H2>
          {sheet.proficiencies.map((p) => (
            <View key={p.label} style={s.fact}>
              <Text style={s.factLabel}>{p.label}</Text>
              <Text style={s.factValue}>{p.value}</Text>
            </View>
          ))}

          {sheet.attacks.length > 0 && (
            <View wrap={false}>
              <H2 color={color} s={s} L={L}>
                Ataques
              </H2>
              <View style={s.table}>
                <View style={s.tr}>
                  <Text style={[s.th, { flex: 2 }]}>Ataque</Text>
                  <Text style={[s.th, { width: 50 }]}>Acerto</Text>
                  <Text style={[s.th, { flex: 2 }]}>Dano</Text>
                  <Text style={[s.th, { flex: 2 }]}>Observação</Text>
                </View>
                {sheet.attacks.map((a) => (
                  <View key={a.name} style={s.tr}>
                    <Text style={{ flex: 2, fontWeight: 700 }}>{a.name}</Text>
                    <Text style={{ width: 50 }}>{a.toHit}</Text>
                    <Text style={{ flex: 2 }}>{a.damage}</Text>
                    <Text style={[s.small, { flex: 2 }]}>{a.note}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {sheet.resources.length > 0 && (
            <View wrap={false}>
              <H2 color={color} s={s} L={L}>
                Recursos
              </H2>
              <View style={s.table}>
                {sheet.resources.map((r) => (
                  <View key={r.name} style={s.tr}>
                    <Text style={{ flex: 2, fontWeight: 700 }}>{r.name}</Text>
                    <Text style={{ width: 70 }}>{r.value}</Text>
                    <Text style={[s.small, { flex: 2 }]}>Recupera: {r.recovery}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {sheet.spellcasting && (
            <View>
              <H2 color={color} s={s} L={L}>
                Magias
              </H2>
              {sheet.spellcasting.classes.map((c) => (
                <View key={c.name} style={s.fact}>
                  <Text style={[s.factLabel, { color: L.ink, fontWeight: 700 }]}>{c.name}</Text>
                  <Text style={s.factValue}>{c.line}</Text>
                </View>
              ))}
              <View style={s.fact}>
                <Text style={s.factLabel}>Espaços</Text>
                <Text style={s.factValue}>{sheet.spellcasting.slots}</Text>
              </View>
              {sheet.spellcasting.spells.length === 0 && <Text style={s.small}>Nenhuma magia na ficha.</Text>}
              {sheet.spellcasting.spells.map((g) => (
                <View key={g.level}>
                  <Text style={[s.h3, { color }]} minPresenceAhead={30}>
                    {g.level}
                  </Text>
                  {g.items.map((m) => (
                    <View key={m.name + m.status} style={s.tr} wrap={false}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontWeight: 700 }}>{m.name}</Text>
                        <Text style={s.small}>{m.detail}</Text>
                      </View>
                      <Text style={[s.pill, { width: 130, textAlign: "right" }]}>
                        {m.favorite ? `${m.status} · favorita` : m.status}
                      </Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          )}

          <View>
            <H2 color={color} s={s} L={L}>
              Inventário
            </H2>
            <View style={s.fact}>
              <Text style={s.factLabel}>Moedas</Text>
              <Text style={s.factValue}>{sheet.inventory.coins}</Text>
            </View>
            <View style={s.fact}>
              <Text style={s.factLabel}>Carga</Text>
              <Text style={s.factValue}>{sheet.inventory.load}</Text>
            </View>
            {sheet.inventory.items.length > 0 ? (
              <View style={[s.table, { marginTop: 4 }]}>
                <View style={s.tr}>
                  <Text style={[s.th, { flex: 3 }]}>Item</Text>
                  <Text style={[s.th, { width: 36, textAlign: "right" }]}>Qtd.</Text>
                  <Text style={[s.th, { width: 56, textAlign: "right" }]}>Peso</Text>
                  <Text style={[s.th, { flex: 2, paddingLeft: 10 }]}>Estado</Text>
                </View>
                {sheet.inventory.items.map((i, n) => (
                  <View key={`${i.name}-${n}`} style={s.tr} wrap={false}>
                    <Text style={{ flex: 3 }}>{i.name}</Text>
                    <Text style={{ width: 36, textAlign: "right" }}>{i.quantity}</Text>
                    <Text style={{ width: 56, textAlign: "right" }}>{i.weight}</Text>
                    <Text style={[s.small, { flex: 2, paddingLeft: 10 }]}>{i.flags}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={s.small}>Inventário vazio.</Text>
            )}
          </View>

          <H2 color={color} s={s} L={L}>
            Características
          </H2>
          {sheet.features.map((g) => (
            <View key={g.title}>
              <Text style={[s.h3, { color }]} minPresenceAhead={24}>
                {g.title}
              </Text>
              {g.entries.map((e, n) => (
                <View key={`${e.name}-${n}`} style={{ marginBottom: 2 }} wrap={false}>
                  <Text style={{ fontWeight: 700 }}>{e.name}</Text>
                  {e.detail ? <Text style={s.small}>{e.detail}</Text> : null}
                </View>
              ))}
            </View>
          ))}

          {sheet.story.length > 0 && (
            <View>
              <H2 color={color} s={s} L={L}>
                Personalidade e história
              </H2>
              {sheet.story.map((t) => (
                <View key={t.label} style={{ marginBottom: 5 }}>
                  <Text style={[s.h3, { color }]} minPresenceAhead={20}>
                    {t.label}
                  </Text>
                  <Text style={s.para}>{t.text}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </Page>
    </Document>
  );
}
