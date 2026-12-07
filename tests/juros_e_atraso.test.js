// 3.1.4 / 2.6.5 (JF, 07/12, a geladeira): todo parcelado pergunta dos juros (taxa ao mês ou parcelas), e a parcela do
// mês passado sem pagar não some quando vira o mês
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { lerJuros } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES, analyze, createCompromisso, situacaoCompromissos } from '../js/engine.js';

const now = Date.UTC(2026, 11, 7, 15);
const accounts = [{ id: 'i', tipo: 'cartao', bank: 'Inter', limiteCents: 1000000, fechamentoDia: 1, vencimentoDia: 10 }];
const d = { expenses: [], incomes: [], accounts, categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [], planos: [] };
function papo(msgs) {
  let mem = {}, r;
  for (const m of msgs) {
    r = conversar(m, d, { now, memory: mem });
    mem = { ...r.memoria, ...(r.fala.aguardar ? { aguardando: { ...r.fala.aguardar, em: now } } : {}) };
  }
  return r.fala;
}

test('lê os juros: sem, não sei, com, taxa e parcelas', () => {
  assert.deepEqual(lerJuros('sem juros'), { sem: true });
  assert.deepEqual(lerJuros('não sei'), { naoSei: true });
  assert.equal(lerJuros('com juros'), 'sim');
  assert.deepEqual(lerJuros('2,5% ao mês'), { taxa: 2.5 });
  assert.deepEqual(lerJuros('10x de 230'), { n: 10, parcelaCents: 23000 });
  assert.equal(lerJuros('prende o limite todo'), null);
});

test('parcelado no cartão sempre pergunta dos juros', () => {
  const f = papo(['comprei uma geladeira 2000 no cartão inter', '10x', 'prende o limite todo']);
  assert.match(f.texto, /foi sem juros/);
  assert.ok(!f.acao);
  const sem = papo(['comprei uma geladeira 2000 no cartão inter', '10x', 'prende o limite todo', 'sem juros']);
  assert.equal(sem.acao.amountCents, 200000);
  assert.match(sem.texto, /Sem juros/);
});

test('com juros: a taxa ao mês vira o total certo; as parcelas também', () => {
  const taxa = papo(['comprei uma geladeira 2000 no cartão inter', '10x', 'não sei', 'com juros', '2% ao mês']);
  assert.equal(taxa.acao.amountCents, 222650); // 10x de 222,65
  assert.match(taxa.texto, /226,50 de juros/);
  const parc = papo(['comprei uma geladeira 2000 no cartão inter', '10x', 'não sei', '10x de 230']);
  assert.equal(parc.acao.amountCents, 230000);
  assert.match(parc.acao.note, /com juros/);
  const junto = papo(['comprei uma geladeira 2000 no cartão inter em 10x com juros de 3% ao mês', 'prende o limite todo']);
  assert.equal(junto.acao.amountCents, 234460);
});

test('parcela do mês passado sem pagar continua como atrasada e vira alerta', () => {
  const c = createCompromisso({ nome: 'Geladeira (parcelado)', valorCents: 8770, categoryId: 'moradia', dia: 30, inicioMes: '2026-11', vezes: 3 }, { now: new Date(now), id: 'g' });
  const sit = situacaoCompromissos([c], [], '2026-12-08');
  assert.equal(sit[0].anterior, true);
  assert.equal(sit[0].status, 'atrasado');
  assert.equal(sit[0].faltaCents, 8770);
  assert.equal(sit[0].nome, "Geladeira, parcela 1/3");
  assert.equal(sit[1].status, 'aberto'); // a de dezembro, dia 30
  const al = analyze({ expenses: [], categories: DEFAULT_CATEGORIES, budgets: {}, accounts: [], compromissos: [c] }, '2026-12-08')
    .find(a => a.type === 'compromisso_atrasado');
  assert.ok(al, 'tem alerta');
  assert.equal(al.dia, '30/11');
  assert.equal(al.days, 8);
  // pagou agora: cobre primeiro a atrasada, a de dezembro continua aberta
  const pago = [{ id: 'p', amountCents: 8770, compromissoId: 'g', month: '2026-12', date: '2026-12-08' }];
  const sit2 = situacaoCompromissos([c], pago, '2026-12-08');
  assert.equal(sit2.length, 1);
  assert.equal(sit2[0].status, 'aberto');
  // 2.6.8 (JF, 07/12: "toda conta que tá atrasada tem que ter aviso"): conta fixa sem fim (aluguel) também cobra o mês passado
  const aluguel = createCompromisso({ nome: 'Aluguel', valorCents: 100000, dia: 5, inicioMes: '2026-11' }, { now: new Date(now), id: 'a' });
  const sa = situacaoCompromissos([aluguel], [], '2026-12-08');
  assert.equal(sa.length, 2);
  assert.equal(sa[0].nome, 'Aluguel de novembro');
  assert.equal(sa[0].status, 'atrasado');
});

