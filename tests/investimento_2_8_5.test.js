// 2.8.5 (JF, 09/12: "comecei a investir, tá aqui o investimento que eu fiz… anotar certinho no banco, qual é o
// rendimento, anuidade, tudo isso"). Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lerInvestimento, descreverInvestimento, rendeMesEstimado, ehInvestimentoFeito } from '../js/caos/investimento.js';
import { conversar } from '../js/caos/index.js';
import { BANKS, createAccount, createInvestimento, DEFAULT_CATEGORIES } from '../js/engine.js';
import { limparInvestimento } from '../servidor/worker.js';

const nu = createAccount({ bank: 'Nubank', balanceCents: 300000 });
const op = { accounts: [nu], bancos: BANKS, today: '2026-12-09' };

test('CDB do Nubank: valor, banco (conta), % do CDI, vencimento e liquidez', () => {
  const r = lerInvestimento('comecei a investir: apliquei 1000 num CDB do Nubank a 110% do CDI, vence em 2028, liquidez diária', op);
  assert.equal(r.tipo, 'cdb'); assert.equal(r.aplicadoCents, 100000); assert.equal(r.accountId, nu.id);
  assert.deepEqual([r.rent.indexador, r.rent.pct, r.vencimento, r.liquidez], ['cdi', 110, '2028', 'diaria']);
});

test('LCA isenta, Tesouro IPCA+, prefixado com prazo e fundo com taxa de administração', () => {
  const lca = lerInvestimento('comprei 500 de LCA no C6 que rende 95% do CDI, vencimento 10/12/2027, só no vencimento', op);
  assert.equal(lca.isentoIR, true); assert.equal(lca.vencimento, '2027-12-10'); assert.equal(lca.liquidez, 'vencimento');
  const t = lerInvestimento('investi 2 mil no tesouro ipca+ 2035 a ipca + 6,5% pela xp', op);
  assert.deepEqual([t.tipo, t.aplicadoCents, t.rent.indexador, t.rent.taxaAa, t.vencimento, t.instituicao], ['tesouro', 200000, 'ipca', 6.5, '2035', 'XP']);
  const p = lerInvestimento('fiz um investimento de R$ 1.500,00 em CDB prefixado 13,5% ao ano no Inter por 2 anos', op);
  assert.deepEqual([p.aplicadoCents, p.rent.indexador, p.rent.taxaAa, p.vencimento], [150000, 'pre', 13.5, '2028-12-09']);
  const f = lerInvestimento('apliquei 300 num fundo DI no Itaú com taxa de administração de 1%', op);
  assert.equal(f.tipo, 'fundo'); assert.equal(f.taxaAdmAa, 1); assert.equal(f.rent, null);
  assert.match(descreverInvestimento(f).join(' '), /taxa de 1% ao ano/);
});

test('pergunta não é investimento feito; gasto também não', () => {
  assert.equal(ehInvestimentoFeito('como investir em cdb?'), false);
  assert.equal(ehInvestimentoFeito('gastei 50 no mercado'), false);
  assert.equal(ehInvestimentoFeito('quanto rende 1000 a 110% do cdi?'), false);
});

test('no Chat vira proposta criar_investimento com o rendimento do mês; o motor guarda os detalhes', () => {
  const dados = { accounts: [nu], expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, transferencias: [], mercado: null, perfil: { cdiAnualPct: 15, cdiEm: 1 } };
  const r = conversar('apliquei 1000 num CDB do Nubank a 100% do CDI', dados, { today: '2026-12-09', memory: {}, mood: 'suave', rng: () => 0.3 });
  const a = r.fala.acao;
  assert.equal(a.tipo, 'criar_investimento'); assert.equal(a.inv.aplicadoCents, 100000);
  assert.match(r.fala.texto, /por mês/);
  const inv = createInvestimento(a.inv);
  assert.equal(inv.accountId, nu.id); assert.equal(inv.rent.pct, 100);
  assert.equal(rendeMesEstimado(inv, { cdiAa: 15 }), Math.round(100000 * (Math.pow(1.15, 1 / 12) - 1)));
});

test('servidor: o investimento lido no print é limpo (sem valor = nada)', () => {
  assert.equal(limparInvestimento({ valor_centavos: 0 }), null);
  const v = limparInvestimento({ produto: 'CDB<b>', instituicao: 'Inter', valor_centavos: 50000, rentabilidade: '110% do CDI', vencimento: '2028-01-03', liquidez: 'diária', taxa: '' });
  assert.equal(v.produto, 'CDBb'); assert.equal(v.valor_centavos, 50000);
});
