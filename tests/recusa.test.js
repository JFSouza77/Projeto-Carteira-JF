// 3.3.0 (JF, 08/12: "meu cartão foi recusado; se eu mando o print, ele anota mesmo recusado"): compra recusada não vira gasto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ehRecusa, printRecusado, fatoDaRecusa } from '../js/caos/recusa.js';
import { conversar, memoriaInicial, reagir } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const dados = { expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, accounts: [], budgets: {} };
const fala = (f, humor = 'normal') => conversar(f, dados, { today: '2026-12-08', memory: memoriaInicial(), humor, mood: humor, rng: () => 0.5 }).fala;

test('reconhece o jeito que os bancos escrevem a recusa', () => {
  for (const t of ['Compra recusada', 'Transação negada', 'Pagamento não autorizado', 'Saldo insuficiente', 'Compra não aprovada', 'Limite insuficiente', 'Payment declined']) assert.ok(ehRecusa(t), t);
  for (const t of ['Compra aprovada', 'Pagamento realizado', 'Pix enviado', 'recusei o convite']) assert.ok(!ehRecusa(t), t);
});

test('print: vale o campo do servidor, o resumo da IA ou a legenda', () => {
  assert.ok(printRecusado({ recusado: true }));
  assert.ok(printRecusado({ resumo: 'Notificação de compra recusada no cartão' }));
  assert.ok(printRecusado({ resumo: 'Notificação do banco' }, 'olha, recusou'));
  assert.ok(!printRecusado({ recusado: false, resumo: 'Comprovante de compra aprovada' }));
});

test('o fato traz o número e onde conferir', () => {
  const t = fatoDaRecusa({ valorCents: 8740, onde: 'Mercado Teste' });
  assert.match(t, /não anotei nada \(R\$ 87,40 em Mercado Teste\)/);
  assert.match(t, /Contas/);
});

test('no chat: "meu cartão foi recusado" não propõe gasto e brinca', () => {
  for (const h of ['suave', 'normal', 'acido']) {
    const f = fala('gastei 87 no mercado mas o cartão foi recusado', h);
    assert.equal(f.intent, 'cartao_recusado');
    assert.equal(f.acao ?? null, null);
    assert.match(f.texto, /não anotei nada \(R\$ 87,00\)/);
  }
  assert.equal(fala('gastei 30 no mercado').intent, 'registrar_gasto'); // o gasto normal segue igual
  assert.notEqual(fala('recusei o convite pro jantar').intent, 'cartao_recusado');
});

test('evento cartao_recusado (print no chat) sai com a piada e o fato', () => {
  const { fala: f } = reagir([{ type: 'cartao_recusado', dica: fatoDaRecusa({ valorCents: 5000 }) }], { mood: 'suave', memory: memoriaInicial(), now: Date.now(), rng: () => 0.5 });
  assert.match(f.texto, /recus|não passou|disse não|travou/i);
  assert.match(f.texto, /R\$ 50,00/);
});
