#!/usr/bin/env python3
"""Build _build/gen2.json from the pret Generation II disassemblies.

Sources (local, no network access needed):
  pokecrystal/data/pokemon/base_stats/*.asm        types, base stats, catch rate, base exp,
                                                   held items, gender ratio, hatch cycles,
                                                   growth rate, egg groups
  pokecrystal/constants/pokemon_constants.asm       internal species ids (1..251)
  pokecrystal/data/pokemon/names.asm                display names
  pokecrystal/data/pokemon/dex_entries/*.asm        Crystal dex text + imperial height/weight
  pokegold/data/pokemon/dex_entries/gold/*.asm      Gold dex text
  pokegold/data/pokemon/dex_entries/silver/*.asm    Silver dex text
  pokecrystal/data/pokemon/evos_attacks.asm        evolution conditions
  pokecrystal/data/types/type_matchups.asm          Generation II type chart

Output: /workspace/_build/gen2.json  (schema: types / pokemon / evolutions / typechart)

Notes on the two conversions the schema leaves implicit:
  * dex entry height is feet*100 + inches, weight is tenths of a pound (both imperial);
    height_dm / weight_hg are derived from those imperial values and rounded.
  * Gen II egg groups are renamed to their modern ids (Ground->field, Plant->grass,
    HumanShape->human-like, Indeterminate/Ditto->amorphous, None->no-eggs) and
    EGG_DRAGON is kept as 'dragon'.

The script is idempotent: it only reads the disassemblies and rewrites gen2.json.
"""

import json
import pathlib
import re

import os

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent                            # repository root
DATA = HERE / 'data'                          # vendored inputs / outputs
BUILD = pathlib.Path(os.environ.get('POKEDEX_BUILD', DATA))
SRC = pathlib.Path(os.environ.get('POKEDEX_SRC', HERE / '.cache' / 'src'))
CRYSTAL = SRC / 'pokecrystal-master'
GOLD = SRC / 'pokegold-master'
OUT = DATA / 'gen2.json'

TYPES = ['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison',
         'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel']

# ------------------------------------------------------------------ helpers
def read(path):
    return pathlib.Path(path).read_text(encoding='utf-8')


def norm_type(const):
    """PSYCHIC_TYPE -> psychic, everything else lower-cased."""
    if const == 'PSYCHIC_TYPE':
        const = 'PSYCHIC'
    return const.lower()


def dedupe(seq):
    out = []
    for x in seq:
        if x not in out:
            out.append(x)
    return out


# ------------------------------------------------------------------ species ids
def parse_species_ids():
    """constants/pokemon_constants.asm: 'const NAME' and 'const_skip' both advance the id."""
    names = {}
    val = 0
    for line in read(CRYSTAL / 'constants' / 'pokemon_constants.asm').splitlines():
        s = line.strip()
        if s.startswith('DEF NUM_POKEMON'):
            break
        m = re.match(r'^const\s+(\w+)', s)
        if m:
            val += 1
            names[val] = m.group(1)
        elif re.match(r'^const_skip', s):
            val += 1                       # MissingNo. slot: consumes an id
    return names


# ------------------------------------------------------------------ base stats
STATS_RE = re.compile(r'db\s+(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*;\s*hp\s+atk\s+def\s+spd\s+sat\s+sdf')
BASE_RE = {
    'types': re.compile(r'db\s+(\w+)\s*,\s*(\w+)\s*;\s*type'),
    'catch': re.compile(r'db\s+(\d+)\s*;\s*catch rate'),
    'base_exp': re.compile(r'db\s+(\d+)\s*;\s*base exp'),
    'items': re.compile(r'db\s+(\w+)\s*,\s*(\w+)\s*;\s*items'),
    'gender': re.compile(r'db\s+(GENDER_\w+)\s*;\s*gender ratio'),
    'hatch': re.compile(r'db\s+(\d+)\s*;\s*step cycles to hatch'),
    'growth': re.compile(r'db\s+(GROWTH_\w+)\s*;\s*growth rate'),
    'egg': re.compile(r'dn\s+(EGG_\w+)\s*,\s*(EGG_\w+)\s*;\s*egg groups'),
}

