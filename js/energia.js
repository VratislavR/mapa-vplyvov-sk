// Elektrizačná sústava ako prekryvné vrstvy nad ľubovoľnou tematickou mapou.
import { ENERGIA, nacitajZdroj } from './projekty.js';

export const VRSTVY_SIETE = [['vedenia', 'Vedenia'], ['rozvodne', 'Rozvodne'], ['elektrarne', 'Elektrárne'], ['datacentra', 'Dátové centrá'], ['toky', 'Cezhraničné toky a výroba']];
const NAPATIA = [[400, '#e15759', '400 kV'], [220, '#59a14f', '220 kV'], [110, '#4e79a7', '110 kV'], [0, '#6b7280', 'menej ako 110 kV alebo neznáme']];
const ZDROJE = { nuclear: ['#af7aa1', 'jadro'], hydro: ['#4e79a7', 'voda'], solar: ['#edc948', 'slnko'], wind: ['#76b7b2', 'vietor'], gas: ['#f28e2b', 'plyn'],
  coal: ['#6b7280', 'uhlie'], biomass: ['#59a14f', 'biomasa'], biogas: ['#8cd17d', 'bioplyn'], battery: ['#9c755f', 'batéria'], '': ['#bab0ac', 'iné alebo neuvedené'] };
const MIX = { Nuclear: 'jadro', 'Hydro Run-of-River': 'voda, prietokové', 'Hydro water reservoir': 'voda, nádrže', 'Hydro pumped storage': 'prečerpávacie', 'Fossil gas': 'plyn',
  'Fossil brown coal / lignite': 'hnedé uhlie', 'Fossil hard coal': 'čierne uhlie', 'Fossil oil': 'ropa', Biomass: 'biomasa', 'Wind onshore': 'vietor', Solar: 'slnko',
  Others: 'iné', 'Other renewables': 'iné obnoviteľné', Waste: 'odpad', Geothermal: 'geotermálna' };
const HRANICE = { 'Czech Republic': ['CZ', [48.95, 17.35]], Poland: ['PL', [49.45, 20.2]], Hungary: ['HU', [47.98, 19.3]], Ukraine: ['UA', [48.62, 22.35]] };
const POLIA = { name: 'Názov', operator: 'Prevádzkovateľ', kv: 'Napätie', mw: 'Výkon', source: 'Zdroj', cables: 'Počet vodičov' };
const MIN_ZOOM_NN = 11; // 22 000 úsekov nízkeho a vysokého napätia sa kreslí až zblízka a len vo výreze

const pasmo = (kv) => NAPATIA.find(([min]) => kv >= min);
const zdroj = (s) => ZDROJE[s] ?? ZDROJE[''];

/** Kladná hodnota je dovoz na Slovensko, záporná vývoz (formát Energy-Charts). */
export function saldo(flows) {
  const gw = Object.values(flows).reduce((a, b) => a + b, 0);
  return { gw: Math.abs(gw), popis: gw < 0 ? 'čistý vývoz' : 'čistý dovoz' };
}
export const jeStare = (t, teraz = Date.now()) => teraz - t * 1000 > 3 * 3600_000;
export const vyznacene = (v, [z, j, vy, s]) => v[0] <= vy && v[2] >= z && v[1] <= s && v[3] >= j;
const ohranicenie = (c) => c.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);

