// 2.5.9 (JF, 07/12: "deixe separado a parte de contas internacionais: algumas pessoas e empresas possuem conta com
// dólar ou euro"): conta em outra moeda, fora do saldo em reais, com o C.A.O.S. sabendo conversar sobre ela.
// Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entender, responder } from '../js/caos/conversa.js';
import {
  DEFAULT_CATEGORIES, createAccount, createExpense, createTransferencia, accountBalance, totalBalance, formatMoeda,
  lancamentoNaConta, comValorOriginal, resumoInternacional, contaInternacional, contaEmReais, editarLancamento, validarBackup,
} from '../js/engine.js';

const now = new Date(2026, 11, 1, 10);
const real = createAccount({ bank: 'Banco Teste', balanceCents: 100000 }, { now, id: 'r1' });
const dolar = createAccount({ bank: 'Wise', balanceCents: 120000, moeda: 'USD' }, { now, id: 'u1' });
const euro = createAccount({ bank: 'Nomad', balanceCents: 5000, moeda: 'EUR' }, { now, id: 'e1' });
const mercado = { moedas: { USD: { nome: 'Dólar', atual: 5.4 }, EUR: { nome: 'Euro', atual: 6.2 } } };
const ent = t => entender(t, { categories: DEFAULT_CATEGORIES });
const dados = (extra = {}) => ({ accounts: [real, dolar], expenses: [], incomes: [], transferencias: [], categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [], mercado, ...extra });

test('conta em dólar: guarda a moeda, não rende CDI e fica fora do total em reais', () => {
  const c = createAccount({ bank: 'Wise', balanceCents: 1000, moeda: 'USD', rendeCdiPct: 100 }, { now });
  assert.equal(c.moeda, 'USD');
  assert.equal(c.rendeCdiPct ?? null, null);
  assert.equal(createAccount({ bank: 'X', balanceCents: 1 }, { now }).moeda, undefined); // real não grava moeda
  assert.ok(contaInternacional(dolar) && !contaEmReais(dolar));
  assert.equal(totalBalance([real, dolar], [], []), 100000);
  assert.equal(formatMoeda(123456, 'USD'), 'US$ 1.234,56');
  assert.equal(formatMoeda(-500, 'EUR'), '-€ 5,00');
});

test('gasto na conta em dólar: o mês conta em reais, o saldo da conta em dólar', () => {
  const g = comValorOriginal(createExpense({ amountCents: 10800, categoryId: 'lazer', accountId: 'u1', date: '2026-12-05' }, { categories: DEFAULT_CATEGORIES, now }), 'USD', 2000);
  assert.equal(accountBalance(dolar, [g], []), 120000 - 2000);
  // editou o valor em reais: o valor em dólar acompanha na mesma taxa
  const e = editarLancamento(g, { amountCents: 21600 });
  assert.equal(e.valorMoedaCents, 4000);
  assert.throws(() => comValorOriginal({}, 'XYZ', 100));
});

test('Chat: o lançamento se ajusta à conta escolhida', () => {
  // "gastei 20 na wise" (sem moeda na fala): 20 é na moeda da conta
  assert.deepEqual(lancamentoNaConta({ amountCents: 2000 }, dolar, mercado), { amountCents: 10800, moeda: 'USD', valorMoedaCents: 2000 });
  // fala em euro, conta em dólar: reais já convertidos, o dólar sai pela cotação
  assert.deepEqual(lancamentoNaConta({ amountCents: 6200, moeda: 'EUR', valorMoedaCents: 1000 }, dolar, mercado), { amountCents: 6200, moeda: 'USD', valorMoedaCents: 1148 });
  // conta em real: nada muda
  assert.deepEqual(lancamentoNaConta({ amountCents: 2000 }, real, mercado), { amountCents: 2000 });
  // sem cotação: não grava, explica
  assert.ok(lancamentoNaConta({ amountCents: 2000 }, dolar, null).erro);
});

test('transferência real → dólar pede quanto chegou e credita na moeda certa', () => {
  assert.throws(() => createTransferencia({ deId: 'r1', paraId: 'u1', amountCents: 54000 }, { accounts: [real, dolar], now }), /chegou|recebe/i);
  const t = createTransferencia({ deId: 'r1', paraId: 'u1', amountCents: 54000, recebidoCents: 9500 }, { accounts: [real, dolar], now: new Date(2026, 11, 2) });
  assert.equal(accountBalance(dolar, [], [], [t]), 129500);
  assert.equal(accountBalance(real, [], [], [t]), 46000);
});

