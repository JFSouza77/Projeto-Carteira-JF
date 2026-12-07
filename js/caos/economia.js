// Dicas de economia na loja (C.A.O.S. 3.2.3, JF, 07/12, no Atacadão: "às vezes sai mais barato pagar com o cartão do
// estabelecimento… e você ganha desconto se for do clube, tipo o Clube Extrabom, Clube Carrefour, Clube Carone. Ele pode
// fazer uma piada: a gente sempre foge do 'quer fazer o cartão da loja?'"). Função pura, sem rede: só texto.
// O texto fala em "às vezes" e "pergunta no caixa" porque desconto muda de loja pra loja; ele nunca promete valor.

// Redes de mercado que têm cartão próprio e/ou clube/app de desconto. `re` lê o texto já sem acento e em minúsculas.
// `cartao` = nome como aparece na lista de bancos (pra saber se a pessoa já tem); `clube` = como a loja chama.
export const REDES = Object.freeze([
  // 3.2.5 (JF, 07/12: "o Atacadão tem um aplicativo de desconto: baixa, instala, ativa e pronto"): `app: true` = o
  // "clube" é um app gratuito de ofertas (o texto fala em baixar e ativar, não em CPF no caixa)
  { nome: 'Atacadão', re: /\batacadao\b/, cartao: 'Cartão Atacadão', clube: 'o app do Atacadão', app: true },
  { nome: 'Carrefour', re: /\bcarrefour\b/, cartao: 'Cartão Carrefour', clube: 'o app Meu Carrefour', app: true },
  { nome: 'Assaí', re: /\bassai\b/, cartao: 'Passaí (Assaí)', clube: 'o app Meu Assaí', app: true },
  { nome: "Sam's Club", re: /\bsam.?s( club)?\b/, cartao: "Cartão Sam's Club" },
  { nome: 'Pão de Açúcar', re: /\bpao de acucar\b/, cartao: 'Cartão Pão de Açúcar', clube: 'o programa de fidelidade deles' },
  { nome: 'Extra', re: /\b(mercado extra|supermercado extra|hiper extra|no extra)\b/, cartao: 'Cartão Extra', clube: 'o Clube Extra' },
  { nome: 'Extrabom', re: /\bextrabom\b/, clube: 'o Clube Extrabom' },
  { nome: 'Carone', re: /\bcarone\b/, clube: 'o Clube Carone' },
  { nome: 'Muffato', re: /\b(muffato|max atacadista)\b/, cartao: 'Crediffato (Muffato)' },
  { nome: 'Zaffari', re: /\bzaffari\b/, cartao: 'Zaffari Card' },
  { nome: 'GBarbosa', re: /\b(gbarbosa|g barbosa|bretas)\b/, cartao: 'Cartão Cencosud (GBarbosa, Bretas)' },
  { nome: 'Mateus', re: /\b(mateus|mix mateus)\b/, cartao: 'Mateuscard (Mateus)' },
  { nome: 'Supermercados BH', re: /\b(supermercados? bh|bh supermercados?)\b/, cartao: 'Cartão Supermercados BH' },
  // 3.2.5 (JF, 07/12: "delivery também: 99, iFood… toda essa galera tem seus clubes"): apps de entrega e corrida.
  // `pago: true` = assinatura mensal: a dica usa a conta da própria pessoa (quantas vezes usou), porque clube pago só
  // compensa pra quem usa muito. A 99 entra só com cupons: não confirmei um clube dela, então ele não promete.
  { nome: 'iFood', re: /\b(i ?food)\b/, clube: 'o Clube iFood', pago: true },
  { nome: 'Rappi', re: /\brappi\b/, clube: 'o Rappi Prime', pago: true },
  { nome: 'Uber', re: /\buber( eats| one)?\b/, clube: 'o Uber One', pago: true },
  { nome: 'Mercado Livre', re: /\b(mercado livre|meli)\b/, clube: 'o Meli+', pago: true },
  { nome: '99', re: /(\b99 ?(food|pop|pay|taxi|moto)\b|\b(na|da|pela) 99\b(?! ?(reais|real|conto|pila))|^99$)/, cupons: true },
]);

const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Rede citada no texto (ou null). */
export function redeDoTexto(texto) {
  const t = norm(texto);
  return REDES.find(r => r.re.test(t)) || null;
}

