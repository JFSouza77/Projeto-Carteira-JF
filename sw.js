// Service worker: app shell em cache para funcionar offline + lembretes.
// Mudou algum arquivo abaixo? Suba CACHE_VERSION.
const CACHE_VERSION = 'v392';
const CACHE = `carteira-jf-${CACHE_VERSION}`;
const APP_SHELL = [
  './',
  './index.html',
  './css/styles.css',
  './css/avatar.css',
  './js/avatar.js',
  './js/avatar_variantes.js',
  './js/relatorio.js',
  './js/temporada.js',
  './fontes/baloo2-latin.woff2',
  './fontes/baloo2-latin-ext.woff2',
  './js/pergunta.js', './js/app.js',
  './js/estado.js',
  './js/telas/chat.js',
  './js/telas/busca.js',
  './js/telas/saldos.js',
  './js/telas/contas.js',
  './js/telas/mes.js',
  './js/telas/analise.js',
  './js/telas/lancar.js',
  './js/telas/inicio.js',
  './js/telas/ajustes.js',
  './js/telas/extrato.js',
  './js/extrato.js',
  './js/pdf.js',
  './js/engine.js',
  './js/db.js',
  './js/espaco.js',
  './js/voz.js',
  './js/imagens.js',
  './js/ia.js',
  './js/notificacoes.js',
  './js/mercado.js',
  './js/criptomoedas.js',
  './js/novidades.js',
  './js/cores.js',
  './js/caos/ofertas.js',
  './js/caos/precos.js',
  './js/caos/moedas_jogos.js',
  './js/sincronia.js',
  './js/conta.js',
  './js/cripto.js',
  './js/caos/index.js',
  './js/caos/espinha.js',
  './js/caos/emocoes.js',
  './js/caos/gerador.js',
  './js/caos/falas.js',
  './js/caos/conversa.js',
  './js/caos/nome.js',
  './js/caos/economia.js',
  './js/caos/rotinas.js',
  './js/caos/recusa.js',
  './js/caos/notificacao.js',
  './js/caos/atalhos.js',
  './js/caos/saldo_foto.js',
  './js/caos/agendados.js',
  './js/caos/estornos.js',
  './js/caos/investimento.js', // 2.8.5
  './js/caos/cartao_print.js', // 2.8.5.1
  './js/caos/identidade.js',
  './js/caos/nucleo.js',
  './js/caos/glossario.js',
  './js/caos/bancos_info.js',
  './js/caos/mobilidade.js',
  './js/caos/rostos.js',
  './js/caos/curiosidade.js',
  './js/caos/de_olho.js',
  './js/caos/parcelado.js',
  './js/tour_passos.js',
  './js/telas/tour.js',
  './js/caos/rostos-dados.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', event => {
  // 2.1.9.2 (JF, 17/11: "ainda dá uma engasgada, pisca e recarrega"): a versão nova não assume sozinha no meio do uso.
  // Ela espera; o app pede a troca (mensagem 'trocar') quando a pessoa sai dele, e recarrega sem ninguém ver.
  // Na 1ª instalação não há versão velha, então ela assume direto mesmo assim.
  // 2.3.6.7 (JF, 25/11: o Safari ficou preso na 2.1.7): a página de antes da v151 não sabe pedir a troca, então a versão
  // nova ficava esperando pra sempre. Se o cache que está aí é dessa época, ela assume direto.
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(APP_SHELL))
    .then(() => caches.keys())
    .then(keys => {
      const velhas = keys.map(k => /^carteira-jf-v(\d+)$/.exec(k)).filter(m => m && m[0] !== CACHE).map(m => Number(m[1]));
      if (velhas.some(n => n < 151)) return self.skipWaiting();
    }));
});

self.addEventListener('message', event => {
  if (event.data === 'trocar') self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('carteira-jf-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Cache primeiro (offline-first); se não tiver no cache, vai à rede.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      // 2.5.6: o leitor de PDF (vendor/pdfjs, ~1,8 MB) não entra no pacote de todo mundo: fica guardado na 1ª vez que é usado
      if (new URL(req.url).pathname.includes('/vendor/')) {
        return fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); } return r; });
      }
      return fetch(req).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    }),
  );
});

