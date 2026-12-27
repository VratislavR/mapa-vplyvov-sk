"""Vytvorí data/stanice.json (klimatické stanice SHMÚ).

Klíma:    https://opendata.shmu.sk/meteorology/climate/recent/data/daily/   CC BY 4.0
Polohy:   zoznam staníc SHMÚ, stlpce indikativ_meteor, nazov_stanice, wgs_lat, wgs_lon, nadm_vyska
python3 scripts/stanice.py PRIECINOK-JSON stanice.json
"""
import collections
import json
import sys
from pathlib import Path

klima, zoznam = map(Path, sys.argv[1:3])
okresy = json.loads(Path("data/okresy.geojson").read_text())["features"]


def okres(lon, lat):
    for f in okresy:
        dnu, p = False, f["geometry"]["coordinates"][0]
        for (xi, yi), (xj, yj) in zip(p, p[-1:] + p[:-1]):
            if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
                dnu = not dnu
        if dnu:
            return f["properties"]["id"]


# --- klíma ---
dni = [x for s in sorted(klima.glob("*.json")) for x in json.loads(s.read_text(encoding="utf-8-sig"))["data"]]
obdobie = [min(x["datum"] for x in dni)[:10], max(x["datum"] for x in dni)[:10]]
# Počet búrok (jav_r) sa neberie: zaznamenáva len búrku priamo na stanici, s izokeraunickou mapou nie je porovnateľný.
miesta = {}
for s in json.loads(zoznam.read_text()):
    if s.get("indikativ_meteor") and s.get("wgs_lat"):
        miesta.setdefault(int(s["indikativ_meteor"]), s)
podla = collections.defaultdict(list)
for x in dni:
    podla[x["ind_kli"]].append(x)
stanice = []
for k, r in sorted(podla.items()):
    m = miesta.get(k)
    if not m:
        print("bez polohy:", k)
        continue
    tx, tn = [(x["t_max"], x["datum"][:10]) for x in r if x["t_max"] is not None], [(x["t_min"], x["datum"][:10]) for x in r if x["t_min"] is not None]
    if len(tx) < 400 or len(tn) < 400:
        print("krátky rad:", m["nazov_stanice"], len(tx))
        continue
    sneh = [x["sneh_pokr"] for x in r if 0 <= (x["sneh_pokr"] if x["sneh_pokr"] is not None else -1) < 900]  # 999 je kód, nie výška
    hi, lo = max(tx), min(tn)
    stanice.append({"nazov": m["nazov_stanice"].strip(), "lat": round(m["wgs_lat"], 4), "lon": round(m["wgs_lon"], 4), "vyska": m["nadm_vyska"], "okres": okres(m["wgs_lon"], m["wgs_lat"]),
                    "tMax": hi[0], "tMaxDatum": hi[1], "tMin": lo[0], "tMinDatum": lo[1], "tAmplituda": round(hi[0] - lo[0], 1),
                    "sneh": max(sneh) if sneh else None})
Path("data/stanice.json").write_text(json.dumps({"zdroj": "SHMÚ, opendata.shmu.sk, CC BY 4.0, spracované", "obdobie": obdobie, "stanice": stanice}, ensure_ascii=False, separators=(",", ":")) + "\n")
print(len(stanice), "staníc,", obdobie, "sneh:", sum(s["sneh"] is not None for s in stanice))
