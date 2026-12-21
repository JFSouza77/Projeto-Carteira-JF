// 2.8.7 (JF, 10/12, print da notificação do C6: "Sua compra no cartão final 8012 no valor de R$ 32,26, dia 09/12/2026
// às 19:16, em PAYPAL *DEVIANTART New York USA, foi aprovada"): "ele tem que aprender a ler as notificações… ler o gasto
// e separar a descrição do gasto, aonde foi gasto. Quero automatizar o máximo possível."
// Funções puras: leem o TEXTO da notificação (colado no Chat ou lido do print pela IA) e o nome que o banco escreve
// ("APPLE.COM/BILL SAO PAU", "PAYPAL *ROBLOXCORPO SA") e devolvem o nome limpo, onde foi e por qual intermediário.

const MARCAS = [
  [/game ?pass/, 'Xbox Game Pass'], [/ps ?plus|playstation ?plus/, 'PS Plus'], /* 3.0.9: assinatura de jogo antes da loja */ [/apple\.?com|itunes/, 'Apple'], [/amazon ?prime|amazonprime|primevideo/, 'Amazon Prime'], [/amazon|amzn/, 'Amazon'],
  [/patreon/, 'Patreon'], [/netflix/, 'Netflix'], [/spotify/, 'Spotify'], [/deviantart/, 'DeviantArt'],
  [/roblox/, 'Roblox'], [/hbo ?max|helphbomax|max\.com/, 'HBO Max'], [/disney/, 'Disney+'], [/youtube/, 'YouTube'],
  [/google ?play|googleplay/, 'Google Play'], [/google ?one|googleone/, 'Google One'], [/google/, 'Google'], [/microsoft ?365|office ?365|ms ?365|microsoft ?36\b|microsoft\W+microsoft/, 'Microsoft 365'] /* 2.9.9.8.1 (JF, 14/12, notificação do C6: o banco corta o nome em "Microsoft*Microsoft 36") */, [/microsoft|xbox/, 'Microsoft/Xbox'], [/icloud/, 'iCloud'],
  [/playstation|sony ?interactive|psn/, 'PlayStation'], [/steam(games|powered)?\b/, 'Steam'], [/nintendo/, 'Nintendo'],
  [/epic ?games/, 'Epic Games'], [/ifood|ifd\*/, 'iFood'], [/uber ?eats/, 'Uber Eats'], [/uber/, 'Uber'],
  [/\b99 ?(app|pop|taxi|food)?\b|99app/, '99'], [/rappi/, 'Rappi'], [/shopee/, 'Shopee'],
  [/mercado ?livre|mercadolivre|meli\b/, 'Mercado Livre'], [/aliexpress/, 'AliExpress'], [/shein/, 'Shein'],
  [/temu\b/, 'Temu'], [/magalu|magazine ?luiza/, 'Magalu'], [/openai|chatgpt/, 'OpenAI'], [/anthropic|claude\.ai/, 'Anthropic'],
  [/canva/, 'Canva'], [/adobe/, 'Adobe'], [/deezer/, 'Deezer'], [/globoplay/, 'Globoplay'], [/paramount/, 'Paramount+'],
  [/crunchyroll/, 'Crunchyroll'], [/twitch/, 'Twitch'], [/discord/, 'Discord'], [/smart ?fit/, 'Smart Fit'], [/moovit/, 'Moovit'] /* 3.0.8 (JF, 17/12) */,
];
// quem só passa o dinheiro (o nome de verdade vem depois do "*")
const INTERMEDIARIOS = [[/^ifd\*|^ifood\*/, 'iFood'], [/^pay ?pal|^pp\*/, 'PayPal'], [/^mp\*|^mercado ?pago|^mercpago/, 'Mercado Pago'], [/^pag\*|^pagseguro|^pags\*/, 'PagSeguro'],
  [/^ebanx|^ebn\*/, 'Ebanx'], [/^dl\b|^dlocal/, 'dLocal'], [/^sumup|^sum ?up/, 'SumUp'], [/^stone/, 'Stone'], [/^picpay/, 'PicPay'],
  [/^hotmart|^htm\*/, 'Hotmart'], [/^ec \*|^ecomm/, '']];
const PAISES = { usa: 'EUA', us: 'EUA', bra: '', br: '', gbr: 'Reino Unido', gb: 'Reino Unido', irl: 'Irlanda', ie: 'Irlanda',
  nld: 'Holanda', nl: 'Holanda', lux: 'Luxemburgo', can: 'Canadá', chn: 'China', sgp: 'Singapura', deu: 'Alemanha', fra: 'França', esp: 'Espanha', prt: 'Portugal' };
