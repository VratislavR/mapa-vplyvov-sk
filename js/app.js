import { VRSTVY, FARBY } from './layers.js';
import { nacitaj, bodVOkrese } from './data.js';
import { navrhTried } from './classify.js';
import { vyroba, vyskaMiesta } from './solar.js';
import { vytvorEnergiu } from './energia.js';
import { ceny, kraje, krajOkresu, nacitajZdroj, ponuky, cenovaMriezka, suUkazkove, znackyArcGis } from './projekty.js';
import { vytvorOvzdusie } from './ovzdusie.js';
import { UKAZOVATELE, atlas, rozbor, trieda } from './voda.js';
import { vytvorPruvodcu } from './pruvodca.js';

const $ = (id) => document.getElementById(id);
const el = (tag, attr = {}, ...deti) => {
  const e = Object.assign(document.createElement(tag), attr);
  e.append(...deti);
  return e;
};
const cislo = (x, d = 0) => x.toLocaleString('sk-SK', { minimumFractionDigits: d, maximumFractionDigits: d });
const MESIACE = ['jan', 'feb', 'mar', 'apr', 'máj', 'jún', 'júl', 'aug', 'sep', 'okt', 'nov', 'dec'];
const HRANICE = L.latLngBounds([47.73, 16.83], [49.62, 22.57]);

const mapa = L.map('mapa', { minZoom: 6, maxZoom: 17, renderer: L.canvas({ tolerance: 4, padding: 0.3 }) }).fitBounds(HRANICE, { paddingBottomRight: [innerWidth > 1000 ? 260 : 0, 0] });
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(mapa);
L.control.scale({ imperial: false }).addTo(mapa);

// ArcGIS MapServer „export“: netreba poznať názvy podvrstiev, server vykreslí predvolené.
const ArcGis = L.TileLayer.extend({
  getTileUrl(c) {
    const s = this.getTileSize();
    const a = c.scaleBy(s);
    const crs = this._map.options.crs;
    const sz = crs.project(this._map.unproject(a, c.z));
    const jv = crs.project(this._map.unproject(a.add(s), c.z));
    return `${this._url}/export?bbox=${sz.x},${jv.y},${jv.x},${sz.y}&bboxSR=3857&imageSR=3857&size=${s.x},${s.y}&dpi=96&format=png32&transparent=true&f=image`;
  },
});

let data, energia, ovzdusie, obdobie = null, vrstva, aktivna = null, poloha = null, znacka = null, kruh = null;

function stupnica(hodnoty, farby, obratene) {
  const min = Math.min(...hodnoty), max = Math.max(...hodnoty);
  const f = obratene ? [...farby].reverse() : farby;
  const krok = (max - min) / f.length || 1;
  return { f, min, krok, farba: (v) => f[Math.min(f.length - 1, Math.floor((v - min) / krok))] };
}

// Legenda je priamo v mape. Obsah tematickej vrstvy a siete sa mení nezávisle.
const Legenda = L.Control.extend({
  onAdd() {
    const d = el('details', { id: 'legenda-mapy', className: 'legenda', open: true }, el('summary', { textContent: 'Legenda' }), el('div', { id: 'legenda' }), el('div', { id: 'siet-legenda' }));
    L.DomEvent.disableClickPropagation(d);
    L.DomEvent.disableScrollPropagation(d);
    return d;
  },
});
new Legenda({ position: 'bottomright' }).addTo(mapa);

const vzorka = (farba, text, trieda = '') => {
  const i = el('i', { className: trieda });
  i.style.background = farba;
  return el('span', {}, i, text);
};
const nadpisLegendy = (v) => el('strong', { textContent: v.nazov });
function legenda(st, v, ...dodatok) {
  const c = (x) => cislo(x, v.desatiny ?? 0);
  const pasy = st.f.map((farba, i) => vzorka(farba, `${c(st.min + i * st.krok)} až ${c(st.min + (i + 1) * st.krok)}`, 'plocha'));
  $('legenda').replaceChildren(nadpisLegendy(v), el('small', { textContent: v.jednotka }), el('div', { className: 'pasy' }, ...pasy.reverse()),
    ...(v.bezUdajov ? [vzorka('transparent', 'bez údajov', 'plocha obrys')] : []), ...dodatok);
}

