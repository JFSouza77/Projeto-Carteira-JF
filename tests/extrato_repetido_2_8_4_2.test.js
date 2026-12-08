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
