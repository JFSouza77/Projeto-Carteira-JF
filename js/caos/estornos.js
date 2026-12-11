// 2.9.9.1 (JF, 11/12, prints do Mercado Pago e do Mercado Livre): "tá vendo ali a reserva programada? O C.A.O.S. já é
// capaz de ler e entender isso? Se não, tem que ser. E tbm tem que anotar como algo programado. Ele tbm tem que entender
// estorno e reembolso caso algo assim ocorra e apareça no extrato do mês."
// Função pura: lê o que a IA achou no print (campos `estornos` e `cofrinho` do servidor) e devolve as propostas.
// Quem grava é a UI, depois do Confirmar (1ª lei: o C.A.O.S. nunca altera dados).
import { accountLabel, compraDoEstorno, formatBRL } from '../engine.js';

const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const dm = iso => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const valido = x => x && Number.isInteger(x.valor_centavos) && x.valor_centavos > 0 && /^\d{4}-\d{2}-\d{2}$/.test(x.data || '');

/** A conta (não cartão, não cofrinho) do banco do print. */
export function contaDoBanco(banco, accounts = []) {
  const b = norm(banco).replace(/\s+/g, ' ').trim();
  if (!b) return null;
  const doBanco = a => { const n = norm(a.bank); return n && (b.includes(n) || n.includes(b)); };
  return accounts.find(a => a.tipo !== 'cartao' && a.subtipo !== 'cofrinho' && !a.paraQuem && doBanco(a)) || null;
}

/** O cofrinho já cadastrado do mesmo banco (tipo cofrinho ou com "cofrinho/caixinha/reserva" no apelido). */
export function cofrinhoDoMesmoBanco(conta, accounts = []) {
  if (!conta) return null;
  const n = norm(conta.bank);
  return accounts.find(a => a.id !== conta.id && a.tipo !== 'cartao' && norm(a.bank) === n
    && (a.subtipo === 'cofrinho' || /cofrinho|caixinha|porquinho|reserva/.test(norm(a.nickname)))) || null;
}

/** Os estornos que a IA leu, sem repetidos. */
export function estornosDaLeitura(leituras = []) {
  const vistos = new Set();
  return leituras.filter(Boolean).flatMap(r => (Array.isArray(r.estornos) ? r.estornos : []))
    .filter(valido).filter(x => { const k = `${x.valor_centavos}:${x.data}`; if (vistos.has(k)) return false; vistos.add(k); return true; })
    .slice(0, 5).map(x => ({ valorCents: x.valor_centavos, data: x.data, descricao: String(x.descricao || '').slice(0, 60) }));
}

/** Os movimentos de cofrinho que a IA leu (com o banco do print), sem repetidos. */
export function cofrinhoDaLeitura(leituras = []) {
  const vistos = new Set();
  return leituras.filter(Boolean).flatMap(r => (Array.isArray(r.cofrinho) ? r.cofrinho.map(x => ({ ...x, banco: r.banco || '' })) : []))
    .filter(valido).filter(x => { const k = `${x.valor_centavos}:${x.data}:${x.sentido}`; if (vistos.has(k)) return false; vistos.add(k); return true; })
    .slice(0, 5).map(x => ({ valorCents: x.valor_centavos, data: x.data, descricao: String(x.descricao || '').slice(0, 60), ida: x.sentido !== 'volta', programada: x.programada === true, banco: x.banco }));
}

/** Uma proposta por estorno: marcar a compra anotada como reembolsada, ou explicar que não precisa fazer nada. */
export function propostasDeEstorno(estornos = [], { expenses = [] } = {}) {
  const usados = new Set();
  return estornos.map(est => {
    const compra = compraDoEstorno(expenses.filter(e => !usados.has(e.id)), est);
    const quem = est.descricao ? ` (${est.descricao})` : '';
    if (!compra) {
      return { texto: `↩️ Vi um reembolso de ${formatBRL(est.valorCents)}${quem} em ${dm(est.data)}. Reembolso não é renda: é o dinheiro da compra voltando. Não achei essa compra anotada aqui, então não precisa fazer nada (saiu e voltou). Se você anotou com outro valor, abre o gasto no lápis e marca "Foi reembolsado".` };
    }
    usados.add(compra.id);
    const parte = est.valorCents < compra.amountCents ? ` (uma parte dos ${formatBRL(compra.amountCents)})` : '';
    return {
      texto: `↩️ Vi um reembolso de ${formatBRL(est.valorCents)}${quem} em ${dm(est.data)}. É da compra "${compra.note || 'sem descrição'}" de ${dm(compra.date)}${parte}, né? Confirmando, eu marco ela como reembolsada: sai do que você gastou no mês e o dinheiro volta pra conta. Reembolso não conta como renda.`,
      acao: { tipo: 'estornar', expenseId: compra.id, valorCents: est.valorCents, data: est.data },
    };
  });
}

/**
 * Uma proposta por movimento de cofrinho: transferência entre a conta e o cofrinho do mesmo banco (não é gasto).
 * Se o print diz que é programada, a próxima já fica agendada todo mês. Já anotada (mesmo valor e dia), não repete.
 */
export function propostasDeCofrinho(movs = [], { accounts = [], transferencias = [] } = {}) {
  return movs.map(m => {
    const conta = contaDoBanco(m.banco, accounts);
    const nome = m.descricao || 'cofrinho';
    const prog = m.programada ? ' (reserva programada)' : '';
    if (!conta) {
      return { texto: `🐷 Vi ${formatBRL(m.valorCents)} ${m.ida ? 'indo pro' : 'voltando do'} ${nome} em ${dm(m.data)}${prog}. Isso não é gasto: o dinheiro só mudou de lugar. Pra eu anotar, cadastra a conta${m.banco ? ` do ${m.banco}` : ''} em Contas e manda o print de novo.` };
    }
    const cofre = cofrinhoDoMesmoBanco(conta, accounts);
    const [deId, paraId] = m.ida ? [conta.id, cofre?.id || null] : [cofre?.id || null, conta.id];
    const ja = cofre && transferencias.some(t => t.deId === deId && t.paraId === paraId && t.amountCents === m.valorCents && t.date === m.data);
    if (ja) return { texto: `🐷 Os ${formatBRL(m.valorCents)} ${m.ida ? 'pro' : 'do'} ${nome} de ${dm(m.data)} já estão anotados.` };
    const cria = cofre ? '' : ` Você ainda não tem cofrinho do ${conta.bank} aqui: eu já crio um, pra te facilitar.`;
    const repete = m.programada && m.ida ? ` Como é programada, já deixo a próxima agendada pra todo dia ${Number(m.data.slice(8, 10))}; se o banco parar, é só cancelar no Início, em Transferências.` : '';
    return {
      texto: `🐷 Vi ${formatBRL(m.valorCents)} ${m.ida ? 'indo pro' : 'voltando do'} ${nome} em ${dm(m.data)}${prog}. Isso não é gasto: o dinheiro só mudou de lugar. Anoto como transferência ${m.ida ? `do ${accountLabel(conta)} pro cofrinho` : `do cofrinho pro ${accountLabel(conta)}`}?${cria}${repete}`,
      acao: { tipo: 'cofrinho_mov', deId, paraId, contaId: conta.id, bank: conta.bank, amountCents: m.valorCents, date: m.data, note: nome, programada: m.programada && m.ida },
    };
  });
}
