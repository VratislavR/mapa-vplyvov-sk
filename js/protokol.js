import { VPLYVY, KATEGORIE } from './katalog.js';

export const novyProtokol = () => ({ vyber: {}, neposudzuje: {}, poznamky: {}, lenDazd: false, udaje: {} });

/** Kódy z návrhu mapy: 'AA3 + AA4' sú obe triedy, 'AQ1 / AQ2' je nerozhodné, preto null. */
export const kodyZNavrhu = (t) => (!t || t.includes('/') ? null : t.split(' + '));

const lehota = (t, p) => (p.lenDazd && (t.kod === 'AD3' || t.kod === 'AD4') ? 4 : t.roky);

export function vyhodnot(p) {
  const riadky = VPLYVY.map((v) => {
    const triedy = v.triedy.filter((t) => p.vyber[v.kod]?.includes(t.kod)).map((t) => ({ ...t, roky: lehota(t, p) }));
    const stav = triedy.length ? 'urcene' : p.neposudzuje[v.kod] ? 'neposudzuje' : 'chyba';
    return { v, triedy, stav, roky: triedy.length ? Math.min(...triedy.map((t) => t.roky)) : null, poznamka: (p.poznamky[v.kod] ?? '').trim() };
  });
  const urcene = riadky.filter((r) => r.stav === 'urcene');
  const chybaju = riadky.filter((r) => r.stav === 'chyba').map((r) => r.v.kod);
  const roky = urcene.length ? Math.min(...urcene.map((r) => r.roky)) : null;
  return {
    riadky, chybaju, roky,
    rozhoduje: urcene.flatMap((r) => r.triedy.filter((t) => t.roky === roky).map((t) => t.kod)),
    kody: Object.fromEntries(Object.keys(KATEGORIE).map((k) => [k, urcene.filter((r) => r.v.kod[0] === k).flatMap((r) => r.triedy.map((t) => t.kod))])),
  };
}
export const rokov = (n) => `${n} ${n === 1 ? 'rok' : n < 5 ? 'roky' : 'rokov'}`;
