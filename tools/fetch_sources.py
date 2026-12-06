#!/usr/bin/env python3
"""Download the pret disassemblies the data builders read.

    python3 tools/fetch_sources.py

Everything lands in tools/.cache/src (git-ignored):

    pokered-master      Red / Blue  — types, stats, evolutions, dex text, type chart
    pokeyellow-master   Yellow      — dex text
    pokegold-master     Gold/Silver — dex text
    pokecrystal-master  Crystal     — stats, evolutions, dex text, type chart

The builders (tools/build_gen1.py, tools/build_gen2.py) read from that folder;
override it with POKEDEX_SRC=/some/other/path.
"""
import io
import pathlib
import urllib.request
import zipfile

HERE = pathlib.Path(__file__).resolve().parent
SRC = HERE / '.cache' / 'src'
REPOS = ['pokered', 'pokeyellow', 'pokegold', 'pokecrystal']


def fetch(repo):
    target = SRC / (repo + '-master')
    if target.exists():
        print('have', repo)
        return
    url = 'https://codeload.github.com/pret/%s/zip/refs/heads/master' % repo
    print('fetching', url)
    request = urllib.request.Request(url, headers={'User-Agent': 'pokedex-builder/1.0'})
    with urllib.request.urlopen(request, timeout=180) as response:
        data = response.read()
    SRC.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        archive.extractall(SRC)


if __name__ == '__main__':
    for repo in REPOS:
        fetch(repo)
    print('sources ready in', SRC)
