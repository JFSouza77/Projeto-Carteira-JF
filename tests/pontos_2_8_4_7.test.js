// 2.8.4.7 (JF, 09/12: "no C6 tem os pontos, os átomos… deixa o C.A.O.S. aprender a contar isso também"): pontos de
// programa de fidelidade ficam à parte do saldo; ele diz quanto valem no cashback (C6) e como trocar. Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const dados = { accounts: [], expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, transferencias: [], mercado: null };
const fala = (t, perfil = {}) => { const r = conversar(t, dados, { today: '2026-12-09', memory: {}, mood: 'suave', rng: () => 0.3, perfil }); return { acao: r.fala?.acao || r.acao || null, texto: r.fala?.texto || '' }; };

test('"tenho 512,5 pontos no C6 Átomos" propõe guardar, fora do saldo, com o valor no cashback', () => {
  const { acao, texto } = fala('tenho 512,5 pontos no C6 Átomos');
  assert.deepEqual({ t: acao.tipo, p: acao.programa, n: acao.pontos }, { t: 'guardar_pontos', p: 'c6_atomos', n: 512.5 });
  assert.match(texto, /não mexe no seu saldo/);
  assert.match(texto, /R\$\s14,35/); // 512,5 × R$ 28 / 1000
});

test('pergunta sobre os átomos explica e usa o que já foi guardado; não grava nada', () => {
  const perfil = { pontos: { c6_atomos: { nome: 'C6 Átomos', pontos: 2000, data: '2026-12-01' } } };
  const { acao, texto } = fala('quanto valem meus átomos?', perfil);
  assert.equal(acao, null);
  assert.match(texto, /2\.000 pontos/); assert.match(texto, /R\$\s56,00/); assert.match(texto, /não vencem/);
});

test('outros programas: "12 mil pontos na Livelo" guarda sem inventar valor; gasto comum segue normal', () => {
  const { acao, texto } = fala('tenho 12 mil pontos na livelo');
  assert.equal(acao.programa, 'livelo'); assert.equal(acao.pontos, 12000);
  assert.doesNotMatch(texto, /R\$/);
  assert.equal(fala('gastei 50 no mercado').acao.tipo, 'registrar_gasto');
});