export function vytvorEnergiu({ mapa, el, cislo, zmena }) {
  const panel = document.getElementById('siet-info'), stav = document.getElementById('siet-stav');
  const aktivne = new Set(), skupiny = new Map();
  let useky = null;
  const ATRIB = 'sieť © OpenStreetMap (ODbL)';

  function okno(p, druh) {
    const hodnota = (k) => (k === 'kv' ? (p.kv ? `${cislo(p.kv)} kV` : null) : k === 'mw' ? (p.mw ? `${cislo(p.mw, p.mw < 10 ? 1 : 0)} MW` : null) : k === 'source' ? zdroj(p.source)[1] : p[k]);
    const riadky = Object.keys(POLIA).filter((k) => (k !== 'source' || druh === 'Elektráreň') && hodnota(k));
    const id = String(p.id).includes('/') ? p.id : `way/${p.id}`;
    return el('div', {}, el('strong', { textContent: druh }),
      el('table', {}, el('tbody', {}, ...riadky.map((k) => el('tr', {}, el('td', { textContent: POLIA[k] }), el('td', { textContent: hodnota(k) }))))),
      el('a', { href: `https://www.openstreetmap.org/${id}`, target: '_blank', rel: 'noopener', textContent: 'Otvoriť v OpenStreetMap' }));
  }

  const ciara = (u) => {
    const kv = u.p.kv;
    return L.polyline(u.body, { color: pasmo(kv)[1], weight: kv >= 400 ? 3.5 : kv >= 220 ? 3 : kv >= 110 ? 2 : 1.2, attribution: ATRIB, bubblingMouseEvents: false })
      .bindPopup(() => okno(u.p, u.p.line === 'cable' ? 'Kábel' : 'Vedenie'));
  };
  const nizke = L.featureGroup();
  function kresliNizke() {
    nizke.clearLayers();
    if (!useky || !aktivne.has('vedenia') || mapa.getZoom() < MIN_ZOOM_NN) return;
    const b = mapa.getBounds().pad(0.1), vyrez = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()];
    for (const u of useky) if (u.p.kv < 110 && vyznacene(u.hr, vyrez)) nizke.addLayer(ciara(u));
    dopredu();
  }
  mapa.on('moveend', kresliNizke);

  const body = async (druh, fn) => L.featureGroup((await nacitajZdroj(`${ENERGIA}/points.json`)).features.filter((f) => f.properties.kind === druh)
    .map((f) => fn(f.properties, [...f.geometry.coordinates].reverse())));
  const kruh = (at, polomer, vypln, obrys, hrubka) => L.circleMarker(at, { radius: polomer, fillColor: vypln, fillOpacity: 0.9, color: obrys, weight: hrubka, attribution: ATRIB, bubblingMouseEvents: false });

  const tvorba = {
    async vedenia() {
      const d = await nacitajZdroj(`${ENERGIA}/lines.json`);
      useky ??= d.features.map((f) => ({ p: f.properties, body: f.geometry.coordinates.map(([x, y]) => [y, x]), hr: ohranicenie(f.geometry.coordinates) }));
      return L.featureGroup([...useky.filter((u) => u.p.kv >= 110).sort((a, b) => a.p.kv - b.p.kv).map(ciara), nizke]);
    },
    rozvodne: () => body('substation', (p, at) => kruh(at, p.kv >= 400 ? 7 : p.kv >= 220 ? 6 : p.kv >= 110 ? 4 : 2.5, '#fff', pasmo(p.kv)[1], 2).bindPopup(() => okno(p, 'Rozvodňa'))),
    elektrarne: () => body('plant', (p, at) => kruh(at, 4 + Math.min(14, Math.sqrt(p.mw ?? 1) * 0.33), zdroj(p.source)[0], '#1b1b1a', 1).bindPopup(() => okno(p, 'Elektráreň'))),
    datacentra: () => body('datacenter', (p, at) => kruh(at, 6, '#38bdf8', '#0c4a6e', 2).bindPopup(() => okno(p, 'Dátové centrum'))),
    async toky() {
      const { t, flows } = await nacitajZdroj(`${ENERGIA}/flows.json`);
      return L.featureGroup(Object.entries(flows).filter(([n]) => HRANICE[n]).map(([n, gw]) => {
        const [kod, at] = HRANICE[n];
        const text = gw < 0 ? `SK → ${kod} ${cislo(-gw, 2)} GW` : `${kod} → SK ${cislo(gw, 2)} GW`;
        return L.marker(at, { interactive: false, keyboard: false, attribution: 'toky Energy-Charts (ENTSO-E)', icon: L.divIcon({ className: 'tok', iconSize: null, html: el('span', { className: jeStare(t) ? 'stare' : gw < 0 ? 'vyvoz' : 'dovoz', textContent: text }) }) });
      }));
    },
  };

  const legenda = document.getElementById('siet-legenda');
  const vzorka = (farba, text, gula) => { const i = el('i', { className: gula ? 'gula' : '' }); i.style.background = farba; return el('span', {}, i, text); };
  async function kresliPanel() {
    const casti = [], leg = [];
    if (aktivne.has('vedenia') || aktivne.has('rozvodne')) leg.push(el('strong', { textContent: 'Napätie vedení a rozvodní' }), el('div', { className: 'pasy' }, ...NAPATIA.map(([, f, t]) => vzorka(f, t))));
    if (aktivne.has('vedenia')) casti.push(el('p', { className: 'pozn', textContent: 'Vedenia pod 110 kV sa zobrazia po priblížení.' }));
    if (aktivne.has('elektrarne')) leg.push(el('strong', { textContent: 'Zdroj elektrárne' }), el('small', { textContent: 'väčší kruh, väčší výkon' }), el('div', { className: 'pasy dva' }, ...Object.values(ZDROJE).map(([f, t]) => vzorka(f, t, true))));
    if (aktivne.has('datacentra')) leg.push(el('div', { className: 'pasy' }, vzorka('#38bdf8', 'dátové centrum', true)));
    if (aktivne.has('toky')) leg.push(el('strong', { textContent: 'Cezhraničné toky' }), el('div', { className: 'pasy' }, vzorka('#a94e18', 'vývoz', true), vzorka('#1c5cab', 'dovoz', true), vzorka('#5c5b57', 'staršie ako 3 hodiny', true)));
    legenda.replaceChildren(...leg);
    if (aktivne.has('toky')) {
      const [f, m] = await Promise.all(['flows', 'mix'].map((x) => nacitajZdroj(`${ENERGIA}/${x}.json`)));
      const cas = (t) => new Date(t * 1000).toLocaleString('sk-SK', { dateStyle: 'medium', timeStyle: 'short' });
      const s = saldo(f.flows), zostava = Object.entries(m.mix).sort((a, b) => b[1] - a[1]), spolu = zostava.reduce((a, [, v]) => a + v, 0);
      if (jeStare(f.t) || jeStare(m.t)) casti.push(el('p', { className: 'navrh', textContent: 'Toky a výroba nie sú aktuálne, pozrite čas merania.' }));
      casti.push(el('p', { textContent: `Toky ${cas(f.t)}: ${s.popis} ${cislo(s.gw, 2)} GW. Spotreba ${cas(m.t)}: ${cislo(m.load / 1000, 2)} GW.` }),
        el('details', {}, el('summary', { textContent: `Výroba podľa zdroja, spolu ${cislo(spolu)} MW` }),
          el('table', {}, el('tbody', {}, ...zostava.map(([k, v]) => el('tr', {}, el('td', { textContent: MIX[k] ?? k }), el('td', { className: 'c', textContent: `${cislo(v)} MW` })))))));
    }
    panel.replaceChildren(...casti);
  }

  function dopredu() { for (const id of ['vedenia', 'rozvodne', 'elektrarne', 'datacentra']) if (aktivne.has(id)) skupiny.get(id)?.bringToFront(); }

  async function prepni(id, zapnut) {
    if (zapnut) aktivne.add(id); else aktivne.delete(id);
    zmena();
    stav.textContent = '';
    try {
      if (zapnut) {
        if (!skupiny.has(id)) { stav.textContent = 'Načítavam údaje o sieti…'; skupiny.set(id, await tvorba[id]()); stav.textContent = ''; }
        if (aktivne.has(id)) skupiny.get(id).addTo(mapa); // medzičasom mohla byť vypnutá
      } else skupiny.get(id)?.remove();
      if (id === 'vedenia') kresliNizke();
      dopredu();
      await kresliPanel();
    } catch (e) {
      console.error(e);
      aktivne.delete(id);
      document.querySelector(`#siet input[value="${id}"]`).checked = false;
      stav.textContent = `Údaje o sieti sa nepodarilo načítať (${e.message}).`;
      zmena();
    }
  }

  document.getElementById('siet').append(...VRSTVY_SIETE.map(([id, nazov]) =>
    el('label', {}, el('input', { type: 'checkbox', value: id, onchange: (e) => prepni(id, e.target.checked) }), nazov)));
  return {
    aktivne: () => [...aktivne], dopredu,
    zapni: (ids) => Promise.all(VRSTVY_SIETE.filter(([id]) => ids.includes(id)).map(([id]) => { document.querySelector(`#siet input[value="${id}"]`).checked = true; return prepni(id, true); })),
  };
}