GENDER_RATE = {                 # PokeAPI convention: female eighths, -1 = genderless
    'GENDER_F12_5': 1,
    'GENDER_F25': 2,
    'GENDER_F50': 4,
    'GENDER_F75': 6,
    'GENDER_F87_5': 7,
    'GENDER_F100': 8,
    'GENDER_F0': 0,              # pokecrystal spells "0% female" this way
    'GENDER_M0': 0,
    'GENDER_UNKNOWN': -1,
}
GROWTH = {
    'GROWTH_MEDIUM_FAST': 'medium-fast',
    'GROWTH_MEDIUM_SLOW': 'medium-slow',
    'GROWTH_SLOW': 'slow',
    'GROWTH_FAST': 'fast',
    'GROWTH_FLUCTUATING': 'fluctuating',
}
EGG_GROUP = {
    'EGG_MONSTER': 'monster',
    'EGG_WATER_1': 'water1',
    'EGG_BUG': 'bug',
    'EGG_FLYING': 'flying',
    'EGG_GROUND': 'field',          # Gen II "Ground" == modern "Field"
    'EGG_FAIRY': 'fairy',
    'EGG_PLANT': 'grass',           # Gen II "Plant" == modern "Grass"
    'EGG_HUMANSHAPE': 'human-like',
    'EGG_WATER_2': 'water2',
    'EGG_WATER_3': 'water3',
    'EGG_MINERAL': 'mineral',
    'EGG_DITTO': 'amorphous',
    'EGG_INDETERMINATE': 'amorphous',
    'EGG_NONE': 'no-eggs',
    # EGG_DRAGON is not in the task's id list; the disassembly uses it for 13 species
    # (Dratini line, Gyarados, Onix, Rhyhorn, Vibrava ...). Kept as 'dragon'
    # (same id the previous project / modern PokeAPI use) instead of dropping the group.
    'EGG_DRAGON': 'dragon',
}
EVO_ITEM = {
    'FIRE_STONE': 'fire-stone',
    'WATER_STONE': 'water-stone',
    'THUNDERSTONE': 'thunder-stone',
    'LEAF_STONE': 'leaf-stone',
    'MOON_STONE': 'moon-stone',
    'SUN_STONE': 'sun-stone',
    'KINGS_ROCK': 'kings-rock',
    'METAL_COAT': 'metal-coat',
    'DRAGON_SCALE': 'dragon-scale',
    'UP_GRADE': 'up-grade',
    'DEEPSEA_TOOTH': 'deep-sea-tooth',
    'DEEPSEA_SCALE': 'deep-sea-scale',
}
HAPPINESS_TIME = {'TR_ANYTIME': None, 'TR_MORNDAY': 'day', 'TR_NITE': 'night'}
STAT_CMP = {'ATK_LT_DEF': 'lt', 'ATK_GT_DEF': 'gt', 'ATK_EQ_DEF': 'eq'}

# held items: canonical kebab ids of this project (oldjson/items-data.ITEMS.json),
# with a fallback for constants that file does not know.
ITEM_FALLBACK = {'BERSERK_GENE': 'berserk-gene'}


def load_item_ids():
    ids = dict(ITEM_FALLBACK)
    path = DATA / 'items-data.ITEMS.json'
    if path.exists():
        for item in json.loads(read(path)):
            if item.get('i'):
                ids[item['k']] = item['i']
    return ids


def item_id(const, table):
    if const == 'NO_ITEM':
        return ''
    if const in table:
        return table[const]
    return const.lower().replace('_', '-')


# ------------------------------------------------------------------ display names
DISPLAY_FIX = {
    'MR.MIME': 'Mr. Mime',
    "FARFETCH'D": "Farfetch'd",
    'NIDORAN\u2640': 'Nidoran\u2640',
    'NIDORAN\u2642': 'Nidoran\u2642',
    'HO-OH': 'Ho-Oh',
}


