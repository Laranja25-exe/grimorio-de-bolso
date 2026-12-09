import type { Ability, Choice, Effect, Feat, Name } from "@dnd/content-schema";
import { ABILITY_IDS, meta, n } from "../common";
import { ITEMS_2014 } from "./items";

/**
 * Talentos do Livro do Jogador 2014 (cap. 6, "Talentos", p. 165–172), regra OPCIONAL: só aparecem
 * quando a ficha liga "Usar talentos" (decisão do usuário, 16/11/2026 — B-11).
 *
 * O SRD 5.1 traz só o Agarrador (Imobilizador). Os demais vêm do livro de referência como FATOS:
 * nome em português, pré-requisitos e números. O `summary` é um resumo escrito para o app, não o
 * texto do livro. O que não é número (vantagens situacionais, reações) fica no resumo e o talento
 * fica marcado `partial` ou `pending` — nunca escondido.
 */
const m = meta("2014");
type Prereq = Feat["prerequisites"];
const NONE: Prereq = { minLevel: null, abilityAtLeast: null, spellcasting: false };
const ability = (anyOf: Ability[], value = 13): Prereq => ({ ...NONE, abilityAtLeast: { anyOf, value } });
const armor = (id: string): Prereq => ({ ...NONE, armorProficiency: id });
const CASTER: Prereq = { ...NONE, spellcasting: true };

function feat(
  id: string,
  name: Name,
  summary: string,
  options: Partial<
    Pick<Feat, "repeatable" | "prerequisites" | "choices" | "effects" | "mechanics" | "spellGrant">
  > = {},
): Feat {
  return {
    id,
    ...m,
    kind: "feat",
    name,
    category: "general",
    repeatable: false,
    variants: [],
    prerequisites: NONE,
    choices: [],
    effects: [],
    mechanics: "pending",
    summary,
    ...options,
  };
}

/** +1 em um atributo (dos listados), até 20 — os "meio talentos". */
const plusOne = (
  from: readonly Ability[],
  extra: Partial<Extract<Choice, { type: "ability_increase" }>> = {},
): Choice => ({
  id: "ability",
  type: "ability_increase",
  points: 1,
  maxPerAbility: 1,
  cap: 20,
  from: [...from],
  ...extra,
});
const bonus = (a: Ability): Effect => ({ type: "ability_bonus", ability: a, value: 1 });
const prof = (kind: "armor" | "skill" | "tool" | "weapon", id: string): Effect => ({
  type: "proficiency",
  kind,
  id,
});
const WEAPONS = ITEMS_2014.filter((i) => i.kind === "weapon").map((i) => i.id);

