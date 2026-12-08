import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES, createAccount, createCartao } from '../js/engine.js';

// 3.4.6 (JF, 08/12): "Recebi 300 pro auxílio gasolina no dia 2" perguntou o tipo, ficou sem conta, e "Esse auxílio
// caiu no C6 Bank" foi parar na IA. Dados inventados.
const now = Date.UTC(2026, 11, 8, 15);
const mp = createAccount({ bank: 'Mercado Pago', balanceCents: 100000 }, { id: 'mp' });
const c6 = createAccount({ bank: 'C6 Bank', balanceCents: 0 }, { id: 'c6' });
const vr = createAccount({ bank: 'LeCard', nickname: 'VR', balanceCents: 0 }, { id: 'vr' });
const cc = createCartao({ bank: 'Inter', limiteCents: 300000, fechamentoDia: 5, vencimentoDia: 12 }, { id: 'cc' });
const d = { expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, accounts: [mp, c6, vr, cc], budgets: {} };
const conversa = (frases, dados = d) => {
  let memory = {}, x;
  for (const f of frases) { x = conversar(f, dados, { now, memory }); memory = x.memoria; }
  return x.fala;
};

test('3.4.6: auxílio gasolina é auxílio transporte, e ele pergunta em qual conta caiu', () => {
  const f = conversa(['Recebi 300 pro auxílio gasolina no dia 2']);
  assert.match(f.texto, /auxílio transporte\. Caiu em qual conta\?/);
  assert.equal(f.acao, null);
  assert.ok(f.sugestoes.includes('C6 Bank') && f.sugestoes.includes('Sem conta'));
  const a = conversa(['Recebi 300 pro auxílio gasolina no dia 2', 'C6']).acao;
  assert.equal(a.tipo, 'registrar_entrada');
  assert.equal(a.accountId, 'c6');
  assert.equal(a.note, 'Auxílio transporte');
  assert.equal(a.date, '2026-12-02');
});

test('3.4.6: depois do tipo do auxílio, vem a conta; "sem conta" e "caiu no X" também respondem', () => {
  assert.equal(conversa(['Recebi 300 de auxílio no dia 2', 'Transporte', 'C6 Bank']).acao.accountId, 'c6');
  assert.equal(conversa(['recebi 2000 de salário', 'caiu no Mercado Pago']).acao.accountId, 'mp');
  const sem = conversa(['recebi 2000 de salário', 'Sem conta']).acao;
  assert.equal(sem.tipo, 'registrar_entrada');
  assert.equal(sem.accountId, null);
  // salário não oferece a conta do vale
  assert.ok(!conversa(['recebi 2000 de salário']).sugestoes.some(s => /VR/.test(s)));
  // conta na frase: não pergunta
  assert.equal(conversa(['recebi 2000 de salário no c6']).acao.accountId, 'c6');
});

test('3.4.6: "esse auxílio caiu no C6 Bank" muda a conta da última entrada (não vai pra IA)', () => {
  const dados = { ...d, incomes: [{ id: 'i1', amountCents: 30000, sourceId: 'beneficio', note: 'Auxílio transporte', date: '2026-12-02', month: '2026-12', createdAt: now - 1000 }] };
  const a = conversa(['Esse auxílio caiu no C6 Bank'], dados).acao;
  assert.deepEqual(a, { tipo: 'editar_conta', kind: 'entrada', id: 'i1', accountId: 'c6' });
  // "foi no mercado" não é a conta Mercado Pago
  assert.notEqual(conversa(['foi no mercado'], dados).acao?.tipo, 'editar_conta');
});

test('3.4.6: "caiu no Mercado Pago" é entrada (o "Pago" do nome não vira gasto)', () => {
  const dados = { ...d, incomes: [{ id: 'i1', amountCents: 30000, sourceId: 'beneficio', note: 'Auxílio transporte', date: '2026-12-02', month: '2026-12', accountId: 'c6', createdAt: now - 1000 }] };
  assert.deepEqual(conversa(['Esse auxílio caiu no Mercado Pago'], dados).acao, { tipo: 'editar_conta', kind: 'entrada', id: 'i1', accountId: 'mp' });
});
