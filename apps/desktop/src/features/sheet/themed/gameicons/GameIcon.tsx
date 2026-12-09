/**
 * Placas de ícone do visual temático, no acabamento das pranchas do canvas ("Ícones das
 * classes", "Ícones de espécies e talentos"): desenho do game-icons.net em relevo, cor da
 * classe, fundo pintado e aro dourado. Formato: quadrado = você usa; redondo = passiva;
 * octógono = reação.
 *
 * Desenhos: game-icons.net (CC BY 3.0), créditos na tela Sistema. Os filtros ficam uma vez só
 * na página (`GameIconDefs`).
 */
import type { ContentPack } from "@dnd/content-schema";
import type { AttackLine, CharacterState } from "@dnd/rules-engine";
import { useId, useSyncExternalStore } from "react";
import {
  BOOK,
  CLASS_COLORS,
  EMBLEMS,
  EXTRA,
  FEATS,
  FEATURES,
  GENERIC_ITEM,
  ITEMS,
  RACES,
  SUBRACES,
  TRAITS,
  type Shape,
  type Spec,
} from "./map";

export type IconSpec = { glyph: string; shape: Shape; color: string; light: string };

// Os desenhos (~0,5 MB) só são carregados quando a primeira placa aparece, para não pesar na
// abertura do app nem nos visuais sem pacote.
let glyphs: Record<string, string> | null = null;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
function loadGlyphs() {
  loading ??= import("./glyphs").then((m) => {
    glyphs = m.GLYPHS;
    listeners.forEach((l) => l());
  });
  return loading;
}
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  void loadGlyphs();
  return () => void listeners.delete(cb);
};
const useGlyphs = () =>
  useSyncExternalStore(
    subscribe,
    () => glyphs,
    () => glyphs,
  );

const GOLD: [string, string] = ["#a8802a", "#fff0c8"];
const OCT = "M100 10 H412 L502 100 V412 L412 502 H100 L10 412 V100 Z";

const full = (s: Spec, colors: [string, string] = GOLD): IconSpec => ({
  glyph: s[0],
  shape: s[1],
  color: s[2] ?? colors[0],
  light: s[3] ?? colors[1],
});

