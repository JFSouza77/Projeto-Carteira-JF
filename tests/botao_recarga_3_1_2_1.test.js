// 3.1.2.1 (pendência do JF): botão "Recarregar" no cartão de transporte, em Contas. O botão só pergunta o valor e manda
// pro Chat a frase "recarreguei X no <nome do cartão>"; este teste segura que essa frase, com o nome que aparece na
// tela (o apelido, ou o nome do cartão), vira a proposta de recarga certa. Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES, createAccount, ehCartaoTransporte } from '../js/engine.js';

const nu = { ...createAccount({ bank: 'Nubank', balanceCents: 90000 }, { id: 'nu' }), balanceAt: 0 };
const cartao = (bank, nickname = '', extra = {}) => ({ ...createAccount({ bank, nickname, balanceCents: 500, ...extra }, { id: 'bus' }), balanceAt: 0 });
const falar = (t, accounts) => conversar(t, { expenses: [], incomes: [], accounts, categories: DEFAULT_CATEGORIES, compromissos: [], transferencias: [], planos: [], metas: [] },
  { today: '2026-12-18', now: Date.parse('2026-12-18T05:00:00'), mood: 'suave', memory: {}, rng: () => 0.3 });

test('a frase do botão Recarregar vira recarga do cartão certo, saindo do banco', () => {
  for (const c of [cartao('Cartão GV (GVBus)'), cartao('Jaé (Rio)'), cartao('Bilhete Único (SP)', 'Meu BU')]) {
    assert.ok(ehCartaoTransporte(c), c.bank);
    const r = falar(`recarreguei 27,50 no ${c.nickname || c.bank}`, [c, nu]);
    assert.equal(r.fala.intent, 'carregar_app', c.bank);
    const a = r.fala.acao;
    assert.equal(a.amountCents, 2750); assert.equal(a.creditaId, 'bus'); assert.equal(a.accountId, 'nu'); assert.equal(a.categoryId, 'transporte');
  }
});

test('o botão existe só pra cartão de transporte e manda a frase pro Chat', () => {
  const contas = readFileSync(new URL('../js/telas/contas.js', import.meta.url), 'utf8');
  assert.match(contas, /ehCartaoTransporte\(a\) \? `<button class="ghost" data-acc-recarga=/);
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /data-acc-recarga/);
  assert.match(app, /enviarPergunta\(`recarreguei \$\{centsToInput\(cents\)\} no \$\{nome\}`\)/);
  assert.ok(!ehCartaoTransporte(nu));
});
