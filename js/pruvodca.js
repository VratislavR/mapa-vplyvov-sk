// Sprievodca určením vonkajších vplyvov: úvod, jeden krok na každý vplyv, súhrn a PDF.
import { VPLYVY, SADY, KATEGORIE } from './katalog.js';
import { novyProtokol, vyhodnot, kodyZNavrhu, rokov } from './protokol.js';
import { navrhTried } from './classify.js';
import { stiahniPdf } from './pdf.js';

const KLUC = 'protokol-vonkajsich-vplyvov';
const NAVRH = { AA: 'Teplota okolia', AC: 'Nadmorská výška', AN: 'Slnečné žiarenie', AQ: 'Búrková činnosť', AS: 'Vietor' };
const POLIA = [
  ['cislo', 'Číslo protokolu', 'text'], ['datum', 'Dátum', 'date'], ['objekt', 'Názov objektu a priestor', 'text'], ['adresa', 'Adresa', 'text'],
  ['vypracoval', 'Vypracoval (organizácia)', 'text'], ['komisia', 'Komisia: meno a funkcia, každý na nový riadok, prvý je predseda', 'area'],
  ['podklady', 'Použité podklady', 'area'], ['prilohy', 'Prílohy', 'area'], ['opis', 'Opis technologického procesu a zariadenia', 'area'],
];
const ZAVER = [['opatrenia', 'Opatrenia', 'area'], ['zdovodnenie', 'Zdôvodnenie', 'area']];

