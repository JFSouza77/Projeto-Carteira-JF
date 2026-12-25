// 3.1.6 "C.A.O.S. de olho" (JF, 19/12: autonomia do C.A.O.S., sem IA). Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar, memoriaInicial } from '../js/caos/index.js';
import { fichaDaPessoa, textoFicha, recadoDoDia, checarVigias, lerPedidoDeOlho, acompanharPlano } from '../js/caos/de_olho.js';
import { DEFAULT_CATEGORIES, createAccount, createExpense, createIncome, createTransferencia } from '../js/engine.js';

const cc = createAccount({ bank: 'Banco Teste', balanceCents: 500000 });
const us = createAccount({ bank: 'Conta Lá Fora', balanceCents: 10000, moeda: 'USD' });
function base() {
  const ex = [];
  const g = (v, cat, d, note = '') => ex.push(createExpense({ amountCents: v, categoryId: cat, date: d, note, accountId: cc.id }, { now: new Date(`${d}T12:00`) }));
  for (const m of ['2026-09', '2026-10', '2026-11']) { g(20000, 'delivery', `${m}-10`); g(15000, 'delivery', `${m}-20`); g(60000, 'mercado', `${m}-05`); }
  g(30000, 'delivery', '2026-12-03'); g(25000, 'delivery', '2026-12-12');
  const incomes = ['2026-09', '2026-10', '2026-11'].map(m => createIncome({ amountCents: 300000, sourceId: 'salario', date: `${m}-05`, accountId: cc.id }));
  const transferencias = [createTransferencia({ deId: cc.id, paraId: us.id, amountCents: 54000, recebidoCents: 10000, date: '2026-11-01' }, { accounts: [cc, us] })];
  return { expenses: ex, incomes, categories: DEFAULT_CATEGORIES, accounts: [cc, us], transferencias, budgets: {}, compromissos: [], investimentos: [], mercado: { moedas: { USD: { atual: 5.7 } } } };
}
const fala = (t, d, mem, today = '2026-12-14') => conversar(t, d, { today, memory: mem, mood: 'normal', rng: () => 0.5, now: Date.now() });

test('ficha: salário e dia de costume, médias, dólar desde a compra', () => {
  const f = fichaDaPessoa(base(), '2026-12-14');
  assert.deepEqual([f.salario.cents, f.salario.dia, f.salario.meses, f.salario.caiuEsteMes], [300000, 5, 3, false]);
  assert.equal(f.medias.find(m => m.categoryId === 'delivery').mediaCents, 35000);
  assert.equal(Math.round(f.moedas[0].varPct * 10) / 10, 5.6);
  assert.match(textoFicha(f), /costuma cair por volta do dia 5/);
  assert.match(textoFicha(f), /dólar subiu 5,6% desde que você comprou/);
});

test('recado do dia: o mesmo o dia todo e não repete o assunto de ontem', () => {
  const d = base();
  let mem = {};
  const r1 = recadoDoDia(d, '2026-12-08', mem); mem = r1.memoria;
  assert.match(r1.recado.texto, /salário costuma cair por volta do dia 5/);
  assert.equal(recadoDoDia(d, '2026-12-08', mem).recado.texto, r1.recado.texto);
  const r2 = recadoDoDia(d, '2026-12-09', mem);
  assert.notEqual(r2.recado.tipo, 'salario');
  // salário anotado: o recado do salário some
  d.incomes.push(createIncome({ amountCents: 300000, sourceId: 'salario', date: '2026-12-05', accountId: cc.id }));
  assert.ok(!(recadoDoDia(d, '2026-12-10', {}).recado?.tipo === 'salario'));
});

test('vigias pelo Chat: pede, lista, avisa perto/passou 1 vez no mês e desliga', () => {
  const d = base();
  let mem = memoriaInicial();
  let r = fala('me avisa se o delivery passar de 600', d, mem); mem = r.memoria;
  assert.equal(r.fala.intent, 'vigia_novo');
  assert.match(r.fala.texto, /Delivery passar de R\$\s600,00/);
  assert.match(r.fala.texto, /perto dos R\$\s600,00/); // já está em R$ 550
  r = fala('me lembra de guardar 200 quando o salário cair', d, mem); mem = r.memoria;
  assert.equal(mem.vigias.length, 2);
  d.expenses.push(createExpense({ amountCents: 9000, categoryId: 'delivery', date: '2026-12-14', accountId: cc.id }));
  const c1 = checarVigias(mem.vigias, d, '2026-12-14');
  assert.equal(c1.avisos.length, 1);
  assert.match(c1.avisos[0].texto, /passou de R\$\s600,00.*R\$\s640,00/);
  assert.equal(checarVigias(c1.vigias, d, '2026-12-15').avisos.length, 0); // 1 vez por mês
  r = fala('quais vigias eu pedi?', d, mem);
  assert.match(r.fala.texto, /2 coisas/);
  r = fala('para de vigiar o delivery', d, mem); mem = r.memoria;
  assert.deepEqual(mem.vigias.map(v => v.tipo), ['salario']);
});

test('lembrete de conta não vira vigia; dólar vira vigia de cotação', () => {
  assert.equal(lerPedidoDeOlho('me lembra de pagar a luz dia 10', { acharCategoria: () => null }), null);
  assert.deepEqual(lerPedidoDeOlho('me avisa quando o dólar passar de 6', {}).vigia, { tipo: 'moeda', moeda: 'USD', valorCents: 600, acima: true });
  const v = [{ id: 'x', tipo: 'moeda', moeda: 'USD', valorCents: 560, acima: true }];
  const c = checarVigias(v, base(), '2026-12-14');
  assert.equal(c.avisos.length, 1);
  assert.equal(c.vigias.length, 0); // cotação avisa 1 vez e sai
});

test('plano do mês vira acompanhamento', () => {
  const d = base();
  let mem = memoriaInicial();
  const r = fala('me ajuda a montar um plano pro mês', d, mem); mem = r.memoria;
  assert.equal(mem.plano.livreCents, 240000);
  assert.match(r.fala.texto, /Vou acompanhar/);
  const a = acompanharPlano(mem.plano, d, '2026-12-14');
  assert.equal(a.gastoCents, 55000);
  assert.match(fala('como tá meu plano?', d, mem).fala.texto, /Já foram R\$\s550,00/);
});

test('no computador o recado fica colado no C.A.O.S. (3.1.6.2)', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../css/styles.css', import.meta.url), 'utf8');
  assert.match(css, /#tela-inicio main > #recado-card \{ order: 2; \}/);
});