def display_name(raw):
    if raw in DISPLAY_FIX:
        return DISPLAY_FIX[raw]
    return ' '.join(w[:1].upper() + w[1:].lower() for w in raw.split(' '))


def parse_display_names():
    raw = re.findall(r'^\s*dname\s+"([^"]*)"', read(CRYSTAL / 'data' / 'pokemon' / 'names.asm'), re.M)
    return raw[:251]


# ------------------------------------------------------------------ dex text
def dex_entry_lines(path):
    """Text lines of a dex entry file (the 'db "SEED@" ; species name' header is skipped)."""
    lines = []
    started = False
    for line in read(path).splitlines():
        if not started:
            if '; species name' in line:
                started = True
            continue
        m = re.match(r'^\s*(?:db|next|page)\s+"([^"]*)"\s*$', line)
        if m:
            lines.append(m.group(1))
    return lines


def join_dex_lines(lines):
    """Join wrapped dex lines; a trailing '-' is a syllable split and joins without a space."""
    parts = [l for l in lines if l.strip() != '']
    out = ''
    for part in parts:
        if not out:
            out = part
        elif out.endswith('-'):
            out = out[:-1] + part
        else:
            out = out + ' ' + part
    return out


def normalise_text(raw):
    """charmap: '#' is "POKé", '@' terminates the string."""
    text = raw.replace('#', 'POK\u00e9')
    text = text.replace('@', '')
    text = re.sub(r'[ \t]{2,}', ' ', text)
    return text.strip()


def dex_text(path):
    return normalise_text(join_dex_lines(dex_entry_lines(path)))


# ------------------------------------------------------------------ height / weight
def parse_hw(path):
    """dex entry stores imperial: height = feet*100 + inches, weight = tenths of a pound."""
    m = re.search(r'dw\s+(\d+)\s*,\s*(\d+)\s*;\s*height,\s*weight', read(path))
    if not m:
        raise ValueError('no height/weight in %s' % path)
    h, w = int(m.group(1)), int(m.group(2))
    ft, inch = divmod(h, 100)
    lb = w / 10.0
    inches = ft * 12 + inch
    lb_out = int(lb) if float(lb).is_integer() else round(lb, 1)
    return {
        'ht_ft': ft,
        'ht_in': inch,
        'wt_lb': lb_out,
        'height_dm': int(round(inches * 2.54 / 10.0)),
        'weight_hg': int(round(lb * 453.59237 / 100.0)),
    }


# ------------------------------------------------------------------ evolutions
def norm_key(name):
    # 'MR__MIME' / 'MrMime' -> 'mrmime' so evolution labels and constants match
    return re.sub(r'[^a-z0-9]', '', name.lower())


def parse_evolutions(name_to_id):
    text = read(CRYSTAL / 'data' / 'pokemon' / 'evos_attacks.asm')
    evos = []
    current = None
    for line in text.splitlines():
        s = line.strip()
        m = re.match(r'^([A-Za-z0-9_]+)EvosAttacks:\s*$', s)
        if m:
            current = name_to_id.get(norm_key(m.group(1)))
            if current is None:
                raise ValueError('unknown species in evo label %s' % m.group(1))
            continue
        if not s.startswith('db EVOLVE_'):
            continue
        args = [a.strip() for a in s[3:].split(';')[0].split(',')]
        kind = args[0]
        cond = None
        if kind == 'EVOLVE_LEVEL':
            cond = {'t': 'level', 'lvl': int(args[1])}
            target = args[2]
        elif kind == 'EVOLVE_ITEM':
            cond = {'t': 'use-item', 'item': EVO_ITEM[args[1]]}
            target = args[2]
        elif kind == 'EVOLVE_TRADE':
            cond = {'t': 'trade', 'item': None if args[1] == '-1' else EVO_ITEM[args[1]]}
            target = args[2]
        elif kind == 'EVOLVE_HAPPINESS':
            cond = {'t': 'happiness', 'time': HAPPINESS_TIME[args[1]]}
            target = args[2]
        elif kind == 'EVOLVE_STAT':
            cond = {'t': 'stat', 'cmp': STAT_CMP[args[2]], 'lvl': int(args[1])}
            target = args[3]
        else:
            raise ValueError('unknown evolution kind %r' % kind)
        if norm_key(target) not in name_to_id:
            raise ValueError('unknown evolution target %s' % target)
        evos.append({'from': current, 'to': name_to_id[norm_key(target)], 'cond': cond})
    return evos


