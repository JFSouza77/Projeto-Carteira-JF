// 2.3.6.16 (JF, 30/11: "higienização do carro: lavagem, aspiração, lava-jato"; "completei o óleo"; "vacinação é saúde")
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entender } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const cat = t => entender(t, { categories: DEFAULT_CATEGORIES }).categoria?.id || null;

test('carro: lava-jato, aspiração e óleo do carro em Transporte; óleo de cozinha em Mercado', () => {
  for (const f of ['levei no lava-jato 40', 'aspiração 20', 'completei o óleo 55', 'coloquei óleo no carro 55', 'troca de oleo 200']) assert.equal(cat(f), 'transporte', f);
  for (const f of ['oleo de soja 9', 'azeite 30']) assert.equal(cat(f), 'mercado', f);
});

test('vacina em Saúde', () => {
  for (const f of ['tomei vacina 120', 'vacina da gripe 80']) assert.equal(cat(f), 'saude', f);
});
