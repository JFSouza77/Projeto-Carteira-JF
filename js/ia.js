// IA online (opcional, desligada por padrão): conversa com o servidor do projeto (Cloudflare Worker).
// A chave da API fica SÓ no servidor. O app manda:
//  · na conversa: a pergunta e um RESUMO AGREGADO (totais por categoria), nunca a lista de gastos;
//  · na foto: a imagem, só quando a pessoa toca em "Ler com IA".

import { limparNomeLoja, notaDaLoja } from './caos/notificacao.js'; // 2.8.7: nome da loja limpo
import { summarizeMonth, incomeIn, totalBalance, analyze, monthKey, toISODate, forecastMonth, situacaoCompromissos } from './engine.js';

// 2.3.9: total das contas fixas que ainda faltam pagar no mês (só o número vai pra IA)
const aPagarNoMes = (dados, today) => situacaoCompromissos(dados.compromissos || [], dados.expenses || [], today).reduce((t, c) => t + (c.faltaCents || 0), 0);

const TEMPO_MS = 45_000;

// Criador (JF, 16/11): com o selo de criador, o app manda o token da conta e o servidor libera o uso sem limite.
// Pra quem não é criador, nada de token: a pergunta segue sem dizer de quem é.
let tokenCriador = null;
export function definirCriador(token) { tokenCriador = token || null; }

