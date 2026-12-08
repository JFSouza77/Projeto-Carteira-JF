// 3.3.3 (JF, 08/12): farmácias e postos com programa/app de desconto, Extra Bom, São José, SParcelado da Shopee e o
// cartão Amazon pra quem compra muito lá. Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dicaDaCompra, redeDoTexto } from '../js/caos/economia.js';
import { entender } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const dica = texto => dicaDaCompra({ texto, data: '2026-12-08' });
const cat = t => entender(t, { categories: DEFAULT_CATEGORIES }).categoria?.id;

test('farmácias: Pague Menos, Drogasil/Raia e Pacheco dão a dica do programa (CPF é escolha da pessoa)', () => {
  assert.match(dica('gastei 40 na pague menos'), /Cliente Ouro/);
  assert.match(dica('gastei 30 na droga raia'), /Mais Saúde.*CPF é escolha sua/);
  assert.match(dica('gastei 50 na drogaria pacheco'), /desconto de laboratório/);
  assert.equal(cat('gastei 40 na pague menos'), 'saude');
});

test('postos: Ipiranga, Shell, Petrobras e ALE falam do app de cada um', () => {
  assert.match(dica('abasteci 150 no ipiranga'), /Km de Vantagens/);
  assert.match(dica('gastei 100 no posto shell'), /Shell Box/);
  assert.match(dica('gastei 120 na petrobras'), /Premmia/);
  assert.match(dica('gastei 100 no posto ale'), /Livelo/);
  assert.equal(cat('gastei 120 na petrobras'), 'transporte');
});

test('"Extra Bom" é o Extrabom (não o Extra); São José é mercado, São José dos Campos não', () => {
  assert.equal(redeDoTexto('gastei 90 no extra bom').nome, 'Extrabom');
  assert.equal(redeDoTexto('gastei 90 no extra').nome, 'Extra');
  assert.equal(cat('gastei 90 no extra bom'), 'mercado');
  assert.equal(cat('gastei 200 no sao jose'), 'mercado');
  assert.notEqual(cat('gastei 200 em sao jose dos campos'), 'mercado');
});

test('SParcelado da Shopee sempre vem com o aviso dos juros', () => {
  assert.match(dica('paguei 300 no sparcelado da shopee'), /juros/);
  assert.match(dica('comprei 120 na shopee parcelado em 3x'), /custo total/);
});

test('comprando muito na Amazon: Prime e, se não tem, o cartão Amazon', () => {
  const ex = [1, 2, 3, 4, 5].map(i => ({ id: `x${i}`, date: `2026-11-1${i}`, note: 'Amazon', amountCents: 5000 }));
  const t = dicaDaCompra({ texto: 'amazon 80', expenses: ex, data: '2026-12-02' });
  assert.match(t, /Amazon Prime/);
  assert.match(t, /Cartão Amazon/);
  const jaTem = dicaDaCompra({ texto: 'amazon 80', expenses: ex, data: '2026-12-02', accounts: [{ id: 'c', tipo: 'cartao', bank: 'Cartão Amazon' }] });
  assert.doesNotMatch(jaTem, /considera o Cartão Amazon/);
});

test('3.3.4: Uber Eats é Delivery; Uber sozinho continua Transporte', () => {
  assert.equal(cat('gastei 40 no uber eats'), 'delivery');
  assert.equal(cat('pedi 35 no ubereats'), 'delivery');
  assert.equal(cat('gastei 20 no uber'), 'transporte');
  assert.match(dica('pedi 35 no ubereats'), /Uber One/);
});

test('3.3.6 (JF, na Serra): Atacado Vem e Atacado São Paulo em Mercado, Atacapet em Pet, Loja do Thor em Utilidades, Zé Delivery em Delivery', () => {
  assert.equal(cat('gastei 300 no atacado vem'), 'mercado');
  assert.equal(cat('gastei 120 no atacado sao paulo'), 'mercado');
  assert.equal(cat('gastei 80 na ataca pet'), 'pet');
  assert.equal(cat('gastei 150 na loja do thor'), 'utilidades');
  assert.equal(cat('pedi 60 no ze delivery'), 'delivery');
});

test("3.3.6: Sam's Club (ou \"Sans Club\") avisa que só compra sócio, com anuidade", () => {
  assert.match(dica("gastei 400 no sam's club"), /só passa no caixa quem é sócio.*anuidade/);
  assert.match(dica('gastei 400 no sans club'), /sócio/);
  assert.equal(cat('gastei 400 no sans club'), 'mercado');
});

test('3.3.7: Americanas e Americanas Express em Compras, com a dica do Cartão Americanas', () => {
  assert.equal(cat('gastei 50 na americanas'), 'compras');
  assert.equal(cat('comprei 40 na americanas express'), 'compras');
  assert.match(dica('comprei 40 na americanas express'), /Na Americanas.*Cartão Americanas/);
});

test('3.3.7: correio e Sedex em Utilidades; "fui no mercado e paguei 35" não leva o "paguei" pra nota', async () => {
  const { conversar } = await import('../js/caos/index.js');
  const { createAccount } = await import('../js/engine.js');
  const d = { expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, accounts: [createAccount({ bank: 'Nubank', balanceCents: 0 })], budgets: {} };
  const now = Date.UTC(2026, 11, 8, 15);
  const a = conversar('fui no correio e paguei 35 no pix', d, { now }).fala.acao;
  assert.deepEqual([a.categoryId, a.note], ['utilidades', 'Correio']);
  assert.equal(conversar('fui no mercado e paguei 35 no pix', d, { now }).fala.acao.note, 'Mercado');
  assert.equal(cat('mandei um sedex de 48'), 'utilidades');
});

