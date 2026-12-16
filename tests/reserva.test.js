// 3.0.7 (ideia do AI Studio + C6 e Inter, JF 16/12): reserva de emergência com o prazo de resgate e o dinheiro em
// garantia do cartão fora da conta. Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAccount, createCartao, createExpense, createInvestimento, DEFAULT_CATEGORIES, prazoDeResgate, reservaDeEmergencia, textoPrazo } from '../js/engine.js';
import { conversar } from '../js/caos/index.js';

const now = new Date(2026, 11, 16, 10);
const cartao = createCartao({ bank: 'Banco Teste', limiteCents: 50000, fechamentoDia: 5, vencimentoDia: 12 }, { now, id: 'c1' });
const cofrinho = createAccount({ bank: 'Banco Teste', nickname: 'Cofrinho Teste', balanceCents: 400000, subtipo: 'cofrinho' }, { now, id: 'a1' });
const garantia = createAccount({ bank: 'Banco Teste', nickname: 'Garantia Teste', balanceCents: 50000, subtipo: 'cofrinho', reforcaCartaoId: 'c1' }, { now, id: 'a2' });
const corrente = createAccount({ bank: 'Banco Teste', balanceCents: 120000 }, { now, id: 'a3' });
const investimentos = [
  createInvestimento({ nome: 'CDB Teste', tipo: 'cdb', aplicadoCents: 300000, liquidez: 'd+30' }, { now, id: 'i1' }),
  createInvestimento({ nome: 'Tesouro Teste', tipo: 'tesouro', aplicadoCents: 100000, liquidez: 'd+1' }, { now, id: 'i2' }),
  createInvestimento({ nome: 'Ações Teste', tipo: 'acoes', aplicadoCents: 50000 }, { now, id: 'i3' }),
];
const expenses = ['2026-09', '2026-10', '2026-11'].map((m, i) => createExpense({ amountCents: 200000, categoryId: 'mercado', date: `${m}-10` }, { categories: DEFAULT_CATEGORIES, now, id: 'e' + i }));
const dados = { accounts: [cartao, cofrinho, garantia, corrente], investimentos, expenses, incomes: [], transferencias: [], categories: DEFAULT_CATEGORIES, compromissos: [] };

test('prazo de resgate pela liquidez anotada', () => {
  assert.equal(prazoDeResgate({ liquidez: 'diaria' }), 0);
  assert.equal(prazoDeResgate({ liquidez: 'd+30' }), 30);
  assert.equal(prazoDeResgate({ liquidez: 'vencimento' }), Infinity);
  assert.equal(prazoDeResgate({ tipo: 'poupanca' }), 0);
  assert.equal(prazoDeResgate({ tipo: 'cdb' }), null);
  assert.equal(textoPrazo(Infinity, '2028-01-03'), 'só no vencimento (03/01/2028)');
});

test('garantia do cartão e conta corrente não contam; o que demora e o que oscila ficam à parte', () => {
  const r = reservaDeEmergencia(dados, '2026-12-16');
  assert.equal(r.rapidoCents, 500000); // cofrinho 4.000 + Tesouro D+1 1.000
  assert.equal(r.demoraCents, 300000);
  assert.equal(r.oscilaCents, 50000);
  assert.equal(r.presoCents, 50000);
  assert.equal(r.custoMesCents, 200000);
  assert.equal(r.meses, 2.5);
});

test('o C.A.O.S. responde "tenho reserva?" com os meses e a garantia separada', () => {
  const t = conversar('tenho reserva de emergência?', dados, { today: '2026-12-16', now }).fala.texto;
  assert.match(t, /R\$\s5\.000,00 que sai rápido/);
  assert.match(t, /2,5 meses/);
  assert.match(t, /em 30 dias/);
  assert.match(t, /Preso como garantia do cartão: R\$\s500,00/);
});

test('"o que é reserva de emergência?" continua no glossário', () => {
  const r = conversar('o que é reserva de emergência?', dados, { today: '2026-12-16', now });
  assert.doesNotMatch(r.fala.texto, /sai rápido/);
  assert.match(r.fala.texto, /imprevisto/);
});

test('saldo total avisa quanto está preso como garantia', () => {
  const t = conversar('quanto tenho guardado no total?', dados, { today: '2026-12-16', now }).fala.texto;
  assert.match(t, /R\$\s500,00 está preso como garantia do cartão/);
});
