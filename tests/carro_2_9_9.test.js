// 2.9.9 (Pendências, caderno do carro, item 7): noções de carro no glossário, sempre puxando pro dinheiro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const dados = { accounts: [], expenses: [], incomes: [], categories: DEFAULT_CATEGORIES };
const fala = (t) => conversar(t, dados, { today: '2026-12-11' }).fala.texto;

test('termos de carro respondem pelo glossário', () => {
  assert.match(fala('o que é calibragem?'), /^Calibragem/);
  assert.match(fala('o que é 5w30?'), /^Óleo 5W30/);
  assert.match(fala('o que é correia dentada?'), /^Correia dentada/);
});

test('"qual a diferença de trocar e completar o óleo?" vai pro glossário', () => {
  assert.match(fala('qual a diferença de trocar e completar o óleo?'), /^Troca de óleo/);
});

test('gasto no alinhamento cai em Veículo', () => {
  assert.match(fala('gastei 150 no alinhamento'), /Veículo/);
});
