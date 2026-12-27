import { KATEGORIE } from './katalog.js';
import { vyhodnot, rokov } from './protokol.js';
import { navrhTried } from './classify.js';

const cislo = (x, d = 0) => x.toLocaleString('sk-SK', { minimumFractionDigits: d, maximumFractionDigits: d });
const datum = (iso) => { const [r, m, d] = iso.split('-').map(Number); return `${d}. ${m}. ${r}`; };

/** Prehľadová mapka Slovenska s vyznačeným bodom, nezávislá od mapových dlaždíc. */
export function mapkaSvg(okresy, { lat, lon }, idOkresu) {
  const k = Math.cos((48.7 * Math.PI) / 180) * 100;
  const xy = ([o, a]) => `${((o - 16.8) * k).toFixed(1)},${((49.65 - a) * 100).toFixed(1)}`;
  const cesty = okresy.features.map((f) => `<path d="${f.geometry.coordinates.map((r) => `M${r.map(xy).join('L')}Z`).join('')}" fill="${f.properties.id === idOkresu ? '#9ec5f4' : '#ffffff'}" stroke="#8a8984" stroke-width="0.6"/>`).join('');
  const [x, y] = xy([lon, lat]).split(',');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 382 195">${cesty}<circle cx="${x}" cy="${y}" r="5" fill="#0d366b" stroke="#ffffff" stroke-width="1.5"/></svg>`;
}

