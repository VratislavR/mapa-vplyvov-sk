// Zloženie podzemnej vody: mapy a vzorky Geochemického atlasu SR, data/voda/ (scripts/voda.py).
import { nacitajZdroj } from './projekty.js';

const MG = 'mg/l', UG = 'µg/l';
// id: názov, jednotka. Rovnaké id má obrázok, legenda aj stĺpec vzorky.
export const UKAZOVATELE = {
  tvrdost: ['Tvrdosť vody (Ca + Mg)', 'mmol/l'], mineralizacia: ['Mineralizácia', MG], ca: ['Vápnik Ca', MG], mg: ['Horčík Mg', MG], na: ['Sodík Na', MG], k: ['Draslík K', MG],
  hco3: ['Hydrogénuhličitany HCO₃', MG], so4: ['Sírany SO₄', MG], cl: ['Chloridy Cl', MG], no3: ['Dusičnany NO₃', MG], ph: ['Hodnota pH', ''], chsk: ['Chemická spotreba kyslíka ChSK Mn', MG],
  co2: ['Agresívny CO₂', MG], sio2: ['Oxid kremičitý SiO₂', MG], fe: ['Železo Fe', MG], mn: ['Mangán Mn', MG], nh4: ['Amónium NH₄', MG], f: ['Fluoridy F', MG], po4: ['Fosforečnany PO₄', MG],
  sr: ['Stroncium Sr', MG], ba: ['Bárium Ba', MG], al: ['Hliník Al, filtrovaná vzorka', MG], 'al-nefiltr': ['Hliník Al, nefiltrovaná vzorka', MG], li: ['Lítium Li', UG], cu: ['Meď Cu', UG], zn: ['Zinok Zn', UG],
  pb: ['Olovo Pb', UG], as: ['Arzén As', UG], sb: ['Antimón Sb', UG], cd: ['Kadmium Cd', UG], cr: ['Chróm Cr', UG], hg: ['Ortuť Hg', UG], se: ['Selén Se', UG], znecistenie: ['Stupeň znečistenia', ''],
};

/** Hodnotenie tvrdosti v mmol/l podľa ÚVZ SR. */
export const trieda = (t) => (t < 0.7 ? 'veľmi mäkká' : t <= 1.25 ? 'mäkká' : t <= 2.51 ? 'stredne tvrdá' : t <= 3.76 ? 'tvrdá' : 'veľmi tvrdá');

/** Najbližšia vzorka ako objekt podľa názvov stĺpcov, km = vzdialenosť. */
export function najblizsia({ stlpce, vzorky }, lat, lon) {
  const kx = 111.32 * Math.cos((lat * Math.PI) / 180);
  let naj, km = Infinity;
  for (const v of vzorky) { const d = Math.hypot((v[0] - lat) * 111.2, (v[1] - lon) * kx); if (d < km) { km = d; naj = v; } }
  return { ...Object.fromEntries(stlpce.map((s, i) => [s, naj[i]])), km };
}

export const atlas = () => nacitajZdroj('data/voda/legendy.json');
export const rozbor = async (lat, lon) => najblizsia(await nacitajZdroj('data/voda/vzorky.json'), lat, lon);
