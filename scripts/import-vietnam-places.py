#!/usr/bin/env python3
"""Refresh the server-only GeoNames Vietnam catalogue (standard library only).
Usage: python3 scripts/import-vietnam-places.py [--source /path/to/VN.zip]
Source: https://download.geonames.org/export/dump/VN.zip (CC BY 4.0)
"""
import argparse
import io
import json
from pathlib import Path
import unicodedata
import urllib.request
import zipfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source', type=Path)
args = parser.parse_args()
archive = args.source.read_bytes() if args.source else urllib.request.urlopen(
    'https://download.geonames.org/export/dump/VN.zip', timeout=45).read()
with zipfile.ZipFile(io.BytesIO(archive)) as source:
    rows = [line.split('\t') for line in source.read('VN.txt').decode().splitlines()]
provinces = {row[10]: row[1] for row in rows if row[7] == 'ADM1'}
districts = {(row[10], row[11]): row[1] for row in rows if row[7] == 'ADM2'}
places = []
for row in rows:
    # Exclude abandoned/historical places, neighborhoods, farms, and grouped settlements.
    if row[6] != 'P' or row[7] in {'PPLQ', 'PPLW', 'PPLX', 'PPLF', 'PPLS'}:
        continue
    aliases = []
    for alias in [row[2], *row[3].split(',')]:
        plain = unicodedata.normalize('NFD', alias).replace('đ', 'd').replace('Đ', 'D')
        plain = ''.join(char for char in plain if not unicodedata.combining(char))
        if alias and alias != row[1] and plain.isascii():
            aliases.append(alias)
    places.append([int(row[0]), row[1], float(row[4]), float(row[5]), int(row[14]),
                   row[10], row[7], list(dict.fromkeys(aliases)),
                   provinces.get(row[10], ''), districts.get((row[10], row[11]), '')])
target = Path(__file__).resolve().parents[1] / 'netlify/data/vietnam-places.json'
target.write_text(json.dumps(places, ensure_ascii=False, separators=(',', ':')))
print(f'Imported {len(places):,} places; {target.stat().st_size:,} bytes server-side.')
