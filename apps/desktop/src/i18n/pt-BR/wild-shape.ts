import type { Beast } from "@dnd/content-schema";
import { meters } from "./common";

const m = (ft: number) => meters((ft / 5) * 1.5);

export const wildShapeText = {
  title: "Forma Selvagem",
  limits: (cr: string, fly: boolean, swim: boolean, hours: number, slot: "action" | "bonus") =>
    [
      `ND máx. ${cr}`,
      fly ? null : "sem voo",
      swim ? null : "sem natação",
      `até ${hours} ${hours === 1 ? "hora" : "horas"}`,
      slot === "action" ? "ação" : "Ação Bônus",
    ]
      .filter(Boolean)
      .join(" · "),
  uses: (available: number | null, max: number | null) =>
    max === null ? "usos ilimitados" : `${available}/${max} usos`,
  cr: (cr: string) => `ND ${cr}`,
  ac: (ac: number) => `CA ${ac}`,
  hp: (hp: number) => `PV ${hp}`,
  speed: (s: Beast["speed"]) =>
    [
      m(s.walk),
      s.climb ? `escalada ${m(s.climb)}` : null,
      s.swim ? `natação ${m(s.swim)}` : null,
      s.fly ? `voo ${m(s.fly)}` : null,
      s.burrow ? `escavação ${m(s.burrow)}` : null,
    ]
      .filter(Boolean)
      .join(", "),
  physical: (str: number, dex: number, con: number) => `FOR ${str} · DES ${dex} · CON ${con}`,
  senses: (s: Beast["senses"]) =>
    [
      s.darkvision ? `visão no escuro ${m(s.darkvision)}` : null,
      s.blindsight ? `percepção às cegas ${m(s.blindsight)}` : null,
      s.tremorsense ? `sentido sísmico ${m(s.tremorsense)}` : null,
      `Percepção passiva ${s.passivePerception}`,
    ]
      .filter(Boolean)
      .join(", "),
  trail: "Trilha de formas",
  tierLevel: (l: number) => `${l}º nível`,
  tierText: (cr: string, fly: boolean, swim: boolean, known: number | null) =>
    [
      `ND até ${cr}`,
      fly ? "voa" : "sem voo",
      swim ? "nada" : "sem natação",
      known !== null ? `${known} formas` : null,
    ]
      .filter(Boolean)
      .join(" · "),
  tierNow: "você está aqui",
  tabNow: (n: number) => `Posso virar agora (${n})`,
  tabLater: (n: number) => `Vem depois (${n})`,
  filters: "Filtrar por",
  filter: { swim: "nada", fly: "voa", climb: "escala", burrow: "cava" },
  unlockAt: (l: number) => `libera no ${l}º nível`,
  neverUnlock: "não libera com a Forma Selvagem",
  compare: (ac: number, myAc: number, hp: number, myHp: number) =>
    `CA ${ac} (você ${myAc}) · PV ${hp} (seus ${myHp})`,
  attackLine: (name: string, hit: number, dmg: string | null) =>
    `${name} ${hit >= 0 ? "+" : ""}${hit}${dmg ? `, ${dmg}` : ""}`,
  fromBook: "do seu livro",
  search: "Procurar fera",
  none: "Nenhuma fera com esse nome dentro do seu limite.",
  more: (n: number) => `e mais ${n} — refine a busca.`,
  assume: (name: string) => `Assumir a forma de ${name}`,
  assumeShort: "Assumir",
  assumed: (name: string) => `Forma Selvagem: ${name}.`,
  assumedTemp: (name: string, temp: number) => `Forma Selvagem: ${name} (+${temp} PV temporários).`,
  active: (name: string) => `Em forma de ${name}`,
  formHp: (hp: number, max: number) => `PV da forma: ${hp}/${max}`,
  formHpNote: "O dano sai destes PV; se zerarem, você volta e o excesso passa para os seus.",
  tempNote: "Seus PV continuam os seus; os temporários da forma estão no painel de PV.",
  noCast: "Nesta forma você não conjura magias (a Concentração continua).",
  canCast: "Magias da Besta: você pode conjurar nesta forma.",
  attacks: "Os ataques da fera estão em Ataques.",
  traits: "Traços",
  multiattack: "Ataques Múltiplos",
  revert: "Voltar à forma normal",
  reverted: "Voltou à forma normal.",
  slotHealLabel: "Curar com espaço de magia (Ação Bônus)",
  slotOption: (level: number, left: number) => `${level}º círculo (${left} livre${left === 1 ? "" : "s"})`,
  slotHeal: "Curar na forma",
  slotHealRoll: (level: number) => `Forma Selvagem de Combate (${level}º círculo)`,
  slotHealed: (level: number, dice: string, total: number) =>
    `Gastou um espaço de ${level}º círculo: ${dice} = ${total} PV para a forma.`,
  elementalCost: (uses: number) => `Elemental: gasta ${uses} usos`,
  known: (n: number, max: number) => `Formas conhecidas (${n}/${max})`,
  knownEmpty: "Nenhuma forma escolhida ainda.",
  chooseForms: "Escolher formas conhecidas",
  doneChoosing: "Concluir",
  formsSaved: (n: number) => `Formas conhecidas: ${n}.`,
  knownHint: "Troque uma forma ao terminar um Descanso Longo.",
  ownProfs: "Perícias e salvaguardas: vale o maior entre o seu bônus e o do bloco da fera.",
  srdNote: "Textos das feras em inglês (SRD).",
} as const;
