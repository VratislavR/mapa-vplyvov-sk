// Údaje sa čítajú naživo z projektov mapa-nehnutelnosti a sk-energy-map, kde sa aj aktualizujú.
// Pri premenovaní repozitára stačí zmeniť adresu tu.
export const NEHNUTELNOSTI = 'https://vratislavr.github.io/mapa-nehnutelnosti/data';
export const ENERGIA = 'https://vratislavr.github.io/sk-energy-map/data';

const pamat = new Map();
export function nacitajZdroj(url) {
  if (!pamat.has(url)) {
    const p = fetch(url).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); });
    p.catch(() => pamat.delete(url)); // neúspech sa dá zopakovať
    pamat.set(url, p);
  }
  return pamat.get(url);
}

const KRAJE = { 1: 'Bratislavský', 2: 'Trnavský', 3: 'Trenčiansky', 4: 'Nitriansky', 5: 'Žilinský', 6: 'Banskobystrický', 7: 'Prešovský', 8: 'Košický' };
/** Prvá číslica čísla okresu je číslo kraja. */
export const krajOkresu = (idOkresu) => KRAJE[Math.floor(idOkresu / 100)];

export const ceny = () => nacitajZdroj(`${NEHNUTELNOSTI}/official-prices.json`).then((d) => d.nbs);

export function spojKraje(geojson, nbs) {
  return { ...geojson, features: geojson.features.map((f) => {
    const { name } = f.properties;
    const zmena = nbs.change?.[name];
    return { ...f, properties: { nazov: `${name} kraj`, cena: nbs.values[name], zmenaCeny: Number.isFinite(zmena) ? zmena * 100 : undefined } };
  }) };
}
export async function kraje() {
  const [g, nbs] = await Promise.all([nacitajZdroj(`${NEHNUTELNOSTI}/kraje.geojson`), ceny()]);
  return { geojson: spojKraje(g, nbs), obdobie: nbs.period };
}

export const ponuky = () => nacitajZdroj(`${NEHNUTELNOSTI}/listings.json`);
/** Vygenerované ponuky nemajú odkaz ani kanceláriu, skutočné z XML feedov áno. */
export const suUkazkove = (p) => p.every((l) => !l.url && !l.agency);

/** Priemerná cena predaja za m² v mriežke podľa priblíženia. Pozemky sa vynechávajú, sú rádovo lacnejšie. */
export function cenovaMriezka(p, zoom) {
  const a = 0.8 / 2 ** (zoom - 8), o = a * 1.5, bunky = new Map();
  for (const l of p) {
    if (l.deal !== 'predaj' || l.type === 'pozemok' || !(l.price > 0 && l.area > 0)) continue;
    const y = Math.floor(l.lat / a), x = Math.floor(l.lon / o), k = `${y},${x}`;
    const b = bunky.get(k) ?? { y, x, suma: 0, pocet: 0 };
    b.suma += l.price / l.area;
    b.pocet++;
    bunky.set(k, b);
  }
  return [...bunky.values()].map(({ y, x, suma, pocet }) => ({ cena: suma / pocet, pocet, hranice: [[y * a, x * o], [(y + 1) * a, (x + 1) * o]] }));
}

/** Odpoveď ArcGIS /legend na zoznam vrstiev so značkami; prijmú sa len vložené obrázky. */
export function znackyArcGis(d) {
  return (d.layers ?? []).map((l) => ({
    nazov: String(l.layerName ?? ''),
    znacky: (l.legend ?? []).filter((z) => /^image\/(png|jpe?g|gif)$/.test(z.contentType) && /^[A-Za-z0-9+/=\s]+$/.test(z.imageData ?? ''))
      .map((z) => ({ popis: String(z.label ?? ''), obrazok: `data:${z.contentType};base64,${z.imageData}` })),
  })).filter((l) => l.znacky.length);
}
