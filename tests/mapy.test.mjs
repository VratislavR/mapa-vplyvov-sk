import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { UKAZOVATELE, najblizsia, trieda } from '../js/voda.js';
import { VRSTVY } from '../js/layers.js';

const j = async (n) => JSON.parse(await readFile(`data/${n}.json`, 'utf8'));

test('podzemná voda je úplná a sedí s textom atlasu', async () => {
  const { legendy } = await j('voda/legendy'), v = await j('voda/vzorky');
  for (const id of Object.keys(UKAZOVATELE)) { await access(`data/voda/${id}.webp`); assert.ok(legendy[id].length > 1, id); }
  assert.equal(v.vzorky.length, 16359);
  for (const r of v.vzorky) assert.equal(r.length, v.stlpce.length);
  for (const s of v.stlpce.slice(5)) assert.ok(UKAZOVATELE[s], s);
  const s = (n) => v.stlpce.indexOf(n), t = v.vzorky.map((r) => r[s('tvrdost')]);
  assert.equal((t.reduce((a, b) => a + b) / t.length).toFixed(2), '3.13'); // atlas, s. 86
  for (const r of v.vzorky) assert.ok(Math.abs(r[s('ca')] / 40.08 + r[s('mg')] / 24.305 - r[s('tvrdost')]) < 0.05); // Ca + Mg = tvrdosť
  const [lat, lon] = v.vzorky[500];
  assert.equal(najblizsia(v, lat, lon).km, 0);
});
test('najbližšia vzorka a triedy tvrdosti', () => {
  const r = najblizsia({ stlpce: ['lat', 'lon', 'miesto'], vzorky: [[48, 18, 'A'], [49, 18, 'B']] }, 48.9, 18);
  assert.equal(r.miesto, 'B');
  assert.ok(Math.abs(r.km - 11.12) < 0.01);
  assert.deepEqual([0.69, 0.7, 1.26, 2.52, 3.77].map(trieda), ['veľmi mäkká', 'mäkká', 'stredne tvrdá', 'tvrdá', 'veľmi tvrdá']);
});
test('kriminalita a poruchy majú každý okres', async () => {
  const ids = JSON.parse(await readFile('data/okresy.geojson', 'utf8')).features.map((f) => f.properties.id);
  for (const v of VRSTVY.filter((x) => x.typ === 'kategorie')) {
    const k = (await j(v.subor))[v.kluc];
    for (const id of ids) assert.ok(k.kategorie[k.okresy[id][0]], `${v.id} ${id}`);
    assert.ok(k.tabulka ?? k.kraje, v.id);
  }
  assert.deepEqual((await j('kriminalita')).celkova.spolu, [44759, 23626]); // čísla vytlačené na mape MV SR
});