// A ironia que o JF pediu: a vida toda dizendo "não, obrigado" pro cartão da loja (10 falas, regra do 0 e 5)
const IRONIA_CARTAO = [
  'Sabe aquele "quer fazer o cartão da loja?" que a gente sempre recusa? Às vezes é ele que dá o desconto maior. Irônico, né?',
  'A vida toda fugindo do moço do cartão da loja… e às vezes é justamente ele que deixa a compra mais barata.',
  'Plot twist: às vezes o cartão da loja, aquele que você sempre recusa no caixa, é o que tem o preço melhor.',
  'Eu sei, eu sei: "cartão da loja, não, obrigado". Mas tem loja que dá preço melhor pra quem paga com ele.',
  'Quem diria que o vendedor insistente do cartão às vezes tava querendo te ajudar, né?',
  'Pagar com o cartão da própria loja às vezes sai mais barato. Até eu fiquei surpreso.',
  'Dica de amigo, com ironia de brinde: às vezes o cartão da loja dá desconto que cartão de banco nenhum dá.',
  'Aquele cartão que te oferecem toda vez no caixa? Às vezes ele vale a pena. Odeio admitir.',
  'O cartão da loja tem fama de vilão, mas às vezes é o herói do desconto.',
  'Recusar o cartão da loja virou esporte nacional. Só que às vezes ele dá o melhor preço da gôndola.',
];
const CUIDADO_CARTAO = 'Só compensa se pagar a fatura inteira em dia: juros de cartão comem qualquer desconto.';

/**
 * Dica pra uma compra numa rede conhecida. `jaTem`: a pessoa já tem o cartão dessa rede cadastrado. `pagouComEle`: a
 * compra foi nele. `seed`: número qualquer (o valor da compra) pra variar a fala sem sorteio. Devolve texto ou null.
 */
