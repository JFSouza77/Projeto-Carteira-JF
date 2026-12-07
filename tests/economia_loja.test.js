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

// 3.2.4 (JF, 07/12: "na hora que abre o app e vê os gastos… ou anotando: ei, deixa eu passar uma ideia")
import { dicaDaCompra, dicaDasCompras } from '../js/caos/economia.js';
import { reagir as reagirLoja } from '../js/caos/index.js';

test('3.2.4: dica da compra pelo Lançar só na primeira do mês na rede (ignora a própria compra)', () => {
  const nova = { id: 'n', date: '2026-12-07', note: 'Atacadão', amountCents: 30000 };
  assert.match(dicaDaCompra({ texto: 'Atacadão', expenses: [nova], accounts: [], data: '2026-12-07', excluirId: 'n' }), /Cartão Atacadão/);
  const antes = { id: 'a', date: '2026-12-02', note: 'compra no atacadao', amountCents: 10000 };
  assert.equal(dicaDaCompra({ texto: 'Atacadão', expenses: [antes, nova], accounts: [], data: '2026-12-07', excluirId: 'n' }), null);
  assert.equal(dicaDaCompra({ texto: 'padaria', expenses: [], accounts: [], data: '2026-12-07' }), null);
});

test('3.2.4: ao abrir, a dica vem da rede onde mais gastou nos últimos 30 dias', () => {
  const gastos = [
    { id: '1', date: '2026-12-01', note: 'Carone', amountCents: 5000 },
    { id: '2', date: '2026-11-20', note: 'Atacadão', amountCents: 40000 },
    { id: '3', date: '2026-09-01', note: 'Zaffari', amountCents: 900000 }, // velho demais
  ];
  assert.match(dicaDasCompras(gastos, [], '2026-12-07'), /Atacadão/);
  // já tem o Cartão Atacadão e o Atacadão não tem clube: passa pra próxima rede (Carone, com clube)
  assert.match(dicaDasCompras(gastos, [{ tipo: 'cartao', bank: 'Cartão Atacadão' }], '2026-12-07'), /Clube Carone/);
  assert.equal(dicaDasCompras([], [], '2026-12-07'), null);
});

test('3.2.4: o C.A.O.S. fala a dica com abertura de amigo e respeita o intervalo de 2 dias', () => {
  const now = Date.UTC(2026, 11, 7, 15);
  const ev = [{ type: 'dica_loja', dica: 'DICA-X.', radar: true }, { type: 'boas_vindas' }];
  const r = reagirLoja(ev, { now, rng: () => 0.1 });
  assert.equal(r.fala.evento, 'dica_loja');
  assert.match(r.fala.texto, /DICA-X\./);
  const r2 = reagirLoja(ev, { now: now + 3_600_000, memory: r.memoria, rng: () => 0.1 });
  assert.notEqual(r2.fala?.evento, 'dica_loja');
});
