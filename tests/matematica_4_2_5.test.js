// 4.2.5 (pendência de 13/11, item 5: frações, potência e raiz; "raiz de 144" virava gasto de R$ 144)
import test from 'node:test';
import assert from 'node:assert/strict';
import { conversar, memoriaInicial } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const dados = { expenses: [], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [] };
const fala = f => conversar(f, dados, { today: '2026-12-10', memory: memoriaInicial(), now: new Date(2026, 11, 10, 14).getTime(), rng: () => 0.5 }).fala;

test('potência, raiz e fração viram conta, não gasto', () => {
  for (const [f, r] of [['quanto é 2 elevado a 10?', /= 1\.024/], ['raiz de 144', /= 12\b/], ['raiz cubica de 27', /= 3\b/],
    ['quanto é 1/4 de 200?', /= 50\b/], ['3/4 de 1200', /= 900\b/], ['5 ao quadrado', /= 25\b/], ['raiz quadrada de 50', /≈ 7,07/]]) {
    const x = fala(f);
    assert.equal(x.intent, 'conta', f);
    assert.match(x.texto, r, f);
  }
});

test('gasto com número continua gasto', () => {
  assert.equal(fala('gastei 144 no mercado').intent, 'registrar_gasto');
  assert.equal(fala('quanto é 15 x 23?').intent, 'conta');
});

// 4.2.6 (bateria de entradas, 01/01): venda é entrada; celular comprado não é "conta de todo mês"
test('"vendi meu celular por 900" é entrada de R$ 900', () => {
  const x = fala('vendi meu celular por 900');
  assert.equal(x.intent, 'registrar_entrada');
  assert.match(x.texto, /R\$\s900,00/);
});

test('aparelho comprado não pede pra virar compromisso; o plano pede', () => {
  assert.doesNotMatch(fala('comprei um celular de 900').texto, /conta de todo m[eê]s/);
  assert.match(fala('paguei o plano do celular de 60').texto, /conta de todo m[eê]s/);
});
