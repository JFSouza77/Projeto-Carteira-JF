// 2.9.9.8 (JF, 14/12: "cartão, Pix, crédito, débito, cheque especial, cheque… saldo de banco, saldo de aplicativo. Uber
// tem saldo de aplicativo. A Amazon também"): o que o print diz do pagamento → forma e conta. Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lerPagamento } from '../js/caos/conversa.js';
import { pagamentoDoPrint, avisoDoPagamento } from '../js/caos/economia.js';
import { createAccount, createCartao } from '../js/engine.js';

const A = (bank, id) => createAccount({ bank, balanceCents: 1000 }, { id, now: new Date(2026, 11, 1) });
const contas = [A('Nubank', 'nu'), A('Inter', 'inter'), A('Mercado Pago', 'mp'), A('Uber', 'uber'), A('Amazon (vale-presente)', 'amz'), A('Alelo', 'alelo'),
  createCartao({ bank: 'Nubank', limiteCents: 100000, fechamentoDia: 3, vencimentoDia: 10 }, { id: 'nucard' })];
const ler = r => lerPagamento(pagamentoDoPrint(r).print, contas);

test('cada jeito de pagar do print vira forma e conta', () => {
  const casos = [
    [{ forma: 'pix', pagamento: 'Pix', banco: 'Inter' }, 'pix', 'inter'],
    [{ forma: 'debito', pagamento: 'Débito em conta', banco: 'Nubank' }, 'debito', 'nu'],
    [{ forma: 'credito', pagamento: 'Cartão de crédito final 4321', banco: 'Nubank' }, 'credito', 'nucard'],
    [{ forma: 'saldo_app', pagamento: 'Uber Cash', banco: '' }, 'debito', 'uber'],
    [{ forma: 'saldo_app', pagamento: 'Saldo da conta Amazon', banco: '' }, 'debito', 'amz'],
    [{ forma: 'saldo_app', pagamento: 'Saldo em conta Mercado Pago', banco: 'Mercado Pago' }, 'debito', 'mp'],
    [{ forma: 'vale', pagamento: 'Vale-refeição Alelo', banco: '' }, 'debito', 'alelo'],
    [{ forma: 'boleto', pagamento: 'Boleto', banco: 'Inter' }, 'debito', 'inter'],
    [{ forma: '', pagamento: 'Cheque', banco: '' }, 'debito', undefined],
    [{ forma: 'cheque_especial', pagamento: 'Limite da conta', banco: 'Inter' }, 'debito', 'inter'],
    [{ forma: 'dinheiro', pagamento: 'Dinheiro', banco: '' }, 'dinheiro', undefined],
  ];
  for (const [r, forma, conta] of casos) {
    const p = ler(r);
    assert.equal(p.forma, forma, r.pagamento);
    assert.equal(p.accountId, conta, r.pagamento);
  }
  // Uber sem falar de saldo é a corrida, não o saldo do app
  assert.equal(lerPagamento('corrida uber no pix do inter', contas).accountId, 'inter');
});

test('cheque especial e cheque devolvido ganham aviso', () => {
  assert.match(avisoDoPagamento({ forma: 'cheque_especial' }), /juros/);
  assert.match(avisoDoPagamento({ pagamento: 'Cheque devolvido', resumo: '' }), /não é gasto/);
  assert.equal(avisoDoPagamento({ forma: 'pix', pagamento: 'Pix' }), null);
});
