"""Prevedie voľné GIS údaje Solargis / Global Solar Atlas na data/pv-grid.json a data/solargis-okresy.json.

Súbor: https://solargis.com/sk/resources/free-maps-and-gis-data?locality=slovakia
       -> GIS data, YearlyMonthlyTotals, GeoTIFF
pip install numpy pillow tifffile imagecodecs
python3 scripts/solargis.py PRIECINOK   # rozbalený priečinok s PVOUT.tif
"""
import json
import sys
from pathlib import Path

import numpy as np
import tifffile
from PIL import Image, ImageDraw

P = Path(sys.argv[1])
KROK_LAT, KROK_LON = 0.05, 0.075
ZDROJ = "Solargis, Global Solar Atlas 2.0, 1994 – 2018, CC BY-SA 4.0"


def tif(meno):
    strana = tifffile.TiffFile(P / meno).pages[0]
    a = strana.asarray().astype(float)
    a[(np.abs(a) < 1e-30) | (a < -900) | (a > 1e5)] = np.nan
    t = {x.name: x.value for x in strana.tags.values()}
    return a, t["ModelTiepointTag"][3], t["ModelTiepointTag"][4], t["ModelPixelScaleTag"][0]


def polygon(rastr, kruhy):
    a, x0, y0, d = rastr
    m = Image.new("1", (a.shape[1], a.shape[0]))
    ImageDraw.Draw(m).polygon([((x - x0) / d, (y0 - y) / d) for x, y in kruhy[0]], fill=1)
    return a[np.asarray(m)]


def koeficienty(ghi_rok, dif_rok, pvout_mes, opta, sklony, azimuty, lat=48.7):
    """Mesačné pomery výroby voči optimálnemu sklonu na juh.

    Hodinový priebeh priemerného dňa (Collares-Pereira a Rabl; Liu a Jordan), izotropná obloha, albedo 0,2.
    Mesačné žiarenie sa odvodí z mesačnej výroby, podiel difúzneho z Erbsovho vzťahu.
    """
    dni = np.array([31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])
    stred = np.array([17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344])
    fi, dek = np.radians(lat), np.radians(23.45 * np.sin(np.radians(360 * (284 + stred) / 365)))
    w = np.radians(np.arange(-179, 180, 2) / 2 * 1.0)[None, :] * 2  # celý deň po 8 minútach
    ws = np.arccos(-np.tan(fi) * np.tan(dek))[:, None]
    dek = dek[:, None]
    cz = np.sin(fi) * np.sin(dek) + np.cos(fi) * np.cos(dek) * np.cos(w)
    h0 = 1361 * (1 + 0.033 * np.cos(np.radians(360 * stred / 365))) * 24 / np.pi / 1000 * (
        np.cos(fi) * np.cos(dek[:, 0]) * np.sin(ws[:, 0]) + ws[:, 0] * np.sin(fi) * np.sin(dek[:, 0]))
    rd = np.where(np.abs(w) < ws, np.cos(w) - np.cos(ws), 0)
    rd = rd / rd.sum(1, keepdims=True)
    rt = rd * (0.409 + 0.5016 * np.sin(ws - np.radians(60)) + (0.6609 - 0.4767 * np.sin(ws - np.radians(60))) * np.cos(w))
    rt = rt / rt.sum(1, keepdims=True)

    def plocha(kt, sklon, azimut):
        b, g = np.radians(sklon), np.radians(azimut)
        fd = np.clip(np.where(ws[:, 0] < np.radians(81.4), 1.391 - 3.560 * kt + 4.189 * kt**2 - 2.137 * kt**3,
                              1.311 - 3.022 * kt + 3.427 * kt**2 - 1.821 * kt**3), 0.1, 1)
        h = kt * h0
        dif = (fd * h)[:, None] * rd
        priame = np.clip(h[:, None] * rt - dif, 0, None)
        ct = (np.sin(dek) * np.sin(fi) * np.cos(b) - np.sin(dek) * np.cos(fi) * np.sin(b) * np.cos(g)
              + np.cos(dek) * np.cos(fi) * np.cos(b) * np.cos(w) + np.cos(dek) * np.sin(fi) * np.sin(b) * np.cos(g) * np.cos(w)
              + np.cos(dek) * np.sin(b) * np.sin(g) * np.sin(w))
        # východ slnka: pomer cos sa pri nízkom slnku obmedzí
        poa = priame * np.clip(ct, 0, None) / np.maximum(cz, 0.05) + dif * (1 + np.cos(b)) / 2 + h[:, None] * rt * 0.2 * (1 - np.cos(b)) / 2
        return poa.sum(1), h, fd * h

    # Účinnosť sústavy klesá s teplotou; tvar cez rok je odhad, úroveň sa nastaví podľa ročného GHI.
    pr = 1 - 0.05 * np.cos(np.radians(30 * (np.arange(12) - 6.5)))
    lo, hi = 0.5, 1.2
    for _ in range(40):
        uroven = (lo + hi) / 2
        ciel = pvout_mes / dni / (pr * uroven)
        a, c = np.full(12, 0.05), np.full(12, 0.8)
        for _ in range(40):
            s = (a + c) / 2
            m = plocha(s, opta, 0)[0] < ciel
            a, c = np.where(m, s, a), np.where(m, c, s)
        ghi = (plocha(s, 0, 0)[1] * dni).sum()
        lo, hi = (uroven, hi) if ghi > ghi_rok else (lo, uroven)
    dif = (plocha(s, 0, 0)[2] * dni).sum()
    print(f"Kontrola: GHI {ghi:.0f} (Solargis {ghi_rok:.0f}), difúzne {dif:.0f} (Solargis {dif_rok:.0f}) kWh/m²")
    ref = plocha(s, opta, 0)[0]
    vysl = [[[round(float(x), 4) for x in plocha(s, sk, az)[0] / ref] for az in azimuty] for sk in sklony]
    rocne = {(sk, az): float(((plocha(s, sk, az)[0] / ref) * pvout_mes).sum() / pvout_mes.sum()) for sk in sklony for az in azimuty}
    print("Ročne voči optimu:", {k: round(v, 2) for k, v in rocne.items() if k[1] in (0, 90, 180) and k[0] in (0, 37, 90)})
    return vysl


