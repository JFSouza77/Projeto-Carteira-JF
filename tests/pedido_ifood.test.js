// 2.9.9.9.3 (JF, 15/12, prints do iFood Pago: "Detalhes da Transação" com Pix, "Visa **** 1234" e "Saldo da
// carteira"; um pedido pago em duas partes). Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagamentoDoPrint } from '../js/caos/economia.js';
import { lerPagamento, finalDoCartao, categoriaPeloNome } from '../js/caos/conversa.js';
import { createAccount, createCartao, DEFAULT_CATEGORIES } from '../js/engine.js';
import { separarRepetidos } from '../js/extrato.js';

const contas = [
  createCartao({ bank: 'Nubank', limiteCents: 100000, fechamentoDia: 3, vencimentoDia: 10 }),
  createAccount({ bank: 'Banco Teste', balanceCents: 50000 }),
  createAccount({ bank: 'iFood', balanceCents: 500 }),
];
const ifood = contas[2];

test('"Saldo da carteira" num print do iFood cai na conta Saldo em app do iFood', () => {
  const p = pagamentoDoPrint({ forma: 'saldo_app', pagamento: 'Saldo da carteira', app: 'iFood' });
  assert.equal(lerPagamento(p.print, contas)?.accountId, ifood.id);
  // sem o app no print, não chuta conta nenhuma
  assert.equal(lerPagamento(pagamentoDoPrint({ forma: 'saldo_app', pagamento: 'Saldo da carteira' }).print, contas)?.accountId, undefined);
  // o nome do app não entra duas vezes
  assert.equal(pagamentoDoPrint({ forma: 'saldo_app', pagamento: 'Saldo iFood', app: 'iFood' }).print, 'debito Saldo iFood');
  // Pix continua sendo Pix (o app não vira a conta)
  assert.equal(pagamentoDoPrint({ forma: 'pix', pagamento: 'Pix', app: 'iFood' }).print, 'pix Pix');
});

test('farmácia pelo iFood é Saúde e o número da loja não é final de cartão', () => {
  assert.equal(categoriaPeloNome('Drogasil', DEFAULT_CATEGORIES), 'saude');
  assert.equal(finalDoCartao('Drogaria Exemplo - 1234'), null);
  assert.equal(finalDoCartao('VISA **** 4321'), '4321');
});

test('pedido pago em duas partes (Pix + saldo) são dois gastos, não repetidos', () => {
  const anotado = [{ id: 'a', amountCents: 2273, date: '2026-12-12', note: 'iFood · Lanchonete Exemplo' }];
  const { novos } = separarRepetidos([{ amountCents: 100, date: '2026-12-12', note: 'iFood · Lanchonete Exemplo' }], anotado);
  assert.equal(novos.length, 1);
});

test('o pedido pra IA lê só a janela de detalhes e conhece o "Saldo da carteira"', async () => {
  const fonte = (await import('node:fs')).readFileSync(new URL('../servidor/worker.js', import.meta.url), 'utf8');
  assert.match(fonte, /leia SÓ a janela/);
  assert.match(fonte, /"Saldo da carteira"\/"saldo da conta" de um app = saldo_app/);
});
