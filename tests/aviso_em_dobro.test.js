// 2.9.9.8.1 (JF, 14/12: banco que manda 2 notificações pro mesmo gasto). Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { separarRepetidos } from '../js/extrato.js';

const dia = '2026-12-14';

test('as 2 notificações do banco (maiúsculas e não) no mesmo print viram 1 gasto', () => {
  const r = separarRepetidos([
    { amountCents: 1870, date: dia, note: 'PADARIA SABOR DA VILA' },
    { amountCents: 1870, date: dia, note: 'Padaria Sabor da Vila' },
  ]);
  assert.equal(r.novos.length, 1);
  assert.equal(r.repetidos.length, 1);
});

test('a 2ª notificação em outro print: já anotado, mesmo com o app na frente da nota', () => {
  const ja = [{ id: 'e1', amountCents: 1870, date: dia, note: 'PADARIA SABOR DA VILA' }];
  assert.equal(separarRepetidos([{ amountCents: 1870, date: dia, note: 'Banco · Padaria Sabor da Vila' }], ja).repetidos.length, 1);
});

test('duas padarias diferentes, mesmo valor e dia: são 2 compras', () => {
  const ja = [{ id: 'e1', amountCents: 1870, date: dia, note: 'Padaria Sabor da Vila' }];
  assert.equal(separarRepetidos([{ amountCents: 1870, date: dia, note: 'Padaria Pão Quente' }], ja).novos.length, 1);
  assert.equal(separarRepetidos([{ amountCents: 5000, date: dia, note: 'Posto Exemplo' }], [{ id: 'p', amountCents: 5000, date: dia, note: 'Posto Teste' }]).novos.length, 1);
});

test('mesma loja, mesmo valor, outro dia: é outra compra', () => {
  const ja = [{ id: 'e1', amountCents: 1870, date: '2026-12-13', note: 'Padaria Sabor da Vila' }];
  assert.equal(separarRepetidos([{ amountCents: 1870, date: dia, note: 'Padaria Sabor da Vila' }], ja).novos.length, 1);
});
