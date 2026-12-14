// 2.9.9.8.1 (JF, 14/12, notificação do C6: "o Microsoft 365 vem no meio do mês e eu sempre esqueço"). Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerNotificacao } from '../js/caos/notificacao.js';
import { categoriaPeloNome } from '../js/caos/conversa.js';
import { propostaDeAssinatura } from '../js/caos/economia.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const aviso = 'Compra no crédito aprovada Sua compra no cartão final 4321 no valor de R$ 27,50, dia 14/12/2026 às 04:40, em Microsoft*Microsoft 36 Sao Paulo    BRA, foi aprovada.';

test('nome cortado pelo banco ("Microsoft*Microsoft 36") é Microsoft 365, não Xbox', () => {
  const n = lerNotificacao(aviso, '2026-12-14');
  assert.equal(n.loja.nome, 'Microsoft 365');
  assert.equal(n.valorCents, 2750);
  assert.equal(n.forma, 'credito');
  assert.equal(categoriaPeloNome('Microsoft*Microsoft 36 Sao Paulo', DEFAULT_CATEGORIES), 'servicos-online');
  // o Xbox continua jogo
  assert.equal(lerNotificacao('Compra no crédito aprovada no valor de R$ 27,50 em MICROSOFT*XBOX', '2026-12-14').loja.nome, 'Microsoft/Xbox');
});

test('assinatura lida vira proposta de compromisso, a partir do mês que vem', () => {
  const p = propostaDeAssinatura({ amountCents: 2750, categoryId: 'servicos-online', date: '2026-12-14', note: 'Microsoft 365', accountId: 'c1' });
  assert.equal(p.acao.tipo, 'criar_compromisso');
  assert.deepEqual([p.acao.nome, p.acao.valorCents, p.acao.dia, p.acao.inicioMes, p.acao.vezes], ['Microsoft 365', 2750, 14, '2027-01', null]);
  assert.match(p.texto, /Compromissos/);
});

test('sem proposta: já é compromisso, não é assinatura ou é parcelado', () => {
  const g = { amountCents: 2750, categoryId: 'servicos-online', date: '2026-12-14', note: 'Microsoft 365' };
  assert.equal(propostaDeAssinatura(g, { compromissos: [{ nome: 'Microsoft 365', valorCents: 2750, categoryId: 'servicos-online' }] }), null);
  assert.equal(propostaDeAssinatura({ ...g, categoryId: 'mercado', note: 'Padaria Exemplo' }), null);
  assert.equal(propostaDeAssinatura({ ...g, parcelas: 3 }), null);
});
