// 2.9.9.1 (JF, 11/12, prints do Mercado Pago e do Mercado Livre): estorno/reembolso e cofrinho no print.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accountBalance, compraDoEstorno, faturaDoCartao, marcarEstorno, retrospectivaDoMes, tirarEstorno, validarBackup, valorProprio } from '../js/engine.js';
import { cofrinhoDaLeitura, estornosDaLeitura, propostasDeCofrinho, propostasDeEstorno } from '../js/caos/estornos.js';
import { limparCofrinho, limparEstornos } from '../servidor/worker.js';

// dados inventados
const conta = { id: 'c1', bank: 'Banco Azul', balanceCents: 50000, balanceAt: new Date(2026, 11, 1).getTime() };
const compra = { id: 'g1', amountCents: 150000, date: '2026-12-05', month: '2026-12', categoryId: 'outros', accountId: 'c1', note: 'Fone sem fio', createdAt: 1 };

test('estorno: sai do gasto, volta pra conta e aparece na retrospectiva', () => {
  const r = marcarEstorno(compra, 150000, '2026-12-11');
  assert.equal(valorProprio(r), 0);
  assert.equal(accountBalance(conta, [compra], [], []), 50000 - 150000);
  assert.equal(accountBalance(conta, [r], [], []), 50000);
  assert.deepEqual(retrospectivaDoMes({ expenses: [r] }, '2026-12').estornos, { cents: 150000, qtd: 1 });
  assert.equal(valorProprio(marcarEstorno(compra, 50000, '2026-12-11')), 100000); // estorno de parte
  assert.throws(() => marcarEstorno(compra, 200000, '2026-12-11'));
  assert.equal(tirarEstorno(r).estorno, undefined);
});

test('estorno no cartão vira crédito na fatura', () => {
  const cartao = { id: 'k1', tipo: 'cartao', bank: 'Banco Azul', limiteCents: 300000, fechamentoDia: 20, vencimentoDia: 28, balanceAt: new Date(2026, 10, 1).getTime() };
  const g = { ...compra, accountId: 'k1' };
  assert.equal(faturaDoCartao(cartao, [g], '2026-12-12').abertaCents, 150000);
  assert.equal(faturaDoCartao(cartao, [marcarEstorno(g, 150000, '2026-12-11')], '2026-12-12').abertaCents, 0);
});

test('acha a compra do estorno pelo valor e pelo nome', () => {
  const outra = { ...compra, id: 'g2', note: 'Mercado', date: '2026-12-06' };
  assert.equal(compraDoEstorno([outra, compra], { valorCents: 150000, data: '2026-12-11', descricao: 'Fone sem fio X' }).id, 'g1');
  assert.equal(compraDoEstorno([compra], { valorCents: 99, data: '2026-12-11' }), null);
});

test('backup aceita a marca de estorno e recusa estorno maior que a compra', () => {
  const base = { app: 'carteira-jf', categories: [{ id: 'outros', name: 'Outros', emoji: '📦' }], incomes: [] };
  const certo = validarBackup({ ...base, expenses: [marcarEstorno({ ...compra, accountId: null }, 150000, '2026-12-11')] });
  assert.ok(certo.ok, certo.erros.join(' '));
  assert.equal(certo.dados.expenses[0].estorno.valorCents, 150000);
  const ruim = validarBackup({ ...base, expenses: [{ ...compra, accountId: null, estorno: { valorCents: 999999, data: '2026-12-11' } }] });
  assert.equal(ruim.ok, false);
});

test('proposta de estorno: com a compra anotada marca; sem ela explica', () => {
  const leit = [{ estornos: [{ descricao: 'Fone sem fio', valor_centavos: 150000, data: '2026-12-11' }] }];
  const [p] = propostasDeEstorno(estornosDaLeitura(leit), { expenses: [compra] });
  assert.equal(p.acao.tipo, 'estornar');
  assert.equal(p.acao.expenseId, 'g1');
  const [q] = propostasDeEstorno(estornosDaLeitura(leit), { expenses: [] });
  assert.equal(q.acao, undefined);
  assert.match(q.texto, /não é renda/);
});

