// 2.3.9 (JF, 30/11: "troquei o óleo com 57.400 km… ele tem que perguntar qual quilometragem e ajudar a planejar a próxima";
// "completar não é trocar"): o caderno do carro, guardado no perfil
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { conversar } from '../js/caos/index.js';
import { lerKm, proximaTrocaOleo } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const now = Date.UTC(2026, 11, 4, 15);
const d = { expenses: [], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [], planos: [] };
const fala = (t, perfil = {}, memory) => conversar(t, d, { now, perfil, memory });

test('lê o km de vários jeitos', () => {
  assert.equal(lerKm('com 57.400 km'), 57400);
  assert.equal(lerKm('57400 km'), 57400);
  assert.equal(lerKm('57 mil km'), 57000);
  assert.equal(lerKm('22.619 quilômetros'), 22619);
  assert.equal(lerKm('gastei 30'), null);
});

test('"troquei o óleo 250" anota o gasto em Veículo e pergunta o km; a resposta vai pro caderno', () => {
  const r1 = fala('troquei o óleo 250');
  assert.equal(r1.fala.acao.categoryId, 'veiculo');
  assert.equal(r1.fala.acao.pedirKmOleo, true); // a pergunta do km vem depois do Confirmar (o Chat pergunta)
  const mem = { ...r1.memoria, aguardando: { tipo: 'km_oleo', em: now } }; // o que o Chat guarda ao perguntar
  const r2 = fala('57.400', {}, mem);
  assert.deepEqual([r2.fala.acao.tipo, r2.fala.acao.km], ['carro_oleo', 57400]);
  assert.match(r2.fala.texto, /67\.400 km/);
});

test('km e valor na mesma frase: o gasto é o valor e o km vai junto', () => {
  const a = fala('troquei o óleo com 57.400 km por 250').fala.acao;
  assert.equal(a.amountCents, 25000);
  assert.equal(a.carroOleo.km, 57400);
});

test('a etiqueta antiga: data dita e prazo vencido avisam pra levar no mecânico', () => {
  const a = fala('troquei o óleo em 02/06/2023 com 22.619 km').fala.acao;
  assert.deepEqual([a.tipo, a.km, a.data], ['carro_oleo', 22619, '2023-06-02']);
  const p = { carro: { oleo: { km: 22619, data: '2023-06-02' } } };
  assert.match(fala('o carro está com 57.400 km', p).fala.texto, /passou 24\.781 km.*mecânico/);
  assert.match(fala('quando troco o óleo?', p).fala.texto, /32\.619 km/);
});

test('completar o óleo explica e não recomeça a contagem', () => {
  const f = fala('completei o óleo 55').fala;
  assert.match(f.texto, /Completar só repõe o nível/);
  assert.equal(f.acao?.carroOleo, undefined);
  assert.equal(proximaTrocaOleo({}, '2026-12-04'), null);
});

// 2.3.9.1 (JF, 30/11, item 9): lembrete semanal de olhar o nível do óleo
test('lembrete do óleo: pergunta o dia, liga num dia, desliga e "não precisa" não vira "não entendi"', async () => {
  const { conversar } = await import('../js/caos/index.js');
  const d = { expenses: [], incomes: [], accounts: [], categories: [] };
  const fala = (q, perfil) => conversar(q, d, { now: Date.UTC(2026, 11, 4, 15), perfil }).fala;
  assert.ok(!fala('quero um lembrete do óleo').acao);
  assert.deepEqual(fala('Lembrete toda quarta').acao, { tipo: 'carro_lembrete', dia: 3 });
  assert.match(fala('lembrete todo sábado').texto, /todo sábado/);
  assert.deepEqual(fala('desliga o lembrete do óleo', { carro: { lembreteOleo: 3 } }).acao, { tipo: 'carro_lembrete', dia: null });
  assert.match(fala('Não precisa').texto, /mudar de ideia/);
  assert.ok(!fala('lembrete toda segunda do aluguel').acao);
});

test('o lembrete da noite (sw.js) lê o dia do óleo do perfil', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /lembreteOleo === new Date\(\)\.getDay\(\)/);
});
