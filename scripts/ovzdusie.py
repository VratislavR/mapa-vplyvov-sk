"""Vytvorí data/ovzdusie.json (stanice, ročné hodnoty) a data/ovzdusie-mesiace.json (mesačné hodnoty).

Hodinové údaje: https://eeadmz1-downloads-webapp.azurewebsites.net/, krajina SK, látky PM10, PM2.5, O3, NO2, NOX as NO2, SO2, CO, C6H6
  priečinok e2: overené údaje (dataset 2), priečinok e1: predbežné údaje bežného roka (dataset 1)
Priemer sa počíta, len ak je platných aspoň 75 % hodín. Ozón: priemer denných 8-hodinových maxím.
pip install pandas pyarrow
python3 scripts/ovzdusie.py E2 E1 polohy.json
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

E2, E1, POLOHY = map(Path, sys.argv[1:4])
LATKY = {5: "pm10", 6001: "pm25", 7: "o3", 8: "no2", 9: "nox", 1: "so2", 10: "co", 20: "benzen"}
OD, ROK, PREDBEZNY = 2017, 2025, 2026
# Správa SHMÚ má tieto kódy prehodené; ročné priemery podľa EEA sedia takto.
KODY = {"Bardejov, Pod Vinbargom": "SK0074A", "Poprad, Železničná": "SK0069A"}
okresy = json.loads(Path("data/okresy.geojson").read_text())["features"]


def okres(lon, lat):
    for f in okresy:
        dnu, p = False, f["geometry"]["coordinates"][0]
        for (xi, yi), (xj, yj) in zip(p, p[-1:] + p[:-1]):
            if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
                dnu = not dnu
        if dnu:
            return f["properties"]["id"]


rady = {}
for priecinok, od, do in ((E2, f"{OD}-01-01", f"{PREDBEZNY}-01-01"), (E1, f"{PREDBEZNY}-01-01", f"{PREDBEZNY + 1}-01-01")):
    for s in sorted(priecinok.glob("*.parquet")):
        d = pd.read_parquet(s, columns=["Samplingpoint", "Pollutant", "Start", "Value", "Unit", "Validity", "AggType"])
        d = d[(d.Start >= od) & (d.Start < do) & (d.Validity > 0) & (d.AggType == "hour")]
        if d.empty:
            continue
        kod, latka = d.Samplingpoint.iloc[0].split("SPO-")[1].split("_")[0], LATKY[int(d.Pollutant.iloc[0])]
        h = d.set_index("Start").Value.astype(float) * (1000 if d.Unit.iloc[0] == "mg.m-3" else 1)
        rady.setdefault((kod, latka), []).append(h)

body = {KODY.get(s["name"], s["eoi"]): s for s in json.loads(POLOHY.read_text())["stations"]}
bez = sorted({k for k, _ in rady} - set(body))
print("bez polohy:", bez)
mesiace = pd.period_range(f"{OD}-01", f"{PREDBEZNY}-12", freq="M")
stanice, mes = {}, {}
for (kod, latka), casti in sorted(rady.items()):
    if kod not in body:
        continue
    h = pd.concat(casti).sort_index()
    h = h[~h.index.duplicated()]
    h = h.reindex(pd.date_range(h.index[0].normalize(), h.index[-1].normalize() + pd.Timedelta(hours=23), freq="h"))
    osem = h.rolling(8, min_periods=6).mean()
    if latka == "o3":
        zaklad, ocak = osem.resample("D").max()[lambda x: osem.resample("D").count() >= 18], 1
    else:
        zaklad, ocak = h, 24
    zaklad = zaklad.dropna()
    g = zaklad.groupby(zaklad.index.year)
    rocne = {int(r): round(float(v.mean()), 3 if latka == "benzen" else 1) for r, v in g if r <= ROK and len(v) >= 0.75 * ocak * (366 if r % 4 == 0 else 365)}
    m = zaklad.groupby(zaklad.index.to_period("M"))
    mm = {k: round(float(v.mean()), 2 if latka == "benzen" else 0 if latka == "co" else 1) for k, v in m if len(v) >= 0.75 * ocak * k.days_in_month}
    if not mm:
        continue
    b = body[kod]
    s = stanice.setdefault(kod, {"kod": kod, "nazov": b["name"], "lat": round(b["lat"], 4), "lon": round(b["lon"], 4), "okres": okres(b["lon"], b["lat"]), "oblast": b["area_type"], "typ": b["station_type"], "rocne": {}, "prekrocenia": {}})
    if rocne:
        s["rocne"][latka] = rocne
    r = h[str(ROK)] if str(ROK) in {str(x) for x in h.index.year.unique()} else None
    if r is not None and ROK in rocne:
        den = r.resample("D").mean()[r.resample("D").count() >= 18]
        x = {"pm10": lambda: int((den.round() > 50).sum()), "o3": lambda: int((osem[str(ROK)].resample("D").max().round() > 120).sum()),
             "co": lambda: round(float(osem[str(ROK)].max()))}.get(latka)
        if x:
            s["prekrocenia"][latka] = x()
    mes.setdefault(kod, {})[latka] = [mm.get(k) for k in mesiace]

zdroj = "Európska environmentálna agentúra (EEA), merania SHMÚ, CC BY 4.0, vlastný výpočet"
uloz = lambda n, o: Path(n).write_text(json.dumps(o, ensure_ascii=False, separators=(",", ":")) + "\n")
uloz("data/ovzdusie.json", {"zdroj": zdroj, "rok": ROK, "stanice": list(stanice.values())})
uloz("data/ovzdusie-mesiace.json", {"zdroj": zdroj, "od": str(mesiace[0]), "predbezneOd": f"{PREDBEZNY}-01", "stanice": mes})
df = pd.DataFrame([{"n": s["nazov"], **{k: v.get(ROK) for k, v in s["rocne"].items()}, **{"x_" + k: v for k, v in s["prekrocenia"].items()}} for s in stanice.values()])
print(len(stanice), "staníc;", df.describe().loc[["count", "min", "max"]].round(1).to_string())
print({l: sorted({r for s in stanice.values() for r in s["rocne"].get(l, {})}) for l in ("benzen", "pm10")})
print(df.sort_values("x_pm10", ascending=False)[["n", "x_pm10"]].head(4).to_string(), df.sort_values("x_o3", ascending=False)[["n", "x_o3"]].head(4).to_string())
