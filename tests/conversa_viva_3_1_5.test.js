// 3.1.5 / C.A.O.S. 4.1.1 (JF, 19/12: "integrar aos motores de fala e memória pra ele não ficar se repetindo ou caindo
// em frases genéricas" e "debugue o que achar de erros"). Cada teste segura um erro achado na conversa de 50 perguntas.
// Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar, memoriaInicial } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES, createAccount, createExpense, createIncome } from '../js/engine.js';

const cats = DEFAULT_CATEGORIES.map(c => (c.id === 'delivery' ? { ...c, budgetCents: 30000 } : c));
const conta = createAccount({ bank: 'Banco Teste', balanceCents: 250000 });
const now = new Date(2026, 11, 19, 15).getTime();
const E = (v, c, d, note = '') => createExpense({ amountCents: v, categoryId: c, date: d, note, accountId: conta.id }, { categories: cats, now: new Date(now) });
const expenses = [];
for (const m of ['2026-10', '2026-11']) expenses.push(E(4500, 'delivery', `${m}-05`, 'ifood'), E(3500, 'delivery', `${m}-12`, 'ifood'), E(15000, 'transporte', `${m}-09`, 'uber'), E(60000, 'mercado', `${m}-08`));
expenses.push(E(5000, 'delivery', '2026-12-02', 'ifood'), E(6000, 'delivery', '2026-12-11', 'ifood'), E(2200, 'transporte', '2026-12-16', 'uber'));
expenses.push(E(12000, 'jogos', '2026-12-09', 'steam'), E(9000, 'jogos', '2026-12-14', 'jogo'), E(55000, 'mercado', '2026-12-07'));
const incomes = ['2026-10-05', '2026-11-05', '2026-12-05'].map(d => createIncome({ amountCents: 450000, sourceId: 'salario', date: d, accountId: conta.id }, { now: new Date(now) }));
const dados = { expenses, incomes, categories: cats, accounts: [conta], budgets: {}, compromissos: [] };

// conversa com memória carregada de uma pergunta pra outra, como no app
function sessao() {
  let memory = memoriaInicial();
  let t = now;
  return texto => {
    t += 60_000;
    const r = conversar(texto, dados, { today: '2026-12-19', memory, mood: 'normal', rng: () => 0.5, now: t });
    memory = r.memoria;
    return r.fala;
  };
}

test('frases que davam "não entendi" agora têm casa', () => {
  const f = sessao();
  assert.equal(f('kkkk').intent, 'riso');
  assert.equal(f('tenho dinheiro?').intent, 'saldo');
  assert.equal(f('onde posso cortar?').intent, 'dica');
  assert.equal(f('qual categoria eu mais gasto?').intent, 'maior_gasto');
  for (const t of ['e aí, como estamos?', 'tô indo bem?', 'to ferrado esse mês', 'tô gastando muito?'])
    assert.equal(f(t).intent, 'previsao', t);
});

test('"e com uber?" continua a pergunta anterior com o assunto novo', () => {
  const f = sessao();
  assert.equal(f('gastei muito com ifood?').intent, 'gasto_demais');
  const r = f('e com uber?');
  assert.equal(r.intent, 'gasto_demais');
  assert.match(r.texto, /Este mês foi 1 vez com uber/); // e não "foram 1 vez"
});

test('"em novembro" olha novembro, não o mês atual', () => {
  const r = sessao()('quanto gastei com delivery em novembro?');
  assert.match(r.texto, /80,00/);
  assert.doesNotMatch(r.texto, /110,00/);
});

test('balanço repetido não sai igual, e a dica gira', () => {
  const f = sessao();
  const a = f('como estamos esse mês?').texto;
  const b = f('como estamos esse mês?').texto;
  assert.notEqual(a, b);
  assert.ok(b.length < a.length, 'a segunda vez é o resumo curto');
  const d1 = f('me dá uma dica').texto;
  const d2 = f('me dá outra dica').texto;
  const d3 = f('onde posso cortar?').texto;
  assert.equal(new Set([d1, d2, d3]).size, 3);
});

test('quanto posso gastar conta o que sobra das entradas', () => {
  assert.match(sessao()('quanto posso gastar ainda?').texto, /das entradas/);
});