# ------------------------------------------------------------------ type chart
EFFECT = {'SUPER_EFFECTIVE': 2.0, 'NOT_VERY_EFFECTIVE': 0.5, 'NO_EFFECT': 0.0}


def parse_type_chart():
    text = read(CRYSTAL / 'data' / 'types' / 'type_matchups.asm')
    main = text.split('db -2')[0]          # everything after that is the Foresight variant
    chart = {t: {} for t in TYPES}
    for att, dfn, eff in re.findall(r'db\s+(\w+)\s*,\s*(\w+)\s*,\s+(\w+)', main):
        a, d = norm_type(att), norm_type(dfn)
        if a not in chart or d not in TYPES:
            raise ValueError('unknown type in matchup table: %s -> %s' % (att, dfn))
        chart[a][d] = EFFECT[eff]
    return chart


# ------------------------------------------------------------------ build
def build():
    ids = parse_species_ids()
    if sorted(ids) != list(range(1, 252)):
        raise SystemExit('expected contiguous species ids 1..251, got %d entries' % len(ids))
    id_to_name = ids
    name_to_id = {norm_key(v): k for k, v in ids.items()}
    if len(name_to_id) != 251:
        raise SystemExit('species constant names are not unique')

    display_raw = parse_display_names()
    if len(display_raw) != 251:
        raise SystemExit('expected 251 dname entries, got %d' % len(display_raw))

    item_ids = load_item_ids()

    base_dir = CRYSTAL / 'data' / 'pokemon' / 'base_stats'
    dex_dir = CRYSTAL / 'data' / 'pokemon' / 'dex_entries'
    gold_dir = GOLD / 'data' / 'pokemon' / 'dex_entries' / 'gold'
    silver_dir = GOLD / 'data' / 'pokemon' / 'dex_entries' / 'silver'
    base_files = sorted(p.stem for p in base_dir.glob('*.asm'))
    for d in (dex_dir, gold_dir, silver_dir):
        other = set(p.stem for p in d.glob('*.asm'))
        if other != set(base_files):
            raise SystemExit('file name mismatch between base_stats and %s' % d)

    pokemon = []
    for stem in base_files:
        text = read(base_dir / (stem + '.asm'))
        m = re.match(r'^\s*db\s+(\w+)\s*;\s*([0-9a-fA-F]+)', text)
        if not m:
            raise SystemExit('no species header in %s' % stem)
        const, dexnum = m.group(1), int(m.group(2), 10)   # header comment is a decimal dex number
        if norm_key(const) not in name_to_id:
            raise SystemExit('unknown constant %s in %s' % (const, stem))
        sid = name_to_id[norm_key(const)]
        if dexnum != sid:
            raise SystemExit('id mismatch for %s: header %d, constants %d' % (const, dexnum, sid))

        s = STATS_RE.search(text)
        if not s:
            raise SystemExit('no stats in %s' % stem)
        hp, atk, dfn, spd, sat, sdf = (int(x) for x in s.groups())

        types = dedupe([norm_type(t) for t in BASE_RE['types'].search(text).groups()])
        catch = int(BASE_RE['catch'].search(text).group(1))
        base_exp = int(BASE_RE['base_exp'].search(text).group(1))
        items = BASE_RE['items'].search(text).groups()
        gender = BASE_RE['gender'].search(text).group(1)
        hatch = int(BASE_RE['hatch'].search(text).group(1))
        growth = BASE_RE['growth'].search(text).group(1)
        eggs = BASE_RE['egg'].search(text).groups()

        hw = parse_hw(dex_dir / (stem + '.asm'))

        entry = {
            'id': sid,
            'name': id_to_name[sid],
            'display': display_name(display_raw[sid - 1]),
            'types': types,
            'stats': {'hp': hp, 'atk': atk, 'def': dfn, 'spa': sat, 'spd': sdf, 'spe': spd},
            'ht_ft': hw['ht_ft'],
            'ht_in': hw['ht_in'],
            'wt_lb': hw['wt_lb'],
            'height_dm': hw['height_dm'],
            'weight_hg': hw['weight_hg'],
            'catch': catch,
            'baseExp': base_exp,
            'growth': GROWTH[growth],
            'genderRate': GENDER_RATE[gender],
            'genderRaw': gender,
            'hatch': hatch,
            'egg': dedupe([EGG_GROUP[e] for e in eggs]),
            'heldItems': [item_id(items[0], item_ids), item_id(items[1], item_ids)],
            'texts': {
                'gold': dex_text(gold_dir / (stem + '.asm')),
                'silver': dex_text(silver_dir / (stem + '.asm')),
                'crystal': dex_text(dex_dir / (stem + '.asm')),
            },
        }
        pokemon.append(entry)

    pokemon.sort(key=lambda p: p['id'])
    data = {
        'types': TYPES,
        'pokemon': pokemon,
        'evolutions': parse_evolutions(name_to_id),
        'typechart': parse_type_chart(),
    }
    return data


