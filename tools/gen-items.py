"""Gera packages/content-srd/src/{2014,2024}/items.ts (armas, armaduras, escudo).

Mecânica (dano, propriedades, alcance, CA, Força, Furtividade, maestria, preço) vem do SRD
(5e-database). Nome em português e peso em kg vêm das tabelas do Livro do Jogador de cada edição
(decisão do usuário: seguir o livro de cada edição). Uso:
  python3 tools/gen-items.py /caminho/5e-database/src
"""
import json, sys

DB = sys.argv[1]

W14 = {  # id: (nome PT, kg) — LdJ 2014, tabela "Armas"
    "dagger": ("Adaga", 0.5), "javelin": ("Azagaia", 1), "quarterstaff": ("Bordão", 2), "greatclub": ("Clava Grande", 5),
    "sickle": ("Foice Curta", 1), "spear": ("Lança", 1.5), "mace": ("Maça", 2), "handaxe": ("Machadinha", 1),
    "light-hammer": ("Martelo Leve", 1), "club": ("Porrete", 1), "shortbow": ("Arco Curto", 1),
    "crossbow-light": ("Besta Leve", 2.5), "dart": ("Dardo", 0.1), "sling": ("Funda", 0), "halberd": ("Alabarda", 3),
    "scimitar": ("Cimitarra", 1.5), "whip": ("Chicote", 1.5), "shortsword": ("Espada Curta", 1),
    "greatsword": ("Espada Grande", 3), "longsword": ("Espada Longa", 1.5), "glaive": ("Glaive", 3),
    "lance": ("Lança de Montaria", 3), "pike": ("Lança Longa", 4), "morningstar": ("Maça Estrela", 2),
    "greataxe": ("Machado Grande", 3.5), "battleaxe": ("Machado de Batalha", 2), "maul": ("Malho", 5),
    "flail": ("Mangual", 1), "warhammer": ("Martelo de Guerra", 1), "war-pick": ("Picareta de Guerra", 1),
    "rapier": ("Rapieira", 1), "trident": ("Tridente", 2), "longbow": ("Arco Longo", 1),
    "crossbow-hand": ("Besta de Mão", 1.5), "crossbow-heavy": ("Besta Pesada", 4.5), "net": ("Rede", 1.5),
    "blowgun": ("Zarabatana", 0.5),
}
W24 = {  # LdJ 2024, tabela "Armas"
    "dagger": ("Adaga", 0.5), "javelin": ("Azagaia", 1), "quarterstaff": ("Cajado", 2), "club": ("Clava", 1),
    "greatclub": ("Clava Grande", 5), "sickle": ("Foice", 1), "spear": ("Lança", 1.5), "mace": ("Maça", 2),
    "handaxe": ("Machadinha", 1), "light-hammer": ("Martelo Leve", 1), "shortbow": ("Arco Curto", 1),
    "light-crossbow": ("Besta Leve", 2.5), "dart": ("Dardo", 0.15), "sling": ("Funda", 0), "halberd": ("Alabarda", 3),
    "whip": ("Chicote", 1.5), "scimitar": ("Cimitarra", 1.5), "shortsword": ("Espada Curta", 1),
    "greatsword": ("Espada Grande", 3), "longsword": ("Espada Longa", 1.5), "glaive": ("Glaive", 3),
    "lance": ("Lança de Montaria", 3), "pike": ("Lança Longa", 9), "morningstar": ("Maça Estrela", 2),
    "battleaxe": ("Machado de Batalha", 2.5), "greataxe": ("Machado Grande", 3.5), "maul": ("Malho", 5),
    "flail": ("Mangual", 1), "warhammer": ("Martelo de Guerra", 1), "war-pick": ("Picareta de Guerra", 1),
    "rapier": ("Rapieira", 1), "trident": ("Tridente", 2), "longbow": ("Arco Longo", 1),
    "hand-crossbow": ("Besta de Mão", 1.5), "heavy-crossbow": ("Besta Pesada", 9), "musket": ("Mosquete", 5),
    "pistol": ("Pistola", 1.5), "blowgun": ("Zarabatana", 0.5),
}
A14 = {  # LdJ 2014, tabela "Armaduras"
    "padded-armor": ("Acolchoada", 4), "leather-armor": ("Couro", 5), "studded-leather-armor": ("Couro Batido", 6.5),
    "hide-armor": ("Gibão de Peles", 6), "chain-shirt": ("Camisão de Malha", 10), "scale-mail": ("Brunea", 22.5),
    "breastplate": ("Peitoral", 10), "half-plate-armor": ("Meia-Armadura", 20), "ring-mail": ("Cota de Anéis", 20),
    "chain-mail": ("Cota de Malha", 27.5), "splint-armor": ("Cota de Talas", 30), "plate-armor": ("Placas", 32.5),
    "shield": ("Escudo", 3),
}
A24 = {  # LdJ 2024, tabela "Armaduras"
    "padded-armor": ("Acolchoada", 4), "leather-armor": ("Couro", 5), "studded-leather-armor": ("Couro Batido", 6.5),
    "hide-armor": ("Gibão de Peles", 6), "chain-shirt": ("Cota de Malha Parcial", 10), "scale-mail": ("Loriga de Escamas", 22),
    "breastplate": ("Couraça Peitoral", 10), "half-plate-armor": ("Placas Parcial", 20), "ring-mail": ("Cota de Anéis", 20),
    "chain-mail": ("Cota de Malha", 27), "splint-armor": ("Armadura de Talas", 30), "plate-armor": ("Placas", 32),
    "shield": ("Escudo", 3),
}
# id do SRD → id usado nas proficiências do app (catalogs.ts usa os nomes de 2024 para as bestas)
ID = {"crossbow-light": "light-crossbow", "crossbow-hand": "hand-crossbow", "crossbow-heavy": "heavy-crossbow"}
CP = {"cp": 1, "sp": 10, "ep": 50, "gp": 100, "pp": 1000}

