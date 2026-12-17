// 4.0.2 (JF, 17/12, conversa com o motorista do Uber: "o filho paga meia no ônibus com o cartão de estudante… cinema,
// parque, passagem: estudante, doador de sangue, 60+, pessoa com deficiência"): quem paga meia ou anda de graça.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { dicaDaCompra } from '../js/caos/economia.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const falar = t => conversar(t, { expenses: [], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, transferencias: [] }, { today: '2026-12-17', now: Date.parse('2026-12-17T12:00'), mood: 'suave', memory: {}, rng: () => 0.3 }).fala;

test('quem paga meia: a lei do país e os casos de lei local', () => {
  assert.match(falar('quem paga meia?').texto, /estudante.*60 anos/s);
  assert.match(falar('doador de sangue paga meia?').texto, /alguns estados/);
  assert.match(falar('gestante paga meia?').texto, /preferencial/);
  assert.match(falar('professor paga meia?').texto, /Procon/);
  assert.match(falar('idoso paga passagem?').texto, /65 anos/);
  assert.match(falar('estudante paga meia no ônibus?').texto, /Passe escolar/);
  assert.match(falar('o que é id jovem?').texto, /15 a 29/);
  assert.match(falar('como tiro a carteirinha de estudante?').texto, /CIE/);
});

test('"meia" de roupa continua sendo gasto', () => {
  assert.equal(falar('comprei uma meia de 20').intent, 'registrar_gasto');
});

test('no 1º ingresso e na 1ª passagem do mês, o lembrete da meia (uma vez)', () => {
  assert.match(dicaDaCompra({ texto: 'cinemark 40', expenses: [], data: '2026-12-17' }), /meia-entrada/);
  assert.equal(dicaDaCompra({ texto: 'cinemark 40', expenses: [{ id: 'a', date: '2026-12-02', note: 'Cinemark' }], data: '2026-12-17' }), null);
  assert.match(dicaDaCompra({ texto: 'passagem de ônibus 4,90', expenses: [], data: '2026-12-17' }), /passe escolar/);
  assert.equal(dicaDaCompra({ texto: 'mercado 40', expenses: [], data: '2026-12-17' }), null);
});
