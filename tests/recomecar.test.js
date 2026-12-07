// JF, 16/11: "zerar os valores dos bancos sem apagar os bancos" (Recomeçar, em Ajustes)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { zerarSaldos, createAccount, createCartao, createExpense, accountBalance, faturaDoCartao, DEFAULT_CATEGORIES } from '../js/engine.js';

test('zerar saldos: conta vai a 0 a partir de agora, cartão volta a 0 de já usado; o resto continua', () => {
  const antes = new Date('2026-11-01T10:00:00');
  const conta = { ...createAccount({ bank: 'Inter', nickname: 'principal', balanceCents: 50000 }, { now: antes, id: 'c1' }), pisoCents: 10000 };
  const cartao = createCartao({ bank: 'Nubank', limiteCents: 200000, fechamentoDia: 5, vencimentoDia: 12, usadoCents: 30000 }, { now: antes, id: 'k1' });
  const gasto = createExpense({ amountCents: 4000, categoryId: 'mercado', date: '2026-11-10', accountId: 'c1' }, { categories: DEFAULT_CATEGORIES, id: 'g1', now: new Date('2026-11-10T12:00:00') });
  assert.equal(accountBalance(conta, [gasto], []), 46000);
  const agora = new Date('2026-11-16T12:00:00');
  const [c, k] = zerarSaldos([conta, cartao], { now: agora });
  assert.equal(c.balanceCents, 0);
  assert.equal(accountBalance(c, [gasto], []), 0, 'gasto de antes não conta mais');
  assert.equal(c.pisoCents, 10000);
  assert.equal(c.nickname, 'principal');
  assert.equal(k.usadoInicialCents, 0);
  assert.equal(k.limiteCents, 200000);
  assert.equal(faturaDoCartao(k, [], '2026-11-16').usadoCents, 0);
  assert.equal(conta.balanceCents, 50000, 'não mexe no original');
});

// 2.7.1 (JF, 07/12: "resetei e ele lembrou do salário e do auxílio"): o reset é um só e apaga os pagamentos; a conta
// fixa que já venceu não pode virar atrasada por isso.
import { quitarVencidos, situacaoCompromissos, createCompromisso } from '../js/engine.js';
test('começar do zero: conta fixa que já venceu fica quitada, a que ainda vai vencer continua aberta', () => {
  const agora = new Date('2026-09-10T12:00:00');
  const aluguel = createCompromisso({ nome: 'Aluguel', valorCents: 120000, dia: 5, tipo: 'conta' }, { now: agora });
  const luz = createCompromisso({ nome: 'Luz', valorCents: 15000, dia: 20, tipo: 'conta' }, { now: agora });
  const hoje = '2026-12-07';
  const antes = situacaoCompromissos([aluguel, luz], [], hoje);
  assert.ok(antes.some(c => c.anterior), 'sem pagamentos, os meses de trás viram atraso');
  const quitadas = quitarVencidos([aluguel, luz], hoje);
  const porId = new Map(quitadas.map(c => [c.id, c]));
  const depois = situacaoCompromissos([aluguel, luz].map(c => porId.get(c.id) || c), [], hoje);
  assert.equal(depois.filter(c => c.anterior).length, 0, 'nada atrasado depois do recomeço');
  assert.equal(depois.find(c => c.nome === 'Aluguel').status, 'pago', 'aluguel de dia 5 já tinha vencido');
  assert.equal(depois.find(c => c.nome === 'Luz').status, 'aberto', 'luz de dia 20 ainda vai vencer');
});

// 2.7.1.2 (JF: "começar do zero zera tudo e ele esquece quem você é; o reset de saldo só entrada, saída e saldo")
test('os dois resets: zerar saldos zera o dinheiro (cartão junto) e guarda os cadastros; começar do zero apaga tudo', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('id="zerar-saldos"') && html.includes('id="recomecar-tudo"'));
  const aj = readFileSync(new URL('../js/telas/ajustes.js', import.meta.url), 'utf8');
  const zerar = aj.slice(aj.indexOf('async function apagarLancamentos'));
  assert.match(zerar, /db\.remove\(db\.STORES\.incomes/);
  assert.ok(!/cartoes\.has/.test(zerar), 'compra no cartão também sai (zerar o dinheiro)');
  assert.match(zerar, /faturaPagaAte: null/);
  assert.match(zerar, /quitarVencidos/);
  const tudo = aj.slice(aj.indexOf('export async function comecarDoZero'), aj.indexOf('async function apagarLancamentos'));
  for (const s of ['S.accounts', 'S.compromissos', "setMeta('perfil', null)", "'chat'", "'caosMemory'"]) assert.ok(tudo.includes(s), s);
});
