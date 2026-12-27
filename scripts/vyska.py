"""Doplní nadmorskú výšku (priemer a maximum bunky) do data/pv-grid.json. Zdroj: Copernicus DEM GLO-90.

pip install numpy rasterio ; spúšťa sa po scripts/solargis.py
"""
import json
from pathlib import Path

import numpy as np
import rasterio

c = Path("data/pv-grid.json")
d = json.loads(c.read_text())
dlazdice = {}
for la in (47, 48, 49):
    for lo in range(16, 23):
        m = f"Copernicus_DSM_COG_30_N{la:02d}_00_E{lo:03d}_00_DEM"
        with rasterio.open(f"https://copernicus-dem-90m.s3.amazonaws.com/{m}/{m}.tif") as r:
            dlazdice[la, lo] = r.read(1)
        assert dlazdice[la, lo].shape == (1200, 1200)
for b in d["body"]:
    la = np.arange(b["lat"] - d["krokLat"] / 2, b["lat"] + d["krokLat"] / 2, 1 / 1200)
    lo = np.arange(b["lon"] - d["krokLon"] / 2, b["lon"] + d["krokLon"] / 2, 1 / 1200)
    v = np.concatenate([dlazdice[i, j][np.ix_(((i + 1 - la[np.floor(la) == i]) * 1200).astype(int).clip(0, 1199), ((lo[np.floor(lo) == j] - j) * 1200).astype(int).clip(0, 1199))].ravel()
                        for i in set(np.floor(la).astype(int)) for j in set(np.floor(lo).astype(int))])
    b["vyska"], b["vyskaMax"] = round(float(v.mean())), round(float(v.max()))
c.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")) + "\n")
print(min(b["vyska"] for b in d["body"]), max(b["vyskaMax"] for b in d["body"]), sum(b["vyskaMax"] > 2000 for b in d["body"]), "buniek nad 2000 m")
