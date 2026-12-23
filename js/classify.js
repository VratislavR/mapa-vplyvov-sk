// Návrh tried vonkajších vplyvov. Hranice podľa IEC 60364-5-51 (STN 33 2000-5-51), tab. 51A.
// PRED POUŽITÍM V PROTOKOLE POROVNAJTE S PLATNÝM ZNENÍM NORMY.
const chyba = (x) => x === null || x === undefined || Number.isNaN(x);

export function teplotaAA(tMin, tMax) {
  if (chyba(tMin) || chyba(tMax)) return null;
  if (tMin >= -25 && tMax <= 40) return 'AA3 + AA4';
  if (tMin >= -25 && tMax <= 55) return 'AA7';
  if (tMin >= -50 && tMax <= 40) return 'AA8';
  return tMin >= -50 && tMax <= 55 ? 'AA7 + AA8' : null;
}
export const vyskaAC = (m) => (chyba(m) ? null : m <= 2000 ? 'AC1' : 'AC2');
export const slnkoAN = (w) => (chyba(w) ? null : w <= 500 ? 'AN1' : w <= 700 ? 'AN2' : 'AN3');
export const burkyAQ = (dni) => (chyba(dni) ? null : dni <= 25 ? 'AQ1' : 'AQ2');
// Mapa SHMÚ má krok 5 dní, preto sa v okolí 25 dní trieda nedá rozhodnúť.
export const burkyNavrh = (dni) => (!chyba(dni) && Math.abs(dni - 25) <= 2.5 ? 'AQ1 / AQ2' : burkyAQ(dni));
export const vietorAS = (v) => (chyba(v) ? null : v <= 20 ? 'AS1' : v <= 30 ? 'AS2' : v <= 50 ? 'AS3' : null);

/** @returns {{vplyv:string, trieda:string|null, dovod:string}[]} */
export function navrhTried(o) {
  const c = (x, d = 0) => (chyba(x) ? 'bez údajov' : x.toLocaleString('sk-SK', { maximumFractionDigits: d }));
  return [
    { vplyv: 'Teplota okolia', trieda: teplotaAA(o.tMin, o.tMax), dovod: chyba(o.tMin) ? 'bez údajov' : `vonku ${c(o.tMin)} až ${c(o.tMax)} °C podľa modelu, skutočné extrémy bývajú väčšie` },
    { vplyv: 'Nadmorská výška', trieda: vyskaAC(o.vyska), dovod: chyba(o.vyska) ? 'bez údajov' : `približne ${c(o.vyska)} m` },
    { vplyv: 'Slnečné žiarenie', trieda: slnkoAN(o.gMax), dovod: chyba(o.gMax) ? 'bez údajov' : `maximum ${c(o.gMax)} W/m²` },
    { vplyv: 'Búrková činnosť', trieda: burkyNavrh(o.burkoveDni), dovod: chyba(o.burkoveDni) ? 'bez údajov' : `približne ${c(o.burkoveDni)} dní za rok, hranica je 25; AQ3 pri priamom ohrození` },
    { vplyv: 'Vietor', trieda: vietorAS(o.vietorZaklad), dovod: chyba(o.vietorZaklad) ? 'treba základnú rýchlosť podľa STN EN 1991-1-4/NA' : `základná rýchlosť ${c(o.vietorZaklad)} m/s, bez nárazov` },
    { vplyv: 'Voda, prach, korózia, využitie, budova', trieda: null, dovod: 'určí komisia na mieste (AD, AE, AF, B, C)' },
  ];
}