test('2.6.8: toda parcela atrasada há mais de um mês também avisa, da mais antiga pra mais nova', () => {
  // anotada no app em setembro, nunca paga: setembro, outubro e novembro atrasadas, dezembro aberta
  const c = createCompromisso({ nome: 'Geladeira (parcelado)', valorCents: 10000, categoryId: 'moradia', dia: 20, inicioMes: '2026-09', vezes: 6 }, { now: new Date('2026-09-01T12:00:00'), id: 'g' });
  const sit = situacaoCompromissos([c], [], '2026-12-08');
  assert.deepEqual(sit.filter(x => x.anterior).map(x => x.nome), ['Geladeira, parcela 1/6', 'Geladeira, parcela 2/6', 'Geladeira, parcela 3/6']);
  assert.equal(sit[0].diasParaVencer, -79);
  const alertas = analyze({ expenses: [], categories: DEFAULT_CATEGORIES, budgets: {}, accounts: [], compromissos: [c] }, '2026-12-08').filter(a => a.type === 'compromisso_atrasado');
  assert.equal(alertas.length, 3);
  // pagou setembro em setembro e um pagamento em dezembro: outubro coberto, só novembro fica atrasada
  const pagos = [{ id: 'p1', amountCents: 10000, compromissoId: 'g', month: '2026-09' }, { id: 'p2', amountCents: 10000, compromissoId: 'g', month: '2026-12' }];
  assert.deepEqual(situacaoCompromissos([c], pagos, '2026-12-08').filter(x => x.anterior).map(x => x.nome), ['Geladeira, parcela 3/6']);
  // "Já tinha pago" (mês marcado sem lançar gasto) tira o aviso daquele mês
  assert.deepEqual(situacaoCompromissos([{ ...c, quitados: ['2026-09', '2026-10'] }], [], '2026-12-08').filter(x => x.anterior).map(x => x.nome), ['Geladeira, parcela 3/6']);
});

test('2.6.8: mês antes de a conta ser anotada no app não vira atraso (só o mês passado, como antes)', () => {
  const c = createCompromisso({ nome: 'Aluguel', valorCents: 100000, dia: 5, inicioMes: '2026-01' }, { now: new Date('2026-12-01T12:00:00'), id: 'a' });
  const sit = situacaoCompromissos([c], [], '2026-12-08');
  assert.deepEqual(sit.filter(x => x.anterior).map(x => x.nome), ['Aluguel de novembro']);
});

test('crediário: a resposta dos juros aceita a taxa ao mês', () => {
  const base = { expenses: [
    { id: 'e2', amountCents: 26310, categoryId: 'moradia', note: 'Geladeira (parcelado)', date: '2026-11-25', createdAt: 2, parcelas: 3, forma: 'credito' },
  ], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [], planos: [] };
  const t = Date.UTC(2026, 10, 25, 15);
  const r1 = conversar('lembrando que eu parcelei', base, { now: t });
  const r2 = conversar('dia 30', base, { now: t, memory: r1.memoria });
  assert.match(r2.fala.texto, /foi sem juros\? Se teve juros, me fala a taxa ao mês/);
  const r3 = conversar('3% ao mês', base, { now: t, memory: r2.memoria });
  assert.match(r3.fala.texto, /de juros no total \(uns 3% ao mês\)/);
  assert.equal(r3.fala.acao.tipo, 'parcelar_lancamento');
});

// 3.1.5 (JF, 07/12): "tem que falar quantos dias está atrasado… olha o tanto que você tem que pagar agora"
import { estimativaAtraso } from '../js/engine.js';
import { entender } from '../js/caos/conversa.js';
test('estimativa do atraso: multa de 2% + 1% ao mês por dia', () => {
  assert.deepEqual(estimativaAtraso(8770, 8), { multaCents: 175, moraCents: 23, contratoCents: 0, totalCents: 8968, dias: 8 });
  assert.equal(estimativaAtraso(10000, 0).totalCents, 10000);
  assert.ok(estimativaAtraso(10000, 30, 5).contratoCents === 500);
});

test('"quanto vou pagar de juros?" faz a conta, diz os dias e chama a pesquisa', () => {
  assert.equal(entender('quanto vou pagar de juros?', { accounts: [] }).intent, 'juros_atraso');
  assert.equal(entender('o que é juros compostos?', { accounts: [] }).intent, 'glossario');
  const c = createCompromisso({ nome: 'Geladeira (parcelado)', valorCents: 8770, categoryId: 'moradia', dia: 30, inicioMes: '2026-11', vezes: 3 }, { id: 'g' });
  const dd = { expenses: [], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [c], planos: [] };
  const r = conversar('quanto vou pagar de juros?', dd, { now: Date.UTC(2026, 11, 8, 15) });
  assert.match(r.fala.texto, /8 dias de atraso/);
  assert.match(r.fala.texto, /89,68/);
  assert.match(r.fala.perguntaIA, /8 dias de atraso/);
  assert.doesNotMatch(r.fala.perguntaIA, /Geladeira/); // a IA não recebe o nome da compra
  const al = analyze(dd, '2026-12-08').find(a => a.type === 'compromisso_atrasado');
  assert.equal(al.comAtrasoCents, 8968);
});
