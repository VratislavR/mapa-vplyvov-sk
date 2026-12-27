// Kvalita ovzdušia: súvislá mapa roka 2025, stanice podľa rokov a mesiacov, graf stanice a predpoveď.
import { nacitajZdroj } from './projekty.js';

const PRIECINOK = 'data/ovzdusie-mapy';
export const ROK_MAPY = '2025';
// rozsah = pevná farebná stupnica, aby sa dali porovnávať obdobia. Limity v µg/m³: vyhláška č. 250/2023 Z. z., smernica (EÚ) 2024/2881 od roku 2030, WHO 2021.
export const LATKY = {
  pm10: { nazov: 'PM10', rozsah: [5, 35], limity: [['ročný limit', 40], ['limit od 2030', 20], ['odporúčanie WHO', 15]], predpoved: 'pm10' },
  pm25: { nazov: 'PM2,5', rozsah: [3, 25], limity: [['ročný limit', 20], ['limit od 2030', 10], ['odporúčanie WHO', 5]], predpoved: 'pm2_5' },
  o3: { nazov: 'Ozón O₃', rozsah: [40, 110], limity: [], pozn: 'Priemer denných 8-hodinových maxím. Cieľová hodnota 120 µg/m³ sa posudzuje podľa počtu dní.', predpoved: 'ozone' },
  no2: { nazov: 'Oxid dusičitý NO₂', rozsah: [0, 35], limity: [['ročný limit', 40], ['limit od 2030', 20], ['odporúčanie WHO', 10]], predpoved: 'nitrogen_dioxide' },
  nox: { nazov: 'Oxidy dusíka NOₓ', rozsah: [0, 60], limity: [['ochrana vegetácie', 30]] },
  so2: { nazov: 'Oxid siričitý SO₂', rozsah: [0, 10], limity: [['ochrana vegetácie', 20], ['ročný limit od 2030', 20]], predpoved: 'sulphur_dioxide' },
  co: { nazov: 'Oxid uhoľnatý CO', rozsah: [200, 800], limity: [], pozn: 'Limit 10 000 µg/m³ platí pre najvyššiu 8-hodinovú hodnotu.', predpoved: 'carbon_monoxide' },
  benzen: { nazov: 'Benzén', rozsah: [0, 2], desatiny: 2, limity: [['ročný limit', 5], ['limit od 2030', 3.4]], pozn: 'Len merania na staniciach, posledný úplný rok je 2024.' },
};
const FARBY = [[255, 255, 204], [254, 217, 118], [253, 141, 60], [227, 26, 28], [128, 0, 38]];

export function farba(v, [min, max]) {
  const t = Math.min(1, Math.max(0, (v - min) / (max - min))) * (FARBY.length - 1);
  const i = Math.min(FARBY.length - 2, Math.floor(t));
  return FARBY[i].map((x, k) => Math.round(x + (FARBY[i + 1][k] - x) * (t - i)));
}
export const pismo = ([r, g, b]) => (0.299 * r + 0.587 * g + 0.114 * b > 140 ? '#1b1b1a' : '#fff');
const rgb = (f) => `rgb(${f.join(',')})`;

/** Hodnota stanice pre obdobie '2024' (rok) alebo '2024-03' (mesiac). */
export function hodnotaStanice(s, latka, obdobie, mesiace) {
  if (obdobie.length === 4) return s.rocne[latka]?.[obdobie] ?? null;
  const [r0, m0] = mesiace.od.split('-').map(Number), [r, m] = obdobie.split('-').map(Number);
  return mesiace.stanice[s.kod]?.[latka]?.[(r - r0) * 12 + m - m0] ?? null;
}
export function obdobia(stanice, latka, mesiace) {
  const roky = new Set(stanice.flatMap((s) => Object.keys(s.rocne[latka] ?? {})));
  const [r0, m0] = mesiace.od.split('-').map(Number), mes = new Set();
  for (const s of Object.values(mesiace.stanice)) s[latka]?.forEach((v, i) => { if (v !== null) { const k = m0 - 1 + i; mes.add(`${r0 + Math.floor(k / 12)}-${String((k % 12) + 1).padStart(2, '0')}`); } });
  return { roky: [...roky].sort().reverse(), mesiace: [...mes].sort().reverse() };
}
/** Riadok a stĺpec rastra; riadky sú rovnomerné v Mercatorovej projekcii. */
export function pixel(lat, lon, [[j, z], [s, v]], sirka, vyska) {
  const y = (a) => Math.log(Math.tan(Math.PI / 4 + (a * Math.PI) / 360));
  const x = Math.floor(((lon - z) / (v - z)) * sirka), r = Math.floor(((y(s) - y(lat)) / (y(s) - y(j))) * vyska);
  return x >= 0 && x < sirka && r >= 0 && r < vyska ? r * sirka + x : -1;
}

