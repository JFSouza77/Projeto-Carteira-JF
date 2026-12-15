// 2.9.9.9.1 / C.A.O.S. 3.8.5 (JF, 15/12, print de pedido da Shopee): "Pago por BANCO C6 SA [*1234] - Parcelamento 2x",
// "Pedido total", vendedor do marketplace. Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { finalDoCartao, lerPagamento, categoriaPeloNome } from '../js/caos/conversa.js';
import { parcelasDoPrint } from '../js/caos/economia.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

test('final do cartão com uma estrelinha: "[*4321]"', () => {
  assert.equal(finalDoCartao('BANCO C6 SA [*4321] - Parcelamento 2x'), '4321');
  assert.equal(finalDoCartao('Visa *4321'), '4321');
  // o que já lia continua
  assert.equal(finalDoCartao('Mastercard final 4321'), '4321');
  assert.equal(finalDoCartao('Visa •••• 4321'), '4321');
  // estrela da maquininha grudada no nome não é final
  assert.equal(finalDoCartao('MICROSOFT*MICROSOFT 36'), null);
  assert.equal(finalDoCartao('total 4321'), null);
});

test('"BANCO C6" acha o cartão "C6 Bank" sem perguntar qual', () => {
  const accounts = [{ id: 'c6', tipo: 'cartao', bank: 'C6 Bank' }, { id: 'nu', tipo: 'cartao', bank: 'Nubank' }, { id: 'b', tipo: 'corrente', bank: 'Banco Teste' }];
  const r = lerPagamento('BANCO C6 SA [*4321] - Parcelamento 2x', accounts);
  assert.equal(r.accountId, 'c6');
  assert.equal(r.forma, 'credito');
  assert.equal(r.parcelas, 2);
  assert.equal(r.final, '4321');
  assert.equal(parcelasDoPrint({ pagamento: 'BANCO C6 SA [*4321] - Parcelamento 2x' }), 2);
  // só o "banco" do nome não basta pra escolher cartão
  assert.equal(lerPagamento('banco credito', accounts).accountId, undefined);
});

test('prateleira e porta-chaves são da casa', () => {
  assert.equal(categoriaPeloNome('Porta Chaves de Parede com Prateleira', DEFAULT_CATEGORIES), 'moradia');
});

test('o pedido pra IA sabe do "Pedido total" e do "Parcelamento Nx"', async () => {
  const fs = await import('node:fs');
  const w = fs.readFileSync(new URL('../servidor/worker.js', import.meta.url), 'utf8');
  assert.match(w, /"Pedido total"/);
  assert.match(w, /"Parcelamento Nx"/);
  assert.match(w, /nunca "Postado em", "Concluído em"/); // 2.9.9.9.4: a frase ganhou a previsão de "Entrega" (Shein)
});
