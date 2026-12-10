// 2.8.8 (JF, 10/12: "DeviantArt não é streaming… entra a categoria assinaturas, e dentro tem streaming, games, serviços
// online"): a família Assinaturas. Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CATEGORIES, GRUPOS_CATEGORIA, grupoDaCategoria, linhasPorFamilia } from '../js/engine.js';
import { entender, assinaturasForaDoLugar } from '../js/caos/conversa.js';
import { conversar } from '../js/caos/index.js';
import { categoriaDaMarca } from '../js/caos/notificacao.js';

const cats = DEFAULT_CATEGORIES.map(c => ({ ...c }));
const cat = t => entender(t, { categories: cats }).categoria?.id;

test('a família Assinaturas tem 6 casas, todas categorias do app (30 no total)', () => {
  assert.equal(DEFAULT_CATEGORIES.length, 30);
  for (const id of GRUPOS_CATEGORIA.assinaturas.ids) assert.ok(cats.some(c => c.id === id), id);
  assert.equal(grupoDaCategoria('streaming'), 'assinaturas');
  assert.equal(grupoDaCategoria('mercado'), null);
});

test('cada assinatura cai na sua casa; Streaming fica com filme, série e música', () => {
  assert.equal(cat('paguei 44,90 da netflix'), 'streaming');
  assert.equal(cat('paguei 21,90 do spotify'), 'streaming');
  assert.equal(cat('paguei 20 no patreon'), 'criadores');
  assert.equal(cat('paguei 15 no deviantart'), 'criadores');
  assert.equal(cat('paguei 30 no game pass'), 'assin-jogos');
  assert.equal(cat('paguei 40 na ps plus'), 'assin-jogos');
  assert.equal(cat('paguei 10 no icloud'), 'servicos-online');
  assert.equal(cat('paguei 100 no chatgpt'), 'servicos-online');
  assert.equal(cat('paguei o uber one 19,90'), 'clubes-apps');
  assert.equal(cat('paguei 19,90 do kindle unlimited'), 'leitura');
  assert.equal(cat('comprei 50 de robux'), 'jogos', 'compra dentro do jogo continua em Jogos');
  assert.equal(categoriaDaMarca('DeviantArt'), 'criadores');
  assert.equal(categoriaDaMarca('Netflix'), 'streaming');
});

test('Mês junta a família numa linha, com as de dentro', () => {
  const rows = [
    { id: 'streaming', name: 'Streaming', spentCents: 4000 }, { id: 'criadores', name: 'Criadores e comunidades', spentCents: 3000 },
    { id: 'mercado', name: 'Mercado', spentCents: 5000 }, { id: 'leitura', name: 'Leitura e notícias', spentCents: 0 },
  ];
  const l = linhasPorFamilia(rows);
  assert.equal(l[0].grupo, 'assinaturas');
  assert.equal(l[0].spentCents, 7000);
  assert.deepEqual(l[0].filhos.map(f => f.id), ['streaming', 'criadores']);
  assert.equal(l[1].id, 'mercado');
});

test('o que ficou na casa errada é apontado e o C.A.O.S. propõe arrumar (sem mexer sozinho)', () => {
  const e = (id, cat, note) => ({ id, date: '2026-12-08', month: '2026-12', amountCents: 2000, categoryId: cat, note });
  const expenses = [e('a', 'streaming', 'DeviantArt · via PayPal'), e('b', 'streaming', 'Netflix'), e('c', 'streaming', 'Uber One'), e('d', 'mercado', 'Padaria')];
  assert.deepEqual(assinaturasForaDoLugar(expenses, cats).map(x => [x.expenseId, x.para]), [['a', 'criadores'], ['c', 'clubes-apps']]);
  const dados = { expenses, incomes: [], categories: cats, accounts: [], compromissos: [], planos: [] };
  const opc = { today: '2026-12-10', now: new Date(2026, 11, 10, 15).getTime() };
  const resumo = conversar('Assinaturas do mês', dados, opc).fala;
  assert.match(resumo.texto, /Assinaturas neste mês: R\$\s?60,00/);
  assert.match(resumo.texto, /Quer que eu arrume\?/);
  const arruma = conversar('arruma as assinaturas', dados, opc).fala;
  assert.equal(arruma.acao?.tipo, 'recategorizar');
  assert.equal(arruma.acao.itens.length, 2);
});
