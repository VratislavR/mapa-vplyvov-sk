import { VRSTVY, FARBY } from './layers.js';
import { nacitaj, bodVOkrese } from './data.js';
import { navrhTried } from './classify.js';
import { vyroba, vyskaMiesta } from './solar.js';
import { vytvorEnergiu } from './energia.js';
import { ceny, kraje, krajOkresu } from './projekty.js';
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

const mapa = L.map('mapa', { minZoom: 6, maxZoom: 17, renderer: L.canvas({ tolerance: 4, padding: 0.3 }) }).fitBounds(HRANICE);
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

let data, energia, vrstva, aktivna = null, poloha = null, znacka = null, kruh = null;

function stupnica(hodnoty, farby, obratene) {
  const min = Math.min(...hodnoty), max = Math.max(...hodnoty);
  const f = obratene ? [...farby].reverse() : farby;
  const krok = (max - min) / f.length || 1;
  return { f, min, krok, farba: (v) => f[Math.min(f.length - 1, Math.floor((v - min) / krok))] };
}

function legenda(st, v) {
  const d = v.desatiny ?? 0;
  const pasy = st.f.map((farba, i) => {
    const i2 = el('i');
    i2.style.background = farba;
    return el('span', {}, i2, cislo(st.min + i * st.krok, d));
  });
  $('legenda').replaceChildren(el('div', { className: 'leg' }, ...pasy), el('p', { className: 'pozn', textContent: `${v.jednotka}; číslo je dolná hranica farby` }));
}

function tabulka(v, riadky) {
  $('tabulka').hidden = !riadky.length;
  $('tabulka').lastElementChild.replaceChildren(el('table', {}, el('tbody', {}, ...riadky.map(([n, h]) =>
    el('tr', {}, el('td', { textContent: n }), el('td', { className: 'c', textContent: cislo(h, v.desatiny ?? 0) }))))));
}

const obrysy = () => L.geoJSON(data.okresy, { interactive: false, style: { color: '#52514e', weight: 0.8, fill: false } });

async function zobraz(id) {
  const v = VRSTVY.find((x) => x.id === id) ?? VRSTVY[0];
  vrstva?.remove();
  vrstva = null;
  aktivna = v;
  $('vrstva').value = v.id;
  $('popis').textContent = v.popis;
  $('stav').textContent = '';
  $('legenda').replaceChildren();
  tabulka(v, []);
  $('odkazy').replaceChildren(...(v.odkazy ?? []).flatMap(([t, h], i) => [i ? ' · ' : 'Zdroje: ', el('a', { href: h, target: '_blank', rel: 'noopener', textContent: t })]));
  const kryt = Number($('krytie').value);

  if (v.typ === 'okres' || v.typ === 'kraj') {
    let uzemie = data.okresy;
    if (v.typ === 'kraj') {
      ulozAdresu();
      vrstva = obrysy().addTo(mapa);
      try {
        const k = await kraje();
        if (aktivna !== v) return; // medzičasom bola zvolená iná vrstva
        uzemie = k.geojson;
        $('popis').textContent = `${v.popis} Obdobie: ${k.obdobie}.`;
      } catch (e) {
        console.error(e);
        if (aktivna === v) $('stav').textContent = `Ceny bývania sa nepodarilo načítať (${e.message}).`;
        return;
      }
      vrstva.remove();
    }
    const okresy = uzemie.features.map((f) => f.properties).filter((p) => Number.isFinite(p[v.pole]));
    const st = okresy.length ? stupnica(okresy.map((p) => p[v.pole]), FARBY[v.farby], v.obratene) : null;
    if (st) legenda(st, v);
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
  } else {
    if (v.vzorky) $('legenda').replaceChildren(el('div', { className: 'vzorky' }, ...v.vzorky.map(([f, t]) => { const i = el('i', { className: 'gula' }); i.style.background = f; return el('span', {}, i, t); })));
    const dlazdice = v.typ === 'wms' ? L.tileLayer.wms(v.url, { layers: v.vrstva, format: 'image/png', transparent: true, uppercase: true, tileSize: 512, opacity: kryt, attribution: v.autor, bounds: HRANICE }) : new ArcGis(v.url, { tileSize: 512, opacity: kryt, minZoom: v.minZoom ?? 6, bounds: HRANICE, attribution: v.skupina === 'Voda' && v.id === 'povodne' ? '© SVP, š. p.' : '© ŠGÚDŠ' });
    let nacitane = 0;
    dlazdice.on('tileload', () => { nacitane++; $('stav').textContent = ''; });
    dlazdice.on('tileerror', () => { if (!nacitane && aktivna === v) $('stav').textContent = 'Mapová služba poskytovateľa neodpovedá. Skúste neskôr alebo otvorte zdroj.'; });
    if (v.typ === 'arcgis') $('legenda').replaceChildren(el('p', { className: 'pozn' }, el('a', { href: `${v.url}/legend`, target: '_blank', rel: 'noopener', textContent: 'Legenda poskytovateľa' })));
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
    el('p', { className: 'pozn', textContent: 'Návrh pre vonkajší priestor z jedného bodu okresu. Triedy overte v platnej norme.' }), ...ovzdusieMiesta(lat, lon));
  cenaMiesta(p.id);
  vypocetFv();
  ulozAdresu();
}

function ovzdusieMiesta(lat, lon) {
  const n = (data.ovzdusie?.stanice ?? []).map((s) => ({ s, km: mapa.distance([lat, lon], [s.lat, s.lon]) / 1000 })).sort((a, b) => a.km - b.km)[0];
  if (!n) return [];
  const latky = [['pm10', 'PM10'], ['pm25', 'PM2,5'], ['no2', 'NO₂'], ['so2', 'SO₂']].filter(([k]) => n.s[k] !== undefined).map(([k, t]) => `${t} ${cislo(n.s[k], 1)}`);
  return [el('p', { textContent: `Ovzdušie: ${latky.join(', ')} µg/m³` }), el('p', { className: 'pozn', textContent: `Ročný priemer ${data.ovzdusie.rok}, najbližšia stanica ${n.s.nazov}, ${cislo(n.km)} km` })];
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
  $('krytie').oninput = (e) => {
    const x = Number(e.target.value);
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
  mapa.on('click', (e) => vyberMiesto(e.latlng.lat, e.latlng.lng));

  const q = new URLSearchParams(location.hash.slice(1));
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