async function chamar(base, rota, corpo) {
  if (!base) throw new Error('Configure o endereço do servidor em Ajustes → IA online.');
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TEMPO_MS);
  try {
    const r = await fetch(base.replace(/\/+$/, '') + rota, {
      method: corpo ? 'POST' : 'GET',
      headers: { ...(corpo ? { 'content-type': 'application/json' } : {}), ...(tokenCriador && (rota.startsWith('/ia/') || rota === '/feedback/relatorio') ? { authorization: `Bearer ${tokenCriador}` } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
      signal: ctrl.signal,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || `O servidor respondeu ${r.status}.`);
    return j;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('O servidor demorou demais. Tenta de novo.');
    if (e instanceof TypeError) throw new Error('Sem conexão com o servidor da IA.');
    throw e;
  } finally {
    clearTimeout(t);
  }
}

/** Só totais: nada de descrição, data ou valor de lançamento individual. */
export function resumoAgregado(dados, today = toISODate()) {
  const mes = monthKey(today);
  const s = summarizeMonth(dados.expenses, dados.categories, mes);
  const f = forecastMonth(dados.expenses, mes, today, dados.compromissos || []);
  return {
    mes,
    dia: Number(today.slice(8, 10)),
    gastoTotalCentavos: s.totalCents,
    entradasCentavos: incomeIn(dados.incomes, mes),
    previsaoMesCentavos: f.projectedCents,
    saldoContasCentavos: dados.accounts.length ? totalBalance(dados.accounts, dados.expenses, dados.incomes, dados.transferencias || []) : null,
    categorias: s.rows.filter(r => r.spentCents || r.budgetCents)
      .map(r => ({ nome: r.name, gastoCentavos: r.spentCents, orcamentoCentavos: r.budgetCents })),
    alertas: analyze(dados, today).map(a => a.type),
    // 2.3.9 (JF: "dá pra eu ir ao cinema este mês?"): o que ainda sai e entra no mês, só o total
    contasAPagarNoMesCentavos: aPagarNoMes(dados, today),
    entradasPrevistasCentavos: (dados.previstas || []).filter(p => String(p.date || '').slice(0, 7) === mes).reduce((t, p) => t + (p.amountCents || 0), 0),
  };
}

export function saude(base) {
  return chamar(base, '/saude');
}

export async function perguntar(base, { pergunta, humor, dados, modo = null, semBusca = false, emocao = null, foco = null }) {
  // modo 'pesquisa' (16/11): pesquisa de compra ou viagem, com mais buscas e resposta em lista
  const j = await chamar(base, '/ia/perguntar', { pergunta: String(pergunta).slice(0, modo === 'pesquisa' ? 800 : 500), humor, resumo: resumoAgregado(dados), ...(modo ? { modo } : {}), ...(semBusca ? { semBusca: true } : {}), ...(emocao ? { emocao } : {}), ...(foco === 'financas' ? { foco } : {}) });
  return j.texto;
}

export async function lerImagem(base, { base64, categorias, legenda = '' }) {
  const r = await chamar(base, '/ia/imagem', {
    imagem: base64, tipo: 'image/jpeg', legenda: String(legenda || '').slice(0, 200),
    categorias: categorias.map(c => ({ id: c.id, nome: c.name })),
  });
  // 2.8.7 (JF, 10/12, prints do C6: "PAYPAL *DEVIANTART New York USA", "APPLE.COM/BILL SAO PAU"): o nome que o banco
  // escreve vira o nome da loja, com o intermediário e o lugar à parte ("DeviantArt · via PayPal · New York, EUA")
  const limpo = nome => (nome ? notaDaLoja(limparNomeLoja(nome)) : nome);
  if (r && typeof r === 'object') {
    if (r.estabelecimento) r.estabelecimento = limpo(r.estabelecimento);
    if (Array.isArray(r.itens)) r.itens = r.itens.map(x => (x && x.estabelecimento ? { ...x, estabelecimento: limpo(x.estabelecimento) } : x));
  }
  return r;
}

/** Lê ofertas num print (loja, preço, parcelas, frete). A imagem só vai quando a pessoa manda o print da oferta. */
export async function lerOfertas(base, { base64 }) {
  return chamar(base, '/ia/ofertas', { imagem: base64, tipo: 'image/jpeg' });
}

/** Explica um print do banco/fatura. A imagem só vai quando a pessoa pede ("explica esse print"). */
export async function explicarImagem(base, { base64, duvida, humor }) {
  const j = await chamar(base, '/ia/explicar', { imagem: base64, tipo: 'image/jpeg', duvida: String(duvida || '').slice(0, 300), humor });
  return j.texto;
}

export { chamar };

// 3.1.9 (JF, 07/12): "me senti ofendido" / "essa foi boa" vira reporte no servidor. Vai só o que o C.A.O.S. devolve em
// fala.feedback (tipo, de onde veio a fala, humor e o texto-modelo da piada): nada de nome, valor ou conta.
export function mandarFeedback(base, { tipo, evento, humor, trechos }) {
  return chamar(base, '/feedback', { tipo, evento, humor, trechos });
}
/** Só o criador: o que a galera curtiu e o que ofendeu. */
export function relatorioFeedback(base) {
  return chamar(base, '/feedback/relatorio', {});
}

/** Resumo do mercado que o servidor atualiza todo dia útil às 10h (o app guarda pra usar offline). */
export function baixarMercado(base) {
  return chamar(base, '/mercado');
}

/** Notícias do dia (14/11): o servidor busca 2x por dia; aqui só baixa o que já está pronto (não gasta IA). */
export function baixarNoticias(base) {
  return chamar(base, '/noticias');
}

/** Comparação de rendimento entre bancos: só os NOMES dos bancos e o CDI vão pro servidor (nada de saldo). */
export async function perguntarBancos(base, { bancos, cdi }) {
  const j = await chamar(base, '/ia/bancos', { bancos, cdi });
  return j.texto;
}

// 2.1.3.1 (GPT, 16/11: "medir antes de cortar crédito"): conta no aparelho quantas respostas o cérebro local deu e por
// que a IA online foi chamada. Fica só no aparelho (meta/iaMes) e zera no mês novo. Funções puras.
export const MOTIVOS_IA = Object.freeze({
  papo: 'papo',
  pesquisa: 'pesquisa e planos',
  assunto: 'pergunta com assunto (mercado, moedas…)',
  duvida: 'frase que eu não entendi',
});

export function motivoDaIA(fala) {
  if (fala?.modoIA === 'pesquisa') return 'pesquisa';
  if (fala?.intent === 'papo_pessoal') return 'papo';
  if (fala?.perguntaIA) return 'assunto';
  return 'duvida';
}

// tipo: 'local' (o cérebro do aparelho respondeu), 'memoria' (resposta da IA reaproveitada, sem gastar) ou um motivo
export function contarUsoIA(uso, mes, tipo) {
  const u = uso && uso.mes === mes
    ? { ...uso, motivos: { ...(uso.motivos || {}) } }
    : { mes, local: 0, memoria: 0, ia: 0, motivos: {} };
  if (tipo === 'local') u.local += 1;
  else if (tipo === 'memoria') u.memoria += 1;
  else { u.ia += 1; u.motivos[tipo] = (u.motivos[tipo] || 0) + 1; }
  return u;
}

export function descreverUsoIA(uso, mes) {
  if (!uso || uso.mes !== mes || !(uso.local + uso.ia + uso.memoria)) return 'Este mês ainda não teve conversa.';
  const total = uso.local + uso.ia + uso.memoria;
  const pct = Math.round((uso.local + uso.memoria) * 100 / total);
  const motivos = Object.entries(uso.motivos || {}).sort((a, b) => b[1] - a[1])
    .map(([k, n]) => `${n} ${MOTIVOS_IA[k] || k}`).join(', ');
  return `Este mês: ${uso.local} ${uso.local === 1 ? 'resposta' : 'respostas'} aqui no aparelho, sem gastar crédito, e ${uso.ia} com a IA online${motivos ? ` (${motivos})` : ''}.`
    + `${uso.memoria ? ` ${uso.memoria} ${uso.memoria === 1 ? 'veio' : 'vieram'} da memória, sem gastar.` : ''} ${pct}% sem gastar crédito.`;
}
