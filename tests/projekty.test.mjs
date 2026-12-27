import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { krajOkresu, spojKraje, cenovaMriezka, suUkazkove, znackyArcGis } from '../js/projekty.js';
import { saldo, jeStare, vyznacene } from '../js/energia.js';

test('okresy patria do správnych krajov', async () => {
  const { features } = JSON.parse(await readFile('data/okresy.geojson', 'utf8'));
  const kraj = (n) => krajOkresu(features.find((f) => f.properties.nazov === n).properties.id);
  assert.deepEqual(['Senec', 'Galanta', 'Ilava', 'Levice', 'Čadca', 'Zvolen', 'Poprad', 'Rožňava'].map(kraj),
    ['Bratislavský', 'Trnavský', 'Trenčiansky', 'Nitriansky', 'Žilinský', 'Banskobystrický', 'Prešovský', 'Košický']);
  assert.ok(features.every((f) => krajOkresu(f.properties.id)));
});
test('ceny sa priradia krajom, chýbajúca hodnota ostane prázdna', () => {
  const g = { features: ['A', 'B'].map((name) => ({ properties: { name } })) };
  const [a, b] = spojKraje(g, { values: { A: 2000 }, change: { A: 0.1 } }).features.map((f) => f.properties);
  assert.deepEqual([a.cena, a.zmenaCeny, b.cena, b.zmenaCeny], [2000, 10, undefined, undefined]);
});
test('saldo a vek údajov', () => {
  assert.deepEqual(saldo({ a: 1, b: -3 }), { gw: 2, popis: 'čistý vývoz' });
  assert.equal(saldo({ a: 1 }).popis, 'čistý dovoz');
  assert.deepEqual([jeStare(1000, 1000e3 + 3600e3), jeStare(1000, 1000e3 + 4 * 3600e3)], [false, true]);
});
test('úsek vo výreze', () => assert.deepEqual([[1, 1, 2, 2], [5, 5, 6, 6], [2.5, 0, 9, 9]].map((h) => vyznacene(h, [0, 0, 3, 3])), [true, false, true]));
test('cenová mriežka', () => {
  const l = (o) => ({ deal: 'predaj', type: 'byt', lat: 48.153, lon: 17.105, area: 50, price: 100000, ...o });
  const p = [l({}), l({ price: 200000 }), l({ type: 'pozemok', price: 1 }), l({ deal: 'prenajom', price: 500 }), l({ lat: 48.3 }), l({ area: 0 })];
  const b = cenovaMriezka(p, 14);
  assert.deepEqual(b.map((x) => [x.cena, x.pocet]), [[3000, 2], [2000, 1]]);
  assert.ok(b[0].hranice[0][0] <= 48.153 && b[0].hranice[1][0] > 48.153 && b[0].hranice[0][1] <= 17.105 && b[0].hranice[1][1] > 17.105);
  assert.equal(cenovaMriezka(p, 6).length, 1);
  assert.deepEqual([suUkazkove(p), suUkazkove([...p, l({ agency: 'RK' })])], [true, false]);
});
test('legenda ArcGIS prijme len vložené obrázky', () => {
  const z = (o) => ({ label: 'nízke', contentType: 'image/png', imageData: 'iVBORw0KGgo=', ...o });
  assert.deepEqual(znackyArcGis({ layers: [{ layerName: 'Radón', legend: [z({}), z({ contentType: 'text/html' }), z({ imageData: '"><script>' })] }, { layerName: 'prázdna', legend: [] }] }),
    [{ nazov: 'Radón', znacky: [{ popis: 'nízke', obrazok: 'data:image/png;base64,iVBORw0KGgo=' }] }]);
  assert.deepEqual(znackyArcGis({ error: {} }), []);
});
