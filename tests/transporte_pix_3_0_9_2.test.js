// 3.0.9.2 (JF, 17/12): cartões de ônibus, metrô, trem e barca do Brasil (recarga e passagem certinhas), glossário do
// transporte e o Pix pra pessoa que pergunta "foi com o quê?". Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES, BANKS, createAccount } from '../js/engine.js';
import { GLOSSARIO } from '../js/caos/glossario.js';

const banco = { id: 'c1', bank: 'Banco Teste', tipo: 'corrente', subtipo: 'corrente', balanceCents: 300000, balanceAt: 0 };
const nu = { id: 'nu', bank: 'Nubank', tipo: 'cartao', balanceCents: 0, limiteCents: 100000, balanceAt: 0, fechamento: 5, vencimento: 12 };
const conta = (bank, id) => ({ ...createAccount({ bank, balanceCents: 0 }, { id }), balanceAt: 0 });
const gv = conta('Cartão GV (GVBus)', 'gv'); const jae = conta('Jaé (Rio)', 'jae'); const rio = conta('Riocard Mais', 'rio');
const base = (accounts, expenses = []) => ({ expenses, incomes: [], accounts, categories: DEFAULT_CATEGORIES, compromissos: [], transferencias: [], planos: [], metas: [] });
const falar = (t, accounts, { memory = {}, expenses = [] } = {}) => conversar(t, base(accounts, expenses), { today: '2026-12-17', now: Date.parse('2026-12-17T12:00:00'), mood: 'suave', memory, rng: () => 0.3 });

test('cartões de transporte novos na lista (e a quantidade termina em 0 ou 5)', () => {
  for (const n of ['Cartão Transporte (Curitiba)', 'Passe Rápido (Florianópolis)', 'Bilhete Único (Fortaleza)', 'SitPass (Goiânia)', 'Cartão BOM (SP)']) assert.ok(BANKS.includes(n), n);
  assert.equal(BANKS.length % 5, 0);
});

test('recarga pelo nome do cartão vira gasto que sobe o saldo do cartão', () => {
  for (const [t, accs, cred, de] of [['coloquei 40 no cartão gv no crédito do nubank', [banco, nu, gv], 'gv', 'nu'], ['coloquei 50 no jaé', [banco, jae, rio], 'jae', 'c1']]) {
    const a = falar(t, accs).fala.acao;
    assert.equal(a?.creditaId, cred, t);
    if (de) assert.equal(a.accountId, de, t);
  }
});

test('passagem: nota é o meio (Metrô, Trem, Aquaviário), não o nome do cartão', () => {
  const casos = [['peguei o metrô 7,90 no jaé', [banco, nu, jae, rio], 'jae', /Metr/], ['peguei o trem 7,60 no riocard', [banco, nu, jae, rio], 'rio', /Trem/],
    ['peguei o aquaviário 5,50', [banco, nu, gv], 'gv', /Aquavi/], ['paguei a passagem 5,50', [banco, nu, gv], 'gv', /Passagem/]];
  for (const [t, accs, id, nota] of casos) {
    const a = falar(t, accs).fala.acao;
    assert.equal(a?.accountId, id, t); assert.equal(a.categoryId, 'transporte', t); assert.match(a.note, nota, t);
  }
});

test('"quanto tenho no cartão do ônibus?" fala do cartão de transporte e conta as passagens', () => {
  const passagem = { id: 'p1', amountCents: 550, categoryId: 'transporte', date: '2026-12-16', accountId: 'gv', prePago: true, note: 'Ônibus' };
  const recarga = { id: 'r1', amountCents: 4000, categoryId: 'transporte', date: '2026-12-15', accountId: 'c1', creditaId: 'gv', note: 'Recarga' };
  const f = falar('quanto tenho no cartão do ônibus?', [banco, nu, gv], { expenses: [recarga, passagem] }).fala.texto;
  assert.match(f, /passagens? de R\$\s?5,50/);
  assert.doesNotMatch(f, /limite/i);
  // e o limite do cartão de crédito continua respondendo do crédito
  assert.doesNotMatch(falar('quanto tenho de limite no cartão?', [banco, nu, gv]).fala.texto, /passagens/);
});

test('glossário: 5 termos de transporte e "onde recarrego?" explica a recarga', () => {
  for (const n of ['Cartão de transporte', 'Recarga do cartão de transporte', 'Integração tarifária', 'Passe escolar e gratuidade', 'Aproximação no transporte']) assert.ok(GLOSSARIO.some(g => g.termo === n), n);
  for (const t of ['onde recarrego o cartão do ônibus?', 'como recarrega o bilhete único?']) assert.match(falar(t, []).fala.texto, /^Recarga do cartão de transporte/, t);
  // com valor é recarga de verdade, não explicação
  assert.equal(falar('recarreguei 50 no cartão gv', [banco, gv]).fala.acao?.creditaId, 'gv');
});