/** Legenda ArcGIS služby: obrázky a popisy posiela server poskytovateľa. */
async function legendaArcGis(v) {
  const odkaz = el('a', { href: `${v.url}/legend`, target: '_blank', rel: 'noopener', textContent: 'Legenda na stránke poskytovateľa' });
  $('legenda').replaceChildren(nadpisLegendy(v), el('small', { textContent: 'Načítavam legendu…' }));
  try {
    const casti = znackyArcGis(await nacitajZdroj(`${v.url}/legend?f=json`));
    if (aktivna !== v) return;
    if (!casti.length) throw new Error('prázdna legenda');
    $('legenda').replaceChildren(nadpisLegendy(v), ...casti.flatMap((s) => [
      ...(casti.length > 1 ? [el('small', { textContent: s.nazov })] : []),
      el('div', { className: 'pasy' }, ...s.znacky.map((z) => el('span', {}, el('img', { src: z.obrazok, alt: '' }), z.popis || s.nazov))),
    ]), odkaz);
  } catch (e) {
    console.error(e);
    if (aktivna === v) $('legenda').replaceChildren(nadpisLegendy(v), el('small', { textContent: 'Legendu sa nepodarilo načítať.' }), odkaz);
  }
}

function tabulka(v, riadky) {
  $('tabulka').hidden = !riadky.length;
  $('tabulka').lastElementChild.replaceChildren(el('table', {}, el('tbody', {}, ...riadky.map(([n, h]) =>
    el('tr', {}, el('td', { textContent: n }), el('td', { className: 'c', textContent: cislo(h, v.desatiny ?? 0) }))))));
}

const obrysy = () => L.geoJSON(data.okresy, { interactive: false, style: { color: '#52514e', weight: 0.8, fill: false } });

