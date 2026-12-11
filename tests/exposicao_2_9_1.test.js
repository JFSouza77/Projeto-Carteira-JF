// 2.9.1 (auditoria do GPT, 10/12: "não há alerta de exposição total ao crédito"): quanto o crédito pesa na renda,
// separando o potencial (limite) do real (o que já deve). Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCartao, createExpense, createIncome, exposicaoCredito, DEFAULT_CATEGORIES } from '../js/engine.js';
import { entender } from '../js/caos/conversa.js';
import { conversar } from '../js/caos/index.js';

const now = new Date(2026, 11, 10, 12);
const opc = { today: '2026-12-10', now: now.getTime() };
const cartao = createCartao({ bank: 'Nubank', limiteCents: 500000, fechamentoDia: 25, vencimentoDia: 5 }, { now, id: 'c1' });
const cat = DEFAULT_CATEGORIES[0].id;
const compra = (v, parcelas = 1) => createExpense({ amountCents: v, categoryId: cat, date: '2026-12-08', accountId: 'c1', forma: 'credito', parcelas }, { categories: DEFAULT_CATEGORIES, now });
const salario = v => createIncome({ amountCents: v, sourceId: 'salario', date: '2026-12-05' }, { now });

test('exposicaoCredito: real (fatura + parcelas) e potencial (limite) contra a renda', () => {
  const e = exposicaoCredito([cartao], [compra(60000), compra(90000, 3)], [salario(300000)], [], '2026-12-10');
  assert.equal(e.realCents, 150000);
  assert.equal(e.parcelasCents, 60000);
  assert.equal(e.limiteCents, 500000);
  assert.equal(e.pctReal, 50);
  assert.equal(e.pctPotencial, 167);
  assert.equal(e.nivel, 'atencao');
});

test('exposicaoCredito: sem cartão é null; sem renda não inventa %', () => {
  assert.equal(exposicaoCredito([], [], [], [], '2026-12-10'), null);
  const e = exposicaoCredito([cartao], [compra(10000)], [], [], '2026-12-10');
  assert.equal(e.pctReal, null);
  assert.equal(e.nivel, null);
});

test('C.A.O.S.: "quanto devo nos cartões" responde com o número e o % da renda', () => {
  for (const t of ['quanto eu devo nos cartões?', 'exposição ao crédito', 'o cartão pesa na minha renda?']) {
    const i = entender(t);
    assert.equal(i.intent, 'cartao', t);
    assert.equal(i.exposicao, true, t);
  }
  assert.ok(!entender('como está meu cartão?').exposicao);
  assert.equal(entender('estou endividado?').intent, 'sair_dividas');
  const dados = { accounts: [cartao], expenses: [compra(200000)], incomes: [salario(300000)], categories: DEFAULT_CATEGORIES, transferencias: [] };
  const r = conversar('quanto devo nos cartões?', dados, opc);
  assert.match(r.fala.texto, /R\$\s?2\.000,00/);
  assert.match(r.fala.texto, /67%/);
});

test('3.7.0: pergunta ou pedido não vira apelido na pergunta "como te chamo?"', async () => {
  const { pareceConversa } = await import('../js/caos/nome.js');
  for (const t of ['quanto devo nos cartões?', 'gastei 30 no mercado', 'Como está meu cartão', 'me mostra o mês']) assert.equal(pareceConversa(t), true, t);
  for (const t of ['Chefe', 'Mestre Supremo do Universo', 'Jota', 'Dona Maria', 'outro jeito']) assert.equal(pareceConversa(t), false, t);
});

