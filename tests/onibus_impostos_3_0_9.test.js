// 3.0.9 (JF, 17/12): assinatura anual (Amazon Prime), impostos do print "O imposto do pecado", cartão de ônibus com
// saldo e orçamento do mecânico (referência, não gasto). Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entender, responder } from '../js/caos/conversa.js';
import { propostaDeAssinatura } from '../js/caos/economia.js';
import { acharTermo, GLOSSARIO } from '../js/caos/glossario.js';
import { DEFAULT_CATEGORIES, BANKS, createAccount, ehCartaoTransporte } from '../js/engine.js';

const hoje = '2026-12-17';
const op = (accounts = []) => ({ today: hoje, categories: DEFAULT_CATEGORIES, accounts });
const resp = (t, accounts = []) => responder(entender(t, op(accounts)), { expenses: [], accounts, categories: DEFAULT_CATEGORIES, compromissos: [], incomes: [] }, { today: hoje });

test('plano anual vira proposta de compromisso todo ano, no mesmo mês do ano que vem', () => {
  const x = resp('assinei o amazon prime anual 166,80');
  assert.equal(x.acao.note, 'Amazon Prime');
  assert.equal(x.acao.anual, true);
  const p = propostaDeAssinatura(x.acao);
  assert.equal(p.acao.cadaMeses, 12);
  assert.equal(p.acao.inicioMes, '2027-12');
  assert.match(p.texto, /todo ano em dezembro/);
  // mensal continua mensal
  assert.equal(propostaDeAssinatura(resp('paguei a netflix 39,90').acao).acao.cadaMeses, undefined);
});

test('impostos do print: todos têm explicação, e o glossário fecha em 0 ou 5', () => {
  for (const k of ['ipi', 'pis e cofins', 'cofins', 'icms', 'iss', 'cide', 'iof', 'imposto de importacao', 'ipva', 'dpvat', 'imposto do pecado', 'imposto seletivo', 'cbs', 'ibs', 'reforma tributaria'])
    assert.ok(acharTermo(`o que é ${k}?`), k);
  assert.equal(GLOSSARIO.length % 5, 0);
  for (const f of ['o que é ICMS?', 'o que é imposto do pecado?', 'o que muda com a reforma tributária?', 'reforma tributária'])
    assert.equal(entender(f, op()).intent, 'glossario', f);
  // gasto com imposto continua sendo gasto
  assert.equal(entender('paguei 900 de ipva', op()).intent, 'registrar_gasto');
});

test('cartão de ônibus: vira saldo, recarga é transferência e a passagem sai dele em Transporte', () => {
  assert.equal(BANKS.length % 5, 0);
  const bus = createAccount({ bank: 'Cartão GV (GVBus)', balanceCents: 10000 }, { id: 'bus' });
  assert.equal(bus.subtipo, 'app');
  assert.ok(ehCartaoTransporte(bus));
  const contas = [{ id: 'c1', bank: 'Banco Teste', tipo: 'corrente', subtipo: 'corrente', balanceCents: 100000 }, bus];
  const rec = resp('coloquei 100 no cartão do ônibus', contas);
  assert.deepEqual(rec.acao, { tipo: 'transferir', deId: 'c1', paraId: 'bus', amountCents: 10000, date: hoje });
  const ida = resp('peguei o ônibus 5,50', contas).acao;
  assert.equal(ida.amountCents, 550);
  assert.equal(ida.categoryId, 'transporte');
  assert.equal(ida.accountId, 'bus');
  // pagou de outro jeito: não sai do cartão
  assert.equal(resp('ônibus 5,50 no pix', contas).acao.accountId, undefined);
  // sem cartão de ônibus cadastrado, nada muda
  assert.equal(resp('peguei o ônibus 5,50').acao.accountId, undefined);
});

test('orçamento do mecânico é referência (plano), e o que foi cobrado é gasto', () => {
  for (const f of ['orçamento do carro deu 2300', 'o mecânico orçou 2300 pra trocar a embreagem']) {
    const x = resp(f);
    assert.equal(entender(f, op()).intent, 'orcamento_servico', f);
    assert.equal(x.acao.tipo, 'criar_plano');
    assert.equal(x.acao.categoryId, 'veiculo');
  }
  const v = resp('o mecânico cobrou 150 da vistoria').acao;
  assert.equal(v.tipo, 'registrar_gasto');
  assert.equal(v.categoryId, 'veiculo');
  assert.equal(entender('meu orçamento do mês é 3000', op()).intent, 'orcamento');
});
