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
  // 3.4.5: dois gastos do mesmo tipo viram um só, com a soma; de tipos diferentes, fica o primeiro e eu peço o outro
  const r = fala('gastei 20 no bobs e 30 no mequi').fala;
  assert.match(r.texto, /Somei: bobs R\$\s20,00 \+ mequi R\$\s30,00 = R\$\s50,00/);
  const r2 = fala('gastei 50 no mercado e 20 de gasolina').fala;
  assert.match(r2.texto, /só o primeiro \(mercado, R\$\s50,00\); o de gasolina \(R\$\s20,00\) me manda depois/);
  assert.doesNotMatch(fala('gastei 25 na padaria 2 irmaos').fala.texto, /primeiro gasto/);
});

test('3.4.4: mensalidade de clube de app é assinatura', () => {
  for (const t of ['paguei o uber one 19,90', 'paguei 7,90 do clube ifood', 'paguei 9,90 da shopee vip']) {
    assert.equal(entender(t, { categories: DEFAULT_CATEGORIES }).categoria?.id, 'clubes-apps', t); // 2.8.8 (JF, 10/12): clube de app saiu do Streaming e foi pra Clubes de apps (família Assinaturas)
  }
  assert.equal(entender('paguei 25 no uber', { categories: DEFAULT_CATEGORIES }).categoria?.id, 'transporte');
  assert.equal(entender('pedi 40 no ifood', { categories: DEFAULT_CATEGORIES }).categoria?.id, 'delivery');
});

// 3.4.5 (JF, 08/12: "se achou erro, tem que corrigir")
test('3.4.5: "3 de pão e 2 de leite" soma e explica; com "por 15" o total é o valor', () => {
  const a = fala('gastei 3 de pão e 2 de leite no pix').fala;
  assert.equal(a.acao.amountCents, 500);
  assert.equal(a.acao.categoryId, 'mercado');
  assert.equal(a.acao.note, 'Pao e leite');
  assert.match(a.texto, /3 e 2 eram quantidade, e não reais, me manda de novo com o total/);
  const b = fala('comprei 3 de pao e 2 de leite por 15 no pix').fala;
  assert.equal(b.acao.amountCents, 1500);
  assert.doesNotMatch(b.texto, /Somei|primeiro/);
  assert.equal(fala('comprei 800 robux por 40 no pix').fala.acao.amountCents, 4000);
  assert.equal(fala('gastei 30 no mercado dia 5 no pix').fala.acao.amountCents, 3000);
});

test('3.4.5: cartão citado que não está cadastrado (Riachuelo) explica como cadastrar, sem falar de outro', () => {
  const r = fala('tenho cartão da riachuelo').fala.texto;
  assert.match(r, /Não achei o Cartão Riachuelo nas suas contas/);
  assert.match(r, /Adicionar cartão ou crediário/);
  assert.doesNotMatch(r, /Inter/);
  assert.match(fala('paguei a fatura do nubank 800').fala.texto, /Não achei cartão do Nubank/);
  assert.match(fala('como tá meu cartão inter?').fala.texto, /Inter · Cartão/);
  assert.match(fala('como tá meu cartão?').fala.texto, /Inter · Cartão/);
});

test('3.4.5: "transferi 100 pro nubank" pergunta de onde saiu (não vira gasto); a resposta fecha a transferência', () => {
  const it = createAccount({ bank: 'Itaú', balanceCents: 1000 }, { id: 'it' });
  const d2 = { ...d, accounts: [nu, it, vr, cc] };
  const r = conversar('transferi 100 pro nubank', d2, { now, memory: {} });
  assert.equal(r.fala.acao, null);
  assert.match(r.fala.texto, /saiu de qual conta\?/);
  assert.deepEqual(r.fala.sugestoes, ['Itaú']);
  const r2 = conversar('Itaú', d2, { now, memory: r.memoria });
  assert.deepEqual([r2.fala.acao.tipo, r2.fala.acao.deId, r2.fala.acao.paraId, r2.fala.acao.amountCents], ['transferir', 'it', 'nu', 10000]);
  // mandar pra outra pessoa continua sendo gasto
  assert.match(conversar('mandei 50 pro joao', d2, { now, memory: {} }).fala.texto, /Pagou como\?/);
});
