#!/usr/bin/env python3
"""Merge the authentic Generation II game data with the Persian translations and
write data/gen2.js.

Inputs
  * _build/gen2.json            (tools/build_gen2.py — pret/pokecrystal + pret/pokegold)
  * _build/oldjson/gen2-data.DATA.json  (previous project: Persian names / genus / dex texts)
  * _build/gen2_fa_silver.json  (hand written Persian Silver dex entries)

Run:  python3 tools/emit_gen2.py
"""
import json
import os
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from dexlib import ROOT, emit  # noqa: E402

DATA = ROOT / 'tools' / 'data'
AUTH = DATA / 'gen2.json'
OLD = DATA / 'gen2-data.DATA.json'
SILVER_FA = DATA / 'gen2_fa_silver.json'


def main():
    auth = json.loads(AUTH.read_text(encoding='utf-8'))
    old = {p['id']: p for p in json.loads(OLD.read_text(encoding='utf-8'))}
    silver_fa = json.loads(SILVER_FA.read_text(encoding='utf-8')) if SILVER_FA.exists() else {}

    pokemon, problems = [], []
    for a in auth['pokemon']:
        o = old[a['id']]
        fa_texts = {
            'gold': o.get('flavor_fa', ''),
            'silver': silver_fa.get(str(a['id']), ''),
            'crystal': o.get('flavor_fa_c', ''),
        }
        entry = {
            'id': a['id'],
            'name': a['display'],
            'display': a['display'].upper(),
            'fa': o['fa'],
            'genus': o['genus'],
            'genus_fa': o['genus_fa'],
            'types': a['types'],
            'stats': a['stats'],
            'height_dm': o.get('height_dm') or a['height_dm'],
            'weight_hg': o.get('weight_hg') or a['weight_hg'],
            'ht_ft': a['ht_ft'],
            'ht_in': a['ht_in'],
            'wt_lb': a['wt_lb'],
            'catch': a['catch'],
            'baseExp': a['baseExp'],
            'growth': a['growth'],
            'genderRate': a['genderRate'],
            'hatch': a['hatch'],
            'egg': a['egg'],
            'heldItems': a['heldItems'],
            'texts': a['texts'],
            'fa_texts': fa_texts,
        }
        pokemon.append(entry)
        if not entry['fa'] or not entry['genus_fa'] or not all(fa_texts.values()):
            problems.append(a['id'])

    pokemon.sort(key=lambda p: p['id'])
    assert [p['id'] for p in pokemon] == list(range(1, 252)), 'expected 251 entries'

    out = ROOT / 'data' / 'gen2.js'
    data, chains = emit(out, 2, auth['types'], auth['typechart'], pokemon, auth['evolutions'])
    print('pokemon:', len(pokemon), '| chains:', len(chains['chains']), '| edges:', len(auth['evolutions']))
    print('missing persian:', problems[:10], '(total %d)' % len(problems))
    print('bytes:', out.stat().st_size)


if __name__ == '__main__':
    main()
