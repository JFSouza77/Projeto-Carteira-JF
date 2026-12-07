// 2.3.5.9 (André, amigo do JF, 19/11: "ele calcula CDI? a conta rende todo dia, atualiza sozinho?"): estimativa pelo
// CDI, por mês e por dia útil, sem mexer no saldo. E "2 mil" vale R$ 2.000 (antes virava R$ 2,00).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { entender } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES, createAccount } from '../js/engine.js';

const conta = createAccount({ bank: 'Banco Teste', balanceCents: 500000, rendeCdiPct: 100 }, { now: new Date(2026, 10, 1) });
const d = { expenses: [], incomes: [], accounts: [conta], categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [], mercado: { cdi: { valor: 14.9 } } };
const now = Date.UTC(2026, 10, 19, 15);
const ent = t => entender(t, { categories: DEFAULT_CATEGORIES });

test('"quanto rende minha conta?" estima pelo CDI e não mexe no saldo', () => {
  const r = conversar('quanto rende minha conta?', d, { now });
  assert.equal(r.fala.intent, 'rende_conta');
  assert.match(r.fala.texto, /Banco Teste \(100% do CDI\): uns R\$\s58,\d\d por mês/);
  assert.match(r.fala.texto, /não mexo no seu saldo sozinho/);
  assert.ok(!r.fala.acao);
  const r2 = conversar('quanto rende 10 mil a 110% do CDI', d, { now });
  assert.match(r2.fala.texto, /R\$\s10\.000,00 a 110% do CDI/);
  const semCdi = conversar('quanto rende minha conta?', { ...d, mercado: null }, { now });
  assert.match(semCdi.fala.texto, /Só me falta o CDI/);
});

test('"mil" no valor', () => {
  assert.equal(ent('gastei 2 mil no aluguel').valor, 200000);
  assert.equal(ent('recebi 1,5 mil de salário').valor, 150000);
  assert.equal(ent('gastei 3 mil e 500 no carro').valor, 350000);
  assert.equal(ent('recebi 2.500 de salário').valor, 250000);
});

// 2.5.8 (pedido do André, 19/11; ok do JF): "rendeu desde que você atualizou o saldo", em dia útil, sem mexer no saldo.
import { diasUteisEntre, rendeuDesde, cdiEmUso } from '../js/engine.js';

test('dias úteis pulam fim de semana e feriado nacional', () => {
  // sexta 13/11/2026 → segunda 16/11 (domingo 15/11 é feriado, mas já é domingo): 1 dia útil
  assert.equal(diasUteisEntre(new Date(2026, 10, 13, 9).getTime(), new Date(2026, 10, 16, 20).getTime()), 1);
  // quinta 19/11 → sexta 20/11 (Consciência Negra): 0
  assert.equal(diasUteisEntre(new Date(2026, 10, 19).getTime(), new Date(2026, 10, 20).getTime()), 0);
  // Carnaval 2027: segunda 08/02 e terça 09/02; sexta 05/02 → quarta 10/02 = só a quarta
  assert.equal(diasUteisEntre(new Date(2027, 1, 5).getTime(), new Date(2027, 1, 10).getTime()), 1);
  // mesmo dia ou data no futuro: 0
  assert.equal(diasUteisEntre(new Date(2026, 11, 7).getTime(), new Date(2026, 11, 7, 23).getTime()), 0);
  assert.equal(diasUteisEntre(new Date(2026, 11, 9).getTime(), new Date(2026, 11, 7).getTime()), 0);
});

test('rendeuDesde: estimativa pelo menor saldo, nunca em cartão, nunca muda a conta', () => {
  const c = Object.freeze(createAccount({ bank: 'Banco Teste', balanceCents: 1000000, rendeCdiPct: 100 }, { now: new Date(2026, 10, 30, 10) }));
  const agora = new Date(2026, 11, 7, 10).getTime(); // 30/11 (seg) → 07/12 (seg): 5 dias úteis
  const r = rendeuDesde(c, 1000000, 14.9, agora);
  assert.equal(r.diasUteis, 5);
  assert.ok(r.cents > 2600 && r.cents < 2800, String(r.cents)); // ~R$ 27
  assert.equal(rendeuDesde(c, 500000, 14.9, agora).cents < r.cents, true); // gastou depois: base menor
  assert.equal(rendeuDesde({ ...c, rendeCdiPct: null }, 1000000, 14.9, agora), null);
  assert.equal(rendeuDesde({ ...c, tipo: 'cartao' }, 1000000, 14.9, agora), null);
  assert.equal(rendeuDesde(c, 1000000, null, agora), null);
  assert.equal(rendeuDesde(c, -50, 14.9, agora), null);
});

test('CDI em uso: o mais recente, igual em Contas e na conversa', () => {
  const perfil = { cdiAnualPct: 15, cdiEm: Date.UTC(2026, 11, 6) };
  const mercado = { cdi: { valor: 14.9 }, atualizadoEm: '2026-12-01T10:00:00Z' };
  assert.equal(cdiEmUso(perfil, mercado).valor, 15);
  assert.equal(cdiEmUso({ cdiAnualPct: 15, cdiEm: Date.UTC(2026, 10, 1) }, mercado).valor, 14.9);
  assert.equal(cdiEmUso(null, null), null);
  const d2 = { ...d, perfil, mercado, accounts: [createAccount({ bank: 'Banco Teste', balanceCents: 500000, rendeCdiPct: 100 }, { now: new Date(2026, 11, 1, 10) })] };
  const r = conversar('quanto rende minha conta?', d2, { now: new Date(2026, 11, 7, 10).getTime() });
  assert.match(r.fala.texto, /CDI em 15% ao ano/);
  assert.match(r.fala.texto, /já deve ter rendido uns R\$\s[\d,]+ desde que você atualizou o saldo \(4 dias úteis\)/);
});
