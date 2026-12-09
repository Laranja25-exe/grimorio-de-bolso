"""Gera packages/content-srd/src/{2014,2024}/spells.ts e spellcasting.ts (marco M19).

Mecânica e texto em inglês do SRD (5e-database); nome em português do LdJ de cada edição
(tools/pt14_dict.py e tools/pt24_dict.py, conferidos nas listas de magias e no índice dos livros).
Tempo, alcance e duração são convertidos para português pelo gerador (pés → metros como nos livros:
1,5 m a cada 5 pés; 1 milha = 1,5 km). Uso: python3 tools/gen-spells.py /caminho/5e-database/src
"""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from pt14_dict import D as PT14
from pt24_dict import D24

DB = sys.argv[1]
SMALL = {"de", "da", "do", "das", "dos", "e", "o", "a", "os", "as", "com", "em", "ou", "na", "no", "às", "para", "sobre", "via"}

def title(s):
    words = s.lower().split(" ")
    out = []
    for i, w in enumerate(words):
        if i > 0 and w in SMALL:
            out.append(w)
        else:
            out.append("-".join(p[:1].upper() + p[1:] for p in w.split("-")))
    return " ".join(out).replace(": ", ": ")

def meters(ft):
    m = ft / 5 * 1.5
    return f"{m:g}".replace(".", ",") + " m"

ABIL = {"Strength": "str", "Dexterity": "dex", "Constitution": "con", "Intelligence": "int", "Wisdom": "wis", "Charisma": "cha"}
SHAPES = {"cone": "cone", "cube": "cubo", "line": "linha", "sphere": "esfera", "radius": "raio", "hemisphere": "hemisfério", "cylinder": "cilindro"}

def range_pt(r):
    r = r.split(" Component")[0].strip()
    fixed = {"Self": "Pessoal", "Touch": "Toque", "Sight": "Visão", "Unlimited": "Ilimitado", "Special": "Especial"}
    if r in fixed:
        return fixed[r]
    m = re.match(r"^(\d+) feet$", r)
    if m:
        return meters(int(m.group(1)))
    m = re.match(r"^(\d+) miles?$", r)
    if m:
        km = int(m.group(1)) * 1.5
        return f"{km:g}".replace(".", ",") + " km"
    raise SystemExit(f"alcance desconhecido: {r}")

def time_pt(t, ed):
    t0 = t.split(",")[0].strip()
    base = {
        "1 action": "1 ação", "1 bonus action": "1 ação bônus", "1 reaction": "1 reação",
        "Action": "Ação", "Bonus Action": "Ação Bônus", "Reaction": "Reação",
    }
    kind = "action" if "ction" in t0 and "onus" not in t0 and "eaction" not in t0 else "bonus" if "onus" in t0 else "reaction" if "eaction" in t0 else "time"
    if t0 in base:
        pt = base[t0] + (" (com gatilho; veja o texto)" if "," in t else "")
        return kind, pt
    if t.startswith("Action (Overgrowth)"):
        return "action", "Ação (Crescimento) ou 8 horas (Enriquecimento)"
    m = re.match(r"^(\d+) (minute|minutes|hour|hours)$", t)
    if m:
        n = int(m.group(1)); u = m.group(2)
        word = ("minuto" if n == 1 else "minutos") if u.startswith("minute") else ("hora" if n == 1 else "horas")
        return "time", f"{n} {word}"
    raise SystemExit(f"tempo desconhecido: {t}")

UNITS = {"round": ("rodada", "rodadas"), "minute": ("minuto", "minutos"), "hour": ("hora", "horas"), "day": ("dia", "dias")}

def duration_pt(d, conc):
    d0 = d.replace("Concentration ", "").strip()
    low = d0.lower()
    if low == "instantaneous":
        return "Instantânea"
    if low == "until dispelled":
        return "Até ser dissipada"
    if low == "until dispelled or triggered":
        return "Até ser dissipada ou ativada"
    if low == "special":
        return "Especial"
    m = re.match(r"^(up to )?(\d+) (round|minute|hour|day)s?$", low)
    if not m:
        raise SystemExit(f"duração desconhecida: {d}")
    n = int(m.group(2)); one, many = UNITS[m.group(3)]
    txt = f"{n} {one if n == 1 else many}"
    if conc:
        return f"Concentração, até {txt}"
    return ("até " if m.group(1) else "") + txt

def add_dice(a, b, times):
    """a + b×times, juntando dados iguais (2d8 + 2×2d8 = 6d8)."""
    ma = re.fullmatch(r"(\d+)d(\d+)", a or ""); mb = re.fullmatch(r"(\d+)d(\d+)", b)
    if ma and mb and ma.group(2) == mb.group(2):
        return f"{int(ma.group(1)) + int(mb.group(1)) * times}d{ma.group(2)}"
    if not a:
        return f"{int(mb.group(1)) * times}d{mb.group(2)}" if mb else None
    return None

