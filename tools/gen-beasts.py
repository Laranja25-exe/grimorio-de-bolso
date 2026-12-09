"""Gera packages/content-srd/src/{2014,2024}/beasts.ts (Forma Selvagem, 0.5.11).

Números do SRD (5e-database, CC-BY-4.0): CA, PV, deslocamentos, atributos, sentidos, perícias,
salvaguardas e ataques. Nome em português: o do Livro do Jogador de cada edição quando a fera aparece
nele (apêndice de criaturas) e, nas outras, tradução nossa. Ações e traços: nome traduzido, texto em
inglês do SRD. Uso: python3 tools/gen-beasts.py /caminho/5e-database/src
"""
import json, re, sys, os

DB = sys.argv[1]
ROOT = os.path.join(os.path.dirname(__file__), "..", "packages", "content-srd", "src")

# Nomes em português. Os marcados nos comentários vêm dos livros; o resto é tradução nossa.
PT = {
    "allosaurus": "Alossauro", "ankylosaurus": "Anquilossauro", "ape": "Macaco", "archelon": "Arquelon",
    "axe-beak": "Bico-de-Machado", "baboon": "Babuíno", "badger": "Texugo", "bat": "Morcego",
    "black-bear": "Urso Negro", "blood-hawk": "Falcão Sangrento", "boar": "Javali", "brown-bear": "Urso Pardo",
    "camel": "Camelo", "cat": "Gato", "constrictor-snake": "Cobra Constritora", "crab": "Caranguejo",
    "crocodile": "Crocodilo", "deer": "Cervo", "dire-wolf": "Lobo Atroz", "draft-horse": "Cavalo de Carga",
    "eagle": "Águia", "elephant": "Elefante", "elk": "Alce", "flying-snake": "Cobra Voadora", "frog": "Rã",
    "giant-ape": "Macaco Gigante", "giant-badger": "Texugo Gigante", "giant-bat": "Morcego Gigante",
    "giant-boar": "Javali Gigante", "giant-centipede": "Centopeia Gigante",
    "giant-constrictor-snake": "Cobra Constritora Gigante", "giant-crab": "Caranguejo Gigante",
    "giant-crocodile": "Crocodilo Gigante", "giant-eagle": "Águia Gigante", "giant-elk": "Alce Gigante",
    "giant-fire-beetle": "Besouro de Fogo Gigante", "giant-frog": "Rã Gigante", "giant-goat": "Cabra Gigante",
    "giant-hyena": "Hiena Gigante", "giant-lizard": "Lagarto Gigante", "giant-octopus": "Polvo Gigante",
    "giant-owl": "Coruja Gigante", "giant-poisonous-snake": "Cobra Venenosa Gigante",
    "giant-rat": "Rato Gigante", "giant-rat-diseased": "Rato Gigante (Doente)",
    "giant-scorpion": "Escorpião Gigante", "giant-sea-horse": "Cavalo-Marinho Gigante",
    "giant-seahorse": "Cavalo Marinho Gigante", "giant-shark": "Tubarão Gigante",
    "giant-spider": "Aranha Gigante", "giant-toad": "Sapo Gigante",
    "giant-venomous-snake": "Cobra Peçonhenta Gigante", "giant-vulture": "Abutre Gigante",
    "giant-wasp": "Vespa Gigante", "giant-weasel": "Doninha Gigante", "giant-wolf-spider": "Aranha-Lobo Gigante",
    "goat": "Cabra", "hawk": "Gavião", "hippopotamus": "Hipopótamo", "hunter-shark": "Tubarão Caçador",
    "hyena": "Hiena", "jackal": "Chacal", "killer-whale": "Orca", "lion": "Leão", "lizard": "Lagarto",
    "mammoth": "Mamute", "mastiff": "Mastim", "mule": "Mula", "octopus": "Polvo", "owl": "Coruja",
    "panther": "Pantera", "piranha": "Piranha", "plesiosaurus": "Plesiossauro",
    "poisonous-snake": "Cobra Venenosa", "polar-bear": "Urso Polar", "pony": "Pônei",
    "pteranodon": "Pteranodonte", "quipper": "Peixe-Navalha", "rat": "Rato", "raven": "Corvo",
    "reef-shark": "Tubarão dos Arrecifes", "rhinoceros": "Rinoceronte", "riding-horse": "Cavalo de Montaria",
    "saber-toothed-tiger": "Tigre-Dente-de-Sabre", "scorpion": "Escorpião", "sea-horse": "Cavalo-Marinho",
    "seahorse": "Cavalo Marinho", "spider": "Aranha", "stirge": "Estirge", "tiger": "Tigre",
    "triceratops": "Tricerátopo", "tyrannosaurus-rex": "Tiranossauro Rex",
    "venomous-snake": "Cobra Peçonhenta", "vulture": "Abutre", "warhorse": "Cavalo de Guerra",
    "weasel": "Doninha", "wolf": "Lobo",
}
# Onde os livros de 2014 usam outro nome (Apêndice D do LdJ 2014 e Apêndice A do Manual dos Monstros
# do usuário, achados pelos números do bloco). Só os nomes vêm do livro.
PT14 = {
    "brown-bear": "Urso Marrom", "hawk": "Falcão", "goat": "Bode", "giant-goat": "Bode Gigante",
    "sea-horse": "Cavalo Marinho", "giant-sea-horse": "Cavalo Marinho Gigante", "deer": "Veado",
    "weasel": "Arminho", "giant-weasel": "Arminho Gigante", "quipper": "Piranha", "frog": "Sapo",
    "poisonous-snake": "Serpente Venenosa", "giant-poisonous-snake": "Serpente Venenosa Gigante",
    "stirge": "Stirge", "blood-hawk": "Falcão de Sangue", "axe-beak": "Bico de Machado", "ape": "Gorila",
    "giant-ape": "Gorila Gigante", "killer-whale": "Baleia Assassina", "triceratops": "Tricerátops",
    "tyrannosaurus-rex": "Tiranossauro", "saber-toothed-tiger": "Tigre Dentes-de-Sabre",
}

