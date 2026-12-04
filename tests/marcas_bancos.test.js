// 2.5.1 (JF, 04/12): marquinhas dos bancos feitas de formas simples (nada copiado do logotipo)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { marcaBanco, temaBanco } from '../js/cores.js';

test('bancos principais ganham marquinha de traço; o resto continua com a sigla', () => {
  for (const b of ['Nubank', 'Bradesco', 'Caixa', 'Santander', 'PagBank', 'XP', 'Neon']) {
    const m = marcaBanco(b);
    assert.match(m, /^<svg viewBox="0 0 32 32" class="banco-marca" aria-hidden="true"/, b);
    assert.doesNotMatch(m, /<text|<image|href=/, `${b}: só formas, sem texto nem imagem`);
  }
  assert.equal(marcaBanco('C6 Bank'), null);
  // 2.5.2.1 (JF): essas não pareciam com o banco; voltam pras letras
  for (const b of ['Itaú', 'Banco do Brasil', 'Inter', 'PicPay', 'Mercado Pago', 'Carteira (dinheiro vivo)']) assert.equal(marcaBanco(b), null, b);
  assert.equal(temaBanco('Inter').sigla, 'inter');
  assert.equal(temaBanco('Banco Qualquer').marca, undefined);
  assert.match(temaBanco('Caixa').marca, /#F39200|currentColor/);
});
