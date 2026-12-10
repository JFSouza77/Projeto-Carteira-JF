// 2.8.5.1 (JF, 09/12, print do cartão PicPay: "falta ele aprender a ler o saldo do cartão, limite, e fazer essa adição
// pra nós"): a tela do cartão no app do banco (limite total, usado/consumido, disponível) vira a proposta de acertar o
// cartão cadastrado. Usa a mesma regra do "Ajustar pelo banco" de Contas (ajustarCartao: o que já foi lançado no cartão
// é descontado, pra não contar duas vezes). Pura: só propõe; quem grava é a UI, depois do Confirmar.
import { accountLabel, comReforco, faturaDoCartao, formatBRL, toISODate } from '../engine.js';
import { nomeDoBanco } from './saldo_foto.js';

const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Os números do print, completando o que faltar (total = usado + disponível). null se não der pra saber o usado. */
export function numerosDoCartao(lido) {
  if (!lido || typeof lido !== 'object') return null;
  const n = x => (Number.isInteger(x) && x > 0 ? x : null); // o servidor manda 0 quando não aparece no print
  let total = n(lido.limite_total_centavos), usado = n(lido.limite_usado_centavos), disp = n(lido.limite_disponivel_centavos);
  if (!total && usado != null && disp != null) total = usado + disp;
  if (usado == null && total && disp != null) usado = Math.max(0, total - disp);
  if (usado == null && total && disp === total) usado = 0;
  if (!total || usado == null || usado > total * 3) return null;
  return { totalCents: total, usadoCents: usado, disponivelCents: disp ?? Math.max(0, total - usado), faturaCents: n(lido.fatura_atual_centavos) };
}

/** Qual cartão cadastrado é o do print (pelo banco que a IA leu ou pela legenda). */
export function cartaoDoPrint(accounts = [], { banco = '', legenda = '' } = {}) {
  // 2.8.5.5 (JF, 09/12, print do cartão Mercado Pago: "deu conflito com o cartão do Inter, que eu uso pra mercado… erro
  // crasso"): o apelido "Mercado" do cartão Inter batia em "Mercado Pago" e empatava com o cartão certo, até com a legenda
  // "Mercado Pago · Cartão". Agora vai por ordem: 1º o nome do cartão escrito na legenda; 2º o banco; 3º o apelido, e o
  // apelido nunca ganha de um banco diferente do que o print mostra.
  const cartoes = accounts.filter(a => a.tipo === 'cartao');
  const limpa = x => ` ${norm(x).replace(/[^a-z0-9]+/g, ' ').trim()} `;
  const tl = limpa(legenda), tb = limpa(banco), tudo = ` ${tl} ${tb} `;
  const tem = (t, n) => { const k = limpa(n).trim(); return k.length >= 2 && t.includes(` ${k} `); };
  const escolher = lista => {
    if (lista.length <= 1) return { cartao: lista[0] || null, opcoes: [] };
    const comum = lista.filter(a => a.modalidade !== 'parcelado');
    return comum.length === 1 ? { cartao: comum[0], opcoes: [] } : { cartao: null, opcoes: lista };
  };
  // 1º: o nome inteiro do cartão na legenda ("Mercado Pago · Cartão"); se cabem dois, vale o mais comprido
  const peloNome = cartoes.filter(a => tem(tl, accountLabel(a))).sort((x, y) => limpa(accountLabel(y)).length - limpa(accountLabel(x)).length);
  if (peloNome.length) return { cartao: peloNome[0], opcoes: [] };
  // 2º: o banco (nome inteiro, ou a 1ª palavra quando ela não é palavra do dia a dia, tipo "mercado")
  const bancoBate = (a, t) => { const b = limpa(a.bank).trim(), b1 = b.split(' ')[0];
    return tem(t, b) || (b1.length >= 3 && !/^(banco|cartao|mercado|caixa|super)$/.test(b1) && t.includes(` ${b1} `)); };
  const doBanco = cartoes.filter(a => bancoBate(a, tudo));
  if (doBanco.length) {
    if (doBanco.length > 1) { const peloApelido = doBanco.filter(a => a.nickname && tem(tl, a.nickname)); if (peloApelido.length === 1) return { cartao: peloApelido[0], opcoes: [] }; }
    return escolher(doBanco);
  }
  // 3º: o apelido escrito na legenda, só se o banco que o print mostrou não for outro
  return escolher(cartoes.filter(a => a.nickname && tem(tl, a.nickname) && (tb.trim() === '' || bancoBate(a, tb))));
}

