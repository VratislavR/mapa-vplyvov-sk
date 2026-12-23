# Mapa vonkajších vplyvov – Slovensko

Interaktívna mapa pre elektrotechnikov, projektantov a revíznych technikov. Pomáha určiť vonkajšie vplyvy podľa STN 33 2000-5-51 a pripraviť protokol v PDF priamo z mobilu alebo počítača.

![Mapa Slovenska s počtom búrkových dní podľa okresov](docs/nahlad.png)

## Čo aplikácia vie

- **Mapa:** búrkové dni, vietor a teplota podľa okresov, napojenie na mapy radónu, geológie, podzemnej vody a povodní
- **Poloha:** zameranie cez GPS alebo výber miesta v mape
- **Protokol:** sprievodca vplyvmi AA až CB, východiskové sady a export do PDF
- **Lehota revízie:** najkratšia lehota podľa určených tried
- **Solárna elektráreň:** odhad ročnej a mesačnej výroby po doplnení údajov PVGIS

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

## Údaje

| Súbor | Obsah | Ako vznikne |
|---|---|---|
| `data/pv-grid.json` | výroba 1 kWp v mriežke, koeficienty sklonu a orientácie | `npm run data:pv` |
| `data/klima-okresy.json` | extrémy teploty, žiarenie, výška | `npm run data:klima` |
| `data/shmu-okresy.json` | búrkové dni, priemerný vietor a teplota | hotové, prepočet máp SHMÚ (`scripts/shmu_mapy.py`) |
| `data/rucne.csv` | sucho, základná rýchlosť vetra, prípadné opravy | vyplníte v Exceli |
| `data/okresy.geojson` | hranice 79 okresov | hotové |

**Prvé naplnenie údajov PVGIS:** na GitHube otvorte **Actions → Údaje PVGIS → Run workflow**. Vygeneruje oba súbory, uloží ich do repozitára a mapu znova zverejní.

Radón, geológia, podzemná voda a povodne sa načítavajú naživo zo serverov ŠGÚDŠ a SVP. Podrobnosti a stav každého zdroja: [docs/ZDROJE.md](docs/ZDROJE.md). Ďalšie kroky: [docs/PLAN.md](docs/PLAN.md).

## Protokol a PDF

1. **Použiť moju polohu** zameria telefón alebo počítač. Funguje len cez https alebo na localhoste a používateľ musí prístup povoliť. Miesto možno vybrať aj kliknutím.
2. **Vytvoriť protokol (PDF)** spustí sprievodcu: východisková sada, potom jeden krok na každý vplyv AA až CB. Možno označiť aj viac tried naraz.
3. **Súhrn** ukáže neurčené vplyvy a najkratšiu lehotu revízie. Neúplný protokol sa v PDF označí ako návrh.

PDF vzniká priamo v prehliadači a údaje protokolu sa nikam neodosielajú. Rozpracovaný protokol ostáva uložený v prehliadači. Mapové servery však dostávajú požiadavky na zobrazený výrez a súradnice sú aj v adrese stránky, takže ich prezradí skopírovaný odkaz.

## Úprava

- triedy, opisy, lehoty a východiskové sady: `js/katalog.js`
- vzhľad PDF: `js/pdf.js`

- nová vrstva: jeden záznam v `js/layers.js`
- hranice tried: `js/classify.js`
- výpočet výroby: `js/solar.js`