let poradie = 0;
async function zobraz(id) {
  const toto = ++poradie; // staršie nedokončené volanie sa po načítaní zahodí
  const v = VRSTVY.find((x) => x.id === id) ?? VRSTVY[0];
  vrstva?.remove();
  vrstva = null;
  aktivna = v;
  $('vrstva').value = v.id;
  $('popis').textContent = v.popis;
  $('stav').textContent = '';
  $('obdobie-riadok').hidden = true;
  $('legenda').replaceChildren(nadpisLegendy(v));
  tabulka(v, []);
  $('odkazy').replaceChildren(...(v.odkazy ?? []).flatMap(([t, h], i) => [i ? ' · ' : 'Zdroje: ', el('a', { href: h, target: '_blank', rel: 'noopener', textContent: t })]));
  const kryt = Number($('krytie').value);
  $('legenda-mapy').style.setProperty('--kryt', kryt);

  if (v.typ === 'okres' || v.typ === 'kraj') {
    let uzemie = data.okresy;
    if (v.typ === 'kraj') {
      ulozAdresu();
      vrstva = obrysy().addTo(mapa);
      try {
        const k = await kraje();
        if (toto !== poradie) return;
        uzemie = k.geojson;
        $('popis').textContent = `${v.popis} Obdobie: ${k.obdobie}.`;
      } catch (e) {
        console.error(e);
        if (toto === poradie) $('stav').textContent = `Ceny bývania sa nepodarilo načítať (${e.message}).`;
        return;
      }
      vrstva.remove();
    }
    const okresy = uzemie.features.map((f) => f.properties).filter((p) => Number.isFinite(p[v.pole]));
    const st = okresy.length ? stupnica(okresy.map((p) => p[v.pole]), FARBY[v.farby], v.obratene) : null;
    if (st) legenda(st, { ...v, bezUdajov: okresy.length < uzemie.features.length });
    if (okresy.length < uzemie.features.length) {
      $('stav').textContent = okresy.length
        ? `Údaje má ${okresy.length} z ${uzemie.features.length} území, ostatné sú bez výplne.`
        : 'Táto vrstva zatiaľ nemá údaje. Postup doplnenia je v súbore docs/ZDROJE.md.';
    }
    tabulka(v, okresy.map((p) => [p.nazov, p[v.pole]]));
    vrstva = L.geoJSON(uzemie, {
      style: ({ properties: p }) => ({ color: '#52514e', weight: 0.8, fillColor: st && Number.isFinite(p[v.pole]) ? st.farba(p[v.pole]) : '#fff', fillOpacity: st && Number.isFinite(p[v.pole]) ? kryt : 0 }),
      onEachFeature: ({ properties: p }, l) => {
        const t = el('span', { textContent: `${p.nazov}: ${Number.isFinite(p[v.pole]) ? `${cislo(p[v.pole], v.desatiny ?? 0)} ${v.jednotka}` : 'bez údajov'}` });
        l.bindTooltip(t, { sticky: true });
      },
    });
  } else if (v.typ === 'fv') {
    if (!data.pv) {
      $('stav').textContent = 'Chýba súbor data/pv-grid.json.';
      vrstva = obrysy();
    } else {
      const rok = (b) => b.mesiace.reduce((a, c) => a + c);
      const st = stupnica(data.pv.body.map(rok), FARBY[v.farby]);
      legenda(st, v);
      const { krokLat: a, krokLon: o } = data.pv;
      vrstva = L.featureGroup([
        ...data.pv.body.map((b) => L.rectangle([[b.lat - a / 2, b.lon - o / 2], [b.lat + a / 2, b.lon + o / 2]], { stroke: false, fillColor: st.farba(rok(b)), fillOpacity: kryt })
          .bindTooltip(`${cislo(rok(b))} kWh/kWp`, { sticky: true })),
        obrysy(),
      ]);
    }
  } else if (v.typ === 'body') {
    const st = (data[v.subor]?.stanice ?? []).filter((s) => Number.isFinite(s[v.pole]));
    if (!st.length) $('stav').textContent = `Chýba súbor data/${v.subor}.json.`;
    else {
      const sk = stupnica(st.map((s) => s[v.pole]), FARBY[v.farby], v.obratene);
      legenda(sk, v);
      tabulka(v, [...st].sort((a, b) => a.nazov.localeCompare(b.nazov, 'sk')).map((s) => [s.nazov, s[v.pole]]));
      vrstva = L.featureGroup([obrysy(), ...st.map((s) => L.circleMarker([s.lat, s.lon], { radius: 8, color: '#1b1b1a', weight: 1, fillColor: sk.farba(s[v.pole]), fillOpacity: Math.max(kryt, 0.6) })
        .bindTooltip(el('span', { textContent: `${s.nazov}: ${cislo(s[v.pole], v.desatiny ?? 0)} ${v.jednotka}${v.datum ? `, ${s[v.datum].split('-').reverse().map(Number).join('. ')}` : ''}` })))]);
    }
    vrstva ??= obrysy();
  } else if (v.typ === 'kategorie') {
    ulozAdresu();
    vrstva = obrysy().addTo(mapa);
    try {
      const k = (await nacitajZdroj(`data/${v.subor}.json`))[v.kluc];
      if (toto !== poradie) return;
      $('legenda').replaceChildren(nadpisLegendy(v), el('small', { textContent: v.jednotka }), el('div', { className: 'pasy' }, ...k.kategorie.map(([f, t]) => vzorka(f, t, 'plocha')).reverse()));
      if (k.spolu) $('popis').textContent = `${v.popis} Slovensko spolu ${cislo(k.spolu[0])}, objasnených ${cislo(k.spolu[1] / k.spolu[0] * 100)} %.`;
      tabulka(v, k.tabulka ?? Object.entries(k.kraje).map(([n, h]) => [`${n} kraj`, h]));
      vrstva.remove();
      const plochy = L.geoJSON(data.okresy, {
        style: ({ properties: p }) => ({ color: '#52514e', weight: 0.8, fillColor: k.kategorie[k.okresy[p.id][0]][0], fillOpacity: kryt }),
        onEachFeature: ({ properties: p }, l) => l.bindTooltip(`${p.nazov}: ${k.kategorie[k.okresy[p.id][0]][1]} (${v.uzemie ?? ''}${k.okresy[p.id][1]})`, { sticky: true }),
      });
      vrstva = L.featureGroup([plochy, ...(k.body ?? []).map(([lat, lon, n, t]) => L.circleMarker([lat, lon], { radius: 6, color: '#fff', weight: 2, fillColor: '#1b1b1a', fillOpacity: 1 }).bindTooltip(`${n}: ${t}`))]);
    } catch (e) {
      console.error(e);
      if (toto === poradie) $('stav').textContent = `Údaje sa nepodarilo načítať (${e.message}).`;
      return;
    }
  } else if (v.typ === 'atlas') {
    ulozAdresu();
    vrstva = obrysy().addTo(mapa);
    try {
      const { hranice, legendy } = await atlas();
      if (toto !== poradie) return;
      $('legenda').replaceChildren(nadpisLegendy(v), el('small', { textContent: v.jednotka }), el('div', { className: 'pasy' }, ...legendy[v.subor].map(([t, png]) => el('span', {}, el('img', { src: `data:image/png;base64,${png}`, alt: '' }), t))));
      vrstva.remove();
      const obraz = L.imageOverlay(`data/voda/${v.subor}.webp`, hranice, { opacity: kryt, attribution: '© ŠGÚDŠ' });
      obraz.on('error', () => { if (aktivna === v) $('stav').textContent = 'Obrázok mapy sa nepodarilo načítať.'; });
      vrstva = L.featureGroup([obraz, obrysy()]);
      vrstva.setOpacity = (x) => obraz.setOpacity(x);
      vrstva.bringToFront = () => vrstva;
      if (poloha) vodaMiesta(poloha);
    } catch (e) {
      console.error(e);
      if (toto === poradie) $('stav').textContent = `Atlas sa nepodarilo načítať (${e.message}).`;
      return;
    }
  } else if (v.typ === 'odkaz') {
    $('stav').textContent = 'Pre túto látku nie sú otvorené údaje, použite odkazy nižšie.';
    vrstva = obrysy();
  } else if (v.typ === 'ovzdusie') {
    ulozAdresu();
    vrstva = obrysy().addTo(mapa);
    try {
      const o = await ovzdusie.vrstva(v.id, obdobie, kryt);
      if (toto !== poradie) return;
      const volba = (x) => el('option', { value: x, textContent: o.nazovObdobia(x) + (x === '2025' && o.raster ? ', mapa a stanice' : '') });
      $('obdobie').replaceChildren(el('optgroup', { label: 'Roky' }, ...o.obdobia.roky.map(volba)), el('optgroup', { label: 'Mesiace' }, ...o.obdobia.mesiace.map(volba)));
      $('obdobie').value = o.obdobie;
      $('obdobie-riadok').hidden = false;
      $('legenda').replaceChildren(...o.legenda);
      if ($('kurzor')) Object.assign($('kurzor'), { raster: o.raster, desatiny: v.desatiny });
      tabulka(v, o.hodnoty.sort((a, b) => b[1] - a[1]));
      vrstva.remove();
      vrstva = L.featureGroup([obrysy(), ...o.casti]);
      vrstva.setOpacity = (x) => o.obraz?.setOpacity(x);
      vrstva.bringToFront = () => vrstva;
    } catch (e) {
      console.error(e);
      if (toto === poradie) $('stav').textContent = `Údaje o ovzduší sa nepodarilo načítať (${e.message}).`;
      return;
    }
  } else if (v.typ === 'cenova') {
    ulozAdresu();
    vrstva = obrysy().addTo(mapa);
    try {
      const vsetky = await ponuky();
      if (toto !== poradie) return;
      const bunky = cenovaMriezka(vsetky, mapa.getZoom());
      vrstva.remove();
      if (!bunky.length) { $('stav').textContent = 'Zdroj neobsahuje žiadne ponuky na predaj.'; vrstva = obrysy(); } else {
        const ukazka = suUkazkove(vsetky);
        if (ukazka) $('stav').textContent = 'UKÁŽKOVÉ ÚDAJE. Ceny sú vymyslené, kým projekt mapa-nehnutelnosti nemá skutočné ponuky.';
        const st = stupnica(bunky.map((b) => b.cena), FARBY[v.farby]);
        legenda(st, v, ...(ukazka ? [el('b', { className: 'pozor', textContent: 'Ukážkové údaje' })] : []));
        vrstva = L.featureGroup([obrysy(), ...bunky.map((b) => L.rectangle(b.hranice, { color: '#fff', weight: 1, fillColor: st.farba(b.cena), fillOpacity: kryt })
          .bindTooltip(`${cislo(b.cena)} €/m², priemer z ${b.pocet} ${b.pocet === 1 ? 'ponuky' : 'ponúk'}${ukazka ? ' (ukážka)' : ''}`, { sticky: true }))]);
      }
    } catch (e) {
      console.error(e);
      if (toto === poradie) $('stav').textContent = `Cenovú mapu sa nepodarilo načítať (${e.message}).`;
      return;
    }
  } else {
    if (v.vzorky) $('legenda').replaceChildren(nadpisLegendy(v), el('div', { className: 'pasy' }, ...v.vzorky.map(([f, t]) => vzorka(f, t, 'plocha')), vzorka('transparent', 'bez prejavu sucha', 'plocha obrys')));
    const dlazdice = v.typ === 'wms' ? L.tileLayer.wms(v.url, { layers: v.vrstva, format: 'image/png', transparent: true, uppercase: true, tileSize: 512, opacity: kryt, attribution: v.autor, bounds: HRANICE }) : new ArcGis(v.url, { tileSize: 512, opacity: kryt, minZoom: v.minZoom ?? 6, bounds: HRANICE, attribution: v.skupina === 'Voda' && v.id === 'povodne' ? '© SVP, š. p.' : '© ŠGÚDŠ' });
    let nacitane = 0;
    dlazdice.on('tileload', () => { nacitane++; $('stav').textContent = ''; });
    dlazdice.on('tileerror', () => { if (!nacitane && aktivna === v) $('stav').textContent = 'Mapová služba poskytovateľa neodpovedá. Skúste neskôr alebo otvorte zdroj.'; });
    if (v.typ === 'arcgis') legendaArcGis(v);
    if (v.minZoom > mapa.getZoom()) $('stav').textContent = 'Priblížte mapu, vrstva sa zobrazí v podrobnejšej mierke.';
    vrstva = L.featureGroup([dlazdice, obrysy()]);
    vrstva.setOpacity = (x) => dlazdice.setOpacity(x);
  }
  vrstva.addTo(mapa);
  energia?.dopredu();
  znacka?.bringToFront();
  ulozAdresu();
}

