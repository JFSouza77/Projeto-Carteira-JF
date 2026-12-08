import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { analyze, lancamentosSemConta, DEFAULT_CATEGORIES, createAccount, createCartao } from '../js/engine.js';

// 3.4.7 (JF, 08/12): "não é só a última entrada… qualquer coisa que você anotou e esqueceu de declarar o banco", e
// "tem alguma conta minha que eu não declarei? Aí ele olha e fala: sim, ó, tem essa compra aqui". Dados inventados.
const now = Date.UTC(2026, 11, 8, 15);
const nu = createAccount({ bank: 'Nubank', balanceCents: 50000 }, { id: 'nu' });
const c6 = createAccount({ bank: 'C6 Bank', balanceCents: 0 }, { id: 'c6' });
const mp = createAccount({ bank: 'Mercado Pago', balanceCents: 0 }, { id: 'mp' });
const nuc = createCartao({ bank: 'Nubank', limiteCents: 300000, fechamentoDia: 5, vencimentoDia: 12 }, { id: 'nuc' });
const E = (id, v, cat, date, note = '', extra = {}) => ({ id, amountCents: v, categoryId: cat, date, month: date.slice(0, 7), note, createdAt: Date.parse(date), ...extra });
const expenses = [E('g1', 5000, 'mercado', '2026-12-03', 'Mercado'), E('g2', 3000, 'delivery', '2026-12-05'), E('g3', 2000, 'mercado', '2026-12-06', 'Padaria', { accountId: 'c6' }),
  E('g4', 1000, 'transporte', '2026-12-04', 'Uber', { forma: 'dinheiro' }), E('g5', 9900, 'lazer', '2026-08-01', 'Velho')];
const incomes = [{ id: 'i1', amountCents: 30000, sourceId: 'beneficio', note: 'Auxílio transporte', date: '2026-12-02', month: '2026-12', createdAt: Date.parse('2026-12-02') },
  { id: 'i2', amountCents: 200000, sourceId: 'salario', note: '', date: '2026-12-05', month: '2026-12', createdAt: Date.parse('2026-12-05'), accountId: 'nu' }];
const d = { expenses, incomes, accounts: [nu, c6, mp, nuc], categories: DEFAULT_CATEGORIES, budgets: {} };
const conversa = frases => { let memory = {}, x; for (const f of frases) { x = conversar(f, d, { now, memory }); memory = x.memoria; } return x.fala; };

test('3.4.7: lista do que está sem banco (60 dias; dinheiro não conta) e o alerta', () => {
  assert.deepEqual(lancamentosSemConta(d, '2026-12-08').map(c => c.x.id), ['g2', 'g1', 'i1']);
  assert.equal(analyze(d, '2026-12-08').find(a => a.type === 'sem_conta')?.count, 3);
  assert.deepEqual(lancamentosSemConta({ ...d, accounts: [] }, '2026-12-08'), [], 'sem conta cadastrada, não cobra');
});

test('3.4.7: qualquer lançamento antigo, achado pelo nome, dia ou valor', () => {
  assert.deepEqual(conversa(['Sabe aquele gasto que eu tive no mercado? Então, eu paguei ele com o cartão Nubank']).acao,
    { tipo: 'editar_conta', kind: 'gasto', id: 'g1', accountId: 'nuc', forma: 'credito' });
  assert.equal(conversa(['a entrada do dia 2 caiu no C6']).acao.id, 'i1');
  assert.equal(conversa(['o auxílio de 300 caiu no c6']).acao.accountId, 'c6');
  assert.deepEqual(conversa(['aquele delivery de 30 foi no pix do mercado pago']).acao, { tipo: 'editar_conta', kind: 'gasto', id: 'g2', accountId: 'mp', forma: 'pix' });
  assert.equal(conversa(['esqueci de colocar o banco do gasto do dia 5, foi no nubank']).acao.id, 'g2');
  // gasto novo continua gasto novo
  assert.notEqual(conversa(['gastei 50 no mercado no nubank']).acao?.tipo, 'editar_conta');
});

test('3.4.7: "tem alguma conta que eu não declarei?" lista e acerta um por um, com descrição', () => {
  const f = conversa(['Tem alguma conta minha que eu não declarei?']);
  assert.match(f.texto, /tem 3 lançamentos sem banco/);
  assert.match(f.texto, /Delivery", R\$\s30,00 \(sem descrição\)/);
  const fim = conversa(['Tem alguma conta minha que eu não declarei?', 'Acertar agora', 'Nubank, compra do mês', 'Dinheiro', 'C6']);
  assert.deepEqual(fim.acao, { tipo: 'editar_contas', itens: [
    { kind: 'gasto', id: 'g2', accountId: 'nu', note: 'Compra do mês' },
    { kind: 'gasto', id: 'g1', forma: 'dinheiro' },
    { kind: 'entrada', id: 'i1', accountId: 'c6' },
  ] });
  // pular e parar
  const parou = conversa(['tem lançamento sem banco?', 'bora', 'Pular', 'cartão nubank', 'Parar']).acao;
  assert.deepEqual(parou.itens, [{ kind: 'gasto', id: 'g1', accountId: 'nuc', forma: 'credito' }]);
  assert.equal(conversa(['tem lançamento sem banco?', 'Depois']).acao ?? null, null);
});
