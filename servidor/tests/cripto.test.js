// 2.9.0 (JF, 10/12): cotação das criptos 3 vezes por dia, sem IA. Dados de mentira no formato da CoinGecko.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { buscarCriptos, atualizarCriptosSeHora, mercadoRota } from '../worker.js';

function kv() {
  const m = new Map();
  return { m, get: async k => (m.has(k) ? m.get(k) : null), put: async (k, v) => { m.set(k, v); }, delete: async k => { m.delete(k); } };
}
function geckoFalso({ falhar = false } = {}) {
  const chamadas = [];
  const f = async (url, init) => {
    chamadas.push({ url: String(url), init });
    if (falhar) return new Response('erro', { status: 429 });
    if (String(url).includes('coinbase')) return new Response('erro', { status: 500 });
    return new Response(JSON.stringify({
      bitcoin: { brl: 512345.67, brl_24h_change: -1.234 },
      ethereum: { brl: 18000.5, brl_24h_change: 2.5 },
      dogecoin: { brl: 0.95 },
      tether: { brl: 'x' },
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  return { f, chamadas };
}

test('busca as 10 moedas numa chamada só e guarda preço em reais e variação de 24h', async () => {
  const { f, chamadas } = geckoFalso();
  const r = await buscarCriptos(f, new Date('2026-12-10T11:05:00Z'), 'chave-de-mentira');
  assert.equal(chamadas.length, 1);
  assert.match(chamadas[0].url, /simple\/price\?ids=bitcoin,ethereum,.*litecoin&vs_currencies=brl&include_24hr_change=true/);
  assert.equal(chamadas[0].init.headers['x-cg-demo-api-key'], 'chave-de-mentira');
  assert.deepEqual(r.precos.BTC, { brl: 512345.67, var24h: -1.23 });
  assert.deepEqual(r.precos.DOGE, { brl: 0.95 });
  assert.ok(!r.precos.USDT, 'preço estranho fica de fora');
  const sem = geckoFalso();
  await buscarCriptos(sem.f);
  assert.ok(!('x-cg-demo-api-key' in sem.chamadas[0].init.headers), 'sem chave, sem cabeçalho');
});

test('roda às 8h, 14h e 20h de Brasília, uma vez por turno, todo dia', async () => {
  const env = { CARTEIRA_KV: kv() };
  const { f, chamadas } = geckoFalso();
  assert.equal(await atualizarCriptosSeHora(env, new Date('2026-12-12T10:50:00Z'), f), null, 'sábado 7h50: antes do 1º turno');
  assert.ok(await atualizarCriptosSeHora(env, new Date('2026-12-12T11:05:00Z'), f), 'sábado 8h05: roda');
  assert.equal(await atualizarCriptosSeHora(env, new Date('2026-12-12T15:30:00Z'), f), null, '12h30: mesmo turno');
  assert.ok(await atualizarCriptosSeHora(env, new Date('2026-12-12T17:10:00Z'), f), '14h10: 2º turno');
  assert.ok(await atualizarCriptosSeHora(env, new Date('2026-12-12T23:20:00Z'), f), '20h20: 3º turno');
  assert.equal(chamadas.length, 3);
  assert.equal(JSON.parse(env.CARTEIRA_KV.m.get('cripto:resumo')).precos.ETH.brl, 18000.5);
});

test('CoinGecko fora do ar: não apaga a última cotação e só tenta no próximo turno', async () => {
  const env = { CARTEIRA_KV: kv() };
  await env.CARTEIRA_KV.put('cripto:resumo', JSON.stringify({ atualizadoEm: 'antes', precos: { BTC: { brl: 1 } } }));
  const { f, chamadas } = geckoFalso({ falhar: true });
  await assert.rejects(atualizarCriptosSeHora(env, new Date('2026-12-10T17:05:00Z'), f));
  assert.equal(await atualizarCriptosSeHora(env, new Date('2026-12-10T17:20:00Z'), f), null);
  assert.equal(chamadas.length, 2, 'não martela a API (2.9.0.2: uma na CoinGecko e uma na Coinbase)');
  assert.equal(JSON.parse(env.CARTEIRA_KV.m.get('cripto:resumo')).atualizadoEm, 'antes');
});

test('/mercado entrega as criptos junto', async () => {
  const env = { ORIGENS: 'https://carteira.exemplo.dev', CARTEIRA_KV: kv() };
  await env.CARTEIRA_KV.put('mercado:resumo', JSON.stringify({ atualizadoEm: '2026-12-10T13:10:00Z', moedas: { USD: { atual: 5.48 } } }));
  await env.CARTEIRA_KV.put('cripto:resumo', JSON.stringify({ atualizadoEm: '2026-12-10T17:05:00Z', precos: { BTC: { brl: 500000, var24h: 1 } } }));
  const r = await worker.fetch(new Request('https://srv/mercado', { headers: { origin: 'https://carteira.exemplo.dev' } }), env);
  const j = await r.json();
  assert.equal(j.moedas.USD.atual, 5.48);
  assert.equal(j.cripto.precos.BTC.brl, 500000);
});

test('2.9.0.1: sem cripto guardada, o /mercado tenta na hora (1 vez por hora) e mostra o motivo da falha', async () => {
  const env = { ORIGENS: 'https://carteira.exemplo.dev', CARTEIRA_KV: kv() };
  await env.CARTEIRA_KV.put('mercado:resumo', JSON.stringify({ atualizadoEm: '2026-12-10T13:10:00Z', moedas: {} }));
  const ruim = geckoFalso({ falhar: true });
  const r1 = await mercadoRota(env, ruim.f);
  assert.match(r1.criptoFalha.erro, /CoinGecko 429/);
  await mercadoRota(env, ruim.f);
  assert.equal(ruim.chamadas.length, 2, 'não tenta de novo dentro da hora (2.9.0.2: CoinGecko + Coinbase, uma vez)');
  env.CARTEIRA_KV.m.delete('cripto:espera'); // passou 1 hora
  const bom = geckoFalso();
  const r2 = await mercadoRota(env, bom.f);
  assert.equal(r2.cripto.precos.BTC.brl, 512345.67);
  assert.ok(!r2.criptoFalha && !env.CARTEIRA_KV.m.has('cripto:falha'));
});

test('2.9.0.1: falha no turno tenta de novo 1 hora depois, no mesmo turno', async () => {
  const env = { CARTEIRA_KV: kv() };
  await assert.rejects(atualizarCriptosSeHora(env, new Date('2026-12-10T17:05:00Z'), geckoFalso({ falhar: true }).f));
  env.CARTEIRA_KV.m.delete('cripto:espera'); // passou 1 hora
  assert.ok(await atualizarCriptosSeHora(env, new Date('2026-12-10T18:10:00Z'), geckoFalso().f));
});

test('2.9.0.2: CoinGecko recusa (403) → preço da Coinbase, sem variação de 24h', async () => {
  const chamadas = [];
  const f = async url => {
    chamadas.push(String(url));
    if (String(url).includes('coingecko')) return new Response('nao', { status: 403 });
    return new Response(JSON.stringify({ data: { currency: 'BRL', rates: { BTC: '0.000002', ETH: '0.00005', USD: '0.18' } } }), { status: 200 });
  };
  const r = await buscarCriptos(f, new Date('2026-12-10T22:00:00Z'));
  assert.equal(r.fonte, 'Coinbase');
  assert.deepEqual(r.precos.BTC, { brl: 500000 });
  assert.deepEqual(r.precos.ETH, { brl: 20000 });
  assert.ok(chamadas[1].includes('api.coinbase.com/v2/exchange-rates?currency=BRL'));
  const ambas = async u => new Response('x', { status: String(u).includes('coingecko') ? 403 : 451 });
  await assert.rejects(buscarCriptos(ambas), /CoinGecko 403; Coinbase 451/);
});