function ulozAdresu() {
  const q = new URLSearchParams({ vrstva: aktivna.id });
  if (poloha) { q.set('lat', poloha.lat.toFixed(4)); q.set('lon', poloha.lon.toFixed(4)); }
  if (obdobie && aktivna.typ === 'ovzdusie') q.set('obdobie', obdobie);
  if (energia?.aktivne().length) q.set('siet', energia.aktivne().join(','));
  history.replaceState(null, '', `#${q}`);
}

function vyberMiesto(lat, lon, presnost = null) {
  kruh?.remove();
  $('gps-stav').textContent = '';
  const f = data.okresy.features.find((x) => bodVOkrese([lon, lat], x.geometry.coordinates));
  if (!f) {
    poloha = null;
    znacka?.remove();
    $('okres').value = '';
    $('miesto-cena').replaceChildren();
    $('miesto-ovzdusie').replaceChildren();
    $('miesto-voda').replaceChildren();
    $('miesto').replaceChildren(el('p', { textContent: 'Bod je mimo územia Slovenska.' }));
    vypocetFv();
    return;
  }
  if (presnost) kruh = L.circle([lat, lon], { radius: presnost, weight: 1, color: '#1c5cab', fillOpacity: 0.12, interactive: false }).addTo(mapa);
  poloha = { lat, lon, presnost };
  znacka?.remove();
  znacka = L.circleMarker([lat, lon], { radius: 8, color: '#fff', weight: 2, fillColor: '#1b1b1a', fillOpacity: 1, interactive: false }).addTo(mapa);
  const p = data.pv ? { ...f.properties, ...vyskaMiesta(data.pv, lat, lon) } : f.properties;
  poloha.p = p;
  $('okres').value = p.id;
  $('miesto').replaceChildren(
    el('p', { textContent: `Okres ${p.nazov}, ${cislo(lat, 4)} s. š., ${cislo(lon, 4)} v. d.` }),
    el('table', {}, el('tbody', {}, ...navrhTried(p).map((t) =>
      el('tr', {}, el('td', {}, el('strong', { textContent: t.trieda ?? '–' })), el('td', {}, t.vplyv, el('div', { className: 'pozn', textContent: t.dovod })))))),
    el('p', { className: 'pozn', textContent: 'Návrh pre vonkajší priestor z jedného bodu okresu. Triedy overte v platnej norme.' }));
  ovzdusieMiesta(poloha);
  vodaMiesta(poloha);
  cenaMiesta(p.id);
  vypocetFv();
  ulozAdresu();
}