test('2.9.2: previaDoGasto mostra como fica o limite da categoria antes de salvar', async () => {
  const { previaDoGasto } = await import('../js/engine.js');
  const cats = DEFAULT_CATEGORIES.map(c => (c.id === 'delivery' ? { ...c, budgetCents: 30000 } : c));
  const ped = v => createExpense({ amountCents: v, categoryId: 'delivery', date: '2026-12-05' }, { categories: cats, now });
  const gastos = [ped(15000), ped(9000)];
  const p1 = previaDoGasto({ categoryId: 'delivery', amountCents: 10000, date: '2026-12-10' }, cats, gastos);
  assert.equal(p1.nivel, 'estoura'); assert.equal(p1.depoisCents, 34000); assert.equal(p1.pct, 113);
  assert.equal(previaDoGasto({ categoryId: 'delivery', amountCents: 1000, date: '2026-12-10' }, cats, gastos).nivel, 'perto');
  assert.equal(previaDoGasto({ categoryId: 'delivery', amountCents: 1000, date: '2027-01-02' }, cats, gastos).nivel, 'ok'); // mês novo zera
  assert.equal(previaDoGasto({ categoryId: 'mercado', amountCents: 1000, date: '2026-12-10' }, cats, gastos), null); // sem limite
  assert.equal(previaDoGasto({ categoryId: 'delivery', amountCents: 0, date: '2026-12-10' }, cats, gastos), null);
});

test('2.9.3: retrospectivaDoMes resume o mês fechado', async () => {
  const { retrospectivaDoMes } = await import('../js/engine.js');
  const g = (v, cat, date, note = '') => createExpense({ amountCents: v, categoryId: cat, date, note }, { categories: DEFAULT_CATEGORIES, now });
  const expenses = [
    g(50000, 'mercado', '2026-10-10'), g(30000, 'delivery', '2026-10-12'),
    g(40000, 'mercado', '2026-11-03'), g(5000, 'delivery', '2026-11-03'), g(25000, 'restaurante', '2026-11-20', 'Aniversário'),
  ];
  const incomes = [createIncome({ amountCents: 300000, sourceId: 'salario', date: '2026-11-05' }, { now }),
    createIncome({ amountCents: 99999, sourceId: 'salario', date: '2026-11-28', prevista: true }, { now })];
  const r = retrospectivaDoMes({ expenses, incomes, categories: DEFAULT_CATEGORIES }, '2026-11');
  assert.equal(r.gastoCents, 70000);
  assert.equal(r.gastoAntesCents, 80000);
  assert.equal(r.variacaoPct, -12); // -12,5% arredonda pra -12
  assert.equal(r.entradasCents, 300000); // a prevista não conta
  assert.equal(r.sobraCents, 230000);
  assert.equal(r.campea.categoryId, 'mercado');
  assert.equal(r.maior.nome, 'Mercado'); assert.equal(r.maior.cents, 40000); // sem descrição, vale o nome da categoria
  assert.equal(r.diaCaro.date, '2026-11-03'); // 400 + 50 no mesmo dia
  assert.equal(r.diasSemGasto, 28);
  assert.equal(r.caiu.categoryId, 'delivery'); // 300 → 50
  assert.equal(retrospectivaDoMes({ expenses, incomes, categories: DEFAULT_CATEGORIES }, '2026-08'), null);
});

test('2.9.4: planosParaAdiar acha o que adiar pra compra caber', async () => {
  const { planosParaAdiar } = await import('../js/engine.js');
  const planos = [{ nome: 'Tênis', valorCents: 30000 }, { nome: 'Show', valorCents: 12000 }, { nome: 'Livro', valorCents: 5000 }, { nome: 'Feito', valorCents: 99999, feito: true }];
  assert.deepEqual(planosParaAdiar(planos, 10000).planos.map(p => p.nome), ['Show']); // o menor que resolve sozinho
  assert.deepEqual(planosParaAdiar(planos, 40000).planos.map(p => p.nome), ['Tênis', 'Show']); // junta do maior pro menor
  assert.equal(planosParaAdiar(planos, 60000), null); // nem adiando tudo (o feito não conta)
  assert.equal(planosParaAdiar([], 1000), null);
});

