// 2.9.9.8 (JF, 14/12: "quantas fotos eles podem enviar por dia? o próprio aplicativo poderia informar… seu timer reseta
// amanhã no horário tal"): texto do uso do dia, avisos (faltam 5, falta 1, último) e a pergunta no Chat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avisoDeUso, textoUsoDia } from '../js/ia.js';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

test('texto e avisos do uso da IA do dia', () => {
  assert.match(textoUsoDia({ usados: 4, limite: 20, fotos: 3 }), /4 de 20 usos da IA \(3 fotos\).*meia-noite/);
  assert.match(textoUsoDia({ criador: true }), /sem limite/);
  assert.equal(textoUsoDia(null), '');
  assert.equal(avisoDeUso({ usados: 14, limite: 20 }), null);
  assert.equal(avisoDeUso({ usados: 15, limite: 20, fotos: 6 }).chave, 'falta5');
  assert.equal(avisoDeUso({ usados: 19, limite: 20 }).chave, 'falta1');
  assert.match(avisoDeUso({ usados: 20, limite: 20 }).texto, /último.*meia-noite.*escrever o gasto/);
  assert.equal(avisoDeUso({ criador: true, usados: 99 }), null);
});

test('"quantas fotos posso mandar?" responde com o uso de hoje ou a regra', () => {
  const base = { categories: DEFAULT_CATEGORIES, expenses: [], accounts: [], incomes: [], transferencias: [], compromissos: [], planos: [] };
  const o = { today: '2026-12-14', memory: {}, mood: 'suave', rng: () => 0.3, now: new Date(2026, 11, 14, 15).getTime(), perfil: {} };
  const r = conversar('quantas fotos posso mandar por dia?', { ...base, usoIA: { usados: 12, limite: 20, fotos: 4 } }, o);
  assert.match(r.fala.texto, /12 de 20.*4 de foto.*faltam 8/);
  assert.ok(!r.fala.acao);
  assert.match(conversar('quantos prints ainda posso mandar hoje', base, o).fala.texto, /20 usos, somando fotos e conversa/);
  assert.match(conversar('qual meu limite de ia', { ...base, usoIA: { criador: true } }, o).fala.texto, /não tem limite/);
  assert.equal(conversar('gastei 30 no mercado', base, o).fala.acao?.tipo, 'registrar_gasto'); // não rouba gasto
});
