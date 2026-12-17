// 4.0.3 (JF, 17/12): Pix "Para GOWD" de um jogo da Epic Games ia sem categoria; agora vai em Jogos, com o aviso, e a
// Epic Games lembra das Recompensas Epic (5% de volta). Valores inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES, createCartao } from '../js/engine.js';
import { dicaDaCompra, notaDoPrint } from '../js/caos/economia.js';
import { categoriaPeloNome, seguirPagamento } from '../js/caos/conversa.js';

const dados = { expenses: [], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, transferencias: [] };
const falar = t => conversar(t, dados, { today: '2026-12-17', now: Date.parse('2026-12-17T12:00'), mood: 'suave', memory: {}, rng: () => 0.3 }).fala;

test('Pix pra GOWD vai em Jogos, com o nome em maiúscula e o aviso', () => {
  const f = falar('pix de 7,40 pra gowd');
  assert.equal(f.intent, 'registrar_gasto');
  assert.equal(f.acao.categoryId, 'jogos');
  assert.equal(f.acao.note, 'GOWD');
  assert.match(f.texto, /Epic Games recebe por ela/);
  assert.match(f.texto, /trocar a categoria/);
});

test('Epic Games vai em Jogos e lembra das Recompensas Epic', () => {
  const f = falar('gastei 12,30 na epic games');
  assert.equal(f.acao.categoryId, 'jogos');
  assert.equal(f.acao.note, 'Epic Games');
  assert.match(f.texto, /de 5% a 20% em Recompensas Epic/);
});

test('dica da compra (print) também reconhece GOWD e Epic', () => {
  assert.match(dicaDaCompra({ texto: 'GOWD', expenses: [], data: '2026-12-17' }), /GOWD/);
  assert.match(dicaDaCompra({ texto: 'Epic Games Store', expenses: [], data: '2026-12-17' }), /Recompensas Epic/);
});

test('vizinhas não mudaram: mercado continua mercado', () => {
  assert.equal(falar('gastei 30 no mercado').acao.categoryId, 'mercado');
});

// 4.0.4 (JF, 17/12): o mesmo comprovante, pago no crédito e sem forma escrita: Jogos, nota GOWD, pergunta "pagou como?"
// e o aviso não chama de Pix. Valores inventados.
test('comprovante da GOWD sem forma escrita: Jogos, pergunta a forma, aviso sem "Pix"', () => {
  const r = { estabelecimento: 'GOWD', valor_centavos: 1110, forma: '', pagamento: '' };
  assert.equal(categoriaPeloNome(r.estabelecimento, DEFAULT_CATEGORIES), 'jogos');
  assert.equal(notaDoPrint(r), 'GOWD');
  const accounts = [createCartao({ bank: 'Banco Teste', limiteCents: 100000, fechamentoDia: 3, vencimentoDia: 10 }, { id: 'c1' })];
  const s = seguirPagamento({ tipo: 'registrar_gasto', amountCents: 1110, categoryId: 'jogos', date: '2026-12-17', note: 'GOWD' }, { accounts, expenses: [], incomes: [], categories: DEFAULT_CATEGORIES });
  assert.ok(s.sugestoes.includes('Crédito'));
  const aviso = dicaDaCompra({ texto: 'GOWD', expenses: [], data: '2026-12-17' });
  assert.match(aviso, /^Pagamento pra GOWD/);
  assert.doesNotMatch(aviso, /\bPix\b/);
});

// 4.0.5 (JF, 17/12, print dos Pontos Steam): a Steam lembra que os pontos não viram desconto. Valores inventados.
test('Steam: dica dos pontos, sem pegar o Steam Deck', () => {
  assert.match(dicaDaCompra({ texto: 'Steam', expenses: [], data: '2026-12-17' }), /20 Pontos Steam.*nem dá desconto/ /* 3.1.2: texto novo, conferido na internet */);
  const f = falar('gastei 21,90 na steam');
  assert.equal(f.acao.categoryId, 'jogos');
  assert.match(f.texto, /Pontos Steam/);
  assert.doesNotMatch(dicaDaCompra({ texto: 'Steam Deck', expenses: [], data: '2026-12-17' }) || '', /Pontos Steam/);
});
