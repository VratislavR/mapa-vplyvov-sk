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
