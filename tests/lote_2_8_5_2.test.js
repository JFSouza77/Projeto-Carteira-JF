// 2.8.5.2 (JF, 09/12): "nos próximos prints, até eu falar que acabou… foi feira? vai tudo na categoria da feira"
import test from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const dados = { accounts: [], expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, transferencias: [] };
const falar = (texto, memory = {}, now = 1_800_000_000_000) =>
  conversar(texto, dados, { today: '2026-12-09', memory, mood: 'suave', rng: () => 0.3, now });

test('abre a leva com a categoria dita ("feira" vai em Mercado)', () => {
  const r = falar('nos próximos prints, até eu falar que acabou, serão tudo comprovantes da feira');
  assert.equal(r.memoria.lote.categoryId, 'mercado');
  assert.match(r.fala.texto, /acabou/);
});

test('outra categoria: farmácia vai em Saúde', () => {
  assert.equal(falar('os próximos prints são tudo farmácia').memoria.lote.categoryId, 'saude');
});

test('"acabou" fecha a leva', () => {
  const a = falar('os próximos prints são tudo feira');
  const b = falar('acabou', a.memoria);
  assert.equal(b.memoria.lote, null);
  assert.match(b.fala.texto, /Mercado/);
});

test('sem categoria, pergunta qual e não abre leva', () => {
  const r = falar('vou te mandar uns prints');
  assert.ok(!r.memoria.lote);
  assert.match(r.fala.texto, /categoria/);
});

test('leva fecha sozinha em 1 hora (JF, 09/12: 6h era muito)', () => {
  const a = falar('os próximos prints são tudo feira');
  const b = falar('acabou', a.memoria, 1_800_000_000_000 + 61 * 60_000);
  assert.match(b.fala.texto, /Não tinha nenhuma leva/);
  const c = falar('acabou', a.memoria, 1_800_000_000_000 + 59 * 60_000);
  assert.match(c.fala.texto, /acabou a leva/);
  assert.match(a.fala.texto, /1 hora/);
});

test('um gasto no meio não fecha a leva', () => {
  const a = falar('os próximos prints são tudo feira');
  const b = falar('gastei 20 no uber', a.memoria);
  assert.equal(b.memoria.lote.categoryId, 'mercado');
});