# Preço e dano conferidos na tabela do livro (o 5e-database 2024 tem preços errados, ex.: Azagaia
# "5 gp" quando o livro diz 5 PP). Formato: id: (preço em PC, dano).
BOOK14 = {
    "dagger": (200, "1d4"), "javelin": (50, "1d6"), "quarterstaff": (20, "1d6"), "greatclub": (20, "1d8"),
    "sickle": (100, "1d4"), "spear": (100, "1d6"), "mace": (500, "1d6"), "handaxe": (500, "1d6"),
    "light-hammer": (200, "1d4"), "club": (10, "1d4"), "shortbow": (2500, "1d6"), "crossbow-light": (2500, "1d8"),
    "dart": (5, "1d4"), "sling": (10, "1d4"), "halberd": (2000, "1d10"), "scimitar": (2500, "1d6"),
    "whip": (200, "1d4"), "shortsword": (1000, "1d6"), "greatsword": (5000, "2d6"), "longsword": (1500, "1d8"),
    "glaive": (2000, "1d10"), "lance": (1000, "1d12"), "pike": (500, "1d10"), "morningstar": (1500, "1d8"),
    "greataxe": (3000, "1d12"), "battleaxe": (1000, "1d8"), "maul": (1000, "2d6"), "flail": (1000, "1d8"),
    "warhammer": (1500, "1d8"), "war-pick": (500, "1d8"), "rapier": (2500, "1d8"), "trident": (500, "1d6"),
    "longbow": (5000, "1d8"), "crossbow-hand": (7500, "1d6"), "crossbow-heavy": (5000, "1d10"), "net": (100, None),
    "blowgun": (1000, "1"),
    "padded-armor": (500, None), "leather-armor": (1000, None), "studded-leather-armor": (4500, None),
    "hide-armor": (1000, None), "chain-shirt": (5000, None), "scale-mail": (5000, None), "breastplate": (40000, None),
    "half-plate-armor": (75000, None), "ring-mail": (3000, None), "chain-mail": (7500, None),
    "splint-armor": (20000, None), "plate-armor": (150000, None), "shield": (1000, None),
}
BOOK24 = {
    "dagger": (200, "1d4"), "javelin": (50, "1d6"), "quarterstaff": (20, "1d6"), "club": (10, "1d4"),
    "greatclub": (20, "1d8"), "sickle": (100, "1d4"), "spear": (100, "1d6"), "mace": (500, "1d6"),
    "handaxe": (500, "1d6"), "light-hammer": (200, "1d4"), "shortbow": (2500, "1d6"), "light-crossbow": (2500, "1d8"),
    "dart": (5, "1d4"), "sling": (10, "1d4"), "halberd": (2000, "1d10"), "whip": (200, "1d4"),
    "scimitar": (2500, "1d6"), "shortsword": (1000, "1d6"), "greatsword": (5000, "2d6"), "longsword": (1500, "1d8"),
    "glaive": (2000, "1d10"), "lance": (1000, "1d10"), "pike": (500, "1d10"), "morningstar": (1500, "1d8"),
    "battleaxe": (1000, "1d8"), "greataxe": (3000, "1d12"), "maul": (1000, "2d6"), "flail": (1000, "1d8"),
    "warhammer": (1500, "1d8"), "war-pick": (500, "1d8"), "rapier": (2500, "1d8"), "trident": (500, "1d8"),
    "longbow": (5000, "1d8"), "hand-crossbow": (7500, "1d6"), "heavy-crossbow": (5000, "1d10"),
    "musket": (50000, "1d12"), "pistol": (25000, "1d10"), "blowgun": (1000, "1"),
    "padded-armor": (500, None), "leather-armor": (1000, None), "studded-leather-armor": (4500, None),
    "hide-armor": (1000, None), "chain-shirt": (5000, None), "scale-mail": (5000, None), "breastplate": (40000, None),
    "half-plate-armor": (75000, None), "ring-mail": (3000, None), "chain-mail": (7500, None),
    "splint-armor": (20000, None), "plate-armor": (150000, None), "shield": (1000, None),
}

