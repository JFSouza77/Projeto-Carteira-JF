// 2.8.5 (JF, 09/12: "se eu mandar 'comecei a investir, tá aqui o investimento que eu fiz', ele tem que entender o
// investimento e anotar certinho no banco que foi investido, qual é o rendimento, anuidade, tudo isso"):
// lê de um texto (o que a pessoa escreveu, ou o que a IA leu no print do comprovante) o investimento: o produto, o
// banco, quanto aplicou, quanto rende (% do CDI, IPCA + x%, prefixado, Selic), vencimento, liquidez e taxa
// (administração/custódia, a "anuidade" do investimento). Pura: não grava nada; quem grava é a UI, depois do Confirmar.

import { criptoDoTexto, criptoPorSimbolo, quantidadeDoTexto, semQuantidade, lugarDoTexto } from '../criptomoedas.js'; // 2.9.0

const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const num = s => Number(String(s).replace(/\./g, '').replace(',', '.'));
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Produto → tipo do app (engine.TIPOS_INVESTIMENTO). A ordem importa: "tesouro ipca" antes de "ipca" etc.
const PRODUTOS = [
  { re: /\btesouro (selic|ipca\+?|prefixado|renda\+?|educa\+?)\b|\btesouro direto\b|\btesouro\b/, tipo: 'tesouro', nome: m => `Tesouro ${m[1] ? { selic: 'Selic', ipca: 'IPCA+', 'ipca+': 'IPCA+', prefixado: 'Prefixado', renda: 'Renda+', 'renda+': 'Renda+', educa: 'Educa+', 'educa+': 'Educa+' }[m[1]] : 'Direto'}` },
  { re: /\b(lci|lca)\b/, tipo: 'cdb', nome: m => m[1].toUpperCase(), isento: true },
  { re: /\b(cdb|rdb|lc|letra de cambio)\b/, tipo: 'cdb', nome: m => (m[1] === 'letra de cambio' ? 'LC' : m[1].toUpperCase()) },
  { re: /\b(debenture incentivada|cri|cra)\b/, tipo: 'outro', nome: m => m[1].toUpperCase(), isento: true },
  { re: /\bdebentures?\b/, tipo: 'outro', nome: () => 'Debênture' },
  { re: /\b(fii|fiis|fundos? imobiliarios?)\b/, tipo: 'fii', nome: () => 'Fundo imobiliário' },
  { re: /\b(previdencia|pgbl|vgbl)\b/, tipo: 'previdencia', nome: m => (m[1] === 'previdencia' ? 'Previdência' : m[1].toUpperCase()) },
  { re: /\b(fundo|fundos)( de investimento| di| multimercado| de renda fixa| de acoes)?\b/, tipo: 'fundo', nome: m => `Fundo${m[2] ? m[2].replace(' di', ' DI') : ''}` },
  { re: /\b(acoes|acao|bolsa|etf|bdr)\b/, tipo: 'acoes', nome: m => ({ etf: 'ETF', bdr: 'BDR' }[m[1]] || 'Ações') },
  // 2.9.0 (JF, 10/12): as 10 moedas de js/criptomoedas.js ("sol", "ada" e "eth" só com número antes: "3 sol")
  { re: /\b(bitcoins?|btc|cripto|criptomoedas?|ethereum|usdt|usdc|tether|solana|bnb|xrp|ripple|cardano|dogecoin|doge|litecoin|ltc)\b|\d ?(sol|ada|eth)\b/, tipo: 'cripto', nome: (m, t) => criptoPorSimbolo(criptoDoTexto(t))?.nome.replace(/ \(.*\)$/, '') || 'Cripto' },
  { re: /\bpoupanca\b/, tipo: 'poupanca', nome: () => 'Poupança', isento: true },
  { re: /\b(caixinha|porquinho|cofrinho)\b/, tipo: 'caixinha', nome: m => m[1][0].toUpperCase() + m[1].slice(1) },
];

const VERBO = /\b(investi|investimos|apliquei|aplicamos|aplicacao|aplicacoes|comecei a investir|fiz um investimento|fiz uma aplicacao|comprei [^.]{0,25}?\b(cdb|lci|lca|tesouro|acoes|acao|cotas?|fii|bitcoins?|btc|cripto|criptomoedas?|ethereum|eth|solana|sol|dogecoin|doge|xrp|cardano|ada|litecoin|usdt|usdc|bnb|debenture|lc|rdb|etf)|investimento (de|no|na|em)|coloquei .* (cdb|lci|lca|tesouro|fundo|fii|acoes|previdencia)|comprovante de (aplicacao|investimento)|aplicado)\b/;

