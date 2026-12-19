// 3.1.4 (JF, 19/12: "e aí Caos, como estamos esse mês?", "já recebi meu salário?", "acho que tô gastando muito com
// jogos", "me ajuda a montar um plano", Global Account do Inter). Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar, memoriaInicial } from '../js/caos/index.js';
import { entender } from '../js/caos/conversa.js';
import { GERADORES } from '../js/caos/falas.js';
import { DEFAULT_CATEGORIES, createAccount, createExpense, createIncome, forecastMonth } from '../js/engine.js';

const cats = DEFAULT_CATEGORIES.map(c => (c.id === 'delivery' ? { ...c, budgetCents: 30000 } : c));
const conta = createAccount({ bank: 'Banco Teste', balanceCents: 250000 });
const now = new Date(2026, 11, 19);
const E = (v, c, d, note = '') => createExpense({ amountCents: v, categoryId: c, date: d, note, accountId: conta.id }, { categories: cats, now });
const expenses = [];
for (const m of ['2026-10', '2026-11']) expenses.push(E(4500, 'delivery', `${m}-05`, 'ifood'), E(3500, 'delivery', `${m}-12`, 'ifood'), E(5000, 'jogos', `${m}-10`, 'steam'), E(60000, 'mercado', `${m}-08`));
expenses.push(E(5000, 'delivery', '2026-12-02', 'ifood'), E(5000, 'delivery', '2026-12-06', 'ifood'), E(6000, 'delivery', '2026-12-11', 'ifood'), E(5000, 'delivery', '2026-12-15', 'ifood'));
expenses.push(E(12000, 'jogos', '2026-12-09', 'steam'), E(9000, 'jogos', '2026-12-14', 'jogo'), E(230000, 'compras', '2026-12-03', 'geladeira'), E(55000, 'mercado', '2026-12-07'));
const incomes = ['2026-10-05', '2026-11-05', '2026-12-05'].map(d => createIncome({ amountCents: 450000, sourceId: 'salario', date: d, accountId: conta.id }, { now }));
const dados = { expenses, incomes, categories: cats, accounts: [conta], budgets: {}, compromissos: [] };
const fala = (t, d = dados, today = '2026-12-19') => conversar(t, d, { today, memory: memoriaInicial(), mood: 'normal', rng: () => 0.5, now: now.getTime() }).fala;

test('perguntas de rotina do mês caem no balanço', () => {
  for (const t of ['e aí caos, como é que tá esse mês?', 'cara, como estamos esse mês?', 'e aí cara, meu mês está como?', 'qual é a previsão do mês?', 'vai dar bom esse mês?'])
    assert.equal(fala(t).intent, 'previsao', t);
  assert.equal(fala('e aí caos, tudo certo?').intent, 'chegada'); // vizinha: oi de amigo continua oi
  assert.equal(fala('estou no vermelho?').intent, 'saldo');
});

test('compra grande de uma vez não vira ritmo, e o balanço lembra dela', () => {
  const f = forecastMonth(expenses, '2026-12', '2026-12-19');
  assert.equal(f.grandes.length, 1); // a geladeira; o mercado de todo mês fica no ritmo
  assert.equal(f.grandesCents, 230000);
  const t = fala('como estamos esse mês?').texto;
  assert.match(t, /Lembra daquela compra de R\$\s2\.300,00 \(geladeira, dia 03\)/);
  assert.match(t, /deve fechar em/);
});

test('jogos conta a categoria inteira e compara com a média', () => {
  const t = fala('acho que eu tô gastando muito com jogos').texto;
  assert.match(t, /2 vezes com jogos, somando R\$\s210,00/);
  assert.match(t, /média é de R\$\s50,00 por mês/);
  // 4.1.1: o conselho de amigo sai do gerador (varia); aqui confere que é do balde dos jogos
  assert.ok(Object.values(GERADORES.gasto_acima_jogo.conselho).flat().some(c => t.endsWith(c.replace('{nome}', ''))), t);
  assert.match(fala('será que eu gastei muito com ifood?').texto, /média é de R\$\s80,00/);
});

test('salário: já caiu, quanto sobrou, e quando ainda não caiu', () => {
  assert.match(fala('já recebi meu salário esse mês?').texto, /Já caiu sim: seu salário de R\$\s4\.500,00 entrou no dia 05/);
  assert.match(fala('quanto sobrou do salário?').texto, /sobram uns R\$\s1\.230,00/);
  const sem = { ...dados, incomes: incomes.slice(0, 2) };
  assert.match(fala('meu salário já caiu?', sem).texto, /Ainda não anotei salário este mês\. No mês passado caiu R\$\s4\.500,00 no dia 05/);
});

test('plano do mês e meta não viram gasto', () => {
  const p = fala('me ajuda a montar um plano de finanças pra esse mês?');
  assert.equal(p.intent, 'plano_financas');
  assert.match(p.texto, /guardar R\$\s900,00 \(20%\)/);
  assert.equal(fala('tô pensando em fazer um investimento, me ajuda a montar um plano?').intent, 'plano_financas');
  assert.equal(entender('quero juntar 5000 pra viagem', { categories: cats }).intent, 'meta_nova');
  assert.equal(entender('vou guardar 100 pra viagem', { categories: cats }).intent, 'meta_guardar');
  assert.equal(entender('o que planejei pro mês?', { categories: cats }).intent, 'planos');
  assert.equal(entender('onde eu invisto meu dinheiro?', { categories: cats }).intent, 'como_investir');
});

test('câmbio sem conta em dólar: propõe criar a Global Account no banco de onde saiu', () => {
  const inter = createAccount({ bank: 'Inter', balanceCents: 50000 });
  const f = fala('comprei US$ 1,68 com R$ 10,00 no Inter pra Global Account', { ...dados, accounts: [inter], mercado: { dolar: 5.5 } });
  assert.equal(f.acao.tipo, 'criar_conta_cambio');
  assert.deepEqual(f.acao.conta, { bank: 'Inter', nickname: 'Global Account', moeda: 'USD' });
  assert.equal(f.acao.deId, inter.id);
  assert.equal(f.acao.amountCents, 1000);
  assert.equal(f.acao.recebidoCents, 168);
  assert.match(f.texto, /fica dentro do app do Inter/);
});
