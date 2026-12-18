// 3.1.2.2 (janela de sexta, 18/12, achado na pesquisa dos bancos): o Banco Central liquidou o Will Bank em 21/01/2026.
// O C.A.O.S. não pode mais falar de "cofrinho" dele nem pôr na lista de cofrinhos; avisa do bloqueio e do FGC.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';
import { infoDoBanco, textoCofrinhoDoBanco } from '../js/caos/bancos_info.js';

const falar = t => conversar(t, { expenses: [], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, transferencias: [] },
  { today: '2026-12-18', now: Date.parse('2026-12-18T05:00:00'), mood: 'suave', memory: {}, rng: () => 0.3 }).fala.texto;

test('Will Bank: avisa que foi liquidado, sem taxa nem "confira no app"', () => {
  assert.ok(infoDoBanco('Will Bank').fechado);
  const t = textoCofrinhoDoBanco('Will Bank');
  assert.match(t, /liquidou/); assert.match(t, /FGC/); assert.doesNotMatch(t, /confira no app/);
  assert.match(falar('como é o cofrinho do will bank?'), /liquidou/);
});

test('Will Bank fica fora da lista de cofrinhos', () => {
  assert.doesNotMatch(falar('qual banco tem cofrinho?'), /Will/);
});