test('2.9.5: olhoNoFuturo soma parcelas e contas fixas dos próximos meses', async () => {
  const { olhoNoFuturo, createCompromisso } = await import('../js/engine.js');
  const compras = [createExpense({ amountCents: 90000, categoryId: cat, date: '2026-12-08', accountId: 'c1', forma: 'credito', parcelas: 3 }, { categories: DEFAULT_CATEGORIES, now })];
  const comps = [
    createCompromisso({ nome: 'Internet', valorCents: 10000, tipo: 'conta', dia: 10, inicioMes: '2026-12' }, { now }),
    createCompromisso({ nome: 'Fatura Nubank', valorCents: 50000, tipo: 'fatura', dia: 5, inicioMes: '2026-12' }, { now }),
    createCompromisso({ nome: 'IPVA', valorCents: 40000, tipo: 'conta', dia: 15, inicioMes: '2027-02', cadaMeses: 12 }, { now }),
  ];
  const incomes = ['2026-09-05', '2026-10-05', '2026-11-05'].map(d => createIncome({ amountCents: 300000, sourceId: 'salario', date: d }, { now }));
  const o = olhoNoFuturo({ accounts: [cartao], expenses: compras, incomes, compromissos: comps }, '2026-12-10');
  assert.deepEqual(o.meses.map(m => m.mes), ['2027-01', '2027-02', '2027-03']);
  // compra de 08/12 em 3x, fecha dia 25 e vence dia 5: a aberta vence em janeiro, as outras em fevereiro e março
  assert.deepEqual(o.meses.map(m => m.parcelasCents), [30000, 30000, 30000]);
  assert.equal(o.meses[0].fixosCents, 10000); // a fatura (compromisso) fica fora
  assert.equal(o.meses[1].fixosCents, 50000); // internet + IPVA
  assert.equal(o.rendaMediaCents, 300000);
  assert.equal(o.meses[0].livreCents, 300000 - o.meses[0].totalCents);
});

test('2.9.6 / 3.7.1: todo termo da Palavra do dia é explicado no Chat', async () => {
  const { GLOSSARIO } = await import('../js/caos/glossario.js');
  for (const g of GLOSSARIO) assert.equal(entender(`o que é ${g.termo.toLowerCase()}?`).intent, 'glossario', g.termo);
  assert.equal(entender('qual meu saldo?').intent, 'saldo');
  assert.equal(entender('como limpo meu nome sujo?').intent, 'sair_dividas');
});

test('2.9.7: motivo do gasto é opcional, validado e entra na retrospectiva', async () => {
  const { retrospectivaDoMes } = await import('../js/engine.js');
  const sem = createExpense({ amountCents: 1000, categoryId: cat, date: '2026-11-03' }, { categories: DEFAULT_CATEGORIES, now });
  assert.equal('motivo' in sem, false);
  const imp = createExpense({ amountCents: 5000, categoryId: cat, date: '2026-11-04', motivo: 'impulso' }, { categories: DEFAULT_CATEGORIES, now });
  assert.equal(imp.motivo, 'impulso');
  assert.throws(() => createExpense({ amountCents: 5000, categoryId: cat, date: '2026-11-04', motivo: 'bobeira' }, { categories: DEFAULT_CATEGORIES, now }));
  const r = retrospectivaDoMes({ expenses: [sem, imp], incomes: [], categories: DEFAULT_CATEGORIES }, '2026-11');
  assert.deepEqual(r.motivos, { impulso: 5000 });
});

test('2.9.8 / 3.7.2: aviso da troca de óleo nos Alertas', async () => {
  const { avisoDoOleo } = await import('../js/caos/conversa.js');
  const troca = createExpense({ amountCents: 28000, categoryId: 'veiculo', note: 'Troca de óleo', date: '2026-06-01' }, { categories: DEFAULT_CATEGORIES, now });
  const carro = km => ({ oleo: { km: 50000, data: '2026-06-01' }, kmAtual: { km } });
  assert.match(avisoDoOleo(carro(60800), [troca], '2026-12-11').texto, /atrasada: passou 800 km.*R\$\s?280,00/);
  assert.equal(avisoDoOleo(carro(59700), [troca], '2026-12-11').severity, 'media');
  assert.equal(avisoDoOleo(carro(52000), [troca], '2026-12-11'), null);
  assert.match(avisoDoOleo({ oleo: { km: 50000, data: '2025-12-03' } }, [], '2026-12-11').texto, /vence este mês/);
  assert.match(avisoDoOleo({ oleo: { km: 50000, data: '2025-10-03' } }, [], '2026-12-11').texto, /passou do prazo/);
  assert.equal(avisoDoOleo(undefined, [], '2026-12-11'), null);
});
