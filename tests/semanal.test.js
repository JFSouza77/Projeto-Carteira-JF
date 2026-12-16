// 3.0.4 (ideia do AI Studio + reserva por frequência do Mercado Pago, JF 16/12): compromisso que repete toda semana ou
// a cada 15 dias. Dados inventados. Dezembro de 2026: dia 2 é quarta-feira.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCompromisso, datasDaSemanaNoMes, situacaoCompromissos, contasPraPagar, quitarVencidos, valorNoMes } from '../js/engine.js';

const now = new Date(2026, 11, 1, 12);
const diarista = createCompromisso({ nome: 'Diarista Teste', valorCents: 15000, cadaSemanas: 1, inicioData: '2026-12-02' }, { now, id: 'd1' });
const gasto = (cents, date) => ({ id: 'g' + date + cents, amountCents: cents, date, month: date.slice(0, 7), compromissoId: 'd1', categoryId: 'contas' });

test('semanal cai toda quarta e quinzenal a cada 2', () => {
  assert.deepEqual(datasDaSemanaNoMes(diarista, '2026-12'), ['2026-12-02', '2026-12-09', '2026-12-16', '2026-12-23', '2026-12-30']);
  const q = createCompromisso({ nome: 'Feira Teste', valorCents: 8000, cadaSemanas: 2, inicioData: '2026-11-25' }, { now, id: 'f1' });
  assert.deepEqual(datasDaSemanaNoMes(q, '2026-12'), ['2026-12-09', '2026-12-23']);
  assert.equal(valorNoMes(q, '2026-12'), 16000);
  assert.deepEqual(datasDaSemanaNoMes(q, '2026-10'), []);
});

test('não aceita repetição estranha nem sem o primeiro dia', () => {
  assert.throws(() => createCompromisso({ nome: 'X', cadaSemanas: 3, inicioData: '2026-12-02' }));
  assert.throws(() => createCompromisso({ nome: 'X', cadaSemanas: 1 }));
});

test('pagou as duas primeiras: hoje (dia 16) vence a terceira e falta o resto do mês', () => {
  const s = situacaoCompromissos([diarista], [gasto(15000, '2026-12-02'), gasto(15000, '2026-12-09')], '2026-12-16')[0];
  assert.equal(s.status, 'aberto');
  assert.equal(s.faltaCents, 15000);
  assert.equal(s.restoMesCents, 45000);
  assert.equal(s.diasParaVencer, 0);
  assert.deepEqual(contasPraPagar([diarista], [gasto(15000, '2026-12-02'), gasto(15000, '2026-12-09')], '2026-12-16').map(c => [c.quando, c.faltaCents]), [['vence hoje', 15000]]);
});

test('semanas passadas sem pagar ficam atrasadas, somadas', () => {
  const s = situacaoCompromissos([diarista], [gasto(15000, '2026-12-02')], '2026-12-17')[0];
  assert.equal(s.status, 'atrasado');
  assert.equal(s.faltaCents, 30000);
  assert.equal(s.diaNoMes, 9);
});

test('mês todo pago vira pago; Começar do zero dá como pago até ontem', () => {
  const tudo = ['02', '09', '16', '23', '30'].map(d => gasto(15000, `2026-12-${d}`));
  assert.equal(situacaoCompromissos([diarista], tudo, '2026-12-30')[0].status, 'pago');
  const [q] = quitarVencidos([diarista], '2026-12-17');
  assert.equal(q.quitadoAte, '2026-12-16');
  const s = situacaoCompromissos([q], [], '2026-12-17')[0];
  assert.equal(s.status, 'aberto');
  assert.equal(s.faltaCents, 15000);
  assert.equal(s.restoMesCents, 30000);
});