const diaOk = x => (Number.isInteger(x) && x >= 1 && x <= 31 ? x : null);
function cartaoNovo(lido, bank, num, disp, fat) {
  const estimado = !num;
  const limiteCents = num ? num.totalCents : disp + fat;
  const usadoCents = num ? num.usadoCents : fat;
  const fech = diaOk(lido.fechamento_dia), venc = diaOk(lido.vencimento_dia);
  const dias = [fech ? `fecha dia ${fech}` : '', venc ? `vence dia ${venc}` : ''].filter(Boolean).join(' e ');
  const falta = !venc ? ' Depois de confirmar, te pergunto o dia do vencimento.' : !fech ? ' O fechamento não aparece no print: coloquei 7 dias antes do vencimento, o mais comum; se for outro, ajusta em 🏦 Contas.' : '';
  return {
    texto: `Li o cartão ${bank}, e ele ainda não está nas suas contas. Crio e já anoto: limite ${formatBRL(limiteCents)}${estimado ? ' (fatura + limite restante: o limite de verdade pode ser maior, porque parcela das próximas faturas também ocupa o limite; se souber o certo, ajusta em 🏦 Contas)' : ''}, usado ${formatBRL(usadoCents)}${dias ? `, ${dias}` : ''}.${falta} Confirma aí embaixo.`,
    acao: { tipo: 'criar_cartao', bank, limiteCents, usadoCents, fechamentoDia: fech, vencimentoDia: venc },
  };
}

