// 2.9.0 (JF, 10/12: "se o seu banco permite a compra de criptomoedas, ou uma carteira de criptomoedas… tem que ler,
// analisar, mostrar como é que estão, se está rendendo bem"): as moedas que o app acompanha, a leitura da quantidade e
// o valor de hoje. Só dados e funções puras: o app e o servidor (cotação 3 vezes por dia, sem IA) usam o mesmo arquivo.

/** As 10 moedas acompanhadas (regra do 0 ou 5). `gecko` = id na CoinGecko (fonte das cotações, no servidor). */
export const CRIPTOS = Object.freeze([
  { simbolo: 'BTC', nome: 'Bitcoin', gecko: 'bitcoin', re: /\b(bitcoins?|btc)\b/ },
  { simbolo: 'ETH', nome: 'Ethereum', gecko: 'ethereum', re: /\b(ethereum|ether|eth)\b/ },
  { simbolo: 'USDT', nome: 'Tether (dólar digital)', gecko: 'tether', re: /\b(usdt|tether)\b/ },
  { simbolo: 'USDC', nome: 'USD Coin (dólar digital)', gecko: 'usd-coin', re: /\b(usdc|usd coin)\b/ },
  { simbolo: 'SOL', nome: 'Solana', gecko: 'solana', re: /\b(solana|sol)\b/ },
  { simbolo: 'BNB', nome: 'BNB', gecko: 'binancecoin', re: /\b(bnb|binance coin)\b/ },
  { simbolo: 'XRP', nome: 'XRP (Ripple)', gecko: 'ripple', re: /\b(xrp|ripple)\b/ },
  { simbolo: 'ADA', nome: 'Cardano', gecko: 'cardano', re: /\b(cardano|ada)\b/ },
  { simbolo: 'DOGE', nome: 'Dogecoin', gecko: 'dogecoin', re: /\b(dogecoin|doge)\b/ },
  { simbolo: 'LTC', nome: 'Litecoin', gecko: 'litecoin', re: /\b(litecoin|ltc)\b/ },
].map(c => Object.freeze(c)));

/**
 * Onde a cripto costuma ficar (pra entender "na Binance", "na Opera Wallet"). Corretora, banco que vende cripto e
 * carteira própria (do navegador, app ou aparelho). 15 nomes (regra do 0 ou 5).
 */
export const LUGARES_CRIPTO = Object.freeze([
  'Binance', 'Mercado Bitcoin', 'Foxbit', 'Coinbase', 'Bitso',
  'Nubank Cripto', 'Mercado Pago', 'PicPay', 'Inter', 'Itaú',
  'Opera Wallet', 'MetaMask', 'Trust Wallet', 'Ledger', 'Exodus',
]);

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** A moeda citada no texto ('BTC') ou null. */
export function criptoDoTexto(texto) {
  const t = norm(texto);
  return CRIPTOS.find(c => c.re.test(t))?.simbolo || null;
}

export const criptoPorSimbolo = s => CRIPTOS.find(c => c.simbolo === String(s || '').toUpperCase()) || null;

/** Onde a cripto está, pelo texto ("na Opera Wallet") ou ''. */
export function lugarDoTexto(texto) {
  const t = norm(texto);
  return LUGARES_CRIPTO.find(l => t.includes(norm(l)) || (l === 'Nubank Cripto' && /\bnubank\b/.test(t))) || '';
}

/**
 * Quantidade de moeda escrita: "0,005", "0.005", "1.234,5", "120". Devolve número (> 0) ou null.
 * Ponto com 3 casas depois ("1.234") é milhar só quando tem vírgula também; sozinho, é decimal de cripto (0.005).
 */
export function lerQuantidade(txt) {
  let s = String(txt ?? '').trim().replace(/\s+/g, '');
  if (!/^\d[\d.,]*$/.test(s)) return null;
  if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.');
  else if (s.includes(',')) s = s.replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) && n > 0 && n < 1e12 ? n : null;
}

