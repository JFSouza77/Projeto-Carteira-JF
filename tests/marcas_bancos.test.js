// 2.5.1 (JF, 04/12): marquinhas dos bancos feitas de formas simples (nada copiado do logotipo)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { marcaBanco, temaBanco } from '../js/cores.js';

test('bancos principais ganham marquinha de traço; o resto continua com a sigla', () => {
  for (const b of ['Nubank', 'Itaú', 'Bradesco', 'Banco do Brasil', 'Caixa', 'Santander', 'Inter', 'PicPay', 'Mercado Pago', 'PagBank', 'XP', 'Neon']) {
    const m = marcaBanco(b);
    assert.match(m, /^<svg viewBox="0 0 32 32" class="banco-marca" aria-hidden="true"/, b);
    assert.doesNotMatch(m, /<text|<image|href=/, `${b}: só formas, sem texto nem imagem`);
  }
  assert.equal(marcaBanco('C6 Bank'), null);
  assert.equal(temaBanco('Banco Qualquer').marca, undefined);
  assert.match(temaBanco('Caixa').marca, /#F39200|currentColor/);
});
