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

test('poupança sem conta cadastrada: avisa e só acerta a corrente', () => {
  const p = propostaDeSaldos([{ rotulo: 'Conta corrente', valorCents: 111111 }, { rotulo: 'Poupança', valorCents: 222222 }, { rotulo: 'Poupança', valorCents: 222222 }],
    { accounts: [cc, nu], banco: cc });
  assert.deepEqual(p.acao, { tipo: 'atualizar_saldo', accountId: cc.id, valorCents: 111111 });
  assert.match(p.texto, /não tem poupança do Banestes cadastrada/);
  assert.equal(p.texto.match(/• Poupança/g).length, 1); // repetido conta uma vez
});

test('sem banco na legenda e com 2 correntes: não adivinha', () => {
  const p = propostaDeSaldos([{ rotulo: 'Conta corrente', valorCents: 5000 }], { accounts: [cc, nu] });
  assert.equal(p.acao, null);
  assert.match(p.texto, /não sei de qual conta/);
  const um = propostaDeSaldos([{ rotulo: 'Saldo', valorCents: 5000 }], { accounts: [nu] });
  assert.deepEqual(um.acao, { tipo: 'atualizar_saldo', accountId: nu.id, valorCents: 5000 });
});
