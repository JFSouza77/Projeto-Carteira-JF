// 3.1.0.1 (JF, 17/12): a IA pesquisa a passagem de ônibus, metrô e trem. Da cidade ou da região é pesquisa média
// (direto pra IA); de rodoviária (outro estado, capital pra capital) é pesada, com as perguntas antes, igual ao avião.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const dados = { expenses: [], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, transferencias: [] };
const falar = (t, memory = {}) => conversar(t, dados, { today: '2026-12-17', now: Date.parse('2026-12-17T12:00'), mood: 'suave', memory, rng: () => 0.3 });

test('tarifa da cidade ou da região é pesquisa média, direto pra IA', () => {
  for (const [frase, onde] of [
    ['quanto está a passagem de ônibus em vitória?', 'em Vitória'],
    ['quanto tá a passagem do metrô do rio?', 'no Rio'],
    ['quanto tá a passagem do brt em bh?', 'em BH'],
    ['quanto tá a barca de niterói pro rio?', 'de Niterói pro Rio'],
    ['quanto custa o transcol?', 'na Grande Vitória'],
  ]) {
    const f = falar(frase).fala;
    assert.equal(f.nivelIA, 'media', frase);
    assert.ok(!f.pesada, frase);
    assert.ok(f.texto.includes(onde), `${frase}: ${f.texto}`);
    assert.match(f.perguntaIA, /Tarifa de transporte público/, frase);
  }
});

test('sem dizer onde, ele pergunta antes (sem gastar IA)', () => {
  const f = falar('quanto tá a passagem de ônibus?').fala;
  assert.ok(!f.perguntaIA);
  assert.match(f.texto, /me fala onde/i);
});

test('"de X pra Y" sem dizer qual: pergunta com dois botões que já levam a frase certa', () => {
  const f = falar('quanto custa o ônibus de vila velha pra serra?').fala;
  assert.ok(!f.perguntaIA);
  assert.match(f.texto, /da região .* ou de viagem/);
  assert.equal(f.sugestoes.length, 2);
  const regiao = falar(f.sugestoes[0]).fala;
  assert.equal(regiao.nivelIA, 'media');
  const viagem = falar(f.sugestoes[1]);
  assert.equal(viagem.memoria.aguardando?.plano, 'rodoviaria');
});

test('rodoviária (capital pra capital, outro estado, leito) é pesada, com as perguntas, como o avião', () => {
  let r = falar('quanto tá a passagem de ônibus de vitória pro rio?');
  assert.equal(r.memoria.aguardando?.plano, 'rodoviaria');
  assert.match(r.fala.texto, /Vitória pro Rio/);
  assert.doesNotMatch(r.fala.texto, /De onde você sai/); // a origem já veio no pedido
  r = falar('amanhã', r.memoria);
  r = falar('só eu', r.memoria);
  r = falar('sem orçamento', r.memoria);
  assert.equal(r.fala.nivelIA, 'pesada');
  assert.match(r.fala.texto, /ClickBus/);
  assert.match(r.fala.perguntaIA, /rodoviária/);
  for (const frase of ['quanto tá o ônibus pro espírito santo saindo de minas?', 'quanto tá a passagem do ônibus de vitória pra são paulo leito?', 'quanto tá a passagem do rio de janeiro pra são paulo de ônibus?']) {
    assert.equal(falar(frase).memoria.aguardando?.plano, 'rodoviaria', frase);
  }
});

test('vizinhas: avião, gasto, saldo do cartão e "quanto gastei" não viram pesquisa de passagem', () => {
  assert.equal(falar('quanto custa passagem de avião pro rio?').memoria.aguardando?.plano, 'viagem');
  assert.equal(falar('peguei o ônibus 5,50').fala.intent, 'registrar_gasto');
  assert.equal(falar('paguei a passagem 5,50').fala.intent, 'registrar_gasto');
  assert.notEqual(falar('quanto tenho no cartão do ônibus?').fala.intent, 'passagem');
  assert.equal(falar('quanto gastei com ônibus?').fala.intent, 'gasto_total');
});
