// 2.9.9.9.2 (JF, 15/12, prints do Mercado Livre: "Total pago 1x R$ …", "Visa **** 1234", "Constará como
// MERCADOLIVRE*MERCADOLI na fatura do seu cartão", cashback). Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { separarRepetidos } from '../js/extrato.js';
import { finalDoCartao, categoriaPeloNome } from '../js/caos/conversa.js';
import { parcelasDoPrint } from '../js/caos/economia.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const anotado = [{ id: 'a', amountCents: 4550, date: '2026-12-05', note: 'Mercado Livre · Loja Exemplo · Bolsa de Ferramentas' }];

test('a linha da fatura "MERCADOLIVRE*MERCADOLI" é o pedido já anotado pelo print', () => {
  const r = separarRepetidos([{ amountCents: 4550, date: '2026-12-05', note: 'MERCADOLIVRE*MERCADOLI' }], anotado);
  assert.equal(r.repetidos.length, 1);
});

test('mas outro pedido, ou outra loja, no mesmo valor e dia continua sendo gasto novo', () => {
  assert.equal(separarRepetidos([{ amountCents: 4550, date: '2026-12-05', note: 'Mercado Livre · Outra Loja · Fone' }], anotado).novos.length, 1);
  assert.equal(separarRepetidos([{ amountCents: 4550, date: '2026-12-05', note: 'Padaria Sabor da Vila' }], anotado).novos.length, 1);
  // e o mesmo print mandado 2 vezes é repetido
  assert.equal(separarRepetidos([{ ...anotado[0], id: undefined }], anotado).repetidos.length, 1);
});

test('o print do Mercado Livre: "Visa **** 1234", "1x" é à vista, ferramenta é utilidade', () => {
  assert.equal(finalDoCartao('1x R$ 45,50 Visa **** 1234'), '1234');
  assert.equal(parcelasDoPrint({ pagamento: '1x R$ 45,50 Visa **** 1234' }), 1);
  assert.equal(categoriaPeloNome('Bolsa Maleta De Ferramentas Grande', DEFAULT_CATEGORIES), 'utilidades');
});

test('o pedido pra IA: "Total pago", cashback não é desconto e data sem ano', async () => {
  const fs = await import('node:fs');
  const w = fs.readFileSync(new URL('../servidor/worker.js', import.meta.url), 'utf8');
  assert.match(w, /"Total pago"/);
  assert.match(w, /cashback é dinheiro que volta depois/);
  assert.match(w, /sem ano escrito/);
});
