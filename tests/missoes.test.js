// 3.1.7 Missões da semana (plano da repaginada). Dados inventados. 2026-12-21 é segunda-feira.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missoesDaSemana, inicioDaSemana } from '../js/missoes.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const g = (v, cat, date) => ({ id: `${cat}${date}${v}`, amountCents: v, categoryId: cat, date });
function base() {
  const expenses = [];
  // 4 semanas antes: delivery R$ 100 por semana (média) → teto R$ 80
  for (const d of ['2026-11-24', '2026-12-01', '2026-12-08', '2026-12-15']) expenses.push(g(10000, 'delivery', d));
  expenses.push(g(3000, 'delivery', '2026-12-21'), g(2000, 'mercado', '2026-12-22'), g(1500, 'mercado', '2026-12-24'));
  return { expenses, incomes: [], categories: DEFAULT_CATEGORIES, diasSemGasto: ['2026-12-23'] };
}

test('semana começa na segunda', () => {
  assert.equal(inicioDaSemana('2026-12-25'), '2026-12-21');
  assert.equal(inicioDaSemana('2026-12-21'), '2026-12-21');
  assert.equal(inicioDaSemana('2026-12-27'), '2026-12-21');
});

test('3 missões com o progresso tirado do que foi anotado', () => {
  const r = missoesDaSemana(base(), '2026-12-25');
  const [anotar, teto, sem] = r.missoes;
  assert.deepEqual([anotar.id, anotar.feito, anotar.ok], ['anotar', 4, false]); // 21, 22, 23 (não gastei), 24
  assert.equal(teto.id, 'teto');
  assert.equal(teto.total, 8000);
  assert.equal(teto.feito, 3000);
  assert.equal(teto.falhou, false);
  assert.equal(sem.feito, 1); // só o dia marcado (dia 25 é hoje e ainda não acabou)
});

test('passou do teto: falhou; domingo sem passar: cumprida', () => {
  const d = base();
  d.expenses.push(g(6000, 'delivery', '2026-12-25'));
  assert.equal(missoesDaSemana(d, '2026-12-25').missoes[1].falhou, true);
  const ok = missoesDaSemana(base(), '2026-12-27').missoes[1];
  assert.equal(ok.ok, true);
});

test('sem histórico não inventa teto', () => {
  const r = missoesDaSemana({ expenses: [g(1000, 'mercado', '2026-12-25')], categories: DEFAULT_CATEGORIES }, '2026-12-25');
  assert.deepEqual(r.missoes.map(m => m.id), ['anotar', 'sem_gasto']);
});
