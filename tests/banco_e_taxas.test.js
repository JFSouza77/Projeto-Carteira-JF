// 2.3.6.18 (JF, 30/11: "casa de câmbio em moradia? isso é área de banco, finanças"): câmbio e taxas de banco em Contas
// (até a categoria "Banco e taxas" chegar em dezembro)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entender } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const cat = t => entender(t, { categories: DEFAULT_CATEGORIES }).categoria?.id || null;

test('câmbio e taxas de banco vão pra Banco e taxas, não pra Moradia', () => {
  // 3.1.3 (JF, 18/12): "comprei dolar 500" virou compra de moeda (transferência, não gasto); a casa de câmbio continua em Banco e taxas
  for (const f of ['comprei dolar 500', 'comprei euro na casa de cambio 1000'])
    assert.equal(entender(f, { categories: DEFAULT_CATEGORIES }).intent, 'cambio', f);
  for (const f of ['casa de cambio 500', 'tarifa do banco 30', 'anuidade do cartao 40', 'iof 12', 'juros do cheque especial 80', 'taxa de saque 6'])
    assert.equal(cat(f), 'banco', f); // 2.3.7: categoria própria (antes em Contas)
  assert.equal(cat('aluguel da casa 1200'), 'moradia');
  assert.equal(cat('troquei o cambio 900'), 'veiculo');
  assert.equal(cat('tarifa do onibus 5'), 'transporte');
});
