// 2.9.9.8.2 (JF, 15/12, prints do pedido da Amazon: "pode até não aparecer o que eu comprei… o C.A.O.S. pode perguntar").
// Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { lojaOnline, parcelasDoPrint, notaComProduto, jurosDoPrint } from '../js/caos/economia.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';
import { esquemaImagem } from '../servidor/worker.js';

const dados = { accounts: [], expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, transferencias: [], compromissos: [] };
const acao = { tipo: 'registrar_gasto', amountCents: 6990, categoryId: 'compras', date: '2026-11-28', note: 'Amazon', forma: 'credito', parcelas: 5, limiteModo: 'total' };
const responde = (texto) => conversar(texto, dados, { today: '2026-12-15', memory: { aguardando: { tipo: 'produto_print', acao, loja: 'Amazon', em: Date.now() } }, mood: 'suave', rng: () => 0.3, perfil: {} }).fala;

test('loja online, parcelas e produto lidos do print', () => {
  assert.equal(lojaOnline('Amazon'), 'amazon');
  assert.equal(lojaOnline('Mercado Livre · Fone'), 'mercado livre');
  assert.equal(lojaOnline('Padaria Exemplo'), null);
  assert.equal(parcelasDoPrint({ parcelas: 5 }), 5);
  assert.equal(parcelasDoPrint({ pagamento: 'Mastercard final 1234 em 5x de R$ 13,98' }), 5);
  assert.equal(parcelasDoPrint({ pagamento: 'Pix' }), 1);
  assert.equal(notaComProduto('Amazon', 'Fone de ouvido'), 'Amazon · Fone de ouvido');
  assert.equal(notaComProduto('Amazon', ''), 'Amazon');
  assert.deepEqual(jurosDoPrint({ pagamento: 'Mastercard final 1234, 5x de R$ 14,00 sem juros' }), { sem: true });
  assert.equal(jurosDoPrint({ pagamento: 'Mastercard final 1234' }), null);
});

test('"o que você comprou?": a resposta vira descrição e categoria, sem perder o parcelado', () => {
  const f = responde('um livro');
  assert.equal(f.acao.note, 'Amazon · livro');
  assert.equal(f.acao.categoryId, 'educacao');
  assert.equal(f.acao.parcelas, 5);
  assert.equal(f.acao.amountCents, 6990);
  assert.equal(f.acao.date, '2026-11-28');
});

test('"Pular" mantém o gasto como estava', () => {
  const f = responde('Pular');
  assert.deepEqual(f.acao, acao);
});

test('o servidor pede parcelas e produto na leitura do print', () => {
  const e = esquemaImagem(['compras']);
  assert.ok(e.required.includes('parcelas') && e.required.includes('produto'));
  assert.ok(e.properties.tipo.enum.includes('pedido'));
});

// JF, 15/12: "ele não pode perguntar em qual cartão foi… tem gente que não tem cartão da Amazon, não dá pra tratar
// exceção como regra": o final escrito no print acha o cartão que já foi ligado a ele; sem ligação, pergunta uma vez.
import { finalDoCartao, lerPagamento, seguirPagamento } from '../js/caos/conversa.js';

test('final do cartão no print', () => {
  assert.equal(finalDoCartao('Mastercard terminando em 4321'), '4321');
  assert.equal(finalDoCartao('Crédito Nubank •••• 4321'), '4321');
  assert.equal(finalDoCartao('cartão final 4321'), '4321');
  assert.equal(finalDoCartao('paguei 1234 reais no pix'), null);
});

test('cartão já ligado ao final: escolhe sem perguntar; sem ligação: pergunta qual termina com ele', () => {
  const cartoes = [{ id: 'loja', tipo: 'cartao', bank: 'Cartão Loja' }, { id: 'nu', tipo: 'cartao', bank: 'Nubank' }];
  const ligado = [{ ...cartoes[0], finais: ['4321'] }, cartoes[1]];
  assert.deepEqual(lerPagamento('Mastercard terminando em 4321', ligado), { final: '4321', accountId: 'loja', forma: 'credito' });
  const acao = { tipo: 'registrar_gasto', amountCents: 6996, categoryId: 'compras', date: '2026-11-28', note: 'Amazon', parcelas: 5, limiteModo: 'total', juros: { sem: true }, ...lerPagamento('Mastercard terminando em 4321', cartoes), forma: 'credito' };
  const s = seguirPagamento(acao, { accounts: cartoes });
  // 3.1.5.3 (JF, 22/12): a pergunta agora também oferece o cartão novo ("Não achei cartão com final 4321. É um destes…")
  assert.match(s.fato, /final 4321/);
  assert.ok(s.sugestoes.includes('Cartão novo (final 4321)'));
  assert.equal(s.aguardar.acao.final, '4321');
  // quem não tem cartão de loja: o final não acha nada e nada é inventado
  assert.equal(lerPagamento('Mastercard terminando em 4321', cartoes).accountId, undefined);
});