async function ovzdusieMiesta({ lat, lon }) {
  const ciel = $('miesto-ovzdusie');
  ciel.replaceChildren();
  try {
    const h = await ovzdusie.miesto(lat, lon);
    if (poloha?.lat !== lat || poloha?.lon !== lon || !h.length) return;
    poloha.ovzdusie = h;
    const tab = (hlava, riadky) => el('table', {}, el('thead', {}, el('tr', {}, ...hlava.map((t, i) => el('th', { textContent: t, className: i ? 'c' : '' })))), el('tbody', {}, ...riadky.map((r) => el('tr', {}, ...r.map((t, i) => el('td', { textContent: t, className: i ? 'c' : '' }))))));
    const vysl = el('div', { role: 'status' });
    const tl = el('button', { type: 'button', textContent: 'Predpoveď ovzdušia na 48 hodín', onclick: async () => {
      tl.disabled = true;
      vysl.textContent = 'Načítavam predpoveď…';
      try {
        const p = await ovzdusie.predpoved(lat, lon);
        vysl.replaceChildren(tab(['µg/m³', 'teraz', 'najviac'], p.map((x) => [x.nazov, cislo(x.teraz, x.desatiny), cislo(x.max, x.desatiny)])), el('p', { className: 'pozn', textContent: 'Model CAMS cez Open-Meteo, krok asi 10 km.' }));
      } catch (e) { console.error(e); vysl.textContent = `Predpoveď sa nepodarilo načítať (${e.message}).`; tl.disabled = false; }
    } });
    ciel.replaceChildren(el('h3', { textContent: 'Ovzdušie v mieste' }), tab(['µg/m³', 'rok 2025', 'limit od 2030'], h.map((x) => [`${x.nazov}${x.spresnene ? '' : ' *'}`, cislo(x.hodnota, x.desatiny), x.limit ? cislo(x.limit) : '–'])),
      el('p', { className: 'pozn', textContent: 'Odhad z modelu a meraní, nie meranie na mieste. * len orientačný model.' }), tl, vysl);
  } catch (e) { console.error(e); } // doplnkový údaj, bez neho aplikácia funguje ďalej
}