test('3.3.7: lotérica sem dizer o quê pergunta (fezinha, conta ou boleto); a resposta fecha a categoria', async () => {
  const { conversar } = await import('../js/caos/index.js');
  const { createAccount } = await import('../js/engine.js');
  const d = { expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, accounts: [createAccount({ bank: 'Nubank', balanceCents: 0 })], budgets: {} };
  const now = Date.UTC(2026, 11, 8, 15);
  const r = conversar('paguei 120 na lotérica no pix', d, { now });
  assert.match(r.fala.texto, /fezinha.*conta ou boleto/);
  const mem = { ...r.memoria, aguardando: r.memoria.aguardando || { ...r.fala.aguardar, em: now } };
  assert.equal(conversar('Boleto', d, { now: now + 1000, memory: mem }).fala.acao.categoryId, 'contas');
  assert.equal(conversar('Fezinha', d, { now: now + 1000, memory: mem }).fala.acao.categoryId, 'lazer');
  // conta paga na lotérica não é fezinha
  const luz = conversar('paguei a conta de luz 180 na loterica no pix', d, { now }).fala;
  assert.equal(luz.acao.categoryId, 'contas');
  assert.doesNotMatch(luz.texto, /fezinha/);
  assert.equal(conversar('joguei 20 na mega no pix', d, { now }).fala.acao.categoryId, 'lazer');
});

test('3.3.8 (JF, print da App Store): Posto Atlântica fala do app Mais Vantagens Atlântica', () => {
  assert.match(dica('abasteci 120 no posto atlantica'), /Mais Vantagens Atlântica/);
  assert.match(dica('abasteci 120 no posto atlantica'), /CPF.*vencem todo mês.*10 centavos.*sorteio/); // 3.3.9 (JF)
  assert.equal(cat('abasteci 120 no posto atlantica'), 'transporte');
  assert.equal(dica('gastei 30 no oceano atlantico'), null);
});

test('3.4.0 (JF): fast food com a dica do app; dica de posto vem com o Frentista', async () => {
  const { assuntoDaDica, assuntoDoTextoDaDica } = await import('../js/caos/economia.js');
  const { conversar } = await import('../js/caos/index.js');
  const { createAccount } = await import('../js/engine.js');
  assert.match(dica('gastei 40 no mequi'), /Meu Méqui/);
  assert.match(dica('gastei 35 no burger king'), /Clube BK/);
  assert.match(dica('gastei 45 no girafas'), /app do Giraffas/);
  for (const t of ['gastei 40 no mequi', 'gastei 35 no bk', 'gastei 45 no girafas', "gastei 30 no bob's"]) assert.equal(cat(t), 'restaurante', t);
  assert.equal(assuntoDaDica('abasteci 100 no ipiranga'), 'combustivel');
  assert.equal(assuntoDaDica('gastei 40 na pague menos'), 'cuidado_saude'); // 3.4.1 (JF): farmácia com o Farmacêutico
  assert.equal(assuntoDaDica('gastei 30 na drogasil'), 'cuidado_saude');
  assert.equal(assuntoDoTextoDaDica(dica('gastei 50 na pacheco')), 'cuidado_saude');
  assert.equal(assuntoDaDica('gastei 300 no assai'), 'plano_economizar');
  assert.equal(assuntoDaDica('gastei 40 no mequi'), 'plano_economizar');
  assert.equal(assuntoDoTextoDaDica(dica('abasteci 120 no posto atlantica')), 'combustivel');
  const d = { expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, accounts: [createAccount({ bank: 'Nubank', balanceCents: 0 })], budgets: {} };
  assert.equal(conversar('abasteci 150 no ipiranga no pix', d, { now: Date.UTC(2026, 11, 8, 15) }).fala.avatar, 'combustivel');
  assert.equal(conversar('gastei 40 na pague menos no pix', d, { now: Date.UTC(2026, 11, 8, 15) }).fala.avatar, 'cuidado_saude');
});

test("3.4.2 (JF, prints da App Store): Bob's Fã, Habib's, KFC, Cacau Show, Giraffas e Keeta", () => {
  assert.match(dica("gastei 30 no bob's"), /Bob's Fã/);
  assert.match(dica('gastei 45 no giraffas'), /aba de cupons/);
  assert.match(dica("gastei 40 no habib's"), /Habibers.*vencem/);
  assert.match(dica('gastei 35 no kfc'), /app do KFC/);
  assert.match(dica('gastei 60 na cacau show'), /Cacau Lovers/);
  assert.match(dica('pedi 50 no keeta'), /boas-vindas/);
  for (const t of ["gastei 40 no habib's", 'gastei 35 no kfc', 'gastei 60 na cacau show']) assert.equal(cat(t), 'restaurante', t);
  assert.equal(cat('pedi 50 no keeta'), 'delivery');
});

test("3.4.3 (JF): Domino's (ou \"Dominus\") com a dica do app e em Restaurante", () => {
  for (const t of ["gastei 70 no domino's", 'gastei 70 no dominos', 'pedi 70 no dominus']) {
    assert.match(dica(t), /app do Domino's/, t);
    assert.equal(cat(t), 'restaurante', t);
  }
  assert.equal(dica('comprei um jogo de domino'), null);
});
