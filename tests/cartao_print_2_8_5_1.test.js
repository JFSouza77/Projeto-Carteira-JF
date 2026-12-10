// 2.8.5.1 (JF, 09/12, print do cartão PicPay: "falta ele aprender a ler o saldo do cartão, limite, e fazer essa adição
// pra nós"). Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { numerosDoCartao, propostaDoCartao } from '../js/caos/cartao_print.js';
import { ajustarCartao, createCartao, faturaDoCartao } from '../js/engine.js';
import { limparCartao } from '../servidor/worker.js';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const pic = createCartao({ bank: 'PicPay', nickname: 'Compras Online', limiteCents: 53600, fechamentoDia: 5, vencimentoDia: 12 });
const nu = createCartao({ bank: 'Nubank', limiteCents: 100000, fechamentoDia: 5, vencimentoDia: 12 });

test('números do print: completa o que falta (o servidor manda 0 no que não aparece)', () => {
  assert.deepEqual(numerosDoCartao({ limite_total_centavos: 53600, limite_usado_centavos: 0, limite_disponivel_centavos: 38900 }), { totalCents: 53600, usadoCents: 14700, disponivelCents: 38900, faturaCents: null });
  assert.equal(numerosDoCartao({ limite_usado_centavos: 14700, limite_disponivel_centavos: 38900 }).totalCents, 53600);
  assert.equal(numerosDoCartao({ limite_total_centavos: 53600 }), null);
  assert.equal(numerosDoCartao({ limite_total_centavos: 53600, limite_disponivel_centavos: 53600 }).usadoCents, 0);
});

test('print do PicPay acha o cartão PicPay e propõe acertar o usado; o Confirmar deixa o cartão com 147 usado', () => {
  const p = propostaDoCartao({ banco: 'PicPay', limite_total_centavos: 53600, limite_usado_centavos: 14700, limite_disponivel_centavos: 38900 }, { accounts: [nu, pic], today: '2026-12-09' });
  assert.deepEqual(p.acao, { tipo: 'ajustar_cartao', accountId: pic.id, usadoCents: 14700, limiteCents: 53600 });
  assert.match(p.texto, /não vira gasto novo/);
  const novo = ajustarCartao(pic, { usadoCents: p.acao.usadoCents, limiteCents: p.acao.limiteCents }, []);
  assert.equal(faturaDoCartao(novo, [], '2026-12-09').usadoCents, 14700);
  const igual = propostaDoCartao({ banco: 'PicPay', limite_total_centavos: 53600, limite_usado_centavos: 14700, limite_disponivel_centavos: 38900 }, { accounts: [novo], today: '2026-12-09' });
  assert.equal(igual.acao, null); assert.match(igual.texto, /Bate certinho/);
});

// 2.8.6 (JF, 09/12: "não está cadastrado? vou criar e salvar pra ele"): antes só explicava onde cadastrar
test('cartão não cadastrado: propõe criar o cartão com o que o print mostra', () => {
  const p = propostaDoCartao({ banco: 'Inter', limite_total_centavos: 40000, limite_disponivel_centavos: 40000, fechamento_dia: 3, vencimento_dia: 10 }, { accounts: [nu], today: '2026-12-09' });
  assert.deepEqual(p.acao, { tipo: 'criar_cartao', bank: 'Inter', limiteCents: 40000, usadoCents: 0, fechamentoDia: 3, vencimentoDia: 10 });
  assert.match(p.texto, /ainda não está nas suas contas/);
});

test('servidor limpa os números; "quanto tenho de limite?" soma os cartões', () => {
  assert.equal(limparCartao({ limite_total_centavos: 0, limite_usado_centavos: 0, limite_disponivel_centavos: 0, fatura_atual_centavos: 0 }), null);
  assert.equal(limparCartao({ limite_total_centavos: 53600, limite_usado_centavos: -1, limite_disponivel_centavos: 38900, fatura_atual_centavos: 0 }).limite_usado_centavos, 0);
  const novo = ajustarCartao(pic, { usadoCents: 14700, limiteCents: 53600 }, []);
  const r = conversar('quanto tenho de limite?', { accounts: [nu, novo], expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, transferencias: [], mercado: null }, { today: '2026-12-09', memory: {}, mood: 'suave', rng: () => 0.3 });
  assert.match(r.fala.texto, /147,00/);
});

