// 3.2.8 (JF, 08/12): o C.A.O.S. aprende rotinas de compra (a feira a cada 15 dias, na sexta). Valores inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aprenderRotinas, comentarioDaRotina, avisoDeRotina, textoRotinas } from '../js/caos/rotinas.js';

const CATS = [{ id: 'mercado', name: 'Mercado' }, { id: 'lazer', name: 'Lazer' }];
const somar = (iso, n) => new Date(new Date(`${iso}T12:00:00`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
let n = 0;
const g = (date, cents, categoryId = 'mercado', note = '') => ({ id: `e${++n}`, date, amountCents: cents, categoryId, note });

// sextas a cada 14 dias (02/10/2026 é sexta), com padaria no meio
const SEXTAS = ['2026-10-02', '2026-10-16', '2026-10-30', '2026-11-13', '2026-11-27'];
const VALORES = [13370, 17210, 14480, 16630, 15550];
const base = () => [
  ...SEXTAS.map((d, i) => g(d, VALORES[i])),
  g('2026-10-07', 1240), g('2026-10-21', 890), g('2026-11-04', 1510), g('2026-11-18', 730),
];

test('aprende a feira quinzenal na sexta', () => {
  const [r] = aprenderRotinas(base(), CATS, '2026-12-01');
  assert.equal(r.categoryId, 'mercado');
  assert.equal(r.nome, 'feira');
  assert.equal(r.cadaDias, 14);
  assert.equal(r.diaSemana, 5);
  assert.equal(r.minCents, 13370);
  assert.equal(r.maxCents, 17210);
  assert.equal(r.ultima, '2026-11-27');
  assert.equal(r.proxima, '2026-12-11');
});

test('feira extra no meio não quebra o ritmo', () => {
  const r = aprenderRotinas([...base(), g('2026-11-05', 9120)], CATS, '2026-12-01');
  assert.equal(r[0].cadaDias, 14);
});

test('sem repetição, não inventa rotina', () => {
  assert.deepEqual(aprenderRotinas([g('2026-11-02', 15000), g('2026-11-25', 8000)], CATS, '2026-12-01'), []);
  assert.match(textoRotinas([], CATS, '2026-12-01'), /Ainda não peguei/);
});

test('ao anotar a feira no dia: "entendi, é a feira"', () => {
  const t = comentarioDaRotina({ categoryId: 'mercado', amountCents: 15120, date: '2026-12-11' }, base(), CATS);
  assert.match(t, /Entendi, é a feira, né\?/);
  assert.match(t, /a cada 15 dias, na sexta/);
  assert.match(t, /dentro do seu normal \(de R\$ 134 a R\$ 172\)/);
  assert.match(t, /Não esquece de anotar/);
});

test('feira acima do normal diz quanto passou', () => {
  const t = comentarioDaRotina({ categoryId: 'mercado', amountCents: 21210, date: '2026-12-11' }, base(), CATS);
  assert.match(t, /acima do seu normal/);
  assert.match(t, /R\$ 40,00 a mais/);
});

test('feira extra antes da hora soma o mês', () => {
  const t = comentarioDaRotina({ categoryId: 'mercado', amountCents: 8000, date: '2026-12-02' }, base(), CATS);
  assert.match(t, /Feira extra antes da hora\?/);
  assert.match(t, /R\$ 80,00/);
});

test('gasto pequeno ou de outra categoria não comenta', () => {
  assert.equal(comentarioDaRotina({ categoryId: 'mercado', amountCents: 1200, date: '2026-12-11' }, base(), CATS), null);
  assert.equal(comentarioDaRotina({ categoryId: 'lazer', amountCents: 15000, date: '2026-12-11' }, base(), CATS), null);
});

test('excluirId ignora o próprio lançamento (Lançar grava antes de comentar)', () => {
  const nova = g('2026-12-11', 15120);
  const t = comentarioDaRotina({ categoryId: 'mercado', amountCents: 15120, date: '2026-12-11' }, [...base(), nova], CATS, { excluirId: nova.id });
  assert.match(t, /Entendi, é a feira/);
});

test('no dia da feira lembra; no dia seguinte pergunta como foi', () => {
  assert.match(avisoDeRotina(base(), CATS, '2026-12-11'), /Hoje é dia de feira, né\?/);
  assert.equal(avisoDeRotina(base(), CATS, '2026-12-09'), null); // quarta, fora do dia
  const depois = [...base(), g('2026-12-11', 15120)];
  assert.match(avisoDeRotina(depois, CATS, '2026-12-12'), /E a feira de ontem, como foi\? Deu R\$ 151,20, dentro do seu normal/);
});

test('"o que você aprendeu de mim?" lista as rotinas', () => {
  const t = textoRotinas(base(), CATS, '2026-12-01');
  assert.match(t, /Feira: a cada 15 dias, na sexta/);
  assert.match(t, /11\/12/);
});

test('no chat: "gastei 151 na feira" comenta a rotina e "o que você aprendeu de mim?" responde', async () => {
  const { conversar, memoriaInicial } = await import('../js/caos/index.js');
  const { DEFAULT_CATEGORIES } = await import('../js/engine.js');
  const dados = { expenses: base(), incomes: [], categories: DEFAULT_CATEGORIES, accounts: [], budgets: {} };
  const fala = f => conversar(f, dados, { today: '2026-12-11', memory: memoriaInicial(), humor: 'normal', rng: () => 0.5 }).fala.texto;
  assert.match(fala('gastei 151 na feira'), /Entendi, é a feira, né\?/);
  assert.match(fala('o que você aprendeu de mim?'), /Feira: a cada 15 dias, na sexta/);
});
