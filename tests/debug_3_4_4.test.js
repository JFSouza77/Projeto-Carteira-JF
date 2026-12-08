import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { entender, descricaoDe } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES, createAccount, createCartao } from '../js/engine.js';

// 3.4.4 (debug pesado pedido pelo JF, 08/12): o que o pente-fino achou depois de 3 dias de coisa nova
const now = Date.UTC(2026, 11, 8, 15);
const nu = createAccount({ bank: 'Nubank', balanceCents: 50000 }, { id: 'nu' });
const vr = createAccount({ bank: 'LeCard', nickname: 'VR', balanceCents: 30000 }, { id: 'vr' });
const va = createAccount({ bank: 'Alelo', nickname: 'VA', balanceCents: 20000 }, { id: 'va' });
const cc = createCartao({ bank: 'Inter', limiteCents: 300000, fechamentoDia: 5, vencimentoDia: 12 }, { id: 'cc' });
const d = { expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, accounts: [nu, vr, va, cc], budgets: {} };
const fala = (t, memory = {}) => conversar(t, d, { now, memory });

test('3.4.4: "no va" é o vale-alimentação (antes virava "no mercado" e o vale sumia)', () => {
  const a = fala('gastei 50 no va no mercado').fala.acao;
  assert.equal(a.accountId, 'va');
  assert.equal(a.categoryId, 'mercado');
  assert.equal(a.note, 'Mercado');
});

test('3.4.4: "quanto tenho no vr?" mostra o VR, não o VA; transferência pro vr acha a conta', () => {
  assert.match(fala('quanto tenho no vr?').fala.texto, /LeCard · VR: saldo estimado de R\$\s300,00/);
  assert.match(fala('quanto tenho no va?').fala.texto, /Alelo · VA: saldo estimado de R\$\s200,00/);
  const t = fala('transferi 100 do nubank pro vr').fala.acao;
  assert.ok(t, 'a transferência sai');
  assert.equal(JSON.stringify(t).includes('vr'), true);
});

test('3.4.4: Pix não oferece cartão de vale; com um banco só, já fecha nele', () => {
  const r = fala('gastei 30 no mercado no pix').fala;
  assert.equal(r.acao.accountId, 'nu');
  assert.equal(r.acao.forma, 'pix');
});

test('3.4.4: nota sem o valor e aviso do segundo gasto', () => {
  assert.equal(descricaoDe('paguei a conta de luz 180'), 'luz');
  assert.equal(descricaoDe('gastei 30 no 99'), '99');
  assert.equal(descricaoDe('gastei 25 na padaria 2 irmaos'), 'padaria 2 irmaos');
  const r = fala('gastei 20 no bobs e 30 no mequi').fala;
  assert.match(r.texto, /só o primeiro gasto; o de R\$\s30,00 me manda depois/);
  assert.doesNotMatch(fala('gastei 25 na padaria 2 irmaos').fala.texto, /primeiro gasto/);
});

test('3.4.4: mensalidade de clube de app é assinatura', () => {
  for (const t of ['paguei o uber one 19,90', 'paguei 7,90 do clube ifood', 'paguei 9,90 da shopee vip']) {
    assert.equal(entender(t, { categories: DEFAULT_CATEGORIES }).categoria?.id, 'streaming', t);
  }
  assert.equal(entender('paguei 25 no uber', { categories: DEFAULT_CATEGORIES }).categoria?.id, 'transporte');
  assert.equal(entender('pedi 40 no ifood', { categories: DEFAULT_CATEGORIES }).categoria?.id, 'delivery');
});