test('Pix pra pessoa pergunta "foi com o quê?" e a resposta vira categoria com o nome na nota', () => {
  const contas = [{ id: 'b', bank: 'Banco Teste', tipo: 'corrente', balanceCents: 100000, balanceAt: 0 }];
  const r1 = falar('paguei 25 no pix pro joão', contas);
  assert.ok(!r1.fala.acao); assert.match(r1.fala.texto, /foi com o quê/);
  const a = falar('séries', contas, { memory: r1.memoria }).fala.acao;
  assert.equal(a.categoryId, 'streaming'); assert.equal(a.forma, 'pix'); assert.match(a.note, /^Joao · /);
  // notificação de Pix pra pessoa também pergunta; Pular anota como estava
  const n1 = falar('Pix enviado! Você enviou R$ 30,00 para Maria Souza.', contas);
  assert.ok(!n1.fala.acao); assert.match(n1.fala.texto, /foi com o quê/);
  assert.equal(falar('Pular', contas, { memory: n1.memoria }).fala.acao.categoryId, 'outros');
  // o que já diz o que foi não pergunta
  assert.equal(falar('pix de 50 pro mercado', contas).fala.acao.categoryId, 'mercado');
  assert.ok(falar('gastei 100 em maconha no pix', contas).fala.acao);
  // "mandei um pix de 20 pra minha mãe" é gasto (pergunta com o quê), não transferência; entre contas suas continua transferência
  assert.match(falar('mandei um pix de 20 pra minha mãe', contas).fala.texto, /foi com o quê/);
  const duas = [...contas, { id: 'n2', bank: 'Nubank', tipo: 'corrente', balanceCents: 0, balanceAt: 0 }];
  assert.equal(falar('mandei um pix de 100 do banco teste pro nubank', duas).fala.acao?.tipo, 'transferir');
  // número sozinho não vira descrição
  assert.doesNotMatch(falar('fiz um pix de 30', contas).fala.texto, /\(30\)/);
  // gasto novo com a pergunta aberta vale por si
  assert.equal(falar('gastei 100 em lanche no pix', contas, { memory: r1.memoria }).fala.acao?.amountCents, 10000);
});

test('cofrinho e cashback banco por banco (sempre mandando conferir no app)', async () => {
  const { BANCOS_INFO, infoDoBanco } = await import('../js/caos/bancos_info.js');
  assert.equal(Object.keys(BANCOS_INFO).length % 5, 0);
  assert.equal(infoDoBanco('Nubank (conta de menor)').banco, 'Nubank');
  for (const [t, re] of [['quanto rende o cofrinho do nubank?', /Caixinha.*confira no app/s], ['o picpay tem cashback?', /PicPay.*app/], ['o inter tem porquinho?', /Meu Porquinho/], ['qual banco tem cofrinho?', /PicPay.*Mercado Pago|Mercado Pago.*PicPay/s]]) {
    const f = falar(t, []).fala;
    assert.equal(f.intent?.intent ?? f.intent, 'banco_cofrinho', t); assert.match(f.texto, re, t);
  }
  // quem já tem o cofrinho com a taxa continua no cálculo dele; "o que é cofrinho?" continua no glossário
  const cof = { id: 'cf', bank: 'Nubank', tipo: 'corrente', subtipo: 'cofrinho', balanceCents: 100000, balanceAt: 0, rendeCdiPct: 100 };
  assert.notEqual(falar('quanto rende o cofrinho do nubank?', [cof]).fala.intent, 'banco_cofrinho');
  assert.match(falar('o que é cofrinho?', []).fala.texto, /^Cofrinho e caixinha/);
});

test('saldos: a lista pra conferir/copiar e o Chat leva até ela', async () => {
  const { listaDeSaldos, textoDosSaldos } = await import('../js/engine.js');
  const contas = [{ id: 'a', bank: 'Banco Teste', tipo: 'corrente', balanceCents: 300000, balanceAt: 0 }, { id: 'w', bank: 'Wise', tipo: 'corrente', moeda: 'USD', balanceCents: 1000, balanceAt: 0 }, nu];
  const l = listaDeSaldos({ accounts: contas });
  assert.deepEqual(l.map(x => x.id), ['a', 'w']); // cartão fica de fora; reais primeiro
  assert.match(textoDosSaldos(l, '2026-12-17'), /17\/12\/2026[\s\S]*Banco Teste: R\$\s3\.000,00[\s\S]*Total em reais: R\$\s3\.000,00/);
  for (const t of ['quero exportar meus saldos', 'preciso refazer meus saldos', 'atualizar todos os saldos']) {
    const f = falar(t, contas).fala;
    assert.match(f.texto, /Conferir todos os saldos/, t);
  }
  // os vizinhos continuam onde estavam
  assert.match(falar('qual meu saldo?', contas).fala.texto, /Saldo estimado total/);
  assert.match(falar('atualiza o saldo do banco teste pra 45', contas).fala.texto, /não vira gasto/);
  assert.match(falar('como exporto meus dados?', contas).fala.texto, /Exportar backup/);
});
