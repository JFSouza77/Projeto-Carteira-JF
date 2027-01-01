// 3.5.0 (JF, 08/12, print do Mercado Pago com Pix "Agendado para 5/jan/2027"): conta ou transferência entre contas?
// Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar, memoriaInicial } from '../js/caos/index.js';
import { agendadosDaLeitura, perguntaDoAgendado } from '../js/caos/agendados.js';
import { DEFAULT_CATEGORIES, createAccount, createTransferencia, accountBalance, efetivarAgendadas } from '../js/engine.js';
import { limparAgendados } from '../servidor/worker.js';

// 01/01/2027: o saldo das contas de teste é de 08/12/2026 (sem o `now`, valia o dia de verdade e a transferência de
// 05/01/2027 ficava "antes do saldo" a partir de 06/01)
const mp = createAccount({ bank: 'Mercado Pago', balanceCents: 10130 }, { now: new Date(2026, 11, 8) });
const ban = createAccount({ bank: 'Banestes', balanceCents: 290812 }, { now: new Date(2026, 11, 8) });
const dados = { expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, accounts: [mp, ban], budgets: {} };
const leitura = { agendados: [{ descricao: 'Fulano de Tal', valor_centavos: 100000, data: '2027-01-05', sentido: 'saida' }, { descricao: 'velho', valor_centavos: 500, data: '2026-11-01', sentido: 'saida' }] };

function falar(texto, mem) {
  const r = conversar(texto, dados, { today: '2026-12-08', memory: mem, mood: 'normal', rng: () => 0.5, now: Date.now() });
  return r;
}
const comPergunta = deId => {
  const p = perguntaDoAgendado(agendadosDaLeitura(leitura, '2026-12-08'), { deId });
  return { p, mem: { ...memoriaInicial(), aguardando: { ...p.aguardar, em: Date.now() } } };
};

test('lê só o agendamento futuro e pergunta conta ou transferência', () => {
  assert.equal(agendadosDaLeitura(leitura, '2026-12-08').length, 1);
  const { p } = comPergunta(mp.id);
  assert.match(p.fato, /R\$\s1\.000,00 \(Fulano de Tal\) marcado pra 05\/01\/2027/);
  assert.deepEqual(p.sugestoes, ['Pra mim, entre minhas contas', 'Conta ou Pix pra outra pessoa', 'Não anota']);
  assert.match(p.fato, /pra você mesmo/);
});

test('transferência entre contas: pergunta pra qual e propõe a transferência agendada', () => {
  const { mem } = comPergunta(mp.id);
  const a = falar('Pra mim, entre minhas contas', mem);
  assert.match(a.fala.texto, /vai pra qual conta/);
  const b = falar('Banestes', a.memoria);
  assert.match(b.fala.texto, /recorrente/);
  const c = falar('Sim, todo mês', b.memoria);
  assert.deepEqual(c.fala.acao, { tipo: 'transferir', deId: mp.id, paraId: ban.id, amountCents: 100000, date: '2027-01-05', note: 'Fulano de Tal', repete: 'mensal' });
  assert.equal(falar('Só essa vez', b.memoria).fala.acao.repete, undefined);
});

test('conta: todo mês ou só essa vez vira compromisso', () => {
  const { mem } = comPergunta(mp.id);
  const a = falar('Conta ou Pix pra outra pessoa', mem);
  assert.match(a.fala.texto, /recorrente, todo mês\?/);
  const b = falar('Só essa vez', a.memoria);
  assert.equal(b.fala.acao.tipo, 'criar_compromisso');
  assert.equal(b.fala.acao.vezes, 1);
  assert.equal(b.fala.acao.dia, 5);
  assert.equal(b.fala.acao.inicioMes, '2027-01');
  const c = falar('Todo mês', a.memoria);
  assert.equal(c.fala.acao.vezes, null);
  assert.equal(falar('Não anota', mem).fala.acao ?? null, null);
});

test('transferência com data futura só mexe no saldo no dia', () => {
  const t = createTransferencia({ deId: mp.id, paraId: ban.id, amountCents: 100000, date: '2027-01-05' }, { accounts: [mp, ban], now: new Date(2026, 11, 8) });
  assert.equal(t.agendada, true);
  assert.equal(accountBalance(mp, [], [], [t]), 10130);
  assert.equal(efetivarAgendadas([t], '2027-01-04')[0].agendada, true);
  const [feita] = efetivarAgendadas([t], '2027-01-05');
  assert.equal(feita.agendada, undefined);
  assert.equal(accountBalance(mp, [], [], [feita]), 10130 - 100000);
});

test('servidor limpa os agendamentos', () => {
  assert.deepEqual(limparAgendados([{ descricao: 'X', valor_centavos: 100, data: '2027-01-05', sentido: 'saida' }, { valor_centavos: -1, data: '2027-01-05' }, { valor_centavos: 5, data: 'jan' }]),
    [{ descricao: 'X', valor_centavos: 100, data: '2027-01-05', sentido: 'saida' }]);
});

test('transferência recorrente: quando vale, nasce a do mês seguinte (dia 31 vira o último dia)', () => {
  const t = createTransferencia({ deId: mp.id, paraId: ban.id, amountCents: 100000, date: '2027-01-31', repete: 'mensal' }, { accounts: [mp, ban], now: new Date(2026, 11, 8) });
  assert.equal(t.repete, 'mensal');
  const l = efetivarAgendadas([t], '2027-01-31');
  assert.equal(l.length, 2);
  assert.equal(l[0].agendada, undefined);
  assert.deepEqual([l[1].date, l[1].agendada, l[1].repete], ['2027-02-28', true, 'mensal']);
  // app fechado por 3 meses: cada mês que passou vale, e fica 1 só pra frente
  const m = efetivarAgendadas([t], '2027-04-15');
  assert.deepEqual(m.map(x => [x.date, !!x.agendada]), [['2027-01-31', false], ['2027-02-28', false], ['2027-03-31', false], ['2027-04-30', true]]);
});

test('gastos do mês por banco (contas e cartões do banco), maior categoria primeiro', async () => {
  const { gastosDoBanco } = await import('../js/engine.js');
  const g = gastosDoBanco(['a', 'b'], [
    { accountId: 'a', categoryId: 'mercado', amountCents: 9000, date: '2026-12-02' },
    { accountId: 'b', categoryId: 'casa', amountCents: 1000, date: '2026-12-03' },
    { accountId: 'c', categoryId: 'casa', amountCents: 5000, date: '2026-12-03' },
    { accountId: 'a', categoryId: 'casa', amountCents: 7000, date: '2026-11-30' },
  ], '2026-12');
  assert.equal(g.totalCents, 10000);
  assert.deepEqual(g.categorias, [{ categoryId: 'mercado', cents: 9000, pct: 90 }, { categoryId: 'casa', cents: 1000, pct: 10 }]);
});
