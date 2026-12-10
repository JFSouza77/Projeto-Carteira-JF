// 2.8.9 (JF, 10/12, depois do André "recém-nascido"): o app só abre com o cadastro completo: apelido e uma data de
// nascimento que faça sentido (5 a 110 anos). A senha (conta na nuvem) continua opcional.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cadastroCompleto, lerAniversario, IDADE_MAXIMA } from '../js/engine.js';

const HOJE = '2026-12-10';

test('cadastro completo: apelido e data de verdade', () => {
  assert.equal(cadastroCompleto({ apelido: 'Ana', aniversario: '1995-03-05' }, HOJE), true);
  assert.equal(cadastroCompleto(null, HOJE), false);
  assert.equal(cadastroCompleto({ apelido: 'Ana', aniversario: null }, HOJE), false, 'sem data');
  assert.equal(cadastroCompleto({ apelido: '', aniversario: '1995-03-05' }, HOJE), false, 'sem apelido');
  assert.equal(cadastroCompleto({ apelido: null, pulou: true }, HOJE), false, 'quem pulou antes tem que se cadastrar');
  assert.equal(cadastroCompleto({ apelido: 'Ana', aniversario: '2026-11-30' }, HOJE), false, 'recém-nascido não tem cartão');
  assert.equal(cadastroCompleto({ apelido: 'Ana', aniversario: '1900-01-01' }, HOJE), false, 'mais de 110 anos');
  assert.equal(cadastroCompleto({ apelido: 'Ana', aniversario: '2030-01-01' }, HOJE), false, 'data no futuro');
});

test('a data digitada no Chat passa pelo mesmo filtro', () => {
  assert.equal(lerAniversario('05/03/1995', HOJE), '1995-03-05');
  assert.equal(lerAniversario('10/12/2026', HOJE), null);
  assert.equal(lerAniversario('10/12/2025', HOJE), null);
  assert.equal(lerAniversario('01/01/1910', HOJE), null);
  assert.equal(IDADE_MAXIMA, 110);
});
