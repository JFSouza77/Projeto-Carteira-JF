// Compra recusada (C.A.O.S. 3.3.0, JF, 08/12: "ontem meu cartão foi recusado. Imagina se eu mando esse print pro C.A.O.S.:
// ele vai anotar o gasto mesmo recusado. Tem que ler e interpretar isso também. E brincar: tá vendo, ó? Tá gastando
// demais. É um sinal pra você parar de comprar. Hora de economizar.").
// Compra recusada, negada ou não autorizada não sai do bolso: não vira gasto. Função pura: só lê texto e devolve texto.

const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const reais = c => `R$ ${(c / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

// o que os bancos e apps escrevem quando a compra não passa
export const RECUSA_RE = /\b(recusad[ao]s?|recusou|negad[ao]s?|negou|nao (foi )?(autorizad[ao]|aprovad[ao])|nao passou|nao aprovou|transacao (nao concluida|cancelada|nao efetuada)|pagamento (nao (foi )?(concluido|efetuado|realizado|aprovado)|falhou|recusado)|compra (nao (foi )?(concluida|efetuada|realizada|aprovada)|cancelada)|saldo insuficiente|limite insuficiente|sem limite|falha no pagamento|declined)\b/;

/** O texto fala de compra/cartão recusado? ("meu cartão foi recusado", "gastei 50 mas não passou") */
export function ehRecusa(texto) {
  return RECUSA_RE.test(norm(texto));
}

/** O print lido pela IA é de compra recusada? Vale o campo `recusado` do servidor ou o que a IA escreveu no resumo. */
export function printRecusado(r = {}, legenda = '') {
  if (r.recusado === true) return true;
  return ehRecusa(`${r.resumo || ''} ${r.pagamento || ''}`) || ehRecusa(legenda);
}

/** O fato da recusa (o número e o empurrão útil); a piada vem do gerador `cartao_recusado`, no humor da pessoa. */
export function fatoDaRecusa({ valorCents = 0, onde = '' } = {}) {
  const quanto = valorCents > 0 ? ` (${reais(valorCents)}${onde ? ` em ${onde}` : ''})` : onde ? ` (em ${onde})` : '';
  return `Compra recusada não sai do bolso: não anotei nada${quanto}. Antes de tentar de novo, confere o limite e a fatura em 🏦 Contas.`;
}
