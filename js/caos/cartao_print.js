// 2.8.5.1 (JF, 09/12, print do cartão PicPay: "falta ele aprender a ler o saldo do cartão, limite, e fazer essa adição
// pra nós"): a tela do cartão no app do banco (limite total, usado/consumido, disponível) vira a proposta de acertar o
// cartão cadastrado. Usa a mesma regra do "Ajustar pelo banco" de Contas (ajustarCartao: o que já foi lançado no cartão
// é descontado, pra não contar duas vezes). Pura: só propõe; quem grava é a UI, depois do Confirmar.
import { accountLabel, comReforco, faturaDoCartao, formatBRL, toISODate } from '../engine.js';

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
  const cartoes = accounts.filter(a => a.tipo === 'cartao');
  const t = ` ${norm(legenda)} ${norm(banco)} `;
  const doBanco = cartoes.filter(a => {
    const b = norm(a.bank), b1 = b.split(/\s+/)[0];
    return (b.length >= 2 && t.includes(` ${b} `)) || (b1.length >= 3 && !/^(banco|cartao|mercado)$/.test(b1) && t.includes(` ${b1}`))
      || (a.nickname && norm(a.nickname).length >= 3 && t.includes(norm(a.nickname)));
  });
  if (doBanco.length <= 1) return { cartao: doBanco[0] || null, opcoes: [] };
  const comum = doBanco.filter(a => a.modalidade !== 'parcelado');
  return comum.length === 1 ? { cartao: comum[0], opcoes: [] } : { cartao: null, opcoes: doBanco };
}

/** { texto, acao } pra mensagem do C.A.O.S. depois de ler o print do cartão. */
export function propostaDoCartao(lido, { accounts = [], expenses = [], incomes = [], transferencias = [], today = toISODate(), legenda = '' } = {}) {
  const num = numerosDoCartao(lido);
  if (!num) return null;
  const nomeBanco = lido.banco || 'do print';
  const leu = `Li o cartão ${nomeBanco}: limite de ${formatBRL(num.totalCents)}, usado ${formatBRL(num.usadoCents)}, disponível ${formatBRL(num.disponivelCents)}.`;
  const { cartao, opcoes } = cartaoDoPrint(accounts, { banco: lido.banco, legenda });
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