test('resumo internacional soma por moeda e estima em reais', () => {
  const r = resumoInternacional([real, dolar, euro], [], [], [], mercado);
  assert.equal(r.contas.length, 2);
  assert.equal(r.emReaisCents, Math.round(120000 * 5.4) + Math.round(5000 * 6.2));
  assert.equal(resumoInternacional([dolar], [], [], [], null).semCotacao, true);
});

test('C.A.O.S.: "quanto tenho em dólar?" e "tenho conta na wise" não viram cotação nem boleto', () => {
  for (const f of ['quanto tenho em dolar?', 'tenho conta na wise', 'minha conta em euro', 'como mandar dinheiro pra fora?', 'vale a pena conta em dolar?']) {
    assert.equal(ent(f).intent, 'internacional', f);
  }
  assert.equal(ent('como está o dólar?').intent, 'mercado');
  assert.equal(ent('tenho conta pra pagar?').intent, 'pagar');
  const r = responder(ent('quanto tenho em dolar?'), dados(), { now: now.getTime() });
  assert.match(r.fato, /US\$\s1\.200,00/);
  assert.match(r.fato, /R\$\s6\.480,00/);
  assert.match(r.fato, /fora do saldo em reais/);
  assert.equal(r.avatar, 'plano_viagem'); // Turista, até o Cambista chegar do Perfil
  const custo = responder(ent('vale a pena conta em dolar?'), dados(), { now: now.getTime() });
  assert.match(custo.fato, /IOF/);
  const sem = responder(ent('quanto tenho em dolar?'), dados({ accounts: [real] }), { now: now.getTime() });
  assert.match(sem.fato, /Moeda da conta/);
});

test('C.A.O.S.: o saldo em reais não mistura o dólar', () => {
  const r = responder(ent('qual meu saldo?'), dados(), { now: now.getTime() });
  assert.match(r.fato, /Saldo estimado total: R\$\s1\.000,00/);
  assert.match(r.fato, /Wise US\$\s1\.200,00 \(não entra no total\)/);
  const so = responder(ent('qual meu saldo?'), dados({ accounts: [dolar] }), { now: now.getTime() });
  assert.match(so.fato, /só tem conta em outra moeda/);
});

test('backup: moeda inválida ou pela metade é barrada', () => {
  const ok = { app: 'carteira-jf', categories: DEFAULT_CATEGORIES, accounts: [real, dolar], expenses: [], incomes: [], transferencias: [] };
  const v = b => validarBackup(JSON.parse(JSON.stringify(b)));
  assert.equal(v(ok).ok, true, JSON.stringify(v(ok).erros));
  assert.equal(v({ ...ok, accounts: [{ ...dolar, moeda: 'XYZ' }] }).ok, false);
  const g = { ...createExpense({ amountCents: 100, categoryId: 'lazer', accountId: 'u1', date: '2026-12-05' }, { categories: DEFAULT_CATEGORIES, now }), moeda: 'USD' };
  assert.equal(v({ ...ok, expenses: [g] }).ok, false);
  assert.equal(v({ ...ok, expenses: [{ ...g, valorMoedaCents: 20 }] }).ok, true);
});

test('C.A.O.S.: gasto que cai na conta em dólar já é proposto em dólar (teste de estresse)', async () => {
  const { conversar } = await import('../js/caos/index.js');
  const d = dados();
  const ac = r => r.fala?.acao || r.acao;
  const t0 = now.getTime();
  // sem moeda na fala: o número é na moeda da conta
  let r = conversar('gastei 20 no mercado no debito da wise', d, { now: t0 });
  assert.deepEqual([ac(r).amountCents, ac(r).moeda, ac(r).valorMoedaCents], [10800, 'USD', 2000]);
  assert.match(r.fala.texto, /US\$\s20,00/);
  // "reais" na fala: o número é em reais
  r = conversar('gastei 20 reais no mercado no debito da wise', d, { now: t0 + 5000 });
  assert.deepEqual([ac(r).amountCents, ac(r).valorMoedaCents], [2000, 370]);
  // pagou com o saldo em dólar: sem o aviso de IOF do cartão
  r = conversar('gastei 20 dolares no mercado no debito da wise', d, { now: t0 + 9000 });
  assert.match(r.fala.texto, /sem IOF agora/);
  // sem cotação: não oferece um Confirmar que não ia gravar
  r = conversar('gastei 20 no mercado no debito da wise', dados({ mercado: null }), { now: t0 + 13000 });
  assert.equal(ac(r) ?? null, null);
  assert.match(r.fala.texto, /Lançar/);
  // conta em real continua igual
  r = conversar('gastei 20 no mercado no debito do banco teste', d, { now: t0 + 17000 });
  assert.equal(ac(r).amountCents, 2000);
  assert.equal(ac(r).moeda, undefined);
});