/** Filtros e degradês comuns (uma vez por página). */
export function GameIconDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
      <defs>
        <filter id="gi-paint" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="3" seed="7" result="n" />
          <feColorMatrix in="n" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .5 -.1" result="nm" />
          <feComposite in="nm" in2="SourceGraphic" operator="in" />
        </filter>
        <filter id="gi-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="3" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .22 0" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id="gi-back" x="-50%" y="-50%" width="200%" height="200%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="14" />
          <feGaussianBlur stdDeviation="26" />
        </filter>
        <filter id="gi-lit" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="8" result="b" />
          <feSpecularLighting
            in="b"
            surfaceScale="12"
            specularConstant="1.1"
            specularExponent="16"
            lightingColor="#fff2d2"
            result="spec"
          >
            <feDistantLight azimuth="235" elevation="40" />
          </feSpecularLighting>
          <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn" />
          <feDiffuseLighting
            in="b"
            surfaceScale="12"
            diffuseConstant="1.1"
            lightingColor="#ffffff"
            result="diff"
          >
            <feDistantLight azimuth="235" elevation="42" />
          </feDiffuseLighting>
          <feComposite
            in="SourceGraphic"
            in2="diff"
            operator="arithmetic"
            k1="1.25"
            k2="0"
            k3="0"
            k4="0"
            result="sh"
          />
          <feComposite in="sh" in2="SourceAlpha" operator="in" result="shIn" />
          <feComposite
            in="specIn"
            in2="shIn"
            operator="arithmetic"
            k1="0"
            k2=".7"
            k3="1"
            k4="0"
            result="l1"
          />
          <feMorphology in="SourceAlpha" operator="dilate" radius="5" result="dil" />
          <feComposite in="dil" in2="SourceAlpha" operator="out" result="ol" />
          <feFlood floodColor="#0a0604" />
          <feComposite in2="ol" operator="in" result="olc" />
          <feOffset in="SourceAlpha" dx="0" dy="14" result="so" />
          <feGaussianBlur in="so" stdDeviation="9" result="sb" />
          <feFlood floodColor="#000" floodOpacity=".75" />
          <feComposite in2="sb" operator="in" result="shadow" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="olc" />
            <feMergeNode in="l1" />
          </feMerge>
        </filter>
        <radialGradient id="gi-vig2" cx=".5" cy=".42" r=".75">
          <stop offset=".45" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".85" />
        </radialGradient>
        <linearGradient id="gi-rimfr" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9c08a" />
          <stop offset="1" stopColor="#6a5430" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function GameIcon(props: { icon: IconSpec; size?: number; label?: string; className?: string }) {
  const { glyph, shape, color, light } = props.icon;
  const uid = useId().replace(/:/g, "");
  const all = useGlyphs();
  const d = all ? (all[glyph] ?? all["sparkles"] ?? "") : "";
  const s = props.size ?? 44;
  const clip =
    shape === "ci" ? (
      <circle cx="256" cy="256" r="246" />
    ) : shape === "oc" ? (
      <path d={OCT} />
    ) : (
      <rect x="10" y="10" width="492" height="492" rx="26" />
    );
  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 512 512"
      className={props.className ?? "gi"}
      style={{ flex: "none" }}
      {...(props.label ? { role: "img", "aria-label": props.label } : { "aria-hidden": true })}
    >
      <defs>
        <clipPath id={`c${uid}`}>{clip}</clipPath>
        <radialGradient id={`b${uid}`} cx=".5" cy=".38" r=".8">
          <stop offset="0" stopColor={color} />
          <stop offset=".55" stopColor={color} stopOpacity=".35" />
          <stop offset="1" stopColor="#07050a" />
        </radialGradient>
        <linearGradient id={`s${uid}`} x1=".2" y1="0" x2=".8" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset=".55" stopColor={color} />
          <stop offset="1" stopColor="#2a1a10" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#c${uid})`}>
        <rect width="512" height="512" fill="#0b0809" />
        <rect width="512" height="512" fill={`url(#b${uid})`} opacity=".85" />
        <rect width="512" height="512" fill={color} filter="url(#gi-paint)" opacity=".35" />
        <g transform="translate(256 262) scale(.74) translate(-256 -256)">
          {d && <path d={d} fill={light} filter="url(#gi-back)" opacity=".55" />}
          {d && <path d={d} fill={`url(#s${uid})`} filter="url(#gi-lit)" />}
        </g>
        <rect width="512" height="512" fill="url(#gi-vig2)" />
        <rect width="512" height="512" fill="#000" filter="url(#gi-grain)" />
      </g>
      {shape === "ci" ? (
        <>
          <circle cx="256" cy="256" r="246" fill="none" stroke="url(#gi-rimfr)" strokeWidth="10" />
          <circle cx="256" cy="256" r="232" fill="none" stroke="#000" strokeOpacity=".5" strokeWidth="4" />
        </>
      ) : shape === "oc" ? (
        <path d={OCT} fill="none" stroke="url(#gi-rimfr)" strokeWidth="10" />
      ) : (
        <>
          <rect
            x="10"
            y="10"
            width="492"
            height="492"
            rx="26"
            fill="none"
            stroke="url(#gi-rimfr)"
            strokeWidth="10"
          />
          <rect
            x="24"
            y="24"
            width="464"
            height="464"
            rx="16"
            fill="none"
            stroke="#000"
            strokeOpacity=".5"
            strokeWidth="4"
          />
        </>
      )}
    </svg>
  );
}

// ───────────────────────────── Qual ícone ─────────────────────────────

const classColors = (classId: string | null | undefined): [string, string] =>
  CLASS_COLORS[classId ?? ""] ?? GOLD;

/** Emblema da classe (cabeçalho do grupo na aba Características). */
export function classEmblem(classId: string): IconSpec | null {
  const e = EMBLEMS[classId];
  return e ? full(e, classColors(classId)) : null;
}