okresy = json.loads(Path("data/okresy.geojson").read_text())["features"]
mesiace = [tif(f"monthly/PVOUT_{m:02d}.tif") for m in range(1, 13)]
ghi, dif, teplota, opta, rok = (tif(f"{n}.tif") for n in ("GHI", "DIF", "TEMP", "OPTA", "PVOUT"))

# Mriežka: priemer bodov rastra v bunke, len vnútri Slovenska.
_, x0, y0, d = mesiace[0]
uzemie = Image.new("1", (mesiace[0][0].shape[1], mesiace[0][0].shape[0]))
for f in okresy:
    ImageDraw.Draw(uzemie).polygon([((x - x0) / d, (y0 - y) / d) for x, y in f["geometry"]["coordinates"][0]], fill=1)
uzemie = np.asarray(uzemie)
body = []
for lat in np.arange(47.7, 49.7, KROK_LAT):
    for lon in np.arange(16.8, 22.65, KROK_LON):
        r = slice(round((y0 - lat - KROK_LAT / 2) / d), round((y0 - lat + KROK_LAT / 2) / d))
        s = slice(round((lon - KROK_LON / 2 - x0) / d), round((lon + KROK_LON / 2 - x0) / d))
        m = uzemie[r, s]
        if m.mean() >= 0.4:
            hodn = [float(np.nanmean(a[r, s][m])) for a, *_ in mesiace]
            assert np.isfinite(hodn).all()
            body.append({"lat": round(float(lat), 3), "lon": round(float(lon), 3), "mesiace": [round(h, 1) for h in hodn]})

vyrez = lambda rast: np.concatenate([polygon(rast, f["geometry"]["coordinates"]) for f in okresy])
sklon = int(np.nanmedian(vyrez(opta)))
sklony, azimuty = [0, 10, 20, sklon, 50, 70, 90], [-180, -135, -90, -45, 0, 45, 90, 135, 180]
f = koeficienty(np.nanmean(vyrez(ghi)), np.nanmean(vyrez(dif)), np.array([np.nanmean(vyrez(m)) for m in mesiace]), sklon, sklony, azimuty)
Path("data/pv-grid.json").write_text(json.dumps({
    "zdroj": ZDROJ, "popis": f"optimálny sklon približne {sklon}°, juh", "refStraty": 9, "krokLat": KROK_LAT, "krokLon": KROK_LON, "body": body,
    "faktory": {"sklony": sklony, "azimuty": azimuty, "hodnoty": f}}, ensure_ascii=False, separators=(",", ":")) + "\n")
Path("data/solargis-okresy.json").write_text(json.dumps({"zdroj": ZDROJ, "okresy": {
    str(o["properties"]["id"]): {"tPriemer": round(float(np.nanmean(polygon(teplota, o["geometry"]["coordinates"]))), 1),
                                 "ghi": round(float(np.nanmean(polygon(ghi, o["geometry"]["coordinates"]))))} for o in okresy}}, ensure_ascii=False) + "\n")
rocne = [sum(b["mesiace"]) for b in body]
print(len(body), "bodov, PVOUT", round(min(rocne)), "až", round(max(rocne)), "| priemer rastra", round(float(np.nanmean(vyrez(rok)))), "mriežky", round(np.mean(rocne)))
