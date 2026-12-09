import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import {
  addAdjustment,
  addCustomItem,
  addHomebrewFeature,
  addItem,
  checkContext,
  deriveSheet,
  HomebrewError,
  planLongRest,
  planShortRest,
  removeAdjustment,
  removeHomebrewFeature,
  setAttuned,
  setCustomItemEffects,
  setEquipped,
  setOverride,
  spendResource,
  type CharacterState,
} from "../src";
import { character, scores } from "./helpers";

/* Cenário 16 da v0.4 (aprovado em 15/11/2026): documentation/tests/cenarios-v0.4.md */
const pack = SRD["2014"];

/** Aldric do cenário 13: Guerreiro 5 (Campeão), Cota de Malha + escudo + Defesa = CA 19, 44 PV. */
function aldric(): CharacterState {
  let s = character({
    edition: "2014",
    classId: "fighter",
    level: 5,
    subclassId: "champion",
    hitPointRolls: [null, null, null, null],
    race: { raceId: "human", subraceId: null, size: "medium" },
    backgroundId: "acolyte",
    abilityScores: { method: "point-buy", base: scores(15, 13, 14, 8, 12, 10) },
    choices: {
      "fighter-skills": ["athletics", "perception"],
      "human-language": ["elvish"],
      "acolyte-languages": ["dwarvish", "celestial"],
      "fighter-fighting-style": ["defense"],
      "fighter-asi-4": ["str", "str"],
    },
  });
  s = addItem(s, pack, "mail", "chain-mail");
  s = addItem(s, pack, "shield", "shield");
  s = setEquipped(s, pack, "mail", true).next;
  return setEquipped(s, pack, "shield", true).next;
}

const ring = (s: CharacterState, attunement = false) => {
  let t = addCustomItem(s, "ring", {
    name: "Anel caseiro",
    weightKg: 0,
    requiresAttunement: attunement,
    note: "",
  });
  t = setCustomItemEffects(t, "ring", [{ target: "ac", value: 1 }]);
  return t;
};

describe("Cenário 16 — item Homebrew", () => {
  it("Anel caseiro (+1 CA) equipado: CA 19 → 20, com a origem 'Anel caseiro — Homebrew +1'", () => {
    const base = aldric();
    expect(deriveSheet(base, pack).armorClass.total).toBe(19);
    const carried = ring(base);
    expect(deriveSheet(carried, pack).armorClass.total).toBe(19); // só vale equipado
    const worn = setEquipped(carried, pack, "ring", true).next;
    const ac = deriveSheet(worn, pack).armorClass;
    expect(ac.total).toBe(20);
    expect(ac.contributions.at(-1)).toMatchObject({
      source: { kind: "homebrew", name: { pt: "Anel caseiro — Homebrew" } },
      value: 1,
    });
    expect(deriveSheet(worn, pack).issues.find((i) => i.code === "homebrew-in-use")?.message).toBe(
      "Fora das regras oficiais: Anel caseiro — Homebrew.",
    );
  });

  it("item que exige sintonia só vale sintonizado", () => {
    const worn = setEquipped(ring(aldric(), true), pack, "ring", true).next;
    expect(deriveSheet(worn, pack).armorClass.total).toBe(19);
    expect(deriveSheet(setAttuned(worn, "ring", true), pack).armorClass.total).toBe(20);
  });

  it("efeitos só em item personalizado", () => {
    expect(() => setCustomItemEffects(aldric(), "mail", [{ target: "ac", value: 1 }])).toThrow(HomebrewError);
  });
});

describe("Cenário 16 — sobrescrever PV máximos", () => {
  it("50 (Ajuste manual), com o aviso 'o valor oficial seria 44'; desfazer volta ao cálculo", () => {
    const s = setOverride(aldric(), "hitPointsMax", 50);
    const hp = deriveSheet(s, pack).hitPointsMax;
    expect([hp.total, hp.official?.total, hp.contributions[0]!.source.name.pt]).toEqual([
      50,
      44,
      "Ajuste manual",
    ]);
    const warning = deriveSheet(s, pack).issues.find((i) => i.code === "manual-override")!;
    expect([warning.severity, warning.message]).toEqual([
      "warning",
      "PV máximos: 50 (Ajuste manual) — o valor oficial seria 44.",
    ]);
    const undone = setOverride(s, "hitPointsMax", null);
    expect(deriveSheet(undone, pack).hitPointsMax).toMatchObject({ total: 44 });
    expect(deriveSheet(undone, pack).hitPointsMax.official).toBeUndefined();
  });

  it("valor inválido é recusado", () => {
    expect(() => setOverride(aldric(), "armorClass", -1)).toThrow(HomebrewError);
  });
});