export function vytvorPruvodcu({ el, dajMiesto, dajOkresy, zameraj }) {
  const okno = document.getElementById('protokol');
  const telo = okno.querySelector('.telo'), pata = okno.querySelector('footer'), postup = okno.querySelector('progress'), nadpis = okno.querySelector('h2');
  let p = nacitaj(), krok = 0;
  const SUHRN = VPLYVY.length + 1;

  function nacitaj() {
    try { return { ...novyProtokol(), ...JSON.parse(localStorage.getItem(KLUC)) }; } catch { return novyProtokol(); }
  }
  const uloz = () => { try { localStorage.setItem(KLUC, JSON.stringify(p)); } catch { /* súkromný režim: protokol ostáva len v pamäti */ } };
  const tlacidlo = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className });
  const pole = ([k, popis, typ]) => el('label', {}, popis, el(typ === 'area' ? 'textarea' : 'input', {
    ...(typ === 'area' ? { rows: 3 } : { type: typ }), name: k, value: p.udaje[k] ?? '', oninput: (e) => { p.udaje[k] = e.target.value; uloz(); },
  }));
  const chod = (k) => { krok = k; kresli(); telo.scrollTop = 0; nadpis.focus(); };

  function uvod() {
    const m = dajMiesto();
    nadpis.textContent = 'Protokol o určení vonkajších vplyvov';
    const stav = el('p', { className: 'pozn', role: 'status' });
    const gps = tlacidlo('Zamerať moju polohu', async () => {
      gps.disabled = true;
      stav.textContent = 'Zisťujem polohu…';
      const chyba = await zameraj();
      if (chyba) { stav.textContent = chyba; gps.disabled = false; } else kresli();
    });
    return [
      el('p', { textContent: m ? `Miesto: okres ${m.p.nazov}, ${m.lat.toFixed(5)}, ${m.lon.toFixed(5)}${m.presnost ? ` (presnosť približne ${Math.round(m.presnost)} m)` : ''}` : 'Miesto ešte nie je vybrané. Zamerajte polohu alebo zavrite okno a kliknite do mapy.' }),
      gps, stav,
      el('h3', { textContent: 'Východisková sada' }),
      el('p', { className: 'pozn', textContent: 'Predvyplní triedy, každú potom môžete zmeniť. Doterajší výber sa prepíše.' }),
      el('div', { className: 'sady' }, ...SADY.map((s) => tlacidlo(s.nazov, () => {
        if (Object.keys(p.vyber).length && !confirm('Prepísať doterajší výber tried?')) return;
        p.vyber = structuredClone(s.vyber);
        p.neposudzuje = Object.fromEntries(s.neposudzuje.map((k) => [k, true]));
        p.lenDazd = false;
        uloz();
        chod(1);
      }))),
      el('h3', { textContent: 'Údaje protokolu' }), ...POLIA.map(pole),
      tlacidlo('Vymazať celý protokol', () => { if (confirm('Vymazať všetky údaje a výbery?')) { p = novyProtokol(); uloz(); chod(0); } }, 'odkaz'),
    ];
  }

  function krokVplyvu(v) {
    nadpis.textContent = `${v.kod} ${v.nazov}`;
    const casti = [el('p', { textContent: `${KATEGORIE[v.kod[0]]}. ${v.otazka}` })];
    const m = dajMiesto();
    const n = m && NAVRH[v.kod] && navrhTried(m.p).find((x) => x.vplyv === NAVRH[v.kod]);
    if (n?.trieda) {
      const kody = kodyZNavrhu(n.trieda);
      casti.push(el('div', { className: 'navrh' }, `Mapa pre vonkajší priestor: ${n.trieda}, ${n.dovod}.`,
        ...(kody ? [tlacidlo(`Použiť ${n.trieda}`, () => { p.vyber[v.kod] = kody; delete p.neposudzuje[v.kod]; uloz(); kresli(); })] : [])));
    }
    const zmena = (kod, ano) => {
      const s = new Set(p.vyber[v.kod]);
      if (ano) s.add(kod); else s.delete(kod);
      p.vyber[v.kod] = v.triedy.map((t) => t.kod).filter((k) => s.has(k));
      if (ano) delete p.neposudzuje[v.kod];
      uloz(); kresli(kod);
    };
    casti.push(el('div', { className: 'triedy' },
      ...v.triedy.map((t) => el('label', {}, el('input', { type: 'checkbox', value: t.kod, checked: !!p.vyber[v.kod]?.includes(t.kod), onchange: (e) => zmena(t.kod, e.target.checked) }),
        el('span', {}, el('strong', { textContent: t.kod }), ` ${t.opis}`, el('small', { textContent: `revízia ${rokov(t.roky)}${t.kod === v.normalna ? ', normálna trieda' : ''}` })))),
      el('label', {}, el('input', { type: 'checkbox', value: 'nie', checked: !!p.neposudzuje[v.kod], onchange: (e) => {
        if (e.target.checked) { p.neposudzuje[v.kod] = true; delete p.vyber[v.kod]; } else delete p.neposudzuje[v.kod];
        uloz(); kresli('nie');
      } }), el('span', {}, 'Neposudzuje sa'))));
    if (v.kod === 'AD' && p.vyber.AD?.some((k) => k === 'AD3' || k === 'AD4')) {
      casti.push(el('label', { className: 'volba' }, el('input', { type: 'checkbox', value: 'dazd', checked: p.lenDazd, onchange: (e) => { p.lenDazd = e.target.checked; uloz(); } }), 'Voda sa vyskytuje len ako dážď (lehota 4 roky)'));
    }
    casti.push(el('label', {}, 'Poznámka', el('input', { type: 'text', value: p.poznamky[v.kod] ?? '', oninput: (e) => { p.poznamky[v.kod] = e.target.value; uloz(); } })));
    return casti;
  }

  function suhrn() {
    nadpis.textContent = 'Súhrn a export';
    const h = vyhodnot(p), m = dajMiesto();
    const chyba = el('p', { className: 'pozn', role: 'alert' });
    const pdf = tlacidlo('Stiahnuť PDF', async () => {
      pdf.disabled = true; pdf.textContent = 'Pripravujem PDF…'; chyba.textContent = '';
      try { await stiahniPdf(p, m, dajOkresy()); } catch (e) { console.error(e); chyba.textContent = `PDF sa nepodarilo vytvoriť: ${e.message}`; }
      pdf.disabled = !m; pdf.textContent = 'Stiahnuť PDF';
    }, 'hlavne');
    pdf.disabled = !m;
    return [
      ...(m ? [] : [el('p', { className: 'navrh' }, 'Pred exportom vyberte miesto.', tlacidlo('Vybrať miesto', () => chod(0)))]),
      ...(h.roky ? [el('p', { className: 'suma', textContent: `Revízia: ${rokov(h.roky)}` }), el('p', { className: 'pozn', textContent: `Najkratšia lehota podľa určených tried. Kratšiu môže určiť druh priestoru alebo osobitný predpis.` })] : []),
      ...(h.chybaju.length ? [el('p', { className: 'navrh' }, `Neurčené: ${h.chybaju.join(', ')}. PDF bude označené ako návrh.`, tlacidlo('Doplniť prvý', () => chod(1 + VPLYVY.findIndex((v) => v.kod === h.chybaju[0]))))] : []),
      ...ZAVER.map(pole), pdf, chyba,
      el('table', {}, el('tbody', {}, ...h.riadky.map((r, i) => el('tr', {},
        el('td', {}, tlacidlo(r.triedy.map((t) => t.kod).join(', ') || r.v.kod, () => chod(i + 1), 'odkaz')),
        el('td', {}, r.v.nazov, el('div', { className: 'pozn', textContent: r.stav === 'urcene' ? r.triedy.map((t) => t.opis).join('; ') : r.stav === 'chyba' ? 'neurčené' : 'neposudzuje sa' })),
        el('td', { className: 'c', textContent: r.roky ? rokov(r.roky) : '–' }))))),
    ];
  }

  function kresli(fokus) {
    postup.max = SUHRN; postup.value = krok;
    telo.replaceChildren(...(krok === 0 ? uvod() : krok === SUHRN ? suhrn() : krokVplyvu(VPLYVY[krok - 1])));
    pata.replaceChildren(
      ...(krok ? [tlacidlo('Späť', () => chod(krok - 1))] : []),
      ...(krok < SUHRN ? [tlacidlo('Súhrn', () => chod(SUHRN)), tlacidlo('Ďalej', () => chod(krok + 1), 'hlavne')] : []));
    if (fokus) telo.querySelector(`input[value="${fokus}"]`)?.focus();
  }

  okno.querySelector('.zavri').onclick = () => okno.close();
  return { otvor() { krok = 0; kresli(); okno.showModal(); } };
}
