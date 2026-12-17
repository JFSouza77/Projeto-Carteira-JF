// 2.9.9.4 (JF, 13/12): saldo em app (iFood, Uber, pedágio, vale-presente) e um gasto pago em mais de um jeito
// ("gastei 20 no iFood, 19 no Pix do Inter e 1 do saldo do iFood"), sem nunca contar o gasto duas vezes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CATEGORIES, GRUPOS_BANCO, TIPOS_CONTA, accountBalance, accountLabel, createAccount, createExpense, validarBackup, marcarEstorno, contaDoEstorno, partesDoPagamento, formiguinhas } from '../js/engine.js';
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

// 2.9.9.5 (JF, 13/12: "pode fazer tudinho"): o resto da lista
test('estorno pode voltar pra outra conta (o saldo do app), não pra de onde saiu', () => {
  const compra = createExpense({ amountCents: 3000, categoryId: 'delivery', date: '2026-12-13', accountId: 'inter', forma: 'pix' }, { categories: cats, id: 'c1', now: new Date(2026, 11, 13, 12) });
  const volta = marcarEstorno(compra, 3000, '2026-12-14', 'ifood');
  assert.equal(contaDoEstorno(volta), 'ifood');
  assert.equal(accountBalance(ifood, [volta], [], []), 100 + 3000);
  assert.equal(accountBalance(inter, [volta], [], []), 50000 - 3000);
  assert.equal(contaDoEstorno(marcarEstorno(compra, 3000, '2026-12-14')), 'inter'); // sem escolher: volta pra conta da compra
  assert.equal(marcarEstorno(compra, 3000, '2026-12-14', 'inter').estorno.contaId, undefined);
  const b = { app: 'carteira-jf', categories: cats, expenses: [volta], accounts };
  assert.equal(validarBackup(b).ok, true);
  assert.equal(validarBackup({ ...b, expenses: [{ ...volta, estorno: { ...volta.estorno, contaId: '<x>' } }] }).ok, false);
});

test('partes do pagamento e formiguinha: R$ 1 do saldo num lanche de R$ 40 não é gastinho', () => {
  const mk = (id, v, g, h) => createExpense({ amountCents: v, categoryId: 'delivery', date: '2026-12-13', grupoPagamento: g }, { categories: cats, id, now: new Date(2026, 11, 13, h) });
  const a = mk('a', 3900, 'pg-1', 10), b = mk('b', 100, 'pg-1', 11), sozinho = mk('s', 500, null, 12);
  assert.deepEqual(partesDoPagamento([sozinho, b, a], b).map(x => x.id), ['a', 'b']);
  assert.deepEqual(partesDoPagamento([sozinho], sozinho).map(x => x.id), ['s']);
  const f = formiguinhas([a, b, sozinho], '2026-12');
  assert.equal(f.count, 1);
  assert.equal(f.totalCents, 500);
  // as duas partes pequenas de um gasto pequeno contam como 1 gastinho
  assert.equal(formiguinhas([mk('x', 1000, 'pg-2', 1), mk('y', 500, 'pg-2', 2)], '2026-12').count, 1);
});

// 2.9.9.5 tratava como transferência pro saldo do app. 2.9.9.6 (JF, 13/12: "comprar gift card ainda é um gasto… o
// dinheiro que gastei ali n volta mais"): vira gasto na hora, saindo do banco/cartão, e o saldo do app não sobe.
// 3.0.9.1 (JF, 17/12: "comprei gift card de 50 da Apple… gasto de 50 no Mercado Pago e entrada de 50 na carteira da
// Apple"): continua gasto na compra, mas agora o saldo do app sobe junto (creditaId); usar o saldo não conta de novo.
test('gift card e recarga do app cadastrado: gasto na compra e o saldo do app sobe', () => {
  const so = { ...dados, accounts: [inter, ifood] };
  const r = conversar('comprei um gift card de 50 do ifood no pix do inter', so, opc);
  assert.equal(r.fala.acao.tipo, 'registrar_gasto');
  assert.equal(r.fala.acao.accountId, 'inter');
  assert.equal(r.fala.acao.amountCents, 5000);
  assert.equal(r.fala.acao.parcelas, 1);
  assert.match(r.fala.acao.note, /Gift card iFood/);
  assert.match(r.fala.texto, /saldo do iFood sobe/);
  assert.equal(r.fala.acao.creditaId, 'ifood');
  const c = conversar('coloquei 30 de saldo no ifood', so, opc).fala.acao;
  assert.equal(c.tipo, 'registrar_gasto');
  assert.equal(c.accountId, 'inter'); // nunca a conta do app
  // duas contas e nenhuma citada: pergunta com qual pagou
  const q = conversar('recarreguei 100 no ifood', dados, opc);
  assert.ok(!q.fala.acao);
  assert.match(q.fala.texto, /qual conta/);
  // no crédito também é gasto; de presente continua gasto; "com o gift card" paga com o saldo
  const cr = conversar('comprei gift card de 50 do ifood no credito', so, opc).fala.acao;
  assert.equal(cr.tipo, 'registrar_gasto');
  assert.equal(cr.forma, 'credito');
  assert.notEqual(conversar('comprei gift card de 50 do ifood de presente pra minha irma', so, opc).fala.acao?.tipo, 'transferir');
  assert.equal(conversar('paguei 30 no ifood com o gift card do ifood', so, opc).fala.acao.accountId, 'ifood');
  // "meu saldo do ifood é 5" continua acertando o saldo
  assert.equal(conversar('meu saldo do ifood é 5', so, opc).fala.acao.tipo, 'atualizar_saldo');
});
