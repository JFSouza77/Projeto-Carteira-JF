// 2.8.7 (JF, 10/12): notificação do banco colada no Chat, nome da loja limpo, atalhos curtos e o "Rapaz…" sem chamamento.
// Dados inventados (cartão final 4321, valores de mentira).
import test from 'node:test';
import assert from 'node:assert/strict';
import { lerNotificacao, limparNomeLoja, notaDaLoja } from '../js/caos/notificacao.js';
import { lerAtalho, responderAtalho, ATALHOS_CHAT } from '../js/caos/atalhos.js';
import { conversar, ajeitarRapaz } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES, createCartao } from '../js/engine.js';

const NOTIF = 'Compra no crédito aprovada\nSua compra no cartão final 4321 no valor de R$ 27,50, dia 08/12/2026 às 20:05, em PAYPAL *DEVIANTART New York USA, foi aprovada.';
const cats = DEFAULT_CATEGORIES.map(c => ({ ...c }));
const cartao = createCartao({ bank: 'C6 Bank', limiteCents: 200000, fechamentoDia: 3, vencimentoDia: 11 }, { id: 'c6' });
const opc = { today: '2026-12-10', now: new Date(2026, 11, 10, 15).getTime() };

test('lê a notificação: valor, data, hora, crédito, final e a loja separada do lugar', () => {
  const n = lerNotificacao(NOTIF, '2026-12-10');
  assert.equal(n.valorCents, 2750);
  assert.equal(n.data, '2026-12-08');
  assert.equal(n.hora, '20:05');
  assert.equal(n.forma, 'credito');
  assert.equal(n.final, '4321');
  assert.equal(n.recusada, false);
  assert.equal(n.loja.nome, 'DeviantArt');
  assert.equal(n.loja.via, 'PayPal');
  assert.equal(n.loja.internacional, true);
  assert.equal(notaDaLoja(n.loja), 'DeviantArt · via PayPal · New York, EUA');
});

test('texto que não é notificação de compra não vira notificação', () => {
  assert.equal(lerNotificacao('quanto gastei este mês?', '2026-12-10'), null);
  assert.equal(lerNotificacao('Seu boleto vence amanhã', '2026-12-10'), null);
});

test('nomes da fatura ficam limpos', () => {
  assert.equal(limparNomeLoja('APPLE.COM/BILL SAO PAU').nome, 'Apple');
  assert.equal(limparNomeLoja('AmazonPrimeBR SAO PAU').nome, 'Amazon Prime');
  assert.equal(limparNomeLoja('SHOPEE *SHOPEEVIP SAO P').nome, 'Shopee');
  assert.equal(limparNomeLoja('PAYPAL *ROBLOXCORPO SA').nome, 'Roblox');
});

test('a notificação colada no Chat vira proposta de gasto no cartão, em Criadores e comunidades', () => {
  const dados = { expenses: [], incomes: [], categories: cats, accounts: [cartao], compromissos: [], planos: [] };
  const r = conversar(NOTIF, dados, opc);
  const a = r.fala.acao;
  assert.equal(a?.tipo, 'registrar_gasto');
  assert.equal(a.amountCents, 2750);
  assert.equal(a.date, '2026-12-08');
  assert.equal(a.forma, 'credito');
  assert.equal(a.accountId, 'c6');
  assert.equal(a.categoryId, 'criadores'); // 2.8.8 (JF): DeviantArt não é streaming
  assert.match(a.note, /DeviantArt/);
  assert.match(r.fala.texto, /IOF/);
});

test('notificação recusada não vira gasto', () => {
  const dados = { expenses: [], incomes: [], categories: cats, accounts: [cartao], compromissos: [], planos: [] };
  const r = conversar('Sua compra de R$ 80,00 no cartão final 4321 foi recusada.', dados, opc);
  assert.notEqual(r.fala.acao?.tipo, 'registrar_gasto');
});

test('atalhos: são 10 e cada um é entendido (o de parcelados e o de contas têm resposta própria)', () => {
  assert.equal(ATALHOS_CHAT.length % 5, 0);
  for (const t of ['Resumo do mês', 'Gastos por categoria', 'Gastos que se destacam', 'Gastos no fim de semana', 'Gastos no Pix', 'Comparar faturas']) {
    assert.ok(lerAtalho(t, cats), t);
  }
  assert.equal(lerAtalho('gastos no mercado', cats), null, 'categoria fica com a resposta de categoria');
  assert.equal(lerAtalho('Compras parceladas', cats), null);
});