/** Rozbor sa stiahne sám len pri vrstve podzemnej vody, inak po stlačení tlačidla (asi 1,2 MB). */
async function vodaMiesta({ lat, lon }, hned = aktivna.typ === 'atlas') {
  const ciel = $('miesto-voda');
  if (!hned) return ciel.replaceChildren(el('button', { type: 'button', textContent: 'Rozbor podzemnej vody', onclick: () => vodaMiesta({ lat, lon }, true) }));
  ciel.replaceChildren(el('p', { textContent: 'Načítavam rozbor vody…' }));
  try {
    const r = await rozbor(lat, lon);
    if (poloha?.lat !== lat || poloha?.lon !== lon) return;
    const tab = (riadky) => el('table', {}, el('tbody', {}, ...riadky.map((b) => el('tr', {}, ...b.map((t, i) => el('td', { textContent: t, className: i ? 'c' : '' }))))));
    const h = (id) => [UKAZOVATELE[id][0], `${r[id].toLocaleString('sk-SK')} ${UKAZOVATELE[id][1]}`];
    const hlavne = ['mineralizacia', 'ph', 'co2', 'so4', 'cl'];
    if (aktivna.typ === 'atlas' && r[aktivna.subor] !== undefined && ![...hlavne, 'tvrdost'].includes(aktivna.subor)) hlavne.push(aktivna.subor);
    ciel.replaceChildren(el('h3', { textContent: 'Podzemná voda v okolí' }),
      tab([['Tvrdosť', `${cislo(r.tvrdost, 2)} mmol/l = ${cislo(r.tvrdost * 5.6, 1)} °dH`], ['Hodnotenie', trieda(r.tvrdost)], ['Vodivosť', `${cislo(r.vodivost)} µS/cm`], ...hlavne.map(h)]),
      el('details', {}, el('summary', { textContent: 'Celý rozbor' }), tab(Object.keys(UKAZOVATELE).filter((id) => r[id] !== undefined).map(h))),
      el('p', { className: 'pozn', textContent: `Najbližšia vzorka: ${r.miesto} (${r.zdroj}), ${cislo(r.km, 1)} km od miesta. Prevažne z rokov 1991 – 1994, © ŠGÚDŠ. Na pozemku ju treba overiť rozborom.` }));
  } catch (e) { console.error(e); ciel.replaceChildren(el('p', { textContent: `Rozbor vody sa nepodarilo načítať (${e.message}).` })); }
}