/**
 * Característica de classe/subclasse: a da prancha; senão a versão-base ("…-2", "…-d8",
 * "…-improvement"); senão as genéricas (Conjuração, Maestria em Arma…); senão o emblema.
 */

/**
 * Ícone de característica sem entrada no mapa (as que vêm do livro, as de subclasses dos
 * suplementos): escolhido pelas palavras do nome — a que aparece mais à direita no id, que é o nome
 * da característica, não o da subclasse. Sem palavra conhecida, um desenho da classe escolhido pelo
 * id, para duas características não repetirem o mesmo ícone.
 */
export const KEYWORDS: Array<[string, string]> = [
  ["aparar", "shield-reflect"],
  ["desarm", "snatch"],
  ["derrub", "boot-stomp"],
  ["contra-atac", "sword-spin"],
  ["precis", "on-target"],
  ["superioridade", "rolling-dices"],
  ["estudioso", "scroll-unfurled"],
  ["inimigo", "eye-target"],
  ["manobra", "sword-brandish"],
  ["ataque", "sword-brandish"],
  ["golpe", "punch-blast"],
  ["escudo", "shield"],
  ["defesa", "heart-shield"],
  ["guardi", "templar-shield"],
  ["proteg", "magic-shield"],
  ["cura", "healing"],
  ["vida", "heart-plus"],
  ["magia", "spell-book"],
  ["feiti", "magic-swirl"],
  ["fogo", "flame"],
  ["chama", "fire-spell-cast"],
  ["incend", "fire-wave"],
  ["gelo", "fireflake"],
  ["frio", "fireflake"],
  ["raio", "lightning-helix"],
  ["relamp", "lightning-storm"],
  ["trov", "thunder-blade"],
  ["tempestade", "lightning-storm"],
  ["sombra", "hidden"],
  ["furtiv", "hidden"],
  ["veneno", "poison-bottle"],
  ["flecha", "arrow-cluster"],
  ["tiro", "target-arrows"],
  ["arco", "bow-arrow"],
  ["besta", "crossbow"],
  ["lamina", "sparkling-sabre"],
  ["espada", "broadsword"],
  ["machado", "battle-axe"],
  ["martelo", "warhammer"],
  ["lanca", "spears"],
  ["fera", "paw-print"],
  ["animal", "paw-heart"],
  ["companheiro", "paw-heart"],
  ["lobo", "fangs"],
  ["garra", "claw-slashes"],
  ["dragao", "dragon-shield"],
  ["draconic", "dragon-orb"],
  ["asa", "feathered-wing"],
  ["voo", "angel-wings"],
  ["olho", "all-seeing-eye"],
  ["visao", "night-vision"],
  ["mente", "brain"],
  ["psiqu", "brainstorm"],
  ["medo", "horned-skull"],
  ["terror", "horned-skull"],
  ["morte", "tombstone"],
  ["necro", "skull-crack"],
  ["alma", "shining-heart"],
  ["divin", "holy-symbol"],
  ["sagrad", "holy-water"],
  ["luz", "sunbeams"],
  ["sol", "sun-radiations"],
  ["lua", "evil-moon"],
  ["estrela", "star-swirl"],
  ["natureza", "oak-leaf"],
  ["planta", "sprout"],
  ["esporo", "dust-cloud"],
  ["vento", "whirlwind"],
  ["agua", "water-splash"],
  ["onda", "waves"],
  ["terra", "stone-block"],
  ["pedra", "stone-wall"],
  ["montanha", "mountains"],
  ["veloc", "running-shoe"],
  ["passo", "footsteps"],
  ["salto", "wingfoot"],
  ["esquiv", "dodge"],
  ["reacao", "shield-reflect"],
  ["furia", "bloody-sword"],
  ["grito", "sound-waves"],
  ["music", "musical-notes"],
  ["cancao", "music-spell"],
  ["inspira", "laurel-crown"],
  ["palavra", "chat-bubble"],
  ["encant", "magic-palm"],
  ["ilus", "domino-mask"],
  ["disfarce", "domino-mask"],
  ["invoca", "magic-portal"],
  ["portal", "magic-portal"],
  ["teleport", "magic-portal"],
  ["tempo", "hourglass"],
  ["ritual", "candles"],
  ["pacto", "pentagram-rose"],
  ["patrono", "warlock-eye"],
  ["infer", "hell-crosses"],
  ["fada", "fairy-wings"],
  ["feeric", "fairy-wand"],
  ["genio", "magic-lamp"],
  ["arcan", "orb-wand"],
  ["runa", "rune-stone"],
  ["ferrament", "toolbox"],
  ["conhecimento", "open-book"],
  ["saber", "open-book"],
  ["resist", "vibrating-shield"],
  ["imun", "magic-shield"],
  ["sangue", "heartburn"],
  ["ki", "yin-yang"],
  ["foco", "yin-yang"],
  ["mao", "open-palm"],
  ["punho", "fist"],
  ["corpo", "heart-beats"],
  ["forma", "paw-print"],
  ["cavalo", "horseshoe"],
  ["montaria", "saddle"],
  ["armadilha", "wolf-trap"],
  ["sorte", "clover"],
  ["truque", "card-pickup"],
  ["ladr", "lockpicks"],
  ["assassin", "dripping-knife"],
  ["veloz", "wingfoot"],
  ["critico", "sword-wound"],
  ["duel", "dervish-swords"],
  ["cavaleiro", "chess-knight"],
  ["samurai", "two-handed-sword"],
  ["campeao", "laurels-trophy"],
  ["eco", "shield-echoes"],
  ["psi", "brainstorm"],
  ["arcanista", "crystal-wand"],
  ["artilh", "bright-explosion"],
  ["explos", "explosion-rays"],
];
export const POOL: Record<string, string[]> = {
  barbarian: [
    "axe-swing",
    "bloody-sword",
    "horned-helm",
    "war-axe",
    "fangs",
    "boot-stomp",
    "heart-beats",
    "thor-fist",
  ],
  bard: ["lyre", "harp", "flute", "violin", "musical-score", "drum", "bugle-call", "theater-curtains"],
  cleric: [
    "holy-symbol",
    "holy-water",
    "heraldic-sun",
    "chalice-drops",
    "spiked-halo",
    "sunbeams",
    "healing",
    "winged-scepter",
  ],
  druid: [
    "oak-leaf",
    "sprout",
    "linden-leaf",
    "acorn",
    "circle-forest",
    "paw-print",
    "curling-vines",
    "falling-leaf",
  ],
  fighter: [
    "sword-brandish",
    "shield-bounces",
    "crossed-sabres",
    "sword-array",
    "dervish-swords",
    "breastplate",
    "heavy-helm",
    "two-handed-sword",
  ],
  monk: [
    "yin-yang",
    "lotus-flower",
    "fist",
    "punch-blast",
    "open-palm",
    "whirlwind",
    "triple-yin",
    "wingfoot",
  ],
  paladin: [
    "winged-shield",
    "templar-shield",
    "shining-sword",
    "holy-symbol",
    "knight-banner",
    "heart-armor",
    "sun-spear",
    "laurel-crown",
  ],
  ranger: [
    "quiver",
    "bow-arrow",
    "arrow-scope",
    "hunter-eyes",
    "paw-print",
    "footprint",
    "broadhead-arrow",
    "compass",
  ],
  rogue: [
    "lockpicks",
    "daggers",
    "domino-mask",
    "hidden",
    "smoke-bomb",
    "dripping-knife",
    "snatch",
    "curvy-knife",
  ],
  sorcerer: [
    "unstable-orb",
    "magic-swirl",
    "fire-spell-cast",
    "dragon-orb",
    "focused-lightning",
    "comet-spark",
    "vibrating-ball",
    "crystal-shine",
  ],
  warlock: [
    "warlock-eye",
    "pentagram-rose",
    "evil-book",
    "bottled-shadow",
    "burning-eye",
    "hell-crosses",
    "six-eyes",
    "evil-moon",
  ],
  wizard: [
    "wizard-staff",
    "spell-book",
    "orb-wand",
    "crystal-ball",
    "scroll-quill",
    "secret-book",
    "magic-portal",
    "book-aura",
  ],
};
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
/** Ícone escolhido pelo nome (id) da característica; `null` se nenhuma palavra bate. */
export function keywordGlyph(featureId: string): string | null {
  const id = fold(featureId);
  let best: string | null = null;
  let at = -1;
  for (const [k, glyph] of KEYWORDS) {
    const i = id.lastIndexOf(k);
    // "ki" e "psi" só como palavra inteira (não dentro de "kit" ou "psique").
    if (i < 0 || (k.length <= 3 && !new RegExp(`(^|-)${k}(-|$)`).test(id))) continue;
    if (i > at) {
      at = i;
      best = glyph;
    }
  }
  return best;
}
function poolGlyph(classId: string, featureId: string): string {
  const pool = POOL[classId] ?? ["sparkles", "star-medal", "upgrade", "cut-diamond"];
  let h = 0;
  for (const c of featureId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return pool[h % pool.length]!;
}

export function featureIcon(classId: string, featureId: string): IconSpec {
  const colors = classColors(classId);
  const base = featureId.replace(/-(\d+|d\d+|improvement(-\d+)?)$/, "");
  const hit =
    FEATURES[`${classId}:${featureId}`] ??
    FEATURES[`${classId}:${base}`] ??
    EXTRA[featureId] ??
    EXTRA[base] ??
    (featureId.startsWith("improvement") ? EXTRA["improvement"] : undefined);
  if (hit) return full(hit, colors);
  return full([keywordGlyph(featureId) ?? poolGlyph(classId, featureId), "ci"], colors);
}

export function raceIcon(raceId: string): IconSpec | null {
  const r = RACES[raceId];
  return r ? full(r) : null;
}

export function traitIcon(raceId: string, traitId: string): IconSpec {
  if (traitId.startsWith("livro-")) return full(BOOK.trait!);
  const hit = TRAITS[traitId] ?? SUBRACES[traitId] ?? RACES[raceId];
  return hit ? full(hit) : full(BOOK.trait!);
}

export function featIcon(featId: string): IconSpec {
  if (featId.startsWith("livro-")) return full(BOOK.feat!);
  const hit = FEATS[featId];
  return hit ? full(hit) : full(BOOK.feat!);
}

export function itemIcon(itemId: string | null | undefined): IconSpec {
  return full(ITEMS[itemId ?? ""] ?? GENERIC_ITEM);
}

/** Tábua de ataque: o item da arma; desarmado = soco; magia = mão em chamas. */
export function attackIcon(a: AttackLine, state: CharacterState, _pack: ContentPack): IconSpec {
  if (a.origin === "unarmed") return full(["punch-blast", "sq"]);
  if (a.origin === "beast") return full(["claw-slashes", "sq"]);
  if (a.kind === "spell") return full(["fire-spell-cast", "sq"], ["#7a52c8", "#e8dcff"]);
  if (a.origin === "weapon") {
    const entry = state.inventory.find((e) => a.id === `item-${e.uid}` || a.id.startsWith(`item-${e.uid}-`));
    if (entry?.itemId) return itemIcon(entry.itemId);
  }
  return a.kind === "weapon" ? itemIcon("longsword") : full(["sparkles", "sq"]);
}

/** Recurso com usos (Forma Selvagem, Retomar o Fôlego…): a placa da característica de onde vem. */
export function resourceIcon(
  classIds: readonly string[],
  r: { id: string; source: { id: string } },
): IconSpec | null {
  for (const c of classIds)
    for (const id of [r.id, r.source.id]) {
      const hit = FEATURES[`${c}:${id}`] ?? FEATURES[`${c}:${id.replace(/-(\d+|d\d+)$/, "")}`];
      if (hit) return full(hit, classColors(c));
    }
  const other = TRAITS[r.id] ?? FEATS[r.id] ?? TRAITS[r.source.id] ?? FEATS[r.source.id];
  return other ? full(other) : null;
}