// 2.8.5.5 (JF, 09/12): o cartão Inter com apelido "Mercado" empatava com o cartão Mercado Pago, até com a legenda certa
test('apelido "Mercado" do cartão Inter não empata com o cartão Mercado Pago', async () => {
  const { cartaoDoPrint } = await import('../js/caos/cartao_print.js');
  const accs = [{ id: 'mp', tipo: 'cartao', bank: 'Mercado Pago', nickname: '' }, { id: 'in', tipo: 'cartao', bank: 'Inter', nickname: 'Mercado' }];
  for (const legenda of ['', 'Cartão mercado pago', 'Mercado Pago · Cartão', 'mercado']) {
    assert.equal(cartaoDoPrint(accs, { banco: 'Mercado Pago', legenda }).cartao?.id, 'mp', legenda);
  }
  assert.equal(cartaoDoPrint(accs, { banco: 'Inter', legenda: '' }).cartao?.id, 'in');
  assert.equal(cartaoDoPrint(accs, { banco: '', legenda: 'cartão do mercado' }).cartao?.id, 'in');
  // sem o cartão do Mercado Pago cadastrado, o print dele não pode cair no cartão do Inter
  assert.equal(cartaoDoPrint([accs[1]], { banco: 'Mercado Pago', legenda: 'cartão mercado pago' }).cartao, null);
});

// 2.8.5.6 (JF, 09/12, print do C6): só "Limite restante" e a fatura aparecem; o limite total vem do cartão cadastrado
test('print do C6 só com limite restante: usado = limite do app − restante', () => {
  const c6 = createCartao({ bank: 'C6', limiteCents: 66010, fechamentoDia: 1, vencimentoDia: 11 });
  const lido = { banco: 'C6 Bank', limite_total_centavos: 0, limite_usado_centavos: 0, limite_disponivel_centavos: 54863, fatura_atual_centavos: 11147 };
  const r = propostaDoCartao(lido, { accounts: [c6], today: '2026-12-09', legenda: 'Cartão C6' });
  assert.deepEqual({ t: r.acao.tipo, u: r.acao.usadoCents, l: r.acao.limiteCents }, { t: 'ajustar_cartao', u: 11147, l: 66010 });
  assert.match(r.texto, /não mostra o limite total/);
  // 2.8.6: sem o cartão cadastrado, cria com limite = fatura + restante (avisando que pode ser maior) e pergunta o vencimento
  const s = propostaDoCartao(lido, { accounts: [], today: '2026-12-09' });
  assert.deepEqual(s.acao, { tipo: 'criar_cartao', bank: 'C6 Bank', limiteCents: 66010, usadoCents: 11147, fechamentoDia: null, vencimentoDia: null });
  assert.match(s.texto, /pode ser maior/);
  assert.match(s.texto, /te pergunto o dia do vencimento/);
});

// 2.8.5.7 (JF, 09/12): fatura + restante é o piso do limite; limite do app menor que isso = limite cresceu
test('fatura + restante maior que o limite do app vira o novo limite', () => {
  const c6 = createCartao({ bank: 'C6', limiteCents: 50000, fechamentoDia: 1, vencimentoDia: 11 });
  const lido = { banco: 'C6 Bank', limite_disponivel_centavos: 54863, fatura_atual_centavos: 11147 };
  const r = propostaDoCartao(lido, { accounts: [c6], today: '2026-12-09' });
  assert.deepEqual({ u: r.acao.usadoCents, l: r.acao.limiteCents }, { u: 11147, l: 66010 });
});
test('limite do app maior que fatura + restante: a diferença é parcela futura', () => {
  const mp = createCartao({ bank: 'Mercado Pago', limiteCents: 60000, fechamentoDia: 2, vencimentoDia: 10 });
  const r = propostaDoCartao({ banco: 'Mercado Pago', limite_disponivel_centavos: 24871, fatura_atual_centavos: 20921 }, { accounts: [mp], today: '2026-12-09' });
  assert.equal(r.acao.usadoCents, 35129);
  assert.match(r.texto, /parcela das próximas faturas/);
});

// 2.8.5.8 (JF, 09/12): C6 com limite de 700; 700 − 548,63 − 111,47 = 39,90 fora da fatura
test('C6 com limite de 700: usado 151,37 e explica compra processando', () => {
  const c6 = createCartao({ bank: 'C6', limiteCents: 70000, fechamentoDia: 1, vencimentoDia: 11 });
  const r = propostaDoCartao({ banco: 'C6 Bank', limite_disponivel_centavos: 54863, fatura_atual_centavos: 11147 }, { accounts: [c6], today: '2026-12-09' });
  assert.equal(r.acao.usadoCents, 15137);
  assert.match(r.texto, /processando/);
});
