// Vytvorí data/pv-grid.json: mesačná výroba 1 kWp v mriežke a koeficienty sklonu/orientácie.
import { bodVOkrese } from '../js/data.js';
import { pvgis, poDavkach, okresy, uloz, zaokruhli } from './pvgis.mjs';

const krokLat = 0.1, krokLon = 0.15;
const uzemie = await okresy();
const body = [];
for (let i = 0; i <= 20; i++) for (let j = 0; j <= 39; j++) {
  const lat = zaokruhli(47.7 + i * krokLat, 2), lon = zaokruhli(16.8 + j * krokLon, 2);
  if (uzemie.some((f) => bodVOkrese([lon, lat], f.geometry.coordinates))) body.push({ lat, lon });
}
const mesacne = async (lat, lon, angle, aspect) => {
  const r = await pvgis('PVcalc', { lat, lon, peakpower: 1, loss: 14, angle, aspect });
  return { vyska: r.inputs.location.elevation, mesiace: r.outputs.monthly.fixed.map((m) => m.E_m) };
};
console.log(`Mriežka: ${body.length} bodov`);
const mriezka = await poDavkach(body, 4, async (b) => ({ ...b, ...(await mesacne(b.lat, b.lon, 35, 0)) }));

// Koeficienty sú priemerom troch miest (západ, stred, východ).
const miesta = [[48.3, 17.6], [48.6, 19.4], [48.8, 21.6]];
const sklony = [0, 10, 20, 35, 50, 70, 90], azimuty = [-180, -135, -90, -45, 0, 45, 90, 135, 180];
const ref = await Promise.all(miesta.map(([a, o]) => mesacne(a, o, 35, 0)));
const ulohy = sklony.flatMap((s) => azimuty.map((a) => [s, a]));
console.log('Koeficienty sklonu a orientácie');
const ploche = await poDavkach(ulohy, 2, async ([s, a]) => {
  const v = await Promise.all(miesta.map(([la, lo]) => mesacne(la, lo, s, a)));
  return Array.from({ length: 12 }, (_, m) => zaokruhli(v.reduce((x, r, i) => x + r.mesiace[m] / ref[i].mesiace[m], 0) / v.length, 4));
});
await uloz('data/pv-grid.json', {
  zdroj: 'PVGIS 5.3, © European Union', vytvorene: new Date().toISOString().slice(0, 10), krokLat, krokLon, body: mriezka,
  faktory: { sklony, azimuty, hodnoty: sklony.map((_, i) => ploche.slice(i * azimuty.length, (i + 1) * azimuty.length)) },
});
