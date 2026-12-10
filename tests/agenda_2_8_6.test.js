// 2.8.6 (JF, 10/12): agendar pelo chat ("tenho que pagar academia no dia 11") e conta que outra pessoa paga
// ("meus pais pagam a psicóloga, 800 por mês"; "minha mãe paga meu aluguel de 1200")
import test from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES, createCompromisso, forecastMonth, analisarPlanejamento, analyze } from '../js/engine.js';

const base = { accounts: [], expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, transferencias: [], compromissos: [] };
const fala = (t, dados = base, today = '2026-12-10') => {
  const r = conversar(t, dados, { today, memory: {}, mood: 'suave', rng: () => 0.3, perfil: {} });
  return { acao: r.fala?.acao || r.acao || null, texto: r.fala?.texto || '' };
};

test('"Tenho que pagar academia no dia 11" vira compromisso (não manda ir no Lançar)', () => {
  const { acao, texto } = fala('Tenho que pagar academia no dia 11');
  assert.equal(acao?.tipo, 'criar_compromisso');
  assert.equal(acao.nome, 'Academia');
  assert.equal(acao.dia, 11);
  assert.equal(acao.inicioMes, '2026-12');
  assert.equal(acao.vezes, null); // academia é todo mês
  assert.doesNotMatch(texto, /aba Lançar/);
});

test('com valor e dia que já passou: valor certo e começa no mês que vem', () => {
  const { acao } = fala('tenho que pagar a academia dia 5, 120 reais');
  assert.equal(acao.valorCents, 12000);
  assert.equal(acao.dia, 5);
  assert.equal(acao.inicioMes, '2027-01');
});

test('"só dessa vez" agenda uma vez só; "conta de luz" mantém o nome inteiro', () => {
  assert.equal(fala('lembra de pagar o IPTU dia 30 só dessa vez').acao.vezes, 1);
  assert.equal(fala('a conta de luz vence dia 20').acao.nome, 'Conta de luz');
});

test('"minha mãe paga meu aluguel de 1200 todo mês": compromisso pago por outra pessoa, sem dia fixo', () => {
  const { acao, texto } = fala('minha mãe paga meu aluguel de 1200 todo mês');
  assert.equal(acao.tipo, 'criar_compromisso');
  assert.equal(acao.nome, 'Aluguel');
  assert.equal(acao.valorCents, 120000);
  assert.equal(acao.dia, null);
  assert.equal(acao.pagaQuem, 'sua mãe');
  assert.match(texto, /Não sai do seu saldo/);
});

test('psicólogo ou psicóloga: o nome sai do jeito que a pessoa escreveu', () => {
  assert.equal(fala('Meus pais pagam meu psicólogo, R$ 800 por mês, não tem dia fixo').acao.nome, 'Psicólogo');
  assert.equal(fala('meus pais pagam a psicóloga, 800 por mês').acao.nome, 'Psicóloga');
});

const psi = createCompromisso({ nome: 'Psicóloga', valorCents: 80000, pagaQuem: 'seus pais', inicioMes: '2026-12' }, { now: new Date('2026-12-01T12:00:00') });

test('o motor aceita sem dia quando outra pessoa paga, e deixa fora da previsão e da sobra', () => {
  assert.equal(psi.dia, null);
  assert.equal(psi.pagaQuem, 'seus pais');
  assert.throws(() => createCompromisso({ nome: 'Academia', valorCents: 100 })); // os outros continuam pedindo o dia
  assert.equal(forecastMonth([], '2026-12', '2026-12-10', [psi]).pendentesCents, 0);
  const a = analisarPlanejamento({ ...base, compromissos: [psi] }, '2026-12-10');
  assert.equal(a.compPendentesCents, 0);
});

test('lembrete "já pagaram?" a partir do dia 10; antes não', () => {
  const tipos = today => analyze({ ...base, compromissos: [psi] }, today).map(x => x.type);
  assert.ok(tipos('2026-12-10').includes('conta_de_outro'));
  assert.ok(!tipos('2026-12-05').includes('conta_de_outro'));
  assert.ok(!tipos('2026-12-10').includes('compromisso_atrasado'));
});

test('"já pagaram a psicóloga" marca o mês como pago (sem lançar gasto)', () => {
  const { acao } = fala('já pagaram a psicóloga', { ...base, compromissos: [psi] });
  assert.equal(acao?.tipo, 'quitar_compromisso');
  assert.equal(acao.id, psi.id);
  assert.equal(acao.mes, '2026-12');
  // nome que não bate não marca a errada
  assert.equal(fala('minha mãe já pagou o aluguel', { ...base, compromissos: [psi] }).acao, null);
});

test('"o que tenho pra pagar?" não soma a conta de outra pessoa nem propõe lançar como gasto seu', () => {
  const { acao, texto } = fala('o que tenho pra pagar?', { ...base, compromissos: [psi] });
  assert.equal(acao, null);
  assert.match(texto, /Por conta de outra pessoa: Psicóloga \(seus pais\)/);
});

test('gasto com data continua gasto', () => {
  assert.equal(fala('gastei 30 no mercado dia 5').acao.tipo, 'registrar_gasto');
});
