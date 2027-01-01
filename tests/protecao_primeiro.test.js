// 4.2.3 (pendência de 25/11, item 5): no aperto, plano de saúde, seguro e funerário vêm primeiro. Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CATEGORIES, analisarPlanejamento, createCompromisso, createExpense, createIncome, ehProtecao } from '../js/engine.js';
import { conversar, memoriaInicial } from '../js/caos/index.js';

const now = new Date(2026, 11, 2);
const comp = (nome, valorCents, dia) => createCompromisso({ nome, valorCents, dia, inicioMes: '2026-12' }, { now });
const compromissos = [comp('Plano de saúde', 45000, 20), comp('Seguro de vida', 6000, 25), comp('Internet', 10000, 15)];
const dados = gasto => ({ expenses: [createExpense({ amountCents: gasto, categoryId: 'mercado', date: '2026-12-02' }, { now })],
  incomes: [createIncome({ amountCents: 200000, sourceId: 'salario', date: '2026-12-01' }, { now })], categories: DEFAULT_CATEGORIES,
  compromissos, planos: [], accounts: [], budgets: {} });

test('o que é proteção', () => {
  assert.deepEqual(compromissos.map(ehProtecao), [true, true, false]);
  assert.equal(ehProtecao({ nome: 'Unimed' }), true);
  assert.equal(ehProtecao({ nome: 'Plano funerário' }), true);
});

test('no aperto, o C.A.O.S. diz pra pagar a proteção primeiro; com folga, não fala', () => {
  assert.deepEqual(analisarPlanejamento(dados(190000), '2026-12-05').protecao.map(c => c.nome), ['Plano de saúde', 'Seguro de vida']);
  const fala = g => conversar('cabe no mês?', dados(g), { today: '2026-12-05', memory: memoriaInicial(), rng: () => 0.5 }).fala.texto;
  assert.match(fala(190000), /paga primeiro Plano de saúde e Seguro de vida: atrasar pode cortar a cobertura/);
  assert.doesNotMatch(fala(50000), /cobertura/);
});
