// 2.3.7.1 (regra do JF, 01/12, núcleo 2.1.0 "C.A.O.S. vivo": "as bocas têm que abrir, mexer, acompanhar toda a fala")
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const avatar = readFileSync(new URL('../js/avatar.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/avatar.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');

test('falando, entra a boca aberta no lugar da boca da forma (e com "menos movimento" volta a boca normal)', () => {
  assert.match(avatar, /class="av-bocaFala neon"/);
  assert.match(css, /\.av-rosto\.fala \.av-boca \{ display:none; \}/);
  assert.match(css, /\.av-rosto\.fala \.av-bocaFala \{[^}]*animation:av-fala/);
  assert.match(css, /\.avatar\.parado \.av-bocaFala \{ display:none !important; \}/);
});

test('a boca acompanha o tamanho da fala: ≈ 60 ms por letra, de 1,2 a 7 s', () => {
  const m = app.match(/export const tempoDaFala = t => (.+);/);
  assert.ok(m);
  const tempoDaFala = new Function('t', `return ${m[1]};`);
  assert.equal(tempoDaFala('oi'), 1200);
  assert.equal(tempoDaFala('x'.repeat(50)), 3000);
  assert.equal(tempoDaFala('x'.repeat(300)), 7000);
});
