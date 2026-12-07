// 2.6.2 (JF, 07/12): 4 caras extras por emoção, alternando a cada mensagem sem repetir a anterior.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carasDaEmocao, varianteDaMsg, EMOCOES_COM_VARIACAO, VARIACOES_POR_EMOCAO } from '../js/avatar_variantes.js';
import { EMO_DA_FORMA } from '../js/avatar.js';

test('toda emoção usada por uma forma tem 4 caras extras, completas e diferentes entre si', () => {
  for (const emo of new Set(Object.values(EMO_DA_FORMA))) {
    assert.ok(EMOCOES_COM_VARIACAO.includes(emo), `faltou a emoção ${emo}`);
    const caras = carasDaEmocao(emo);
    assert.equal(caras.length, VARIACOES_POR_EMOCAO);
    for (const c of caras) assert.ok(c.olhoE.d && c.olhoD.d && c.boca, emo);
    assert.equal(new Set(caras.map(c => JSON.stringify(c))).size, 4, `${emo} tem cara repetida`);
  }
  for (const emo of EMOCOES_COM_VARIACAO) assert.equal(new Set(carasDaEmocao(emo).map(c => JSON.stringify(c))).size, 4, emo);
  // as emoções do Perfil também (vão pra lá pelo exportar_caras_perfil.cjs)
  for (const emo of ['furia', 'desafio', 'nojo', 'ansiedade', 'vergonha', 'inveja', 'nostalgia', 'esperanca']) assert.ok(EMOCOES_COM_VARIACAO.includes(emo), emo);
  assert.equal((VARIACOES_POR_EMOCAO + 1) % 5, 0, 'com a cara original, 5 por emoção (regra do 0 ou 5)');
});

test('mensagens seguidas nunca repetem a cara', () => {
  for (let i = 0; i < 40; i++) assert.notEqual(varianteDaMsg(i), varianteDaMsg(i + 1));
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(varianteDaMsg), [0, 1, 2, 3, 4, 0]);
});