/** { texto, acao } pra mensagem do C.A.O.S. depois de ler o print do cartão. */
export function propostaDoCartao(lido, { accounts = [], expenses = [], incomes = [], transferencias = [], today = toISODate(), legenda = '' } = {}) {
  if (!lido || typeof lido !== 'object') return null;
  const { cartao, opcoes } = cartaoDoPrint(accounts, { banco: lido.banco, legenda });
  let num = numerosDoCartao(lido), doApp = false;
  // 2.8.5.6 (JF, 09/12, print do cartão C6: "ele enxerga, mas não anota"): o C6 só mostra "Limite restante" e a fatura,
  // sem o limite total. Com o cartão cadastrado, o limite total vem do app e o usado é limite − restante.
  const disp = Number.isInteger(lido.limite_disponivel_centavos) && lido.limite_disponivel_centavos > 0 ? lido.limite_disponivel_centavos : null;
  // 2.8.5.7 (JF, 09/12: "o certo seria fatura aberta + limite restante = limite total"): vale como piso. Parcela futura
  // e fatura fechada não paga também ocupam o limite (no print do Mercado Pago: 209,21 + 248,71 = 457,92, limite 600),
  // então o limite do app vence; mas se ele for menor que fatura + restante, o limite cresceu e o piso é o novo limite.
  const fat = Number.isInteger(lido.fatura_atual_centavos) && lido.fatura_atual_centavos > 0 ? lido.fatura_atual_centavos : 0;
  if (!num && disp && cartao) {
    const ref = Math.max(0, comReforco(cartao, accounts, expenses, incomes, transferencias).reforcoCents || 0);
    const total = Math.max(cartao.limiteCents + ref, disp + fat);
    num = numerosDoCartao({ ...lido, limite_total_centavos: total }); doApp = !!num;
  }
  // 2.8.6 (JF, 09/12: "cartão não está cadastrado? vou criar e salvar pra ele… se o print não mostra o total, o limite
  // é a fatura + o restante, avisando que pode ser maior por causa das parcelas; o fechamento vem do print e o vencimento
  // eu pergunto"): cartão novo, a pessoa confirma
  const bancoNovo = !cartao && !opcoes.length && nomeDoBanco(lido.banco || '');
  if (bancoNovo && (num || disp)) return cartaoNovo(lido, bancoNovo, num, disp, fat);
  if (!num) {
    if (!disp) return null;
    return { texto: `Li o cartão ${lido.banco || 'do print'}: limite disponível de ${formatBRL(disp)}${lido.fatura_atual_centavos > 0 ? ` e fatura de ${formatBRL(lido.fatura_atual_centavos)}` : ''}. ${opcoes.length ? `Você tem ${opcoes.length} cartões desse banco: ${opcoes.map(accountLabel).join(', ')}. Manda o print de novo com a legenda dizendo qual, tipo "${accountLabel(opcoes[0])}".` : 'O print não mostra o limite total e eu não achei esse cartão cadastrado. Cadastra em 🏦 Contas → Cartões com o limite total e manda o print de novo, que eu acerto o usado.'}`, acao: null };
  }
  const nomeBanco = lido.banco || 'do print';
  const leu = doApp
    ? `Li o cartão ${nomeBanco}: limite disponível de ${formatBRL(num.disponivelCents)}${num.faturaCents ? `, fatura aberta de ${formatBRL(num.faturaCents)}` : ''}. O print não mostra o limite total, então usei ${num.totalCents > cartao.limiteCents ? `fatura + restante (${formatBRL(num.totalCents)}), que passou do limite que estava no app` : `o que está no app (${formatBRL(num.totalCents)})`}: usado ${formatBRL(num.usadoCents)}.${num.faturaCents && num.usadoCents > num.faturaCents ? ` O usado passa da fatura: a diferença (${formatBRL(num.usadoCents - num.faturaCents)}) costuma ser parcela das próximas faturas ou compra que ainda está processando (já segura o limite, mas ainda não entrou na fatura).` : ''}` // 2.8.5.8 (JF, 09/12: "é como se tivesse um gasto que ainda não foi faturado")
    : `Li o cartão ${nomeBanco}: limite de ${formatBRL(num.totalCents)}, usado ${formatBRL(num.usadoCents)}, disponível ${formatBRL(num.disponivelCents)}.`;
  if (!cartao) {
    return { texto: opcoes.length
      ? `${leu} Você tem ${opcoes.length} cartões desse banco: ${opcoes.map(accountLabel).join(', ')}. Manda o print de novo com a legenda dizendo qual, tipo "${accountLabel(opcoes[0])}".`
      : `${leu} Não achei esse cartão cadastrado. Cadastra em 🏦 Contas → Cartões (com o limite de ${formatBRL(num.totalCents)}) e manda o print de novo, que eu acerto o usado.`, acao: null };
  }
  // o cofrinho que reforça o limite (PicPay, Mercado Pago) já está somado no limite do print: o cartão guarda só a base
  const comRef = comReforco(cartao, accounts, expenses, incomes, transferencias);
  const reforco = Math.max(0, comRef.reforcoCents || 0);
  const limiteBase = Math.max(1, num.totalCents - reforco);
  const noApp = Math.max(0, faturaDoCartao(comRef, expenses, today).usadoCents);
  const mesmoLimite = limiteBase === cartao.limiteCents;
  if (noApp === num.usadoCents && mesmoLimite) {
    return { texto: `${leu} Bate certinho com o que eu tenho de ${accountLabel(cartao)}. Nada pra acertar.`, acao: null };
  }
  const partes = [];
  if (noApp !== num.usadoCents) partes.push(`o usado de ${formatBRL(noApp)} pra ${formatBRL(num.usadoCents)}`);
  if (!mesmoLimite) partes.push(`o limite de ${formatBRL(cartao.limiteCents + reforco)} pra ${formatBRL(num.totalCents)}`);
  const porque = num.usadoCents > noApp
    ? ` A diferença (${formatBRL(num.usadoCents - noApp)}) não vira gasto novo: é compra que já estava no cartão e não foi anotada aqui. Se quiser que ela entre nos gastos do mês, me conta o que foi.`
    : num.usadoCents < noApp ? ' Se o banco mostra menos, pode ser fatura paga ou estorno.' : '';
  return {
    texto: `${leu} Aqui no app, ${accountLabel(cartao)} está com ${formatBRL(noApp)} usado de ${formatBRL(cartao.limiteCents + reforco)}. Acerto ${partes.join(' e ')}?${porque}`,
    acao: { tipo: 'ajustar_cartao', accountId: cartao.id, usadoCents: num.usadoCents, limiteCents: limiteBase },
  };
}
