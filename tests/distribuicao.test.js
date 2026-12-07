// 2.6.1 (JF, 07/12, ideia do PicPay): "Distribuição dos saldos" por banco, com porcentagem. Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAccount, distribuicaoDosSaldos, DEFAULT_CATEGORIES } from '../js/engine.js';
import { entender, responder } from '../js/caos/conversa.js';

const now = new Date(2026, 11, 1, 10);
const n1 = createAccount({ bank: 'Nubank', balanceCents: 60000 }, { now, id: 'a1' });
const n2 = createAccount({ bank: 'Nubank', balanceCents: 15000 }, { now, id: 'a2' });
const i1 = createAccount({ bank: 'Inter', balanceCents: 25000 }, { now, id: 'a3' });
const neg = createAccount({ bank: 'Caixa', balanceCents: -5000 }, { now, id: 'a4' });
const usd = createAccount({ bank: 'Wise', balanceCents: 99999, moeda: 'USD' }, { now, id: 'a5' });

test('agrupa por banco, só reais e saldo positivo, maior primeiro', () => {
  const d = distribuicaoDosSaldos([i1, n1, neg, usd, n2]);
  assert.equal(d.totalCents, 100000);
  assert.deepEqual(d.itens.map(i => [i.nome, i.cents, i.contas, i.pct]), [['Nubank', 75000, 2, 75], ['Inter', 25000, 1, 25]]);
  assert.equal(distribuicaoDosSaldos([]).itens.length, 0);
});

test('C.A.O.S.: "onde está meu dinheiro?" responde por banco', () => {
  for (const f of ['onde está meu dinheiro?', 'onde ta o meu dinheiro', 'distribuição dos meus saldos', 'em qual banco tenho mais?']) {
    assert.equal(entender(f, { categories: DEFAULT_CATEGORIES }).intent, 'distribuicao', f);
  }
  const dados = { accounts: [n1, n2, i1], expenses: [], incomes: [], transferencias: [], categories: DEFAULT_CATEGORIES, budgets: {} };
  const r = responder(entender('onde está meu dinheiro?', { categories: DEFAULT_CATEGORIES }), dados, { now: now.getTime() });
  assert.match(r.fato, /Nubank: R\$\s750,00 \(75%\); Inter: R\$\s250,00 \(25%\)/);
  assert.match(r.fato, /Quase tudo está no Nubank/);
  const vazio = responder(entender('onde está meu dinheiro?', { categories: DEFAULT_CATEGORIES }), { ...dados, accounts: [] }, { now: now.getTime() });
  assert.match(vazio.fato, /Atualize o saldo/);
});
