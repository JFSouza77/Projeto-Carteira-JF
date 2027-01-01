// 3.2.3 (JF, 07/12, no Atacadão): dica do cartão e do clube da própria loja, com a ironia do "não, obrigado"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { redeDoTexto, dicaDaRede, REDES } from '../js/caos/economia.js';
import { conversar, memoriaInicial } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES, createAccount, createExpense } from '../js/engine.js';

const nu = createAccount({ bank: 'Nubank', balanceCents: 10000 });
const base = { expenses: [], incomes: [], accounts: [nu], categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [] };
const fala = (f, d = base) => conversar(f, d, { today: '2026-12-07', memory: memoriaInicial(), humor: 'normal', rng: () => 0.5 }).fala.texto;

test('acha a rede no texto e monta a dica do cartão e do clube', () => {
  assert.equal(redeDoTexto('gastei 300 no Atacadão').nome, 'Atacadão');
  assert.equal(redeDoTexto('gastei 90 no extrabom').nome, 'Extrabom');
  assert.equal(redeDoTexto('gastei 40 no mercado'), null);
  assert.match(dicaDaRede(redeDoTexto('atacadão')), /Cartão Atacadão/);
  assert.match(dicaDaRede(redeDoTexto('carone')), /Clube Carone/);
  assert.equal(dicaDaRede(redeDoTexto('zaffari'), { jaTem: true }), null, 'já tem o cartão: não insiste');
  // 3.2.5: já tem o Cartão Atacadão: sobra só o app de ofertas (gratuito)
  assert.match(dicaDaRede(redeDoTexto('atacadão'), { jaTem: true }), /baixa o app do Atacadão/);
  for (const r of REDES) assert.ok(r.cartao || r.clube || r.cupons || r.dica || r.aviso, r.nome); // 3.3.3: farmácia e posto têm dica pronta; 4.0.3: GOWD tem aviso (quem recebe o Pix)
});

test('compra no Atacadão ganha a dica, uma vez por mês', () => {
  assert.match(fala('gastei 320 no atacadão no débito do nubank'), /cartão da loja.*Cartão Atacadão.*fatura inteira em dia/s);
  const jaFoi = { ...base, expenses: [createExpense({ amountCents: 100, categoryId: 'mercado', date: '2026-12-02', note: 'Atacadão' })] };
  assert.doesNotMatch(fala('gastei 320 no atacadão no débito do nubank', jaFoi), /Cartão Atacadão/);
  assert.match(fala('gastei 150 no extrabom no pix'), /Clube Extrabom/);
});

test('perguntas: cartão da loja vale a pena? clube compensa?', () => {
  assert.match(fala('vale a pena fazer o cartão da loja?'), /recusa.*fatura inteira em dia/s);
  assert.match(fala('clube de desconto compensa?'), /CPF no caixa/);
  assert.doesNotMatch(fala('gastei 50 no clube'), /CPF no caixa/, 'gasto no clube não vira dica');
});

// 3.2.4 (JF, 07/12: "na hora que abre o app e vê os gastos… ou anotando: ei, deixa eu passar uma ideia")
import { dicaDaCompra, dicaDasCompras } from '../js/caos/economia.js';
import { reagir as reagirLoja } from '../js/caos/index.js';

test('3.2.4: dica da compra pelo Lançar só na primeira do mês na rede (ignora a própria compra)', () => {
  const nova = { id: 'n', date: '2026-12-07', note: 'Atacadão', amountCents: 30000 };
  assert.match(dicaDaCompra({ texto: 'Atacadão', expenses: [nova], accounts: [], data: '2026-12-07', excluirId: 'n' }), /Cartão Atacadão/);
  const antes = { id: 'a', date: '2026-12-02', note: 'compra no atacadao', amountCents: 10000 };
  assert.equal(dicaDaCompra({ texto: 'Atacadão', expenses: [antes, nova], accounts: [], data: '2026-12-07', excluirId: 'n' }), null);
  assert.equal(dicaDaCompra({ texto: 'padaria', expenses: [], accounts: [], data: '2026-12-07' }), null);
});

test('3.2.4: ao abrir, a dica vem da rede onde mais gastou nos últimos 30 dias', () => {
  const gastos = [
    { id: '1', date: '2026-12-01', note: 'Carone', amountCents: 5000 },
    { id: '2', date: '2026-11-20', note: 'Zaffari', amountCents: 40000 },
    { id: '3', date: '2026-09-01', note: 'Zaffari', amountCents: 900000 }, // velho demais
  ];
  assert.match(dicaDasCompras(gastos, [], '2026-12-07'), /Zaffari/);
  // já tem o Zaffari Card e o Zaffari não tem clube: passa pra próxima rede (Carone, com clube)
  assert.match(dicaDasCompras(gastos, [{ tipo: 'cartao', bank: 'Zaffari Card' }], '2026-12-07'), /Clube Carone/);
  assert.equal(dicaDasCompras([], [], '2026-12-07'), null);
});

