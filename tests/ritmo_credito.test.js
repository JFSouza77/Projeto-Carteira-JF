// 2.6.9 / C.A.O.S. 3.1.7 (JF, 07/12): "nesse ritmo você vai atingir o limite dos seus cartões antes do próximo salário…
// tô vendo que você tem gastado bastante no crédito, dá uma segurada"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reagir } from '../js/caos/index.js';
import { ritmoCredito, proximoSalario } from '../js/engine.js';

const k = { id: 'k', tipo: 'cartao', bank: 'Nubank', limiteCents: 200000, fechamentoDia: 1, vencimentoDia: 10 };
const conta = { id: 'c', tipo: 'corrente', bank: 'Inter', balanceCents: 100000 };
const g = (id, date, amountCents, accountId) => ({ id, date, month: date.slice(0, 7), amountCents, accountId, categoryId: 'outros' });
const salario = [{ id: 's', sourceId: 'salario', date: '2026-11-05', amountCents: 300000 }];

test('próximo salário: dia da última entrada de Salário; sem salário, o 1º do mês que vem', () => {
  assert.equal(proximoSalario(salario, '2026-12-07').ate, '2027-01-05');
  assert.equal(proximoSalario(salario, '2026-12-03').ate, '2026-12-05');
  assert.equal(proximoSalario([], '2026-12-07').ate, '2027-01-01');
});

test('limite acaba antes do salário: vaiEstourar com os dias', () => {
  // 1.500 no crédito em dezembro (ciclo aberto): sobram 500 de limite; 50/dia → 10 dias, salário só em 29
  const ex = [g('1', '2026-12-02', 50000, 'k'), g('2', '2026-12-04', 50000, 'k'), g('3', '2026-12-06', 50000, 'k')];
  const r = ritmoCredito({ accounts: [k, conta], expenses: ex, incomes: salario }, '2026-12-07');
  assert.equal(r.disponivelCents, 50000);
  assert.equal(r.porDiaCents, 5000);
  assert.equal(r.diasAteAcabar, 10);
  assert.equal(r.vaiEstourar, true);
  assert.equal(r.pesado, true); // 100% no crédito
});

test('pouco crédito e quase tudo no débito: nada de aviso', () => {
  const ex = [g('1', '2026-12-02', 5000, 'k'), g('2', '2026-12-04', 90000, 'c'), g('3', '2026-12-06', 40000, 'c')];
  const r = ritmoCredito({ accounts: [k, conta], expenses: ex, incomes: salario }, '2026-12-07');
  assert.equal(r.vaiEstourar, false);
  assert.equal(r.pesado, false);
  assert.equal(ritmoCredito({ accounts: [conta], expenses: ex }, '2026-12-07'), null);
});

test('as falas: número sempre presente; zoeira da loteria só no Ácido', () => {
  const ev = { type: 'credito_vai_estourar', days: 10, leftCents: 50000, perDayCents: 5000, salario: true };
  const suave = reagir([ev], { mood: 'suave', now: Date.UTC(2026, 11, 7, 15) }).fala.texto;
  assert.match(suave, /R\$|10 dias|salário/);
  assert.ok(!/loteria|Mega/.test(suave));
  let viu = false;
  for (let i = 0; i < 40 && !viu; i++) {
    const t = reagir([{ type: 'credito_pesado', pct: 80, totalCents: 150000, count: 5 }], { mood: 'acido', now: Date.UTC(2026, 11, 7, 15) + i * 1e8 }).fala.texto;
    assert.match(t, /80%|R\$ 1\.500,00|5 compras/);
    if (/loteria|Mega|infinito|limusine|férias/.test(t)) viu = true;
  }
  assert.ok(viu, 'no Ácido aparece a zoeira');
});

test('"paguei o aluguel atrasado no crédito": não pergunta a forma de novo, pergunta o cartão', async () => {
  const { conversar } = await import('../js/caos/index.js');
  const { DEFAULT_CATEGORIES, createCompromisso } = await import('../js/engine.js');
  const aluguel = createCompromisso({ nome: 'Aluguel', valorCents: 120000, dia: 5, categoryId: 'moradia' }, { id: 'al', now: new Date(Date.UTC(2026, 11, 1)) });
  const k2 = { ...k, id: 'k2', bank: 'Inter' };
  const d = { expenses: [], incomes: [], accounts: [conta, k, k2], categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [aluguel], planos: [] };
  const now = Date.UTC(2026, 11, 8, 15);
  let mem = {}, r;
  for (const m of ['paguei o aluguel atrasado no crédito', 'inter', 'à vista']) {
    r = conversar(m, d, { now, memory: mem });
    if (m.startsWith('paguei')) assert.match(r.fala.texto, /Qual cartão/);
    mem = { ...r.memoria, ...(r.fala.aguardar ? { aguardando: { ...r.fala.aguardar, em: now } } : {}) };
  }
  assert.deepEqual([r.fala.acao.forma, r.fala.acao.accountId, r.fala.acao.compromissoId, r.fala.acao.amountCents], ['credito', 'k2', 'al', 120000]);
});