export const feats2014: Feat[] = [
  // Escolha "padrão" quando a regra está ligada: o próprio Incremento no Valor de Habilidade.
  feat(
    "ability-score-improvement",
    n("Incremento no Valor de Habilidade", "Ability Score Improvement"),
    "+2 em um atributo ou +1 em dois (máximo 20). É o benefício normal do nível, sem talento.",
    {
      repeatable: true,
      choices: [
        {
          id: "ability",
          type: "ability_increase",
          points: 2,
          maxPerAbility: 2,
          cap: 20,
          from: [...ABILITY_IDS],
        },
      ],
      mechanics: "complete",
    },
  ),
  feat(
    "elemental-adept",
    n("Adepto Elemental", "Elemental Adept"),
    "Escolha ácido, elétrico, fogo, frio ou trovão: suas magias ignoram resistência a esse tipo, e 1 no dado de dano dessas magias conta como 2. Repetível com outro tipo.",
    {
      prerequisites: CASTER,
      repeatable: true,
    },
  ),
  feat(
    "martial-adept",
    n("Adepto Marcial", "Martial Adept"),
    "Aprende duas manobras do Mestre de Batalha e ganha um dado de superioridade d6 (recupera em descanso curto ou longo).",
    {
      effects: [
        {
          type: "resource",
          id: "superiority-dice-feat",
          name: n("Dado de superioridade (Adepto Marcial)", "Superiority die (Martial Adept)"),
          unit: "uses",
          max: { kind: "table", steps: [[1, 1]] },
          shortRest: "all",
        },
      ],
      mechanics: "partial",
    },
  ),
  feat(
    "alert",
    n("Alerta", "Alert"),
    "+5 na iniciativa; não é surpreendido enquanto consciente; criaturas ocultas não ganham vantagem contra você por isso.",
    {
      effects: [{ type: "initiative_bonus", value: 5 }],
      mechanics: "partial",
    },
  ),
  feat(
    "dual-wielder",
    n("Ambidestro", "Dual Wielder"),
    "+1 na CA com uma arma corpo a corpo em cada mão; luta com duas armas mesmo que não sejam leves; saca ou guarda duas armas de uma vez.",
  ),
  feat(
    "savage-attacker",
    n("Atacante Bestial", "Savage Attacker"),
    "Uma vez por turno, ao rolar o dano de um ataque corpo a corpo com arma, rola de novo os dados da arma e fica com qualquer um dos resultados.",
  ),
  feat(
    "sharpshooter",
    n("Atirador Aguçado", "Sharpshooter"),
    "Sem desvantagem por longo alcance; ignora meia cobertura e três quartos de cobertura; pode trocar −5 no ataque com arma à distância por +10 no dano.",
  ),
  feat(
    "spell-sniper",
    n("Atirador de Magia", "Spell Sniper"),
    "Dobra o alcance das magias com jogada de ataque; ignora meia cobertura e três quartos de cobertura; aprende um truque de ataque de uma lista de conjurador.",
    {
      prerequisites: CASTER,
    },
  ),
  feat(
    "athlete",
    n("Atleta", "Athlete"),
    "+1 em Força ou Destreza; levantar-se custa só 1,5 m; escalar não custa movimento extra; salto com corrida após só 1,5 m.",
    {
      choices: [plusOne(["str", "dex"])],
      mechanics: "partial",
    },
  ),
  feat(
    "actor",
    n("Ator", "Actor"),
    "+1 em Carisma; vantagem em Atuação e Enganação ao se passar por outra pessoa; imita vozes e sons ouvidos por 1 minuto.",
    {
      effects: [bonus("cha")],
      mechanics: "partial",
    },
  ),
  feat(
    "mounted-combatant",
    n("Combatente Montado", "Mounted Combatant"),
    "Montado: vantagem contra criaturas desmontadas menores que a montaria; pode desviar ataques da montaria para você; a montaria evita dano em resistências de Destreza como com Evasão.",
  ),
  feat(
    "war-caster",
    n("Conjurador de Guerra", "War Caster"),
    "Vantagem nas resistências de Constituição para manter a Concentração ao sofrer dano; componentes somáticos com as mãos ocupadas; pode conjurar uma magia de 1 ação como ataque de oportunidade.",
    {
      prerequisites: CASTER,
    },
  ),
  feat(
    "ritual-caster",
    n("Conjurador de Ritual", "Ritual Caster"),
    "Ganha um livro de rituais com duas magias de 1º nível com descritor ritual de uma classe à escolha; pode copiar outras magias ritual que encontrar.",
    {
      prerequisites: ability(["int", "wis"]),
    },
  ),
  feat(
    "healer",
    n("Curandeiro", "Healer"),
    "Estabilizar com kit de primeiros-socorros deixa a criatura com 1 PV; com uma ação e um uso do kit, cura 1d6 + 4 + o número de Dados de Vida dela (uma vez por descanso para cada criatura).",
  ),
  feat(
    "defensive-duelist",
    n("Duelista Defensivo", "Defensive Duelist"),
    "Empunhando arma de acuidade proficiente, pode usar a reação para somar o bônus de proficiência à CA contra um ataque corpo a corpo.",
    {
      prerequisites: ability(["dex"]),
    },
  ),
  feat(
    "crossbow-expert",
    n("Especialista em Besta", "Crossbow Expert"),
    "Ignora a recarga das bestas; sem desvantagem à distância com inimigo a 1,5 m; ataca com besta de mão como ação bônus após atacar com arma de uma mão.",
  ),
  feat(
    "tavern-brawler",
    n("Especialista em Briga", "Tavern Brawler"),
    "+1 em Força ou Constituição; proficiência com armas improvisadas; ataque desarmado causa 1d4; após acertar desarmado ou com arma improvisada, pode tentar agarrar como ação bônus.",
    {
      choices: [plusOne(["str", "con"])],
      effects: [{ type: "unarmed_strike", abilities: ["str"], die: [[1, 4]] }],
      mechanics: "partial",
    },
  ),
  feat(
    "dungeon-delver",
    n("Explorador de Cavernas", "Dungeon Delver"),
    "Vantagem para achar portas secretas e nas resistências contra armadilhas; resistência a dano de armadilhas; procura armadilhas em ritmo normal.",
  ),
  feat(
    "grappler",
    n("Imobilizador", "Grappler"),
    "Vantagem nos ataques contra a criatura que você agarra; com uma ação, pode tentar imobilizá-la (os dois ficam impedidos). Único talento de 2014 que está no SRD 5.1.",
    {
      prerequisites: ability(["str"]),
    },
  ),
  feat(
    "magic-initiate",
    n("Iniciado em Magia", "Magic Initiate"),
    "Escolha bardo, bruxo, clérigo, druida, feiticeiro ou mago: aprende dois truques e uma magia de 1º nível dessa lista, que pode conjurar uma vez por descanso longo.",
    {
      // LdJ 2014: o atributo é o da classe escolhida (Car para bardo, bruxo e feiticeiro; Sab para
      // clérigo e druida; Int para mago); a magia de 1º nível sai uma vez no nível mais baixo, sem espaço.
      spellGrant: {
        lists: ["bard", "cleric", "druid", "sorcerer", "warlock", "wizard"],
        cantrips: 2,
        level1: 1,
        ability: "by-list",
        slotCasting: false,
      },
      mechanics: "complete",
    },
  ),
  feat(
    "charger",
    n("Investida Poderosa", "Charger"),
    "Depois de usar Disparada, pode atacar corpo a corpo ou empurrar como ação bônus; se andou 3 m em linha reta, +5 no dano ou empurra 3 m.",
  ),
  feat(
    "inspiring-leader",
    n("Líder Inspirador", "Inspiring Leader"),
    "Com 10 minutos de discurso, até seis criaturas aliadas ganham PV temporários iguais ao seu nível + modificador de Carisma (uma vez por descanso para cada uma).",
    {
      prerequisites: ability(["cha"]),
    },
  ),
  feat(
    "polearm-master",
    n("Maestria em Arma de Haste", "Polearm Master"),
    "Com glaive, alabarda ou bordão, ataque bônus com a outra ponta (d4 de concussão); com essas armas ou lança longa, criaturas que entram no seu alcance provocam ataque de oportunidade.",
  ),
  feat(
    "medium-armor-master",
    n("Maestria em Armadura Média", "Medium Armor Master"),
    "Armadura média não dá desvantagem em Furtividade e soma até +3 de Destreza na CA (com DES 16 ou mais).",
    {
      prerequisites: armor("medium-armor"),
      effects: [{ type: "medium_armor_mastery" }],
      mechanics: "complete",
    },
  ),
  feat(
    "heavy-armor-master",
    n("Maestria em Armadura Pesada", "Heavy Armor Master"),
    "+1 em Força; com armadura pesada, dano de concussão, cortante e perfurante de ataques não mágicos diminui 3.",
    {
      prerequisites: armor("heavy-armor"),
      effects: [bonus("str")],
      mechanics: "partial",
    },
  ),
  feat(
    "mage-slayer",
    n("Matador de Conjuradores", "Mage Slayer"),
    "Reação para atacar quem conjura a 1,5 m; quem você fere tem desvantagem para manter a Concentração; vantagem nas resistências contra magias conjuradas a 1,5 m.",
  ),
  feat(
    "keen-mind",
    n("Mente Afiada", "Keen Mind"),
    "+1 em Inteligência; sempre sabe onde fica o norte e quantas horas faltam para o nascer ou o pôr do sol; lembra com precisão o que viu ou ouviu no último mês.",
    {
      effects: [bonus("int")],
      mechanics: "partial",
    },
  ),
  feat(
    "weapon-master",
    n("Mestre de Armas", "Weapon Master"),
    "+1 em Força ou Destreza e proficiência com quatro armas simples ou marciais à escolha.",
    {
      choices: [
        plusOne(["str", "dex"]),
        { id: "weapons", type: "proficiency", kind: "weapon", choose: 4, from: WEAPONS },
      ],
      mechanics: "complete",
    },
  ),
  feat(
    "great-weapon-master",
    n("Mestre de Armas Grandes", "Great Weapon Master"),
    "Ataque bônus após um crítico ou derrubar uma criatura a 0 PV; pode trocar −5 no ataque com arma pesada por +10 no dano.",
    {
      // O −5/+10 vira um botão nos ataques corpo a corpo com arma Pesada proficiente; o ataque bônus fica no texto.
      effects: [{ type: "heavy_weapon_power", mode: "minus5plus10" }],
      mechanics: "complete",
    },
  ),
  feat(
    "shield-master",
    n("Mestre de Escudo", "Shield Master"),
    "Com escudo: empurrar como ação bônus após atacar; soma a CA do escudo em resistências de Destreza contra efeitos que o tenham como alvo; reação para não sofrer dano em resistência de Destreza bem-sucedida.",
  ),
  feat(
    "mobile",
    n("Mobilidade", "Mobile"),
    "+3 m de deslocamento; com Disparada, terreno difícil não custa extra; quem você ataca corpo a corpo não pode fazer ataque de oportunidade contra você nesse turno.",
    {
      effects: [{ type: "speed_bonus", steps: [[1, 10]], condition: null }],
      mechanics: "partial",
    },
  ),
  feat(
    "observant",
    n("Observador", "Observant"),
    "+1 em Inteligência ou Sabedoria; lê lábios num idioma que entende; +5 em Percepção e Investigação passivas.",
    {
      choices: [plusOne(["int", "wis"])],
      effects: [{ type: "passive_bonus", skills: ["perception", "investigation"], value: 5 }],
      mechanics: "partial",
    },
  ),
  feat(
    "skilled",
    n("Perito", "Skilled"),
    "Proficiência em três perícias ou ferramentas, em qualquer combinação.",
    {
      choices: [{ id: "proficiencies", type: "proficiency", kind: "skill_or_tool", choose: 3, from: "any" }],
      mechanics: "complete",
    },
  ),
  feat(
    "linguist",
    n("Poliglota", "Linguist"),
    "+1 em Inteligência; aprende três idiomas; cria códigos escritos que outros só decifram com teste de Inteligência ou magia.",
    {
      effects: [bonus("int")],
      choices: [{ id: "languages", type: "language", choose: 3, from: "any" }],
      mechanics: "partial",
    },
  ),
  feat(
    "lightly-armored",
    n("Proteção Leve", "Lightly Armored"),
    "+1 em Força ou Destreza e proficiência com armaduras leves.",
    {
      choices: [plusOne(["str", "dex"])],
      effects: [prof("armor", "light-armor")],
      mechanics: "complete",
    },
  ),
  feat(
    "moderately-armored",
    n("Proteção Moderada", "Moderately Armored"),
    "+1 em Força ou Destreza e proficiência com armaduras médias e escudos.",
    {
      prerequisites: armor("light-armor"),
      choices: [plusOne(["str", "dex"])],
      effects: [prof("armor", "medium-armor"), prof("armor", "shields")],
      mechanics: "complete",
    },
  ),
  feat(
    "heavily-armored",
    n("Proteção Pesada", "Heavily Armored"),
    "+1 em Força e proficiência com armaduras pesadas.",
    {
      prerequisites: armor("medium-armor"),
      effects: [bonus("str"), prof("armor", "heavy-armor")],
      mechanics: "complete",
    },
  ),
  feat(
    "resilient",
    n("Resiliente", "Resilient"),
    "+1 no atributo escolhido e proficiência nas resistências desse atributo.",
    {
      choices: [plusOne(ABILITY_IDS, { grantsSaveProficiency: true })],
      mechanics: "complete",
    },
  ),
  feat(
    "durable",
    n("Resistente", "Durable"),
    "+1 em Constituição; cada Dado de Vida gasto para curar recupera no mínimo o dobro do modificador de Constituição (mínimo 2).",
    {
      effects: [bonus("con"), { type: "hit_die_minimum" }],
      mechanics: "complete",
    },
  ),
  feat(
    "tough",
    n("Robusto", "Tough"),
    "PV máximos aumentam em 2 por nível (contando os níveis anteriores).",
    {
      effects: [{ type: "hp_max_per_level", value: 2 }],
      mechanics: "complete",
    },
  ),
  feat(
    "sentinel",
    n("Sentinela", "Sentinel"),
    "Acertar um ataque de oportunidade zera o deslocamento do alvo; Desengajar não evita seus ataques de oportunidade; reação para atacar quem, a 1,5 m, ataca outro alvo.",
  ),
  feat(
    "skulker",
    n("Sorrateiro", "Skulker"),
    "Pode se esconder estando levemente obscurecido; errar um ataque à distância escondido não revela sua posição; penumbra não dá desvantagem em Percepção pela visão.",
    {
      prerequisites: ability(["dex"]),
    },
  ),
  feat(
    "lucky",
    n("Sortudo", "Lucky"),
    "3 pontos de sorte por descanso longo: gaste um para rolar um d20 extra num ataque, teste ou resistência seu (ou num ataque contra você) e escolha qual dado vale.",
    {
      effects: [
        {
          type: "resource",
          id: "luck-points",
          name: n("Pontos de sorte", "Luck points"),
          unit: "points",
          max: { kind: "table", steps: [[1, 3]] },
          shortRest: "none",
        },
      ],
      mechanics: "partial",
    },
  ),
];
