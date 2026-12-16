// 3.0 (ideia do AI Studio, JF 16/12: "pode começar pelo lembrete de backup"): quem usa sem conta é lembrado de
// fazer backup no Início. Regra: 30 dias depois do último; quem nunca fez, 7 dias depois do primeiro lançamento anotado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisoDeBackup, somarDiasISO } from '../js/engine.js';

const hoje = '2026-12-16';
const anotadoHa = dias => ({ createdAt: Date.parse(`${somarDiasISO(hoje, -dias)}T15:00:00`) });

test('com conta, nunca lembra (os dados já estão na nuvem)', () => {
  assert.equal(avisoDeBackup({ temConta: true, info: {}, expenses: [anotadoHa(90)], today: hoje }), null);
});

test('sem nada anotado, não lembra', () => {
  assert.equal(avisoDeBackup({ temConta: false, info: {}, today: hoje }), null);
});

test('nunca fez backup: lembra 7 dias depois do primeiro lançamento anotado', () => {
  assert.equal(avisoDeBackup({ temConta: false, info: {}, expenses: [anotadoHa(6)], today: hoje }), null);
  assert.deepEqual(avisoDeBackup({ temConta: false, info: {}, expenses: [anotadoHa(7)], today: hoje }), { nunca: true, dias: 7 });
  // entrada também conta
  assert.deepEqual(avisoDeBackup({ temConta: false, info: {}, incomes: [anotadoHa(10)], today: hoje }), { nunca: true, dias: 10 });
});

test('extrato importado de meses atrás não dispara no 1º dia (vale a hora em que foi anotado)', () => {
  const antigo = { date: '2026-08-01', ...anotadoHa(0) };
  assert.equal(avisoDeBackup({ temConta: false, info: {}, expenses: [antigo], today: hoje }), null);
});

test('depois do backup, só lembra de novo em 30 dias', () => {
  assert.equal(avisoDeBackup({ temConta: false, info: { feito: somarDiasISO(hoje, -29) }, expenses: [anotadoHa(90)], today: hoje }), null);
  assert.deepEqual(avisoDeBackup({ temConta: false, info: { feito: somarDiasISO(hoje, -30) }, today: hoje }), { nunca: false, dias: 30 });
});

test('"Agora não" adia até a data guardada', () => {
  const info = { feito: '2026-10-01', adiadoAte: somarDiasISO(hoje, 7) };
  assert.equal(avisoDeBackup({ temConta: false, info, today: hoje }), null);
  assert.equal(avisoDeBackup({ temConta: false, info, today: somarDiasISO(hoje, 6) }), null);
  assert.ok(avisoDeBackup({ temConta: false, info, today: somarDiasISO(hoje, 7) }));
});

test('somarDiasISO atravessa mês e ano', () => {
  assert.equal(somarDiasISO('2026-12-28', 7), '2027-01-04');
  assert.equal(somarDiasISO('2026-03-01', -1), '2026-02-28');
});
