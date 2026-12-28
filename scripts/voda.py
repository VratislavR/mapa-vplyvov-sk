"""Podzemná voda: 34 máp a 16 359 vzoriek z Geochemického atlasu SR (ŠGÚDŠ) do data/voda/.
Spustenie: pip install pillow; python3 scripts/voda.py"""
import io, json, re, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from math import log, pi, radians, tan
from pathlib import Path
from PIL import Image

SLUZBA = 'https://ags.geology.sk/arcgis/rest/services/Atlasy/Atlas_PV/MapServer'
CIEL = Path(__file__).parent.parent / 'data' / 'voda'
HRANICE = [[47.7, 16.8], [49.65, 22.65]]
# skupina v službe, id vrstvy, stĺpec vzorky (vrstva 65)
MAPY = [(67, 'tvrdost', 'ca_mg__mmo'), (48, 'mineralizacia', 'mineraliz_'), (69, 'ca', 'hca'), (28, 'mg', 'hmg'), (60, 'na', 'hna'), (12, 'k', 'hk'),
        (30, 'hco3', 'hhygen'), (58, 'so4', 'hso4'), (34, 'cl', 'hcl'), (14, 'no3', 'hno3'), (26, 'ph', 'ph'), (32, 'chsk', 'hchsk'), (0, 'co2', 'hheyer'),
        (54, 'sio2', 'sio2'), (74, 'fe', 'hfe'), (43, 'mn', 'hmn'), (3, 'nh4', 'hnh4'), (16, 'f', 'hf'), (19, 'po4', 'hpo4'), (62, 'sr', 'hsr'), (9, 'ba', 'ba'),
        (21, 'al', 'fal'), (23, 'al-nefiltr', 'al'), (40, 'li', 'li_1000'), (45, 'cu', 'cu_1000'), (71, 'zn', 'zn_1000'), (50, 'pb', 'pb_1000'), (7, 'as', 'as_1000'),
        (5, 'sb', 'sb_1000'), (38, 'cd', 'cd_1000'), (36, 'cr', 'cr_1000'), (52, 'hg', 'hg_1000'), (56, 'se', 'se_1000'), (64, 'znecistenie', None)]


def stiahni(cesta, **q):
    with urllib.request.urlopen(f'{SLUZBA}{cesta}?{urllib.parse.urlencode(q)}', timeout=120) as r:
        return r.read()


def nacitaj(cesta, **q):
    d = json.loads(stiahni(cesta, f='json', **q))
    if 'error' in d:
        raise RuntimeError(d['error'])
    return d


def popis(s):
    """Zjednotí zápis rozpätí v legende, napríklad „2,39 5,6“ na „2,39 – 5,6“."""
    s = re.sub(r'\s+', ' ', s.replace('\xa0', '')).strip()
    s = re.sub(r'^(\d[\d,]*) ?[- ] ?(\d[\d,]*)$', r'\1 – \2', s)
    return re.sub(r'^([<≥=]) *', r'\1 ', s)


def main():
    CIEL.mkdir(parents=True, exist_ok=True)
    podvrstvy = {v['id']: v['subLayerIds'] for v in nacitaj('')['layers']}
    znacky = {v['layerId']: v['legend'] for v in nacitaj('/legend')['layers']}
    merc = lambda lat, lon: (6378137 * radians(lon), 6378137 * log(tan(pi / 4 + radians(lat) / 2)))
    (z, j), (v, s) = (merc(*b) for b in HRANICE)
    sirka = 2048

    def obrazok(m):
        g, id_, _ = m
        b = stiahni('/export', f='image', format='png32', transparent='true', dpi=96, bboxSR=3857, imageSR=3857, bbox=f'{z},{j},{v},{s}',
                    size=f'{sirka},{round(sirka * (s - j) / (v - z))}', layers='show:' + ','.join(map(str, podvrstvy[g])))
        Image.open(io.BytesIO(b)).convert('RGBA').save(CIEL / f'{id_}.webp', lossless=True, method=6)
        return id_, [[popis(x['label']), x['imageData']] for p in reversed(podvrstvy[g]) for x in znacky[p]]

    def davka(od):
        return nacitaj('/65/query', where='1=1', outFields='*', orderByFields='objectid', outSR=4326, resultOffset=od, resultRecordCount=1000)['features']

    pocet = nacitaj('/65/query', where='1=1', returnCountOnly='true')['count']
    with ThreadPoolExecutor(4) as t:
        legendy = dict(t.map(obrazok, MAPY))
        vzorky = [f for d in t.map(davka, range(0, pocet, 1000)) for f in d]
    assert len(vzorky) == pocet, f'stiahnutých {len(vzorky)} z {pocet} vzoriek'
    stlpce = [(i, st) for _, i, st in MAPY if st]
    cele = lambda x: int(x) if isinstance(x, float) and x.is_integer() else x
    riadky = [[round(f['geometry']['y'], 4), round(f['geometry']['x'], 4), re.sub(r'\s+', ' ', f['attributes']['miesto']).strip(), f['attributes']['zdroj_1'].strip(),
               cele(f['attributes']['vodivost']), *(cele(f['attributes'][st]) for _, st in stlpce)] for f in vzorky]
    uloz = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    (CIEL / 'legendy.json').write_text(uloz({'hranice': HRANICE, 'legendy': legendy}))
    (CIEL / 'vzorky.json').write_text('{"stlpce":' + uloz(['lat', 'lon', 'miesto', 'zdroj', 'vodivost', *(i for i, _ in stlpce)]) + ',"vzorky":[\n' + ',\n'.join(map(uloz, riadky)) + '\n]}\n')


if __name__ == '__main__':
    main()
