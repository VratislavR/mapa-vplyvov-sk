import test from 'node:test';
import assert from 'node:assert/strict';
import { VPLYVY, SADY } from '../js/katalog.js';
import { novyProtokol, vyhodnot, kodyZNavrhu, rokov } from '../js/protokol.js';
import { mapkaSvg } from '../js/pdf.js';

// Nezávislý prepis tabuľky 1 (BE: 1, 2-N1..N3, 3-N1..N3, 4; AP3 a AP4 sa v SR nevyskytujú).
const TABULKA = {
  AA: '33355333', AB: '33355333', AC: '53', AD: '53111111', AE: '555533', AF: '5431', AG: '552', AH: '552', AK: '53', AL: '53', AM: '5', AN: '554',
  AP: '55', AQ: '555', AR: '555', AS: '554', AT: '544', AU: '544444444', BA: '54555', BB: '553', BC: '5541', BD: '5422', BE: '52222225', CA: '52', CB: '5222',
};
test('lehoty zodpovedajú tabuľke 1', () => {
  assert.deepEqual(Object.fromEntries(VPLYVY.map((v) => [v.kod, v.triedy.map((t) => t.roky).join('')])), TABULKA);
  for (const v of VPLYVY) if (v.normalna) assert.equal(v.triedy.find((t) => t.kod === v.normalna).roky, 5, v.kod);
});
test('sady používajú existujúce triedy', () => {
  for (const s of SADY) for (const [k, kody] of Object.entries(s.vyber)) for (const x of kody) assert.ok(VPLYVY.find((v) => v.kod === k).triedy.some((t) => t.kod === x), `${s.id} ${x}`);
});
test('normálna sada je úplná a má 5 rokov', () => {
  const s = SADY[0];
  const h = vyhodnot({ ...novyProtokol(), vyber: s.vyber, neposudzuje: Object.fromEntries(s.neposudzuje.map((k) => [k, true])) });
  assert.deepEqual([h.roky, h.chybaju], [5, []]);
});
test('rozhoduje najkratšia lehota, dážď ju predĺži na 4 roky', () => {
  const p = { ...novyProtokol(), vyber: { AA: ['AA4'], AD: ['AD4'], AF: ['AF2'] } };
  assert.deepEqual([vyhodnot(p).roky, vyhodnot(p).rozhoduje], [1, ['AD4']]);
  assert.deepEqual([vyhodnot({ ...p, lenDazd: true }).roky, vyhodnot({ ...p, lenDazd: true }).rozhoduje], [4, ['AD4', 'AF2']]);
  assert.equal(vyhodnot({ ...p, lenDazd: true, vyber: { AD: ['AD5'] } }).roky, 1);
  assert.equal(vyhodnot(novyProtokol()).roky, null);
});
test('návrh z mapy', () => {
  assert.deepEqual(kodyZNavrhu('AA3 + AA4'), ['AA3', 'AA4']);
  assert.equal(kodyZNavrhu('AQ1 / AQ2'), null);
  assert.deepEqual([1, 4, 5].map(rokov), ['1 rok', '4 roky', '5 rokov']);
});
test('mapka má platné súradnice', () => assert.doesNotMatch(mapkaSvg({ features: [{ properties: { id: 1 }, geometry: { coordinates: [[[17, 48], [18, 48], [18, 49]]] } }] }, { lat: 48.5, lon: 17.5 }, 1), /NaN/));
