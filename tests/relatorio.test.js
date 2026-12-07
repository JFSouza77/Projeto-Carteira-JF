// 2.6.3 (JF, 07/12): relatório do mês em PDF, feito no aparelho. Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarRelatorio, pdfDoRelatorio, mesDoRelatorio, textoPdf, palavraDoCaos } from '../js/relatorio.js';
import { createAccount, createExpense, DEFAULT_CATEGORIES } from '../js/engine.js';

const now = new Date(2026, 11, 5, 10);
const g = (c, cat, date, note = '') => createExpense({ amountCents: c, categoryId: cat, date, note }, { categories: DEFAULT_CATEGORIES, now });
const dados = {
  categories: DEFAULT_CATEGORIES,
  expenses: [g(50000, 'mercado', '2026-12-03', 'Compra do mês'), g(3000, 'lazer', '2026-12-04'), g(20000, 'mercado', '2026-11-10')],
  incomes: [{ id: 'i1', amountCents: 300000, month: '2026-12', date: '2026-12-05', sourceId: 'salario', note: 'Salário de dezembro' }],
  accounts: [createAccount({ bank: 'Nubank', balanceCents: 100000 }, { now, id: 'a1' })],
  transferencias: [],
};

test('o relatório soma o mês, compara com o passado e fala com o número', () => {
  const r = montarRelatorio(dados, '2026-12', { hoje: '2026-12-31' });
  assert.equal(r.entradas, 300000);
  assert.equal(r.gastos, 53000);
  assert.equal(r.sobrou, 247000);
  assert.equal(r.variacao, 165); // 530 contra 200
  assert.deepEqual(r.cats.map(c => c.nome), ['Mercado', 'Lazer']);
  assert.equal(r.maiores[0].nome, 'Compra do mês');
  assert.equal(r.lancamentos.length, 3);
  assert.match(r.palavra, /sobraram R\$\s2\.470,00/);
  assert.match(r.palavra, /165% a mais/);
  assert.match(palavraDoCaos({ sobrou: -1000, entradas: 0, gastos: 1000, variacao: null, cats: [] }), /vermelho em R\$\s10,00/);
});

test('o PDF sai inteiro, com o texto em Latin-1 e sem emoji', () => {
  const bytes = pdfDoRelatorio(montarRelatorio(dados, '2026-12', { hoje: '2026-12-31', apelido: 'Teste' }));
  const s = Buffer.from(bytes).toString('latin1');
  assert.ok(s.startsWith('%PDF-1.4') && s.trimEnd().endsWith('%%EOF'));
  assert.match(s, /Relat\xf3rio de dezembro de 2026/);
  assert.match(s, /Compra do m\xeas/);
  // a tabela xref aponta pro começo de cada objeto
  const xref = Number(s.match(/startxref\n(\d+)/)[1]);
  assert.ok(s.slice(xref).startsWith('xref'));
  for (const [, off, num] of [...s.slice(xref).matchAll(/(\d{10}) 00000 n /g)].map((m, i) => [m, Number(m[1]), i + 1])) {
    assert.ok(s.slice(off).startsWith(`${num} 0 obj`), `objeto ${num}`);
  }
  assert.equal(textoPdf('🛒 Mercado − R$ 10,00'), 'Mercado - R$ 10,00');
});

test('o aviso do relatório aparece no último dia do mês e nos 3 primeiros do seguinte', () => {
  assert.equal(mesDoRelatorio('2026-12-31'), '2026-12');
  assert.equal(mesDoRelatorio('2027-01-02'), '2026-12');
  assert.equal(mesDoRelatorio('2026-02-28'), '2026-02');
  assert.equal(mesDoRelatorio('2026-12-15'), null);
});

test('muitos lançamentos viram várias páginas', () => {
  const muitos = { ...dados, expenses: Array.from({ length: 120 }, (_, i) => g(1000 + i, 'mercado', '2026-12-10', `Compra ${i}`)) };
  const s = Buffer.from(pdfDoRelatorio(montarRelatorio(muitos, '2026-12'))).toString('latin1');
  assert.ok(Number(s.match(/\/Count (\d+)/)[1]) >= 3);
});