/** É frase de investimento feito (não pergunta "como investir?")? */
export function ehInvestimentoFeito(texto) {
  const t = norm(texto);
  if (/\?|\b(como|quanto rende|vale a pena|devo|deveria|qual o melhor|qual e melhor|o que e|o que sao|onde)\b/.test(t) && !/\b(investi|apliquei)\b/.test(t)) return false;
  return VERBO.test(t) && (PRODUTOS.some(p => p.re.test(t)) || /\b(cdi|ipca|selic|prefixado|ao ano|a\.a\.)\b/.test(t));
}

/** Quanto rende: { indexador: 'cdi'|'ipca'|'selic'|'pre'|'poupanca', pct?, taxaAa?, texto }. */
export function lerRentabilidade(texto) {
  const t = norm(texto);
  let m = t.match(/(\d{1,3}(?:[.,]\d{1,2})?) ?% ?(?:do |da )?(cdi|di)\b/);
  if (m) return { indexador: 'cdi', pct: num(m[1]), texto: `${m[1].replace('.', ',')}% do CDI` };
  m = t.match(/\bcdi ?\+ ?(\d{1,2}(?:[.,]\d{1,2})?) ?%/);
  if (m) return { indexador: 'cdi', pct: 100, maisAa: num(m[1]), texto: `CDI + ${m[1].replace('.', ',')}% ao ano` };
  m = t.match(/\bipca ?\+ ?(\d{1,2}(?:[.,]\d{1,2})?) ?%/);
  if (m) return { indexador: 'ipca', taxaAa: num(m[1]), texto: `IPCA + ${m[1].replace('.', ',')}% ao ano` };
  if (/\bselic\b/.test(t)) {
    m = t.match(/\bselic ?\+ ?(\d(?:[.,]\d{1,4})?) ?%/);
    return { indexador: 'selic', ...(m ? { maisAa: num(m[1]) } : {}), texto: m ? `Selic + ${m[1].replace('.', ',')}%` : 'Selic' };
  }
  m = t.match(/(\d{1,2}(?:[.,]\d{1,2})?) ?% ?(?:ao ano|a\.? ?a\.?|por ano|anual|aa)\b/) || (/\bprefixad[oa]\b/.test(t) && t.match(/(\d{1,2}(?:[.,]\d{1,2})?) ?%/));
  if (m && !/\b(taxa de (administracao|custodia|performance)|anuidade)\b[^%]{0,20}$/.test(t.slice(0, t.indexOf(m[0])))) return { indexador: 'pre', taxaAa: num(m[1]), texto: `${m[1].replace('.', ',')}% ao ano (prefixado)` };
  if (/\bpoupanca\b/.test(t)) return { indexador: 'poupanca', texto: 'rendimento da poupança' };
  return null;
}

/** Taxa de administração/custódia ("anuidade" do investimento), em % ao ano. 0 = sem taxa; null = não disse. */
export function lerTaxa(texto) {
  const t = norm(texto);
  if (/\b(sem taxa|taxa zero|isento de taxa|nao tem taxa|zero de taxa|sem anuidade|taxa de (administracao|custodia) (zero|isenta|de 0%)|taxa isent[ao]|isento de taxa)\b/.test(t)) return 0;
  const m = t.match(/\b(?:taxa de (?:administracao|adm|custodia)|anuidade|taxa)\b(?: de| e)? ?(\d(?:[.,]\d{1,2})?) ?%/);
  return m ? num(m[1]) : null;
}

