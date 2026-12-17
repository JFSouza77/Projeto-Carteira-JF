// 3.1.2 (JF, 17/12, cobrança Pix de jogo pela Pay2All com "valor original" e "valor total" maior): o C.A.O.S. mostra a
// taxa a mais lida no print. Valores inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avisoDaTaxa, dicaDaCompra } from '../js/caos/economia.js';

test('taxa lida no print vira aviso com valor e porcentagem', () => {
  const t = avisoDaTaxa({ valor_centavos: 2200, taxa_centavos: 200 });
  assert.match(t, /R\$ 2,00 de taxa: 10% em cima dos R\$ 20,00/);
  assert.match(t, /outro jeito de pagar/);
});

test('sem taxa, ou taxa que não faz sentido, não avisa', () => {
  assert.equal(avisoDaTaxa({ valor_centavos: 2200, taxa_centavos: 0 }), null);
  assert.equal(avisoDaTaxa({ valor_centavos: 2200 }), null);
  assert.equal(avisoDaTaxa({ valor_centavos: 100, taxa_centavos: 100 }), null);
  assert.equal(avisoDaTaxa(null), null);
});

test('Steam: ponto não compra jogo (conferido em 17/12)', () => {
  assert.match(dicaDaCompra({ texto: 'Steam', expenses: [], data: '2026-12-17' }), /ponto não compra jogo nem dá desconto/);
});