def higher_inc(text):
    """'increases by 1d10 for each (spell) slot level above 2' → ('1d10', 2)."""
    m = re.search(r"increases? by (\d+d\d+) for each (?:spell )?slot level above (\d)", text or "")
    if not m:
        m = re.search(r"increases by (\d+d\d+) for each slot level above (\d)(?:st|nd|rd|th)", text or "")
    return (m.group(1), int(m.group(2))) if m else None

def by_slot(base, level, text):
    inc = higher_inc(text)
    out = {str(level): base}
    if inc and level > 0:
        for s in range(level + 1, 10):
            v = add_dice(base, inc[0], s - inc[1])
            if v is None:
                return out
            out[str(s)] = v
    return out

def cantrip_scale(text):
    m = re.search(r"levels? 5 \((\d+d\d+)\), 11 \((\d+d\d+)\),? and 17 \((\d+d\d+)\)", text or "")
    return m and {"5": m.group(1), "11": m.group(2), "17": m.group(3)}

DICE = re.compile(r"^\d+d\d+(\+\d+)?$")

def clean(table):
    """Normaliza "3d4 + 3" → "3d4+3"; descarta valores que não são dados ("20", "4d6 OR 5d6")."""
    out = {}
    for k, v in table.items():
        v = v.replace(" + MOD", "").replace(" ", "")
        if DICE.match(v):
            out[k] = v
    return out or None

NOT_HEALING = {"aid", "false-life"}  # aumentam PV máximos / dão PV temporários: não são cura

# 2024: só o primeiro tipo vem nos campos do 5e-database; o segundo está no texto do SRD 5.2.
EXTRA_UPCAST_2024 = {"flame-strike"}  # "The Fire damage and the Radiant damage increase by 1d6…"

def extra_damage(ed, s, text, damage):
    out = []
    if ed == "2014":
        raw = s.get("damage")
        if isinstance(raw, list):
            for e in raw[1:]:
                table = {k: v.split(" OR ")[0].replace(" ", "") for k, v in e.get("damage_at_slot_level", {}).items()}
                table = {k: v for k, v in table.items() if DICE.match(v)}
                if table:
                    out.append({"type": e["damage_type"]["index"], "bySlot": table})
        return out
    m = re.search(r"(\d+d\d+) (\w+) damage and (\d+d\d+) (\w+) damage", text)
    if m and m.group(2).lower() != m.group(4).lower():
        base = m.group(3)
        table = by_slot(base, s["level"], text) if s["index"] in EXTRA_UPCAST_2024 else {str(s["level"]): base}
        out.append({"type": m.group(4).lower(), "bySlot": table})
    return out

def text_of(v):
    if isinstance(v, list):
        return "\n\n".join(v)
    return (v or "").strip()

