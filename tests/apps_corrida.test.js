// 3.9.2 (JF, 16/12: Pix pra Uber pelo Mercado Pago e apps de corrida achados na App Store, pesquisados antes de entrar)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { categoriaPeloNome } from '../js/caos/conversa.js';
import { nomeDaRazaoSocial, notaDoPrint, dicaDaCompra } from '../js/caos/economia.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const cat = n => { const r = categoriaPeloNome(n, DEFAULT_CATEGORIES); return r?.id ?? r ?? null; };

test('apps de corrida que rodam no Brasil caem em Transporte', () => {
  for (const n of ['InDrive', 'in drive', 'Maxim', 'Urbano Norte', 'Ubiz Car', 'POP Move', 'Lady Driver', '99Pop', 'corrida no maxim']) assert.equal(cat(n), 'transporte', n);
});

test('"máximo" não vira corrida do Maxim', () => {
  assert.equal(cat('valor maximo'), null);
});

test('razão social vira o nome conhecido', () => {
  assert.equal(nomeDaRazaoSocial('UBER DO BRASIL TECNOLOGIA LTDA.'), 'Uber');
  assert.equal(nomeDaRazaoSocial('MERCADO EXEMPLO LTDA'), 'Mercado Exemplo');
  assert.equal(nomeDaRazaoSocial('Posto Exemplo Comercio e Servicos Ltda'), 'Posto Exemplo');
  assert.equal(nomeDaRazaoSocial('LOJA DE TESTE S.A.'), 'Loja de Teste');
  // sem cara de razão social, não mexe
  assert.equal(nomeDaRazaoSocial('Me Leva Pizza'), 'Me Leva Pizza');
  assert.equal(nomeDaRazaoSocial('PADARIA EXEMPLO'), 'PADARIA EXEMPLO');
  assert.equal(notaDoPrint({ estabelecimento: 'UBER DO BRASIL TECNOLOGIA LTDA.' }), 'Uber');
  assert.equal(cat('UBER DO BRASIL TECNOLOGIA LTDA.'), 'transporte');
});

test('dica do Uber One sem prometer o que não existe (o Uber Eats de comida saiu do Brasil)', () => {
  const d = dicaDaCompra({ texto: 'Uber', data: '2026-12-16' });
  assert.match(d, /Uber One/);
  assert.match(d, /créditos Uber/);
  assert.doesNotMatch(d, /Uber Eats/);
});