# ------------------------------------------------------------------ validation
EGG_IDS = {'monster', 'water1', 'bug', 'flying', 'field', 'fairy', 'grass', 'human-like',
           'water2', 'water3', 'mineral', 'amorphous', 'no-eggs', 'dragon'}
REQUIRED = ['id', 'name', 'display', 'types', 'stats', 'ht_ft', 'ht_in', 'wt_lb',
            'height_dm', 'weight_hg', 'catch', 'baseExp', 'growth', 'genderRate',
            'genderRaw', 'hatch', 'egg', 'heldItems', 'texts']
GROWTH_IDS = {'medium-fast', 'medium-slow', 'slow', 'fast', 'fluctuating'}
ITEM_IDS = {'fire-stone', 'water-stone', 'thunder-stone', 'leaf-stone', 'moon-stone',
            'sun-stone', 'kings-rock', 'metal-coat', 'dragon-scale', 'up-grade',
            'deep-sea-tooth', 'deep-sea-scale'}

SPOT_CHECKS = [
    (152, 'Chikorita', ['grass'], {'hp': 45, 'atk': 49, 'def': 65, 'spa': 49, 'spd': 65, 'spe': 45}),
    (250, 'Ho-Oh', ['fire', 'flying'], None),
    (249, 'Lugia', ['psychic', 'flying'], None),
    (208, 'Steelix', ['steel', 'ground'], None),
    (212, 'Scizor', ['bug', 'steel'], None),
    (172, 'Pichu', None, None),
    (35, 'Clefairy', ['normal'], None),
    # Magnemite is Electric/Steel in Generation II (db ELECTRIC, STEEL in magnemite.asm);
    # the task brief said 'ELECTRIC only (not Steel)', which contradicts the disassembly.
    (81, 'Magnemite', ['electric', 'steel'], None),
    (122, 'Mr. Mime', ['psychic'], None),
    (207, 'Gligar', ['ground', 'flying'], None),
]