def gen(ed, names):
    S = json.load(open(f"{DB}/{ed}/en/5e-SRD-Spells.json"))
    out = []
    for s in S:
        sid = s["index"]
        desc = text_of(s.get("desc") or s.get("description"))
        higher = text_of(s.get("higher_level"))
        kind, time = time_pt(s["casting_time"], ed)
        # o 5e-database 2024 marca "concentration": false em Proteção contra o Bem e o Mal; a duração diz Concentração
        conc = s["concentration"] or "Concentration" in s["duration"]
        both = desc + " " + higher
        dmg = s.get("damage")
        if isinstance(dmg, list):
            dmg = dmg[0] if dmg else None
            # "4d6 OR 5d6": o aumento por círculo vai para UM dos tipos, à escolha. O app aplica no
            # primeiro tipo (o segundo fica fixo); a descrição em inglês explica a escolha.
            if dmg:
                dmg = {**dmg, "damage_at_slot_level": {k: v.split(" OR ")[-1] for k, v in dmg.get("damage_at_slot_level", {}).items()}}
        damage = None
        if dmg and dmg.get("damage_type"):
            dtype = dmg["damage_type"]["index"]
            if "damage_at_character_level" in dmg:
                damage = {"type": dtype, "bySlot": None, "byCharacterLevel": clean(dmg["damage_at_character_level"])}
            elif "damage_at_slot_level" in dmg:
                m = dmg["damage_at_slot_level"]
                add_mod = any("MOD" in v for v in m.values())
                if s["level"] == 0:
                    scale = cantrip_scale(both)
                    damage = {"type": dtype, "bySlot": None, "byCharacterLevel": clean({"1": m["0"], **(scale or {})})}
                elif len(m) > 1:
                    damage = {"type": dtype, "bySlot": clean(m), "byCharacterLevel": None}
                else:
                    base = clean(m)
                    damage = base and {"type": dtype, "bySlot": by_slot(list(base.values())[0], s["level"], both), "byCharacterLevel": None}
            if damage:
                damage["addModifier"] = "MOD" in json.dumps(dmg)
                damage["extra"] = extra_damage(ed, s, both, damage)
                if not damage["bySlot"] and not damage["byCharacterLevel"]:
                    damage = None
        heal = None
        if s.get("heal_at_slot_level") and sid not in NOT_HEALING:
            h = s["heal_at_slot_level"]
            by = clean(h)
            heal = by and {"bySlot": by, "addModifier": any("MOD" in v for v in h.values())}
        elif ed == "2024" and sid not in NOT_HEALING:
            m = re.search(r"regains? (?:a number of )?Hit Points equal to (\d+d\d+) plus your spellcasting ability modifier", desc)
            if m:
                heal = {"bySlot": by_slot(m.group(1), s["level"], both), "addModifier": True}
        dc = s.get("dc")
        save = dc["dc_type"]["index"] if dc else None
        if ed == "2024" and not save:
            m = re.search(r"(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw", desc)
            save = m and ABIL[m.group(1)]
        out.append({
            "id": sid,
            "name": {"pt": title(names[sid]), "en": s["name"]},
            "level": s["level"],
            "school": s["school"]["index"],
            "castingTime": {"kind": kind, "pt": time},
            "ritual": s["ritual"],
            "range": range_pt(s["range"]),
            "components": {"verbal": "V" in s["components"], "somatic": "S" in s["components"], "material": s.get("material") if "M" in s["components"] else None},
            "duration": duration_pt(s["duration"], conc),
            "concentration": conc,
            "classes": sorted(c["index"] for c in s["classes"]),
            "attack": s.get("attack_type"),
            "save": save,
            "damage": damage,
            "heal": heal,
            "description": {"en": desc, "higherLevels": higher or None},
        })
    body = json.dumps(out, ensure_ascii=False, indent=1)
    path = f"packages/content-srd/src/{ed}/spells.ts"
    with open(path, "w") as f:
        f.write(f'''import type {{ Spell }} from "@dnd/content-schema";

/**
 * Magias do SRD {'5.1' if ed == '2014' else '5.2'} (marco M19). GERADO por tools/gen-spells.py — não editar à mão.
 * Nome em português do LdJ {ed}; tempo, alcance e duração convertidos; descrição em inglês (SRD, CC-BY-4.0).
 */
export const SPELLS_{ed}: Spell[] = {body};
''')
    print(path, len(out), "dano", sum(1 for x in out if x["damage"]), "cura", sum(1 for x in out if x["heal"]))

    # tabelas de conjuração por classe e nível
    L = json.load(open(f"{DB}/{ed}/en/5e-SRD-Levels.json"))
    tables = {}
    for l in L:
        if l.get("subclass") or not l.get("spellcasting"):
            continue
        sc = l["spellcasting"]
        cs = l.get("class_specific", {})
        row = {
            "cantrips": sc.get("cantrips_known", 0),
            "known": sc.get("spells_known"),
            "prepared": cs.get("prepared_spells") if ed == "2024" else None,
            "slots": [sc.get(f"spell_slots_level_{i}", 0) for i in range(1, 10)],
        }
        if ed == "2024" and row["prepared"] is None:
            row["prepared"] = sc.get("prepared_spells")
        tables.setdefault(l["class"]["index"], {})[l["level"]] = row
    MODE14 = {"bard": "known", "sorcerer": "known", "ranger": "known", "warlock": "known",
              "cleric": "mod+level", "druid": "mod+level", "wizard": "mod+level", "paladin": "mod+half-level"}
    casting = {}
    for c, rows in sorted(tables.items()):
        casting[c] = {
            "slots": "pact" if c == "warlock" else "shared",
            "spells": MODE14[c] if ed == "2014" else "table",
            "rows": [rows.get(i) for i in range(1, 21)],
        }
    body = json.dumps(casting, ensure_ascii=False)
    os.makedirs("packages/content-srd/src", exist_ok=True)
    old = f"packages/content-srd/src/{ed}/spellcasting-tables.ts"
    if os.path.exists(old):
        os.remove(old)
    with open(f"packages/content-srd/src/{ed}/casting.ts", "w") as f:
        f.write(f'''import type {{ ClassCasting }} from "@dnd/content-schema";

/** Conjuração por classe e nível (1–20) do SRD {ed}. GERADO por tools/gen-spells.py — não editar à mão. */
export const CASTING_{ed}: Record<string, ClassCasting> = {body};
''')

gen("2014", PT14)
gen("2024", {**{k: v for k, v in PT14.items()}, **D24})