const CIDADES = /\b(sao paul?o?|sao pau|sao p|s paulo|sp|rio de janeiro|rio de jan|rj|belo horizonte|bh|curitiba|porto alegre|brasilia|salvador|recife|fortaleza|vitoria|vila velha|serra|cariacica|campinas|osasco|barueri|new york|new yor|san francisco|san jose|los angeles|seattle|dublin|london|amsterdam|luxembourg|interne?t?|interne|internet)\b/;
const sem = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const titulo = t => t.toLowerCase().replace(/(^|[\s/(-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());

/**
 * "PAYPAL *DEVIANTART     New York     USA" → { nome: 'DeviantArt', via: 'PayPal', local: 'New York, EUA', internacional: true }.
 * Nome que já vem limpo ("Padaria Pão Quente") passa sem mudar.
 */
export function limparNomeLoja(bruto) {
  const original = String(bruto || '').replace(/\s+$/, '');
  if (!original.trim()) return { nome: '', via: '', local: '', internacional: false };
  // o banco separa loja, cidade e país com vários espaços
  let partes = original.split(/\s{2,}|\t/).map(p => p.trim()).filter(Boolean);
  let loja = partes.shift() || '';
  let resto = partes;
  let via = '';
  const n0 = sem(loja);
  for (const [re, nome] of INTERMEDIARIOS) {
    if (re.test(n0) && /\*/.test(loja)) { via = nome; loja = loja.slice(loja.indexOf('*') + 1).trim(); break; }
  }
  // 3.1.5.1 (JF, 21/12, print do iFood: "IFD*47086605 VINICIUS"): o número depois do "IFD*" é o código do iFood, não a
  // loja; e o que sobra numa palavra só é o nome do dono (pessoa), não o restaurante. Aí fica só "iFood".
  if (via) {
    loja = loja.replace(/^\d{4,}\s*/, '');
    if (via === 'iFood' && !/\s/.test(loja.trim()) && !MARCAS.some(([re]) => re.test(sem(loja)))) loja = '';
    if (!loja.trim()) return { nome: via, via: '', local: '', internacional: false };
  }
  // "SHOPEE *SHOPEEVIP", "UBER *TRIP": o que vem antes do * é a marca
  if (!via && /^[\w.\s]{2,20}\*/.test(loja)) {
    const antes = loja.slice(0, loja.indexOf('*')).trim();
    // 2.9.9.8.1 (JF, 14/12, C6: "Microsoft*Microsoft 36"): quando o nome inteiro já é uma marca mais certa (Microsoft 365),
    // fica inteiro; só o pedaço antes do * dava "Microsoft/Xbox"
    const inteira = MARCAS.find(([re]) => re.test(sem(loja).replace(/\*/g, ' ')));
    if (inteira && inteira !== MARCAS.find(([re]) => re.test(sem(antes)))) loja = loja.replace(/\*/g, ' ');
    else if (MARCAS.some(([re]) => re.test(sem(antes)))) loja = antes; else loja = loja.slice(loja.indexOf('*') + 1).trim() || antes;
  }
  // sem os espaços duplos (texto de notificação ou do print), o país e a cidade ficam grudados no fim
  let palavras = loja.split(/\s+/);
  const fim = [];
  while (palavras.length > 1) {
    const ult = sem(palavras[palavras.length - 1]).replace(/[^a-z]/g, '');
    const doisUlt = sem(palavras.slice(-2).join(' '));
    if (ult in PAISES) { fim.unshift(palavras.pop()); continue; }
    if (palavras.length > 2 && CIDADES.test(doisUlt) && sem(palavras.slice(-2).join(' ')).match(CIDADES)[0] === doisUlt.replace(/[^a-z ]/g, '').trim()) { fim.unshift(...palavras.splice(-2)); continue; }
    if (CIDADES.test(ult) && sem(palavras[palavras.length - 1]).replace(/[^a-z]/g, '') === ult && ult.length >= 2 && (ult.length > 2 || fim.length)) { fim.unshift(palavras.pop()); continue; }
    if (/^(sa|ltda|me|eireli|inc|llc|ltd|corp|corpo|bill)$/.test(ult)) { palavras.pop(); continue; }
    break;
  }
  resto = [...fim, ...resto];
  let nome = palavras.join(' ').replace(/[*]+/g, ' ').replace(/\s+/g, ' ').trim();
  const marca = MARCAS.find(([re]) => re.test(sem(nome)));
  if (marca) nome = marca[1];
  else if (nome === nome.toUpperCase() && /[A-Z]/.test(nome)) nome = titulo(nome); // TUDO MAIÚSCULO vira Título
  // onde foi: cidade e país (sem "Brasil", que é o normal)
  let pais = '';
  const cidade = [];
  for (const p of resto) {
    for (const w of p.split(/\s+/)) {
      const k = sem(w).replace(/[^a-z]/g, '');
      if (k in PAISES) pais = PAISES[k] || pais; else if (!/^(sa|ltda|bill)$/.test(k) && k) cidade.push(w);
    }
  }
  let lugar = cidade.join(' ');
  if (/^interne?t?$/i.test(lugar)) lugar = 'internet';
  else if (lugar && lugar === lugar.toUpperCase()) lugar = titulo(lugar);
  if (/^sao (paul?o?|pau|p)$/i.test(lugar) || /^sp$/i.test(lugar)) lugar = 'São Paulo';
  if (/^new yor$/i.test(lugar)) lugar = 'New York';
  const local = [lugar, pais].filter(Boolean).join(', ');
  return { nome: nome || original.trim(), via, local, internacional: !!pais };
}

/** O texto que vai no lançamento: "DeviantArt · via PayPal · New York, EUA". */
export function notaDaLoja(l) {
  return [l.nome, l.via ? `via ${l.via}` : '', l.local && l.local !== 'internet' ? l.local : ''].filter(Boolean).join(' · ');
}

const reais = s => Math.round(Number(String(s).replace(/\./g, '').replace(',', '.')) * 100);

/**
 * Lê o texto de uma notificação de compra (C6, Nubank, Inter, Itaú, Bradesco, Santander, Mercado Pago, PicPay…).
 * Devolve null se não for notificação de compra. `hoje` (AAAA-MM-DD) completa a data sem ano.
 */
export function lerNotificacao(texto, hoje) {
  const t = String(texto || '').replace(/\s*\n\s*/g, ' ').trim();
  const n = sem(t);
  if (t.length < 20 || t.length > 600) return null;
  // 2.9.9.7 (JF, 14/12, Mercado Pago: "Você pagou Postoleme / Debitamos R$ 100,00 da sua conta."): "você pagou" e
  // "debitamos" também são compra feita (no débito)
  // 3.1.5.1 (JF, 21/12, print do iFood: "Você acaba de comprar R$ 37,98 em IFD*… A compra foi no crédito"): "acaba de
  // comprar" também é compra feita (antes virava "Foi em quê?")
  const pagou = /\bvoce pagou\b/.test(n) || /\b(debitamos|foi debitad[oa]|debitado)\b/.test(n) || /\b(acab(a|ou) de (comprar|pagar|gastar)|voce comprou)\b/.test(n);
  const compra = /\bcompra\b|\btransacao\b|\bpagamento\b/.test(n) || pagou;
  const pix = /\bpix\b/.test(n) && /\b(enviad|realizad|feito|pagamento)/.test(n) && !/receb/.test(n);
  if (!compra && !pix) return null;
  if (!pagou && !/\b(aprovad|realizad|autorizad|efetuad|confirmad|enviad|feit[oa]|recusad|negad|nao autorizad|nao aprovad)/.test(n)) return null;
  const v = t.match(/R\$\s?(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2}|\d+)/);
  if (!v) return null;
  const valorCents = reais(v[1]);
  if (!(valorCents > 0)) return null;
  // data: 09/12/2026, 09/12 ou "hoje"
  let data = hoje || '';
  const d = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (d) {
    const ano = d[3] ? (d[3].length === 2 ? `20${d[3]}` : d[3]) : (hoje || '').slice(0, 4);
    const iso = `${ano}-${d[2].padStart(2, '0')}-${d[1].padStart(2, '0')}`;
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso) && (!hoje || iso <= hoje || !d[3])) data = !d[3] && hoje && iso > hoje ? `${Number(ano) - 1}${iso.slice(4)}` : iso;
  }
  const h = t.match(/\b(\d{1,2})[:h](\d{2})\b/);
  const hora = h && Number(h[1]) < 24 ? `${h[1].padStart(2, '0')}:${h[2]}` : '';
  const fin = n.match(/final\s*(?:de\s*)?(\d{4})/);
  const forma = pix ? 'pix' : /\bdebito\b|\bdebitamos\b|\bdebitad[oa]\b/.test(n) ? 'debito' : /\bcredito\b|\bcartao\b/.test(n) ? 'credito' : '';
  // onde: "em LOJA, foi aprovada" / "em LOJA." / "APROVADA em LOJA para o cartão" / "para FULANO" (Pix)
  let lugar = '';
  const ems = [...t.matchAll(/\bem\s+(?!\d{1,2}\/)([^,;]+?)(?=,|;|\s+foi\b|\s+para o\b|\s+no cart|\s+com o cart|\s+às\b|\s+as\b\s+\d|\.\s|\.$|$)/gi)].map(m => m[1].trim())
    .filter(x => !/^(R\$|\d{1,2}\/|seu cart|sua conta|\d{1,2}x\b)/i.test(x) && !/^(\d+ ?vezes|parcelas?)$/i.test(x));
  if (ems.length) lugar = ems[ems.length - 1];
  // 3.0.8 (JF, 17/12, comprovante do Mercado Pago: "Você pagou R$ 23,79 / Esse Pix Automático…"): o valor logo depois
  // do "pagou" não é a loja (virava "R$ 23")
  if (!lugar && /\bvoce pagou\b/.test(n)) { const p = t.match(/\bpagou\s+(?:a |o |em )?([^,.;\n]+?)(?=\s+debitamos\b|\s+no valor|\s+R\$|,|\.|;|$)/i); if (p && !/^R\$/i.test(p[1].trim())) lugar = p[1].trim(); }
  const automatico = /\bpix automatico\b/.test(n);
  if (!lugar && automatico) lugar = 'Pix Automático';
  if (!lugar && pix) { const p = t.match(/\bpara\s+([^,.;]+?)(?=,|\.|;|\s+foi\b|\s+no valor|$)/i); if (p) lugar = p[1].trim(); }
  // 3.1.2.3 (JF, 18/12, SMS do Cartão Amazon: "VALOR DE R$ X em 7X, AMAZON BR. LIMITE DISPONIVEL…"): a loja vem depois
  // do valor (e das parcelas), separada por vírgula
  if (!lugar) { const s = t.match(/R\$\s?[\d.,]*\d(?:\s+em\s+\d{1,2}\s?x)?\s*,\s*([A-Z0-9*][A-Z0-9 *.&'/-]{2,40}?)(?=\.\s|\.$|,|;|$)/i); if (s && !/^(limite|saldo|parcela|valor)/i.test(s[1])) lugar = s[1].trim(); }
  if (!lugar) { const s = t.match(/R\$\s?[\d.,]+\s+(?:-\s+)?([A-Z0-9*][A-Z0-9 *.&'/-]{2,40})/); if (s) lugar = s[1].trim(); }
  const recusada = /\b(recusad|negad|nao autorizad|nao aprovad|cancelad)/.test(n);
  const banco = (n.match(/\b(c6 ?bank|c6|nubank|inter|itau|bradesco|santander|caixa|banco do brasil|mercado pago|picpay|neon|next|pan|will bank|original|sicoob|sicredi|banestes|xp|btg)\b/) || [])[1] || '';
  const parc = n.match(/\b(\d{1,2}) ?x\b|em (\d{1,2}) (?:vezes|parcelas)/);
  // 3.0.8: Pix Automático cobra sozinho de tempos em tempos (o comprovante diz "todo domingo", "semanal", "mensal")
  const frequencia = !automatico ? '' : /\b(semanal|toda semana|todo (domingo|sabado)|toda (segunda|terca|quarta|quinta|sexta))\b/.test(n) ? 'semanal'
    : /\bquinzenal\b/.test(n) ? 'quinzenal' : /\b(mensal|todo mes|todo dia \d{1,2})\b/.test(n) ? 'mensal' : '';
  // 3.1.2.3 (JF, 18/12): o SMS do cartão traz quanto sobrou de limite; o C.A.O.S. compara com o que ele calcula
  const lim = n.match(/limite disponivel (?:de |e |:)?\s*r\$\s?(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})/);
  // 3.1.5.1 (JF, 21/12): no mesmo print o iFood avisa "Pedido confirmado / Lanchonete *Bairro* já começou a preparar o
  // pedido". O nome do restaurante vale mais que o "IFD*" do banco; o *Bairro* é a unidade.
  const prep = t.match(/(?:^|pedido confirmado:?\s+)([^.!\n]{3,60}?)\s+j[aá] come[çc]ou a preparar/i);
  if (prep && (/\bifd\*|ifood/i.test(t))) {
    const unidade = (prep[1].match(/\*([^*]+)\*/) || [])[1] || '';
    const rest = prep[1].replace(/\*[^*]*\*/g, '').replace(/^pedido confirmado:?\s*/i, '').replace(/\s+/g, ' ').trim();
    if (rest) return { ...base(), loja: { nome: rest, via: 'iFood', local: unidade.trim(), internacional: false } };
  }
  return base();
  function base() { return { valorCents, data, hora, forma, final: fin ? fin[1] : '', recusada, banco, parcelas: parc ? Number(parc[1] || parc[2]) : 1, automatico, frequencia,
    limiteDisponivelCents: lim ? reais(lim[1]) : null,
    loja: lugar ? limparNomeLoja(lugar) : { nome: pix ? 'Pix' : '', via: '', local: '', internacional: false } }; }
}

// A categoria mais provável de cada marca conhecida (o C.A.O.S. só usa se a pessoa tem essa categoria)
const CATEGORIA_DA_MARCA = {
  // 2.8.8 (JF, 10/12: "DeviantArt, Patreon… não são streaming"): cada uma na sua casa da família Assinaturas
  streaming: ['Amazon Prime', 'Netflix', 'Spotify', 'HBO Max', 'Disney+', 'YouTube', 'Deezer', 'Globoplay', 'Paramount+', 'Crunchyroll'],
  criadores: ['Patreon', 'DeviantArt', 'Twitch'],
  'servicos-online': ['OpenAI', 'Anthropic', 'Canva', 'Adobe', 'Google One', 'Microsoft 365', 'iCloud'], // 2.9.9.8: Google One e Microsoft 365 não são jogo
  'assin-jogos': ['Xbox Game Pass', 'PS Plus'], // 3.0.9
  jogos: ['Roblox', 'Steam', 'Microsoft/Xbox', 'PlayStation', 'Nintendo', 'Epic Games', 'Google Play'],
  delivery: ['iFood', 'Uber Eats', 'Rappi'],
  transporte: ['Uber', '99'],
  'clubes-apps': ['Moovit'], // 3.0.8 (JF, 17/12): o Moovit+ é mensalidade, como o Uber One
  compras: ['Amazon', 'Shopee', 'Mercado Livre', 'AliExpress', 'Shein', 'Temu', 'Magalu'],
};
/** 2.8.7: "Netflix" → 'streaming'. Null se a marca não é conhecida. */
export function categoriaDaMarca(nome) {
  for (const [cat, marcas] of Object.entries(CATEGORIA_DA_MARCA)) if (marcas.includes(nome)) return cat;
  return null;
}

/**
 * 3.0.8 (JF, 17/12: "exemplos de pagamentos avulsos pra testarmos se o app reconhece", com o código Pix copia e cola
 * colado no chat): lê o código Pix (padrão EMV do Banco Central: campos de 2 dígitos de id + 2 de tamanho). Devolve
 * quem recebe, a cidade, o valor (quando o código traz) e se é Pix Automático (campo 80, cobrança recorrente).
 * Null se o texto não é um código Pix. Não guarda chave nem identificador: só o que vira o gasto.
 */
export function lerPixCopiaECola(texto) {
  const t = String(texto || '').replace(/\s+/g, ' ').trim();
  if (!/^000201/.test(t) || !/br\.gov\.bcb\.pix/i.test(t) || t.length > 600) return null;
  const campos = {};
  let i = 0;
  while (i + 4 <= t.length) {
    const id = t.slice(i, i + 2), tam = Number(t.slice(i + 2, i + 4));
    if (!/^\d{2}$/.test(id) || !Number.isInteger(tam) || i + 4 + tam > t.length) break;
    campos[id] = t.slice(i + 4, i + 4 + tam);
    i += 4 + tam;
    if (id === '63') break;
  }
  if (!campos['59'] && !campos['54'] && !campos['26']) return null;
  const valor = campos['54'] && /^\d+(\.\d{1,2})?$/.test(campos['54']) ? Math.round(Number(campos['54']) * 100) : null;
  const nomeBruto = (campos['59'] || '').trim();
  // MEI aparece como "12.345.678 NOME DA PESSOA": o número da frente é o CNPJ, não o nome
  const nome = nomeBruto.replace(/^\d{2}\.?\d{3}\.?\d{3}\s+/, '').replace(/\s*\b(ltda|s\/?a|eireli|me)\.?\s*$/i, '').trim();
  const cidade = (campos['60'] || '').trim();
  return { nome: nome && nome === nome.toUpperCase() ? titulo(nome) : nome, cidade: cidade && cidade === cidade.toUpperCase() ? titulo(cidade) : cidade,
    valorCents: valor && valor > 0 ? valor : null, automatico: '80' in campos || /\/rec\//i.test(t) };
}

/** 3.0.9 (JF, 17/12: "assinei o amazon prime anual" ficava sem descrição): a marca conhecida citada no texto, ou ''. */
export function marcaDoTexto(texto) {
  const m = MARCAS.find(([re]) => re.test(sem(texto)));
  return m ? m[1] : '';
}
