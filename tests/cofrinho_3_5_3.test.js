// 3.5.3 (JF, 08/12): cofrinho criado sem rendimento fica com lembrete; "meu cofrinho rende 100% do CDI" guarda o
// rendimento; "meu cofrinho tem 150" acerta o saldo (não é gasto nem entrada). Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { analyze, createAccount, DEFAULT_CATEGORIES } from '../js/engine.js';

const mp = createAccount({ bank: 'Mercado Pago', balanceCents: 4000 });
const cof = createAccount({ bank: 'Mercado Pago', nickname: 'Cofrinho', subtipo: 'cofrinho', balanceCents: 1000 });
const dados = { accounts: [mp, cof], expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, transferencias: [], perfil: {}, mercado: null };
const fala = t => conversar(t, dados, { today: '2026-12-08', memory: {}, mood: 'suave', rng: () => 0.3 });

test('cofrinho sem rendimento vira lembrete; com rendimento, some', () => {
  const a = analyze({ expenses: [], categories: DEFAULT_CATEGORIES, accounts: [mp, cof] }, '2026-12-08').filter(x => x.type === 'cofrinho_sem_rende');
  assert.equal(a.length, 1); assert.equal(a[0].accountId, cof.id);
  assert.equal(analyze({ expenses: [], categories: DEFAULT_CATEGORIES, accounts: [mp, { ...cof, rendeCdiPct: 100 }] }, '2026-12-08').some(x => x.type === 'cofrinho_sem_rende'), false);
});

test('"meu cofrinho do Mercado Pago rende 100% do CDI" propõe guardar; pergunta continua sendo pergunta', () => {
  const r = fala('meu cofrinho do mercado pago rende 100% do cdi');
  const acao = r.acao || r.fala?.acao;
  assert.deepEqual({ tipo: acao.tipo, accountId: acao.accountId, pct: acao.pct }, { tipo: 'definir_cdi', accountId: cof.id, pct: 100 });
  const q = fala('quanto rende 5000 a 100% do cdi?');
  assert.equal(q.acao || q.fala?.acao || null, null);
});

test('"meu cofrinho tem 150 reais" acerta o saldo do cofrinho', () => {
  const r = fala('meu cofrinho tem 150 reais');
  const acao = r.acao || r.fala?.acao;
  assert.equal(acao.tipo, 'atualizar_saldo'); assert.equal(acao.accountId, cof.id); assert.equal(acao.valorCents, 15000);
  assert.match(r.fala?.texto || r.fala, /não vira gasto nem entrada/);
});