const rastre = new Map();
export const metaMap = () => nacitajZdroj(`${PRIECINOK}/mapy.json`);
/** Načíta raster látky; hodnoty sú v odtieňoch sivej, 0 = mimo Slovenska. */
export function raster(latka) {
  if (!rastre.has(latka)) {
    const p = (async () => {
      const meta = await metaMap(), l = meta.latky[latka];
      if (!l) return null;
      const img = new Image();
      img.src = `${PRIECINOK}/${latka}.png`;
      await img.decode();
      const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height), px = new Uint8Array(c.width * c.height);
      for (let i = 0; i < px.length; i++) px[i] = d.data[i * 4];
      const tab = Array.from({ length: 256 }, (_, i) => farba(l.min + (i - 1) * l.krok, LATKY[latka].rozsah));
      for (let i = 0; i < px.length; i++) { const f = tab[px[i]]; d.data.set([f[0], f[1], f[2], px[i] ? 255 : 0], i * 4); }
      x.putImageData(d, 0, 0);
      return { ...l, url: c.toDataURL(), hranice: meta.hranice,
        hodnota(lat, lon) { const i = pixel(lat, lon, meta.hranice, c.width, c.height); return i >= 0 && px[i] ? l.min + (px[i] - 1) * l.krok : null; } };
    })();
    p.catch(() => rastre.delete(latka));
    rastre.set(latka, p);
  }
  return rastre.get(latka);
}
export const mesiaceStanic = () => nacitajZdroj('data/ovzdusie-mesiace.json');

/** Čiara mesačných hodnôt s medzerami. */
export function ciaraGrafu(rad, sirka, vyska, max) {
  let d = '', pero = false;
  rad.forEach((v, i) => {
    if (v === null) { pero = false; return; }
    d += `${pero ? 'L' : 'M'}${((i / (rad.length - 1)) * sirka).toFixed(1)},${(vyska - (v / max) * vyska).toFixed(1)}`;
    pero = true;
  });
  return d;
}

