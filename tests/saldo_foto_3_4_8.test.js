// 3.4.8 (JF, 08/12: 2 prints do app do Banestes com "Esse é o meu saldo atual no Banestes. Conta Corrente e Poupança"
// e o C.A.O.S. respondeu "Não achei valor nessas fotos"). Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pedeSaldo, saldosDoTexto, saldosDaLeitura, propostaDeSaldos, subtipoDoRotulo } from '../js/caos/saldo_foto.js';
import { createAccount } from '../js/engine.js';

const cc = createAccount({ bank: 'Banestes', balanceCents: 250000 });
const poup = createAccount({ bank: 'Banestes', balanceCents: 300000, subtipo: 'poupanca' });
const nu = createAccount({ bank: 'Nubank', balanceCents: 10000 });

test('legenda de saldo é pedido de saldo; gasto continua gasto', () => {
  assert.ok(pedeSaldo('Esse é o meu saldo atual no Banestes. Conta Corrente e Poupança'));
  assert.ok(!pedeSaldo('gastei 30 do saldo no mercado'));
  assert.ok(!pedeSaldo('comprei esse tênis por 250'));
});

test('lê o formato pedido e o resumo, sem pegar Pix nem favoritos', () => {
  assert.deepEqual(saldosDoTexto('SALDO: Conta corrente = R$ 1.234,56'), [{ rotulo: 'Conta corrente', valorCents: 123456 }]);
  assert.deepEqual(saldosDoTexto('SALDO: Poupança = -R$ 10,00'), [{ rotulo: 'Poupança', valorCents: -1000 }]);
  const r = saldosDoTexto('Tela do app mostrando a Poupança com saldo de R$ 987,65 e um Pix favorito de R$ 80,00.');
  assert.deepEqual(r.map(x => x.valorCents), [98765]);
  assert.equal(subtipoDoRotulo(r[0].rotulo), 'poupanca');
  assert.deepEqual(saldosDoTexto('SEM SALDO'), []);
  assert.deepEqual(saldosDaLeitura({ saldos: [{ conta: 'Conta corrente', valor_centavos: 500 }] }), [{ rotulo: 'Conta corrente', valorCents: 500 }]);
});

test('corrente e poupança do mesmo banco vão cada uma pra sua conta', () => {
  const p = propostaDeSaldos([{ rotulo: 'Conta corrente', valorCents: 111111 }, { rotulo: 'Poupança', valorCents: 222222 }],
    { accounts: [cc, poup, nu], banco: cc });
  assert.deepEqual(p.acao, { tipo: 'atualizar_saldo', itens: [{ accountId: cc.id, valorCents: 111111 }, { accountId: poup.id, valorCents: 222222 }] });
  assert.match(p.texto, /Banestes: R\$\s1\.111,11/);
  assert.match(p.texto, /Banestes · Poupança: R\$\s2\.222,22/);
  assert.match(p.texto, /não vira gasto nem entrada/);
});

// 2.8.6 (JF, 09/12: "não está criado, mas mandou o print: crio e já anoto"): antes só avisava
test('poupança sem conta cadastrada: acerta a corrente e cria a poupança (uma vez só)', () => {
  const p = propostaDeSaldos([{ rotulo: 'Conta corrente', valorCents: 111111 }, { rotulo: 'Poupança', valorCents: 222222 }, { rotulo: 'Poupança', valorCents: 222222 }],
    { accounts: [cc, nu], banco: cc });
  assert.deepEqual(p.acao, { tipo: 'atualizar_saldo', itens: [{ accountId: cc.id, valorCents: 111111 }, { criar: { bank: 'Banestes', subtipo: 'poupanca' }, valorCents: 222222 }] });
  assert.match(p.texto, /Banestes · Poupança \(nova\)/);
});

test('sem banco na legenda e com 2 correntes: não adivinha', () => {
  const p = propostaDeSaldos([{ rotulo: 'Conta corrente', valorCents: 5000 }], { accounts: [cc, nu] });
  assert.equal(p.acao, null);
  assert.match(p.texto, /não sei de qual conta/);
  const um = propostaDeSaldos([{ rotulo: 'Saldo', valorCents: 5000 }], { accounts: [nu] });
  assert.deepEqual(um.acao, { tipo: 'atualizar_saldo', accountId: nu.id, valorCents: 5000 });
});

// 3.4.9 (JF, 08/12, prints): "Banestes · Conta Corrente" e "Banestes · Poupança" cadastradas
import { conversar, memoriaInicial } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';
const ccA = createAccount({ bank: 'Banestes', nickname: 'Conta Corrente', balanceCents: 290812 });
const poA = createAccount({ bank: 'Banestes', nickname: 'Poupança', balanceCents: 0 }); // poupança cadastrada como corrente com apelido
const poB = createAccount({ bank: 'Banestes', subtipo: 'poupanca', balanceCents: 0 });

test('print: a poupança com apelido "Poupança" é achada', () => {
  const p = propostaDeSaldos([{ rotulo: 'Conta corrente', valorCents: 290812 }, { rotulo: 'Poupança', valorCents: 302183 }], { accounts: [ccA, poA], banco: ccA });
  assert.deepEqual(p.acao.itens, [{ accountId: ccA.id, valorCents: 290812 }, { accountId: poA.id, valorCents: 302183 }]);
});

test('"meu saldo na Poupança do Banestes" vai pra poupança, não pra corrente', () => {
  for (const po of [poA, poB]) {
    const dados = { expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, accounts: [ccA, po], budgets: {} };
    const f = conversar('Meu saldo na Poupança do Banestes: R$ 3.021,83', dados, { today: '2026-12-08', memory: memoriaInicial(), mood: 'normal', rng: () => 0.5 }).fala;
    assert.equal(f.acao?.accountId, po.id);
    assert.equal(f.acao?.valorCents, 302183);
    const g = conversar('meu saldo na conta corrente do banestes é 100', dados, { today: '2026-12-08', memory: memoriaInicial(), mood: 'normal', rng: () => 0.5 }).fala;
    assert.equal(g.acao?.accountId, ccA.id);
  }
});
