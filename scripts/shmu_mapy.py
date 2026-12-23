"""Prevedie obrázkové mapy SHMÚ (stránka 1064) na okresné priemery: data/shmu-okresy.json.

pip install numpy pillow pyproj
python3 scripts/shmu_mapy.py PRIECINOK   # priečinok so stiahnutými 1064_*.jpg
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from pyproj import Transformer

# pole: (súbor, y stredu legendy, x stredy políčok, hodnoty z legendy)
MAPY = {
    "burkoveDni": ("3_burky.jpg", 838, [1047, 1100, 1153, 1206, 1260], [20, 25, 30, 35, 40]),
    "vietorPriemer": ("8_rychlost_vetra.jpg", 845, [1046, 1099, 1152, 1205, 1259, 1312, 1365], [1, 2, 3, 4, 5, 6, 7]),
    "tPriemer": ("1_teplota_vzduchu.jpg", 888, [763, 816, 869, 923, 976, 1029, 1082, 1136, 1189, 1242, 1295, 1348, 1402, 1455], list(range(-2, 12))),
}
# Mestá na mape SHMÚ (pixel) a ich zemepisná poloha na kontrolu umiestnenia.
MESTA = {"Žilina": (574, 315, 18.740, 49.223), "Trenčín": (384, 426, 18.044, 48.894), "Trnava": (248, 621, 17.588, 48.377),
         "Nitra": (379, 655, 18.087, 48.308), "Banská Bystrica": (663, 512, 19.146, 48.736), "Prešov": (1213, 439, 21.239, 48.998),
         "Košice": (1212, 548, 21.258, 48.720)}


def main(priecinok):
    okresy = json.loads(Path("data/okresy.geojson").read_text())["features"]
    tr = Transformer.from_crs(4326, 5514, always_xy=True)
    xy = [np.column_stack(tr.transform(*np.array(f["geometry"]["coordinates"][0]).T)) for f in okresy]
    vsetky = np.vstack(xy)

    # Umiestnenie: krajné body obrysu Slovenska v obrázku voči krajným bodom okresov.
    img = {k: np.asarray(Image.open(priecinok / f"1064_{v[0]}").convert("RGB")).astype(int) for k, v in MAPY.items()}
    b = img["burkoveDni"]
    uzemie = (b.max(2) - b.min(2) > 35) & (b.max(2) > 120)
    uzemie[:165] = uzemie[:, 1570:] = uzemie[900:] = False
    uzemie[:260, 1290:] = uzemie[760:, 700:] = False
    ys, xs = np.nonzero(uzemie)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    (mx0, my0), (mx1, my1) = vsetky.min(0), vsetky.max(0)

    def pix(p):
        p = np.atleast_2d(p)
        return np.column_stack([x0 + (p[:, 0] - mx0) / (mx1 - mx0) * (x1 - x0), y1 - (p[:, 1] - my0) / (my1 - my0) * (y1 - y0)])

    for m, (px, py, lon, lat) in MESTA.items():
        print(f"{m}: odchýlka {np.hypot(*(pix(tr.transform(lon, lat))[0] - (px, py))):.0f} px")

    vysledok = {str(f["properties"]["id"]): {} for f in okresy}
    for pole, (_, ly, lx, hodnoty) in MAPY.items():
        a = img[pole]
        farby = np.array([np.median(a[ly - 3:ly + 4, x - 5:x + 6].reshape(-1, 3), 0) for x in lx])
        vzd = np.linalg.norm(a[:, :, None, :] - farby, axis=3)
        trieda, platne = vzd.argmin(2), vzd.min(2) < 18  # rieky, popisy a obrys sa vynechajú
        for f, p in zip(okresy, xy):
            maska = Image.new("1", (a.shape[1], a.shape[0]))
            ImageDraw.Draw(maska).polygon([tuple(q) for q in pix(p)], fill=1)
            vyber = np.asarray(maska) & platne
            if vyber.sum() < 20:  # okres zakrytý popisom: 50 najbližších čitateľných bodov
                yy, xx = np.nonzero(platne & uzemie)
                cx, cy = pix(p).mean(0)
                naj = np.argsort((xx - cx) ** 2 + (yy - cy) ** 2)[:50]
                vyber = (yy[naj], xx[naj])
                print(f"{pole}: {f['properties']['nazov']} doplnený z okolia")
            v = np.array(hodnoty)[trieda[vyber]]
            vysledok[str(f["properties"]["id"])][pole] = round(float(v.mean()), 1)
    Path("data/shmu-okresy.json").write_text(json.dumps(
        {"zdroj": "SHMÚ, Klimatické pomery SR, vlastný prepočet na okresy", "okresy": vysledok}, ensure_ascii=False) + "\n")


main(Path(sys.argv[1]))