export function vytvorOvzdusie({ mapa, el, cislo, data }) {
  const des = (l) => LATKY[l].desatiny ?? (l === 'co' ? 0 : 1);
  const MES = ['január', 'február', 'marec', 'apríl', 'máj', 'jún', 'júl', 'august', 'september', 'október', 'november', 'december'];
  const nazovObdobia = (o) => (o.length === 4 ? `rok ${o}` : `${MES[Number(o.slice(5)) - 1]} ${o.slice(0, 4)}`);
  const TYP = { B: 'pozaďová', T: 'dopravná', I: 'priemyselná' }, OBLAST = { U: 'mestská', S: 'predmestská', R: 'vidiecka' };

  function legenda(latka, r, obdobie) {
    const l = LATKY[latka], [a, b] = l.rozsah, c = (x) => cislo(x, b - a < 4 ? 1 : 0);
    const pas = el('i', { className: 'prechod' });
    pas.style.background = `linear-gradient(90deg,${FARBY.map(rgb).join(',')})`;
    return [el('strong', { textContent: l.nazov }), el('small', { textContent: `µg/m³, ${nazovObdobia(obdobie)}` }), pas,
      el('div', { className: 'dieliky' }, ...[0, 0.25, 0.5, 0.75, 1].map((t) => el('b', { textContent: `${c(a + t * (b - a))}${t === 1 ? '+' : ''}` }))),
      ...l.limity.map(([n, v]) => el('small', { textContent: `${n}: ${cislo(v, v % 1 ? 1 : 0)}` })), ...(l.pozn ? [el('small', { textContent: l.pozn })] : []),
      ...(r ? [el('small', { textContent: r.spresnene ? `Mapa je odhad pre okolie, nie pre rušné cesty. Typická chyba na staniciach je ±${cislo(r.chyba, 1)} µg/m³.` : 'Mapa je len orientačný model, merania ju nepotvrdzujú. Smerodajné sú stanice.' }), el('b', { id: 'kurzor', textContent: 'Prejdite myšou po mape' })] : [])];
  }

  function okno(s, latka, mes) {
    const l = LATKY[latka], rad = mes.stanice[s.kod]?.[latka] ?? [], r0 = Number(mes.od.slice(0, 4));
    const posledny = rad.findLastIndex((v) => v !== null), cast = rad.slice(0, posledny + 1), max = Math.max(...cast.filter((v) => v !== null), 0.1) * 1.1;
    const roky = Object.entries(s.rocne[latka] ?? {}).sort().reverse(), x = (i) => 34 + (i / Math.max(1, cast.length - 1)) * 260;
    const obal = el('div', { className: 'stanica' }, el('strong', { textContent: s.nazov }), el('div', { className: 'pozn', textContent: `${OBLAST[s.oblast] ?? ''} ${TYP[s.typ] ?? ''} stanica. ${l.nazov}, µg/m³` }));
    if (cast.length > 2) {
      const g = el('div');
      g.innerHTML = `<svg viewBox="0 0 300 130" role="img" aria-label="Mesačné hodnoty od roku ${r0}">${[0, 0.5, 1].map((t) => `<line x1="34" x2="294" y1="${108 - t * 95}" y2="${108 - t * 95}" stroke="#dddcd6"/><text x="30" y="${112 - t * 95}" text-anchor="end">${cislo((max / 1) * t, max < 5 ? 1 : 0)}</text>`).join('')}
        ${Array.from({ length: Math.ceil(cast.length / 24) }, (_, i) => `<text x="${x(i * 24)}" y="125">${r0 + i * 2}</text>`).join('')}
        <path transform="translate(34 13)" d="${ciaraGrafu(cast, 260, 95, max)}" fill="none" stroke="#1c5cab" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
      obal.append(g, el('div', { className: 'pozn', textContent: `Mesačné hodnoty. Od ${mes.predbezneOd.split('-').reverse().map(Number).join('/')} predbežné.` }));
    }
    obal.append(el('table', {}, el('tbody', {}, ...roky.slice(0, 5).map(([r, v]) => el('tr', {}, el('td', { textContent: r }), el('td', { className: 'c', textContent: cislo(v, des(latka)) }))))));
    const p = s.prekrocenia[latka];
    if (p !== undefined) obal.append(el('div', { className: 'pozn', textContent: { pm10: `Dní nad 50 µg/m³ v roku 2025: ${p}, povolených je 35.`, o3: `Dní nad 120 µg/m³ v roku 2025: ${p}, povolených je 25 v priemere za 3 roky.`, co: `Najvyššia 8-hodinová hodnota v roku 2025: ${cislo(p)} µg/m³.` }[latka] }));
    return obal;
  }

  /** Vráti vrstvu, legendu a zoznam hodnôt pre látku a obdobie. */
  async function vrstva(latka, zelane, kryt) {
    const mes = await mesiaceStanic(), stanice = data.ovzdusie.stanice, o = obdobia(stanice, latka, mes);
    const vsetky = [...o.roky, ...o.mesiace], obdobie = vsetky.includes(zelane) ? zelane : o.roky[0];
    const r = obdobie === ROK_MAPY ? await raster(latka) : null, l = LATKY[latka];
    const hodnoty = stanice.map((s) => ({ s, v: hodnotaStanice(s, latka, obdobie, mes) })).filter((x) => x.v !== null);
    const znacky = hodnoty.map(({ s, v }) => {
      const f = farba(v, l.rozsah), t = el('span', { textContent: cislo(v, l.rozsah[1] < 15 ? 1 : 0) });
      t.style.cssText = `background:${rgb(f)};color:${pismo(f)}`;
      return L.marker([s.lat, s.lon], { title: `${s.nazov}: ${cislo(v, des(latka))} µg/m³`, alt: s.nazov, riseOnHover: true, icon: L.divIcon({ className: 'stitok', iconSize: null, html: t }) }).bindPopup(() => okno(s, latka, mes), { minWidth: 290, maxWidth: 310 });
    });
    const obraz = r && L.imageOverlay(r.url, r.hranice, { pane: 'tilePane', zIndex: 5, opacity: kryt, attribution: 'CAMS, EEA, SHMÚ, ESA WorldCover' });
    return { obdobie, obdobia: o, nazovObdobia, raster: r, legenda: legenda(latka, r, obdobie), hodnoty: hodnoty.map(({ s, v }) => [s.nazov, v]), casti: [...(obraz ? [obraz] : []), ...znacky], obraz };
  }

  mapa.on('mousemove', (e) => {
    const k = document.getElementById('kurzor');
    if (k?.raster) { const v = k.raster.hodnota(e.latlng.lat, e.latlng.lng); k.textContent = v === null ? 'Mimo Slovenska' : `Pod kurzorom: ${cislo(v, k.desatiny)} µg/m³`; }
  });

  /** Odhad v mieste zo všetkých máp. */
  async function miesto(lat, lon) {
    const vysl = await Promise.all(Object.keys(LATKY).map(async (k) => ({ k, r: await raster(k) })));
    return vysl.map(({ k, r }) => ({ latka: k, nazov: LATKY[k].nazov, hodnota: r?.hodnota(lat, lon) ?? null, spresnene: r?.spresnene, limit: LATKY[k].limity.find(([n]) => n.includes('2030'))?.[1] ?? null, desatiny: k === 'co' ? 0 : 1 })).filter((x) => x.hodnota !== null);
  }

  /** Predpoveď CAMS cez Open-Meteo; poloha sa odošle len po stlačení tlačidla, zaokrúhlená na 0,1°. */
  async function predpoved(lat, lon) {
    const kody = Object.entries(LATKY).filter(([, l]) => l.predpoved);
    const q = new URLSearchParams({ latitude: lat.toFixed(1), longitude: lon.toFixed(1), hourly: kody.map(([, l]) => l.predpoved).join(','), forecast_hours: 48, domains: 'cams_europe', timezone: 'Europe/Bratislava' });
    const r = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${q}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const h = (await r.json()).hourly;
    return kody.map(([k, l]) => { const v = h[l.predpoved].filter((x) => x !== null); return { nazov: l.nazov, teraz: v[0], max: Math.max(...v), desatiny: k === 'co' ? 0 : 1 }; }).filter((x) => Number.isFinite(x.teraz));
  }
  return { vrstva, miesto, predpoved };
}
