// 4.0.3 (JF, 17/12): Pix "Para GOWD" de um jogo da Epic Games ia sem categoria; agora vai em Jogos, com o aviso, e a
// Epic Games lembra das Recompensas Epic (5% de volta). Valores inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';
import { dicaDaCompra } from '../js/caos/economia.js';

const dados = { expenses: [], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, transferencias: [] };
const falar = t => conversar(t, dados, { today: '2026-12-17', now: Date.parse('2026-12-17T12:00'), mood: 'suave', memory: {}, rng: () => 0.3 }).fala;

test('Pix pra GOWD vai em Jogos, com o nome em maiúscula e o aviso', () => {
  const f = falar('pix de 7,40 pra gowd');
  assert.equal(f.intent, 'registrar_gasto');
  assert.equal(f.acao.categoryId, 'jogos');
  assert.equal(f.acao.note, 'GOWD');
  assert.match(f.texto, /Epic Games recebe por ela/);
  assert.match(f.texto, /trocar a categoria/);
});

test('Epic Games vai em Jogos e lembra das Recompensas Epic', () => {
  const f = falar('gastei 12,30 na epic games');
  assert.equal(f.acao.categoryId, 'jogos');
  assert.equal(f.acao.note, 'Epic Games');
  assert.match(f.texto, /de 5% a 20% em Recompensas Epic/);
});

test('dica da compra (print) também reconhece GOWD e Epic', () => {
  assert.match(dicaDaCompra({ texto: 'GOWD', expenses: [], data: '2026-12-17' }), /GOWD/);
  assert.match(dicaDaCompra({ texto: 'Epic Games Store', expenses: [], data: '2026-12-17' }), /Recompensas Epic/);
});

test('vizinhas não mudaram: mercado continua mercado', () => {
  assert.equal(falar('gastei 30 no mercado').acao.categoryId, 'mercado');
});
