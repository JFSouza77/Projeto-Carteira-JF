// 2.5.2 (JF, 04/12): saldo de partida e o papel de cada conta/cartão. Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAccount, createCartao, createExpense, createIncome, accountBalance, saldoDePartida, pedeSaldoDePartida,
  definirPapel, textoPapel, usoDasContas, sugestaoDePapel, DEFAULT_CATEGORIES } from '../js/engine.js';

const cats = DEFAULT_CATEGORIES;
const zerada = createAccount({ bank: 'Nubank', balanceCents: 0 }, { now: new Date('2026-12-04T08:00:00') });

test('saldo de partida: o trocadinho que já estava soma com o salário, sem virar lançamento', () => {
  const sal = { ...createIncome({ amountCents: 300000, sourceId: 'salario', date: '2026-12-04', accountId: zerada.id }), createdAt: new Date('2026-12-04T09:00:00').getTime() };
  const d = { incomes: [sal], expenses: [], transferencias: [], today: '2026-12-04' };
  assert.equal(pedeSaldoDePartida(zerada, sal, d), true);
  const nova = saldoDePartida(zerada, 23000, d);
  assert.equal(accountBalance(nova, [], [sal]), 323000);
  // depois do "Começar do zero", salário de dia 2 anotado hoje: com o saldo de partida antes dele, passa a somar
  const sal2 = { ...sal, date: '2026-12-02' };
  assert.equal(pedeSaldoDePartida(zerada, sal2, { ...d, incomes: [sal2] }), true);
  assert.equal(accountBalance(saldoDePartida(zerada, 23000, { ...d, incomes: [sal2], desde: sal2.date }), [], [sal2]), 323000);
  // conta sem lançamento: vale de hoje
  assert.equal(accountBalance(saldoDePartida(zerada, 5000, { today: '2026-12-04' }), [], []), 5000);
  // já tem outro lançamento, ou saldo diferente de zero, ou já perguntou: não pergunta
  const g = createExpense({ amountCents: 1000, categoryId: 'mercado', date: '2026-12-04', accountId: zerada.id }, { categories: cats });
  assert.equal(pedeSaldoDePartida(zerada, sal, { ...d, expenses: [g] }), false);
  assert.equal(pedeSaldoDePartida({ ...zerada, balanceCents: 100 }, sal, d), false);
  assert.equal(pedeSaldoDePartida({ ...zerada, partidaPerguntada: true }, sal, d), false);
  assert.throws(() => saldoDePartida(createCartao({ bank: 'Inter', limiteCents: 1000, fechamentoDia: 1, vencimentoDia: 10 }), 100));
});

test('papel da conta: grava, tira e descreve', () => {
  const inter = createCartao({ bank: 'Inter', limiteCents: 100000, fechamentoDia: 1, vencimentoDia: 10 });
  const p = definirPapel(inter, { papel: 'categoria', papelCat: 'mercado' }, { categories: cats });
  assert.equal(textoPapel(p, cats), 'seu cartão de mercado');
  assert.equal(textoPapel(definirPapel(zerada, { papel: 'coringa', papelNota: 'pra tudo' }, { categories: cats }), cats), 'o coringa (pra tudo)');
  assert.equal(definirPapel(p, {}, { categories: cats }).papel, undefined);
  assert.throws(() => definirPapel(inter, { papel: 'categoria', papelCat: 'nada' }, { categories: cats }));
});

test('uso das contas e a sugestão de papel (uma vez por conta)', () => {
  const inter = { ...createCartao({ bank: 'Inter', limiteCents: 100000, fechamentoDia: 1, vencimentoDia: 10 }), id: 'inter' };
  const mp = { ...createCartao({ bank: 'Mercado Pago', limiteCents: 100000, fechamentoDia: 1, vencimentoDia: 10 }), id: 'mp' };
  const g = (acc, cat, note, dia) => createExpense({ amountCents: 5000, categoryId: cat, note, date: `2026-12-0${dia}`, accountId: acc }, { categories: cats });
  const gastos = [1, 2, 3, 4, 5, 6].map(d => g('inter', 'mercado', 'Mercado', d)).concat([g('inter', 'lazer', 'Cinema', 7)],
    [1, 2, 3].map(d => g('mp', 'compras', 'Mercado Livre', d)));
  const u = usoDasContas([inter, mp], gastos, '2026-12-08');
  assert.equal(u[0].id, 'inter');
  assert.equal(u[0].top.categoryId, 'mercado');
  assert.equal(u[0].top.pct, 86);
  assert.equal(u[1].loja, 'Mercado Livre');
  const s = sugestaoDePapel([inter, mp], gastos, '2026-12-08');
  assert.deepEqual([s.accountId, s.categoryId], ['inter', 'mercado']);
  assert.equal(sugestaoDePapel([inter, mp], gastos, '2026-12-08', ['inter']), null);
  assert.equal(sugestaoDePapel([{ ...inter, papel: 'coringa' }, mp], gastos, '2026-12-08'), null);
});

test('C.A.O.S. entende "já tinha 230 no Nubank" e "pra onde vai o gasto de cada cartão"', async () => {
  const { entender, responder } = await import('../js/caos/conversa.js');
  const { DEFAULT_CATEGORIES, contaDoPapel } = await import('../js/engine.js');
  const accounts = [{ id: 'n', bank: 'Nubank', balanceCents: 0, balanceAt: Date.now() },
    { id: 'i', bank: 'Inter', tipo: 'cartao', limiteCents: 100000, papel: 'categoria', papelCat: 'mercado' }];
  const expenses = Array.from({ length: 6 }, (_, k) => ({ id: `e${k}`, accountId: 'i', categoryId: 'mercado', amountCents: 5000, date: '2026-12-02', note: 'Feira' }));
  const dados = { accounts, expenses, categories: DEFAULT_CATEGORIES, incomes: [] };
  const i1 = entender('eu já tinha 230 no nubank', { categories: DEFAULT_CATEGORIES });
  assert.equal(i1.intent, 'saldo_partida');
  assert.deepEqual(responder(i1, dados, { today: '2026-12-04' }).acao, { tipo: 'saldo_partida', accountId: 'n', valorCents: 23000 });
  const i2 = entender('pra onde vai o gasto de cada cartão?', { categories: DEFAULT_CATEGORIES });
  assert.equal(i2.intent, 'uso_contas');
  assert.match(responder(i2, dados, { today: '2026-12-04' }).fato, /seu cartão de mercado.*100% mercado.*Feira/);
  assert.equal(entender('gastei 30 no mercado', { categories: DEFAULT_CATEGORIES }).intent, 'registrar_gasto');
  assert.equal(contaDoPapel(accounts, 'mercado').id, 'i');
  assert.equal(contaDoPapel(accounts, 'lazer'), null);
});
