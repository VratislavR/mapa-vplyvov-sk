"""Vytvorí data/era5-okresy.json: extrémy teploty, nárazov vetra a žiarenia z reanalýzy ERA5 (1992 – 2021).

ERA5: Copernicus Climate Change Service / ECMWF, CC BY 4.0, čítané z verejného úložiska Open-Meteo.
pip install omfiles fsspec s3fs numpy
python3 scripts/era5.py [medzipamäť]     # približne 6 minút
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import fsspec
import numpy as np
import omfiles

ROKY = range(1992, 2022)
J, Z = 551, 787  # ľavý dolný roh výrezu v sieti 0,25° (47,75° s. š., 16,75° v. d.)
VELICINY = {"temperature_2m": (np.nanmin, np.nanmax), "wind_gusts_10m": (np.nanmax,), "shortwave_radiation": (np.nanmax,)}
pamat = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/era5")
pamat.mkdir(parents=True, exist_ok=True)
fs = fsspec.filesystem("s3", anon=True)


def nacitaj(uloha):
    v, rok = uloha
    subor = pamat / f"{v}_{rok}.npy"
    if not subor.exists():
        for pokus in range(4):
            try:
                a = omfiles.OmFileReader.from_fsspec(fs, f"openmeteo/data/copernicus_era5/{v}/year_{rok}.om")[J:J + 9, Z:Z + 24, :]
                break
            except Exception:
                if pokus == 3:
                    raise
        assert np.isfinite(a).mean() > 0.99, (v, rok)
        np.save(subor, np.stack([f(a, axis=2) for f in VELICINY[v]]))
        print(v, rok, flush=True)
    return np.load(subor)


ulohy = [(v, r) for v in VELICINY for r in ROKY]
with ThreadPoolExecutor(16) as ex:
    h = dict(zip(ulohy, ex.map(nacitaj, ulohy)))
t = np.stack([h["temperature_2m", r] for r in ROKY])
tmin, tmax = t[:, 0].min(0), t[:, 1].max(0)
naraz = np.stack([h["wind_gusts_10m", r][0] for r in ROKY]).max(0)
g = np.stack([h["shortwave_radiation", r][0] for r in ROKY]).max(0)

vysl = {}
for f in json.loads(Path("data/okresy.geojson").read_text())["features"]:
    lon, lat = f["properties"]["bod"]
    i, j = round((lat + 90) / 0.25) - J, round((lon + 180) / 0.25) - Z
    vysl[str(f["properties"]["id"])] = {"tMin": round(float(tmin[i, j]), 1), "tMax": round(float(tmax[i, j]), 1),
        "tAmplituda": round(float(tmax[i, j] - tmin[i, j]), 1), "naraz": round(float(naraz[i, j]), 1), "gMax": round(float(g[i, j]))}
Path("data/era5-okresy.json").write_text(json.dumps({"zdroj": "ERA5, Copernicus Climate Change Service / ECMWF, CC BY 4.0", "roky": [ROKY[0], ROKY[-1]], "okresy": vysl}, ensure_ascii=False) + "\n")
print("hotovo", {k: (min(x[k] for x in vysl.values()), max(x[k] for x in vysl.values())) for k in ("tMin", "tMax", "tAmplituda", "naraz", "gMax")})
