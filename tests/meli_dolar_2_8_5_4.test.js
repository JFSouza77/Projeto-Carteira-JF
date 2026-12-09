// 2.8.5.4 (JF, 09/12): "se ele entende os átomos do C6, também tem que entender o Meli Dólar do Mercado Pago"
import test from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const dados = { accounts: [], expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, transferencias: [] };
const fala = (t, perfil = {}) => { const r = conversar(t, dados, { today: '2026-12-09', memory: {}, mood: 'suave', rng: () => 0.3, perfil }); return { acao: r.fala?.acao || r.acao || null, texto: r.fala?.texto || '' }; };

test('"ganhei 25,11 em meli dólar" guarda em reais, à parte do saldo (não vira entrada)', () => {
  const { acao, texto } = fala('ganhei 25,11 em meli dólar');
  assert.equal(acao.tipo, 'guardar_pontos');
  assert.equal(acao.programa, 'meli_dolar');
  assert.equal(acao.pontos, 25.11);
  assert.equal(acao.emReais, true);
  assert.match(texto, /R\$\s25,11/);
  assert.match(texto, /dólar/);
});

test('pergunta sobre o Meli Dólar explica e lembra o que foi guardado', () => {
  const { acao, texto } = fala('quanto tenho de meli dolar?', { pontos: { meli_dolar: { pontos: 25.11, data: '2026-12-09' } } });
  assert.equal(acao, null);
  assert.match(texto, /stablecoin/);
  assert.match(texto, /R\$\s25,11/);
});

test('"pontos no C6" (sem falar átomos) também é C6 Átomos', () => {
  const { acao } = fala('tenho 800 pontos no c6');
  assert.equal(acao.programa, 'c6_atomos');
  assert.equal(acao.pontos, 800);
});

test('gasto no C6 continua gasto', () => {
  assert.equal(fala('paguei 50 no c6').acao.tipo, 'registrar_gasto');
});
