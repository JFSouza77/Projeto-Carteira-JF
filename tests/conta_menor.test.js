// 2.7.9 (JF, 08/12: "bancos que oferecem conta e cartão infantil pros adolescentes, tipo o C6 Yellow"): grupo de contas
// de criança e adolescente na lista de bancos, e o C.A.O.S. explica (cartão de débito, crédito só como adicional).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BANKS, GRUPOS_BANCO, GRUPO_MENOR, DEFAULT_CATEGORIES, createAccount } from '../js/engine.js';
import { entender } from '../js/caos/conversa.js';
import { conversar } from '../js/caos/index.js';

test('grupo de contas de criança e adolescente na lista (total em múltiplo de 5)', () => {
  const g = GRUPOS_BANCO.find(x => x.nome === 'Contas de criança e adolescente');
  assert.ok(g && g.itens.includes('C6 Yellow'));
  assert.equal(GRUPO_MENOR.length % 5, 0);
  assert.equal(BANKS.length % 5, 0);
  assert.ok(BANKS.includes('NextJoy (Bradesco)'));
});

test('"qual conta pra criança?" e "cartão pro meu filho de 12 anos" viram a explicação; gasto continua gasto', () => {
  const i = t => entender(t, { categories: DEFAULT_CATEGORIES }).intent;
  assert.equal(i('qual conta pra criança?'), 'conta_menor');
  assert.equal(i('cartão pro meu filho de 12 anos'), 'conta_menor');
  assert.equal(i('o que é o c6 yellow?'), 'conta_menor');
  assert.equal(i('gastei 30 no cartão do meu filho'), 'registrar_gasto');
  const d = { expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, accounts: [createAccount({ bank: 'Nubank', balanceCents: 0 })], budgets: {} };
  const t = conversar('qual conta pra criança?', d, { now: Date.UTC(2026, 11, 8, 15) }).fala.texto;
  assert.match(t, /C6 Yellow/);
  assert.match(t, /débito/);
  assert.match(t, /adicional/);
});
