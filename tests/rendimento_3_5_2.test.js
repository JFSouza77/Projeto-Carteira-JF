// 3.5.2 (JF, 08/12): rendimento do print é entrada; o C.A.O.S. conta só o que é novo e não soma duas vezes no saldo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { periodoDoRendimento, rendimentoNovo, falaDoRendimento } from '../js/caos/saldo_foto.js';
import { accountBalance, createAccount, createIncome } from '../js/engine.js';

const ms = iso => new Date(`${iso}T12:00:00`).getTime();

test('período do texto do banco', () => {
  assert.equal(periodoDoRendimento('Rendeu R$ 0,40 hoje').tipo, 'dia');
  assert.equal(periodoDoRendimento('Rendeu R$ 3,10 este mês').tipo, 'mes');
  assert.equal(periodoDoRendimento('Rendimentos em dezembro: R$ 3,10').tipo, 'mes');
  const j = periodoDoRendimento('Rendeu R$ 12,60 nos últimos 5 meses');
  assert.equal(j.tipo, 'janela');
  assert.equal(j.chave, periodoDoRendimento('Rendeu R$ 13,90 nos últimos 5 meses').chave);
});

test('primeira vez, mesmo período que cresceu, igual e período que mudou', () => {
  const agora = { cents: 1260, texto: 'Rendeu R$ 12,60 nos últimos 5 meses' };
  assert.deepEqual(rendimentoNovo({ agora, hoje: '2026-12-08' }).motivo, 'primeira');
  const anterior = { cents: 1260, texto: agora.texto, em: ms('2026-12-01') };
  const r = rendimentoNovo({ anterior, agora: { cents: 1390, texto: 'Rendeu R$ 13,90 nos últimos 5 meses' }, hoje: '2026-12-08' });
  assert.equal(r.motivo, 'cresceu'); assert.equal(r.novoCents, 130);
  assert.equal(rendimentoNovo({ anterior, agora, hoje: '2026-12-08' }).motivo, 'igual');
  assert.equal(rendimentoNovo({ anterior, agora: { cents: 500, texto: 'Rendeu R$ 5,00 nos últimos 30 dias' }, hoje: '2026-12-08' }).motivo, 'periodo_mudou');
});

test('"hoje" de outro dia é tudo novo; o que foi anotado à mão não conta de novo', () => {
  const anterior = { cents: 40, texto: 'Rendeu R$ 0,40 hoje', em: ms('2026-12-07') };
  const r = rendimentoNovo({ anterior, agora: { cents: 45, texto: 'Rendeu R$ 0,45 hoje' }, hoje: '2026-12-08' });
  assert.equal(r.motivo, 'novo_periodo'); assert.equal(r.novoCents, 45);
  const conta = createAccount({ bank: 'Mercado Pago', balanceCents: 10000 });
  const mao = createIncome({ amountCents: 100, sourceId: 'rendimento', accountId: conta.id, date: '2026-12-05' });
  const anteriorMes = { cents: 200, texto: 'Rendeu R$ 2,00 este mês', em: ms('2026-12-01') };
  const r2 = rendimentoNovo({ anterior: anteriorMes, agora: { cents: 500, texto: 'Rendeu R$ 5,00 este mês' }, hoje: '2026-12-08', accountId: conta.id, incomes: [mao] });
  assert.equal(r2.jaAnotadoCents, 100); assert.equal(r2.novoCents, 200);
});

test('fala explica a diferença do saldo e a entrada anotada antes do saldo não soma duas vezes', () => {
  const conta = { ...createAccount({ bank: 'Mercado Pago', balanceCents: 10130 }), balanceAt: ms('2026-12-08') };
  const f = falaDoRendimento({ r: { novoCents: 130, jaAnotadoCents: 0, motivo: 'cresceu', periodo: 'janela' }, difCents: 500, conta, agora: { cents: 1390, texto: 'x' } });
  assert.match(f.texto, /R\$\s?1,30 é rendimento/);
  assert.match(f.texto, /R\$\s?3,70 vieram de outra coisa/);
  assert.match(f.texto, /não mexe nos seus gastos/);
  assert.equal(f.acao.tipo, 'anotar_rendimento'); assert.equal(f.acao.valorCents, 130);
  const ent = { ...createIncome({ amountCents: 130, sourceId: 'rendimento', accountId: conta.id, date: '2026-12-08' }), createdAt: conta.balanceAt - 1, doPrint: true };
  assert.equal(accountBalance(conta, [], [ent]), 10130);
  assert.equal(falaDoRendimento({ r: { novoCents: 0, motivo: 'igual' }, conta, agora: { cents: 1260 } }).acao, null);
});