async function cenaMiesta(idOkresu) {
  const ciel = $('miesto-cena'), kraj = krajOkresu(idOkresu);
  try {
    const nbs = await ceny();
    if (poloha?.p.id !== idOkresu) return;
    const zmena = nbs.change?.[kraj];
    ciel.replaceChildren(el('p', { textContent: `Bývanie, ${kraj} kraj: ${cislo(nbs.values[kraj])} €/m²${Number.isFinite(zmena) ? `, medziročne ${zmena > 0 ? '+' : ''}${cislo(zmena * 100, 1)} %` : ''}` }),
      el('p', { className: 'pozn', textContent: `Priemerná ponuková cena, ${nbs.period}, NBS` }));
  } catch { ciel.replaceChildren(); } // doplnkový údaj, bez neho aplikácia funguje ďalej
}

/** Zameria zariadenie. Vráti text chyby, alebo null pri úspechu. */
async function zameraj() {
  if (!navigator.geolocation || !window.isSecureContext) return 'Poloha je dostupná len cez https a v prehliadači, ktorý ju podporuje.';
  try {
    const { coords: c } = await new Promise((ok, zle) => navigator.geolocation.getCurrentPosition(ok, zle, { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 }));
    vyberMiesto(c.latitude, c.longitude, c.accuracy);
    if (!poloha) return 'Zameraná poloha je mimo územia Slovenska.';
    mapa.setView([c.latitude, c.longitude], c.accuracy > 2000 ? 11 : 15);
    return null;
  } catch (e) {
    return { 1: 'Prístup k polohe je zakázaný. Povoľte ho v nastaveniach prehliadača alebo kliknite do mapy.', 2: 'Polohu sa nepodarilo zistiť. Skúste to vonku alebo kliknite do mapy.', 3: 'Zisťovanie polohy trvalo príliš dlho. Skúste to znova.' }[e.code] ?? e.message;
  }
}

function vypocetFv() {
  const ciel = $('fv-vysledok');
  const form = $('fv');
  if (!data.pv) return ciel.replaceChildren(el('p', { textContent: 'Chýba súbor data/pv-grid.json.' }));
  if (!poloha) return ciel.replaceChildren(el('p', { textContent: 'Vyberte miesto v mape.' }));
  if (!form.checkValidity()) return ciel.replaceChildren(el('p', { textContent: 'Skontrolujte zadané hodnoty.' }));
  const vstup = Object.fromEntries([...new FormData(form)].map(([k, x]) => [k, Number(x)]));
  const r = vyroba(data.pv, { ...poloha, ...vstup });
  const max = Math.max(...r.mesiace);
  const stlpce = r.mesiace.map((m, i) => {
    const h = max ? (m / max) * 90 : 0;
    const x = i * 27 + 3;
    return `<rect class="stlpec" x="${x}" y="${105 - h}" width="22" height="${h}" rx="3" fill="#1c5cab"><title>${MESIACE[i]}: ${cislo(m)} kWh</title></rect><text x="${x + 11}" y="120">${MESIACE[i]}</text>${m === max ? `<text x="${x + 11}" y="11">${cislo(m)}</text>` : ''}`;
  }).join('');
  ciel.innerHTML = `<p class="suma">${cislo(r.rok)} kWh za rok</p><p class="pozn">${cislo(r.rok / vstup.kwp)} kWh na 1 kWp</p>
    <svg viewBox="0 0 326 124" role="img" aria-label="Mesačná výroba v kWh"><line x1="0" x2="326" y1="105" y2="105" stroke="#dddcd6"/>${stlpce}</svg>
    <details><summary>Mesačné hodnoty</summary><table><tbody>${r.mesiace.map((m, i) => `<tr><td>${MESIACE[i]}</td><td class="c">${cislo(m)} kWh</td></tr>`).join('')}</tbody></table></details>
    <p class="pozn">Dlhodobý priemer 1994 – 2018, Solargis. Vplyv sklonu a orientácie je vlastný výpočet, najmenej presný pri severných plochách. Tienenie budovami a stromami nie je zahrnuté.</p>`;
}

