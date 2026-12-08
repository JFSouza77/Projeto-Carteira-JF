// 2.8.4.6 (JF, 08/12): "guardei 50 no cofrinho" é transferência (conta → cofrinho), não gasto nem meta; "tirei 30 do
// cofrinho" é a volta; "paguei com o cofrinho" é gasto que sai do cofrinho, sem perguntar crédito/débito; e o cofrinho
// não aparece nas perguntas de pagamento comuns. Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { createAccount, DEFAULT_CATEGORIES } from '../js/engine.js';

const mp = createAccount({ bank: 'Mercado Pago', balanceCents: 4000 });
const cof = createAccount({ bank: 'Mercado Pago', nickname: 'Cofrinho', subtipo: 'cofrinho', balanceCents: 1000 });
const bb = createAccount({ bank: 'Banco Teste', balanceCents: 9000 });
const dados = { accounts: [mp, cof, bb], expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, transferencias: [], perfil: {}, mercado: null };
const fala = t => { const r = conversar(t, dados, { today: '2026-12-08', memory: {}, mood: 'suave', rng: () => 0.3 }); return { acao: r.acao || r.fala?.acao || null, texto: r.fala?.texto || r.fala, sug: r.fala?.sugestoes || r.sugestoes || [] }; };

test('guardar no cofrinho: sai da conta do mesmo banco e vai pro cofrinho', () => {
  const { acao, texto } = fala('guardei 50 no cofrinho');
  assert.deepEqual({ t: acao.tipo, de: acao.deId, para: acao.paraId, v: acao.amountCents }, { t: 'transferir', de: mp.id, para: cof.id, v: 5000 });
  assert.match(texto, /Não é gasto/);
});

test('guardar citando a conta de onde saiu, e tirar do cofrinho pra outra conta', () => {
  const g = fala('guardei 20 do banco teste no cofrinho').acao;
  assert.equal(g.deId, bb.id); assert.equal(g.paraId, cof.id);
  const t = fala('tirei 30 do cofrinho pro banco teste').acao;
  assert.deepEqual({ de: t.deId, para: t.paraId, v: t.amountCents }, { de: cof.id, para: bb.id, v: 3000 });
});

test('pagar com o cofrinho: gasto no cofrinho, sem perguntar como pagou', () => {
  const { acao, texto } = fala('paguei 30 no mercado com o cofrinho');
  assert.equal(acao.tipo, 'registrar_gasto'); assert.equal(acao.accountId, cof.id); assert.equal(acao.forma, 'debito');
  assert.doesNotMatch(acao.note || '', /cofrinho/i);
  assert.match(texto, /Sai do saldo do .*Cofrinho/);
});

test('gasto comum no débito não oferece o cofrinho como banco', () => {
  const { sug } = fala('gastei 25 na padaria no debito');
  assert.ok(!sug.some(s => /cofrinho/i.test(s)), JSON.stringify(sug));
});