test('proposta de cofrinho: transferência, e a programada agenda a próxima', () => {
  const leit = [{ banco: 'Banco Azul', cofrinho: [{ descricao: 'Cofrinho Viagem', valor_centavos: 10000, data: '2026-12-10', sentido: 'ida', programada: true }] }];
  const [p] = propostasDeCofrinho(cofrinhoDaLeitura(leit), { accounts: [conta], transferencias: [] });
  assert.equal(p.acao.tipo, 'cofrinho_mov');
  assert.equal(p.acao.deId, 'c1');
  assert.equal(p.acao.paraId, null); // ainda não tem cofrinho: a tela cria
  assert.equal(p.acao.programada, true);
  assert.match(p.texto, /não é gasto/);
  const cofre = { id: 'cf', bank: 'Banco Azul', subtipo: 'cofrinho', balanceCents: 0 };
  const [q] = propostasDeCofrinho(cofrinhoDaLeitura(leit), { accounts: [conta, cofre], transferencias: [{ deId: 'c1', paraId: 'cf', amountCents: 10000, date: '2026-12-10' }] });
  assert.equal(q.acao, undefined); // já anotado
});

test('servidor limpa estornos e cofrinho', () => {
  assert.deepEqual(limparEstornos([{ descricao: 'x', valor_centavos: 100, data: '2026-12-11' }, { valor_centavos: -1, data: '2026-12-11' }]), [{ descricao: 'x', valor_centavos: 100, data: '2026-12-11' }]);
  assert.equal(limparCofrinho([{ descricao: 'c', valor_centavos: 100, data: '2026-12-10', sentido: 'ida', programada: true }])[0].programada, true);
});

// 2.9.9.2 (JF, 11/12, documento do Mercado Pago): termos novos, "cashback tem limite?" e o Meli+ entendido com o "+"
test('2.9.9.2: Mercado Pago no glossário e na conta do Meli+', async () => {
  const { entender } = await import('../js/caos/conversa.js');
  for (const f of ['o que é reserva por gasto?', 'o que é rendimento preso?', 'o que é taxa promocional?', 'me explica pagar com o cofrinho', 'cashback tem limite?']) {
    assert.equal(entender(f).intent, 'glossario', f);
  }
  assert.equal(entender('cashback tem limite?').termo.termo, 'Teto do cashback');
  assert.equal(entender('meli+ vale a pena?').intent, 'dica_clube');
  assert.notEqual(entender('meli dolar vale a pena?').intent, 'dica_clube');
  const { textoClubeDoApp, redeDoTexto } = await import('../js/caos/economia.js');
  const txt = textoClubeDoApp(redeDoTexto('meli+'), { vezes: 2, totalCents: 12185 });
  assert.match(txt, /até R\$ 3,66/);
  assert.match(textoClubeDoApp(redeDoTexto('meli+'), { vezes: 9, totalCents: 90000 }), /até R\$ 15,00/); // teto de R$ 15 por mês
});

// 2.9.9.3 (JF, 12/12, documentos do C6 e do Inter): termos de câmbio e fundo; "vet" é palavra inteira
test('2.9.9.3: C6 e Inter no glossário, sem roubar o veterinário', async () => {
  const { entender } = await import('../js/caos/conversa.js');
  const casos = { 'o que é vet?': 'VET (câmbio)', 'o que é spread?': 'Spread do câmbio', 'o que é d+0?': 'D+0 (cotização e resgate)', 'o que é come-cotas?': 'Come-cotas', 'como funciona o extrato de carbono?': 'Extrato de carbono', 'o que é poupança mais limite?': 'Limite garantido' };
  for (const [f, termo] of Object.entries(casos)) assert.equal(entender(f).termo?.termo, termo, f);
  assert.notEqual(entender('o que é o veterinário?').termo?.termo, 'VET (câmbio)');
  assert.equal(entender('gastei 120 no veterinario').intent, 'registrar_gasto');
});
