// 2.9.9.9 / C.A.O.S. 3.8.4 (JF, 15/12: "vou lançar hoje, mas foi um gasto do mês passado… parcelado… todo dia tal, até
// finalizar as parcelas, será debitado… já tem que considerar como limite comprometido"). Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dataDoTexto, descricaoDe } from '../js/caos/conversa.js';
import { conversar } from '../js/caos/index.js';
import { parcelasQueFaltam, faturaDoCartao } from '../js/engine.js';

const HOJE = '2026-12-15';

test('a data da compra no texto: dd/mm, mês por nome e "do mês passado"', () => {
  assert.equal(dataDoTexto('gastei 500 em 5x dia 10/11', HOJE), '2026-11-10');
  assert.equal(dataDoTexto('gastei 45 10/11/2025', HOJE), '2025-11-10');
  assert.equal(dataDoTexto('comprei 120 28/12', HOJE), '2025-12-28'); // sem ano e no futuro: do ano passado
  assert.equal(dataDoTexto('comprei dia 5 de novembro', HOJE), '2026-11-05');
  assert.equal(dataDoTexto('gastei dia 10 do mes passado', HOJE), '2026-11-10');
  assert.equal(dataDoTexto('gastei dia 3 do mes retrasado', HOJE), '2026-10-03');
  // o que já funcionava continua
  assert.equal(dataDoTexto('gastei dia 20', HOJE), '2026-11-20');
  assert.equal(dataDoTexto('gastei dia 10', HOJE), '2026-12-10');
  assert.equal(dataDoTexto('ontem', HOJE), '2026-12-14');
});

test('a data não entra no nome do gasto, e "geladeira de 3000 em 10x" não vira "3000"', () => {
  assert.equal(descricaoDe('gastei 80 no mercado 10/11'), 'mercado');
  assert.equal(descricaoDe('comprei uma geladeira de 3000 em 10x'), 'geladeira');
});

const dados = {
  categories: [{ id: 'compras', name: 'Compras' }, { id: 'mercado', name: 'Mercado' }],
  accounts: [{ id: 'c', tipo: 'cartao', bank: 'Loja Teste', limiteCents: 300000, fechamentoDia: 5, vencimentoDia: 12 }, { id: 'b', tipo: 'corrente', bank: 'Banco Teste' }],
  expenses: [], incomes: [], compromissos: [],
};
const conv = t => conversar(t, dados, { today: HOJE, memory: {}, mood: 'suave', rng: () => 0.3, perfil: {}, now: Date.now() });
const acaoDe = r => r.memoria?.aguardando?.acao || r.acao;

test('Chat: parcelado do mês passado sai com a data da compra, sem o "compras este mês"', () => {
  for (const frase of ['gastei 500 numa tv em 5x dia 10 do mes passado', 'comprei uma tv de 500 em 5x no dia 10/11']) {
    const r = conv(frase);
    const a = acaoDe(r);
    assert.equal(a.date, '2026-11-10', frase);
    assert.equal(a.parcelas, 5);
    assert.equal(a.note, 'Tv');
    const texto = String(r.fala?.texto || r.fala);
    assert.match(texto, /data de 10\/11/);
    assert.doesNotMatch(texto, /este m[eê]s/);
  }
});

test('parcelas que faltam e limite comprometido de uma compra antiga', () => {
  const g = { id: 'g', amountCents: 50000, categoryId: 'compras', date: '2026-11-10', accountId: 'c', forma: 'credito', parcelas: 5, limiteModo: 'total' };
  assert.deepEqual(parcelasQueFaltam(g, HOJE), { total: 5, valorParcelaCents: 10000, jaCairam: 2, faltam: 3, faltamCents: 30000, proxima: '2027-01-10', ultima: '2027-03-10' });
  assert.equal(parcelasQueFaltam({ ...g, parcelas: 1 }, HOJE), null);
  // no limite: as parcelas futuras ficam presas (modo "total")
  const cartao = { ...dados.accounts[0], createdAt: new Date('2026-10-01T12:00:00').getTime(), balanceAt: new Date('2026-10-01T12:00:00').getTime() };
  const f = faturaDoCartao(cartao, [g], HOJE);
  assert.equal(f.presoFuturoCents, 30000);
  assert.equal(f.usadoCents, 50000);
});