ACTIONS = {
    "Beak": "Bico", "Bite": "Mordida", "Blood Drain": "Drenar Sangue", "Boulder Toss": "Arremessar Rocha",
    "Bubble Dash": "Disparada de Bolhas", "Claw": "Garra", "Claws": "Garras", "Constrict": "Constrição",
    "Fist": "Punho", "Gore": "Chifrada", "Hooves": "Cascos", "Ink Cloud": "Nuvem de Tinta",
    "Multiattack": "Ataques Múltiplos", "Ram": "Aríete", "Rend": "Dilacerar", "Roar": "Rugido",
    "Rock": "Pedra", "Scratch": "Arranhão", "Sting": "Ferrão", "Stomp": "Pisotear", "Swallow": "Engolir",
    "Tail": "Cauda", "Talons": "Garras", "Tentacles": "Tentáculos", "Tusk": "Presa", "Web": "Teia",
}
TRAITS = {
    "Agile": "Ágil", "Amphibious": "Anfíbio", "Beast of Burden": "Besta de Carga",
    "Blood Frenzy": "Frenesi Sangrento", "Bloodied Fury": "Fúria Sangrenta", "Charge": "Investida",
    "Compression": "Compressão", "Echolocation": "Ecolocalização", "Flyby": "Sobrevoo",
    "Hold Breath": "Prender a Respiração", "Illumination": "Iluminação", "Jumper": "Saltador",
    "Keen Hearing": "Audição Aguçada", "Keen Hearing and Sight": "Audição e Visão Aguçadas",
    "Keen Hearing and Smell": "Audição e Olfato Aguçados", "Keen Sight": "Visão Aguçada",
    "Keen Sight and Smell": "Visão e Olfato Aguçados", "Keen Smell": "Olfato Aguçado",
    "Mimicry": "Imitação", "Pack Tactics": "Táticas de Matilha", "Pounce": "Bote",
    "Rampage": "Fúria Destruidora", "Relentless": "Implacável", "Running Leap": "Salto com Corrida",
    "Spider Climb": "Escalada de Aranha", "Standing Leap": "Salto Parado", "Sure-Footed": "Passo Firme",
    "Trampling Charge": "Investida Atropeladora", "Underwater Camouflage": "Camuflagem Subaquática",
    "Water Breathing": "Respiração Aquática", "Web Sense": "Sentido de Teia", "Web Walker": "Andarilho de Teia",
}
SIZES = {"Tiny": "tiny", "Small": "small", "Medium": "medium", "Large": "large", "Huge": "huge", "Gargantuan": "gargantuan"}
SKILLS = {
    "athletics": "athletics", "acrobatics": "acrobatics", "perception": "perception", "stealth": "stealth",
    "survival": "survival", "insight": "insight",
}
ABIL = {"str": "str", "dex": "dex", "con": "con", "int": "int", "wis": "wis", "cha": "cha"}


