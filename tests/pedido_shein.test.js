// 2.9.9.9.4 (JF, 15/12, prints de pedido da Shein: "Tempo do pedido", "Cartão de crédito local com parcelamento",
// tela só com a previsão de entrega). Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { categoriaPeloNome, cartaoDaFatura } from '../js/caos/conversa.js';
import { parcelasDoPrint, notaComProduto, notaDoPrint } from '../js/caos/economia.js';
import { createCartao, DEFAULT_CATEGORIES } from '../js/engine.js';

test('pedido da Shein com o produto vira "Shein · Loja · Produto" em Roupas', () => {
  const r = { app: 'Shein', estabelecimento: 'Loja Exemplo Mod', produto: 'Vestido de Suéter de Manga Longa' };
  assert.equal(notaComProduto(notaDoPrint(r), r.produto), 'Shein · Loja Exemplo Mod · Vestido de Suéter de Manga Longa');
  assert.equal(categoriaPeloNome(r.produto, DEFAULT_CATEGORIES), 'roupas');
});

test('"com parcelamento" sem o número não inventa parcelas', () => {
  assert.equal(parcelasDoPrint({ parcelas: 0, pagamento: 'Cartão de crédito local com parcelamento' }), 1);
  assert.equal(parcelasDoPrint({ parcelas: 3, pagamento: 'Cartão de crédito local com parcelamento' }), 3);
});

test('a legenda "no crédito do Nubank" escolhe o cartão da leva', () => {
  const contas = [createCartao({ bank: 'Nubank', limiteCents: 1, fechamentoDia: 3, vencimentoDia: 10 }), createCartao({ bank: 'Banco Teste', limiteCents: 1, fechamentoDia: 3, vencimentoDia: 10 })];
  assert.equal(cartaoDaFatura('essas foram no crédito do Nubank', contas)?.id, contas[0].id);
});

test('o pedido pra IA não usa a data da entrega e não chuta parcelas', () => {
  const fonte = readFileSync(new URL('../servidor/worker.js', import.meta.url), 'utf8');
  assert.match(fonte, /nem a previsão de "Entrega"/);
  assert.match(fonte, /"com parcelamento" sem o número: 0/);
  const chat = readFileSync(new URL('../js/telas/chat.js', import.meta.url), 'utf8');
  assert.match(chat, /De qual cartão foram essas compras\?/);
});

// 2.9.9.9.4 (JF, 15/12, prints do AliExpress e da Temu pagos no Pix, com moedas e "Shopping Credit")
test('AliExpress e Temu são Compras e loja online; moedas e crédito da loja contam como desconto', () => {
  assert.equal(categoriaPeloNome('AliExpress', DEFAULT_CATEGORIES), 'compras');
  assert.equal(categoriaPeloNome('Temu', DEFAULT_CATEGORIES), 'compras');
  const fonte = readFileSync(new URL('../servidor/worker.js', import.meta.url), 'utf8');
  assert.match(fonte, /"Shopping Credit" e crédito da loja/);
  const chat = readFileSync(new URL('../js/telas/chat.js', import.meta.url), 'utf8');
  assert.match(chat, /Saíram no Pix/);
});
