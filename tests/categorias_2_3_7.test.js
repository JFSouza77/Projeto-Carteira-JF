// 2.3.7 (JF, 30/11, aprovadas as 5): Banco e taxas, Veículo, Impostos, Doações e dízimo, Filhos e família
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entender } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const cat = t => entender(t, { categories: DEFAULT_CATEGORIES }).categoria?.id || null;

test('as 5 novas pegam as palavras certas, e o ir e vir continua em Transporte', () => {
  const casos = {
    banco: ['casa de cambio 500', 'iof 12', 'anuidade do cartao 40', 'tarifa do banco 30'],
    veiculo: ['troca de oleo 200', 'alinhamento 80', 'seguro do carro 180', 'lavagem do carro 50', 'consertei a marcha da bike 50'],
    impostos: ['ipva 1200', 'iptu 900', 'paguei o imposto de renda 300', 'multa de transito 195', 'das do mei 75'],
    doacoes: ['dizimo 100', 'doei 50 pra ong'],
    familia: ['fralda 80', 'creche 600', 'pensao alimenticia 800'],
    transporte: ['gasolina 200', 'uber 30', 'pedagio 12'],
  };
  for (const [id, frases] of Object.entries(casos)) for (const f of frases) assert.equal(cat(f), id, f);
  assert.notEqual(cat('gastei 50 das compras'), 'impostos', '"das" é preposição');
});

test('toda categoria do app tem ícone e cor', async () => {
  const fs = await import('node:fs');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const css = fs.readFileSync(new URL('../css/styles.css', import.meta.url), 'utf8');
  for (const c of DEFAULT_CATEGORIES) {
    assert.match(html, new RegExp(`id="c-${c.id}"`), `ícone c-${c.id}`);
    assert.match(css, new RegExp(`--cat-${c.id}:`), `cor --cat-${c.id}`);
  }
});
