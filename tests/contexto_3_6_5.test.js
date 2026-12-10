// 3.6.5 (JF, 09/12: "Anote esses pontos do C6" → C.A.O.S. pediu quantos → "Tenho 791,42 pontos" caiu na IA, "não sei de
// que programa"): pergunta que pede um dado guarda o assunto, e a resposta curta seguinte usa esse assunto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const dados = { accounts: [], expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, transferencias: [], compromissos: [] };
const T0 = Date.parse('2026-12-10T12:00:00');
// duas falas seguidas, passando a memória da primeira pra segunda
function conversa(...falas) {
  let memory = {}, now = T0, r;
  const saidas = [];
  for (const t of falas) {
    r = conversar(t, dados, { today: '2026-12-10', memory, mood: 'suave', rng: () => 0.3, now, perfil: {} });
    memory = r.memoria || r.memory || memory; now += 30_000;
    saidas.push({ acao: r.fala?.acao || r.acao || null, texto: r.fala?.texto || '' });
  }
  return saidas;
}

test('"Anote esses pontos do C6" pergunta só quantos; "Tenho 791,42 pontos" anota no C6 Átomos', () => {
  const [a, b] = conversa('Anote esses pontos do C6', 'Tenho 791,42 pontos');
  assert.equal(a.acao, null);
  assert.match(a.texto, /Quantos pontos/);
  assert.equal(b.acao?.tipo, 'guardar_pontos');
  assert.equal(b.acao.programa, 'c6_atomos');
  assert.equal(b.acao.pontos, 791.42);
});

test('depois da explicação do C6 Átomos, só o número completa', () => {
  const [, b] = conversa('o que é c6 átomos?', '791,42');
  assert.equal(b.acao?.tipo, 'guardar_pontos');
  assert.equal(b.acao.pontos, 791.42);
});

test('Meli Dólar: "anota meu meli dólar" e depois "25,40"', () => {
  const [a, b] = conversa('anota meu meli dólar', '25,40');
  assert.match(a.texto, /Meli Dólar/);
  assert.equal(b.acao?.programa, 'meli_dolar');
  assert.equal(b.acao.pontos, 25.4);
});

test('gasto novo depois da pergunta dos pontos continua gasto (não vira ponto)', () => {
  const [, b] = conversa('Anote esses pontos do C6', 'gastei 30 no mercado');
  assert.equal(b.acao?.tipo, 'registrar_gasto');
});

// varredura: outras perguntas que pedem um dado
import { createAccount } from '../js/engine.js';
test('cofrinho: "qual?" e a resposta "Inter" completa o pedido de guardar', () => {
  const contas = [
    createAccount({ bank: 'Nubank', subtipo: 'corrente', balanceCents: 100000 }),
    createAccount({ bank: 'Nubank', subtipo: 'cofrinho', nickname: 'Caixinha', balanceCents: 0 }),
    createAccount({ bank: 'Inter', subtipo: 'cofrinho', nickname: 'Porquinho', balanceCents: 0 }),
  ];
  const d2 = { ...dados, accounts: contas };
  let memory = {};
  const r1 = conversar('guardei 50 no cofrinho', d2, { today: '2026-12-10', memory, mood: 'suave', rng: () => 0.3, now: T0, perfil: {} });
  memory = r1.memoria;
  const r2 = conversar('Inter', d2, { today: '2026-12-10', memory, mood: 'suave', rng: () => 0.3, now: T0 + 20_000, perfil: {} });
  const acao = r2.fala?.acao || r2.acao;
  assert.equal(acao?.tipo, 'transferir', r2.fala?.texto);
  assert.equal(acao.amountCents, 5000);
});