describe("Cenário 16 — característica Homebrew com usos", () => {
  const frost = () =>
    addHomebrewFeature(aldric(), {
      id: "sopro",
      name: "Sopro de gelo",
      description: "Cone de frio.",
      uses: { max: 2, recovery: "long" },
    });

  it("aparece em Recursos (2 por descanso longo) e segue as regras de descanso", () => {
    let s = frost();
    const res = () => deriveSheet(s, pack).resources.find((r) => r.id === "homebrew-sopro")!;
    expect([res().name.pt, res().max, res().shortRest, res().source.kind]).toEqual([
      "Sopro de gelo",
      2,
      "none",
      "homebrew",
    ]);
    s = spendResource(s, deriveSheet(s, pack), "homebrew-sopro");
    s = spendResource(s, deriveSheet(s, pack), "homebrew-sopro");
    expect(res().available).toBe(0);
    expect(() => spendResource(s, deriveSheet(s, pack), "homebrew-sopro")).toThrow();
    s = planShortRest(s, pack, []).next;
    expect(res().available).toBe(0); // curto não recupera
    s = planLongRest(s, pack).next;
    expect(res().available).toBe(2);
  });

  it("remover a característica tira o recurso e os usos gastos", () => {
    const s = removeHomebrewFeature(
      spendResource(frost(), deriveSheet(frost(), pack), "homebrew-sopro"),
      "sopro",
    );
    expect(deriveSheet(s, pack).resources.some((r) => r.id === "homebrew-sopro")).toBe(false);
    expect(s.resources["homebrew-sopro"]).toBeUndefined();
  });

  it("efeitos numéricos de característica: +2 em Força muda o modificador e tudo que depende dele", () => {
    const s = addHomebrewFeature(aldric(), {
      id: "touro",
      name: "Força do Touro",
      effects: [{ target: "ability:str", value: 2 }],
    });
    const sheet = deriveSheet(s, pack);
    expect([sheet.abilities.str.total, sheet.abilities.str.modifier]).toEqual([20, 5]);
    expect(sheet.skills.athletics!.total).toBe(8); // 5 + 3
  });
});

describe("M21 — ajustes manuais", () => {
  it("bônus em Percepção soma também na passiva; penalidade na iniciativa entra na rolagem", () => {
    let s = addAdjustment(aldric(), {
      id: "a1",
      target: "skill:perception",
      value: 2,
      note: "bênção do mestre",
    });
    s = addAdjustment(s, { id: "a2", target: "initiative", value: -1 });
    const sheet = deriveSheet(s, pack);
    expect(sheet.skills.perception!.contributions.at(-1)).toMatchObject({
      source: { kind: "manual", name: { pt: "Ajuste manual: bênção do mestre" } },
      value: 2,
    });
    expect(sheet.passive.perception.total).toBe(10 + 1 + 3 + 2);
    expect(sheet.initiative.total).toBe(1); // DES +2, −1
    expect(checkContext(s, pack, sheet, { kind: "initiative" }).modifier).toBe(1);
    expect(deriveSheet(removeAdjustment(s, "a2"), pack).initiative.total).toBe(2);
  });

  it("ataque e dano de todas as armas; zero ou fora da faixa é recusado", () => {
    let s = addItem(aldric(), pack, "sword", "longsword");
    s = setEquipped(s, pack, "sword", true).next;
    s = addAdjustment(s, { id: "a", target: "attack", value: 1 });
    s = addAdjustment(s, { id: "d", target: "damage", value: 2 });
    const sword = deriveSheet(s, pack).attacks.find((a) => a.name.pt === "Espada Longa")!;
    expect([sword.toHit.total, sword.damage?.modifier.total]).toEqual([8, 6]);
    expect(() => addAdjustment(s, { id: "z", target: "ac", value: 0 })).toThrow(HomebrewError);
    expect(() => addAdjustment(s, { id: "z", target: "ac", value: 120 })).toThrow(HomebrewError);
  });

  it("deslocamento zerado por condição continua zero, mesmo com bônus", () => {
    let s = addAdjustment(aldric(), { id: "v", target: "speed", value: 10 });
    expect(deriveSheet(s, pack).speedFt.total).toBe(40);
    s = { ...s, conditions: [{ id: "grappled", note: "", rounds: null }] };
    expect(deriveSheet(s, pack).speedFt.total).toBe(0);
  });
});