// ---------- Lembretes ----------
// O texto é montado AQUI, com os dados do aparelho. O servidor só manda um toque vazio na hora marcada.

function abrirBanco(nome = 'carteira-jf') {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(nome); // sem versão: nunca dispara upgrade aqui
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

function lerTudo(db, store) {
  return new Promise(resolve => {
    if (!db.objectStoreNames.contains(store)) return resolve([]);
    const r = db.transaction(store).objectStore(store).getAll();
    r.onsuccess = () => resolve(r.result || []);
    r.onerror = () => resolve([]);
  });
}

function lerMeta(db, key) {
  return new Promise(resolve => {
    if (!db.objectStoreNames.contains('meta')) return resolve(null);
    const r = db.transaction('meta').objectStore('meta').get(key);
    r.onsuccess = () => resolve(r.result ? r.result.value : null);
    r.onerror = () => resolve(null);
  });
}

function gravarMeta(db, key, value) {
  return new Promise(resolve => {
    if (!db.objectStoreNames.contains('meta')) return resolve();
    const tx = db.transaction('meta', 'readwrite');
    tx.objectStore('meta').put({ key, value });
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

const hojeISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const brl = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// Contas fixas que vencem hoje ou amanhã e ainda não foram pagas este mês (13/11, ideia do AI Studio).
// Tudo lido do aparelho: o servidor continua sem saber nada.
async function vencendo(db, gastos) {
  const d = new Date();
  const mes = hojeISO().slice(0, 7);
  const ultimoDia = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const meses = (a, b) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
  const comps = (await lerTudo(db, 'compromissos')).filter(c => c.ativo !== false && c.dia && c.tipo !== 'plano'
    && (!c.inicioMes || (meses(c.inicioMes, mes) >= 0 && meses(c.inicioMes, mes) % (c.cadaMeses || 1) === 0)));
  const out = [];
  for (const c of comps) {
    const dia = Math.min(c.dia, ultimoDia);
    const falta = dia - d.getDate();
    if (falta !== 0 && falta !== 1) continue;
    // mesma regra do motor: conta sem valor fixo (0) só sai quando tem pagamento lançado (achado do Gemini)
    const pagos = gastos.filter(e => e.compromissoId === c.id && e.month === mes);
    const pago = pagos.reduce((s, e) => s + e.amountCents, 0);
    if (!pagos.length || pago < c.valorCents) {
      out.push(`${c.nome} vence ${falta === 0 ? 'hoje' : 'amanhã'}${c.valorCents > pago ? ` (${brl(c.valorCents - pago)})` : ''}`);
    }
  }
  return out;
}

// 3.1.6 (JF, 19/12: "fica de olho pra mim… o aviso sai no Chat e no push que já existe"): os vigias de categoria que a
// pessoa pediu no Chat ficam na memória do C.A.O.S. (meta caosMemory). O push continua vazio: a conta é feita aqui.
async function vigiasDoLembrete(db, gastos) {
  const vigias = ((await lerMeta(db, 'caosMemory')) || {}).vigias || [];
  const cats = vigias.some(v => v.tipo === 'categoria') ? await lerTudo(db, 'categories') : [];
  const mes = hojeISO().slice(0, 7);
  const out = [];
  for (const v of vigias) {
    if (v.tipo !== 'categoria') continue;
    const tot = gastos.filter(e => e.categoryId === v.categoryId && (e.month || String(e.date).slice(0, 7)) === mes).reduce((s, e) => s + e.amountCents, 0);
    const nome = cats.find(c => c.id === v.categoryId)?.name || 'a categoria';
    if (tot > v.limiteCents) out.push(`${nome} passou de ${brl(v.limiteCents)} (tá em ${brl(tot)})`);
    else if (tot >= v.limiteCents * 0.8) out.push(`${nome} tá perto de ${brl(v.limiteCents)} (${brl(tot)})`);
  }
  return out.length ? ` De olho: ${out.slice(0, 2).join('; ')}.` : '';
}

async function textoDoLembrete(db) {
  const hoje = hojeISO();
  const todos = await lerTudo(db, 'expenses');
  const venc = await vencendo(db, todos).catch(() => []);
  // 2.3.9.1 (JF, 30/11): no dia escolhido, o lembrete da noite também pede pra olhar o óleo (perfil.carro.lembreteOleo)
  const carro = (await lerMeta(db, 'perfil').catch(() => null))?.carro;
  const oleo = carro?.lembreteOleo === new Date().getDay() ? ' Hoje é dia de dar uma olhadinha no nível do óleo do carro.' : '';
  const olho = await vigiasDoLembrete(db, todos).catch(() => '');
  const aviso = (venc.length ? ` E não esquece: ${venc.slice(0, 2).join('; ')}.` : '') + oleo + olho;
  const gastos = todos.filter(e => e.date === hoje);
  if (!gastos.length) return `Nenhum gasto anotado hoje. Teve alguma despesa? Leva 10 segundos.${aviso}`;
  const total = gastos.reduce((s, e) => s + e.amountCents, 0);
  return `Hoje você anotou ${gastos.length} ${gastos.length === 1 ? 'gasto' : 'gastos'} (${brl(total)}). Faltou algum?${aviso}`;
}

// 2.8.6.3 (auditoria do GPT, 11/12: "o sw.js abre direto o banco carteira-jf, do Pessoal"): o lembrete ligado na
// Empresa lia a hora e os gastos do Pessoal. Agora cada espaço que existe no aparelho é lido; o da Empresa só entra se
// o lembrete estiver ligado lá. O banco da Empresa só é aberto se já existe (abrir sem existir criaria um vazio).
async function bancosDosEspacos() {
  const lista = [{ nome: 'carteira-jf', rotulo: '🏠 Pessoal' }];
  try {
    const existem = (await indexedDB.databases()).map(d => d.name);
    if (existem.includes('carteira-jf-empresa')) lista.push({ nome: 'carteira-jf-empresa', rotulo: '🏢 Empresa' });
  } catch { /* navegador sem indexedDB.databases(): fica só o Pessoal, como antes */ }
  return lista;
}

async function lembrar({ conferirHora }) {
  const partes = [];
  for (const b of await bancosDosEspacos()) {
    let db;
    try {
      db = await abrirBanco(b.nome);
    } catch {
      continue;
    }
    const cfg = (await lerMeta(db, 'lembrete')) || {};
    // o Pessoal entra no toque do servidor como sempre; a Empresa só com o lembrete ligado lá
    if ((conferirHora || b.nome !== 'carteira-jf') && !cfg.ativo) continue;
    if (conferirHora) {
      // sincronização periódica: só lembra depois do horário escolhido e uma vez por dia
      const [h, m] = String(cfg.hora || '20:30').split(':').map(Number);
      const agora = new Date();
      if (agora.getHours() * 60 + agora.getMinutes() < h * 60 + m) continue;
      if ((await lerMeta(db, 'ultimoLembrete')) === hojeISO()) continue;
    }
    await gravarMeta(db, 'ultimoLembrete', hojeISO());
    partes.push({ rotulo: b.rotulo, texto: await textoDoLembrete(db) });
  }
  if (!partes.length) {
    if (conferirHora) return;
    return self.registration.showNotification('C.A.O.S. Finanças', { body: 'Passa aqui pra anotar os gastos de hoje.', icon: './icons/icon-192.png', tag: 'lembrete' });
  }
  return self.registration.showNotification('C.A.O.S. Finanças', {
    body: partes.length === 1 ? partes[0].texto : partes.map(p => `${p.rotulo}: ${p.texto}`).join('\n'),
    icon: './icons/icon-192.png', badge: './icons/icon-192.png', tag: 'lembrete',
  });
}

self.addEventListener('push', event => {
  // push sem conteúdo (o servidor não sabe nada dos seus gastos): o texto sai daqui
  event.waitUntil(lembrar({ conferirHora: false }));
});

self.addEventListener('periodicsync', event => {
  if (event.tag === 'lembrete') event.waitUntil(lembrar({ conferirHora: true }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      const aberto = list.find(c => c.url.startsWith(self.registration.scope));
      return aberto ? aberto.focus() : self.clients.openWindow('./#lancar');
    }),
  );
});
