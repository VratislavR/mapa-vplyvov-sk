// Spoločný klient PVGIS 5.3. Limit služby je 30 volaní/s, držíme sa hlboko pod ním.
import { readFile, writeFile } from 'node:fs/promises';
const API = 'https://re.jrc.ec.europa.eu/api/v5_3';
export const cakaj = (ms) => new Promise((r) => setTimeout(r, ms));

export async function pvgis(nastroj, parametre, pokus = 1) {
  const url = `${API}/${nastroj}?${new URLSearchParams({ ...parametre, outputformat: 'json' })}`;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(120_000), redirect: 'manual' });
    if (r.status >= 300 && r.status < 400) throw Object.assign(new Error(`PVGIS má odstávku (presmerovanie na ${r.headers.get('location')}). Skúste neskôr.`), { trvala: true });
    if (r.ok) return await r.json();
    const text = (await r.text()).slice(0, 200);
    if (r.status < 500 && r.status !== 429) throw Object.assign(new Error(`HTTP ${r.status}: ${text}`), { trvala: true });
    throw new Error(`HTTP ${r.status}`);
  } catch (e) {
    if (e.trvala || pokus >= 5) throw new Error(`${url}\n${e.message}`);
    await cakaj(2000 * pokus);
    return pvgis(nastroj, parametre, pokus + 1);
  }
}

/** Spracuje položky najviac po n naraz a zachová poradie. */
export async function poDavkach(polozky, n, fn) {
  const vysledok = new Array(polozky.length);
  let i = 0, hotovo = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < polozky.length) {
      const k = i++;
      vysledok[k] = await fn(polozky[k]);
      if (++hotovo % 20 === 0 || hotovo === polozky.length) console.log(`${hotovo}/${polozky.length}`);
    }
  }));
  return vysledok;
}
export const okresy = async () => JSON.parse(await readFile('data/okresy.geojson', 'utf8')).features;
export const uloz = (cesta, obj) => writeFile(cesta, `${JSON.stringify(obj)}\n`);
export const zaokruhli = (x, d = 1) => Math.round(x * 10 ** d) / 10 ** d;
