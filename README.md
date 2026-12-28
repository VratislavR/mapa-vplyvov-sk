# Mapa vonkajších vplyvov – Slovensko

Interaktívna mapa pre elektrotechnikov, projektantov a revíznych technikov. Pomáha určiť vonkajšie vplyvy podľa STN 33 2000-5-51 a pripraviť protokol v PDF priamo z mobilu alebo počítača.

![Odhad ročnej výroby solárnej elektrárne na Slovensku](docs/nahlad.png)

## Čo aplikácia vie

- **Mapa:** teplotné extrémy, vietor, sneh, búrkové dni, slnečné žiarenie, kvalita ovzdušia, sucho, radón, geológia, podzemná voda a povodne
- **Elektrizačná sústava:** vedenia, rozvodne, elektrárne, dátové centrá, cezhraničné toky a výroba, zapínajú sa nad ľubovoľnou vrstvou
- **Kvalita ovzdušia:** súvislé mapy PM10, PM2,5, O₃, NO₂, NOₓ, SO₂ a CO, stanice podľa rokov a mesiacov, graf vývoja a predpoveď na 48 hodín
- **Zloženie podzemnej vody:** 34 máp (tvrdosť, mineralizácia, pH, agresívny CO₂, sírany, chloridy, kovy a ďalšie) a rozbor najbližšej zo 16 359 vzoriek vrátane vodivosti
- **Poruchy siete:** neplánované výpadky podľa distribučiek a miesta, ktoré označili za najporuchovejšie
- **Kriminalita:** počet trestných činov v policajných okresoch za rok 2025, celkom a podľa štyroch druhov
- **Legenda:** priamo v mape pri každej vrstve, dá sa zbaliť
- **Cenová mapa €/m²:** z ponúk projektu mapa-nehnutelnosti, zatiaľ len s ukážkovými údajmi
- **Ceny bývania:** priemerná ponuková cena a medziročná zmena podľa krajov (NBS)
- **Poloha:** zameranie cez GPS alebo výber miesta v mape
- **Protokol:** sprievodca vplyvmi AA až CB, východiskové sady a export do PDF
- **Lehota revízie:** najkratšia lehota podľa určených tried
- **Solárna elektráreň:** odhad ročnej a mesačnej výroby podľa výkonu, sklonu a orientácie

![Elektrizačná sústava nad mapou najnižších teplôt](docs/nahlad-siet.png)

![Kvalita ovzdušia, PM10 v roku 2025](docs/nahlad-ovzdusie.png)

![Sprievodca protokolom na mobile](docs/nahlad-mobil.png)

> Údaje sú orientačné. Nenahrádzajú platné normy, meranie, obhliadku ani rozhodnutie odbornej komisie.

Čisté HTML, CSS a JavaScript. Knižnice Leaflet a pdfmake sú priamo v repozitári, netreba nič inštalovať ani zostavovať.

## Zverejnenie

Postup krok za krokom a texty pre stránku repozitára sú v [docs/GITHUB.md](docs/GITHUB.md).

## Lokálne spustenie

```bash
npm start
```

Mapa beží na http://localhost:8000. Testy spustí `npm test` (Node.js 22 a novší).

## Databáza

GitHub Pages nevie spustiť databázový server, údaje sú preto súbory v priečinku `data/`. Všetky sú vyplnené.