test('atalhos respondem com a conta feita, curto', () => {
  const e = (date, v, cat, note, x = {}) => ({ id: `${date}${v}`, date, amountCents: v, categoryId: cat, note, accountId: 'c6', forma: 'credito', ...x });
  const expenses = [
    e('2026-12-01', 4000, 'delivery', 'iFood'), e('2026-12-06', 3000, 'delivery', 'Pizzaria via iFood'),
    e('2026-12-05', 2000, 'transporte', 'Uber'), e('2026-12-08', 1000, 'mercado', 'Padaria', { forma: 'pix', accountId: null }),
  ];
  const dados = { expenses, incomes: [], categories: cats, accounts: [cartao] };
  const ifood = responderAtalho(lerAtalho('Gastos no iFood', cats), dados, '2026-12-10');
  assert.match(ifood.fato, /R\$\s?70,00, 2 vezes/);
  const resumo = responderAtalho(lerAtalho('Resumo do mês', cats), dados, '2026-12-10');
  assert.match(resumo.fato, /^Dezembro de 2026 até agora: R\$\s?100,00 em 4 gastos/);
  const fds = responderAtalho(lerAtalho('Gastos no fim de semana', cats), dados, '2026-12-10'); // 05 e 06/12/2026: sábado e domingo
  assert.match(fds.fato, /R\$\s?50,00/);
  const pix = responderAtalho(lerAtalho('Gastos no Pix', cats), dados, '2026-12-10');
  assert.match(pix.fato, /R\$\s?10,00, 1 vez/);
  assert.equal(responderAtalho(lerAtalho('Gastos no Burger King', cats), dados, '2026-12-10'), null, 'loja nunca anotada segue o caminho de sempre');
});

test('Rapaz…: pula a linha e não chama a pessoa de novo', () => {
  assert.equal(ajeitarRapaz('Rapaz… criador, dia 11 é depois de amanhã'), 'Rapaz…\nDia 11 é depois de amanhã');
  assert.equal(ajeitarRapaz('Rapaz... meu brother, olha isso'), 'Rapaz…\nOlha isso');
});

// 2.9.9.7 (JF, 14/12, notificação do Mercado Pago na tela de bloqueio): "Você pagou <loja> / Debitamos R$ X da sua conta"
// é gasto no débito; nome de posto grudado cai em Transporte; no print, o banco do app diz de qual conta saiu.
test('notificação "Você pagou… Debitamos… da sua conta" vira gasto no débito', async () => {
  const { categoriaPeloNome, lerPagamento } = await import('../js/caos/conversa.js');
  const { pagamentoDoPrint } = await import('../js/caos/economia.js');
  const { createAccount } = await import('../js/engine.js');
  const n = lerNotificacao('Você pagou Postolua\nDebitamos R$ 45,50 da sua conta.', '2026-12-14');
  assert.equal(n.valorCents, 4550);
  assert.equal(n.forma, 'debito');
  assert.equal(n.loja.nome, 'Postolua');
  assert.equal(categoriaPeloNome('Postolua', cats), 'transporte');
  assert.equal(categoriaPeloNome('Postagem', cats), null);
  const mp = createAccount({ bank: 'Mercado Pago', balanceCents: 1000 }, { id: 'mp' });
  const inter = createAccount({ bank: 'Inter', balanceCents: 1000 }, { id: 'inter' });
  const pp = pagamentoDoPrint({ forma: 'debito', pagamento: 'Debitamos da sua conta', banco: 'Mercado Pago' });
  assert.equal(lerPagamento(pp.print, [mp, inter]).accountId, 'mp');
  // no crédito o banco do print não escolhe conta corrente. 2.9.9.8: o banco entra no crédito pra achar o CARTÃO dele;
  // sem cartão desse banco, fica sem conta (nunca cai na corrente)
  assert.equal(lerPagamento(pagamentoDoPrint({ forma: 'credito', pagamento: '', banco: 'Mercado Pago' }).print, [mp, inter]).accountId, undefined);
});
