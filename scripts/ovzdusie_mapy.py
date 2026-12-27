"""Vytvorí data/ovzdusie-mapy/*.png a .json: odhad ročných koncentrácií v roku 2025 v kroku približne 0,7 km.

Model CAMS (Copernicus, asi 10 km) sa regresiou spojí so zastavanosťou a nadmorskou výškou a vyrovná podľa staníc.
Pre každú látku sa z viacerých postupov vyberie ten s najmenšou chybou pri vynechávaní staníc (leave-one-out).
Ak ani ten výrazne neprekoná obyčajný priemer staníc (SO2, CO), použije sa samotný CAMS a látka má spresnene = false.
Vstupy: PRIECINOK/cams/*.npy (výrez [222:245, 416:480], bloky po 193 h z úložiska Open-Meteo), zast.npy (ESA WorldCover, 0,001°), dem.npy (Copernicus DEM, 0,005°)
python3 scripts/ovzdusie_mapy.py PRIECINOK
"""
import datetime as dt
import itertools
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates, uniform_filter

P = Path(sys.argv[1])
CAMS_SEVER, CAMS_LON = 71.95 - 222 * 0.1, -24.95 + 416 * 0.1  # sieť CAMS ide od severu na juh
Z0, V0, J0, S0, KROK = 16.8, 22.65, 47.7, 49.65, 0.01
merc = lambda la: np.degrees(np.log(np.tan(np.pi / 4 + np.radians(la) / 2)))
imerc = lambda y: np.degrees(2 * np.arctan(np.exp(np.radians(y))) - np.pi / 2)
n = round((merc(S0) - merc(J0)) / KROK)
LON = Z0 + (np.arange(585) + 0.5) * KROK
LAT = imerc(merc(S0) - (np.arange(n) + 0.5) * (merc(S0) - merc(J0)) / n)
LO, LA = np.meshgrid(LON, LAT)

zast = np.load(P / "zast.npy").astype(np.float32)
z1, z5 = gaussian_filter(zast, (4, 6)), gaussian_filter(zast, (20, 30))
dem = np.load(P / "dem.npy")
dem1 = uniform_filter(dem, (2, 3))
bod = lambda a, la, lo, sev, zap, k: map_coordinates(a, [(sev - np.asarray(la)) / k - 0.5, (np.asarray(lo) - zap) / k - 0.5], order=1, mode="nearest")


