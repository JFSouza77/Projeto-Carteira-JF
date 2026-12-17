// 3.0.9.1 (JF, 17/12): "eu comprar algo pra me dar saldo em outro lugar é um gasto" (recarga de cartão de ônibus e gift
// card: gasto de quem pagou E saldo no app, sem contar de novo no uso), reserva por gasto pelo Chat e busca geral.
// Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entender, responder } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES, accountBalance, buscaGeral, createAccount, createExpense, pedeSaldoDePartida, summarizeMonth } from '../js/engine.js';

const hoje = '2026-12-17';
const op = accounts => ({ today: hoje, categories: DEFAULT_CATEGORIES, accounts });
const resp = (t, accounts = [], extra = {}) => responder(entender(t, op(accounts)), { expenses: [], incomes: [], accounts, categories: DEFAULT_CATEGORIES, compromissos: [], transferencias: [], ...extra }, { today: hoje });

test('gift card: gasto de quem pagou e saldo na carteira do app; usar o saldo só desconta', () => {
  const mp = { id: 'mp', bank: 'Banco Teste', tipo: 'corrente', subtipo: 'corrente', balanceCents: 100000, balanceAt: 0 };
  const apple = { ...createAccount({ bank: 'App Store (Apple)', balanceCents: 0 }, { id: 'apple' }), balanceAt: 0 };
  const a = resp('comprei gift card de 50 da apple no pix do banco teste', [mp, apple]).acao;
  assert.equal(a.tipo, 'registrar_gasto');
  assert.equal(a.accountId, 'mp');
  assert.equal(a.creditaId, 'apple');
  const compra = createExpense({ amountCents: 5000, categoryId: a.categoryId, date: hoje, accountId: 'mp', creditaId: 'apple', forma: 'pix' }, { id: 'g1' });
  const uso = createExpense({ amountCents: 1990, categoryId: a.categoryId, date: hoje, accountId: 'apple', prePago: true }, { id: 'g2' });
  assert.equal(accountBalance(mp, [compra, uso], []), 95000);
  assert.equal(accountBalance(apple, [compra, uso], []), 5000 - 1990);
  // no mês, o gasto é só a compra do gift card (nunca o dobro)
  assert.equal(summarizeMonth([compra, uso], DEFAULT_CATEGORIES, '2026-12').totalCents, 5000);
  // a recarga conta como movimento do app: a 1ª compra com o saldo não pergunta "quanto já tinha"
  assert.equal(pedeSaldoDePartida(apple, uso, { expenses: [compra, uso] }), false);
});

test('reserva por gasto: liga no cofrinho e mostra quanto deu no mês', () => {
  const conta = { id: 'c1', bank: 'Banco Teste', tipo: 'corrente', subtipo: 'corrente', balanceCents: 100000, balanceAt: 0 };
  const cof = { id: 'cf', bank: 'Banco Teste', tipo: 'corrente', subtipo: 'cofrinho', balanceCents: 0, balanceAt: 0 };
  for (const f of ['guardo 5 a cada gasto', 'quero guardar 5 reais a cada compra', 'reserva por gasto de 5']) {
    assert.equal(entender(f, op([conta, cof])).intent, 'reserva_por_gasto', f);
    assert.deepEqual(resp(f, [conta, cof]).acao, { tipo: 'guardar_a_cada_compra', cofrinhoId: 'cf', origemId: 'c1', valorCents: 500, quando: 'todas' });
  }
  // sem cofrinho: explica como criar, sem proposta
  const sem = resp('guardo 5 a cada compra', [conta]);
  assert.ok(!sem.acao);
  assert.match(sem.fato, /cofrinho/);
  // quanto deu
  const ligado = { ...cof, guardaCompra: { valorCents: 500, origemId: 'c1', quando: 'todas' } };
  const tr = [{ deId: 'c1', paraId: 'cf', amountCents: 500, date: '2026-12-02', autoDe: 'x' }, { deId: 'c1', paraId: 'cf', amountCents: 500, date: '2026-12-09', autoDe: 'y' }];
  assert.match(resp('quanto guardei a cada compra?', [conta, ligado], { transferencias: tr }).fato, /2 vezes este mês, R\$\s?10,00/);
  // vizinhas continuam com as respostas delas
  assert.equal(entender('o que é reserva por gasto?', op([conta, cof])).intent, 'glossario');
  assert.equal(entender('guardei 50 no cofrinho', op([conta, cof])).intent, 'cofrinho_mover');
});

test('busca geral: acha lançamento de qualquer mês, conta, compromisso, plano e meta', () => {
  const contas = [{ id: 'c1', bank: 'Nubank', nickname: 'Roxinho', tipo: 'corrente', subtipo: 'corrente' }];
  const d = {
    expenses: [
      { id: 'e1', note: 'Netflix', amountCents: 4490, categoryId: 'streaming', date: '2026-10-03', month: '2026-10' },
      { id: 'e2', note: 'Mercado', amountCents: 23050, categoryId: 'mercado', date: '2026-12-10', month: '2026-12', accountId: 'c1' },
    ],
    incomes: [{ id: 'i1', note: 'Salário', amountCents: 300000, sourceId: 'salario', date: '2026-12-05', month: '2026-12' }],
    accounts: contas,
    compromissos: [{ id: 'k1', nome: 'Netflix', valorCents: 4490, categoryId: 'streaming' }],
    planos: [{ id: 'p1', nome: 'Conserto do carro', valorCents: 230000, month: '2026-12' }],
    metas: [{ id: 'm1', nome: 'Viagem pra praia', alvoCents: 500000 }],
    categories: DEFAULT_CATEGORIES,
  };
  const n = buscaGeral('netflix', d);
  assert.equal(n.lancamentos.length, 1);
  assert.equal(n.compromissos.length, 1);
  assert.equal(buscaGeral('roxinho', d).contas.length, 1);
  assert.equal(buscaGeral('roxinho', d).lancamentos[0].id, 'e2'); // gasto feito naquela conta
  assert.equal(buscaGeral('carro', d).planos.length, 1);
  assert.equal(buscaGeral('praia', d).metas.length, 1);
  assert.equal(buscaGeral('230,50', d).lancamentos[0].id, 'e2');
  assert.equal(buscaGeral('salario', d).lancamentos[0].tipo, 'entrada'); // sem acento também acha
  assert.equal(buscaGeral('n', d).total, 0); // uma letra só não busca
});
