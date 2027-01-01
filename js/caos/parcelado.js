// 4.2.2 (veredito do Wally sobre o vídeo "PARCELAR sem juros pode ser uma ARMADILHA??", 22/11, pendência item 1): na hora
// de anotar um parcelado que pesa, o C.A.O.S. faz as 3 perguntas antes de parcelar (preciso? cabe? sobra pra
// imprevisto?) já com os números do mês, sem sermão. Só quando pesa: compra de R$ 1.000 pra cima, ou o mês que vem
// passando de 30% da renda média com essa parcela. Puro: só lê os dados.
import { formatBRL, olhoNoFuturo, reservaDeEmergencia, toISODate } from '../engine.js';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const COMPRA_ALTA_CENTS = 100000;
export const PARTE_DA_RENDA = 0.3;

/** Texto das 3 perguntas, ou null quando o parcelado não pesa. `parcelas` a partir de 2. */
export function perguntasDoParcelado(dados = {}, { valorCents, parcelas } = {}, today = toISODate()) {
  if (!(Number.isInteger(valorCents) && valorCents > 0 && parcelas >= 2)) return null;
  const parcela = Math.round(valorCents / parcelas);
  const futuro = olhoNoFuturo(dados, today, 1);
  const prox = futuro.meses[0];
  const renda = futuro.rendaMediaCents;
  const comEssa = prox.totalCents + parcela;
  const pesaNaRenda = renda ? comEssa > renda * PARTE_DA_RENDA : false;
  if (valorCents < COMPRA_ALTA_CENTS && !pesaNaRenda) return null;
  const mes = MESES[Number(prox.mes.slice(5, 7)) - 1];
  const pct = renda ? `, ${Math.round((comEssa / renda) * 100)}% da sua renda média` : '';
  const cabe = prox.totalCents
    ? `Cabe? ${parcelas}x de ${formatBRL(parcela)}: ${mes} já tem ${formatBRL(prox.totalCents)} prometido; com essa vai a ${formatBRL(comEssa)}${pct}.`
    : `Cabe? ${parcelas}x de ${formatBRL(parcela)}: é o que ${mes} tem prometido até agora${pct}.`;
  const rv = reservaDeEmergencia(dados, today);
  const sobra = rv.rapidoCents
    ? `Sobra pra imprevisto? Você tem ${formatBRL(rv.rapidoCents)} que sai rápido.`
    : 'Sobra pra imprevisto? Ainda não vi reserva guardada.';
  return `Antes de confirmar, 3 perguntas rápidas: precisa agora ou dá pra esperar? ${cabe} ${sobra}`;
}
