// 2.8.6 (JF, 09/12: "o usuário não tem isso criado, mas está mandando um print dele, então eu vou criar e já anotar.
// Vale até pra cartões… o cartão da Lecard com saldo"). Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nomeDoBanco, propostaDeSaldos, propostaDosPontos } from '../js/caos/saldo_foto.js';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES, createAccount, createCartao, ehContaBeneficio } from '../js/engine.js';
import { limparCartao, limparPontos } from '../servidor/worker.js';

const inter = createAccount({ bank: 'Inter', balanceCents: 10000 });

test('nome do banco no jeito da lista do app', () => {
  assert.equal(nomeDoBanco('LECARD'), 'LeCard');
  assert.equal(nomeDoBanco('Pluxee'), 'Sodexo (Pluxee)');
  assert.equal(nomeDoBanco('mercado pago'), 'Mercado Pago');
  assert.equal(nomeDoBanco(''), '');
});

test('saldo do LeCard sem conta: cria a conta de benefício com o saldo (não joga na conta do Inter)', () => {
  const p = propostaDeSaldos([{ rotulo: 'Saldo disponível', valorCents: 31250 }], { accounts: [inter], bancoLido: 'LECARD' });
  assert.deepEqual(p.acao, { tipo: 'atualizar_saldo', itens: [{ criar: { bank: 'LeCard', subtipo: 'corrente' }, valorCents: 31250 }] });
  assert.match(p.texto, /LeCard ainda não está nas suas contas/);
  assert.ok(ehContaBeneficio(createAccount({ bank: 'LeCard', balanceCents: 31250 }))); // vira vale de benefício
});

test('banco escrito diferente ("Banco Inter") não cria conta repetida', () => {
  const p = propostaDeSaldos([{ rotulo: 'Saldo', valorCents: 5000 }], { accounts: [inter], bancoLido: 'Banco Inter' });
  assert.deepEqual(p.acao, { tipo: 'atualizar_saldo', accountId: inter.id, valorCents: 5000 });
});

test('pontos lidos no print: C6 Átomos e Meli Dólar viram a proposta de guardar', () => {
  const a = propostaDosPontos({ programa: 'c6_atomos', quantidade: 791.42 }, '2026-12-10');
  assert.deepEqual(a.acao, { tipo: 'guardar_pontos', programa: 'c6_atomos', nome: 'C6 Átomos', em: 'no', pontos: 791.42, data: '2026-12-10' });
  const m = propostaDosPontos({ programa: 'meli_dolar', quantidade: 25.11 }, '2026-12-10');
  assert.equal(m.acao.emReais, true);
  assert.match(m.texto, /R\$\s25,11/);
  assert.equal(propostaDosPontos({ programa: '', quantidade: 0 }, '2026-12-10'), null);
});

test('servidor: limpa pontos e os dias do cartão', () => {
  assert.deepEqual(limparPontos({ programa: 'c6_atomos', quantidade: 791.424 }), { programa: 'c6_atomos', quantidade: 791.42 });
  assert.equal(limparPontos({ programa: 'outro', quantidade: 5 }), null);
  const c = limparCartao({ limite_total_centavos: 0, limite_usado_centavos: 0, limite_disponivel_centavos: 54863, fatura_atual_centavos: 11147, fechamento_dia: 3, vencimento_dia: 40 });
  assert.equal(c.fechamento_dia, 3);
  assert.equal(c.vencimento_dia, 0);
});

test('cartão criado sem vencimento: "dia 15" acerta o vencimento (e o fechamento 7 dias antes)', () => {
  const c6 = createCartao({ bank: 'C6 Bank', limiteCents: 66010, fechamentoDia: 3, vencimentoDia: 10 });
  const dados = { accounts: [c6], expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, transferencias: [], compromissos: [] };
  const now = Date.parse('2026-12-10T20:00:00');
  const memory = { aguardando: { tipo: 'venc_cartao', accountId: c6.id, nome: 'C6 Bank', fechLido: false, em: now - 60_000 } };
  const r = conversar('dia 15', dados, { today: '2026-12-10', memory, mood: 'suave', rng: () => 0.3, now, perfil: {} });
  const acao = r.fala?.acao || r.acao;
  assert.deepEqual(acao, { tipo: 'dias_cartao', accountId: c6.id, vencimentoDia: 15, fechamentoDia: 8 });
});
