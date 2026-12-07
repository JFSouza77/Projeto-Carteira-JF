// C.A.O.S. 3.1.0 (JF, 07/12: "fala meu filho bom dia! como é que estão as coisas?? preparado para tomar uma cacetada de
// gastos?!" virava "Nenhum gasto neste mês."): cumprimento com papo é chegada, sem IA. Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entender } from '../js/caos/conversa.js';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES, createAccount, createExpense } from '../js/engine.js';

const ent = t => entender(t, { categories: DEFAULT_CATEGORIES }).intent;

test('cumprimento com papo vira chegada; pergunta de dinheiro segue o caminho de sempre', () => {
  for (const f of ['fala meu filho bom dia! como é que estão as coisas?? preparado para tomar uma cacetada de gastos?!',
    'e ai parceiro, tudo certo?', 'bom dia caos, como vai?', 'salve salve, como tão as coisas?', 'opa, beleza? preparado pro mês?']) {
    assert.equal(ent(f), 'chegada', f);
  }
  assert.equal(ent('bom dia, quanto gastei esse mês?'), 'gasto_total');
  assert.notEqual(ent('oi, gastei 30 no mercado'), 'chegada');
  assert.equal(ent('oi'), 'saudacao');
});

test('a chegada devolve o cumprimento e o resumo do mês', () => {
  const now = new Date(2026, 11, 7, 9).getTime();
  const g = createExpense({ amountCents: 4500, categoryId: 'mercado', date: '2026-12-05' }, { categories: DEFAULT_CATEGORIES });
  const d = { accounts: [createAccount({ bank: 'Banco Teste', balanceCents: 1000 }, { id: 'a' })], expenses: [g], incomes: [], categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [] };
  const r = conversar('fala meu filho bom dia! como é que estão as coisas?? preparado para tomar uma cacetada de gastos?!', d, { now, today: '2026-12-07' });
  assert.match(r.fala.texto, /Bom dia!/);
  assert.match(r.fala.texto, /R\$\s45,00 em gastos \(1 lançamento\)/);
  assert.match(r.fala.texto, /cacetada/);
  assert.equal(r.fala.acao ?? null, null);
});

// 2.5.9.4 (ideia do JF, 07/12): descrição que se escreve sozinha
import { descricaoAutomatica } from '../js/engine.js';
test('descrição automática: compra do mês, abastecimento da semana e salário referente ao mês', () => {
  const g = (o, texto) => descricaoAutomatica({ tipo: 'registrar_gasto', ...o }, { texto });
  assert.equal(g({ categoryId: 'mercado', amountCents: 60000, note: 'Mercado' }), 'Compra do mês');
  assert.equal(g({ categoryId: 'mercado', amountCents: 60000, note: 'Assaí' }), 'Compra do mês · Assaí');
  assert.equal(g({ categoryId: 'mercado', amountCents: 8000, note: 'Mercado' }), null);
  assert.equal(g({ categoryId: 'transporte', amountCents: 25000, note: '' }, 'abasteci 250'), 'Abastecimento da semana');
  assert.equal(g({ categoryId: 'transporte', amountCents: 25000, note: 'Gasolina' }), 'Gasolina da semana');
  assert.equal(g({ categoryId: 'transporte', amountCents: 25000, note: 'Uber' }), null);
  assert.equal(g({ categoryId: 'transporte', amountCents: 15000, note: 'Gasolina' }), null);
  const e = date => descricaoAutomatica({ tipo: 'registrar_entrada', sourceId: 'salario', note: '', date });
  assert.equal(e('2026-12-05'), 'Salário de dezembro, referente a novembro');
  assert.equal(e('2026-01-05'), 'Salário de janeiro, referente a dezembro');
  assert.equal(e('2026-12-28'), 'Salário de dezembro');
  assert.equal(descricaoAutomatica({ tipo: 'registrar_entrada', sourceId: 'salario', note: 'Empresa X', date: '2026-12-05' }), null);
});
