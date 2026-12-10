// 2.8.6.1 e 2.8.6.2 (André, 10/12): data de nascimento com o ano de hoje (calendário do Android) não vira "criança"
// e o cofrinho que rende um % até um valor e outro acima (Mercado Pago: 130% até R$ 10 mil, 120% acima).
import test from 'node:test';
import assert from 'node:assert/strict';
import { idadeDe, faixaEtaria, lerAniversario, editarConta, pctCdiDoSaldo, rendeuDesde, textoRendeCdi, validarBackup, createAccount, DEFAULT_CATEGORIES } from '../js/engine.js';
import { entender, lerFaixaCdi } from '../js/caos/conversa.js';

test('2.8.6.1: data com o ano de hoje não esconde o cartão (idade fica "não sei")', () => {
  assert.equal(idadeDe('2026-03-05', '2026-12-10'), null);
  assert.equal(faixaEtaria(idadeDe('2026-03-05', '2026-12-10')), null);
  assert.equal(idadeDe('2014-03-05', '2026-12-10'), 12); // criança de verdade continua criança
  assert.equal(lerAniversario('05/03/2026', '2026-12-10'), null); // pede de novo
  assert.equal(lerAniversario('5/3/25', '2026-12-10'), null);
  assert.equal(lerAniversario('05/03/1990', '2026-12-10'), '1990-03-05');
});

const cofre = () => editarConta(createAccount({ bank: 'Mercado Pago', balanceCents: 0, subtipo: 'cofrinho' }, { now: new Date(2026, 11, 1, 12) }),
  { rendeCdiPct: 130, rendeFaixa: { ateCents: 1000000, pctAcima: 120 } });

test('2.8.6.2: a faixa guarda e faz a média pro saldo', () => {
  const c = cofre();
  assert.deepEqual(c.rendeFaixa, { ateCents: 1000000, pctAcima: 120 });
  assert.equal(pctCdiDoSaldo(c, 500000), 130); // abaixo do teto: tudo a 130
  assert.equal(pctCdiDoSaldo(c, 2000000), 125); // metade a 130, metade a 120
  assert.match(textoRendeCdi(c), /^130% do CDI até R\$ 10\.000,00, depois 120%$/);
  const sem = editarConta(c, { rendeCdiPct: null });
  assert.equal(sem.rendeFaixa, undefined); // sem rendimento, sem faixa
  assert.throws(() => editarConta(c, { rendeFaixa: { ateCents: 0, pctAcima: 120 } }));
});

test('2.8.6.2: "rendeu desde" usa a média da faixa', () => {
  const c = { ...cofre(), balanceCents: 2000000 };
  const so130 = rendeuDesde({ ...c, rendeFaixa: undefined }, 2000000, 15, new Date(2026, 11, 10, 12).getTime());
  const faixa = rendeuDesde(c, 2000000, 15, new Date(2026, 11, 10, 12).getTime());
  assert.ok(faixa.cents < so130.cents);
});

test('2.8.6.2: backup aceita a faixa e recusa faixa quebrada', () => {
  const base = { app: 'carteira-jf', version: 1, accounts: [cofre()], expenses: [], incomes: [], categories: DEFAULT_CATEGORIES.map(c => ({ ...c })), budgets: [], meta: [] };
  assert.equal(validarBackup(base).ok, true);
  assert.equal(validarBackup({ ...base, accounts: [{ ...cofre(), rendeFaixa: { ateCents: -1, pctAcima: 120 } }] }).ok, false);
});

test('2.8.6.2: o C.A.O.S. entende a faixa e propõe guardar', () => {
  assert.deepEqual(lerFaixaCdi('meu cofrinho rende 130 porcento do cdi ate 10 mil e 120 porcento acima'), { pct: 130, ateCents: 1000000, pctAcima: 120 });
  assert.equal(lerFaixaCdi('rende 130 porcento do cdi'), null);
  const r = entender('Meu cofrinho do Mercado Pago rende 130% do CDI até R$ 10.000 e depois 120%');
  assert.equal(r.intent, 'rende_conta');
  assert.equal(r.informaCdi, true);
  assert.deepEqual(r.faixaCdi, { ateCents: 1000000, pctAcima: 120 });
});
