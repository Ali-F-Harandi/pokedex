#!/usr/bin/env python3
"""Build data/gen1.js — authentic Generation I data (Red/Blue + Yellow).

Sources
  * pret/pokered    -> types, base stats, catch rate, base exp, growth rate,
                       genus, height/weight (imperial), evolutions, Gen-1 type chart
  * pret/pokeyellow -> the Yellow dex entries
  * tools/oldjson/gen1-data.DATA.json (previous project) -> Persian names, genus and
                       the hand written Persian dex entries (Red/Blue + Yellow)

Run:  python3 tools/build_gen1.py
"""
import json
import os
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from dexlib import GROWTH_IDS, ROOT, emit, normalise_text  # noqa: E402

SRC = pathlib.Path(os.environ.get('POKEDEX_SRC', ROOT / 'tools' / '.cache' / 'src'))
RED = SRC / 'pokered-master'
YELLOW = SRC / 'pokeyellow-master'
OLD = pathlib.Path(os.environ.get('POKEDEX_OLD', ROOT / 'tools' / 'data' / 'gen1-data.DATA.json'))

TYPE_ORDER = ['normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison',
              'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon']
ITEM_IDS = {'FIRE_STONE': 'fire-stone', 'WATER_STONE': 'water-stone', 'THUNDER_STONE': 'thunder-stone',
            'LEAF_STONE': 'leaf-stone', 'MOON_STONE': 'moon-stone'}


def read(root, rel):
    return (root / rel).read_text(encoding='utf-8')


def norm_type(x):
    return 'psychic' if x == 'PSYCHIC_TYPE' else x.lower()


def parse_index(root):
    """dex number -> internal constant, plus internal id -> constant."""
    dex_consts = re.findall(r'^\s*const\s+(DEX_\w+)', read(root, 'constants/pokedex_constants.asm'), re.M)[:151]
    dexnum_of_const = {c: i + 1 for i, c in enumerate(dex_consts)}

    internal = {}
    value = 0
    for line in read(root, 'constants/pokemon_constants.asm').splitlines():
        m = re.match(r'^\s*const\s+(\w+)', line)
        if m:
            internal[value] = m.group(1)
            value += 1
        elif re.match(r'^\s*const_skip', line):
            value += 1

    order = []
    for line in read(root, 'data/pokemon/dex_order.asm').splitlines():
        m = re.match(r'^\s*db\s+(DEX_\w+)', line)
        if m:
            order.append(m.group(1))
        elif re.match(r'^\s*db\s+0', line):
            order.append(None)
    assert len(order) == value - 1, (len(order), value - 1)

    dexnum_of_mon = {}
    for i in range(1, value):
        if order[i - 1]:
            dexnum_of_mon[internal[i]] = dexnum_of_const[order[i - 1]]
    return dexnum_of_const, dexnum_of_mon, internal, order


def parse_base_stats(root, dexnum_of_const):
    out = {}
    for f in sorted((root / 'data/pokemon/base_stats').glob('*.asm')):
        t = f.read_text(encoding='utf-8')
        m = re.search(r'db\s+(DEX_\w+)\s*;', t)
        if not m or m.group(1) not in dexnum_of_const:
            continue
        n = dexnum_of_const[m.group(1)]
        s = re.search(r'db\s+(\d+),\s*(\d+),\s*(\d+),\s*(\d+),\s*(\d+)\s*\n\s*;\s*hp', t)
        hp, atk, dfn, spd, spc = (int(x) for x in s.groups())
        ty = re.search(r'db\s+([A-Z_]+),\s+([A-Z_]+)\s*;\s*type', t)
        types = []
        for x in ty.groups():
            x = norm_type(x)
            if x not in types:
                types.append(x)
        catch = re.search(r'db\s+(\d+)\s*;\s*catch rate', t)
        base_exp = re.search(r'db\s+(\d+)\s*;\s*base exp', t)
        growth = re.search(r'db\s+(GROWTH_\w+)\s*;\s*growth rate', t)
        out[n] = {
            'stats': {'hp': hp, 'atk': atk, 'def': dfn, 'spe': spd, 'spc': spc},
            'types': types,
            'catch': int(catch.group(1)),
            'baseExp': int(base_exp.group(1)),
            'growth': GROWTH_IDS.get(growth.group(1), growth.group(1).lower()),
        }
    return out


