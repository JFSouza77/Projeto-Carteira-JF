// 4.2.2 (vídeo do parcelado, 22/11): as 3 perguntas só quando o parcelado pesa. Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { perguntasDoParcelado } from '../js/caos/parcelado.js';
import { conversar, memoriaInicial } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES, createAccount, createIncome } from '../js/engine.js';

const now = new Date(2026, 11, 10, 14);
const nu = { ...createAccount({ bank: 'Nubank', balanceCents: 0 }, { now }), tipo: 'cartao', limiteCents: 800000, fechamentoDia: 3, vencimentoDia: 10 };
const cof = createAccount({ bank: 'Nubank', balanceCents: 150000, subtipo: 'cofrinho' }, { now });
const renda = v => ['2026-09-05', '2026-10-05', '2026-11-05'].map(d => createIncome({ amountCents: v, sourceId: 'salario', date: d }, { now }));
const dados = (v = 300000) => ({ expenses: [], incomes: renda(v), accounts: [nu, cof], categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [] });

test('compra alta em parcelas: 3 perguntas com os números', () => {
  const t = perguntasDoParcelado(dados(), { valorCents: 240000, parcelas: 10 }, '2026-12-10');
  assert.match(t, /precisa agora/);
  assert.match(t, /10x de R\$\s240,00/);
  assert.match(t, /8% da sua renda média/);
  assert.match(t, /R\$\s1\.500,00 que sai rápido/);
});

test('compra pequena só pesa quando passa de 30% da renda', () => {
  assert.equal(perguntasDoParcelado(dados(), { valorCents: 30000, parcelas: 3 }, '2026-12-10'), null);
  assert.match(perguntasDoParcelado(dados(30000), { valorCents: 90000, parcelas: 2 }, '2026-12-10'), /150% da sua renda média/);
  assert.equal(perguntasDoParcelado(dados(), { valorCents: 240000, parcelas: 1 }, '2026-12-10'), null, 'à vista não pergunta');
});

test('no Chat: a geladeira em 10x pergunta; o celular em 12x não vira conta de todo mês', () => {
  const fala = f => conversar(f, dados(), { today: '2026-12-10', memory: memoriaInicial(), now: now.getTime(), rng: () => 0.5 }).fala.texto;
  assert.match(fala('comprei uma geladeira de 2400 em 10x no nubank'), /3 perguntas rápidas/);
  assert.doesNotMatch(fala('comprei um celular de 1500 em 12x no nubank'), /conta de todo mês/);
  assert.match(fala('paguei a conta do celular de 80 no pix'), /conta de todo mês/);
  assert.doesNotMatch(fala('gastei 300 no mercado no nubank'), /3 perguntas/);
});

test('Lançar mostra as mesmas perguntas (3.1.6.7)', async () => {
  const { readFile } = await import('node:fs/promises');
  const js = await readFile(new URL('../js/telas/lancar.js', import.meta.url), 'utf8');
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(js, /perguntasDoParcelado\(dados\(\)/);
  assert.match(html, /id="parcelas-perguntas"/);
});

// 4.2.4 (janela de sexta 01/01): "3x de 100" anotava R$ 3,00; o número de parcelas não é valor
import { acharValor } from '../js/caos/conversa.js';
test('Nx de V: o total é N × V; com outro valor no texto, vale ele', () => {
  assert.equal(acharValor('comprei em 3x de 100 no carne'), 30000);
  assert.equal(acharValor('comprei um sofa em 10x de 150'), 150000);
  assert.equal(acharValor('gastei 1200 em 10x de 120'), 120000);
  assert.equal(acharValor('em 12x um celular de 1500'), 150000);
  assert.equal(acharValor('parcelei em 3 vezes de 50'), 15000);
  assert.equal(acharValor('gastei 45 no mercado'), 4500);
});

test('carnê e crediário não perguntam do limite do cartão; carne de açougue pergunta', () => {
  const fala = f => conversar(f, dados(), { today: '2026-12-10', memory: memoriaInicial(), now: now.getTime(), rng: () => 0.5 }).fala.texto;
  assert.match(fala('comprei em 3x de 100 no carnê'), /R\$\s300,00/);
  assert.doesNotMatch(fala('comprei em 3x de 100 no carnê'), /limite/);
  assert.match(fala('comprei 2 kg de carne em 2x de 40 no nubank'), /limite/);
});

test('"N coisas de V cada" é N × V', () => {
  assert.equal(acharValor('comprei 3 camisetas de 30 cada'), 9000);
  assert.equal(acharValor('2 ingressos por 80 cada'), 16000);
  // sem "cada" pode ser o total: quem decide é a conversa (o entender), não o acharValor sozinho
  const fala = conversar('comprei 2 pizzas de 45', dados(), { today: '2026-12-10', memory: memoriaInicial(), now: now.getTime(), rng: () => 0.5 }).fala.texto;
  assert.match(fala, /R\$\s45,00/);
  assert.match(conversar('comprei 3 camisetas de 30 cada', dados(), { today: '2026-12-10', memory: memoriaInicial(), now: now.getTime(), rng: () => 0.5 }).fala.texto, /R\$\s90,00/);
});