def feet(v):
    m = re.match(r"^(\d+) ft", v or "")
    return int(m.group(1)) if m else 0


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def dice(expr):
    return re.sub(r"\s+", "", expr)


def beast(x, ed):
    sp = x.get("speed", {})
    speed = {"walk": feet(sp.get("walk"))}
    for k in ("swim", "fly", "climb", "burrow"):
        if feet(sp.get(k)):
            speed[k] = feet(sp.get(k))
    senses = {"passivePerception": int(x["senses"].get("passive_perception", 10))}
    for k in ("darkvision", "blindsight", "tremorsense"):
        if x["senses"].get(k):
            senses[k] = feet(x["senses"][k])
    skills, saves = [], []
    for p in x.get("proficiencies", []):
        idx = p["proficiency"]["index"]
        if idx.startswith("skill-"):
            sid = idx[6:]
            if sid in SKILLS or True:
                skills.append([sid.replace("animal-handling", "animal-handling"), p["value"]])
        elif idx.startswith("saving-throw-"):
            saves.append([idx[13:], p["value"]])
    attacks, multi = [], None
    for a in x.get("actions", []):
        if a["name"] == "Multiattack":
            multi = a["desc"]
            continue
        if "attack_bonus" not in a:
            continue
        dmg = a.get("damage") or []
        first = dmg[0] if dmg and "damage_dice" in dmg[0] else None
        kind = "ranged" if re.search(r"Ranged", a["desc"]) else "melee"
        attacks.append({
            "id": slug(a["name"]),
            "name": {"pt": ACTIONS.get(a["name"], a["name"]), "en": a["name"]},
            "kind": kind,
            "toHit": a["attack_bonus"],
            "damage": dice(first["damage_dice"]) if first else None,
            "damageType": first["damage_type"]["index"] if first and first.get("damage_type") else None,
            "text": a["desc"][:1200],
        })
    traits = [
        {"name": {"pt": TRAITS.get(t["name"], t["name"]), "en": t["name"]}, "text": t["desc"][:1200]}
        for t in x.get("special_abilities", [])
    ]
    ac = x["armor_class"][0]["value"]
    name_pt = (PT14 if ed == "2014" else {}).get(x["index"], PT[x["index"]])
    return {
        "id": x["index"],
        "name": {"pt": name_pt, "en": x["name"]},
        "size": SIZES[x["size"]],
        "cr": x["challenge_rating"],
        "ac": ac,
        "hp": x["hit_points"],
        "hitDice": x["hit_dice"],
        "speed": speed,
        "abilities": {k: x[n] for k, n in [("str", "strength"), ("dex", "dexterity"), ("con", "constitution"),
                                            ("int", "intelligence"), ("wis", "wisdom"), ("cha", "charisma")]},
        "senses": senses,
        "skills": skills,
        "saves": saves,
        "attacks": attacks,
        "multiattack": multi,
        "traits": traits,
    }


for ed in ("2014", "2024"):
    data = json.load(open(os.path.join(DB, ed, "en", "5e-SRD-Monsters.json")))
    beasts = [beast(x, ed) for x in data if x.get("type", "").lower() == "beast"]
    beasts.sort(key=lambda b: (b["cr"], b["name"]["pt"]))
    out = os.path.join(ROOT, ed, "beasts.ts")
    with open(out, "w") as f:
        f.write('import type { Beast } from "@dnd/content-schema";\n\n')
        f.write(f"/**\n * Feras do SRD {'5.1' if ed == '2014' else '5.2'} para a Forma Selvagem (0.5.11). GERADO por\n")
        f.write(" * tools/gen-beasts.py — não editar à mão. Números e textos em inglês: SRD (CC-BY-4.0).\n */\n")
        f.write(f"export const BEASTS_{ed}: Beast[] = ")
        f.write(json.dumps(beasts, ensure_ascii=False, indent=2))
        f.write(";\n")
    print(ed, len(beasts), "feras →", out)
