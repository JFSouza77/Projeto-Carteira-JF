// 2.9.9.4 (JF, 13/12): saldo em app (iFood, Uber, pedágio, vale-presente) e um gasto pago em mais de um jeito
// ("gastei 20 no iFood, 19 no Pix do Inter e 1 do saldo do iFood"), sem nunca contar o gasto duas vezes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CATEGORIES, GRUPOS_BANCO, TIPOS_CONTA, accountBalance, accountLabel, createAccount, createExpense, validarBackup } from '../js/engine.js';
import { conversar } from '../js/caos/index.js';
import { lerPagamento, pagamentoEmPartes } from '../js/caos/conversa.js';

// dados inventados
const cats = DEFAULT_CATEGORIES;
const inter = createAccount({ bank: 'Inter', balanceCents: 50000 }, { id: 'inter', now: new Date(2026, 11, 1) });
const ifood = createAccount({ bank: 'iFood', balanceCents: 100 }, { id: 'ifood', now: new Date(2026, 11, 1) });
const nu = createAccount({ bank: 'Nubank', balanceCents: 30000 }, { id: 'nu', now: new Date(2026, 11, 1) });
const accounts = [inter, ifood, nu];
const dados = { expenses: [], incomes: [], categories: cats, accounts, transferencias: [], compromissos: [], planos: [] };
const opc = { today: '2026-12-13', memory: {}, mood: 'suave', rng: () => 0.3, now: new Date(2026, 11, 13, 20).getTime(), perfil: {} };

test('saldo em app: iFood vira "Saldo em app" sozinho, tem grupo próprio e aparece no nome', () => {
  assert.equal(TIPOS_CONTA.app, 'Saldo em app');
  assert.equal(ifood.subtipo, 'app');
  assert.equal(inter.subtipo, 'corrente');
  assert.equal(accountLabel(ifood), 'iFood · Saldo em app');
  const g = GRUPOS_BANCO.find(x => x.nome === 'Saldo em apps e vale-presente');
  for (const b of ['iFood', 'Uber', 'Sem Parar', 'Steam']) assert.ok(g.itens.includes(b), b);
  assert.equal(createAccount({ bank: 'Outro', nickname: 'Vale do shopping', balanceCents: 5000, subtipo: 'app' }).subtipo, 'app');
});

test('"gastei 20 no iFood, 19 no Pix do Inter e 1 do saldo do iFood" = um gasto de R$ 20 em 2 partes (nunca 40)', () => {
  const r = conversar('gastei 20 no ifood, 19 no pix do inter e 1 do saldo do ifood', dados, opc);
  const a = r.fala.acao;
  assert.equal(a.tipo, 'registrar_varios');
  assert.deepEqual(a.itens.map(i => [i.amountCents, i.forma, i.accountId]), [[1900, 'pix', 'inter'], [100, 'debito', 'ifood']]);
  assert.equal(a.itens.reduce((t, i) => t + i.amountCents, 0), 2000);
  assert.ok(a.itens.every(i => i.grupoPagamento && i.grupoPagamento === a.itens[0].grupoPagamento && i.categoryId === 'delivery'));
  assert.match(a.itens[0].note, /^iFood \(parte 1 de 2\)$/);
  assert.match(r.fala.texto, /R\$\s20,00/);
  // depois de gravar: o saldo do iFood cai R$ 1 e o do Inter R$ 19
  const gastos = a.itens.map((i, k) => createExpense(i, { categories: cats, id: `g${k}`, now: new Date(2026, 11, 13, 20) }));
  assert.equal(accountBalance(ifood, gastos, [], []), 0);
  assert.equal(accountBalance(inter, gastos, [], []), 48100);
});

test('partes sem o total, com vírgula ou não; contas que não batem perguntam', () => {
  const sem = pagamentoEmPartes('lanche no ifood 19 no pix do inter e 1 do saldo do ifood', accounts);
  assert.equal(sem.totalCents, 2000);
  assert.equal(conversar('gastei 50 no mercado, 30 no debito do nubank e 20 em dinheiro', dados, opc).fala.acao.itens.length, 2);
  const erro = conversar('gastei 20 no ifood, 19 no pix do inter e 2 do saldo do ifood', dados, opc);
  assert.ok(!erro.fala.acao);
  assert.match(erro.fala.texto, /não batem/);
  // "2 pizzas por 40": o 2 é quantidade
  assert.equal(pagamentoEmPartes('comprei 2 pizzas por 40 20 no pix e 20 no debito', accounts).totalCents, 4000);
});

test('não é pagamento em partes: lista de gastos, parcelado e gasto comum', () => {
  assert.equal(pagamentoEmPartes('20 no bobs e 30 no mequi', accounts), null);
  assert.equal(pagamentoEmPartes('gastei 300 na geladeira 100 no pix e 4x de 50 no credito', accounts), null);
  assert.equal(pagamentoEmPartes('gastei 30 no mercado no pix do inter', accounts), null);
});

test('saldo do app sem conta cadastrada: ensina a cadastrar, não anota pela metade', () => {
  const r = conversar('gastei 15 na uber, 10 no pix e 5 do saldo da uber', dados, opc);
  assert.ok(!r.fala.acao);
  assert.match(r.fala.texto, /Saldo em app/);
});

test('"gastei 30 no iFood" é onde gastou; "com o saldo do iFood" sai do saldo do app', () => {
  assert.equal(lerPagamento('gastei 30 no ifood', accounts).accountId, undefined);
  const p = lerPagamento('gastei 30 no ifood com o saldo do ifood', accounts);
  assert.equal(p.accountId, 'ifood');
  assert.equal(p.forma, 'debito');
  assert.equal(conversar('gastei 30 no ifood com o saldo do ifood', dados, opc).fala.acao.note, 'Ifood');
});

test('parcelado com o total na frente não soma duas vezes ("300 na geladeira, 100 no pix e 4x de 50")', () => {
  const r = conversar('gastei 300 na geladeira 100 no pix e 4x de 50 no nubank', dados, opc);
  assert.match(r.fala.texto, /compra de R\$\s300,00/);
});

test('backup: grupo do pagamento válido passa, estragado é recusado', () => {
  const e = createExpense({ amountCents: 100, categoryId: 'delivery', date: '2026-12-13', grupoPagamento: 'pg-1-2000' }, { categories: cats, id: 'g1' });
  const b = { app: 'carteira-jf', categories: cats, expenses: [e], accounts: [ifood] };
  assert.equal(validarBackup(b).ok, true);
  assert.equal(validarBackup({ ...b, expenses: [{ ...e, grupoPagamento: '<script>' }] }).ok, false);
  assert.throws(() => createExpense({ amountCents: 100, categoryId: 'delivery', grupoPagamento: 'x y' }, { categories: cats }));
});

test('"paguei com pix do inter e saldo do ifood" sem os valores: pergunta quanto foi de cada', () => {
  const r = conversar('gastei 20 no ifood, paguei com pix do inter e saldo do ifood', dados, opc);
  assert.ok(!r.fala.acao);
  assert.match(r.fala.texto, /quanto foi em cada/);
  assert.equal(conversar('gastei 20 no ifood no pix do inter', dados, opc).fala.acao.accountId, 'inter');
});
