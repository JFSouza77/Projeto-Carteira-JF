// 2.7.7 (JF, 08/12: "se aquele cartão for um cartão de alimentação, tipo o Lecard, ele já configura o gasto… evita
// perguntas desnecessárias"): gasto no cartão de vale sai do saldo do vale (débito, sem fatura), na categoria certa,
// sem perguntar como pagou. Contas e valores inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAccount, createCartao, DEFAULT_CATEGORIES, ehContaBeneficio } from '../js/engine.js';
import { conversar } from '../js/caos/index.js';
import { valeDoTexto } from '../js/caos/conversa.js';

const now = Date.UTC(2026, 11, 8, 15);
const banco = createAccount({ bank: 'Nubank', balanceCents: 50000 });
const alelo = createAccount({ bank: 'Alelo', balanceCents: 60000 });
const lecard = createAccount({ bank: 'LeCard', balanceCents: 40000 });
const dados = contas => ({ expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, accounts: contas, budgets: {} });
const fala = (t, contas, memory) => conversar(t, dados(contas), { now, memory });

test('cartão de vale é reconhecido pelo banco ou pelo apelido; cartão de crédito nunca', () => {
  assert.equal(ehContaBeneficio(alelo), true);
  assert.equal(ehContaBeneficio(lecard), true);
  assert.equal(ehContaBeneficio(createAccount({ bank: 'Outro', nickname: 'VR da firma', balanceCents: 0 })), true);
  assert.equal(ehContaBeneficio(banco), false);
  assert.equal(ehContaBeneficio(createCartao({ bank: 'Alelo', limiteCents: 100000, fechamentoDia: 1, vencimentoDia: 10 })), false);
});

test('"gastei 35 no lecard" vai pra Restaurante, no débito do LeCard, sem perguntar', () => {
  const a = fala('gastei 35 no lecard', [banco, lecard]).fala.acao;
  assert.deepEqual([a.categoryId, a.forma, a.accountId, a.amountCents], ['restaurante', 'debito', lecard.id, 3500]);
});

test('"no crédito do alelo" continua saindo do saldo do vale, sem parcela', () => {
  const r = fala('almocei 38 no crédito do alelo', [banco, alelo]).fala;
  assert.deepEqual([r.acao.forma, r.acao.accountId, r.acao.parcelas], ['debito', alelo.id, 1]);
  assert.match(r.texto, /sem fatura/);
});

test('vale no mercado vai pra Mercado; "no vr" com um vale só cai nele', () => {
  assert.equal(fala('gastei 120 no mercado com o vale', [banco, alelo]).fala.acao.categoryId, 'mercado');
  const a = fala('gastei 30 no vr', [banco, alelo]).fala.acao;
  assert.deepEqual([a.categoryId, a.accountId, a.note || ''], ['restaurante', alelo.id, '']);
});

test('com dois vales e sem dizer qual, pergunta só "Qual vale?" e a resposta fecha', () => {
  const r1 = fala('gastei 30 no vr', [banco, alelo, lecard]);
  assert.match(r1.fala.texto, /Qual vale\?/);
  const mem = { ...r1.memoria, aguardando: r1.memoria.aguardando || { ...r1.fala.aguardar, em: now } };
  const r2 = conversar('LeCard', dados([banco, alelo, lecard]), { now: now + 1000, memory: mem }).fala;
  assert.deepEqual([r2.acao.categoryId, r2.acao.accountId, r2.acao.forma], ['restaurante', lecard.id, 'debito']);
  assert.equal(r2.acao.qualVale, undefined);
});

test('gasto em banco comum não muda', () => {
  const a = fala('gastei 50 no mercado no débito do nubank', [banco, alelo]).fala.acao;
  assert.deepEqual([a.categoryId, a.accountId], ['mercado', banco.id]);
  assert.equal(valeDoTexto('gastei 60 no restaurante', [banco]), null);
});
