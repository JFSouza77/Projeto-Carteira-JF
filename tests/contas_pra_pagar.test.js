// 3.0.3 (JF, 16/12, ideia do AI Studio aprovada): "Paguei" no Início. Só aparece conta fixa atrasada, que vence hoje ou
// amanhã, ainda não paga e que não é paga por outra pessoa. Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contasPraPagar } from '../js/engine.js';

const hoje = '2026-12-16';
const comp = (id, nome, dia, extra = {}) => ({ id, nome, dia, valorCents: 10000, tipo: 'conta', categoryId: 'moradia', cadaMeses: 1, inicioMes: '2026-12', accountId: null, ativo: true, ...extra });

test('vence hoje e amanhã aparecem, depois disso não', () => {
  const l = contasPraPagar([comp('a', 'Luz Teste', 16), comp('b', 'Água Teste', 17), comp('c', 'Net Teste', 25)], [], hoje);
  assert.deepEqual(l.map(c => [c.nome, c.quando]), [['Luz Teste', 'vence hoje'], ['Água Teste', 'vence amanhã']]);
  assert.equal(l[0].faltaCents, 10000);
});

test('atrasada aparece e paga some', () => {
  const pago = { id: 'e1', amountCents: 10000, categoryId: 'moradia', date: '2026-12-10', month: '2026-12', compromissoId: 'p' };
  const l = contasPraPagar([comp('x', 'Aluguel Teste', 10), comp('p', 'Gás Teste', 16)], [pago], hoje);
  assert.deepEqual(l.map(c => [c.nome, c.quando]), [['Aluguel Teste', 'atrasada']]);
});

test('conta que outra pessoa paga não entra', () => {
  const l = contasPraPagar([comp('a', 'Luz Teste', 16, { pagaQuem: 'Fulano Teste' })], [], hoje);
  assert.equal(l.length, 0);
});

test('no máximo 4 itens', () => {
  const l = contasPraPagar([1, 2, 3, 4, 5].map(i => comp('k' + i, 'Conta ' + i, 16)), [], hoje);
  assert.equal(l.length, 4);
});

test('mês passado sem pagar vira atrasada à parte (o Paguei cobre a mais antiga primeiro, como no Mês)', () => {
  const c = comp('v', 'Internet Teste', 5, { inicioMes: '2026-11', createdAt: new Date(2026, 10, 1).getTime() });
  const l = contasPraPagar([c], [], hoje);
  assert.deepEqual(l.map(x => [x.nome, x.quando, x.anterior]), [['Internet Teste de novembro', 'atrasada', true], ['Internet Teste', 'atrasada', false]]);
});
