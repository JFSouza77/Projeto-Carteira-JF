// 2.5.0 (JF, 04/12: "senta a mão e faz tudo"): a cara de empresa (etapa 2). Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIAS_EMPRESA, DEFAULT_CATEGORIES, categoriasDoEspaco, fontesDoEspaco, fluxoDeCaixa, createExpense, createIncome } from '../js/engine.js';

test('a Empresa tem categorias e entradas próprias (regra do 0 ou 5)', () => {
  assert.equal(CATEGORIAS_EMPRESA.length % 5, 0);
  assert.equal(new Set(CATEGORIAS_EMPRESA.map(c => c.id)).size, CATEGORIAS_EMPRESA.length);
  assert.equal(categoriasDoEspaco('empresa'), CATEGORIAS_EMPRESA);
  assert.equal(categoriasDoEspaco('pessoal'), DEFAULT_CATEGORIES);
  for (const id of ['prolabore', 'impostos', 'fornecedores', 'outros']) assert.ok(CATEGORIAS_EMPRESA.some(c => c.id === id), id);
  const emp = fontesDoEspaco('empresa').map(s => s.id);
  assert.ok(emp.includes('vendas') && emp.includes('servicos') && !emp.includes('salario'));
  const pes = fontesDoEspaco('pessoal').map(s => s.id);
  assert.ok(pes.includes('salario') && !pes.includes('vendas'));
  assert.equal(pes.length % 5, 0);
});

test('fluxo de caixa: entrou, saiu, sobrou, pró-labore, impostos e o mês anterior', () => {
  const cats = CATEGORIAS_EMPRESA;
  const g = (v, c, d) => createExpense({ amountCents: v, categoryId: c, date: d }, { categories: cats });
  const e = (v, d) => createIncome({ amountCents: v, sourceId: 'vendas', date: d });
  const gastos = [g(30000, 'fornecedores', '2026-12-02'), g(150000, 'prolabore', '2026-12-05'), g(8105, 'impostos', '2026-12-20'), g(10000, 'fornecedores', '2026-11-10')];
  const entradas = [e(400000, '2026-12-03'), e(50000, '2026-11-15')];
  const f = fluxoDeCaixa(gastos, entradas, '2026-12');
  assert.equal(f.entrou, 400000);
  assert.equal(f.saiu, 188105);
  assert.equal(f.resultado, 211895);
  assert.equal(f.prolabore, 150000);
  assert.equal(f.impostos, 8105);
  assert.equal(f.margemPct, 53);
  assert.equal(f.mesAnterior, '2026-11');
  assert.equal(f.anterior.resultado, 40000);
  assert.equal(fluxoDeCaixa([], [], '2026-01').mesAnterior, '2025-12');
  assert.equal(fluxoDeCaixa([], [], '2026-01').margemPct, null);
});

// 2.9.7 do C.A.O.S. (etapa 3): ele sabe em que espaço está
import { conversar } from '../js/caos/index.js';
const hoje = '2026-12-04';
const fala = (t, d) => conversar(t, { expenses: [], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, ...d }, { today: hoje, now: Date.parse(`${hoje}T15:00:00Z`) }).fala;

test('no Pessoal, gasto com cara de empresa ganha a pergunta "foi da empresa ou seu?"', () => {
  const f = fala('gastei 300 com fornecedor', { espaco: 'pessoal' });
  assert.match(f.texto, /da empresa ou seu/);
  assert.doesNotMatch(fala('gastei 30 no mercado', { espaco: 'pessoal' }).texto, /da empresa ou seu/);
});

test('na Empresa: pró-labore vira saída na categoria certa e o caixa responde', () => {
  const cats = CATEGORIAS_EMPRESA;
  const f = fala('tirei 1500 de pró-labore', { espaco: 'empresa', categories: cats });
  assert.equal(f.acao?.categoryId, 'prolabore');
  assert.match(f.texto, /Pessoal/);
  const venda = createIncome({ amountCents: 400000, sourceId: 'vendas', date: '2026-12-02' });
  const forn = createExpense({ amountCents: 100000, categoryId: 'fornecedores', date: '2026-12-03' }, { categories: cats });
  const c = fala('como está o caixa da empresa?', { espaco: 'empresa', categories: cats, incomes: [venda], expenses: [forn] });
  assert.match(c.texto, /recebeu R\$\s?4\.000,00 e gastou R\$\s?1\.000,00: sobraram R\$\s?3\.000,00/);
  assert.match(fala('como está o caixa da empresa?', { espaco: 'pessoal' }).texto, /espaço Empresa/);
  assert.match(fala('gastei 40 no ifood', { espaco: 'empresa', categories: cats }).texto, /parece gasto seu/);
});