export function dicaDaRede(rede, { jaTem = false, pagouComEle = false, seed = 0, uso = null } = {}) {
  if (!rede) return null;
  if (rede.pago || rede.cupons) return dicaDoApp(rede, uso);
  if (pagouComEle) return rede.clube ? `E se ainda não entrou ${no(rede.clube)}, vale: desconto de membro em cima do desconto do cartão.` : null;
  const partes = [];
  if (rede.cartao && !jaTem) {
    partes.push(`${IRONIA_CARTAO[Math.abs(seed) % IRONIA_CARTAO.length]} No ${rede.nome}, pergunta no caixa quanto sai com o ${rede.cartao.replace(/ \(.*\)$/, '')}. ${CUIDADO_CARTAO}`);
  }
  if (rede.clube && rede.app) partes.push(`${partes.length ? 'E mais:' : 'Dica de economia:'} baixa ${rede.clube}, ativa as ofertas e pronto. Costuma dar desconto em vários produtos, e é de graça.`);
  else if (rede.clube) partes.push(`${partes.length ? 'E' : 'Dica de economia:'} entrar ${no(rede.clube)} costuma dar desconto em vários produtos. Geralmente é de graça e pede só o CPF no caixa.`);
  return partes.join(' ') || null;
}
const no = c => c.replace(/^o /, 'no ');
const reais = c => `R$ ${(c / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

/**
 * 3.2.5: dica de app de entrega/corrida. `uso` = { vezes, totalCents } nos últimos 30 dias (opcional). Clube pago:
 * com 4 usos ou mais, ele manda fazer a conta da mensalidade; com pouco uso, lembra que não compensa e indica cupom.
 */
function dicaDoApp(rede, uso) {
  const vezes = uso?.vezes || 0;
  const cupom = `No ${rede.nome}, antes de fechar o pedido, dá uma olhada na parte de cupons e promoções: quase sempre tem algum.`;
  if (!rede.pago) return `Dica de economia: ${cupom.replace(/^No /, 'no ')}`;
  if (vezes >= 4) return `Você usou o ${rede.nome} ${vezes} vezes nos últimos 30 dias (${reais(uso.totalCents)}). Com essa frequência, vale fazer a conta ${da(rede.clube)}: é pago por mês, então só compensa se o que ele te devolve (entrega grátis, desconto) passar da mensalidade.`;
  return `Dica de economia: ${cupom.replace(/^No /, 'no ')} ${rede.clube.replace(/^o /, 'O ')} é pago por mês: só compensa pra quem usa toda semana.`;
}
const da = c => c.replace(/^o /, 'do ');

/** 3.2.5: quantas vezes e quanto a pessoa usou essa rede nos 30 dias até `today`. */
export function usoDaRede(rede, expenses = [], today) {
  const inicio = new Date(`${today}T12:00:00`);
  inicio.setDate(inicio.getDate() - 30);
  const desde = inicio.toISOString().slice(0, 10);
  const lista = expenses.filter(e => e.date >= desde && e.date <= today && rede.re.test(norm(e.note)));
  return { vezes: lista.length, totalCents: lista.reduce((t, e) => t + e.amountCents, 0) };
}

/**
 * 3.2.4 (JF, 07/12: "o gatilho pode ser na hora que ele estiver anotando os gastos, ou na hora que abre o app e vê os
 * gastos: ei, deixa eu passar uma ideia… fica a dica"): a mesma dica, servindo o Chat, o Lançar e a abertura.
 * Compra numa rede conhecida, primeira do mês nessa rede (`excluirId` = a própria compra, se já foi gravada).
 */
export function dicaDaCompra({ texto, accountId = null, expenses = [], accounts = [], data, seed = 0, excluirId = null }) {
  const rede = redeDoTexto(texto);
  if (!rede) return null;
  const mes = String(data || '').slice(0, 7);
  if (expenses.some(e => e.id !== excluirId && String(e.date).slice(0, 7) === mes && rede.re.test(norm(e.note)))) return null;
  const doCartao = c => c.tipo === 'cartao' && c.bank === rede.cartao;
  return dicaDaRede(rede, { jaTem: accounts.some(doCartao), pagouComEle: accounts.some(c => c.id === accountId && doCartao(c)), seed,
    uso: rede.pago ? usoDaRede(rede, expenses, String(data).length === 10 ? data : `${mes}-28`) : null });
}

/**
 * Ao abrir o app: a rede onde a pessoa mais gastou nos últimos 30 dias (e que ainda tem dica pra dar). Devolve texto
 * ou null. O `seed` (o dia) varia a piada de uma abertura pra outra.
 */
export function dicaDasCompras(expenses = [], accounts = [], today, seed = 0) {
  const inicio = new Date(`${today}T12:00:00`);
  inicio.setDate(inicio.getDate() - 30);
  const desde = inicio.toISOString().slice(0, 10);
  const porRede = new Map();
  for (const e of expenses) {
    if (e.date < desde || e.date > today) continue;
    const rede = redeDoTexto(e.note);
    if (rede) porRede.set(rede, (porRede.get(rede) || 0) + e.amountCents);
  }
  const doCartao = rede => c => c.tipo === 'cartao' && c.bank === rede.cartao;
  for (const [rede] of [...porRede].sort((a, b) => b[1] - a[1])) {
    const dica = dicaDaRede(rede, { jaTem: accounts.some(doCartao(rede)), seed, uso: rede.pago ? usoDaRede(rede, expenses, today) : null });
    if (dica) return dica;
  }
  return null;
}

/** 3.2.5: "o Clube iFood vale a pena?" / "Uber One compensa?" com os números da própria pessoa. */
export function textoClubeDoApp(rede, uso) {
  const u = uso || { vezes: 0, totalCents: 0 };
  const base = `${rede.clube.replace(/^o /, 'O ')} é assinatura: você paga todo mês, usando ou não. A conta é simples: se o que ele te devolve (entrega grátis, desconto, cashback) passa da mensalidade, compensa.`;
  if (!u.vezes) return `${base} Não vi gasto no ${rede.nome} nos últimos 30 dias aqui, então hoje não compensaria.`;
  return `${base} Nos últimos 30 dias você usou o ${rede.nome} ${u.vezes} ${u.vezes === 1 ? 'vez' : 'vezes'} (${reais(u.totalCents)}). ${u.vezes >= 4 ? 'Com essa frequência, pode valer: compara a mensalidade com o quanto você paga de entrega.' : 'Com esse uso, provavelmente não compensa: cupom do app costuma dar conta.'}`;
}

/** Resposta pra "vale a pena fazer cartão da loja?" / "clube de desconto compensa?". */
export function textoCartaoDaLoja({ clube = false } = {}) {
  return clube
    ? 'Clube de desconto e app de mercado (tipo o Clube Extra, o Clube Extrabom, o Clube Carone, o app do Atacadão, o Meu Carrefour) costumam valer: são de graça (baixa o app ou dá o CPF no caixa) e dão preço menor em vários produtos. Já clube de app de entrega e corrida (Clube iFood, Uber One, Rappi Prime) é pago por mês: só compensa pra quem usa toda semana. Só cuidado pra não comprar o que não ia comprar só porque está "com desconto de clube".'
    : `${IRONIA_CARTAO[0]} Em vários mercados (Atacadão, Carrefour, Assaí…) quem paga com o cartão da loja ganha preço melhor ou parcelamento. ${CUIDADO_CARTAO}`;
}

/**
 * 3.2.5 (JF, 07/12: "o C.A.O.S. tem que ler o print pagando com esses apps… não apenas interpretar, ler"): junta o que
 * a IA LEU no print sobre o pagamento (forma escrita + texto como está, ex.: "Crédito Nubank •••• 1234") num texto que
 * o lerPagamento entende. A legenda da pessoa manda mais que o print. Pura.
 */
export function pagamentoDoPrint(r, legenda = '') {
  const forma = { pix: 'pix', debito: 'debito', credito: 'credito', dinheiro: 'dinheiro' }[r?.forma] || '';
  return { legenda: String(legenda || ''), print: `${forma} ${r?.pagamento || ''}`.trim() };
}

/** 3.2.5: descrição do gasto lido num print de app: "iFood · Burger do Zé" (o app entra se não estiver no nome). */
export function notaDoPrint(r) {
  const est = String(r?.estabelecimento || '').trim();
  const app = String(r?.app || '').trim();
  if (!app || norm(est).includes(norm(app))) return est.slice(0, 120);
  return (est ? `${app} · ${est}` : app).slice(0, 120);
}
