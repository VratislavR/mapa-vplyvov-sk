// Jediné miesto, kde sa pridávajú vrstvy.
// typ: 'okres'  – farebné okresy, hodnota sa číta z data/*-okresy.json data/shmu-okresy.json alebo data/rucne.csv
//      'kraj'   – farebné kraje, ceny bývania z projektu mapa-nehnutelnosti (js/projekty.js)
//      'cenova' – mriežka cien z ponúk projektu mapa-nehnutelnosti
//      'fv'     – mriežka výroby z data/pv-grid.json
//      'body'   – stanice ako farebné body, data/stanice.json
//      'ovzdusie' – súvislá mapa a stanice, js/ovzdusie.js
//      'kategorie' – okresy v pomenovaných triedach a body, data/<subor>.json, časť <kluc>
//      'atlas'  – obrázok z data/voda a rozbor najbližšej vzorky, js/voda.js
//      'odkaz'  – zdroj bez otvorených údajov, zobrazia sa len odkazy
//      'wms'    – živá mapová služba WMS
//      'arcgis' – živá mapová služba (server ArcGIS, operácia export)
import { LATKY } from './ovzdusie.js';
import { UKAZOVATELE } from './voda.js';

const GEO = 'https://ags.geology.sk/arcgis/rest/services/WebServices';

const SHMU = [['Klimatické pomery SR (SHMÚ)', 'https://www.shmu.sk/sk/?page=1064'], ['Klíma Slovenska (SHMÚ)', 'https://www.shmu.sk/sk/?page=1788']];

// Odstupňovanie jednej farby od svetlej po tmavú.
export const FARBY = {
  modra: ['#cde2fb', '#9ec5f4', '#6da7ec', '#3987e5', '#1c5cab', '#0d366b'],
  oranzova: ['#fde3cf', '#fac19b', '#f29a63', '#dd7233', '#a94e18', '#6b2f0c'],
};

const REALITY = [
  ['Ceny podľa krajov (NBS)', 'https://nbs.sk/statisticke-udaje/vybrane-makroekonomicke-ukazovatele/ceny-nehnutelnosti-na-byvanie/ceny-nehnutelnosti-na-byvanie-podla-krajov/'],
  ['Cenová mapa (realstats.sk)', 'https://realstats.sk/mapa'], ['Cenová mapa (realityradar.eu)', 'https://realityradar.eu/cenova-mapa-slovenska'],
];

const SOLARGIS = [['Solargis, Global Solar Atlas', 'https://solargis.com/sk/resources/free-maps-and-gis-data?locality=slovakia']];
const ERA5 = [['ERA5, Copernicus', 'https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels']];
const SHMU_OPEN = [['Otvorené údaje SHMÚ', 'https://opendata.shmu.sk/meteorology/climate/']];
const OVZDUSIE = [['Aktuálna mapa SHMÚ', 'https://www.shmu.sk/sk/?page=1&id=oko_mapy'], ['Predpoveď SHMÚ (CMAQ)', 'https://www.shmu.sk/sk/?page=1&id=oko_predpovede_cmaq'], ['Mesačné správy', 'https://www.shmu.sk/sk/?page=1&id=oko_mes_s'], ['Ročné správy', 'https://www.shmu.sk/sk/?page=1&id=oko_roc_s'], ['Mapy EEA', 'https://www.eea.europa.eu/en/analysis/maps-and-charts/index'], ['Údaje EEA', 'https://eeadmz1-downloads-webapp.azurewebsites.net/']];
const ATLAS = [['Geochemický atlas SR (ŠGÚDŠ)', 'https://app.geology.sk/atlaspv/'], ['Text atlasu (PDF)', 'https://app.geology.sk/mapportal/img/pdf/atlasy/PV_text.pdf']];
const PORUCHY = [['Správa ÚRSO 2025', 'https://www.urso.gov.sk/data/att/ca1/5554.1a8bd7.pdf'], ['Správa ÚRSO 2024', 'https://www.urso.gov.sk/data/att/cd0/4595.b2942e.pdf'], ['Vyjadrenia distribučiek (tnlive.sk)', 'https://tnlive.sk/domace/clanok/1055844-kde-na-slovensku-najcastejsie-vypadava-elektrina-distribucky-nam-odhalili-zaujimave-data'], ['Aktuálne poruchy ZSD', 'https://www.zsdis.sk/Uvod/Online-sluzby/Odstavky-a-poruchy'], ['VSD', 'https://www.vypadokelektriny.sk/']];
const PORUCHY_POPIS = 'Rok 2025, len neplánované prerušenia, bez živelných pohrôm a poškodení inými osobami. Farba platí pre celé územie distribučky, údaje po okresoch sa nezverejňujú. Body sú miesta, ktoré distribučky samy označili za najporuchovejšie, každá podľa iného kritéria. Hranice území sú približné.';
const KRIMINALITA = { celkova: 'Celková kriminalita', majetkova: 'Majetková kriminalita', nasilna: 'Násilná kriminalita', mravnostna: 'Mravnostná kriminalita', ekonomicka: 'Ekonomická kriminalita' };
const MODEL = 'Hodinové hodnoty reanalýzy ERA5 v jednom bode okresu, 1992 – 2021. Skutočné extrémy bývajú väčšie, slovenské rekordy sú 42,2 °C a −41,0 °C.';
const STANICE = 'Merania SHMÚ od júla 2025 do septembra 2026, nejde o dlhodobé rekordy.';