def cams(v, osem=False):
    c = sorted(P.glob(f"cams/{v}_*.npy"), key=lambda x: int(x.stem.split("_")[-1]))
    a = np.concatenate([np.load(x) for x in c], axis=2)
    od = dt.datetime(1970, 1, 1) + dt.timedelta(hours=193 * int(c[0].stem.split("_")[-1]))
    i = int((dt.datetime(2025, 1, 1) - od).total_seconds() // 3600)
    a = a[:, :, i:i + 8760]
    assert a.shape[2] == 8760 and np.isfinite(a).mean() > 0.98, (v, a.shape, np.isfinite(a).mean())
    if not osem:
        return np.nanmean(a, axis=2)
    s = np.lib.stride_tricks.sliding_window_view(np.nan_to_num(a, nan=np.nanmean(a)), 8, axis=2).mean(-1)
    s = np.concatenate([np.repeat(s[:, :, :1], 7, axis=2), s], axis=2)
    return s.reshape(*s.shape[:2], 365, 24).max(-1).mean(-1)


cb = lambda a, la, lo: map_coordinates(a, [(CAMS_SEVER - np.asarray(la)) / 0.1, (np.asarray(lo) - CAMS_LON) / 0.1], order=1, mode="nearest")
stanice = json.loads(Path("data/ovzdusie.json").read_text())["stanice"]
okresy = json.loads(Path("data/okresy.geojson").read_text())["features"]
maska = Image.new("L", (585, n))
for f in okresy:
    ImageDraw.Draw(maska).polygon([((x - Z0) / KROK, (merc(S0) - merc(y)) / (merc(S0) - merc(J0)) * n) for x, y in f["geometry"]["coordinates"][0]], fill=1, outline=1)
maska = np.asarray(maska).astype(bool)

ZDROJE = {"pm10": lambda: cams("pm10"), "pm25": lambda: cams("pm2_5"), "o3": lambda: cams("ozone", True), "no2": lambda: cams("nitrogen_dioxide"),
          "nox": lambda: cams("nitrogen_dioxide") + cams("nitrogen_monoxide") * 46 / 30, "so2": lambda: cams("sulphur_dioxide"), "co": lambda: cams("carbon_monoxide")}
ven = Path("data/ovzdusie-mapy")
ven.mkdir(exist_ok=True)
meta = {}
for latka, nacitaj in ZDROJE.items():
    c = nacitaj()
    vsetky = [s for s in stanice if "2025" in s["rocne"].get(latka, {})]
    # Dopravné a priemyselné stanice zachytávajú miesto pri ceste, nie okolie; do vyrovnania idú len pozaďové, ak ich je dosť.
    poz = [s for s in vsetky if s["typ"] == "B"]
    st = poz if len(poz) >= 10 else vsetky
    la, lo = np.array([s["lat"] for s in st]), np.array([s["lon"] for s in st])
    y = np.array([s["rocne"][latka]["2025"] for s in st])
    pr = lambda la, lo: {"cams": cb(c, la, lo), "z1": bod(z1, la, lo, 51, 15, 0.001) * 10, "z5": np.sqrt(bod(z5, la, lo, 51, 15, 0.001)) * 10, "vys": bod(dem1, la, lo, 50, 16, 0.005) / 1000}
    Xs, Xg = pr(la, lo), pr(LA.ravel(), LO.ravel())

    def odhad(kto, idw, tr, ciel):
        A = np.column_stack([np.ones(tr.sum())] + [Xs[k][tr] for k in kto])
        sd = A[:, 1:].std(0) if kto else np.array([])
        pen = np.diag(np.r_[0, 0.1 * tr.sum() * sd**2])  # mierne stlmenie koeficientov pri malom počte staníc
        b = np.linalg.solve(A.T @ A + pen, A.T @ y[tr])
        x, (cla, clo) = ciel
        v = b[0] + np.zeros(len(cla)) + sum(b[i + 1] * x[k] for i, k in enumerate(kto))
        if idw:
            r = y[tr] - A @ b
            d2 = ((np.asarray(cla)[:, None] - la[tr]) * 111) ** 2 + ((np.asarray(clo)[:, None] - lo[tr]) * 73) ** 2
            w = 1 / (d2 + 15**2)
            v = v + (w @ r) / (w.sum(1) + 1 / 40**2)  # ďaleko od staníc oprava slabne k nule
        return v, b

    vysl = []
    for m in range(0, 4):
        for kto in itertools.combinations(("cams", "z1", "z5", "vys"), m):
            if {"z1", "z5"} <= set(kto) or len(y) < 5 * m:
                continue
            for idw in (False, True):
                e = []
                for i in range(len(y)):
                    tr = np.arange(len(y)) != i
                    e.append(odhad(kto, idw, tr, ({k: Xs[k][i:i + 1] for k in Xs}, (la[i:i + 1], lo[i:i + 1])))[0][0] - y[i])
                vysl.append((float(np.sqrt(np.mean(np.square(e)))), kto, idw))
    vysl.sort(key=lambda t: t[0])
    # Pri takmer rovnakej presnosti (do 5 %) má prednosť postup s modelom CAMS, dáva regionálny obraz aj mimo staníc.
    vsetko = np.ones(len(y), bool)
    s_cams = [x for x in vysl if "cams" in x[1] and x[0] <= 1.05 * vysl[0][0] and odhad(x[1], x[2], vsetko, (Xs, (la, lo)))[1][1] > 0]
    rmse, kto, idw = (s_cams or vysl)[0]
    spresnene = rmse**2 < 0.9 * y.var() and len(poz) >= 10  # CO merajú hlavne dopravné stanice, okolie z nich určiť nemožno
    if spresnene:
        v, b = odhad(kto, idw, np.ones(len(y), bool), (Xg, (LA.ravel(), LO.ravel())))
    else:  # stanice polohu neurčujú lepšie než priemer: samotný model CAMS prispôsobený priemernej úrovni staníc
        k = y.mean() / Xs["cams"].mean()
        v, b, kto, idw = Xg["cams"] * k, [k], ("iba cams",), False
        rmse = float(np.sqrt(np.mean([(Xs["cams"][i] * np.delete(y, i).mean() / np.delete(Xs["cams"], i).mean() - y[i]) ** 2 for i in range(len(y))])))
    v = v.reshape(LA.shape)
    if spresnene:
        v = np.clip(v, y.min() * 0.6, y.max() * 1.15)
    vm = v[maska]
    r2 = 1 - rmse**2 / y.var()
    surova = float(np.sqrt(np.mean((Xs["cams"] - y) ** 2)))
    print(f"{latka:5} n={len(y)}/{len(vsetky)} RMSE={rmse:.2f} R2={r2:.2f} (CAMS sám {surova:.2f}, konštanta {y.std():.2f}) {kto} idw={idw} b={np.round(b, 2)} mapa {vm.min():.1f}-{np.median(vm):.1f}-{vm.max():.1f} stanice {y.min()}-{y.max()}")
    lo_v, hi_v = float(vm.min()), float(vm.max())
    krok = (hi_v - lo_v) / 254
    px = np.where(maska, 1 + np.round((v - lo_v) / krok), 0).astype(np.uint8)
    Image.fromarray(px, "L").save(ven / f"{latka}.png", optimize=True)
    meta[latka] = {"min": round(lo_v, 4), "krok": round(krok, 6), "chyba": round(rmse, 1), "r2": round(r2, 2), "stanic": len(y), "spresnene": bool(spresnene)}
(ven / "mapy.json").write_text(json.dumps({"zdroj": "Vlastný odhad z modelu CAMS (Copernicus Atmosphere Monitoring Service), meraní SHMÚ/EEA, ESA WorldCover 2021 a Copernicus DEM", "rok": 2025,
    "hranice": [[J0, Z0], [S0, V0]], "latky": meta}, ensure_ascii=False) + "\n")
