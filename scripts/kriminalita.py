"""Prevedie mapy kriminality MV SR (PDF) a ročnú štatistiku (XML) na data/kriminalita.json.

pip install numpy pillow pyproj, treba aj pdftoppm a pdftotext (poppler)
python3 scripts/kriminalita.py
"""
import json
import re
import subprocess
import tempfile
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from pyproj import Transformer

ROK = 2025
ZDROJ = f"https://www.minv.sk/swift_data/source/policia/statistiky_{ROK}"
DRUHY = {"celkova": "CELKOVÁ", "majetkova": "MAJETKOVÁ", "nasilna": "NÁSILNÁ", "mravnostna": "MRAVNOSTNÁ", "ekonomicka": "EKONOMICKÁ"}
KRAJE = {"BL": "Bratislavský", "TT": "Trnavský", "TN": "Trenčiansky", "NR": "Nitriansky", "ZA": "Žilinský", "BB": "Banskobystrický", "PO": "Prešovský", "KE": "Košický", "SR": "Slovensko"}
# Policajné okresy zložené z viacerých okresov, podľa hrubých hraníc na mape. Prvý dáva názov.
SPOJENE = ["Žilina,Bytča", "Čadca,Kysucké Nové Mesto", "Považská Bystrica,Púchov", "Trenčín,Ilava", "Nové Mesto nad Váhom,Myjava", "Trnava,Piešťany,Hlohovec", "Nitra,Zlaté Moravce",
           "Dolný Kubín,Námestovo,Tvrdošín", "Martin,Turčianske Teplice", "Žiar nad Hronom,Žarnovica,Banská Štiavnica", "Zvolen,Detva,Krupina", "Lučenec,Poltár", "Poprad,Levoča",
           "Spišská Nová Ves,Gelnica", "Michalovce,Sobrance", "Humenné,Medzilaborce,Snina", "Svidník,Stropkov", "Prešov,Sabinov", "Košice I,Košice II,Košice III,Košice IV"]
DPI = 140


def stiahni(url, ciel):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=60) as r:
        ciel.write_bytes(r.read())


def statistika(xml):
    n = "{urn:schemas-microsoft-com:office:spreadsheet}"
    vysledok = {d: {} for d in DRUHY}
    for harok in ET.parse(xml).getroot().findall(n + "Worksheet"):
        kraj = KRAJE.get(harok.get(n + "Name"))
        for r in harok.iter(n + "Row"):
            b = [(d.text or "").strip() if (d := c.find(n + "Data")) is not None else "" for c in r.findall(n + "Cell")]
            for d, t in DRUHY.items():
                if kraj and b and re.sub(r"\s+", " ", b[0]) == f"{t} KRIMINALITA":
                    vysledok[d][kraj] = [int(b[1]), int(b[2])]
    return vysledok