test('3.2.4: o C.A.O.S. fala a dica com abertura de amigo e respeita o intervalo de 2 dias', () => {
  const now = Date.UTC(2026, 11, 7, 15);
  const ev = [{ type: 'dica_loja', dica: 'DICA-X.', radar: true }, { type: 'boas_vindas' }];
  const r = reagirLoja(ev, { now, rng: () => 0.1 });
  assert.equal(r.fala.evento, 'dica_loja');
  assert.match(r.fala.texto, /DICA-X\./);
  const r2 = reagirLoja(ev, { now: now + 3_600_000, memory: r.memoria, rng: () => 0.1 });
  assert.notEqual(r2.fala?.evento, 'dica_loja');
});

// 3.2.5 (JF, 07/12: "app do Atacadão", "99, iFood… têm seus clubes", "ler o print pagando com esses apps")
import { usoDaRede, textoClubeDoApp, notaDoPrint, pagamentoDoPrint } from '../js/caos/economia.js';
import { lerPagamento as lerPag } from '../js/caos/conversa.js';

test('3.2.5: apps de entrega e corrida; "99" de valor não vira a 99', () => {
  assert.equal(redeDoTexto('pedi no ifood').nome, 'iFood');
  assert.equal(redeDoTexto('corrida na 99').nome, '99');
  assert.equal(redeDoTexto('uber pro trabalho').nome, 'Uber');
  assert.equal(redeDoTexto('gastei 99 no posto'), null);
  assert.equal(redeDoTexto('paguei 99 reais'), null);
  assert.equal(redeDoTexto('comprei na 99 reais'), null);
  assert.match(dicaDaRede(redeDoTexto('99 food')), /cupons/);
});

test('3.2.5: clube pago usa a conta da própria pessoa', () => {
  const rede = redeDoTexto('ifood');
  const gastos = [1, 2, 3, 4, 5].map(i => ({ id: String(i), date: `2026-12-0${i}`, note: 'iFood', amountCents: 4000 }));
  const uso = usoDaRede(rede, gastos, '2026-12-07');
  assert.deepEqual(uso, { vezes: 5, totalCents: 20000 });
  assert.match(dicaDaRede(rede, { uso }), /5 vezes.*R\$ 200,00.*mensalidade/);
  assert.match(dicaDaRede(rede, { uso: { vezes: 1, totalCents: 3000 } }), /só compensa pra quem usa toda semana/);
  assert.match(textoClubeDoApp(redeDoTexto('uber one'), { vezes: 0, totalCents: 0 }), /hoje não compensaria/);
});

test('3.2.5: "Uber One vale a pena?" responde com o Economista e os números', () => {
  const r = conversar('uber one vale a pena?', { expenses: [], incomes: [], categories: [], accounts: [], budgets: {} }, { memory: memoriaInicial(), today: '2026-12-07', rng: () => 0.5 });
  assert.match(r.fala.texto, /Uber One é assinatura/);
});

test('3.2.5: print de app: lê a forma e o banco escritos e monta a descrição com o app', () => {
  const contas = [{ id: 'nu', tipo: 'cartao', bank: 'Nubank' }, { id: 'nuc', tipo: 'conta', bank: 'Nubank' }];
  const r = { estabelecimento: 'Burger do Zé', app: 'iFood', forma: 'credito', pagamento: 'Crédito Nubank •••• 1234' };
  assert.equal(notaDoPrint(r), 'iFood · Burger do Zé');
  assert.equal(notaDoPrint({ estabelecimento: 'Corrida 99', app: '99' }), 'Corrida 99');
  const p = lerPag(pagamentoDoPrint(r).print, contas);
  assert.equal(p.forma, 'credito');
  assert.equal(p.accountId, 'nu');
  assert.equal(lerPag(pagamentoDoPrint({ forma: 'pix', pagamento: 'Pix' }).print, contas).forma, 'pix');
});

// 3.2.6 (JF, 08/12: Meli+, Shopee VIP, Amazon Prime, Multishow, CPF; "tenho que ver se ainda vale a pena")
import { clubePagoSemUso, resumoClubes } from '../js/caos/economia.js';

