// 3.2.0 (JF, 07/12): o C.A.O.S. reconhece nick ofensivo, igual ao Perfil, e não repete o nome.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nomeImproprio, AVISO_NOME_IMPROPRIO } from '../js/caos/nome.js';
import { conversar, memoriaInicial } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

test('nome sexual, palavrão e xingamento são recusados, mesmo disfarçados', () => {
  for (const n of ['Pika', 'p1k4', 'Piiikaaa', 'fdp', 'Idiota', 'Otário', 'caralho', 'xvideos123', 'filho da puta', 'Anal Silva']) {
    assert.equal(nomeImproprio(n), true, n);
  }
});

test('nome comum passa, inclusive os que parecem (Picasso, Rolando, Analu) e sobrenome Pinto', () => {
  for (const n of ['João', 'Débora', 'Cassia', 'Picasso', 'Rolando', 'Analu', 'Cuca', 'Maria Pinto', 'Ana Rola', 'JF', '']) {
    assert.equal(nomeImproprio(n), false, n);
  }
});

test('a exceção do JF ("Carro Pika") vale só com esse nome exato', () => {
  assert.equal(nomeImproprio('Carro Pika'), false);
  assert.equal(nomeImproprio('carro.pika'), false);
  assert.equal(nomeImproprio('Carro P1ka'), true);
  assert.equal(nomeImproprio('Pika do Carro'), true);
});

test('apelido de amigo ("corno", "vagabundo") não é barrado: é tratamento que o JF libera', () => {
  assert.equal(nomeImproprio('Corno'), false);
  assert.equal(nomeImproprio('Vagabundo'), false);
});

const dados = { expenses: [], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, budgets: {}, compromissos: [] };
test('"me chama de <ofensivo>" não vira proposta e ele não repete o nome', () => {
  for (const frase of ['me chama de pika', 'pode me chamar de p1r0c4', 'me chama de idiota', 'Me chama de FDP', 'me chama de carro pika']) {
    const r = conversar(frase, dados, { today: '2026-12-07', memory: memoriaInicial(), humor: 'normal', rng: () => 0.5 });
    if (frase.includes('carro pika')) { assert.equal(r.fala.acao?.tipo, 'mudar_apelido', frase); continue; }
    assert.ok(!r.fala.acao, frase);
    assert.ok(r.fala.texto.includes(AVISO_NOME_IMPROPRIO), r.fala.texto);
    assert.ok(!/pika|piroca|p1r0c4/i.test(r.fala.texto), r.fala.texto);
  }
  const ok = conversar('me chama de Gu', dados, { today: '2026-12-07', memory: memoriaInicial(), humor: 'normal', rng: () => 0.5 });
  assert.equal(ok.fala.acao?.tipo, 'mudar_apelido');
});

test('o filtro está ligado no começo, na conta nova e no servidor', () => {
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.ok((app.match(/nomeImproprio\(/g) || []).length >= 3);
  assert.ok(readFileSync(new URL('../servidor/worker.js', import.meta.url), 'utf8').includes('nomeImproprio(apelido)'));
  assert.ok(AVISO_NOME_IMPROPRIO.length > 10);
});