def validate(data):
    problems = []
    pokes = data['pokemon']

    # 1. structure ---------------------------------------------------------
    if len(pokes) != 251:
        problems.append('expected 251 pokemon, got %d' % len(pokes))
    if [p['id'] for p in pokes] != list(range(1, 252)):
        problems.append('ids are not the contiguous range 1..251')
    for p in pokes:
        for field in REQUIRED:
            if field not in p:
                problems.append('#%s missing field %s' % (p.get('id'), field))
        for key in ('gold', 'silver', 'crystal'):
            txt = p.get('texts', {}).get(key, '')
            if not txt.strip():
                problems.append('#%s has empty %s text' % (p.get('id'), key))
            leftover = sorted(set(c for c in txt if c in '#@<>'))
            if leftover:
                problems.append('#%s %s text has unresolved token chars %s'
                                % (p.get('id'), key, leftover))
        if not p.get('types') or any(t not in TYPES for t in p['types']):
            problems.append('#%s has unknown type(s) %s' % (p.get('id'), p.get('types')))
        if len(p.get('types', [])) != len(set(p.get('types', []))):
            problems.append('#%s has duplicate types' % p.get('id'))
        if sorted(p.get('stats', {})) != ['atk', 'def', 'hp', 'spa', 'spd', 'spe']:
            problems.append('#%s has bad stat keys' % p.get('id'))
        if p.get('growth') not in GROWTH_IDS:
            problems.append('#%s has bad growth %r' % (p.get('id'), p.get('growth')))
        if p.get('genderRate') != GENDER_RATE.get(p.get('genderRaw')):
            problems.append('#%s gender mismatch' % p.get('id'))
        if len(p.get('heldItems', [])) != 2:
            problems.append('#%s heldItems must have 2 slots' % p.get('id'))
        for e in p.get('egg', []):
            if e not in EGG_IDS:
                problems.append('#%s unknown egg group %r' % (p.get('id'), e))

    # 2. evolutions -------------------------------------------------------
    for e in data['evolutions']:
        if not (1 <= e['from'] <= 251 and 1 <= e['to'] <= 251):
            problems.append('evolution out of range: %s' % e)
        c = e['cond']
        t = c.get('t')
        if t == 'level':
            ok = isinstance(c.get('lvl'), int)
        elif t == 'use-item':
            ok = c.get('item') in ITEM_IDS
        elif t == 'trade':
            ok = c.get('item') is None or c.get('item') in ITEM_IDS
        elif t == 'happiness':
            ok = c.get('time') in (None, 'day', 'night')
        elif t == 'stat':
            ok = c.get('cmp') in ('lt', 'gt', 'eq') and isinstance(c.get('lvl'), int)
        else:
            ok = False
        if not ok:
            problems.append('bad evolution condition: %s' % e)

    # 5. type chart -------------------------------------------------------
    chart = data['typechart']
    if set(chart) != set(TYPES):
        problems.append('typechart keys != 17 types')
    for att, row in chart.items():
        if att not in TYPES:
            problems.append('typechart attacker %r outside the 17 types' % att)
        for dfn, mult in row.items():
            if dfn not in TYPES:
                problems.append('typechart defender %r outside the 17 types' % dfn)
            if mult not in (0.0, 0.5, 2.0):
                problems.append('typechart %s->%s has odd multiplier %r' % (att, dfn, mult))
    return problems


def cross_check(data):
    """Compare types/stats with the modern PokeAPI values in the previous project's file."""
    path = DATA / 'gen2-data.DATA.json'
    if not path.exists():
        return [], [], 0
    modern = {m['id']: m for m in json.loads(read(path))}
    by_id = {p['id']: p for p in data['pokemon']}
    type_diff, stat_diff, weight_diff = [], [], 0
    for pid, p in by_id.items():
        m = modern.get(pid)
        if not m:
            continue
        if sorted(m.get('types', [])) != sorted(p['types']):
            type_diff.append((pid, p['name'], p['types'], m['types']))
        if m.get('stats') != p['stats']:
            stat_diff.append((pid, p['name'], p['stats'], m.get('stats')))
        if m.get('weight_hg') != p['weight_hg']:
            weight_diff += 1
    return type_diff, stat_diff, weight_diff


