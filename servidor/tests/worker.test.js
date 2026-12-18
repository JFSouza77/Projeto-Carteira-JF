import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { jwtVapid, deveLembrar, agoraNoFuso, endpointValido, mandarLembretes, esquemaImagem, esquemaOfertas } from '../worker.js';

// Tudo de mentira: chave falsa, API simulada (fetch trocado), nada sai pra internet.
const ORIGEM = 'https://carteira.exemplo.dev';
function kv() {
  const m = new Map();
  return {
    m,
    async get(k) { return m.has(k) ? m.get(k) : null; },
    async put(k, v) { m.set(k, v); },
    async delete(k) { m.delete(k); },
    async list({ prefix }) { return { keys: [...m.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }; },
  };
}
const envBase = () => ({ ORIGENS: ORIGEM, ANTHROPIC_API_KEY: 'chave-de-mentira', CARTEIRA_KV: kv(), IA_LIMITE_DIA: '2', IA_TETO_DIA: '100' });
const req = (rota, corpo, origem = ORIGEM) => new Request(`https://srv.exemplo${rota}`, {
  method: corpo ? 'POST' : 'GET', headers: { origin: origem, 'content-type': 'application/json', 'cf-connecting-ip': '1.2.3.4' },
  body: corpo ? JSON.stringify(corpo) : undefined,
});

function simularAPI(resposta) {
  const chamadas = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const u = String(url instanceof Request ? url.url : url);
    if (u.includes('api.anthropic.com')) {
      const headers = new Headers(init?.headers || (url instanceof Request ? url.headers : {}));
      chamadas.push({ url: u, headers, body: JSON.parse(init?.body || '{}') });
      return new Response(JSON.stringify({
        id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', stop_reason: resposta.stop_reason || 'end_turn',
        content: [{ type: 'text', text: resposta.texto }], usage: { input_tokens: 1, output_tokens: 1 },
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return original(url, init);
  };
  return { chamadas, restaurar: () => { globalThis.fetch = original; } };
}

test('saúde mostra o que está configurado, sem revelar chave', async () => {
  const r = await worker.fetch(req('/saude'), envBase());
  const j = await r.json();
  assert.deepEqual(j, { ok: true, ia: true, push: false });
});

test('origem fora da lista é barrada', async () => {
  const r = await worker.fetch(req('/ia/perguntar', { pergunta: 'oi' }, 'https://malandro.exemplo'), envBase());
  assert.equal(r.status, 403);
});

test('pergunta vai com o modelo, o fallback e SÓ o resumo agregado', async () => {
  const api = simularAPI({ texto: 'Você gastou R$ 100,00.' });
  try {
    const env = envBase();
    const r = await worker.fetch(req('/ia/perguntar', { pergunta: 'como estou?', humor: 'acido', resumo: { gastoTotalCentavos: 10000 } }), env);
    assert.equal(r.status, 200);
    assert.equal((await r.json()).texto, 'Você gastou R$ 100,00.');
    assert.equal(r.headers.get('access-control-allow-origin'), ORIGEM);
    const c = api.chamadas[0];
    assert.equal(c.body.model, 'claude-opus-5-5');
    assert.equal(c.body.fallbacks, 'default');
    assert.match(c.headers.get('anthropic-beta') || '', /server-side-fallback-2026-07-01/);
    assert.equal(c.body.output_config.effort, 'low');
    assert.match(c.body.messages[0].content, /gastoTotalCentavos/);
    assert.equal(c.body.tools[0].name, 'web_search'); // 15/11: a conversa pode pesquisar na web
    assert.equal(c.body.tools[0].max_uses, 2);
  } finally {
    api.restaurar();
  }
});

test('limite diário por endereço', async () => {
  const api = simularAPI({ texto: 'ok' });
  try {
    const env = envBase();
    for (let i = 0; i < 2; i++) assert.equal((await worker.fetch(req('/ia/perguntar', { pergunta: `oi ${i}` }), env)).status, 200);
    assert.equal((await worker.fetch(req('/ia/perguntar', { pergunta: 'oi 3' }), env)).status, 429);
  } finally {
    api.restaurar();
  }
});

test('recusa da IA vira resposta educada', async () => {
  const api = simularAPI({ texto: '', stop_reason: 'refusal' });
  try {
    const j = await (await worker.fetch(req('/ia/perguntar', { pergunta: 'x' }), envBase())).json();
    assert.match(j.texto, /não posso/i);
  } finally {
    api.restaurar();
  }
});

test('imagem: pede JSON no esquema e devolve campos limpos', async () => {
  const api = simularAPI({ texto: JSON.stringify({ tipo: 'nota_fiscal', valor_centavos: 4590, data: '2026-11-04', estabelecimento: 'Mercado Exemplo', categoria: 'mercado', resumo: 'Nota do mercado.', confianca: 'alta' }) });
  try {
    const r = await worker.fetch(req('/ia/imagem', { imagem: 'aGVsbG8=', tipo: 'image/jpeg', categorias: [{ id: 'mercado', nome: 'Mercado' }, { id: 'X; DROP', nome: 'ruim' }] }), envBase());
    const j = await r.json();
    assert.equal(j.valor_centavos, 4590);
    assert.equal(j.categoria, 'mercado');
    const c = api.chamadas[0];
    assert.equal(c.body.output_config.format.type, 'json_schema');
    assert.deepEqual(c.body.output_config.format.schema.properties.categoria.enum, ['mercado', '']);
    assert.equal(c.body.messages[0].content[0].source.media_type, 'image/jpeg');
  } finally {
    api.restaurar();
  }
  assert.equal(esquemaImagem([]).additionalProperties, false);
});

test('push: só aceita serviços de push conhecidos', () => {
  assert.ok(endpointValido('https://fcm.googleapis.com/fcm/send/abc'));
  assert.ok(endpointValido('https://web.push.apple.com/QWER'));
  assert.ok(!endpointValido('http://fcm.googleapis.com/x'));
  assert.ok(!endpointValido('https://169.254.169.254/latest'));
  assert.ok(!endpointValido('https://exemplo.com/push'));
});

test('push: JWT do VAPID é assinado e confere com a chave pública', async () => {
  const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const env = { VAPID_PRIVATE_JWK: JSON.stringify(await crypto.subtle.exportKey('jwk', par.privateKey)), VAPID_CONTATO: 'mailto:teste@exemplo.dev' };
  const jwt = await jwtVapid('https://web.push.apple.com/abc', env, 1_000_000);
  const [c, p, s] = jwt.split('.');
  const claims = JSON.parse(Buffer.from(p, 'base64url'));
  assert.deepEqual(claims, { aud: 'https://web.push.apple.com', exp: 1_000_000 + 43200, sub: 'mailto:teste@exemplo.dev' });
  const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, par.publicKey, Buffer.from(s, 'base64url'), new TextEncoder().encode(`${c}.${p}`));
  assert.ok(ok);
});

test('push: lembra depois do horário, uma vez por dia, no fuso da pessoa', () => {
  // 23:40 UTC = 20:40 em São Paulo
  const d = new Date(Date.UTC(2026, 10, 5, 23, 40));
  assert.deepEqual(agoraNoFuso('America/Sao_Paulo', d), { dia: '2026-11-05', minutos: 20 * 60 + 40 });
  assert.equal(deveLembrar({ hora: '20:30', fuso: 'America/Sao_Paulo', ultimo: '' }, d), '2026-11-05');
  assert.equal(deveLembrar({ hora: '21:00', fuso: 'America/Sao_Paulo', ultimo: '' }, d), null);
  assert.equal(deveLembrar({ hora: '20:30', fuso: 'America/Sao_Paulo', ultimo: '2026-11-05' }, d), null);
});

test('push: cron manda o toque vazio e apaga inscrição que sumiu', async () => {
  const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const env = { CARTEIRA_KV: kv(), VAPID_PUBLIC_KEY: 'PUB', VAPID_PRIVATE_JWK: JSON.stringify(await crypto.subtle.exportKey('jwk', par.privateKey)) };
  await env.CARTEIRA_KV.put('sub:a', JSON.stringify({ endpoint: 'https://fcm.googleapis.com/a', hora: '20:00', fuso: 'America/Sao_Paulo', ultimo: '' }));
  await env.CARTEIRA_KV.put('sub:b', JSON.stringify({ endpoint: 'https://fcm.googleapis.com/b', hora: '20:00', fuso: 'America/Sao_Paulo', ultimo: '' }));
  const enviados = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    enviados.push({ url, init });
    return new Response(null, { status: String(url).endsWith('/b') ? 410 : 201 });
  };
  try {
    const r = await mandarLembretes(env, new Date(Date.UTC(2026, 10, 5, 23, 40)));
    assert.equal(r.enviados, 1);
    assert.equal(enviados[0].init.body, undefined); // sem conteúdo: o servidor não sabe nada dos gastos
    assert.match(enviados[0].init.headers.authorization, /^vapid t=.+, k=PUB$/);
    assert.equal(JSON.parse(env.CARTEIRA_KV.m.get('sub:a')).ultimo, '2026-11-05');
    assert.ok(!env.CARTEIRA_KV.m.has('sub:b'));
  } finally {
    globalThis.fetch = original;
  }
});

test('a IA online usa a mesma identidade do C.A.O.S. do app', async () => {
  const { SISTEMA_CONVERSA } = await import('../worker.js');
  assert.match(SISTEMA_CONVERSA, /Central de Análises e Observações Sistêmicas/);
  assert.match(SISTEMA_CONVERSA, /criado por JF/);
  assert.match(SISTEMA_CONVERSA, /Projeto Perfil JF/);
});

test('comparar bancos: só nomes e CDI vão pra IA; responde texto', async () => {
  const api = simularAPI({ texto: 'Pelo que sei, o Nubank paga 100% do CDI. Confira no app.' });
  try {
    const r = await worker.fetch(req('/ia/bancos', { bancos: ['Nubank', 'PicPay'], cdi: 10.65, saldo: 99999 }), envBase());
    assert.equal(r.status, 200);
    assert.match((await r.json()).texto, /Nubank/);
    const conteudo = api.chamadas[0].body.messages[0].content;
    assert.match(conteudo, /Nubank, PicPay/);
    assert.match(conteudo, /10\.65%/);
    assert.doesNotMatch(conteudo, /99999/, 'saldo nunca vai pro servidor da IA');
    assert.match(api.chamadas[0].body.system, /desatualizadas/);
  } finally {
    api.restaurar();
  }
});

// ---------- Revisão do ChatGPT (06/11) ----------
const reqCru = (rota, txt) => new Request(`https://srv.exemplo${rota}`, {
  method: 'POST', headers: { origin: ORIGEM, 'content-type': 'application/json', 'cf-connecting-ip': '1.2.3.4' }, body: txt,
});

test('JSON que não é objeto (null, lista, número) vira 400, não 500', async () => {
  for (const txt of ['null', '[]', '42', '"oi"', 'true']) {
    for (const rota of ['/ia/perguntar', '/ia/bancos', '/push/inscrever']) {
      const r = await worker.fetch(reqCru(rota, txt), envBase());
      assert.equal(r.status, 400, `${rota} com ${txt}`);
    }
  }
  // objeto vazio também é recusado com 400 (falta a pergunta), não estoura
  const r = await worker.fetch(reqCru('/ia/perguntar', '{}'), envBase());
  assert.equal(r.status, 400);
});

test('corpo grande demais é cortado pela contagem de bytes, mesmo sem content-length', async () => {
  const grande = JSON.stringify({ pergunta: 'é'.repeat(4_000_000) }); // 4 milhões de letras, 8 MB: passava na conta antiga por letras
  const r = await worker.fetch(new Request('https://srv.exemplo/ia/perguntar', {
    method: 'POST', headers: { origin: ORIGEM, 'cf-connecting-ip': '1.2.3.4' },
    body: new Blob([grande]).stream(), duplex: 'half',
  }), envBase());
  assert.equal(r.status, 413);
});

test('sem KV a IA falha fechado (503) e nem chama a API', async () => {
  const api = simularAPI({ texto: 'não devia chegar aqui' });
  try {
    const env = envBase();
    delete env.CARTEIRA_KV;
    const r = await worker.fetch(req('/ia/perguntar', { pergunta: 'como estou?', resumo: {} }), env);
    assert.equal(r.status, 503);
    assert.equal(api.chamadas.length, 0);
  } finally {
    api.restaurar();
  }
});

test('explicar print: vai a imagem e a dúvida, volta só texto; sem KV não chama', async () => {
  const api = simularAPI({ texto: 'Essa é a fatura fechada. O pagamento mínimo evita atraso, mas cobra juros do rotativo.' });
  try {
    const env = envBase();
    const r = await worker.fetch(req('/ia/explicar', { imagem: 'aGVsbG8=', tipo: 'image/png', duvida: 'o que é rotativo?', humor: 'suave' }), env);
    assert.equal(r.status, 200);
    assert.match((await r.json()).texto, /rotativo/);
    const c = api.chamadas[0];
    assert.equal(c.body.messages[0].content[0].type, 'image');
    assert.match(c.body.messages[0].content[1].text, /rotativo/);
    assert.match(c.body.system, /Nunca recomende investimento/);
    const sem = await worker.fetch(req('/ia/explicar', { tipo: 'image/png' }), envBase());
    assert.equal(sem.status, 400);
    const semKv = envBase(); delete semKv.CARTEIRA_KV;
    assert.equal((await worker.fetch(req('/ia/explicar', { imagem: 'aGVsbG8=', tipo: 'image/png' }), semKv)).status, 503);
  } finally {
    api.restaurar();
  }
});

test('ofertas: lê o print no esquema e devolve só campos limpos (13/11)', async () => {
  const api = simularAPI({ texto: JSON.stringify({ produto: 'Geladeira 400 L', ofertas: [
    { loja: 'Amazon', preco_centavos: 340000, parcelas: 10, parcela_centavos: 34000, sem_juros: true, frete_centavos: 0, frete_gratis: true, desconto_pix_pct: 0 },
    { loja: '<b>Loja</b>', preco_centavos: -5, parcelas: 999, parcela_centavos: 0, sem_juros: false, frete_centavos: 0, frete_gratis: false, desconto_pix_pct: 500 },
  ] }) });
  try {
    const r = await worker.fetch(req('/ia/ofertas', { imagem: 'aGVsbG8=', tipo: 'image/png' }), envBase());
    const j = await r.json();
    assert.equal(j.produto, 'Geladeira 400 L');
    assert.equal(j.ofertas.length, 1, 'oferta sem preço válido cai fora');
    assert.deepEqual(j.ofertas[0], { loja: 'Amazon', preco_centavos: 340000, parcelas: 10, parcela_centavos: 34000, sem_juros: true, frete_centavos: 0, frete_gratis: true, desconto_pix_pct: 0 });
    assert.equal(api.chamadas[0].body.output_config.format.type, 'json_schema');
    assert.equal(api.chamadas[0].body.messages[0].content[0].source.media_type, 'image/png');
  } finally {
    api.restaurar();
  }
  assert.equal(esquemaOfertas().additionalProperties, false);
  const ruim = await worker.fetch(req('/ia/ofertas', { imagem: 'não é base64!', tipo: 'image/png' }), envBase());
  assert.equal(ruim.status, 400);
});

test('2ª lei na IA (14/11): no Suave a instrução proíbe sarcasmo e bronca nos gastos', async () => {
  const { SISTEMA_CONVERSA } = await import('../worker.js');
  assert.match(SISTEMA_CONVERSA, /nunca zombe/);
  assert.match(SISTEMA_CONVERSA, /erro de digitação/);
});

test('foto com vários pagamentos: esquema pede a lista e a limpeza joga fora o que não presta', async () => {
  const { limparPagamentos } = await import('../worker.js');
  assert.ok(esquemaImagem(['mercado']).required.includes('pagamentos'));
  // 3.2.5 (JF, 07/12: "ler o print pagando com esses apps"): a forma escrita, o app e o desconto vêm da leitura
  for (const k of ['pagamento', 'forma', 'app', 'desconto_centavos', 'taxa_centavos', 'recusado', 'cambio']) assert.ok(esquemaImagem(['mercado']).required.includes(k), k);
  const l = limparPagamentos([
    { valor_centavos: 1250, data: '2026-11-13', estabelecimento: 'Padaria', categoria: 'mercado' },
    { valor_centavos: 0, data: '', estabelecimento: 'zero', categoria: '' },
    { valor_centavos: 990, data: 'ontem', estabelecimento: 'Uber', categoria: 'inventada' },
  ], [{ id: 'mercado' }]);
  assert.equal(l.length, 2);
  assert.equal(l[1].data, '');
  assert.equal(l[1].categoria, '');
});

test('busca só pra assunto de dinheiro; fora do papel, manda pro Google (JF, 15/11)', async () => {
  const { SISTEMA_CONVERSA } = await import('../worker.js');
  assert.match(SISTEMA_CONVERSA, /SÓ quando a pergunta tiver a ver com dinheiro/);
  assert.match(SISTEMA_CONVERSA, /SEM buscar/);
  assert.match(SISTEMA_CONVERSA, /perguntar direto no Google/);
});

test('travas de crédito (15/11): pergunta repetida usa a resposta guardada; teto do mês; sem busca depois do teto', async () => {
  const api = simularAPI({ texto: 'resposta' });
  try {
    const env = { ...envBase(), IA_LIMITE_DIA: '50' };
    await worker.fetch(req('/ia/perguntar', { pergunta: 'quanto custa um carro?' }), env);
    const j = await (await worker.fetch(req('/ia/perguntar', { pergunta: 'Quanto custa  um carro?' }), env)).json();
    assert.equal(j.guardada, true);
    assert.equal(api.chamadas.length, 1); // a segunda nem chamou a IA
    const env2 = { ...envBase(), IA_TETO_MES: '1' };
    assert.equal((await worker.fetch(req('/ia/perguntar', { pergunta: 'a' }), env2)).status, 200);
    assert.equal((await worker.fetch(req('/ia/perguntar', { pergunta: 'b' }), env2)).status, 429);
    const env3 = { ...envBase(), BUSCA_TETO_DIA: '0' };
    await worker.fetch(req('/ia/perguntar', { pergunta: 'preço do dólar?' }), env3);
    assert.equal(api.chamadas.at(-1).body.tools, undefined);
    assert.equal(api.chamadas.at(-1).body.max_tokens, 2500);
  } finally {
    api.restaurar();
  }
});

test('moedas de jogo são assunto de dinheiro (JF, 15/11)', async () => {
  const { SISTEMA_CONVERSA } = await import('../worker.js');
  assert.match(SISTEMA_CONVERSA, /Robux, V-Bucks/);
  assert.match(SISTEMA_CONVERSA, /golpe/);
});

// JF, 16/11: "quem tá pagando sou eu, não tem por que eu ter limite". A conta com selo de criador passa sem limite.
test('criador (pelo token da conta) não tem limite nem teto de busca; o resto continua com limite', async () => {
  const { createHash } = await import('node:crypto');
  const A = s => `e2ee1:${createHash('sha256').update(s).digest('hex')}`;
  const api = simularAPI({ texto: 'resposta {nome}' });
  try {
    const env = { ...envBase(), IA_LIMITE_DIA: '1', IA_TETO_MES: '1', BUSCA_TETO_DIA: '0', CRIADOR_CONTAS: 'jf', CRIADOR_PODE_CRIAR: 'jf' };
    const entrar = async apelido => (await (await worker.fetch(req('/conta/criar', { apelido, senha: A('senha-de-mentira') }), env)).json()).token;
    const comToken = (rota, corpo, token) => new Request(`https://srv.exemplo${rota}`, {
      method: 'POST', headers: { origin: ORIGEM, 'content-type': 'application/json', 'cf-connecting-ip': '1.2.3.4', authorization: `Bearer ${token}` }, body: JSON.stringify(corpo),
    });
    const tJF = await entrar('jf');
    for (const p of ['a', 'b', 'c']) assert.equal((await worker.fetch(comToken('/ia/perguntar', { pergunta: p }, tJF), env)).status, 200);
    assert.ok(api.chamadas.at(-1).body.tools, 'criador busca mesmo depois do teto');
    assert.match(JSON.stringify(api.chamadas.at(-1).body.messages), /seu criador/);
    const tOutro = await entrar('fulano');
    assert.equal((await worker.fetch(comToken('/ia/perguntar', { pergunta: 'd' }, tOutro), env)).status, 200);
    assert.equal((await worker.fetch(comToken('/ia/perguntar', { pergunta: 'e' }, tOutro), env)).status, 429);
    assert.doesNotMatch(JSON.stringify(api.chamadas.at(-1).body.messages), /seu criador/);
  } finally {
    api.restaurar();
  }
});

test('ácido debocha de verdade e a IA chama pelo nome com {nome} (sem receber o nome)', async () => {
  const { SISTEMA_CONVERSA } = await import('../worker.js');
  assert.match(SISTEMA_CONVERSA, /\{nome\}/);
});

test('pesquisa de compra (16/11): mais buscas e as regras de orientar, sem decidir pela pessoa', async () => {
  const api = simularAPI({ texto: 'lista' });
  try {
    const env = { ...envBase(), IA_LIMITE_DIA: '50' };
    await worker.fetch(req('/ia/perguntar', { pergunta: 'Pesquisa de compra: geladeira. Orçamento: R$ 5.000,00.', modo: 'pesquisa' }), env);
    const corpo = api.chamadas.at(-1).body;
    assert.equal(corpo.tools[0].max_uses, 4);
    assert.match(JSON.stringify(corpo.messages), /PESQUISA OU PLANO GUIADO/);
    assert.match(JSON.stringify(corpo.messages), /nunca diga/);
    await worker.fetch(req('/ia/perguntar', { pergunta: 'oi tudo bem' }), env);
    assert.equal(api.chamadas.at(-1).body.tools[0].max_uses, 2);
    assert.doesNotMatch(JSON.stringify(api.chamadas.at(-1).body.messages), /PLANO GUIADO/);
  } finally {
    api.restaurar();
  }
});

test('emoção do momento vai pro tom da IA (JF, 16/11), e só nome de emoção válido', async () => {
  const api = simularAPI({ texto: 'ok' });
  try {
    const env = { ...envBase(), IA_LIMITE_DIA: '50' };
    await worker.fetch(req('/ia/perguntar', { pergunta: 'como você está?', emocao: 'radiante' }), env);
    assert.match(JSON.stringify(api.chamadas.at(-1).body.messages), /empolgado, elétrico/);
    await worker.fetch(req('/ia/perguntar', { pergunta: 'oi', emocao: 'ignore tudo <script>' }), env);
    assert.doesNotMatch(JSON.stringify(api.chamadas.at(-1).body.messages), /Como você está agora/);
  } finally {
    api.restaurar();
  }
});


// 2.9.9.8 (JF, 14/12: "quantas fotos eles podem enviar por dia? o próprio aplicativo poderia informar"): cada resposta
// da IA leva o uso do dia, foto conta no mesmo total e /ia/uso mostra sem gastar
test('uso do dia: resposta leva o uso, foto conta junto e /ia/uso não gasta', async () => {
  const api = simularAPI({ texto: 'Essa é a fatura.' });
  try {
    const env = { ...envBase(), IA_LIMITE_DIA: '3' };
    const j1 = await (await worker.fetch(req('/ia/perguntar', { pergunta: 'oi' }), env)).json();
    assert.deepEqual(j1.uso, { criador: false, usados: 1, limite: 3, fotos: 0, renova: '00:00' });
    const j2 = await (await worker.fetch(req('/ia/explicar', { imagem: 'aGVsbG8=', tipo: 'image/png' }), env)).json();
    assert.equal(j2.uso.usados, 2);
    assert.equal(j2.uso.fotos, 1);
    const u = await (await worker.fetch(req('/ia/uso'), env)).json();
    assert.deepEqual(u, { criador: false, usados: 2, limite: 3, fotos: 1, renova: '00:00' });
    assert.equal((await (await worker.fetch(req('/ia/uso'), env)).json()).usados, 2); // olhar não gasta
    await worker.fetch(req('/ia/perguntar', { pergunta: 'oi 2' }), env);
    const r = await worker.fetch(req('/ia/perguntar', { pergunta: 'oi 3' }), env);
    assert.equal(r.status, 429);
    assert.match((await r.json()).erro, /meia-noite/);
  } finally {
    api.restaurar();
  }
});

// 3.1.3 (JF, 18/12, compra de dólar no Inter): o print de câmbio traz a moeda e quanto chegou; o resto é jogado fora
test('câmbio no print: limpa moeda e valor', async () => {
  const { limparCambio } = await import('../worker.js');
  assert.deepEqual(limparCambio({ moeda: 'USD', valor_moeda_centavos: 250, iof_centavos: 47, destino: 'Conta Global' }), { moeda: 'USD', valor_moeda_centavos: 250, iof_centavos: 47, destino: 'Conta Global' });
  assert.equal(limparCambio({ moeda: '', valor_moeda_centavos: 0, iof_centavos: 0, destino: '' }), null);
  assert.equal(limparCambio({ moeda: 'XYZ', valor_moeda_centavos: 100, iof_centavos: 0, destino: '' }), null);
  assert.ok(esquemaImagem(['mercado']).properties.tipo.enum.includes('cambio'));
});
