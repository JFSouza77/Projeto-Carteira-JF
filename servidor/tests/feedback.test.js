// 3.1.9 (JF, 07/12): reporte do "me senti ofendido" / "essa foi boa". Tudo de mentira: KV na memória.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.js';
import { GERADORES } from '../../js/caos/falas.js';

const ORIGEM = 'https://carteira.exemplo.dev';
function kv() {
  const m = new Map();
  return { m, async get(k) { return m.has(k) ? m.get(k) : null; }, async put(k, v) { m.set(k, v); }, async delete(k) { m.delete(k); } };
}
const chamar = async (env, rota, corpo, ip = '10.1.1.1', token) => {
  const r = await worker.fetch(new Request(`https://srv.exemplo${rota}`, { method: 'POST',
    headers: { origin: ORIGEM, 'content-type': 'application/json', 'cf-connecting-ip': ip, ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(corpo) }), env);
  return { status: r.status, j: await r.json() };
};

test('feedback guarda só piada que existe no banco, com a contagem; texto inventado (dado da pessoa) não entra', async () => {
  const env = { ORIGENS: ORIGEM, CARTEIRA_KV: kv() };
  const piada = GERADORES.credito_pesado.fecho.zoeira_leve[0];
  assert.equal((await chamar(env, '/feedback', { tipo: 'ofendeu', evento: 'credito_pesado', humor: 'suave', trechos: [piada, 'Fulano gastou R$ 1.234 no Nubank'] })).status, 200);
  await chamar(env, '/feedback', { tipo: 'gostou', evento: 'credito_pesado', humor: 'acido', trechos: [piada] });
  const resumo = env.CARTEIRA_KV.m.get('feedback:resumo');
  assert.ok(!resumo.includes('Fulano') && !resumo.includes('1.234'));
  const it = Object.values(JSON.parse(resumo)).find(x => x.trecho === piada);
  assert.deepEqual([it.ofendeu, it.gostou, it.humores.suave, it.humores.acido], [1, 1, 1, 1]);
  assert.equal((await chamar(env, '/feedback', { tipo: 'qualquer', trechos: [] })).status, 400);
  // relatório: só com a conta do criador
  assert.equal((await chamar(env, '/feedback/relatorio', {})).status, 403);
});