test('3.2.6: lojas online com clube pago, com o que o clube dá e sem preço', () => {
  const uso = { vezes: 5, totalCents: 50000 };
  assert.match(dicaDaRede(redeDoTexto('compra na shopee'), { uso }), /Shopee VIP \(frete grátis e cupons/);
  assert.match(dicaDaRede(redeDoTexto('mercado livre'), { uso }), /Meli\+.*Disney\+/);
  assert.match(dicaDaRede(redeDoTexto('amazon'), { uso }), /Amazon Prime/);
  assert.doesNotMatch(dicaDaRede(redeDoTexto('mercado livre'), { uso }), /R\$ \d+,\d0 por mês/);
  assert.match(dicaDaRede(redeDoTexto('multishow')), /clube de ofertas do Multishow.*CPF/);
});

test('3.2.6: clube pago quase sem uso vira aviso; a mensalidade não conta como uso', () => {
  const gastos = [
    { id: 'c', date: '2026-12-01', note: 'Clube iFood', amountCents: 1150 },
    { id: 'p', date: '2026-12-03', note: 'iFood', amountCents: 4000 },
  ];
  assert.match(clubePagoSemUso(gastos, [], '2026-12-08'), /Clube iFood \(R\$ 11,50 por mês, R\$ 138,00 no ano\), mas usou o iFood só 1 vez/);
  const muito = [...gastos, ...[4, 5, 6].map(d => ({ id: `x${d}`, date: `2026-12-0${d}`, note: 'ifood', amountCents: 3000 }))];
  assert.equal(clubePagoSemUso(muito, [], '2026-12-08'), null);
  assert.match(clubePagoSemUso([], [{ nome: 'Shopee VIP' }], '2026-12-08'), /Shopee VIP, mas não vi nenhum gasto na Shopee/);
  assert.equal(clubePagoSemUso([{ id: 'a', date: '2026-12-02', note: 'iFood', amountCents: 3000 }], [], '2026-12-08'), null);
});

test('3.2.6: "meus clubes valem a pena?" faz a conta de cada um', () => {
  const dados = { expenses: [{ id: 'c', date: '2026-12-01', note: 'Meli+', amountCents: 870 }], incomes: [], categories: [], accounts: [], budgets: {}, compromissos: [{ nome: 'Clube iFood' }] };
  const r = conversar('meus clubes valem a pena?', dados, { memory: memoriaInicial(), today: '2026-12-08', rng: () => 0.5 });
  assert.match(r.fala.texto, /Meli\+ \(R\$ 8,70 por mês\): 0 usos/);
  assert.match(r.fala.texto, /Clube iFood: 0 usos/);
  assert.match(resumoClubes([], [], '2026-12-08'), /Não achei clube pago/);
});

test('3.2.6: quem já paga o clube não recebe a propaganda do clube', () => {
  assert.equal(dicaDaCompra({ texto: 'Clube iFood', expenses: [], accounts: [], data: '2026-12-08' }), null);
  assert.equal(dicaDaCompra({ texto: 'iFood', expenses: [{ id: 'c', date: '2026-11-20', note: 'Clube iFood', amountCents: 1290 }], accounts: [], data: '2026-12-08' }), null);
});

test('3.2.7: o aviso usa a mensalidade que a própria pessoa paga', () => {
  // valores inventados (não são preço real de nenhum clube)
  const gastos = [{ id: 'm', date: '2026-12-02', note: 'Meli+', amountCents: 1250 }];
  assert.match(clubePagoSemUso(gastos, [], '2026-12-08'), /Meli\+ \(R\$ 12,50 por mês, R\$ 150,00 no ano\)/);
  assert.match(clubePagoSemUso([], [{ nome: 'Shopee VIP', valorCents: 870 }], '2026-12-08'), /R\$ 8,70 por mês/);
  assert.match(resumoClubes(gastos, [], '2026-12-08'), /Meli\+ \(R\$ 12,50 por mês\): 0 usos/);
});

// 3.8.7 (JF, 15/12, placa do Clube Divino na mesa do Divino Fogão). Dados inventados.
test('almoço no Divino Fogão ganha a dica do Clube Divino (10% de volta)', async () => {
  const { dicaDaCompra } = await import('../js/caos/economia.js');
  const { categoriaPeloNome } = await import('../js/caos/conversa.js');
  const { DEFAULT_CATEGORIES } = await import('../js/engine.js');
  assert.equal(redeDoTexto('Divino Fogão')?.nome, 'Divino Fogão');
  assert.match(dicaDaCompra({ texto: 'almoço no Divino Fogão', data: '2026-12-15' }) || '', /Clube Divino.*10% de volta/);
  assert.equal(categoriaPeloNome('Divino Fogão', DEFAULT_CATEGORIES), 'restaurante');
});

test('"almocei no divino fogão" não vira conversa de eletrodoméstico; fogão de verdade continua em Moradia', async () => {
  const { conversar } = await import('../js/caos/index.js');
  const { DEFAULT_CATEGORIES } = await import('../js/engine.js');
  const falar = t => conversar(t, { expenses: [], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [] },
    { today: '2026-12-15', memory: {}, mood: 'suave', rng: () => 0.5, perfil: {}, now: new Date('2026-12-15T13:00:00') }).fala;
  const a = falar('almocei no divino fogão 45');
  assert.equal(a.acao?.categoryId, 'restaurante');
  assert.doesNotMatch(a.texto, /Coisa pra casa/);
  assert.equal(falar('comprei um fogão de 1200').acao?.categoryId, 'moradia');
});
