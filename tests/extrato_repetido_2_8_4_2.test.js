// 2.8.4.2 (JF, 08/12): entrada já anotada (até com a data uns dias diferente, sem conta ou em outro mês) não entra de novo
// no extrato; o C.A.O.S. propõe acertar a data. Valores e nomes inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { prepararImportacao, propostaDosJaAnotados } from '../js/extrato.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const conta = { id: 'mp', bank: 'Mercado Pago' };
const lido = { itens: [
  { data: '2026-12-05', valorCents: 250000, descricao: 'Pix recebido EMPRESA FICTICIA', idBanco: 'x1' },
  { data: '2026-11-29', valorCents: 30000, descricao: 'Vale transporte', idBanco: 'x2' },
  { data: '2026-12-06', valorCents: -4500, descricao: 'Padaria Exemplo', idBanco: 'x3' },
  { data: '2026-12-07', valorCents: 249900, descricao: 'Pix recebido OUTRA EMPRESA', idBanco: 'x4' },
] };
const incomes = [
  { id: 'i1', accountId: 'mp', amountCents: 250000, date: '2026-12-05', sourceId: 'salario' },
  { id: 'i2', accountId: null, amountCents: 30000, date: '2026-12-02', sourceId: 'outros' },
];

test('entrada igual não repete; data uns dias diferente (até no mês anterior) e sem conta também não', () => {
  const l = prepararImportacao(lido, conta, { incomes, categories: DEFAULT_CATEGORIES, today: '2026-12-08' });
  assert.equal(l[0].marcado, false); assert.equal(l[0].motivo, 'já anotado');
  assert.equal(l[1].marcado, false); assert.match(l[1].motivo, /já anotou: R\$\s?300,00 em 02\/12, sem conta/);
  assert.equal(l[2].marcado, true); // gasto novo
  assert.equal(l[3].marcado, true); // a entrada i1 já foi usada pela linha 1: a segunda é outra
});

test('valor quase igual na entrada também é suspeito; longe (mais de 5 dias) não', () => {
  const l = prepararImportacao({ itens: [{ data: '2026-12-03', valorCents: 249900, descricao: 'Salário' }, { data: '2026-12-20', valorCents: 30000, descricao: 'VT' }] }, conta,
    { incomes, categories: DEFAULT_CATEGORIES, today: '2026-12-21' });
  assert.equal(l[0].marcado, false);
  assert.equal(l[1].marcado, true);
});

test('o C.A.O.S. pergunta se acerta a data e a conta', () => {
  const l = prepararImportacao(lido, conta, { incomes, categories: DEFAULT_CATEGORIES, today: '2026-12-08' });
  const p = propostaDosJaAnotados(l, conta);
  assert.match(p.texto, /Deixei de fora 2 lançamentos/);
  assert.match(p.texto, /você anotou 02\/12, o banco diz 29\/11/);
  assert.match(p.texto, /ponha em Mercado Pago/);
  assert.deepEqual(p.acao, { tipo: 'acertar_anotados', itens: [{ id: 'i2', tipo: 'entrada', date: '2026-11-29', accountId: 'mp' }] });
  assert.equal(propostaDosJaAnotados(l.filter(x => !x.jaAnotado), conta), null);
});

test('a quase igual não rouba a igual, mesmo vindo antes no extrato', () => {
  const l = prepararImportacao({ itens: [{ data: '2026-12-04', valorCents: 249900, descricao: 'Pix' }, { data: '2026-12-05', valorCents: 250000, descricao: 'Salário' }] }, conta,
    { incomes, categories: DEFAULT_CATEGORIES, today: '2026-12-08' });
  assert.equal(l[1].motivo, 'já anotado');
  assert.equal(l[0].marcado, true);
});

// 2.8.4.3 (JF, 08/12): cofrinho do extrato e descrição de pra quem foi
import { cofrinhoDoBanco, notaDoExtrato, resumoImportacao } from '../js/extrato.js';

test('Reserva por gasto vai pro cofrinho (não é gasto); acha o cofrinho do mesmo banco', () => {
  const l = prepararImportacao({ itens: [
    { data: '2026-12-05', valorCents: -500, descricao: 'Reserva por gasto Cofrinho Mercado Livre', idBanco: 'r1' },
    { data: '2026-12-06', valorCents: 1000, descricao: 'Resgate do Cofrinho', idBanco: 'r2' },
    { data: '2026-12-06', valorCents: -4500, descricao: 'Pix enviado FULANO DE TAL', idBanco: 'r3' },
  ] }, conta, { categories: DEFAULT_CATEGORIES, today: '2026-12-08' });
  assert.deepEqual(l.map(x => [x.cofrinho || null, x.marcado]), [['ida', true], ['volta', true], [null, true]]);
  assert.equal(l[0].cofrinhoId, null); // sem cofrinho: a tela cria
  assert.deepEqual(resumoImportacao(l), { n: 3, gastos: 4500, entradas: 0, cofrinho: 2, desmarcados: 0 });
  const cof = { id: 'cf', bank: 'Mercado Pago', subtipo: 'cofrinho' };
  assert.equal(cofrinhoDoBanco(conta, [conta, { id: 'x', bank: 'Inter', subtipo: 'cofrinho' }, cof]).id, 'cf');
  const l2 = prepararImportacao({ itens: [{ data: '2026-12-05', valorCents: -500, descricao: 'Reserva por gasto Cofrinho', idBanco: 'r1' }] }, conta,
    { categories: DEFAULT_CATEGORIES, today: '2026-12-08', accounts: [conta, cof], transferencias: [{ importId: 'r1' }] });
  assert.equal(l2[0].marcado, false); assert.equal(l2[0].motivo, 'já anotado'); // importar de novo não repete
});

test('descrição diz pra quem foi ou de quem veio', () => {
  assert.equal(notaDoExtrato('Pix enviado FULANO DE TAL'), 'Pix pra FULANO DE TAL');
  assert.equal(notaDoExtrato('Pix recebido EMPRESA FICTICIA LTDA'), 'Pix de EMPRESA FICTICIA');
  assert.equal(notaDoExtrato('Pagamento Supermercado Exemplo'), 'Supermercado Exemplo');
  assert.equal(notaDoExtrato('Débito automático Fatura do cartão'), 'Débito automático Fatura do cartão');
});

// 3.1.6.3 (pendência do Mercado Pago): a retirada antes do prazo desconta o rendimento; isso não é gasto
test('Rendimento descontado do cofrinho vem desmarcado e não vira ida pro cofrinho', () => {
  const l = prepararImportacao({ itens: [
    { data: '2026-12-20', valorCents: 10000, descricao: 'Retirada Cofrinho Mercado Livre', idBanco: 'a' },
    { data: '2026-12-20', valorCents: -12, descricao: 'Rendimento descontado', idBanco: 'b' },
    { data: '2026-12-20', valorCents: -12, descricao: 'Rendimento descontado Cofrinho Mercado Livre', idBanco: 'c' },
  ] }, conta, { categories: DEFAULT_CATEGORIES, today: '2026-12-21' });
  assert.deepEqual(l.map(x => [x.cofrinho || null, x.marcado]), [['volta', true], [null, false], [null, false]]);
  assert.match(l[1].motivo, /rendimento descontado/);
  assert.equal(resumoImportacao(l).gastos, 0);
});
