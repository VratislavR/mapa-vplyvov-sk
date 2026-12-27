import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LATKY, farba, pismo, hodnotaStanice, obdobia, pixel, ciaraGrafu } from '../js/ovzdusie.js';

const j = async (n) => JSON.parse(await readFile(`data/${n}.json`, 'utf8'));
const s = { kod: 'A', rocne: { pm10: { 2024: 20 } } }, mes = { od: '2017-01', stanice: { A: { pm10: [null, 5, null, ...Array(9).fill(null), 7] } } };

test('farba a čitateľnosť písma', () => {
  assert.deepEqual([farba(-5, [0, 10]), farba(99, [0, 10]), farba(5, [0, 10])], [[255, 255, 204], [128, 0, 38], [253, 141, 60]]);
  assert.deepEqual([pismo([255, 255, 204]), pismo([128, 0, 38])], ['#1b1b1a', '#fff']);
});
test('výber obdobia', () => {
  assert.deepEqual(['2024', '2025', '2017-02', '2017-01', '2018-01'].map((o) => hodnotaStanice(s, 'pm10', o, mes)), [20, null, 5, null, 7]);
  assert.deepEqual(obdobia([s], 'pm10', mes), { roky: ['2024'], mesiace: ['2018-01', '2017-02'] });
});
test('poloha v rastri', () => {
  const h = [[47.7, 16.8], [49.65, 22.65]];
  assert.equal(pixel(49.6499, 16.8001, h, 585, 295), 0);
  assert.equal(pixel(47.7001, 22.6499, h, 585, 295), 585 * 295 - 1);
  assert.equal(pixel(50, 18, h, 585, 295), -1);
});
test('graf preruší čiaru v medzere', () => assert.equal(ciaraGrafu([0, 10, null, 10], 30, 10, 10), 'M0.0,10.0L10.0,0.0M30.0,0.0'));
test('údaje o ovzduší sú úplné a v rozumnom rozsahu', async () => {
  const [o, m, mapy] = await Promise.all([j('ovzdusie'), j('ovzdusie-mesiace'), j('ovzdusie-mapy/mapy')]);
  assert.ok(o.stanice.length >= 50 && o.stanice.every((x) => m.stanice[x.kod] && x.okres));
  assert.deepEqual(Object.keys(mapy.latky).sort(), Object.keys(LATKY).filter((l) => l !== 'benzen').sort());
  assert.deepEqual(['so2', 'co'].map((l) => mapy.latky[l].spresnene), [false, false]);
  // Oficiálne hodnoty z ročnej správy SHMÚ za rok 2025
  const jel = o.stanice.find((x) => x.nazov.startsWith('Jelšava'));
  assert.equal(jel.prekrocenia.pm10, 39);
});