def cats(e):
    return [c["index"] for c in e.get("equipment_categories", [])] or [e["equipment_category"]["index"]]

# Divergências entre o 5e-database e o livro; o livro (e o SRD 5.2 oficial) vence.
FIXES = {
    ("2024", "trident"): {"dice": "1d8", "versatile": "1d10"},  # LdJ 2024: 1d8, Versátil (1d10)
}

def gen(ed, W, A, BOOK):
    E = json.load(open(f"{DB}/{ed}/en/5e-SRD-Equipment.json"))
    by = {e["index"]: e for e in E}
    out = []
    for sid, (pt, kg) in W.items():
        e = by[sid]
        c = cats(e)
        category = "martial" if (e.get("weapon_category") == "Martial" or "martial-weapons" in c) else "simple"
        ranged = e.get("weapon_range") == "Ranged" or "ranged-weapons" in c
        dmg = e.get("damage")
        cost, dice = BOOK[sid]
        got = dmg["damage_dice"] if dmg else None
        fix = FIXES.get((ed, sid), {})
        if got != dice and fix.get("dice") != dice:
            raise SystemExit(f"{ed} {sid}: dano do SRD {got} difere do livro {dice}")
        item = {
            "id": ID.get(sid, sid), "kind": "weapon", "name": {"pt": pt, "en": e["name"]},
            "weightKg": kg, "costCp": cost,
            "category": category, "ranged": ranged,
            "damage": {"dice": dice, "type": dmg["damage_type"]["index"]} if dmg else None,
            "versatileDice": fix.get("versatile") or (e["two_handed_damage"]["damage_dice"] if e.get("two_handed_damage") else None),
            "properties": sorted(p["index"] for p in e.get("properties", []) if p["index"] != "monk"),
            "rangeFt": ({"normal": e["range"]["normal"], "long": e["range"].get("long")} if ranged else
                        ({"normal": e["throw_range"]["normal"], "long": e["throw_range"]["long"]} if e.get("throw_range") else None)),
            "mastery": e["mastery"]["index"] if e.get("mastery") else None,
        }
        if item["rangeFt"] is None and ed == "2024" and "thrown" in item["properties"] and e.get("throw_range"):
            item["rangeFt"] = {"normal": e["throw_range"]["normal"], "long": e["throw_range"]["long"]}
        out.append(item)
    for sid, (pt, kg) in A.items():
        e = by[sid]
        cat = (e.get("armor_category") or next(x.split("-")[0] for x in cats(e) if x.endswith("-armor") or x == "shields")).lower()
        cat = "shield" if cat.startswith("shield") else cat
        ac = e["armor_class"]
        out.append({
            "id": sid, "kind": "armor", "name": {"pt": pt, "en": e["name"]},
            "weightKg": kg, "costCp": BOOK[sid][0],
            "category": cat, "baseAc": ac["base"], "dexBonus": ac["dex_bonus"],
            "maxDex": 2 if cat == "medium" else None,
            "strMin": e.get("str_minimum", 0), "stealthDisadvantage": e.get("stealth_disadvantage", False),
        })
    body = json.dumps(out, ensure_ascii=False, indent=2)
    path = f"packages/content-srd/src/{ed}/items.ts"
    with open(path, "w") as f:
        f.write(f'''import type {{ Item }} from "@dnd/content-schema";

/**
 * Armas, armaduras e escudo de {ed} (marco M18). GERADO por tools/gen-items.py — não editar à mão.
 * Mecânica do SRD ({'5.1' if ed == '2014' else '5.2'}); nome em português e peso (kg) da tabela do LdJ {ed}.
 */
export const ITEMS_{ed}: Item[] = {body};
''')
    print(path, len(out))

gen("2014", W14, A14, BOOK14)
gen("2024", W24, A24, BOOK24)
