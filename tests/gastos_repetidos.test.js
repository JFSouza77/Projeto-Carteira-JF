// 3.0.6 (ideia do AI Studio aprovada, JF 16/12): atalhos dos gastos mais repetidos no Lançar. Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gastosRepetidos } from '../js/engine.js';

const hoje = '2026-12-16';
let k = 0;
const g = (note, date, extra = {}) => ({ id: 'e' + k++, amountCents: 1000, categoryId: 'alimentacao', forma: 'pix', accountId: 'a1', note, date, ...extra });

test('3 vezes ou mais viram atalho, sem o valor; o mais repetido primeiro', () => {
  const ex = [g('Padaria Exemplo', '2026-12-01'), g('padaria exemplo', '2026-12-05'), g('Padaria Exemplo', '2026-12-10'), g('Padaria Exemplo', '2026-12-15'),
    g('Uber', '2026-12-02', { categoryId: 'transporte' }), g('Uber', '2026-12-09', { categoryId: 'transporte' }), g('Uber', '2026-12-14', { categoryId: 'transporte' }),
    g('Cinema Teste', '2026-12-03', { categoryId: 'lazer' }), g('Cinema Teste', '2026-12-04', { categoryId: 'lazer' })];
  const r = gastosRepetidos(ex, hoje);
  assert.deepEqual(r.map(x => [x.note, x.n]), [['Padaria Exemplo', 4], ['Uber', 3]]);
  assert.equal(r[0].forma, 'pix');
  assert.equal(r[0].accountId, 'a1');
  assert.equal('amountCents' in r[0], false);
});

test('forma ou conta diferente é outro atalho; velho, conta fixa e parcelado ficam de fora', () => {
  const ex = [g('Mercado Teste', '2026-12-01'), g('Mercado Teste', '2026-12-02', { forma: 'debito' }), g('Mercado Teste', '2026-12-03'),
    g('Feira Teste', '2026-09-01'), g('Feira Teste', '2026-09-08'), g('Feira Teste', '2026-12-01'),
    g('Luz Teste', '2026-10-10', { compromissoId: 'c1' }), g('Luz Teste', '2026-11-10', { compromissoId: 'c1' }), g('Luz Teste', '2026-12-10', { compromissoId: 'c1' }),
    g('Loja Teste', '2026-12-01', { parcelas: 3, forma: 'credito' }), g('Loja Teste', '2026-12-02', { parcelas: 3, forma: 'credito' }), g('Loja Teste', '2026-12-03', { parcelas: 3, forma: 'credito' })];
  assert.deepEqual(gastosRepetidos(ex, hoje), []);
});

test('no máximo 4', () => {
  const ex = [];
  for (const n of ['A', 'B', 'C', 'D', 'E']) for (const d of ['01', '02', '03']) ex.push(g(`Loja ${n}`, `2026-12-${d}`));
  assert.equal(gastosRepetidos(ex, hoje).length, 4);
});
