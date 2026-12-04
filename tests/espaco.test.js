// 2.4.1 (JF: Pessoal × Empresa, etapa 1): cada espaço no seu banco; o Pessoal continua no "carteira-jf" de sempre
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ESPACOS, espacoAtual, escolherEspaco } from '../js/espaco.js';

test('o Pessoal fica no banco de sempre e a Empresa num banco separado', () => {
  assert.equal(ESPACOS.pessoal.db, 'carteira-jf');
  assert.equal(ESPACOS.empresa.db, 'carteira-jf-empresa');
});

test('sem storage (ou com valor estranho) abre o Pessoal', () => {
  assert.equal(espacoAtual(), 'pessoal');
  const mem = {};
  globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  try {
    escolherEspaco('empresa');
    assert.equal(espacoAtual(), 'empresa');
    mem['carteira-espaco'] = 'qualquer';
    assert.equal(espacoAtual(), 'pessoal');
    assert.throws(() => escolherEspaco('outro'));
  } finally {
    delete globalThis.localStorage;
  }
});

test('o db.js abre o banco do espaço; na Empresa entra-se pelo Pessoal e a sincronia vai pela rota dela', () => {
  const db = readFileSync(new URL('../js/db.js', import.meta.url), 'utf8');
  assert.match(db, /const DB_NAME = ESPACOS\[espacoAtual\(\)\]\.db;/);
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /if \(espacoAtual\(\) !== 'pessoal'\) \{ err\.textContent = 'Entre na conta pelo espaço Pessoal/);
  // 2.5.0: a Empresa usa a conta do Pessoal, mas o pacote no servidor é outro (rota própria; servidor velho dá 404)
  assert.match(app, /espelharContaDoPessoal/);
  const conta = readFileSync(new URL('../js/conta.js', import.meta.url), 'utf8');
  assert.match(conta, /espacoAtual\(\) === 'empresa' \? '\/sync\/empresa' : '\/sync'/);
  assert.match(conta, /e\.status === 404 && espacoAtual\(\) === 'empresa'/);
});
