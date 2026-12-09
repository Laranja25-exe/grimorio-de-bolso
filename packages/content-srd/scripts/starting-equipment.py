"""Gera src/starting-equipment.ts a partir do banco do SRD (5e-database, CC BY 4.0).

Uso: python3 scripts/starting-equipment.py <caminho do 5e-database/src> src/starting-equipment.ts

Conferido com os Livros do Jogador em português (2014: Riqueza Inicial por Classe; 2024: "Equipamento
Inicial" de cada classe e antecedente). Só ids de itens e quantidades: nenhum texto do livro.
"""
import json
import sys

SRC = sys.argv[1]

ITEM = {
    "2014": {"crossbow-light": "light-crossbow"},
    "2024": {"dungeoneer-pack": "dungeoneers-pack", "clothes-travelers": "travelers-clothes"},
}
# Itens que o SRD trata como "um do grupo".
ITEM_AS_ANY = {"holy-symbols": "holy-symbol"}
CATEGORY = {
    "simple-weapons": "simple-weapon",
    "simple-melee-weapons": "simple-melee-weapon",
    "martial-weapons": "martial-weapon",
    "martial-melee-weapons": "martial-melee-weapon",
    "musical-instruments": "musical-instrument",
    "artisans-tools": "artisans-tool",
    "gaming-sets": "gaming-set",
    "arcane-foci": "arcane-focus",
    "druidic-foci": "druidic-focus",
    "holy-symbols": "holy-symbol",
}

# Riqueza inicial por classe (Livro do Jogador 2014, tabela "Riqueza Inicial por Classe").
WEALTH_2014 = {
    "barbarian": (2, 10), "bard": (5, 10), "cleric": (5, 10), "druid": (2, 10), "fighter": (5, 10),
    "monk": (5, 1), "paladin": (5, 10), "ranger": (5, 10), "rogue": (4, 10), "sorcerer": (3, 10),
    "warlock": (4, 10), "wizard": (4, 10),
}


def ref(ed, index, count):
    if index in ITEM_AS_ANY:
        return {"any": ITEM_AS_ANY[index], "quantity": count}
    return {"item": ITEM[ed].get(index, index), "quantity": count}


def entries(ed, o):
    """Uma opção do SRD vira (lista de itens, ouro)."""
    t = o["option_type"]
    if t == "counted_reference":
        return [ref(ed, o["of"]["index"], o["count"])], 0
    if t == "money":
        assert o["unit"] == "gp", o
        return [], o["count"]
    if t == "multiple":
        items, gp = [], 0
        for x in o["items"]:
            i, g = entries(ed, x)
            items += i
            gp += g
        return items, gp
    if t == "choice":
        ch = o["choice"]
        frm = ch["from"]
        if frm["option_set_type"] == "equipment_category":
            return [{"any": CATEGORY[frm["equipment_category"]["index"]], "quantity": ch["choose"]}], 0
        # Escolha entre grupos (monge 2024: ferramenta de artesão ou instrumento musical).
        cats = {CATEGORY[x["choice"]["from"]["equipment_category"]["index"]] for x in frm["options"]}
        assert cats == {"artisans-tool", "musical-instrument"}, cats
        return [{"any": "artisans-tool-or-instrument", "quantity": ch["choose"]}], 0
    raise ValueError(o)


def group(ed, opt):
    """Uma escolha do SRD vira um grupo com as suas opções."""
    frm = opt["from"]
    if frm["option_set_type"] == "equipment_category":
        return {"options": [{"items": [{"any": CATEGORY[frm["equipment_category"]["index"]], "quantity": opt["choose"]}], "gp": 0}]}
    assert opt["choose"] == 1, opt
    out = []
    for o in frm["options"]:
        items, gp = entries(ed, o)
        out.append({"items": items, "gp": gp})
    return {"options": out}


def kit(ed, fixed, options, wealth):
    groups = []
    if fixed:
        groups.append({"options": [{"items": [ref(ed, x["equipment"]["index"], x["quantity"]) for x in fixed], "gp": 0}]})
    for o in options or []:
        groups.append(group(ed, o))
    return {"groups": groups, "wealth": wealth}


out = {"2014": {"classes": {}, "backgrounds": {}}, "2024": {"classes": {}, "backgrounds": {}}}
for ed in ("2014", "2024"):
    for c in json.load(open(f"{SRC}/{ed}/en/5e-SRD-Classes.json")):
        w = WEALTH_2014.get(c["index"]) if ed == "2014" else None
        out[ed]["classes"][c["index"]] = kit(
            ed, c.get("starting_equipment"), c.get("starting_equipment_options"),
            {"count": w[0], "sides": 4, "multiplier": w[1]} if w else None,
        )
    for b in json.load(open(f"{SRC}/{ed}/en/5e-SRD-Backgrounds.json")):
        out[ed]["backgrounds"][b["index"]] = kit(
            ed, b.get("starting_equipment"), b.get("starting_equipment_options") or b.get("equipment_options"), None
        )

# Acólito 2014: o banco do SRD traz só roupas, algibeira e símbolo sagrado; o texto do SRD 5.1 (e do
# livro) tem também livro de orações, 5 incensos, vestes e 15 po na algibeira.
out["2014"]["backgrounds"]["acolyte"] = {
    "groups": [{"options": [{"items": [
        {"any": "holy-symbol", "quantity": 1},
        {"item": "book", "quantity": 1},
        {"name": {"pt": "Incenso (vareta)", "en": "Stick of incense"}, "quantity": 5},
        {"name": {"pt": "Vestes", "en": "Vestments"}, "quantity": 1},
        {"item": "clothes-common", "quantity": 1},
        {"item": "pouch", "quantity": 1},
    ], "gp": 15}]}],
    "wealth": None,
}

# Correções onde o banco do SRD difere do texto do SRD e do livro (conferido no português):
k14 = out["2014"]["classes"]
k24 = out["2024"]["classes"]
# 2014: Ladino "(a) um arco curto e uma aljava com 20 flechas"; Patrulheiro "Um arco longo e uma aljava
# com 20 flechas". O banco tem o arco e as flechas, sem a aljava.
for cls, gi, oi in (("rogue", 2, 0), ("ranger", 0, 0)):
    k14[cls]["groups"][gi]["options"][oi]["items"].append({"item": "quiver", "quantity": 1})
# 2024: Bardo "Instrumento Musical à sua escolha" (o banco não traz).
k24["bard"]["groups"][0]["options"][0]["items"].insert(2, {"any": "musical-instrument", "quantity": 1})
# 2024: Feiticeiro "(A) Lança, 2 Adagas, Foco Arcano (cristal)..." (o banco traz armadura de couro).
sorc = k24["sorcerer"]["groups"][0]["options"][0]["items"]
assert sorc[0] == {"item": "leather-armor", "quantity": 1}, sorc
sorc[0] = {"item": "spear", "quantity": 1}

HEADER = """// Gerado por scripts/starting-equipment.py a partir do banco do SRD (5e-database, CC BY 4.0) e
// conferido com os Livros do Jogador em português. Não editar à mão: rode o script de novo.
import type { StartingEquipment } from "@dnd/content-schema";

type Kits = { classes: Record<string, StartingEquipment>; backgrounds: Record<string, StartingEquipment> };

export const STARTING_EQUIPMENT: Record<"2014" | "2024", Kits> = """
target = sys.argv[2] if len(sys.argv) > 2 else None
text = HEADER + json.dumps(out, indent=2, ensure_ascii=False) + ";\n"
if target:
    open(target, "w").write(text)
else:
    print(text)
