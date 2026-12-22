// 3.1.5.2 (JF, 22/12, print do app do Banestes: conta corrente em cima e, embaixo, "Recarga GVBus" com o "Saldo do
// cartão"). O saldo do cartão de ônibus caía na poupança do banco (a única conta livre). Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { propostaDeSaldos, subtipoDoRotulo, cartaoDoRotulo } from '../js/caos/saldo_foto.js';
import { createAccount } from '../js/engine.js';

const cc = createAccount({ bank: 'Banestes', subtipo: 'corrente', balanceCents: 250000 });
const pp = createAccount({ bank: 'Banestes', subtipo: 'poupanca', balanceCents: 100000 });
const gv = createAccount({ bank: 'Cartão GV (GVBus)', subtipo: 'app', balanceCents: 2000 });
const saldos = [{ rotulo: 'Conta corrente', valorCents: 300000 }, { rotulo: 'Cartão GVBus', valorCents: 1490 }];

test('rótulo de cartão de transporte', () => {
  assert.equal(subtipoDoRotulo('Cartão GVBus'), 'transporte');
  assert.equal(cartaoDoRotulo('Saldo do Bilhete Único'), 'Bilhete Único (SP)');
  assert.equal(subtipoDoRotulo('Poupança'), 'poupanca'); // vizinho continua igual
});

test('saldo do GVBus nunca vai pra poupança do banco: cria o cartão', () => {
  const { acao } = propostaDeSaldos(saldos, { accounts: [cc, pp], banco: cc });
  assert.deepEqual(acao.itens, [{ accountId: cc.id, valorCents: 300000 }, { criar: { bank: 'Cartão GV (GVBus)', subtipo: 'app' }, valorCents: 1490 }]);
});

test('com o cartão cadastrado, acerta o saldo dele', () => {
  const { texto, acao } = propostaDeSaldos(saldos, { accounts: [cc, pp, gv], banco: cc });
  assert.deepEqual(acao.itens[1], { accountId: gv.id, valorCents: 1490 });
  assert.match(texto, /R\$\s20,00, R\$\s5,10 a menos/);
});