export const VRSTVY = [
  { id: 'fv', skupina: 'Energia', nazov: 'Výroba solárnej elektrárne', typ: 'fv', jednotka: 'kWh/kWp za rok', farby: 'oranzova',
    popis: 'Ročná výroba na 1 kWp, voľne stojaca konštrukcia, optimálny sklon približne 37°, juh. Priemer 1994 – 2018.', odkazy: SOLARGIS },
  { id: 'ghi', skupina: 'Energia', nazov: 'Slnečné žiarenie za rok', typ: 'okres', pole: 'ghi', jednotka: 'kWh/m² za rok', farby: 'oranzova',
    popis: 'Globálne žiarenie na vodorovnú plochu, priemer okresu za roky 1994 – 2018.', odkazy: SOLARGIS },
  { id: 'poruchy-min', skupina: 'Energia', nazov: 'Poruchy siete: minúty bez elektriny za rok', typ: 'kategorie', subor: 'poruchy', kluc: 'saidi', jednotka: 'priemer na odberné miesto', popis: PORUCHY_POPIS, odkazy: PORUCHY },
  { id: 'poruchy-pocet', skupina: 'Energia', nazov: 'Poruchy siete: počet výpadkov za rok', typ: 'kategorie', subor: 'poruchy', kluc: 'saifi', jednotka: 'priemer na odberné miesto', desatiny: 2, popis: PORUCHY_POPIS, odkazy: PORUCHY },

  { id: 'amplituda', skupina: 'Klíma', nazov: 'Teplotné výkyvy', typ: 'okres', pole: 'tAmplituda', jednotka: '°C', farby: 'oranzova',
    popis: `Rozdiel medzi najvyššou a najnižšou teplotou. ${MODEL}`, odkazy: ERA5 },
  { id: 'tmax', skupina: 'Klíma', nazov: 'Najvyššia teplota (model)', typ: 'okres', pole: 'tMax', jednotka: '°C', farby: 'oranzova', popis: MODEL, odkazy: ERA5 },
  { id: 'tmin', skupina: 'Klíma', nazov: 'Najnižšia teplota (model)', typ: 'okres', pole: 'tMin', jednotka: '°C', farby: 'modra', obratene: true, popis: `${MODEL} Tmavšia farba znamená väčší mráz.`, odkazy: ERA5 },
  { id: 'tmax-stanice', skupina: 'Klíma', nazov: 'Najvyššia teplota nameraná na staniciach', typ: 'body', subor: 'stanice', pole: 'tMax', datum: 'tMaxDatum', jednotka: '°C', desatiny: 1, farby: 'oranzova', popis: STANICE, odkazy: SHMU_OPEN },
  { id: 'tmin-stanice', skupina: 'Klíma', nazov: 'Najnižšia teplota nameraná na staniciach', typ: 'body', subor: 'stanice', pole: 'tMin', datum: 'tMinDatum', jednotka: '°C', desatiny: 1, farby: 'modra', obratene: true, popis: STANICE, odkazy: SHMU_OPEN },
  { id: 'sneh', skupina: 'Klíma', nazov: 'Najvyššia snehová pokrývka na staniciach', typ: 'body', subor: 'stanice', pole: 'sneh', jednotka: 'cm', farby: 'modra', popis: `${STANICE} Ide o jednu zimu, v iných rokoch bývalo snehu viac.`, odkazy: SHMU_OPEN },
  { id: 'tpriemer', skupina: 'Klíma', nazov: 'Priemerná ročná teplota', typ: 'okres', pole: 'tPriemer', jednotka: '°C', desatiny: 1, farby: 'oranzova',
    popis: 'Priemer okresu za roky 1994 – 2018.', odkazy: SOLARGIS },
  { id: 'naraz', skupina: 'Klíma', nazov: 'Nárazy vetra (model)', typ: 'okres', pole: 'naraz', jednotka: 'm/s', farby: 'modra',
    popis: 'Najvyšší náraz v jednom bode okresu podľa reanalýzy ERA5, 1992 – 2021. Na hrebeňoch dáva model len asi 60 % nameranej hodnoty.', odkazy: ERA5 },
  { id: 'vietor', skupina: 'Klíma', nazov: 'Vietor: priemerná rýchlosť', typ: 'okres', pole: 'vietorPriemer', jednotka: 'm/s', desatiny: 1, farby: 'modra',
    popis: 'Priemer okresu za roky 1961 – 2010, prepočet z mapy SHMÚ. Hrebene majú viac, nárazy nie sú zahrnuté.',
    odkazy: [['Veterná mapa (ASB)', 'https://www.asb.sk/zelena-obnova/schyluje-sa-k-obnoveniu-vystavby-veternych-elektrarni-na-slovensku/attachment/veterna-mapa-slovenska'], ...SHMU] },
  { id: 'burky', skupina: 'Klíma', nazov: 'Búrkové dni (izokeraunická mapa)', typ: 'okres', pole: 'burkoveDni', jednotka: 'dní za rok', farby: 'modra',
    popis: 'Priemerný počet dní s búrkou za rok, 1965 – 2010, prepočet z mapy SHMÚ. Hranica medzi AQ1 a AQ2 je 25 dní.',
    odkazy: [...SHMU, ['Izokeraunická mapa SR (SEZ-KES)', 'https://www.sez-kes.sk/aktuality/izokeraunicka-mapa-sr'], ['Archív bleskov (LightningMaps)', 'https://www.lightningmaps.org/blitzortung/europe/index.php?bo_page=archive&lang=sk']] },

  { id: 'povodne', skupina: 'Voda', nazov: 'Povodňové ohrozenie', typ: 'arcgis',
    url: 'https://mpt.svp.sk/server/rest/services/inspire/INSPIRE_MPO/MapServer', minZoom: 7,
    popis: 'Záplavové čiary SVP. Služba je určená pre podrobné mierky, preto mapu priblížte.',
    odkazy: [['Portál máp povodňového ohrozenia', 'https://mpompr.svp.sk/']] },
  { id: 'spodna-voda', skupina: 'Voda', nazov: 'Podzemná voda', typ: 'arcgis', url: `${GEO}/UHPV/MapServer`,
    popis: 'Úroveň hladiny podzemnej vody, ŠGÚDŠ.',
    odkazy: [['Podzemné vody a sucho (SHMÚ)', 'https://www.shmu.sk/sk/?page=1364']] },
  { id: 'sucho', skupina: 'Voda', nazov: 'Sucho (aktuálny stav)', typ: 'wms', url: 'https://drought.emergency.copernicus.eu/api/wms', vrstva: 'cdiad', autor: '© European Union, Copernicus EDO',
    vzorky: [['#f0e442', 'pozorovanie'], ['#e69f00', 'varovanie'], ['#dc050c', 'poplach']],
    popis: 'Kombinovaný ukazovateľ sucha CDI, rozlíšenie asi 5 km, obnovuje sa každých 10 dní. Bez farby: sucho sa neprejavuje.',
    odkazy: [['Európske observatórium sucha', 'https://drought.emergency.copernicus.eu/tumbo/edo/map/'], ['Monitoring sucha (SHMÚ)', 'https://www.shmu.sk/sk/?page=1&id=monitoring_sucha']] },

  ...Object.entries(UKAZOVATELE).map(([id, [nazov, jednotka]]) => ({ id: `voda-${id}`, subor: id, skupina: 'Zloženie podzemnej vody', nazov, typ: 'atlas', jednotka, odkazy: ATLAS,
    popis: 'Prvá zvodnená vrstva, vzorky prevažne z rokov 1991 – 1994, medzi nimi dopočítané. Nie je to voda z vodovodu. Kliknutím do mapy zobrazíte rozbor najbližšej vzorky.' })),

  ...Object.entries(LATKY).map(([id, l]) => ({ id, skupina: 'Kvalita ovzdušia', nazov: l.nazov, typ: 'ovzdusie', jednotka: 'µg/m³', desatiny: l.desatiny ?? (id === 'co' ? 0 : 1), odkazy: OVZDUSIE,
    popis: `Štítky sú namerané hodnoty, kliknutím na štítok otvoríte graf vývoja.${id === 'benzen' ? '' : ' Súvislá mapa je k dispozícii pre rok 2025.'}` })),
  { id: 'hg', skupina: 'Kvalita ovzdušia', nazov: 'Ortuť Hg', typ: 'odkaz', popis: 'Ortuť v ovzduší meria SHMÚ, v otvorených európskych údajoch však nie je. Hodnoty si pozrite priamo na mape SHMÚ.', odkazy: OVZDUSIE },

  { id: 'radon', skupina: 'Podložie', nazov: 'Radónové riziko', typ: 'arcgis', url: `${GEO}/RADON/MapServer`,
    popis: 'Mapa radónového rizika 1 : 500 000, ŠGÚDŠ. Pre pozemok rozhoduje meranie.' },
  { id: 'geologia', skupina: 'Podložie', nazov: 'Druh zeminy: geológia 1 : 200 000', typ: 'arcgis', url: `${GEO}/GM200/MapServer`,
    popis: 'Geologická mapa SR, ŠGÚDŠ. Ukazuje podložie, nie priamo rezistivitu pôdy.',
    odkazy: [['Geologické mapy (geoportál)', 'https://geoportal.gov.sk/maps/geological-maps/datasets?view=-380000,-1227000,609.5775200791']] },
  { id: 'geologia50', skupina: 'Podložie', nazov: 'Druh zeminy: geológia 1 : 50 000', typ: 'arcgis', url: `${GEO}/GM50/MapServer`, minZoom: 11,
    popis: 'Podrobná geologická mapa SR, ŠGÚDŠ. Zobrazí sa po priblížení.' },

  { id: 'ceny', skupina: 'Nehnuteľnosti', nazov: 'Ceny bývania', typ: 'kraj', pole: 'cena', jednotka: '€/m²', farby: 'modra',
    popis: 'Priemerná ponuková cena bývania v kraji, Národná banka Slovenska.', odkazy: REALITY },
  { id: 'cenova-mapa', skupina: 'Nehnuteľnosti', nazov: 'Cenová mapa €/m² (ponuky na predaj)', typ: 'cenova', jednotka: '€/m²', farby: 'oranzova',
    popis: 'Priemerná cena bytov a domov na predaj v mriežke, ktorá sa zjemňuje s priblížením. Bez pozemkov.',
    odkazy: [['Mapa nehnuteľností', 'https://vratislavr.github.io/mapa-nehnutelnosti/#mode=stats&deal=predaj'], ...REALITY] },
  { id: 'ceny-zmena', skupina: 'Nehnuteľnosti', nazov: 'Medziročná zmena cien bývania', typ: 'kraj', pole: 'zmenaCeny', jednotka: '%', desatiny: 1, farby: 'oranzova',
    popis: 'Zmena priemernej ponukovej ceny oproti rovnakému štvrťroku minulého roka. Výpočet z údajov NBS.', odkazy: REALITY },

  ...Object.entries(KRIMINALITA).map(([kluc, nazov]) => ({ id: `kriminalita-${kluc}`, skupina: 'Kriminalita', nazov, typ: 'kategorie', subor: 'kriminalita', kluc, jednotka: 'trestných činov v policajnom okrese, 2025', uzemie: 'policajný okres ',
    popis: 'Počet zistených trestných činov za rok 2025. Nie je prepočítaný na obyvateľa, tmavší okres preto môže byť len väčší. Policajný okres môže zahŕňať viac okresov.',
    odkazy: [['Mapy MV SR 2025', 'https://www.minv.sk/?mapy-trestnych-cinov-v-slovenskej-republike-za-rok-2025'], ['Štatistika kriminality', 'https://www.minv.sk/?statistika-kriminality-v-slovenskej-republike-xml']] })),
];
