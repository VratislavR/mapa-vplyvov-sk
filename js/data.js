const json = async (cesta) => {
  const r = await fetch(cesta);
  if (r.status === 404) return null; // dáta ešte neboli vygenerované
  if (!r.ok) throw new Error(`${cesta}: HTTP ${r.status}`);
  return r.json();
};

/** CSV z Excelu: oddeľovač ; alebo , a desatinná čiarka pri oddeľovači ;. Prázdna bunka = null. */
export function citajCsv(text) {
  const [hlava, ...riadky] = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  const odd = hlava.includes(';') ? ';' : ',';
  const stlpce = hlava.split(odd).map((s) => s.trim());
  return riadky.filter((r) => r.trim()).map((r) => {
    const bunky = r.split(odd);
    return Object.fromEntries(stlpce.map((s, i) => {
      const v = (bunky[i] ?? '').trim();
      if (s === 'okres') return [s, v];
      const cislo = v === '' ? null : Number(v.replace(',', '.'));
      if (Number.isNaN(cislo)) throw new Error(`rucne.csv: „${v}“ v stĺpci ${s} nie je číslo`);
      return [s, cislo];
    }));
  });
}

export function bodVOkrese([lon, lat], prstence) {
  let dnu = false;
  for (const p of prstence) {
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [xi, yi] = p[i], [xj, yj] = p[j];
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) dnu = !dnu;
    }
  }
  return dnu;
}

export async function nacitaj() {
  const [okresy, pv, era5, solargis, shmu, stanice, ovzdusie, csv] = await Promise.all([
    json('data/okresy.geojson'), json('data/pv-grid.json'), json('data/era5-okresy.json'),
    json('data/solargis-okresy.json'), json('data/shmu-okresy.json'), json('data/stanice.json'), json('data/ovzdusie.json'),
    fetch('data/rucne.csv').then((r) => (r.ok ? r.text() : 'id;okres')),
  ]);
  const rucne = new Map(citajCsv(csv).map((r) => [r.id, r]));
  for (const f of okresy.features) {
    const { id } = f.properties;
    // Ručná hodnota má prednosť, prázdna bunka nič neprepíše.
    const vlastne = Object.fromEntries(Object.entries(rucne.get(id) ?? {}).filter(([, v]) => v !== null));
    const merane = stanice?.stanice.filter((s) => s.okres === id) ?? [];
    const namerane = merane.length ? { tMaxMer: Math.max(...merane.map((s) => s.tMax)), tMinMer: Math.min(...merane.map((s) => s.tMin)) } : {};
    f.properties = { ...era5?.okresy[id], ...shmu?.okresy[id], ...solargis?.okresy[id], ...namerane, ...vlastne, ...f.properties };
  }
  return { okresy, pv, stanice, ovzdusie };
}
