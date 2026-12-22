// 3.1.5.3 (JF, 22/12: "tenho que dar a opção de criar o cartão caso o cartão não tenha. Isso é no C.A.O.S. No Lançar,
// ele simplesmente fala cartão não encontrado"). Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar, memoriaInicial } from '../js/caos/index.js';
import { seguirPagamento, continuarPagamento, cartaoNaoAchado } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES, createAccount, createCartao } from '../js/engine.js';

const cc = createAccount({ bank: 'Banco Teste', balanceCents: 100000 });
const nu = { ...createCartao({ bank: 'Nubank', limiteCents: 200000, fechamentoDia: 3, vencimentoDia: 10 }), finais: ['1111'] };
const inter = createCartao({ bank: 'Inter', limiteCents: 200000, fechamentoDia: 3, vencimentoDia: 10 });
const notif = 'Compra no crédito. Você acaba de comprar R$ 37,98 em IFD*12345678 MARIA. A compra foi no crédito nacional, com o cartão final 4321.';
const fala = accounts => conversar(notif, { expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, accounts, budgets: {}, compromissos: [] },
  { today: '2026-12-22', memory: memoriaInicial(), mood: 'normal', rng: () => 0.5, now: Date.now() }).fala;

test('notificação com final de nenhum cartão: oferece criar o cartão', () => {
  for (const accounts of [[cc], [cc, nu]]) {
    const f = fala(accounts);
    assert.deepEqual(f.acao.criarCartao, { final: '4321', bank: '' });
    assert.equal(f.acao.accountId, null); // nunca cai no Nubank, que é final 1111
    assert.match(f.texto, /Não achei cartão final 4321/);
  }
  // um cartão só, sem final guardado: continua sendo ele (o final é ligado no Confirmar)
  const f = fala([cc, inter]);
  assert.equal(f.acao.accountId, inter.id);
  assert.equal(f.acao.criarCartao, undefined);
});

test('print com vários cartões: pergunta "é um destes ou um cartão novo?"', () => {
  const d = { categories: DEFAULT_CATEGORIES, accounts: [cc, nu, inter] };
  const base = { tipo: 'registrar_gasto', amountCents: 3798, categoryId: 'delivery', date: '2026-12-22', forma: 'credito', final: '4321', parcelas: 1, bancoCartao: 'Itaú' };
  assert.equal(cartaoNaoAchado(base, d.accounts), true);
  const s1 = seguirPagamento(base, d);
  assert.deepEqual(s1.sugestoes, ['Nubank · Cartão', 'Inter · Cartão', 'Cartão novo (final 4321)']);
  const novo = continuarPagamento(s1.aguardar.acao, 'Cartão novo (final 4321)', d);
  assert.deepEqual(novo.acao.criarCartao, { final: '4321', bank: 'Itaú' });
  assert.equal(novo.acao.bancoCartao, undefined);
  assert.equal(continuarPagamento(s1.aguardar.acao, 'Inter', d).acao.accountId, inter.id);
});
