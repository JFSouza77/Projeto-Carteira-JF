// 2.4.0 (JF, 04/12, visto no Mercado Pago): "Você usou R$ X do limite dos cartões em N bancos". Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCartao, createExpense, resumoCartoes, DEFAULT_CATEGORIES } from '../js/engine.js';
import { conversar } from '../js/caos/index.js';

const hoje = '2026-12-04';
const a = createCartao({ bank: 'Nubank', limiteCents: 100000, fechamentoDia: 25, vencimentoDia: 5 }, { id: 'c1', now: new Date('2026-12-01T12:00:00') });
const b = createCartao({ bank: 'Inter', limiteCents: 50000, fechamentoDia: 10, vencimentoDia: 20, usadoCents: 10000 }, { id: 'c2', now: new Date('2026-12-01T12:00:00') });
const g = createExpense({ amountCents: 30000, categoryId: 'mercado', date: hoje, accountId: 'c1', forma: 'credito' }, { categories: DEFAULT_CATEGORIES });

test('soma o limite e o usado de todos os cartões e conta os bancos', () => {
  const r = resumoCartoes([a, b], [g], [], [], hoje);
  assert.equal(r.limiteCents, 150000);
  assert.equal(r.usadoCents, 40000);
  assert.equal(r.disponivelCents, 110000);
  assert.equal(r.pct, 27);
  assert.equal(r.bancos, 2);
  assert.deepEqual(r.itens.map(i => [i.nome, i.usadoCents]), [['Nubank · Cartão', 30000], ['Inter · Cartão', 10000]]);
  assert.equal(resumoCartoes([], [], [], [], hoje).itens.length, 0);
});

test('o C.A.O.S. começa pelo total quando há 2 cartões ou mais', () => {
  const r = conversar('como está meu cartão?', { expenses: [g], incomes: [], accounts: [a, b], categories: DEFAULT_CATEGORIES }, { today: hoje, now: Date.parse(`${hoje}T15:00:00Z`) });
  assert.match(r.fala.texto, /Somando os 2 cartões: você usou R\$\s?400,00 de R\$\s?1\.500,00 \(27%\), em 2 bancos/);
});

// 2.4.2 (JF, 04/12: vai recomeçar o mês): acertar o cartão com o que o app do banco mostra, sem contar duas vezes.
import { ajustarCartao, faturaDoCartao } from '../js/engine.js';

test('acerta o já usado e o limite do cartão pelo app do banco', () => {
  const agora = new Date('2026-12-04T18:00:00');
  const zerado = ajustarCartao(a, { usadoCents: 43100, limiteCents: 120000 }, [], { now: agora });
  assert.equal(zerado.limiteCents, 120000);
  assert.equal(faturaDoCartao(zerado, [], hoje).usadoCents, 43100);
  const comGasto = ajustarCartao(a, { usadoCents: 43100 }, [g], { now: agora });
  assert.equal(faturaDoCartao(comGasto, [g], hoje).usadoCents, 43100, 'o total bate com o banco, com ou sem o gasto já lançado');
  assert.throws(() => ajustarCartao(a, { usadoCents: -1 }, []));
  assert.throws(() => ajustarCartao(a, { usadoCents: 100, limiteCents: 0 }, []));
});
