import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { teplotaAA, slnkoAN, burkyAQ, burkyNavrh, vietorAS, navrhTried } from '../js/classify.js';
import { interpoluj, faktor, vyroba } from '../js/solar.js';
import { citajCsv, bodVOkrese } from '../js/data.js';
import { VRSTVY, FARBY } from '../js/layers.js';

test('hranice tried', () => {
  assert.equal(teplotaAA(-18, 38), 'AA3 + AA4');
  assert.equal(teplotaAA(-20, 41), 'AA7');
  assert.equal(teplotaAA(-30, 35), 'AA8');
  assert.equal(teplotaAA(-26, 41), 'AA7 + AA8');
  assert.equal(teplotaAA(null, 41), null);
  assert.deepEqual([25, 26].map(burkyAQ), ['AQ1', 'AQ2']);
  assert.deepEqual([22, 24, 27.5, 28].map(burkyNavrh), ['AQ1', 'AQ1 / AQ2', 'AQ1 / AQ2', 'AQ2']);
  assert.deepEqual([500, 700, 701].map(slnkoAN), ['AN1', 'AN2', 'AN3']);
  assert.deepEqual([20, 24, 31, 51].map(vietorAS), ['AS1', 'AS2', 'AS3', null]);
});
test('chýbajúce údaje nedajú triedu', () => assert.ok(navrhTried({}).every((t) => t.trieda === null)));

const jednotky = Array(12).fill(1);
const pv = {
  body: [{ lat: 48, lon: 18, vyska: 100, mesiace: Array(12).fill(100) }, { lat: 48, lon: 19, vyska: 300, mesiace: Array(12).fill(80) }],
  faktory: { sklony: [0, 35, 90], azimuty: [-180, 0, 180], hodnoty: [[0.8, 0.8, 0.8], [0.5, 1, 0.5], [0.2, 0.6, 0.2]].map((r) => r.map((k) => jednotky.map((x) => x * k))) },
};
test('interpolácia mriežky', () => {
  assert.equal(interpoluj(pv.body, 48, 18).mesiace[0], 100);
  assert.ok(Math.abs(interpoluj(pv.body, 48, 18.5).mesiace[0] - 90) < 1e-9);
});
test('koeficient a výroba', () => {
  assert.equal(faktor(pv.faktory, 35, 0)[0], 1);
  assert.ok(Math.abs(faktor(pv.faktory, 35, 90)[0] - 0.75) < 1e-9);
  assert.equal(faktor(pv.faktory, 90, 180)[0], 0.2);
  const v = { lat: 48, lon: 18, kwp: 5, sklon: 35, azimut: 0, straty: 14 };
  assert.ok(Math.abs(vyroba(pv, v).rok - 6000) < 1e-6);
  assert.ok(Math.abs(vyroba(pv, { ...v, straty: 57 }).rok - 3000) < 1e-6);
});
test('CSV z Excelu', () => {
  assert.deepEqual(citajCsv('\uFEFFid;okres;burkoveDni\r\n101;Bratislava I;27,5\r\n102;X;\r\n'),
    [{ id: 101, okres: 'Bratislava I', burkoveDni: 27.5 }, { id: 102, okres: 'X', burkoveDni: null }]);
  assert.throws(() => citajCsv('id;okres;sucho\n1;X;abc'));
});
test('súbory v data/', async () => {
  const { features } = JSON.parse(await readFile('data/okresy.geojson', 'utf8'));
  assert.equal(features.length, 79);
  for (const f of features) assert.ok(bodVOkrese(f.properties.bod, f.geometry.coordinates), f.properties.nazov);
  const shmu = JSON.parse(await readFile('data/shmu-okresy.json', 'utf8')).okresy;
  for (const f of features) assert.ok(shmu[f.properties.id].burkoveDni >= 20 && shmu[f.properties.id].burkoveDni <= 40);
  const csv = citajCsv(await readFile('data/rucne.csv', 'utf8'));
  assert.deepEqual(csv.map((r) => r.id).sort(), features.map((f) => f.properties.id).sort());
});
test('vrstvy sú úplné', () => {
  assert.equal(new Set(VRSTVY.map((v) => v.id)).size, VRSTVY.length);
  for (const v of VRSTVY) assert.ok(v.typ === 'arcgis' ? v.url : FARBY[v.farby], v.id);
});
