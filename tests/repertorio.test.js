// Revisão de 13/11 à noite (JF): falas mais curtas e naturais, mais piadas, glossário conferido.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { GERADORES } from '../js/caos/falas.js';
import { GLOSSARIO } from '../js/caos/glossario.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const d = { expenses: [], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [], planos: [], metas: [] };
const now = Date.UTC(2026, 10, 13, 22);
const fala = t => conversar(t, d, { now }).fala;

test('as falas de apresentação ficaram curtas (o JF achou a de "o que você pode fazer" enorme)', () => {
  for (const p of ['o que você pode fazer?', 'como você funciona?', 'me ajuda', 'qual sua história?', 'vale a pena parcelar?']) {
    assert.ok(fala(p).texto.length <= 400, `${p}: ${fala(p).texto.length} letras`);
  }
});

test('entende o jeito comum de perguntar', () => {
  assert.equal(fala('tudo bem?').intent, 'como_esta');
  assert.equal(fala('como vai fechar o mês?').intent, 'previsao');
  assert.equal(fala('e os meus dados?').intent, 'privacidade');
  assert.match(fala('e os meus dados?').texto, /IA online/);
  assert.equal(fala('o que é limite do cartão?').intent, 'glossario');
  assert.equal(fala('quanto tá minha fatura?').intent, 'cartao');
});

test('repertório maior e sempre de 5 em 5', () => {
  assert.ok(GERADORES.piada.inteira.geral.length >= 50);
  for (const g of ['agradecimento', 'elogio', 'xingamento', 'nao_entendi', 'retomar_nao', 'lembrete_limites']) {
    assert.ok(GERADORES[g].inteira.geral.length >= 10, g);
    assert.equal(GERADORES[g].inteira.geral.length % 5, 0, g);
  }
  assert.equal(GLOSSARIO.length % 5, 0);
  assert.ok(GLOSSARIO.length >= 70);
  // regra que muda com o tempo sempre manda conferir no canal oficial
  for (const g of GLOSSARIO.filter(x => x.governo)) assert.match(g.mais, /confir|site|app/i, g.termo);
});

test('limite garantido (JF, 13/11): sabe quais bancos dão limite por investimento, com data e "confira"', () => {
  const f = fala('quais bancos aumentam o limite se eu investir?');
  assert.equal(f.intent, 'limite_investido');
  for (const b of ['C6', 'Inter', 'Nubank', 'PicPay']) assert.match(f.texto, new RegExp(b));
  assert.match(f.texto, /novembro de 2026/);
  assert.match(f.texto, /confere|confira/i);
  assert.ok(f.texto.length <= 600);
  assert.equal(fala('o que é limite garantido?').intent, 'glossario');
  assert.ok(GLOSSARIO.length >= 75);
});

test('benefícios, bolsas e matemática básica (JF, 13/11 à noite)', () => {
  for (const [p, termo] of [['o que é bolsa?', 'Bolsa'], ['o que é bolsa de valores?', 'Bolsa de valores'], ['o que é bolsa integral?', 'Bolsa parcial e integral'],
    ['o que é pé de meia?', 'Pé-de-Meia'], ['o que é bolsa família?', 'Bolsa Família'], ['o que é IPVA?', 'IPVA'], ['o que é IPTU?', 'IPTU'],
    ['o que é minha casa minha vida?', 'Minha Casa Minha Vida'], ['o que é alíquota?', 'Alíquota'], ['o que é regra de três?', 'Regra de três']]) {
    const f = fala(p);
    assert.equal(f.intent, 'glossario', p);
    assert.match(f.texto, new RegExp(termo.replace(/[-]/g, '.')), p);
  }
  assert.equal(GLOSSARIO.length, 210); // 4.0.8: +5 de pontos de loja (Amazon, Steam, Epic, cartão de loja, pagar com pontos); 4.0.2: +5 de meia-entrada e gratuidade (carteirinha, ID Jovem, idoso, Passe Livre); 3.0.9.2: +5 de transporte (cartão, recarga, integração, passe escolar, aproximação); 3.0.9: +10 de impostos e reforma tributária (print do JF, 17/12); 2.9.9.8: +10 de jeitos de pagar (cheque, saldo em app, gift card…); 2.9.9.3: +5 do C6 e do Inter; 2.9.9.2: +5 do Mercado Pago; 2.9.9.1: +5 de estorno e cofrinhos; 2.9.9: +10 de carro; 2.3.5.8: +10 de renda, benefícios e banco; 2.3.4: +10 de banco, crédito, Pix, apostas e pet; 2.2.0: +10 de combustível e energia; 2.3.0: +5 de trabalho e renda; 2.3.0.1: +5 de loteria; 2.3.1.1: +5 de trânsito e hospedagem; 2.3.3: +5 de jeitos de poupar
  assert.match(fala('quanto é 15 vezes 23').texto, /345.*Atalho/);
  assert.match(fala('quanto é 12 x 8').texto, /96.*Atalho/);
  assert.match(fala('350 + 87').texto, /437/);
  assert.match(fala('quanto é 1200 dividido por 12').texto, /100/);
  assert.match(fala('quanto é 5 dividido por 0').texto, /zero/);
  assert.match(fala('qual banco rende mais?').texto, /anotado até 13 de novembro de 2026/);
  assert.equal(fala('gastei 800 na faculdade').acao.categoryId, 'educacao');
});