| Súbor | Obsah | Zdroj a licencia | Skript |
|---|---|---|---|
| `pv-grid.json` | mesačná výroba 1 kWp v 1631 bunkách, nadmorská výška, vplyv sklonu a orientácie | Solargis, CC BY-SA 4.0; Copernicus DEM | `solargis.py`, `vyska.py` |
| `solargis-okresy.json` | slnečné žiarenie a priemerná teplota okresov | Solargis, CC BY-SA 4.0 | `solargis.py` |
| `era5-okresy.json` | extrémy teploty, nárazy vetra, maximum žiarenia, 1992 – 2021 | ERA5, CC BY 4.0 | `era5.py` |
| `stanice.json` | 101 klimatických staníc, júl 2025 – september 2026 | SHMÚ opendata, CC BY 4.0 | `stanice.py` |
| `ovzdusie.json`, `ovzdusie-mesiace.json` | ročné hodnoty 2017 – 2025 a mesačné 2017 – 2026 na 52 staniciach, 8 látok | EEA (merania SHMÚ), CC BY 4.0 | `ovzdusie.py` |
| `ovzdusie-mapy/` | súvislé mapy roka 2025, 7 látok | vlastný odhad: CAMS, EEA, ESA WorldCover, Copernicus DEM | `ovzdusie_mapy.py` |
| `shmu-okresy.json` | búrkové dni, priemerný vietor | prepočet máp SHMÚ, **súhlas treba vybaviť** | `shmu_mapy.py` |
| `voda/` | 34 máp, legendy a rozbory 16 359 vzoriek podzemnej vody | Geochemický atlas SR, © ŠGÚDŠ, označenie je povinné | `voda.py` |
| `kriminalita.json` | rozpätia počtu trestných činov v okresoch, presné počty v krajoch, 2025 | Ministerstvo vnútra SR, **podmienky použitia overiť** | `kriminalita.py` |
| `poruchy.json` | SAIDI a SAIFI distribučiek 2020 – 2025, najporuchovejšie miesta | ÚRSO, vyjadrenia distribučiek pre tnlive.sk | prepísané ručne |
| `okresy.geojson` | hranice 79 okresov | ZBGIS | |
| `rucne.csv` | vaše opravy a základná rýchlosť vetra | vypĺňate v Exceli | |

Ceny bývania a údaje o sieti sa čítajú naživo z projektov [mapa-nehnutelnosti](https://github.com/VratislavR/mapa-nehnutelnosti) a [sk-energy-map](https://github.com/VratislavR/sk-energy-map), kde sa aj aktualizujú. Adresy sú v `js/projekty.js`. Ak niektorý z nich premenujete alebo skryjete, príslušné vrstvy prestanú fungovať.

Radón, geológia, podzemná voda, povodne a sucho sa načítavajú naživo zo serverov ŠGÚDŠ, SVP a Copernicus. Podrobnosti a stav každého zdroja: [docs/ZDROJE.md](docs/ZDROJE.md). Ďalšie kroky: [docs/PLAN.md](docs/PLAN.md).

## Protokol a PDF

1. **Použiť moju polohu** zameria telefón alebo počítač. Funguje len cez https alebo na localhoste a používateľ musí prístup povoliť. Miesto možno vybrať aj kliknutím.
2. **Vytvoriť protokol (PDF)** spustí sprievodcu: východisková sada, potom jeden krok na každý vplyv AA až CB. Možno označiť aj viac tried naraz.
3. **Súhrn** ukáže neurčené vplyvy a najkratšiu lehotu revízie. Neúplný protokol sa v PDF označí ako návrh.

PDF vzniká priamo v prehliadači a údaje protokolu sa nikam neodosielajú. Tlačidlo **Predpoveď ovzdušia** odošle polohu zaokrúhlenú na 0,1° službe Open-Meteo, ktorá je bezplatná len na nekomerčné použitie. Rozpracovaný protokol ostáva uložený v prehliadači. Mapové servery však dostávajú požiadavky na zobrazený výrez a súradnice sú aj v adrese stránky, takže ich prezradí skopírovaný odkaz.

## Úprava

- triedy, opisy, lehoty a východiskové sady: `js/katalog.js`
- vzhľad PDF: `js/pdf.js`

- nová vrstva: jeden záznam v `js/layers.js`
- vrstvy elektrizačnej sústavy: `js/energia.js`
- hranice tried: `js/classify.js`
- výpočet výroby: `js/solar.js`
