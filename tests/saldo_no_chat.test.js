// 3.3.1 (JF, 08/12: "meu saldo no banco X é Y, anota pra mim; não é lançamento nem entrada, é literal saldo")
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar, memoriaInicial } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES, createAccount } from '../js/engine.js';

const nu = createAccount({ bank: 'nubank', balanceCents: 50000 });
const inter = createAccount({ bank: 'inter', balanceCents: 20000 });
const dados = { expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, accounts: [nu, inter], budgets: {} };
const fala = f => conversar(f, dados, { today: '2026-12-08', memory: memoriaInicial(), mood: 'normal', rng: () => 0.5 }).fala;

test('"meu saldo no X é Y" propõe acertar o saldo daquela conta', () => {
  const f = fala('olha cara, meu saldo no banco inter é 1.234,56, anota pra mim por favor');
  assert.equal(f.intent, 'atualizar_saldo');
  assert.deepEqual({ tipo: f.acao.tipo, accountId: f.acao.accountId, valorCents: f.acao.valorCents }, { tipo: 'atualizar_saldo', accountId: inter.id, valorCents: 123456 });
  assert.match(f.texto, /tem R\$\s1\.034,56 a mais/);
  assert.match(f.texto, /não vira gasto nem entrada/);
});

test('sem dizer o banco (com mais de uma conta) pergunta qual', () => {
  const f = fala('meu saldo é 400');
  assert.equal(f.intent, 'atualizar_saldo');
  assert.equal(f.acao ?? null, null);
  assert.match(f.texto, /De qual conta\?/);
});

test('pergunta de saldo, gasto e entrada seguem iguais', () => {
  assert.equal(fala('qual meu saldo?').intent, 'saldo');
  assert.equal(fala('gastei 30 no mercado').intent, 'registrar_gasto');
  assert.equal(fala('já tinha 230 no nubank').intent, 'saldo_partida');
});
