// JF, 16/11: "pode fazer os 2 balões e a emoção na IA, e os itens que ficaram pra depois"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { GERADORES } from '../js/caos/falas.js';
import { DEFAULT_CATEGORIES as C, createAccount, createCartao, createExpense, createCompromisso, dividirIgual } from '../js/engine.js';

const now = Date.UTC(2026, 10, 16, 15);
const k = createCartao({ bank: 'C6 Bank', limiteCents: 100000, fechamentoDia: 5, vencimentoDia: 12, usadoCents: 30000 }, { id: 'k1', now: new Date('2026-10-20T10:00:00') });
const a = createAccount({ bank: 'Inter', balanceCents: 100000 }, { id: 'a1' });
const g = { ...createExpense({ amountCents: 9000, categoryId: 'restaurante', note: 'pizza', date: '2026-11-10' }, { categories: C, id: 'g1' }), racha: dividirIgual(9000, ['Joao', 'Ana']) };
const comp = createCompromisso({ nome: 'Aluguel', valorCents: 120000, dia: 10, categoryId: 'moradia', inicioMes: '2026-11' }, { id: 'c1' });
const d = { expenses: [g], incomes: [], accounts: [k, a], categories: C, budgets: {}, compromissos: [comp], planos: [], metas: [] };
const fala = f => conversar(f, d, { today: '2026-11-16', now }).fala;

test('dar baixa: fatura paga, amigo que pagou e conta fixa paga (sempre com Confirmar)', () => {
  assert.deepEqual(fala('já paguei a fatura do c6').acao, { tipo: 'fatura_paga', cartaoId: 'k1', ate: '2026-11-05', valorCents: 30000 });
  const r = fala('o joao me pagou').acao;
  assert.equal(r.tipo, 'racha_recebido');
  assert.equal(r.nome, 'Joao');
  // 2.6.7 (JF, 07/12: "todo gasto tem que saber de onde saiu"): conta paga pergunta como pagou antes do Confirmar
  const p1 = conversar('paguei o aluguel', d, { today: '2026-11-16', now });
  assert.match(p1.fala.texto, /como pagou/i);
  assert.equal(p1.fala.acao, null);
  const p2 = conversar('pix', d, { today: '2026-11-16', now, memory: p1.memoria });
  const p3 = p2.fala.acao ? p2 : conversar('inter', d, { today: '2026-11-16', now, memory: p2.memoria });
  const al = p3.fala.acao;
  assert.equal(al.compromissoId, 'c1');
  assert.equal(al.amountCents, 120000);
  assert.equal(al.accountId, 'a1');
  assert.equal(al.forma, 'pix');
  assert.match(fala('o pedro me pagou').texto, /Quem foi\? Tá me devendo: Joao, Ana/);
});

test('2 balões: no Ácido a cutucada vem separada; no Suave às vezes um "ah, e…"; nunca zoeira no Suave', () => {
  const cut = new Set(Object.values(GERADORES.cutucada.zoa).flat());
  const emenda = new Set(GERADORES.emenda.fala.geral);
  let m, acido = 0;
  for (let i = 0; i < 30; i++) { const r = conversar('quanto gastei este mês?', d, { memory: m, mood: 'acido', now: now + i * 60_000 }); m = r.memoria; if (r.fala.posTexto && cut.has(r.fala.posTexto)) acido++; assert.ok(!r.fala.texto.includes(r.fala.posTexto || '§')); }
  assert.ok(acido >= 10, `cutucada em 2º balão: ${acido}`);
  m = undefined; let suave = 0;
  for (let i = 0; i < 40; i++) {
    const r = conversar('quanto gastei este mês?', d, { memory: m, mood: 'suave', now: now + i * 60_000 }); m = r.memoria;
    // 2.3.8: o 2º balão do Suave pode ser o "ah, e…" ou a tangente de TDAH (nunca zoeira)
    if (r.fala.posTexto) { assert.ok(emenda.has(r.fala.posTexto) || /(Enfim, foco!|Voltando: tô aqui\.|Tá, voltei\.|Ok, cabeça de volta no lugar\.|Pronto, foco de novo\.)$/.test(r.fala.posTexto), r.fala.posTexto); assert.ok(!cut.has(r.fala.posTexto)); suave++; }
  }
  assert.ok(suave >= 3 && suave <= 25, `"ah, e…" no Suave: ${suave}`);
  assert.equal(GERADORES.emenda.fala.geral.length % 5, 0);
});

test('nome na frente: "Você" vira "você" (acento no fim da palavra)', () => {
  let m, achou = false;
  // 2.1.3.2: 20 voltas e qualquer frase depois do nome (com 4 voltas dependia da sorte do sorteio e falhava às vezes)
  for (let i = 0; i < 20; i++) { const r = conversar('quanto gastei este mês?', d, { memory: m, mood: 'suave', now: now + i * 60_000, perfil: { apelido: 'Teste' } }); m = r.memoria; if (/^Teste, [a-zà-ú]/.test(r.fala.texto)) achou = true; assert.doesNotMatch(r.fala.texto, /Teste, Você/); }
  assert.ok(achou);
});
