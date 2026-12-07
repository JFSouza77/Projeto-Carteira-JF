// 3.2.3 (JF, 07/12, no Atacadão): dica do cartão e do clube da própria loja, com a ironia do "não, obrigado"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { redeDoTexto, dicaDaRede, REDES } from '../js/caos/economia.js';
import { conversar, memoriaInicial } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES, createAccount, createExpense } from '../js/engine.js';

const nu = createAccount({ bank: 'Nubank', balanceCents: 10000 });
const base = { expenses: [], incomes: [], accounts: [nu], categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [] };
const fala = (f, d = base) => conversar(f, d, '2026-12-07', memoriaInicial(), { humor: 'normal', rng: () => 0.5 }).fala.texto;

test('acha a rede no texto e monta a dica do cartão e do clube', () => {
  assert.equal(redeDoTexto('gastei 300 no Atacadão').nome, 'Atacadão');
  assert.equal(redeDoTexto('gastei 90 no extrabom').nome, 'Extrabom');
  assert.equal(redeDoTexto('gastei 40 no mercado'), null);
  assert.match(dicaDaRede(redeDoTexto('atacadão')), /Cartão Atacadão/);
  assert.match(dicaDaRede(redeDoTexto('carone')), /Clube Carone/);
  assert.equal(dicaDaRede(redeDoTexto('atacadão'), { jaTem: true }), null, 'já tem o cartão: não insiste');
  for (const r of REDES) assert.ok(r.cartao || r.clube, r.nome);
});

test('compra no Atacadão ganha a dica, uma vez por mês', () => {
  assert.match(fala('gastei 320 no atacadão no débito do nubank'), /cartão da loja.*Cartão Atacadão.*fatura inteira em dia/s);
  const jaFoi = { ...base, expenses: [createExpense({ amountCents: 100, categoryId: 'mercado', date: '2026-12-02', note: 'Atacadão' })] };
  assert.doesNotMatch(fala('gastei 320 no atacadão no débito do nubank', jaFoi), /Cartão Atacadão/);
  assert.match(fala('gastei 150 no extrabom no pix'), /Clube Extrabom/);
});

test('perguntas: cartão da loja vale a pena? clube compensa?', () => {
  assert.match(fala('vale a pena fazer o cartão da loja?'), /recusa.*fatura inteira em dia/s);
  assert.match(fala('clube de desconto compensa?'), /CPF no caixa/);
  assert.doesNotMatch(fala('gastei 50 no clube'), /CPF no caixa/, 'gasto no clube não vira dica');
});
