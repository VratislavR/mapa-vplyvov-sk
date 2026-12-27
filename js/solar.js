// Odhad výroby z predpočítaných údajov (data/pv-grid.json, Solargis).
/** Vážený priemer 4 najbližších bodov mriežky. */
export function interpoluj(body, lat, lon) {
  const kx = Math.cos((lat * Math.PI) / 180);
  const blizke = body
    .map((b) => ({ b, d2: (b.lat - lat) ** 2 + ((b.lon - lon) * kx) ** 2 }))
    .sort((a, b) => a.d2 - b.d2).slice(0, 4);
  if (!blizke.length) return null;
  if (blizke[0].d2 < 1e-10) return { mesiace: [...blizke[0].b.mesiace] };
  const w = blizke.map((x) => 1 / x.d2);
  const suma = w.reduce((a, b) => a + b);
  const priemer = (f) => blizke.reduce((s, x, i) => s + f(x.b) * w[i], 0) / suma;
  return { mesiace: Array.from({ length: 12 }, (_, m) => priemer((b) => b.mesiace[m])) };
}

/** Nadmorská výška najbližšej bunky mriežky: priemer a maximum. */
export function vyskaMiesta(pv, lat, lon) {
  const kx = Math.cos((lat * Math.PI) / 180);
  const b = pv.body.reduce((n, x) => { const d = (x.lat - lat) ** 2 + ((x.lon - lon) * kx) ** 2; return d < n.d ? { d, x } : n; }, { d: Infinity }).x;
  return { vyska: b.vyska, vyskaMax: b.vyskaMax };
}

function okolo(os, x) {
  const v = Math.min(Math.max(x, os[0]), os.at(-1));
  let i = 0;
  while (i < os.length - 2 && os[i + 1] < v) i++;
  return [i, (v - os[i]) / (os[i + 1] - os[i])];
}

/** Mesačné koeficienty voči optimálnemu sklonu a juhu. faktory.hodnoty[sklon][azimut][mesiac] */
export function faktor(faktory, sklon, azimut) {
  const [i, a] = okolo(faktory.sklony, sklon);
  const [j, b] = okolo(faktory.azimuty, azimut);
  const h = faktory.hodnoty;
  return Array.from({ length: 12 }, (_, m) =>
    (1 - a) * ((1 - b) * h[i][j][m] + b * h[i][j + 1][m]) + a * ((1 - b) * h[i + 1][j][m] + b * h[i + 1][j + 1][m]));
}

export function vyroba(pv, { lat, lon, kwp, sklon, azimut, straty }) {
  const bod = interpoluj(pv.body, lat, lon);
  if (!bod) return null;
  const f = faktor(pv.faktory, sklon, azimut);
  const k = (kwp * (100 - straty)) / (100 - pv.refStraty);
  const mesiace = bod.mesiace.map((e, m) => e * f[m] * k);
  return { mesiace, rok: mesiace.reduce((a, b) => a + b) };
}