const nomesDe = c => c.re.source.replace(/^\\b/, '').replace(/\\b$/, '');
const reQtd = c => new RegExp(`(\\d[\\d.,]*)\\s*(de\\s+)?${nomesDe(c)}\\b`, 'g');

/**
 * "comprei 0,005 bitcoin…" → { moeda: 'BTC', qtd: 0.005 } (ou null se não achar a quantidade junto da moeda).
 * "R$ 200 de bitcoin" e "100 de bitcoin" são dinheiro (jeito brasileiro de falar), não 200 moedas: com "de", só
 * vale quantidade menor que 1 ("0,5 de ethereum").
 */
export function quantidadeDoTexto(texto) {
  const t = norm(texto);
  for (const c of CRIPTOS) {
    for (const m of t.matchAll(reQtd(c))) {
      if (/r\$\s*$/.test(t.slice(0, m.index))) continue;
      const qtd = lerQuantidade(m[1]);
      if (qtd && (!m[2] || qtd < 1)) return { moeda: c.simbolo, qtd };
    }
  }
  return null;
}

/** O texto sem a quantidade de moeda ("0,005 bitcoin"), pra a leitura do valor em reais não pegar o 0,005. */
export function semQuantidade(texto) {
  const q = quantidadeDoTexto(texto);
  if (!q) return texto;
  return norm(texto).replace(reQtd(criptoPorSimbolo(q.moeda)), (m, n, de) => (lerQuantidade(n) === q.qtd ? ' ' : m));
}

/** Cotação guardada pelo servidor: { brl, var24h, em } ou null. `mercado.cripto.precos.BTC`. */
export function cotacaoDe(simbolo, mercado) {
  const p = mercado?.cripto?.precos?.[String(simbolo || '').toUpperCase()];
  return p && Number.isFinite(p.brl) && p.brl > 0 ? { brl: p.brl, var24h: Number.isFinite(p.var24h) ? p.var24h : null, em: mercado.cripto.atualizadoEm || null } : null;
}

/** Valor de hoje em centavos de uma cripto anotada (quantidade × cotação) ou null sem cotação. */
export function valorHojeCents(inv, mercado) {
  const c = inv?.cripto;
  const q = c && cotacaoDe(c.moeda, mercado);
  return q && Number.isFinite(c.qtd) && c.qtd > 0 ? Math.round(c.qtd * q.brl * 100) : null;
}

/**
 * Lista de investimentos com o valor da cripto de hoje (cópias: não grava nada). Quem não tem cotação fica com o
 * último valor anotado. Ganha `cotacao` ({ brl, var24h, em }) pra tela e pro C.A.O.S. mostrarem.
 */
export function comCotacoes(lista = [], mercado) {
  return lista.map(i => {
    if (i.tipo !== 'cripto' || !i.cripto) return i;
    const v = valorHojeCents(i, mercado);
    return v == null ? i : { ...i, atualCents: v, cotacao: cotacaoDe(i.cripto.moeda, mercado) };
  });
}

/** "0,005 BTC" do jeito brasileiro (até 8 casas, sem zeros sobrando). */
export function textoQuantidade(qtd, simbolo) {
  const casas = qtd >= 100 ? 2 : qtd >= 1 ? 4 : 8;
  return `${qtd.toLocaleString('pt-BR', { maximumFractionDigits: casas })} ${simbolo}`;
}

/** "+2,3%" / "−1,1%" */
export const textoVar = v => `${v >= 0 ? '+' : '−'}${Math.abs(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

/** Quando é hora de buscar a cotação de novo: 3 vezes por dia (8h, 14h e 20h de Brasília), todo dia (cripto não fecha). */
export const HORARIOS_CRIPTO = Object.freeze([8, 14, 20]);
export function turnoCripto(minutosDoDia) {
  const h = Math.floor(minutosDoDia / 60);
  const passados = HORARIOS_CRIPTO.filter(x => h >= x);
  return passados.length ? passados[passados.length - 1] : null;
}
