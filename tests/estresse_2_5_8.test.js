// 2.5.8 (JF, 07/12: "teste de estresse… incoerências, brechas, falhas de interpretação, erros de português"):
// o que o teste de estresse do Wally achou e ficou corrigido. Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { entender, numerosPorExtenso, moedaDoTexto } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES, createAccount, parseAmount } from '../js/engine.js';
import { lerValor } from '../js/extrato.js';

const ent = t => entender(t, { categories: DEFAULT_CATEGORIES });
const conta = createAccount({ bank: 'Banco Teste', balanceCents: 100000 }, { now: new Date(2026, 11, 1) });
const base = { expenses: [], incomes: [], accounts: [conta], categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [] };
const now = Date.UTC(2026, 11, 7, 15);

test('valor: jeito americano, número gigante e lixo', () => {
  assert.equal(parseAmount('1,234.56'), 123456);
  assert.equal(parseAmount('1.234,56'), 123456);
  assert.equal(parseAmount('9'.repeat(30)), null);
  assert.equal(parseAmount('1,2,3'), null);
  assert.equal(lerValor('9'.repeat(30)), null);
  assert.equal(ent('gastei 1,234.56 no mercado').valor, 123456);
});

test('erros de escrita comuns caem na categoria certa', () => {
  const casos = { 'abasteci 100': 'transporte', 'abastesi 100': 'transporte', 'gastei 25 no ifod': 'delivery', 'almosso 25': 'restaurante',
    'lanxe 15': 'restaurante', 'gastei 50 de gazolina': 'transporte', 'farmasia 30': 'saude', 'gastei 30 no supermecado': 'mercado' };
  for (const [t, cat] of Object.entries(casos)) {
    const r = ent(t);
    assert.equal(r.intent, 'registrar_gasto', t);
    assert.equal(r.categoria?.id, cat, t);
  }
  assert.equal(ent('resebi 3000 de salário').intent, 'registrar_entrada');
});

test('número por extenso: só quando é dinheiro', () => {
  assert.equal(numerosPorExtenso('gastei trinta reais no mercado'), 'gastei 30 reais no mercado');
  assert.equal(numerosPorExtenso('gastei dois mil e quinhentos reais'), 'gastei 2500 reais');
  assert.equal(numerosPorExtenso('comprei um tenis de duzentos'), 'comprei um tenis de 200');
  assert.equal(numerosPorExtenso('faz sete dias'), 'faz sete dias');
  assert.equal(numerosPorExtenso('dois de dezembro'), 'dois de dezembro');
  assert.equal(numerosPorExtenso('recebi 10 mil'), 'recebi 10 mil');
  assert.equal(ent('gastei trinta reais no mercado').valor, 3000);
  assert.equal(ent('paguei mil reais de aluguel').valor, 100000);
  assert.equal(ent('recebi 10 mil de bônus').valor, 1000000);
});

test('"como tá meu mês?", "tô no vermelho?", "tô devendo?" têm resposta', () => {
  assert.equal(ent('como tá meu mês').intent, 'previsao');
  assert.equal(ent('to no vermelho?').intent, 'saldo');
  assert.equal(ent('tô no negativo').intent, 'saldo');
  assert.equal(ent('tô devendo?').intent, 'alertas');
});

test('moeda de fora: nunca anota "US$ 20" como "R$ 20"', () => {
  assert.equal(moedaDoTexto('gastei 20 dólares na steam'), 'USD');
  assert.equal(moedaDoTexto('paguei 30 € no hotel'), 'EUR');
  assert.equal(moedaDoTexto('gastei 20 no mercado'), null);
  // sem cotação: pergunta quanto deu em reais e espera o valor
  const r = conversar('gastei 20 dolares na steam', base, { now });
  assert.match(r.fala.texto, /Foi em dólar \(US\$ 20,00\)\. Quanto deu em reais\?/);
  assert.ok(!r.fala.acao);
  const r2 = conversar('108,40', base, { now: now + 1000, memory: r.memoria });
  assert.match(r2.fala.texto, /R\$\s108,40/);
  assert.doesNotMatch(r2.fala.texto, /R\$\s20,00/);
  // com cotação: converte e avisa do IOF e do spread
  const comCot = { ...base, mercado: { moedas: { USD: { atual: 5.4 } } } };
  const r3 = conversar('gastei 20 dolares na steam no pix', comCot, { now });
  assert.match(r3.fala.texto, /US\$ 20,00 dá uns R\$\s108,00 pela cotação de hoje/);
  assert.equal(r3.fala.acao.amountCents, 10800);
  assert.match(r3.fala.acao.note, /US\$ 20,00/);
  assert.doesNotMatch(r3.fala.texto, /IOF/); // no Pix não tem IOF de cartão
  const r4 = conversar('recebi 100 dolares', comCot, { now });
  assert.equal(r4.fala.acao.amountCents, 54000);
  assert.match(r4.fala.texto, /US\$ 100,00 dá uns R\$\s540,00/);
});
