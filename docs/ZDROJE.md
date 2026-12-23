# Zdroje údajov

| Vrstva | Zdroj | Spôsob | Stav |
|---|---|---|---|
| Výroba FV | [PVGIS 5.3](https://re.jrc.ec.europa.eu/pvg_tools/en/) | predpočítané skriptom, API nepovoľuje volanie z prehliadača | pozri `data/pv-grid.json` |
| Extrémy teploty, žiarenie | PVGIS 5.3, hodinové rady | predpočítané skriptom | pozri `data/klima-okresy.json` |
| Radón | ŠGÚDŠ, služba `WebServices/RADON` | naživo | z prípravného prostredia nedostupné, overiť v prehliadači |
| Geológia 1 : 200 000 a 1 : 50 000 | ŠGÚDŠ, `WebServices/GM200`, `GM50` | naživo | z prípravného prostredia nedostupné, overiť v prehliadači |
| Podzemná voda | ŠGÚDŠ, `WebServices/UHPV` | naživo | z prípravného prostredia nedostupné, overiť v prehliadači |
| Povodne | SVP, `inspire/INSPIRE_MPO` | naživo | z prípravného prostredia nedostupné, overiť v prehliadači |
| Búrkové dni 1965 – 2010, vietor a teplota 1961 – 2010 | [SHMÚ, Klimatické pomery SR](https://www.shmu.sk/sk/?page=1064) | okresné priemery z obrázkových máp | hotové, © SHMÚ, súhlas na zverejnenie overiť |
| Izokeraunická mapa | [SEZ-KES](https://www.sez-kes.sk/aktuality/izokeraunicka-mapa-sr) | len odkaz, presnejšie hodnoty možno zapísať do stĺpca `burkoveDni` | nepoužité |
| Sucho | [SHMÚ](https://www.shmu.sk/sk/?page=1&id=monitoring_sucha) | ručne, stĺpec `sucho` (0–5) | prázdne |
| Základná rýchlosť vetra | STN EN 1991-1-4/NA, m/s | ručne, stĺpec `vietorZaklad` | prázdne |
| Veterná mapa | [ASB](https://www.asb.sk/zelena-obnova/schyluje-sa-k-obnoveniu-vystavby-veternych-elektrarni-na-slovensku/attachment/veterna-mapa-slovenska) | len odkaz | obrázok, nekopírovať bez súhlasu |
| Archív bleskov | [LightningMaps](https://www.lightningmaps.org/blitzortung/europe/index.php?bo_page=archive&lang=sk) | len odkaz | údaje nepreberať bez súhlasu |
| Hranice okresov | ZBGIS cez [drakh/slovakia-gps-data](https://github.com/drakh/slovakia-gps-data), zjednodušené | v repozitári | repozitár neuvádza licenciu, overiť pred zverejnením |
| Podklad | [OpenStreetMap](https://www.openstreetmap.org/copyright) | naživo | len pre bežnú návštevnosť |

## Podklady protokolu

- Lehoty revízií: dodaná Tabuľka 1 – Lehoty pravidelných revízií podľa vonkajších vplyvov. Ich zhodu s kódom stráži `tests/protokol.test.mjs`.
- Štruktúra protokolu a vzorové sady: M. Herman, *Určovanie vonkajších vplyvov prostredí podľa nových európskych noriem* (2001, podľa STN-P 33 2000-5-51).
- Opisy tried sú skrátené a čiastočne podľa IEC 60364-5-51. AT a AU sú z verejných protokolov, medze AU3 až AU9 chýbajú. Všetko porovnajte s platnou normou.
- AJ sa neposudzuje, v tabuľke je „pripravuje sa“. AP3 a AP4 sa v SR nevyskytujú.

## Ručné doplnenie

Otvorte `data/rucne.csv` v Exceli, vyplňte stĺpec a uložte ako **CSV UTF-8**. Vyplnená bunka má prednosť pred údajmi SHMÚ, prázdna nič nemení. Stĺpec `id` nemeňte.

## Obmedzenia

- Klimatické hodnoty platia pre jeden bod okresu. V horských okresoch sa údolie a hrebeň výrazne líšia.
- Legendy máp SHMÚ majú krok 5 dní a 1 m/s. Pri 22,5 až 27,5 búrkového dňa preto aplikácia ukáže „AQ1 / AQ2“.
- Bratislavu I zakrýva na mapách SHMÚ popis, jej hodnoty sú z najbližšieho okolia.
- Priemerný vietor neobsahuje nárazy, preto sa z neho trieda AS neurčuje.
- Izokeraunická mapa udáva búrkové dni, nie hustotu úderov Ng, ktorú používa STN EN 62305-2.
- Geologická mapa ukazuje podložie. Rezistivitu pôdy pre uzemnenie treba zmerať.
- Hranice okresov sú zjednodušené, pri hranici sa bod môže priradiť k susednému okresu.
- Koeficienty sklonu a orientácie sú priemerom troch miest.
- Podklad zadania cituje STN 33 2000-3 a STN-P-33 2000-5-51. Aplikácia používa triedy z STN 33 2000-5-51, porovnajte ich s platným vydaním.
