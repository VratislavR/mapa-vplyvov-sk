"""Vytvorí data/stanice.json (klimatické stanice SHMÚ) a data/ovzdusie.json (ročné priemery z údajov EEA).

Klíma:    https://opendata.shmu.sk/meteorology/climate/recent/data/daily/   CC BY 4.0
Ovzdušie: https://eeadmz1-downloads-webapp.azurewebsites.net/ (overené hodinové údaje, na službu odkazuje opendata.shmu.sk)
Polohy:   zoznam staníc SHMÚ, stlpce indikativ_meteor, nazov_stanice, wgs_lat, wgs_lon, nadm_vyska
pip install pandas pyarrow
python3 scripts/stanice.py KLIMA/*.json-priecinok PARQUET-priecinok stanice.json ovzdusie-polohy.json
"""
import collections
import json
import sys
from pathlib import Path

import pandas as pd

klima, parquet, zoznam, polohy = map(Path, sys.argv[1:5])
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

# --- ovzdušie ---
ROK, LATKY = 2025, {5: "pm10", 6001: "pm25", 8: "no2", 1: "so2"}
# Správa SHMÚ má tieto kódy prehodené; ročné priemery podľa EEA sedia takto.
KODY = {"Bardejov, Pod Vinbargom": "SK0074A", "Poprad, Železničná": "SK0069A"}
hodiny = pd.date_range(f"{ROK}-01-01", f"{ROK}-12-31 23:00", freq="h").size
body = {KODY.get(s["name"], s["eoi"]): s for s in json.loads(polohy.read_text())["stations"]}
vysl = collections.defaultdict(dict)
for s in parquet.glob("*.parquet"):
    d = pd.read_parquet(s, columns=["Samplingpoint", "Pollutant", "Start", "Value", "Validity", "AggType"])
    d = d[(d.Start >= f"{ROK}-01-01") & (d.Start < f"{ROK + 1}-01-01") & (d.Validity > 0) & (d.AggType == "hour")].drop_duplicates("Start")
    if len(d) < 0.75 * hodiny:
        continue
    kod, latka = d.Samplingpoint.iloc[0].split("SPO-")[1].split("_")[0], LATKY[int(d.Pollutant.iloc[0])]
    vysl[kod].setdefault(latka, []).append((len(d), float(d.Value.astype(float).mean())))
ovz, rozdiel = [], []
for kod, l in sorted(vysl.items()):
    if kod not in body:
        print("bez polohy:", kod)
        continue
    b, h = body[kod], {k: round(max(v)[1], 1) for k, v in l.items()}
    rozdiel += [(abs(h[k] - b["annual_mean_2025_ugm3"][k2]), b["name"], k) for k, k2 in (("pm10", "pm10"), ("pm25", "pm2_5"), ("no2", "no2")) if k in h and b["annual_mean_2025_ugm3"].get(k2) is not None]
    ovz.append({"nazov": b["name"], "lat": round(b["lat"], 4), "lon": round(b["lon"], 4), "okres": okres(b["lon"], b["lat"]), **h})
print(len(ovz), "staníc ovzdušia; najväčšie rozdiely oproti ročnej správe SHMÚ:", [(round(a, 1), b, c) for a, b, c in sorted(rozdiel, reverse=True)[:5]])
Path("data/ovzdusie.json").write_text(json.dumps({"zdroj": "Európska environmentálna agentúra (EEA), údaje SHMÚ, CC BY 4.0, vlastný výpočet ročných priemerov", "rok": ROK, "stanice": ovz}, ensure_ascii=False, separators=(",", ":")) + "\n")
