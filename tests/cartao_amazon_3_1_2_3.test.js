// 3.1.2.3 (JF, 18/12, compra da panela no Cartão Amazon: SMS "CARTAO AMAZON: COMPRA APROVADA NO CARTAO FINAL…, VALOR DE
// R$ … em 7X, AMAZON BR. LIMITE DISPONIVEL DE R$ …" e "a Amazon tem pontos… pesquisa como funciona"). Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerNotificacao } from '../js/caos/notificacao.js';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const SMS = 'CARTAO AMAZON: COMPRA APROVADA NO CARTAO FINAL 4321 18/12/2026 08:15. VALOR DE R$127,40 em 7X, AMAZON BR. LIMITE DISPONIVEL DE R$312,60';
const amz = { id: 'amz', bank: 'Cartão Amazon', tipo: 'cartao', balanceCents: 0, limiteCents: 100000, balanceAt: 0, fechamentoDia: 5, vencimentoDia: 12 };
const c6 = { id: 'c6', bank: 'C6 Bank', tipo: 'cartao', balanceCents: 0, limiteCents: 200000, balanceAt: 0, fechamentoDia: 5, vencimentoDia: 12 };
const bt = { id: 'bt', bank: 'Banco Teste', tipo: 'corrente', balanceCents: 300000, balanceAt: 0 };
const falar = (t, accounts = [bt, c6, amz]) => conversar(t, { expenses: [], incomes: [], accounts, categories: DEFAULT_CATEGORIES, transferencias: [] },
  { today: '2026-12-18', now: Date.parse('2026-12-18T08:20:00'), mood: 'suave', memory: {}, rng: () => 0.3 }).fala;

test('SMS do Cartão Amazon: loja depois das parcelas, 7x, final e limite que sobrou', () => {
  const n = lerNotificacao(SMS, '2026-12-18');
  assert.equal(n.valorCents, 12740); assert.equal(n.parcelas, 7); assert.equal(n.final, '4321');
  assert.equal(n.loja.nome, 'Amazon'); assert.equal(n.limiteDisponivelCents, 31260);
});

test('no Chat vai pro Cartão Amazon (pelo nome no SMS, com 2 cartões), guarda o final e compara o limite', () => {
  const f = falar(SMS);
  assert.equal(f.acao.accountId, 'amz'); assert.equal(f.acao.parcelas, 7); assert.equal(f.acao.final, '4321');
  assert.equal(f.acao.note, 'Amazon');
  assert.match(f.texto, /sobraram R\$\s312,60/);
  // com o final já guardado em outro cartão, vale o final
  assert.equal(falar(SMS, [bt, { ...c6, finais: ['4321'] }, amz]).acao.accountId, 'c6');
});

test('pontos Amazon, Steam e Epic: glossário com o passo a passo; com valor continua gasto', () => {
  assert.match(falar('pontos amazon').texto, /Usar pontos Amazon/);
  assert.match(falar('como funcionam os pontos da steam?').texto, /não compra jogo/);
  assert.match(falar('recompensas epic').texto, /5% a 20%/);
  assert.match(falar('pontos do cartão').texto, /Pontos e milhas/);
  assert.equal(falar('gastei 50 na amazon').intent, 'registrar_gasto');
  assert.match(falar('gastei 50 na amazon').texto, /na Amazon, antes de fechar/);
});
