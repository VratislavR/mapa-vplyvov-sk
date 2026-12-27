import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { krajOkresu, spojKraje } from '../js/projekty.js';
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
