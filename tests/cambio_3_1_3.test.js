// 3.1.3 (JF, 18/12, "Comprar Dólar" no Inter pra Global Account: "se eu mandar no chat, ele vai entender?"). Comprar
// moeda não é gasto: vira transferência real → moeda, com o custo do IOF e do spread. Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { lerCambio } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const banco = { id: 'bt', bank: 'Banco Teste', tipo: 'corrente', balanceCents: 50000, balanceAt: 0 };
const nu = { id: 'nu', bank: 'Nubank', tipo: 'corrente', balanceCents: 50000, balanceAt: 0 };
const usd = { id: 'usd', bank: 'Banco Teste', nickname: 'Conta Global', tipo: 'corrente', moeda: 'USD', balanceCents: 0, balanceAt: 0 };
const mercado = { moedas: { USD: { atual: 5.5 } } };
const falar = (t, accounts = [nu, banco, usd]) => conversar(t, { expenses: [], incomes: [], accounts, categories: DEFAULT_CATEGORIES, transferencias: [], mercado },
  { today: '2026-12-18', now: Date.parse('2026-12-18T18:20:00'), mood: 'suave', memory: {}, rng: () => 0.3 }).fala;

test('lê os dois valores e a moeda; compra de coisa em dólar não é câmbio', () => {
  assert.deepEqual(lerCambio('comprei 2,50 dólares com 15 reais'), { moeda: 'USD', brlCents: 1500, foraCents: 250 });
  assert.deepEqual(lerCambio('comprei US$ 2,50 por R$ 15'), { moeda: 'USD', brlCents: 1500, foraCents: 250 });
  assert.equal(lerCambio('troquei 100 reais por euro').moeda, 'EUR');
  assert.equal(lerCambio('comprei um tênis de 20 dólares'), null);
  assert.equal(lerCambio('comprar dólar vale a pena?'), null);
});

test('vira transferência pra conta em dólar, saindo do banco da conta global, com o custo', () => {
  const f = falar('comprei 2,50 dólares com 15 reais');
  assert.equal(f.intent, 'cambio');
  assert.deepEqual({ ...f.acao, date: undefined }, { tipo: 'transferir', deId: 'bt', paraId: 'usd', amountCents: 1500, recebidoCents: 250, date: undefined });
  assert.match(f.texto, /Não é gasto/); assert.match(f.texto, /custaram uns R\$\s1,25/);
});

test('sem conta em dólar: explica e pede pra cadastrar, sem lançar gasto', () => {
  const f = falar('comprei 2,50 dólares com 15 reais', [nu, banco]);
  assert.ok(!f.acao); assert.match(f.texto, /cadastra a conta em dólar/);
  assert.equal(falar('comprei um tênis de 20 dólares').intent, 'registrar_gasto');
});