def parse_dex_entries(root):
    txt = read(root, 'data/pokemon/dex_entries.asm')
    ptrs = re.findall(r'^\s*dw\s+(\w+DexEntry)\s*$', txt, re.M)
    entries = {}
    for m in re.finditer(r'^(\w+DexEntry):\s*\n\s*db\s+"([^"]*)@"\s*\n\s*db\s+(\d+),\s*(\d+)\s*\n\s*dw\s+(\d+)', txt, re.M):
        label, genus, ft, inch, wt = m.groups()
        entries[label] = {'genus': genus.title(), 'ft': int(ft), 'in': int(inch), 'wt10': int(wt)}
    return ptrs, entries


def parse_dex_text(root):
    txt = read(root, 'data/pokemon/dex_text.asm')
    labels = [(m.group(1), m.start()) for m in re.finditer(r'^_(\w+DexEntry)::?', txt, re.M)]
    out = {}
    for idx, (name, start) in enumerate(labels):
        end = labels[idx + 1][1] if idx + 1 < len(labels) else len(txt)
        parts = re.findall(r'"([^"]*)"', txt[start:end])
        out['_' + name] = normalise_text(parts)
    return out


def parse_evolutions(root, dexnum_of_mon, internal):
    txt = read(root, 'data/pokemon/evos_moves.asm')
    ptrs = re.findall(r'^\s*dw\s+(\w+EvosMoves)\s*$', txt, re.M)
    labels = [(m.group(1), m.start()) for m in re.finditer(r'^(\w+EvosMoves)::?', txt, re.M)]
    blocks = {}
    for idx, (name, start) in enumerate(labels):
        end = labels[idx + 1][1] if idx + 1 < len(labels) else len(txt)
        blocks[name] = txt[start:end]
    edges = []
    for i, ptr in enumerate(ptrs, start=1):
        src = dexnum_of_mon.get(internal.get(i))
        if src is None:
            continue
        for line in blocks.get(ptr, '').splitlines():
            line = line.strip()
            if not line.startswith('db EVOLVE_'):
                continue
            args = [x.strip() for x in line[3:].split(',')]
            if args[0] == 'EVOLVE_LEVEL':
                edges.append({'from': src, 'to': dexnum_of_mon[args[2]], 'cond': {'t': 'level', 'lvl': int(args[1])}})
            elif args[0] == 'EVOLVE_ITEM':
                edges.append({'from': src, 'to': dexnum_of_mon[args[3]],
                              'cond': {'t': 'use-item', 'item': ITEM_IDS.get(args[1], args[1].lower().replace('_', '-'))}})
            elif args[0] == 'EVOLVE_TRADE':
                edges.append({'from': src, 'to': dexnum_of_mon[args[2]], 'cond': {'t': 'trade', 'item': None}})
    return edges


def parse_chart(root):
    chart = {t: {} for t in TYPE_ORDER}
    eff = {'SUPER_EFFECTIVE': 2.0, 'NOT_VERY_EFFECTIVE': 0.5, 'NO_EFFECT': 0.0}
    for att, dfn, e in re.findall(r'^\s*db\s+([A-Z_]+),\s+([A-Z_]+),\s+(SUPER_EFFECTIVE|NOT_VERY_EFFECTIVE|NO_EFFECT)',
                                  read(root, 'data/types/type_matchups.asm'), re.M):
        chart[norm_type(att)][norm_type(dfn)] = eff[e]
    return chart


