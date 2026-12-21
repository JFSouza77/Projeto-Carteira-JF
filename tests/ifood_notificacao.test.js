// 3.1.5.1 (JF, 21/12, print da central de notificações: o iFood avisa "Pedido confirmado / <restaurante> já começou a
// preparar o pedido" e o banco avisa "Você acaba de comprar R$ X em IFD*<código> <NOME>"). Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerNotificacao, limparNomeLoja } from '../js/caos/notificacao.js';
import { nomeDoPrint } from '../js/extrato.js';

const banco = 'Olá, Fulano. Você acaba de comprar R$ 37,98 em IFD*12345678 MARIA. A compra foi no crédito nacional, com o cartão final 4321.';

test('"acaba de comprar" é compra feita, e o IFD* vira iFood sem o código', () => {
  const n = lerNotificacao(banco, '2026-12-21');
  assert.equal(n.valorCents, 3798);
  assert.equal(n.forma, 'credito');
  assert.equal(n.final, '4321');
  assert.equal(n.loja.nome, 'iFood'); // antes: "12345678 Maria"
});

test('com o aviso do iFood no mesmo print, o nome é o do restaurante', () => {
  const n = lerNotificacao(`Pedido confirmado\nLanchonete Teste *Centro* já começou a preparar o pedido.\nCompra no crédito\n${banco}`, '2026-12-21');
  assert.deepEqual(n.loja, { nome: 'Lanchonete Teste', via: 'iFood', local: 'Centro', internacional: false });
});

test('nome do print com IFD*', () => {
  assert.equal(nomeDoPrint('IFD*12345678 MARIA'), 'iFood');
  assert.equal(nomeDoPrint('IFD*BURGER TESTE'), 'Burger Teste · via iFood');
  assert.equal(limparNomeLoja('PAYPAL *DEVIANTART New York USA').nome, 'DeviantArt'); // vizinho continua igual
});
