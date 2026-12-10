// 2.9.0 (JF, 10/12: "se o seu banco permite a compra de criptomoedas… tem que ler, analisar, mostrar… se está rendendo
// bem… verifica 2 a 3 vezes por dia"): criptomoedas com moeda + quantidade e o valor pela cotação. Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CRIPTOS, LUGARES_CRIPTO, lerQuantidade, quantidadeDoTexto, comCotacoes, turnoCripto, textoQuantidade } from '../js/criptomoedas.js';
import { createInvestimento, atualizarInvestimento, DEFAULT_CATEGORIES } from '../js/engine.js';
import { lerInvestimento } from '../js/caos/investimento.js';
import { entender } from '../js/caos/conversa.js';
import { conversar } from '../js/caos/index.js';

const mercado = { atualizadoEm: '2026-12-10T13:10:00Z', moedas: {}, cripto: { atualizadoEm: '2026-12-10T17:05:00Z', precos: { BTC: { brl: 600000, var24h: 2.5 }, ETH: { brl: 20000, var24h: -1.2 } } } };
const opc = { today: '2026-12-10', now: new Date(2026, 11, 10, 15).getTime() };
const cats = DEFAULT_CATEGORIES.map(c => ({ ...c }));

test('10 moedas e 15 lugares (regra do 0 ou 5), com ids da CoinGecko', () => {
  assert.equal(CRIPTOS.length, 10);
  assert.equal(LUGARES_CRIPTO.length, 15);
  assert.ok(CRIPTOS.every(c => c.gecko && /^[A-Z]{3,4}$/.test(c.simbolo)));
  assert.equal(new Set(CRIPTOS.map(c => c.simbolo)).size, 10);
});

test('quantidade escrita do jeito brasileiro e o "R$ 200 de bitcoin" é dinheiro, não moeda', () => {
  assert.equal(lerQuantidade('0,005'), 0.005);
  assert.equal(lerQuantidade('1.234,5'), 1234.5);
  assert.equal(lerQuantidade('abc'), null);
  assert.deepEqual(quantidadeDoTexto('comprei 0,005 bitcoin'), { moeda: 'BTC', qtd: 0.005 });
  assert.equal(quantidadeDoTexto('comprei R$ 200 de bitcoin'), null);
  assert.equal(quantidadeDoTexto('comprei 100 de bitcoin'), null);
  assert.equal(textoQuantidade(0.005, 'BTC'), '0,005 BTC');
});

test('o valor de hoje é quantidade × cotação; sem cotação fica o anotado; a lista guardada não muda', () => {
  const inv = createInvestimento({ nome: 'Bitcoin', tipo: 'cripto', aplicadoCents: 250000, cripto: { moeda: 'btc', qtd: 0.005 } });
  assert.deepEqual(inv.cripto, { moeda: 'BTC', qtd: 0.005 });
  const [v] = comCotacoes([inv], mercado);
  assert.equal(v.atualCents, 300000);
  assert.equal(v.cotacao.var24h, 2.5);
  assert.equal(inv.atualCents, 250000, 'não muda o original');
  assert.equal(comCotacoes([inv], null)[0].atualCents, 250000);
  const cdb = createInvestimento({ nome: 'CDB', tipo: 'cdb', aplicadoCents: 1000, cripto: { moeda: 'BTC', qtd: 1 } });
  assert.ok(!cdb.cripto, 'só cripto guarda moeda');
  const mais = atualizarInvestimento(inv, { atualCents: 350000, aporteCents: 100000, qtdMais: 0.001 });
  assert.equal(mais.cripto.qtd, 0.006);
});

test('três turnos por dia: 8h, 14h e 20h', () => {
  assert.equal(turnoCripto(7 * 60 + 59), null);
  assert.equal(turnoCripto(8 * 60), 8);
  assert.equal(turnoCripto(19 * 60), 14);
  assert.equal(turnoCripto(23 * 60), 20);
});

test('o C.A.O.S. lê "comprei 0,005 bitcoin na Binance por 2500" e a proposta leva a quantidade', () => {
  const r = lerInvestimento('comprei 0,005 bitcoin na binance por 2500 reais');
  assert.equal(r.tipo, 'cripto');
  assert.equal(r.aplicadoCents, 250000, 'o 0,005 não vira o valor');
  assert.deepEqual(r.cripto, { moeda: 'BTC', qtd: 0.005 });
  assert.equal(r.instituicao, 'Binance');
  assert.equal(lerInvestimento('investi 300 em solana na opera wallet, 3 sol').instituicao, 'Opera Wallet');
  const fala = conversar('comprei 0,005 bitcoin na binance por 2500 reais', { expenses: [], incomes: [], categories: cats, accounts: [] }, opc).fala;
  assert.equal(fala.acao?.tipo, 'criar_investimento');
  assert.deepEqual(fala.acao.inv.cripto, { moeda: 'BTC', qtd: 0.005 });
  assert.match(fala.texto, /0,005 BTC/);
});

test('"como tá minha cripto?" mostra valor, 24h e o resultado desde a compra, sem dizer compra nem vende', () => {
  assert.equal(entender('como tá minha cripto?', { categories: cats }).intent, 'cripto');
  assert.equal(entender('meu bitcoin subiu?', { categories: cats }).intent, 'cripto');
  assert.equal(entender('como está o ethereum?', { categories: cats }).intent, 'cripto');
  assert.notEqual(entender('como tá o sol hoje?', { categories: cats }).intent, 'cripto');
  assert.notEqual(entender('meu sol', { categories: cats }).intent, 'cripto', '"meu sol" é carinho, não moeda');
  const inv = createInvestimento({ nome: 'Bitcoin · Binance', tipo: 'cripto', instituicao: 'Binance', aplicadoCents: 250000, cripto: { moeda: 'BTC', qtd: 0.005 } });
  const dados = { expenses: [], incomes: [], categories: cats, accounts: [], mercado, investimentos: comCotacoes([inv], mercado) };
  const t = conversar('como tá minha cripto?', dados, opc).fala.texto;
  assert.match(t, /0,005 BTC \(Binance\): vale R\$\s?3\.000,00 hoje, \+2,5% em 24h/);
  assert.match(t, /\+R\$\s?500,00 \(\+20%\)/);
  assert.match(t, /não digo compra nem vende/);
  assert.doesNotMatch(t, /\b(compre|venda agora|vale a pena comprar)\b/i);
  const eth = conversar('como está o ethereum?', { ...dados, investimentos: [] }, opc).fala.texto;
  assert.match(eth, /Ethereum: R\$\s?20\.000,00 \(−1,2% em 24h\)/);
  const nada = conversar('como tá minha cripto?', { ...dados, investimentos: [] }, opc).fala.texto;
  assert.match(nada, /ainda não anotou nenhuma cripto/);
});
