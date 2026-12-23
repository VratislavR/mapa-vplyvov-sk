// Vytvorí data/klima-okresy.json z hodinových radov PVGIS (extrémy teploty, žiarenie na vodorovnú rovinu).
import { pvgis, poDavkach, okresy, uloz, zaokruhli } from './pvgis.mjs';
const OD = 2014, DO = 2023;

const vysledky = await poDavkach(await okresy(), 3, async ({ properties: { id, bod: [lon, lat] } }) => {
  const r = await pvgis('seriescalc', { lat, lon, startyear: OD, endyear: DO, angle: 0 });
  let tMin = Infinity, tMax = -Infinity, gMax = 0;
  const h = r.outputs.hourly;
  for (const x of h) {
    tMin = Math.min(tMin, x.T2m); tMax = Math.max(tMax, x.T2m);
    gMax = Math.max(gMax, x['G(i)']);
  }
  if (!h.length || ![tMin, tMax, gMax].every(Number.isFinite)) throw new Error(`Okres ${id}: neúplné údaje`);
  return [id, {
    tMin: zaokruhli(tMin), tMax: zaokruhli(tMax), tAmplituda: zaokruhli(tMax - tMin),
    gMax: Math.round(gMax), vyska: r.inputs.location.elevation,
  }];
});
await uloz('data/klima-okresy.json', { zdroj: 'PVGIS 5.3, © European Union', roky: [OD, DO], vytvorene: new Date().toISOString().slice(0, 10), okresy: Object.fromEntries(vysledky) });
