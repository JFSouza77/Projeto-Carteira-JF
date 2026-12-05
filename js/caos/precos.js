// C.A.O.S. 3.0.0 (JF, 05/12, no mercado: "o saquinho de Toddy tava 18 e o pote, com até um pouco mais, 16… compensa
// levar o de 1 litro, o de 2 litros ou 2 de 1 litro?"): ele faz a conta do preço por quilo, por litro ou por unidade,
// sem IA. Não precisa entender o produto: basta o tamanho e o preço de cada opção. Funções puras (texto já normalizado).

const N = '(\\d+(?:[.,]\\d+)?)';
const UNIDADE = '(kg|kgs|quilos?|kilos?|g|gr|grs|gramas?|l|lt|lts|litros?|ml|mls|mililitros?|un|und|unid|unidades?|rolos?|metros?|folhas?|capsulas?|saches?|fraldas?)';
const DIM = {
  kg: ['massa', 1000], quilo: ['massa', 1000], kilo: ['massa', 1000], g: ['massa', 1], gr: ['massa', 1], grama: ['massa', 1],
  l: ['volume', 1000], lt: ['volume', 1000], litro: ['volume', 1000], ml: ['volume', 1], mililitro: ['volume', 1],
  un: ['unidade', 1], und: ['unidade', 1], unid: ['unidade', 1], unidade: ['unidade', 1], rolo: ['unidade', 1],
  metro: ['metro', 1], folha: ['unidade', 1], capsula: ['unidade', 1], sache: ['unidade', 1], fralda: ['unidade', 1],
};
const raiz = u => ({ kgs: 'kg', grs: 'gr', lts: 'lt', mls: 'ml' }[u] || (u.length > 2 ? u.replace(/s$/, '') : u));
const num = s => Number(String(s).replace(',', '.'));
const PALAVRA_COMPARA = /\b(compensa|compensaria|vale mais|vale a pena|qual (e |eh )?(o |a )?(melhor|mais barat[oa])|mais em conta|rende mais|sai mais barato|preco por (kg|quilo|litro|grama)|quanto sai o (kg|quilo|litro))\b/;
// embalagem: "2 de 1 litro", "6 latas de 350ml", "2x1l", "pack com 12 de 350 ml"
const EMB = '(?:x|de|un de|unidades de|(?:latas?|garrafas?|pacotes?|potes?|caixas?|caixinhas?|saquinhos?|sacos?|frascos?|rolos?) de)';

/** Uma opção: "pote de toddy 450g por 16" → { qtd: 450, dim: 'massa', preco: 1600, rotulo: 'pote toddy' }. */
function lerOpcao(seg) {
  let s = ` ${seg} `;
  let qtd = null, dim = null, vezes = 1;
  const multi = s.match(new RegExp(`\\b(\\d{1,3})\\s*${EMB}\\s*${N}\\s*${UNIDADE}\\b`));
  if (multi) {
    const [k, f] = DIM[raiz(multi[3])] || [];
    if (k) { vezes = Number(multi[1]); qtd = vezes * num(multi[2]) * f; dim = k; s = s.replace(multi[0], ' '); }
  }
  if (qtd == null) {
    const m = s.match(new RegExp(`\\b${N}\\s*${UNIDADE}\\b`));
    if (m) { const [k, f] = DIM[raiz(m[2])] || []; if (k) { qtd = num(m[1]) * f; dim = k; s = s.replace(m[0], ' '); } }
  }
  if (qtd == null) { // "meio litro", "o litro", "um quilo"
    const m = s.match(/\b(meio|um|uma|o|a)?\s*(litro|quilo|kilo)\b/);
    if (m) { const [k, f] = DIM[m[2]]; qtd = (m[1] === 'meio' ? 0.5 : 1) * f; dim = k; s = s.replace(m[0], ' '); }
  }
  if (qtd == null || !(qtd > 0)) return null;
  // preço: "R$ 16", "16 reais", "por 16", ou o último número que sobrou
  let p = s.match(new RegExp(`r\\$\\s*${N}`)) || s.match(new RegExp(`${N}\\s*(?:reais|real|conto|pila)\\b`))
    || s.match(new RegExp(`\\b(?:por|a|custa|custando|sai|saindo|ta|esta|tava|estava|de)\\s+${N}\\b`));
  if (!p) { const resto = [...s.matchAll(new RegExp(`\\b${N}\\b`, 'g'))]; p = resto[resto.length - 1]; }
  if (!p) return null;
  // "2 de 1 litro a 5 cada": o preço é de cada um, então o total é 2 × 5
  const preco = Math.round(num(p[1]) * 100) * (vezes > 1 && /\bcada\b/.test(s) ? vezes : 1);
  if (!(preco > 0)) return null;
  s = s.replace(/\bcada\b/, ' ');
  s = s.replace(p[0], ' ');
  const rotulo = s.replace(/r\$/g, ' ')
    .replace(/\b(reais|real|conto|pila|por|a|o|os|as|custa|custando|sai|saindo|ta|esta|tava|estava|de|do|da|com|e|que|qual|compensa|mais|vale|levar|levo|pena|ou|um|uma|tem|tinha|preco|no|na|melhor|barato|em|conta|rende|eu|se|pra|para)\b/g, ' ')
    .replace(/[^a-z0-9 ]/g, ' ').replace(/\b\d+\b/g, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 3).join(' ');
  return { qtd, dim, preco, rotulo, vezes };
}