try {
  data = await nacitaj();
  const skupiny = Map.groupBy ? Map.groupBy(VRSTVY, (v) => v.skupina) : VRSTVY.reduce((m, v) => m.set(v.skupina, [...(m.get(v.skupina) ?? []), v]), new Map());
  $('vrstva').append(...[...skupiny].map(([n, vs]) => el('optgroup', { label: n }, ...vs.map((v) => el('option', { value: v.id, textContent: v.nazov })))));
  $('okres').append(...data.okresy.features.map((f) => f.properties).sort((a, b) => a.nazov.localeCompare(b.nazov, 'sk')).map((p) => el('option', { value: p.id, textContent: p.nazov })));

  $('vrstva').onchange = (e) => zobraz(e.target.value);
  $('obdobie').onchange = (e) => { obdobie = e.target.value; zobraz(aktivna.id); };
  $('krytie').oninput = (e) => {
    const x = Number(e.target.value);
    $('legenda-mapy').style.setProperty('--kryt', x);
    if (vrstva?.setOpacity) vrstva.setOpacity(x);
    else zobraz(aktivna.id);
  };
  $('okres').onchange = (e) => {
    const f = data.okresy.features.find((x) => String(x.properties.id) === e.target.value);
    if (!f) return;
    const [lon, lat] = f.properties.bod;
    vyberMiesto(lat, lon);
    mapa.fitBounds(L.geoJSON(f).getBounds(), { maxZoom: 11 });
  };
  $('gps').onclick = async () => {
    $('gps').disabled = true;
    $('gps-stav').textContent = 'Zisťujem polohu…';
    const chyba = await zameraj();
    $('gps-stav').textContent = chyba ?? `Presnosť približne ${cislo(poloha.presnost)} m.`;
    $('gps').disabled = false;
  };
  const pruvodca = vytvorPruvodcu({ el, dajMiesto: () => poloha, dajOkresy: () => data.okresy, zameraj });
  $('otvor-protokol').onclick = () => pruvodca.otvor();
  $('fv').oninput = vypocetFv;
  $('fv').onsubmit = (e) => e.preventDefault();
  mapa.on('zoomend', () => { if (aktivna?.typ === 'cenova') zobraz(aktivna.id); });
  mapa.on('click', (e) => vyberMiesto(e.latlng.lat, e.latlng.lng));

  const q = new URLSearchParams(location.hash.slice(1));
  ovzdusie = vytvorOvzdusie({ mapa, el, cislo, data });
  obdobie = q.get('obdobie');
  energia = vytvorEnergiu({ mapa, el, cislo, zmena: ulozAdresu });
  const lat = parseFloat(q.get('lat')), lon = parseFloat(q.get('lon'));
  zobraz(q.get('vrstva') ?? (data.pv ? 'fv' : 'burky'));
  if (Number.isFinite(lat) && Number.isFinite(lon)) vyberMiesto(lat, lon);
  else vypocetFv();
  energia.zapni((q.get('siet') ?? '').split(','));
} catch (e) {
  console.error(e);
  $('stav').textContent = `Údaje sa nepodarilo načítať: ${e.message}`;
}