/** Vencimento "AAAA-MM-DD" (ou "AAAA-MM", ou null). */
export function lerVencimento(texto, today) {
  const t = norm(texto);
  let m = t.match(/\b(?:vence|vencimento|venc\.?|resgate em|ate|prazo)\b[^0-9]{0,15}(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/);
  if (m) return `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  m = t.match(/\b(?:vence|vencimento|venc\.?|resgate em|ate|prazo)\b[^0-9]{0,15}(\d{1,2})\/(20\d{2})\b/);
  if (m) return `${m[2]}-${m[1].padStart(2, '0')}`;
  m = t.match(/\b(?:vence|vencimento|venc\.?|ate|prazo de|por)\b[^0-9]{0,15}(\d{1,2}) ?(anos?|meses|mes|dias)\b/);
  if (m && today) {
    const d = new Date(`${today}T12:00:00`);
    const n = Number(m[1]);
    if (/^ano/.test(m[2])) d.setFullYear(d.getFullYear() + n); else if (/^mes/.test(m[2])) d.setMonth(d.getMonth() + n); else d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  }
  m = t.match(/\b(?:vence|vencimento|venc\.?|resgate em|ate)\b[^0-9]{0,15}(20\d{2})\b/) || t.match(/\btesouro (?:selic|ipca\+?|prefixado|renda\+?|educa\+?) (20\d{2})\b/);
  if (m) return m[1];
  return null;
}

/** Liquidez: 'diaria' | 'vencimento' | 'd+N' | null. */
export function lerLiquidez(texto) {
  const t = norm(texto);
  if (/\b(liquidez diaria|resgate (a qualquer (momento|hora)|diario|imediato)|tira quando quiser|saca quando quiser|liquidez imediata|d ?\+ ?0)\b/.test(t)) return 'diaria';
  const m = t.match(/\bd ?\+ ?(\d{1,3})\b/);
  if (m) return `d+${m[1]}`;
  if (/\b(liquidez no vencimento|so no vencimento|so resgata no vencimento|sem liquidez|carencia|nao da pra tirar antes)\b/.test(t)) return 'vencimento';
  return null;
}

/** Valor aplicado em centavos: o número que não é %, ano, data, prazo nem taxa. */
export function lerValorAplicado(texto) {
  let t = norm(texto)
    .replace(/(\d{1,3}(?:[.,]\d{1,2})?) ?%/g, ' ')
    .replace(/\b\d{1,2}\/\d{1,2}(\/\d{2,4})?\b/g, ' ')
    .replace(/\b(19|20)\d{2}\b/g, ' ')
    .replace(/\b\d{1,3} ?(anos?|meses|mes|dias)\b/g, ' ')
    .replace(/\bd ?\+ ?\d{1,3}\b/g, ' ')
    .replace(/\b(c6|99|b3)\b/g, ' ');
  const mil = t.match(/\b(\d{1,3}(?:[.,]\d{1,2})?) ?mil\b/);
  if (mil) return Math.round(num(mil[1].replace('.', ',')) * 1000 * 100);
  const m = t.match(/(?:r\$ ?)?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?)(?!\d)/);
  if (!m) return null;
  const v = Math.round(num(m[1]) * 100);
  return v > 0 ? v : null;
}

/** De qual banco: a conta citada (ou o nome do banco, mesmo sem conta cadastrada). */
function lerBanco(t, accounts = [], bancos = []) {
  const contas = accounts.filter(a => a.tipo !== 'cartao');
  let melhor = null;
  for (const a of contas) {
    const nomes = [a.bank, String(a.bank || '').split(/\s+/)[0]].filter(x => x && norm(x).length >= 2).map(norm);
    const n = nomes.find(x => new RegExp(`(^|[^a-z0-9])${escRe(x)}([^a-z0-9]|$)`).test(t) && !/^(banco|mercado|caixa)$/.test(x));
    if (!n) continue;
    // a conta corrente do banco ganha do cofrinho/poupança (o dinheiro costuma sair da corrente)
    const peso = n.length + (a.subtipo === 'cofrinho' || a.subtipo === 'poupanca' ? 0 : 1);
    if (!melhor || peso > melhor.peso) melhor = { a, peso };
  }
  if (melhor) return { instituicao: melhor.a.bank, accountId: melhor.a.id };
  for (const b of bancos) {
    const nb = norm(b).replace(/\s*\(.*\)$/, '');
    const sem = nb.replace(/^banco (do |da |de )?/, ''); // "Banco Inter" → "inter"
    const curto = nb.split(/\s+/)[0];
    const ok = x => x.length >= 3 && new RegExp(`(^|[^a-z0-9])${escRe(x)}([^a-z0-9]|$)`).test(t);
    if (ok(nb) || (sem !== nb && sem.length >= 3 && ok(sem)) || (curto.length >= 4 && !/^(banco|mercado|caixa|carteira|outro)$/.test(curto) && ok(curto))) return { instituicao: b, accountId: null };
  }
  const corr = t.match(/\b(xp|rico|clear|btg|nuinvest|easynvest|toro|modal|genial|avenue|binance|mercado bitcoin|foxbit|warren|orama|inter invest)\b/);
  return corr ? { instituicao: corr[1].replace(/\b\w/g, c => c.toUpperCase()).replace(/^Xp$/, 'XP').replace(/^Btg$/, 'BTG'), accountId: null } : { instituicao: '', accountId: null };
}

/**
 * Lê o investimento do texto. Devolve null quando não parece investimento feito.
 * { tipo, nome, produto, instituicao, accountId, aplicadoCents, data, rent, vencimento, liquidez, taxaAdmAa, isentoIR, falta: [] }
 */
export function lerInvestimento(texto, { accounts = [], bancos = [], today = null, forcar = false } = {}) {
  if (!forcar && !ehInvestimentoFeito(texto)) return null;
  const t = norm(texto);
  const p = PRODUTOS.map(x => ({ x, m: t.match(x.re) })).find(o => o.m);
  const rent = lerRentabilidade(texto);
  const banco = lerBanco(t, accounts, bancos);
  const produto = p ? p.x.nome(p.m, t) : (rent?.indexador === 'cdi' ? 'CDB' : 'Investimento');
  const tipo = p ? p.x.tipo : (rent?.indexador === 'cdi' ? 'cdb' : 'outro');
  const r = {
    tipo, produto,
    nome: `${produto}${banco.instituicao ? ` · ${banco.instituicao}` : ''}`.slice(0, 60),
    instituicao: banco.instituicao, accountId: banco.accountId,
    // 2.9.0: "comprei 0,005 bitcoin por 2500": o 0,005 é a quantidade, não o valor
    aplicadoCents: lerValorAplicado(tipo === 'cripto' ? semQuantidade(texto) : texto),
    rent, vencimento: lerVencimento(texto, today), liquidez: lerLiquidez(texto), taxaAdmAa: lerTaxa(texto),
    isentoIR: !!p?.x.isento,
  };
  if (r.tipo === 'cripto') {
    const q = quantidadeDoTexto(texto);
    if (q) r.cripto = q;
    if (!r.instituicao) { r.instituicao = lugarDoTexto(texto); r.nome = `${produto}${r.instituicao ? ` · ${r.instituicao}` : ''}`.slice(0, 60); }
  }
  if (r.tipo === 'poupanca' && !r.liquidez) r.liquidez = 'diaria';
  if (r.tipo === 'tesouro' && !r.liquidez) r.liquidez = 'd+1';
  if (r.rent?.indexador === 'selic' && r.tipo === 'outro') { r.tipo = 'tesouro'; r.produto = 'Tesouro Selic'; }
  r.falta = [!r.aplicadoCents && 'valor', !r.instituicao && 'banco', !r.rent && !['acoes', 'fii', 'cripto'].includes(r.tipo) && 'rendimento'].filter(Boolean);
  return r;
}

const dm = iso => (iso.length === 4 ? iso : iso.length === 7 ? `${iso.slice(5, 7)}/${iso.slice(0, 4)}` : `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`);
const LIQ = { diaria: 'liquidez diária (tira quando quiser)', vencimento: 'só resgata no vencimento' };

/** As partes da proposta, em texto, pra fala e pra tela. */
export function descreverInvestimento(inv, { formatBRL = v => `R$ ${(v / 100).toFixed(2)}` } = {}) {
  const partes = [];
  if (inv.aplicadoCents) partes.push(`aplicou ${formatBRL(inv.aplicadoCents)}`);
  if (inv.rent?.texto) partes.push(`rende ${inv.rent.texto}`);
  if (inv.vencimento) partes.push(`vence em ${dm(inv.vencimento)}`);
  if (inv.liquidez) partes.push(LIQ[inv.liquidez] || `resgate em ${inv.liquidez.toUpperCase()} (dias úteis)`);
  if (inv.taxaAdmAa === 0) partes.push('sem taxa');
  else if (inv.taxaAdmAa > 0) partes.push(`taxa de ${String(inv.taxaAdmAa).replace('.', ',')}% ao ano`);
  if (inv.isentoIR) partes.push('sem imposto de renda');
  return partes;
}

/** Quanto rende por mês, estimado (precisa do CDI e, no IPCA, de uma inflação de referência). Centavos ou null. */
export function rendeMesEstimado(inv, { cdiAa = null, ipcaAa = 4.5 } = {}) {
  const base = inv.atualCents ?? inv.aplicadoCents;
  const r = inv.rent;
  if (!base || !r) return null;
  let anual = null;
  if (r.indexador === 'cdi' && cdiAa) anual = (cdiAa / 100) * (r.pct / 100) + (r.maisAa || 0) / 100;
  else if (r.indexador === 'selic' && cdiAa) anual = (cdiAa + 0.1) / 100 + (r.maisAa || 0) / 100;
  else if (r.indexador === 'pre') anual = r.taxaAa / 100;
  else if (r.indexador === 'ipca') anual = (1 + ipcaAa / 100) * (1 + r.taxaAa / 100) - 1;
  if (anual == null) return null;
  anual -= (inv.taxaAdmAa || 0) / 100;
  return Math.round(base * (Math.pow(1 + anual, 1 / 12) - 1));
}
