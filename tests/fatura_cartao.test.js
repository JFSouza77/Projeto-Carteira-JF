// 2.5.9.2 (JF, 07/12): print da fatura com a legenda "Cartão de crédito Inter" caiu na CONTA do Inter (que ficou
// negativa). Fatura é sempre de cartão; o mesmo banco costuma ter conta, cartão e às vezes crediário. Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cartaoDaFatura, lerPagamento } from '../js/caos/conversa.js';

const conta = { id: 'c1', bank: 'Inter', tipo: 'conta' };
const cartao = { id: 'k1', bank: 'Inter', tipo: 'cartao' };
const crediario = { id: 'k2', bank: 'Inter', tipo: 'cartao', modalidade: 'parcelado' };
const nubank = { id: 'k3', bank: 'Nubank', tipo: 'cartao' };
const todas = [conta, cartao, crediario, nubank];

test('fatura: a legenda escolhe o cartão do banco, nunca a conta', () => {
  for (const l of ['Cartão de crédito Inter', 'fatura do inter', 'cartao inter', 'Inter']) assert.equal(cartaoDaFatura(l, todas)?.id, 'k1', l);
  assert.equal(cartaoDaFatura('crediário do inter', todas)?.id, 'k2');
  assert.equal(cartaoDaFatura('fatura nubank', todas)?.id, 'k3');
  // o banco só tem conta cadastrada: não chuta outro cartão nem a conta
  assert.equal(cartaoDaFatura('fatura do inter', [conta, nubank]), null);
  // sem legenda: só um cartão de crédito comum cadastrado, vai pra ele
  assert.equal(cartaoDaFatura('', [conta, cartao, crediario])?.id, 'k1');
  assert.equal(cartaoDaFatura('', todas), null); // dois cartões: pergunta
  assert.equal(cartaoDaFatura('', [conta]), null);
});

test('lerPagamento: "cartão/crédito Inter" fica no cartão, não na conta nem no crediário', () => {
  assert.deepEqual(lerPagamento('cartão de crédito inter', todas), { forma: 'credito', accountId: 'k1' });
  assert.deepEqual(lerPagamento('no cartão do inter', todas), { forma: 'credito', accountId: 'k1' });
  assert.equal(lerPagamento('pix do inter', todas).accountId, 'c1');
  assert.equal(lerPagamento('no crediário do inter', todas).accountId, 'k2');
});