def triedy(pdf, okresy, xy):
    """Rozpätia z legendy a trieda každého okresu podľa prevažujúcej farby."""
    subprocess.run(["pdftoppm", "-r", str(DPI), "-png", "-singlefile", pdf, pdf.with_suffix("")], check=True)
    im = Image.open(pdf.with_suffix(".png")).convert("RGB")
    a = np.array(im).astype(int)
    vyska, sirka, _ = a.shape
    text = subprocess.run(["pdftotext", "-bbox", pdf, "-"], check=True, capture_output=True, text=True).stdout
    slova = [(*map(float, m[:4]), m[4]) for m in re.findall(r'xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]+)<', text)]
    legenda = {}
    for x, y, _, y2, s in slova:
        if x > 1000 and y > 640 and s.isdigit():
            legenda.setdefault(round((y + y2) / 2 / 6), []).append((x, int(s), (y + y2) / 2))
    rozpatia = []
    for r in sorted((sorted(v) for v in legenda.values()), key=lambda v: v[0][2]):
        assert len(r) == 2, r
        x, y = int((r[0][0] - 14) * DPI / 72), int(r[0][2] * DPI / 72)
        rozpatia.append((r[0][1], r[1][1], tuple(a[y, x])))
    # Mapa je v UTM 34, umiestni sa podľa zelenej hranice Slovenska.
    zelena = (a[..., 1] > 200) & (a[..., 0] < 120) & (a[..., 2] < 60)
    ys, xs = np.where(zelena)
    v = np.vstack(xy)
    mx, my = (np.ptp(xs) - 5) / np.ptp(v[:, 0]), (np.ptp(ys) - 5) / np.ptp(v[:, 1])
    assert abs(mx / my - 1) < 0.01, "mapa má iné zobrazenie"
    farby = np.array([f for *_, f in rozpatia])
    vysledok = {}
    for f, p in zip(okresy, xy):
        maska = Image.new("L", (sirka, vyska))
        ImageDraw.Draw(maska).polygon([(xs.min() + 2.5 + (x - v[:, 0].min()) * mx, ys.max() - 2.5 - (y - v[:, 1].min()) * my) for x, y in p], fill=1)
        body = a[np.array(maska) == 1]
        zhoda = (np.abs(body[:, None] - farby[None]).max(2) <= 2).sum(0)
        i = int(zhoda.argmax())
        assert zhoda[i] > 0.6 * zhoda.sum(), (f["properties"]["nazov"], zhoda)
        vysledok[f["properties"]["nazov"]] = i
    return rozpatia, vysledok


def main():
    okresy = json.loads(Path("data/okresy.geojson").read_text())["features"]
    tr = Transformer.from_crs(4326, 32634, always_xy=True)
    xy = [np.column_stack(tr.transform(*np.array(f["geometry"]["coordinates"][0]).T)) for f in okresy]
    ids = {f["properties"]["nazov"]: f["properties"]["id"] for f in okresy}
    skupiny = [s.split(",") for s in SPOJENE]
    skupiny += [[n] for n in ids if not any(n in s for s in skupiny)]
    vystup = {}
    with tempfile.TemporaryDirectory() as t:
        t = Path(t)
        stiahni(f"{ZDROJ}/12_december/1statistika_podla_druhu_kriminality_1_31.12.{ROK}.xml", t / "s.xml")
        for d, kraje in statistika(t / "s.xml").items():
            stiahni(f"{ZDROJ}/mapy_kriminality/4_q/okresy_{d}_kriminalita_4_stvrtrok_{ROK}_a3.pdf", t / f"{d}.pdf")
            rozpatia, trieda = triedy(t / f"{d}.pdf", okresy, xy)
            for s in skupiny:
                assert len({trieda[n] for n in s}) == 1, (d, s, [trieda[n] for n in s])
            # Presný počet v kraji má ležať medzi súčtom dolných a horných hraníc jeho policajných okresov. Tolerancia: časť činov v kraji nemusí mať okres.
            for i, kraj in enumerate(list(KRAJE.values())[:8], 1):
                r = [rozpatia[trieda[s[0]]] for s in skupiny if ids[s[0]] // 100 == i]
                dolna, horna, pocet = sum(x[0] for x in r), sum(x[1] for x in r), kraje[kraj][0]
                if not dolna <= pocet <= horna:
                    print(f"  pozor, {d}, {kraj}: {pocet} mimo {dolna} – {horna}")
                assert dolna * 0.95 <= pocet <= horna * 1.05, (d, kraj)
            vystup[d] = {"spolu": kraje["Slovensko"], "kraje": {k: v[0] for k, v in kraje.items() if k != "Slovensko"},
                         "kategorie": [["#%02x%02x%02x" % f, f"{a} – {b}"] for a, b, f in rozpatia],
                         "okresy": {ids[n]: [trieda[n], s[0] if not n.startswith("Košice I") else "Košice"] for s in skupiny for n in s}}
            print(d, len(rozpatia), kraje["Slovensko"])
    Path("data/kriminalita.json").write_text(json.dumps(vystup, ensure_ascii=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