def main():
    dexnum_of_const, dexnum_of_mon, internal, order = parse_index(RED)
    stats = parse_base_stats(RED, dexnum_of_const)
    ptrs, entries = parse_dex_entries(RED)
    text_rb = parse_dex_text(RED)
    text_y = parse_dex_text(YELLOW)
    evolutions = parse_evolutions(RED, dexnum_of_mon, internal)
    chart = parse_chart(RED)

    old = {p['id']: p for p in json.loads(OLD.read_text(encoding='utf-8'))}

    # Yellow uses the same internal index; map its dex text labels through its own pointers
    y_ptrs, _y_entries = parse_dex_entries(YELLOW)
    y_text_by_dex = {}
    y_dexnum_of_const, y_dexnum_of_mon, y_internal, y_order = parse_index(YELLOW)
    y_const_of_dexnum = {v: k for k, v in y_dexnum_of_const.items()}
    for i in range(1, len(y_order) + 1):
        c = y_order[i - 1]
        if c:
            y_text_by_dex[y_dexnum_of_const[c]] = text_y.get('_' + y_ptrs[i - 1], '')

    pokemon, problems = [], []
    for i in range(1, len(order) + 1):
        c = order[i - 1]
        if not c:
            continue
        n = dexnum_of_const[c]
        ent = entries[ptrs[i - 1]]
        o = old[n]
        rb_text = text_rb.get('_' + ptrs[i - 1], '')
        y_text = y_text_by_dex.get(n, '')
        if not rb_text or not y_text:
            problems.append(('text', n))
        metric_h = o.get('height_dm')
        metric_w = o.get('weight_hg')
        pokemon.append({
            'id': n,
            'name': o['name'],
            'display': o['display'],
            'fa': o['fa'],
            'genus': ent['genus'],
            'genus_fa': o['genus_fa'],
            'types': stats[n]['types'],
            'stats': stats[n]['stats'],
            'height_dm': metric_h if metric_h is not None else round((ent['ft'] * 12 + ent['in']) * 2.54),
            'weight_hg': metric_w if metric_w is not None else round(ent['wt10'] * 4.5359 / 10),
            'ht_ft': ent['ft'],
            'ht_in': ent['in'],
            'wt_lb': ent['wt10'] / 10,
            'catch': stats[n]['catch'],
            'baseExp': stats[n]['baseExp'],
            'growth': stats[n]['growth'],
            'texts': {'rb': rb_text, 'yellow': y_text},
            'fa_texts': {'rb': o.get('flavor_fa', ''), 'yellow': o.get('flavor_fa_y', '')},
        })
        if not o['fa'] or not o.get('flavor_fa') or not o.get('flavor_fa_y') or not o['genus_fa']:
            problems.append(('fa', n))

    pokemon.sort(key=lambda p: p['id'])
    assert [p['id'] for p in pokemon] == list(range(1, 152)), 'expected 151 entries'

    # cross-check the parsed English text against the previous project's data
    mism_rb = [p['id'] for p in pokemon
               if ' '.join(' '.join(g) for g in [old[p['id']]['e1'], old[p['id']]['e2']]) != p['texts']['rb']]
    mism_y = [p['id'] for p in pokemon
              if ' '.join(' '.join(g) for g in [old[p['id']]['ey1'], old[p['id']]['ey2']]) != p['texts']['yellow']]

    out = ROOT / 'data' / 'gen1.js'
    data, chains = emit(out, 1, TYPE_ORDER, chart, pokemon, evolutions)
    print('pokemon:', len(pokemon), '| chains:', len(chains['chains']), '| edges:', len(evolutions))
    print('problems:', problems[:10], '(total %d)' % len(problems))
    print('text mismatch vs previous project — rb:', mism_rb[:10], '(%d)' % len(mism_rb),
          '| yellow:', mism_y[:10], '(%d)' % len(mism_y))
    print('growth rates:', sorted({p['growth'] for p in pokemon}))
    print('bytes:', out.stat().st_size)


if __name__ == '__main__':
    main()
