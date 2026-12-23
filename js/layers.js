// Jediné miesto, kde sa pridávajú vrstvy.
// typ: 'okres'  – farebné okresy, hodnota sa číta z data/klima-okresy.json data/shmu-okresy.json alebo data/rucne.csv
//      'fv'     – mriežka výroby z data/pv-grid.json
//      'arcgis' – živá mapová služba (server ArcGIS, operácia export)
const GEO = 'https://ags.geology.sk/arcgis/rest/services/WebServices';

const SHMU = [['Klimatické pomery SR (SHMÚ)', 'https://www.shmu.sk/sk/?page=1064'], ['Klíma Slovenska (SHMÚ)', 'https://www.shmu.sk/sk/?page=1788']];

// Odstupňovanie jednej farby od svetlej po tmavú.
export const FARBY = {
  modra: ['#cde2fb', '#9ec5f4', '#6da7ec', '#3987e5', '#1c5cab', '#0d366b'],
  oranzova: ['#fde3cf', '#fac19b', '#f29a63', '#dd7233', '#a94e18', '#6b2f0c'],
};

export const VRSTVY = [
  { id: 'fv', skupina: 'Energia', nazov: 'Výroba solárnej elektrárne', typ: 'fv', jednotka: 'kWh/kWp za rok', farby: 'oranzova',
    popis: 'Ročná výroba na 1 kWp, sklon 35°, juh, straty 14 %. Zdroj: PVGIS 5.3.',
    odkazy: [['PVGIS', 'https://re.jrc.ec.europa.eu/pvg_tools/en/']] },

  { id: 'amplituda', skupina: 'Klíma', nazov: 'Teplotné výkyvy', typ: 'okres', pole: 'tAmplituda', jednotka: '°C', farby: 'oranzova',
    popis: 'Rozdiel medzi najvyššou a najnižšou hodinovou teplotou za spracované roky v jednom bode okresu.' },
  { id: 'tpriemer', skupina: 'Klíma', nazov: 'Priemerná ročná teplota', typ: 'okres', pole: 'tPriemer', jednotka: '°C', desatiny: 1, farby: 'oranzova',
    popis: 'Priemer okresu za roky 1961 – 2010, prepočet z mapy SHMÚ.', odkazy: SHMU },
  { id: 'tmax', skupina: 'Klíma', nazov: 'Najvyššia teplota', typ: 'okres', pole: 'tMax', jednotka: '°C', farby: 'oranzova',
    popis: 'Najvyššia hodinová teplota za spracované roky v jednom bode okresu.' },
  { id: 'tmin', skupina: 'Klíma', nazov: 'Najnižšia teplota', typ: 'okres', pole: 'tMin', jednotka: '°C', farby: 'modra', obratene: true,
    popis: 'Najnižšia hodinová teplota za spracované roky v jednom bode okresu. Tmavšia farba znamená väčší mráz.' },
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
  { id: 'sucho', skupina: 'Voda', nazov: 'Sucho', typ: 'okres', pole: 'sucho', jednotka: 'stupeň 0–5', farby: 'oranzova',
    popis: 'Stupeň sucha podľa okresu, 0 bez sucha, 5 extrémne.',
    odkazy: [['Monitoring sucha (SHMÚ)', 'https://www.shmu.sk/sk/?page=1&id=monitoring_sucha']] },

  { id: 'radon', skupina: 'Podložie', nazov: 'Radónové riziko', typ: 'arcgis', url: `${GEO}/RADON/MapServer`,
    popis: 'Mapa radónového rizika 1 : 500 000, ŠGÚDŠ. Pre pozemok rozhoduje meranie.' },
  { id: 'geologia', skupina: 'Podložie', nazov: 'Druh zeminy: geológia 1 : 200 000', typ: 'arcgis', url: `${GEO}/GM200/MapServer`,
    popis: 'Geologická mapa SR, ŠGÚDŠ. Ukazuje podložie, nie priamo rezistivitu pôdy.',
    odkazy: [['Geologické mapy (geoportál)', 'https://geoportal.gov.sk/maps/geological-maps/datasets?view=-380000,-1227000,609.5775200791']] },
  { id: 'geologia50', skupina: 'Podložie', nazov: 'Druh zeminy: geológia 1 : 50 000', typ: 'arcgis', url: `${GEO}/GM50/MapServer`, minZoom: 11,
    popis: 'Podrobná geologická mapa SR, ŠGÚDŠ. Zobrazí sa po priblížení.' },
];
