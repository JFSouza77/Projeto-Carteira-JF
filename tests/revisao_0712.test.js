// 3.1.2 / 2.6.4 (07/12, revisão pedida pelo JF): os 3 erros que o teste do Wally achou no Chat
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { lerPagamento } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES, descricaoAutomatica } from '../js/engine.js';

const now = Date.UTC(2026, 11, 7, 15);
const accounts = [
  { id: 'i', tipo: 'cartao', bank: 'Inter', limiteCents: 200000, fechamentoDia: 1, vencimentoDia: 10 },
  { id: 'r', tipo: 'cartao', bank: 'Cartão Riachuelo', limiteCents: 50000, fechamentoDia: 1, vencimentoDia: 10 },
  { id: 'n', tipo: 'conta', bank: 'Nubank', saldoCents: 100000, saldoEm: '2026-12-01' },
];
const d = { expenses: [], incomes: [], accounts, categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [], planos: [] };

test('"na riachuelo no cartão" vai pro Cartão Riachuelo no crédito, sem perguntar', () => {
  assert.deepEqual(lerPagamento('comprei 120 na riachuelo no cartão', accounts), { forma: 'credito', accountId: 'r' });
  assert.equal(lerPagamento('comprei 120 na riachuelo no pix', accounts).accountId, undefined); // pix não vai pro cartão
});

test('com o "crédito ou débito?" aberto, "onde está meu dinheiro?" é pergunta nova, não resposta', () => {
  const acao = { tipo: 'registrar_gasto', amountCents: 12000, categoryId: 'roupas', forma: 'cartao', note: 'Roupa' };
  const mem = { aguardando: { tipo: 'pagamento', acao, em: now } };
  const r = conversar('onde está meu dinheiro?', d, { now, memory: mem });
  assert.ok(!r.fala.acao, 'não pode propor o gasto em dinheiro');
  assert.doesNotMatch(r.fala.texto, /em dinheiro/);
  // e a resposta de verdade continua funcionando
  const r2 = conversar('dinheiro', d, { now, memory: mem });
  assert.equal(r2.fala.acao?.forma, 'dinheiro');
});

test('"compra do mês no mercado" não vira "Compra do mês · Compra mes mercado"', () => {
  const g = (note) => descricaoAutomatica({ tipo: 'gasto', categoryId: 'mercado', amountCents: 55000, note });
  assert.equal(g('Compra mês mercado'), 'Compra do mês');
  assert.equal(g('Assaí'), 'Compra do mês · Assaí');
});

// 3.1.3 (JF, 07/12): cartão de loja só tem crédito
test('cartão de loja é sempre crédito; débito/pix do banco continuam como ditos', () => {
  const acc = [...accounts, { id: 'a', tipo: 'cartao', bank: 'Amazon', limiteCents: 100000, fechamentoDia: 1, vencimentoDia: 10 }];
  assert.deepEqual(lerPagamento('comprei 120 no débito do cartão riachuelo', acc), { forma: 'credito', accountId: 'r' });
  assert.deepEqual(lerPagamento('gastei 50 no cartão da amazon', acc), { forma: 'credito', accountId: 'a' });
  assert.deepEqual(lerPagamento('comprei 80 na amazon no cartão', acc), { forma: 'credito', accountId: 'a' });
  assert.deepEqual(lerPagamento('comprei 120 na riachuelo no débito do nubank', acc), { forma: 'debito', accountId: 'n' });
  assert.equal(lerPagamento('comprei 120 na riachuelo no pix', acc).forma, 'pix');
});