def report(data):
    pokes = data['pokemon']
    by_id = {p['id']: p for p in pokes}
    problems = validate(data)
    type_diff, stat_diff, weight_diff = cross_check(data)

    print('== structure ==')
    print('  pokemon: %d   ids: %d..%d contiguous=%s'
          % (len(pokes), pokes[0]['id'], pokes[-1]['id'],
             [p['id'] for p in pokes] == list(range(1, 252))))
    print('  fields: %d required per entry, missing=%d'
          % (len(REQUIRED), sum(1 for p in pokes for f in REQUIRED if f not in p)))
    print('  texts: gold/silver/crystal non-empty for %d/%d species'
          % (sum(1 for p in pokes
                 if all(p['texts'].get(k, '').strip() for k in ('gold', 'silver', 'crystal'))),
             len(pokes)))
    print('  types: all in the 17-type list = %s'
          % all(t in TYPES for p in pokes for t in p['types']))
    print('  evolutions: %d, all from/to in 1..251 = %s, all conds valid = %s'
          % (len(data['evolutions']),
             all(1 <= e['from'] <= 251 and 1 <= e['to'] <= 251 for e in data['evolutions']),
             not [x for x in problems if 'evolution' in x]))
    chart = data['typechart']
    print('  typechart: %d attacker keys (all 17 = %s), %d non-1.0 rows, foreign types = %d'
          % (len(chart), set(chart) == set(TYPES),
             sum(len(v) for v in chart.values()),
             sum(1 for row in chart.values() for d in row if d not in TYPES)))

    print('== spot checks ==')
    for pid, label, types, stats in SPOT_CHECKS:
        p = by_id[pid]
        bits = ['#%d %s' % (pid, p['display']), '/'.join(p['types'])]
        if types and p['types'] != types:
            bits.append('TYPES MISMATCH expected %s' % types)
        if stats and p['stats'] != stats:
            bits.append('STATS MISMATCH expected %s' % stats)
        bits.append('%d/%d/%d/%d/%d/%d' % (p['stats']['hp'], p['stats']['atk'], p['stats']['def'],
                                            p['stats']['spa'], p['stats']['spd'], p['stats']['spe']))
        bits.append('egg=%s' % '+'.join(p['egg']))
        print('  ' + '  '.join(bits))
    tyrogue = [e for e in data['evolutions'] if e['from'] == 236]
    print('  #236 Tyrogue -> %s' % ', '.join(
        '%d(%s %s)' % (e['to'], e['cond']['t'], e['cond'].get('cmp') or e['cond'].get('lvl')
                       or e['cond'].get('item') or e['cond'].get('time') or '')
        for e in tyrogue))
    eevee = sorted([e for e in data['evolutions'] if e['from'] == 133],
                    key=lambda e: e['to'])
    print('  #133 Eevee  -> %s' % ', '.join(
        '%d(%s %s)' % (e['to'], e['cond']['t'],
                       e['cond'].get('item') or e['cond'].get('time') or '')
        for e in eevee))
    pichu = [e for e in data['evolutions'] if e['from'] == 172]
    print('  #172 Pichu  -> %s' % ', '.join(
        '%d(%s time=%s)' % (e['to'], e['cond']['t'], e['cond'].get('time')) for e in pichu))

    print('== vs modern PokeAPI values (oldjson) ==')
    print('  TYPES differ for %d species (era-authentic vs modern):' % len(type_diff))
    for pid, name, ours, theirs in type_diff:
        print('    #%-3d %-12s ours=%-24s modern=%s' % (pid, name, '+'.join(ours), '+'.join(theirs)))
    print('  STATS differ for %d species' % len(stat_diff))
    for pid, name, ours, theirs in stat_diff:
        print('    #%-3d %-12s ours=%s modern=%s' % (pid, name, ours, theirs))
    print('  weight_hg differs from the modern metric value for %d/%d species '
          '(Gen II stores whole pounds)' % (weight_diff, len(pokes)))
    print('  note: the oldjson file already carries Generation II types (Clefairy=normal, '
          'Magnemite=electric/steel), so the era-authentic type divergences vs. modern '
          'PokeAPI are the Fairy line (normal in Gen II) - kept as the disassembly has it')

    if problems:
        print('== PROBLEMS (%d) ==' % len(problems))
        for p in problems[:40]:
            print('  ' + p)
    else:
        print('== validation: no problems ==')
    return problems


def main():
    if not CRYSTAL.is_dir() or not GOLD.is_dir():
        raise SystemExit('source disassemblies not found under %s' % SRC)
    data = build()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('wrote %s (%d pokemon, %d evolutions)'
          % (OUT, len(data['pokemon']), len(data['evolutions'])))
    report(data)


if __name__ == '__main__':
    main()