/** Lê a pergunta inteira. Devolve null se não for comparação de tamanhos (aí segue a conversa normal). */
export function lerComparacaoPreco(t) {
  if (/\b(gastei|paguei|comprei|torrei|recebi|ganhei)\b/.test(t) && !PALAVRA_COMPARA.test(t)) return null;
  const segs = t.split(/\s+(?:ou|vs|versus|contra)\s+|\s+x\s+(?=\D)|;|\n|,\s+|\s+e\s+(?=(?:o|a|um|uma|\d|r\$)\s)/).map(x => x.trim()).filter(Boolean);
  const opcoes = segs.map(lerOpcao).filter(Boolean);
  if (opcoes.length >= 2 || (opcoes.length === 1 && PALAVRA_COMPARA.test(t))) return { opcoes: opcoes.slice(0, 6) };
  return null;
}

const BRL = c => `R$ ${(Math.round(c) / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
const POR = { massa: ['kg', 1000], volume: ['litro', 1000], unidade: ['unidade', 1], metro: ['metro', 1] };
const dec = x => String(Math.round(x * 100) / 100).replace('.', ',');
const tam = (q, dim) => (dim === 'massa' ? (q >= 1000 ? `${dec(q / 1000)} kg` : `${dec(q)} g`)
  : dim === 'volume' ? (q >= 1000 ? `${dec(q / 1000)} L` : `${dec(q)} ml`) : `${dec(q)} ${dim === 'metro' ? 'm' : 'un'}`);
const maiuscula = s => s.charAt(0).toUpperCase() + s.slice(1);

/** A conta e a resposta: cada opção com o preço por kg/litro/unidade, a mais em conta primeiro, e quanto ela economiza. */
export function textoComparacaoPreco({ opcoes }) {
  const dims = new Set(opcoes.map(o => o.dim));
  if (dims.size > 1) return 'Uma opção está em peso e outra em volume (ou em unidade), aí a conta não fecha certinho. Me passa as duas do mesmo jeito, tipo "400 g por 18 ou 450 g por 16".';
  const dim = opcoes[0].dim;
  const [nomeUn, base] = POR[dim];
  const o_ = dim === 'unidade' ? 'a' : 'o'; // "a unidade", "o kg"
  const nomes = new Set();
  const lista = opcoes.map((o, i) => {
    let nome = o.rotulo || (o.vezes > 1 ? `${o.vezes} de ${tam(o.qtd / o.vezes, dim)}` : `o de ${tam(o.qtd, dim)}`);
    if (nomes.has(nome)) nome = `${nome} (${tam(o.qtd, dim)})`;
    nomes.add(nome);
    return { ...o, nome, porUn: (o.preco / o.qtd) * base };
  });
  if (lista.length === 1) {
    const o = lista[0];
    return `Fazendo a conta: ${tam(o.qtd, dim)} por ${BRL(o.preco)} sai ${BRL(o.porUn)} ${o_} ${nomeUn}. Me manda a outra opção do mesmo jeito que eu comparo.`;
  }
  const ord = [...lista].sort((a, b) => a.porUn - b.porUn);
  const melhor = ord[0], pior = ord[ord.length - 1];
  const linhas = ord.map((o, i) => `${i === 0 ? '🥇 ' : '• '}${maiuscula(o.nome)}: ${tam(o.qtd, dim)} por ${BRL(o.preco)} → ${BRL(o.porUn)} ${o_} ${nomeUn}`).join('\n');
  const dif = (pior.porUn - melhor.porUn) / pior.porUn;
  if (dif < 0.02) return `Fiz a conta por ${nomeUn}:\n${linhas}\nDá praticamente na mesma: leve o tamanho que você vai usar sem desperdiçar.`;
  // quanto a mais de produto o mesmo dinheiro compra, e quanto custaria a mesma quantidade pelo preço da pior
  const rende = Math.round((pior.porUn / melhor.porUn - 1) * 100);
  const economia = (pior.porUn - melhor.porUn) * melhor.qtd / base;
  // maior E mais barato no total: não tem o que pensar. Maior e mais caro: só compensa se não estragar.
  const dica = melhor.qtd > pior.qtd && melhor.preco <= pior.preco ? ` Leva mais e paga menos: nem pensa, vai de ${melhor.nome}!`
    : melhor.qtd > pior.qtd ? ' Só compensa se você for usar tudo antes de estragar ou vencer.'
      : melhor.qtd < pior.qtd ? ' Repara: aqui o menor sai mais em conta. Maior nem sempre é promoção!' : '';
  const levando = melhor.vezes > 1 ? ` Levando ${melhor.vezes}, dá ${tam(melhor.qtd, dim)} por ${BRL(melhor.preco)}.` : '';
  return `Fiz a conta por ${nomeUn}:\n${linhas}\n${maiuscula(melhor.nome)} sai ${Math.round(dif * 100)}% mais barato por ${nomeUn} (o mesmo dinheiro leva ${rende}% a mais). Esses ${tam(melhor.qtd, dim)} pelo preço ${lista.length === 2 ? 'da outra opção' : `de ${pior.nome}`} custariam ${BRL(melhor.preco + economia)}: você economiza ${BRL(economia)}.${levando}${dica}`;
}
