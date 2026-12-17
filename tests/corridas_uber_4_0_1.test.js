// 4.0.1 (JF, 17/12, prints das categorias do Uber e do app ÔnibusGV): gastando muito com corrida, ele mostra a conta,
// sugere a categoria mais barata e o ônibus, com o app da cidade. E o ",99" dos centavos não é mais o app 99.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { valorDoTexto } from '../js/caos/conversa.js';
import { dicaDaCompra } from '../js/caos/economia.js';
import { dicaDasCorridas, appDeOnibus } from '../js/caos/mobilidade.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const corridas = (n, note = 'Uber Comfort') => Array.from({ length: n }, (_, i) => ({ id: `e${i}`, date: `2026-12-${String(i + 1).padStart(2, '0')}`, amountCents: 2299, categoryId: 'transporte', note }));
const dados = ex => ({ expenses: ex, incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, transferencias: [] });
const falar = (t, ex = []) => conversar(t, dados(ex), { today: '2026-12-17', now: Date.parse('2026-12-17T12:00'), mood: 'suave', memory: {}, rng: () => 0.3 }).fala;

test('",99" é centavo, não o app 99', () => {
  assert.equal(valorDoTexto('uber 22,99 comfort'), 2299);
  assert.equal(valorDoTexto('gastei 5,99 no pão'), 599);
  assert.equal(valorDoTexto('gastei 99 no mercado'), 9900);
  assert.equal(valorDoTexto('paguei 25 no 99'), 2500);
  assert.equal(valorDoTexto('99 30'), 3000);
  assert.equal(falar('uber 22,99 comfort').acao.amountCents, 2299);
});

test('"tô gastando muito com Uber" mostra a conta, a categoria mais barata e o ônibus', () => {
  const f = falar('tô gastando muito com uber', corridas(10));
  assert.equal(f.intent, 'corridas');
  assert.match(f.texto, /10 corridas/);
  assert.match(f.texto, /Comfort/);
  assert.match(f.texto, /UberX/);
  assert.match(f.texto, /ônibus/);
  assert.ok(!f.perguntaIA); // conta da própria pessoa, sem gastar IA
  assert.equal(falar('como gastar menos com uber?').intent, 'corridas');
  assert.equal(falar('gastei 30 no uber').intent, 'registrar_gasto');
  assert.notEqual(falar('uber one vale a pena?').intent, 'corridas');
});

test('o app de ônibus da cidade: pelo texto ou pelo cartão cadastrado', () => {
  assert.match(appDeOnibus('gasto demais com 99 aqui em vila velha').apps, /ÔnibusGV/);
  assert.match(appDeOnibus('', [{ bank: 'Jaé (Rio)' }]).apps, /Cittamobi/);
  assert.equal(appDeOnibus('uber'), null);
  assert.match(dicaDasCorridas(dados([]), '2026-12-17', 'uber'), /Moovit/);
});

test('na 8ª corrida do mês, um toque só', () => {
  assert.match(dicaDaCompra({ texto: 'uber 19,94', expenses: corridas(7, 'Uber'), data: '2026-12-17' }), /8ª corrida/);
  assert.doesNotMatch(dicaDaCompra({ texto: 'uber 19,94', expenses: corridas(8, 'Uber'), data: '2026-12-17' }) || '', /8ª corrida/);
});