export function dokument(p, miesto, okresy) {
  const h = vyhodnot(p), u = p.udaje;
  const t = (x) => (x ?? '').trim();
  const oddiel = (nazov, obsah) => (t(obsah) ? [{ text: nazov, style: 'h2' }, { text: t(obsah) }] : []);
  const komisia = t(u.komisia).split('\n').map((r) => r.trim()).filter(Boolean);
  const pozn = [...new Set(h.riadky.flatMap((r) => r.triedy.filter((x) => x.pozn && !(p.lenDazd && x.kod[1] === 'D')).map((x) => `${x.kod}: ${x.pozn}`)))];
  const ciary = { hLineWidth: (i, n) => (i <= 1 || i === n.table.body.length ? 0.8 : 0.4), vLineWidth: () => 0, hLineColor: () => '#8a8984', paddingTop: () => 3, paddingBottom: () => 3 };
  const nazov = `Protokol o určení vonkajších vplyvov${t(u.cislo) ? ` č. ${t(u.cislo)}` : ''}`;

  return {
    info: { title: nazov },
    pageSize: 'A4', pageMargins: [48, 48, 48, 54],
    defaultStyle: { fontSize: 10, lineHeight: 1.15 },
    styles: { h1: { fontSize: 17, bold: true, margin: [0, 0, 0, 8] }, h2: { fontSize: 11.5, bold: true, margin: [0, 10, 0, 3] }, th: { bold: true }, male: { fontSize: 8.5, color: '#52514e' } },
    footer: (s, n) => ({ columns: [{ text: 'Miestne údaje sú orientačné. Triedy a lehoty overte v platných normách a vo vyhláške č. 508/2009 Z. z.', width: '*' }, { text: `${s} / ${n}`, width: 'auto' }], margin: [48, 16, 48, 0], fontSize: 8, color: '#52514e' }),
    content: [
      { text: nazov, style: 'h1' },
      ...(h.chybaju.length ? [{ text: `NÁVRH. Neurčené vplyvy: ${h.chybaju.join(', ')}`, bold: true, color: '#9b2c1f', margin: [0, 0, 0, 6] }] : []),
      ...oddiel('Názov objektu a priestor', u.objekt), ...oddiel('Vypracoval', u.vypracoval),
      ...(komisia.length ? [{ text: 'Zloženie komisie', style: 'h2' }, ...komisia.map((c, i) => ({ text: `${i ? 'Člen' : 'Predseda'}: ${c}` }))] : []),
      { text: 'Poloha', style: 'h2' },
      { columns: [
        { width: '*', stack: [
          ...(t(u.adresa) ? [t(u.adresa)] : []),
          `Okres ${miesto.p.nazov}`,
          `${cislo(miesto.lat, 5)}° s. š., ${cislo(miesto.lon, 5)}° v. d. (WGS 84)`,
          miesto.presnost ? `Poloha zo zariadenia, presnosť približne ${cislo(miesto.presnost)} m` : 'Poloha vybraná v mape',
          { text: 'Orientačné údaje pre vonkajší priestor', bold: true, margin: [0, 6, 0, 0] },
          ...navrhTried(miesto.p).filter((x) => x.trieda).map((x) => `${x.vplyv}: ${x.dovod} (návrh ${x.trieda})`),
          ...(Number.isFinite(miesto.p.vietorPriemer) ? [`Priemerná rýchlosť vetra: ${cislo(miesto.p.vietorPriemer, 1)} m/s (SHMÚ)`] : []),
          ...(miesto.ovzdusie ? [`Ovzdušie 2025, odhad v µg/m³: ${miesto.ovzdusie.filter((x) => x.spresnene).map((x) => `${x.nazov.replace('₂', '2').replace('₃', '3').replace('ₓ', 'x')} ${cislo(x.hodnota)}`).join(', ')}`] : []),
          ...(Number.isFinite(miesto.p.tPriemer) ? [`Priemerná ročná teplota: ${cislo(miesto.p.tPriemer, 1)} °C (Solargis)`] : []),
        ] },
        { width: 210, svg: mapkaSvg(okresy, miesto, miesto.p.id), fit: [210, 110] },
      ], columnGap: 14 },
      ...oddiel('Podklady použité na vypracovanie protokolu', u.podklady), ...oddiel('Prílohy', u.prilohy), ...oddiel('Opis technologického procesu a zariadenia', u.opis),
      { text: 'Rozhodnutie', style: 'h2' },
      { text: 'Vonkajšie vplyvy podľa STN 33 2000-5-51:', margin: [0, 0, 0, 3] },
      ...Object.entries(KATEGORIE).map(([k, n]) => ({ columns: [{ text: `${n}:`, width: 110 }, { text: h.kody[k].join(', ') || 'neurčené', bold: true, width: '*' }], margin: [0, 1, 0, 1] })),
      ...(h.roky ? [{ text: [`Lehota pravidelnej revízie podľa vonkajších vplyvov: `, { text: rokov(h.roky), bold: true }, `. Rozhoduje ${h.rozhoduje.length > 8 ? `${h.rozhoduje.length} tried s rovnakou lehotou` : h.rozhoduje.join(', ')}.${h.chybaju.length ? ' Lehota je predbežná, nie sú určené všetky vplyvy.' : ''}`], margin: [0, 6, 0, 0] },
        { text: 'Kratšiu lehotu môže určiť druh priestoru alebo osobitný predpis.', style: 'male' }] : []),
      ...oddiel('Opatrenia', u.opatrenia), ...oddiel('Zdôvodnenie', u.zdovodnenie),
      { columns: [{ text: `Dátum: ${u.datum ? datum(u.datum) : '..............................'}` }, { stack: ['..................................................', { text: 'podpis predsedu komisie', style: 'male' }], alignment: 'center' }], margin: [0, 34, 0, 0], unbreakable: true },
      { text: 'Príloha 1: Vysvetlenie určených tried', style: 'h1', pageBreak: 'before' },
      { layout: ciary, table: { headerRows: 1, dontBreakRows: true, widths: [135, 50, '*', 45], body: [
        ['Vonkajší vplyv', 'Kód', 'Podmienky', 'Lehota'].map((x) => ({ text: x, style: 'th' })),
        ...h.riadky.map((r) => [
          r.v.nazov,
          { text: r.triedy.map((x) => x.kod).join('\n') || r.v.kod, bold: true },
          { stack: [...(r.stav === 'urcene' ? r.triedy.map((x) => x.opis) : [r.stav === 'chyba' ? { text: 'neurčené', color: '#9b2c1f' } : 'neposudzuje sa']), ...(r.poznamka ? [{ text: r.poznamka, style: 'male' }] : [])] },
          r.roky ? rokov(r.roky) : '–'])] } },
      ...(p.lenDazd && h.kody.A.some((k) => k === 'AD3' || k === 'AD4') ? [{ text: 'AD: voda sa vyskytuje len ako dážď, preto je lehota 4 roky.', style: 'male', margin: [0, 6, 0, 0] }] : []),
      ...pozn.map((x) => ({ text: x, style: 'male', margin: [0, 4, 0, 0] })),
    ],
  };
}

const skript = (src) => new Promise((ok, zle) => {
  document.head.append(Object.assign(document.createElement('script'), { src, onload: ok, onerror: () => zle(new Error(`Nepodarilo sa načítať ${src}`)) }));
});
let kniznica;
export async function stiahniPdf(p, miesto, okresy) {
  // Knižnica má 2 MB, preto sa načíta až pri prvom exporte.
  kniznica ??= skript('vendor/pdfmake/pdfmake.min.js').then(() => skript('vendor/pdfmake/vfs_fonts.js')).catch((e) => { kniznica = undefined; throw e; });
  await kniznica;
  const meno = `protokol-${(p.udaje.cislo || miesto.p.nazov).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase()}.pdf`;
  const blob = await new Promise((ok, zle) => { try { window.pdfMake.createPdf(dokument(p, miesto, okresy)).getBlob(ok); } catch (e) { zle(e); } });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: meno });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
