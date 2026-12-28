# Zdroje údajov

| Vrstva | Zdroj | Spôsob | Stav |
|---|---|---|---|
| Výroba FV, žiarenie, priemerná teplota | [Solargis, Global Solar Atlas 2.0](https://solargis.com/sk/resources/free-maps-and-gis-data?locality=slovakia), 1994 – 2018 | súbor | hotové |
| Extrémy teploty, nárazy, maximum žiarenia | ERA5 (Copernicus C3S / ECMWF), 1992 – 2021 | súbor | hotové, modelové hodnoty |
| Teplota a sneh na staniciach | [opendata.shmu.sk](https://opendata.shmu.sk/README.txt) | súbor | hotové, 15 mesiacov |
| Kvalita ovzdušia, stanice | [EEA](https://eeadmz1-downloads-webapp.azurewebsites.net/), hodinové merania SHMÚ | súbor | hotové, 2017 – 2026 |
| Kvalita ovzdušia, súvislé mapy 2025 | CAMS, EEA, ESA WorldCover, Copernicus DEM | súbor | vlastný odhad |
| Predpoveď ovzdušia | [Open-Meteo](https://open-meteo.com/en/docs/air-quality-api), model CAMS | naživo po stlačení tlačidla | len nekomerčné použitie |
| Nadmorská výška | Copernicus DEM GLO-90 | súbor | hotové |
| Sucho | [Copernicus EDO](https://drought.emergency.copernicus.eu/), CDI | naživo | overené |
| Radón | ŠGÚDŠ, služba `WebServices/RADON` | naživo | z prípravného prostredia nedostupné, overiť v prehliadači |
| Geológia 1 : 200 000 a 1 : 50 000 | ŠGÚDŠ, `WebServices/GM200`, `GM50` | naživo | z prípravného prostredia nedostupné, overiť v prehliadači |
| Podzemná voda | ŠGÚDŠ, `WebServices/UHPV` | naživo | z prípravného prostredia nedostupné, overiť v prehliadači |
| Zloženie podzemnej vody | [Geochemický atlas SR, časť I (1996)](https://app.geology.sk/atlaspv/), ŠGÚDŠ, služba `Atlasy/Atlas_PV` | súbor | hotové |
| Kriminalita | [Mapy trestných činov 2025](https://www.minv.sk/?mapy-trestnych-cinov-v-slovenskej-republike-za-rok-2025) a [ročná štatistika](https://www.minv.sk/?statistika-kriminality-v-slovenskej-republike-xml), MV SR | súbor | hotové, **podmienky použitia som nenašiel, overiť** |
| Poruchy siete | ÚRSO, Správa o plnení štandardov kvality [2024](https://www.urso.gov.sk/data/att/cd0/4595.b2942e.pdf) (rok 2020) a [2025](https://www.urso.gov.sk/data/att/ca1/5554.1a8bd7.pdf) (roky 2021 – 2025) | súbor | hotové, len za distribučky |
| Najporuchovejšie miesta | [tnlive.sk, 11. 10. 2026](https://tnlive.sk/domace/clanok/1055844-kde-na-slovensku-najcastejsie-vypadava-elektrina-distribucky-nam-odhalili-zaujimave-data), vyjadrenia distribučiek | súbor | hotové |
| Povodne | SVP, `inspire/INSPIRE_MPO` | naživo | z prípravného prostredia nedostupné, overiť v prehliadači |
| Búrkové dni 1965 – 2010, vietor 1961 – 2010 | [SHMÚ, Klimatické pomery SR](https://www.shmu.sk/sk/?page=1064) | okresné priemery z obrázkových máp | **stránka vyžaduje súhlas SHMÚ** |
| Izokeraunická mapa | [SEZ-KES](https://www.sez-kes.sk/aktuality/izokeraunicka-mapa-sr) | len odkaz, presnejšie hodnoty možno zapísať do stĺpca `burkoveDni` | nepoužité |
| Základná rýchlosť vetra | STN EN 1991-1-4/NA, m/s | ručne, stĺpec `vietorZaklad` | prázdne |
| Veterná mapa | [ASB](https://www.asb.sk/zelena-obnova/schyluje-sa-k-obnoveniu-vystavby-veternych-elektrarni-na-slovensku/attachment/veterna-mapa-slovenska) | len odkaz | obrázok, nekopírovať bez súhlasu |
| Archív bleskov | [LightningMaps](https://www.lightningmaps.org/blitzortung/europe/index.php?bo_page=archive&lang=sk) | len odkaz | údaje nepreberať bez súhlasu |
| Ceny bývania po krajoch | [NBS](https://nbs.sk/statisticke-udaje/vybrane-makroekonomicke-ukazovatele/ceny-nehnutelnosti-na-byvanie/ceny-nehnutelnosti-na-byvanie-podla-krajov/) cez projekt mapa-nehnutelnosti | naživo | hotové, treba uvádzať NBS; hranice krajov © ÚGKK SR, CC BY 4.0 |
| Elektrizačná sústava | OpenStreetMap (ODbL) cez projekt sk-energy-map | naživo | hotové, úplnosť závisí od OSM |
| Cezhraničné toky, výroba | [Energy-Charts](https://energy-charts.info) (ENTSO-E) cez projekt sk-energy-map | naživo | pri údajoch starších ako 3 hodiny sa zobrazí upozornenie |
| Hranice okresov | ZBGIS cez [drakh/slovakia-gps-data](https://github.com/drakh/slovakia-gps-data), zjednodušené | v repozitári | repozitár neuvádza licenciu, overiť pred zverejnením |
| Podklad | [OpenStreetMap](https://www.openstreetmap.org/copyright) | naživo | len pre bežnú návštevnosť |

## Licencie a uvedenie zdroja

- **Solargis:** stránka pre Slovensko uvádza CC BY-SA 4.0, metadáta súborov CC BY 4.0 s dodatkom o riešení sporov. Držíme sa prísnejšej: `pv-grid.json` a `solargis-okresy.json` šírte pod CC BY-SA 4.0. Uvádza sa „Solar resource map © 2021 Solargis“ a „© 2020 The World Bank, Source: Global Solar Atlas 2.0, Solar resource data: Solargis“.
- **ERA5:** obsahuje upravené informácie Copernicus Climate Change Service. Európska komisia ani ECMWF nezodpovedajú za ich použitie.
- **opendata.shmu.sk:** CC BY 4.0, zdroj SHMÚ, údaje sú spracované.
- **Geochemický atlas SR:** Rapant, S., Vrana, K., Bodiš, D., 1996. Služba uvádza: „Služba je verejnosti prístupná bezplatne. Využitie údajov sprístupnených službou predpokladá začlenenie ochranných znakov (copyright ŠGÚDŠ).“ Otvorenú licenciu neuvádza.
- **EEA:** CC BY 4.0, vlastný výpočet ročných priemerov z overených hodinových údajov, najmenej 75 % platných hodín.
- **Copernicus DEM:** © DLR e.V. 2010 – 2014 a © Airbus Defence and Space GmbH 2014 – 2018, poskytnuté v rámci programu COPERNICUS.
- **www.shmu.sk:** obsah sa bez súhlasu SHMÚ nesmie použiť inak než pre vlastnú potrebu. Netýka sa to opendata.shmu.sk.

## Kvalita ovzdušia

- **Stanice:** ročný a mesačný priemer sa počíta, ak je platných aspoň 75 % hodín. Pri ozóne je to priemer denných 8-hodinových maxím. Rok 2026 je predbežný.
- **Kontrola:** ročné hodnoty PM10 a PM2,5 sa zhodujú s ročnými správami SHMÚ 2018 – 2025 vo všetkých riadkoch, ktoré sa dali automaticky porovnať (do 1 µg/m³). Počet dní nad limitom PM10 v roku 2025 sedí v Jelšave (39) a Plášťovciach (37), vo Veľkej Ide vychádza 41 namiesto 42.
- **Mesačné správy SHMÚ** obsahujú hodnoty staníc len v grafoch, mesačné čísla sú preto vypočítané z tých istých meraní.
- **Súvislé mapy** nie sú model RIO od SHMÚ, ten sa bez súhlasu preberať nesmie. Vznikli spojením modelu CAMS, zastavanosti, nadmorskej výšky a pozaďových staníc. Presnosť je overená vynechávaním staníc:

| Látka | Stanice | Typická chyba, µg/m³ | Podiel vysvetlených rozdielov |
|---|---|---|---|
| PM10 | 32 | ±2,8 | 15 % |
| PM2,5 | 32 | ±2,3 | 18 % |
| O₃ | 22 | ±8,0 | 29 % |
| NO₂ | 26 | ±2,6 | 60 % |
| NOₓ | 26 | ±4,9 | 51 % |
| SO₂ | 10 | ±2,5 | žiadny, len orientačný model |
| CO | 17 | ±155,8 | žiadny, len orientačný model |

- Pri PM10 a PM2,5 mapa vystihuje len malú časť rozdielov medzi miestami. Smerodajné sú štítky staníc.
- **Benzén** má len stanice, posledný úplný rok je 2024. **Ortuť** v otvorených údajoch nie je.
- Mapy EEA s krokom 1 km sa pri príprave nedali stiahnuť, portál mal výpadok.
- CAMS: obsahuje upravené informácie Copernicus Atmosphere Monitoring Service 2025. ESA WorldCover 2021: © ESA WorldCover project, CC BY 4.0.

## Podzemná voda, kriminalita a poruchy

- **Voda:** priemer tvrdosti 3,13 mmol/l sedí s textom atlasu a tvrdosť s obsahom vápnika a horčíka pri každej vzorke. Hodnoty pod medzou stanovenia sú zapísané ako polovica medze. Stĺpec tvrdosti v °N zo služby sa nepoužíva, pri 1 771 vzorkách nesedí. Stupeň znečistenia má len mapu, význam jeho stĺpca vo vzorkách nie je opísaný. Triedy tvrdosti: [ÚVZ SR, 2019](https://fns.uniba.sk/fileadmin/prif/envi/kge/LifeWater/PDF/Valovicova_W2019.pdf).
- **Kriminalita:** mapy MV SR uvádzajú po okresoch len rozpätia, trieda okresu sa číta z farby mapy. Kontrola: presný počet v kraji má ležať medzi súčtom hraníc jeho policajných okresov. Sedí 37 zo 40 kontrol, zvyšné tri (celková v Trnavskom, mravnostná v Trnavskom a Nitrianskom kraji) sú mimo najviac o 20 činov. Zloženie policajných okresov je podľa hrubých hraníc na mape.
- **Poruchy:** SAIDI<sub>N</sub> a SAIFI<sub>N</sub>, teda bez plánovaných odstávok a udalostí podľa § 5 vyhlášky č. 236/2016 Z. z. Pri rozdelených krajoch rozhodol distribútor okresného mesta podľa odstavky.sk, skutočná hranica sa okresov presne nedrží. Poruchy po okresoch distribučky nezverejňujú.

## Podklady protokolu

- Lehoty revízií: dodaná Tabuľka 1 – Lehoty pravidelných revízií podľa vonkajších vplyvov. Ich zhodu s kódom stráži `tests/protokol.test.mjs`.
- Štruktúra protokolu a vzorové sady: M. Herman, *Určovanie vonkajších vplyvov prostredí podľa nových európskych noriem* (2001, podľa STN-P 33 2000-5-51).
- Opisy tried sú skrátené a čiastočne podľa IEC 60364-5-51. AT a AU sú z verejných protokolov, medze AU3 až AU9 chýbajú. Všetko porovnajte s platnou normou.
- AJ sa neposudzuje, v tabuľke je „pripravuje sa“. AP3 a AP4 sa v SR nevyskytujú.

## Ručné doplnenie

Otvorte `data/rucne.csv` v Exceli, vyplňte stĺpec a uložte ako **CSV UTF-8**. Vyplnená bunka má prednosť pred údajmi SHMÚ, prázdna nič nemení. Stĺpec `id` nemeňte.

## Obmedzenia

- Cenová mapa €/m² sa počíta z ponúk projektu mapa-nehnutelnosti. Kým sú tam len vygenerované ukážky, aplikácia pri nej píše „Ukážkové údaje“. Upozornenie zmizne, keď aspoň jedna ponuka má odkaz alebo kanceláriu.
- Legendy vrstiev ŠGÚDŠ a SVP posiela ich server, bez neho sa zobrazí len odkaz.
- Ceny NBS sú ponukové a platia pre celý kraj, nie pre okres ani obec.
- Trasy vedení sú orientačné. Nenahrádzajú vytýčenie sietí ani vyjadrenie prevádzkovateľa.
- Hodnoty ERA5 platia pre jeden bod okresu a sieť s krokom asi 25 km. V nížinách model podhodnocuje najvyššie teploty v priemere o 1 °C, nad 800 m ich naopak nadhodnocuje asi o 5 °C a na hrebeňoch dáva len asi 60 % nameraných nárazov.
- Návrh triedy AA berie väčší z rozsahov ERA5 a staníc v okrese a pridáva rezervu 2 °C.
- Staničné údaje pokrývajú len júl 2025 až september 2026 a jednu zimu.
- Straty 9 % v údajoch Solargis sú odhad z pomeru výroby a žiarenia, hodnota 14 % vo formulári preto výsledok zníži.
- Legendy máp SHMÚ majú krok 5 dní a 1 m/s. Pri 22,5 až 27,5 búrkového dňa preto aplikácia ukáže „AQ1 / AQ2“.
- Bratislavu I zakrýva na mapách SHMÚ popis, jej hodnoty sú z najbližšieho okolia.
- Priemerný vietor neobsahuje nárazy, preto sa z neho trieda AS neurčuje.
- Izokeraunická mapa udáva búrkové dni, nie hustotu úderov Ng, ktorú používa STN EN 62305-2.
- Geologická mapa ukazuje podložie. Rezistivitu pôdy pre uzemnenie treba zmerať.
- Hranice okresov sú zjednodušené, pri hranici sa bod môže priradiť k susednému okresu.
- Vplyv sklonu a orientácie je vlastný výpočet s izotropnou oblohou pre stred Slovenska. Difúzne žiarenie podhodnocuje asi o 9 %, najmenej presný je pri strmých a severných plochách.
- Podklad zadania cituje STN 33 2000-3 a STN-P-33 2000-5-51. Aplikácia používa triedy z STN 33 2000-5-51, porovnajte ich s platným vydaním.
