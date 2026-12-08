// Agendamento no print (C.A.O.S. 3.5.0, JF, 08/12, print do Mercado Pago com um Pix de R$ 1.000 "Agendado para
// 5/jan/2027": "o C.A.O.S. pode ler isso e perceber: vi um negócio aqui no seu print, quer que eu anote como débito
// recorrente? E me fala, isso é alguma conta ou é transferência de dinheiro entre contas?").
// Função pura: lê o que a IA achou e conversa; quem grava é a UI, depois do Confirmar.
// - Conta (boleto, aluguel, mensalidade) → compromisso em Mês → Compromissos (todo mês ou só essa vez).
// - Transferência entre as próprias contas → transferência agendada: só mexe nos saldos no dia.
import { accountLabel, formatBRL } from '../engine.js';

const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const dm = iso => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
// JF, 08/12: "se está agendado, é porque possivelmente é recorrente": a pergunta já sugere isso
const PERGUNTA_REPETE = 'Agendamento costuma se repetir: isso é recorrente, todo mês? Quer que eu deixe anotado como recorrente?';
const contasDe = accounts => accounts.filter(a => a.tipo !== 'cartao' && !a.paraQuem);
const nomeDe = (a, accounts) => {
  const t = ` ${norm(a).replace(/[,.;:!?()]/g, ' ')} `;
  let melhor = null;
  for (const c of contasDe(accounts)) {
    for (const n of [accountLabel(c), c.bank, c.nickname].filter(Boolean).map(norm)) {
      if (n.length >= 2 && t.includes(` ${n} `) && (!melhor || n.length > melhor.n.length)) melhor = { c, n };
    }
  }
  return melhor?.c || null;
};

/** Os agendamentos de saída que a IA leu (servidor 3.5.0, campo `agendados`), só os de hoje em diante. */
export function agendadosDaLeitura(r = {}, hoje = '') {
  return (Array.isArray(r.agendados) ? r.agendados : [])
    .filter(x => x && Number.isInteger(x.valor_centavos) && x.valor_centavos > 0 && /^\d{4}-\d{2}-\d{2}$/.test(x.data || '') && x.data >= hoje && x.sentido !== 'entrada')
    .slice(0, 5)
    .map(x => ({ valorCents: x.valor_centavos, data: x.data, descricao: String(x.descricao || '').slice(0, 60) }));
}

/** A primeira pergunta: "vi um agendamento… é conta ou transferência entre suas contas?". `deId`: a conta do print. */
export function perguntaDoAgendado(fila, { deId = null } = {}) {
  const [ag, ...resto] = fila;
  if (!ag) return null;
  const quem = ag.descricao ? ` (${ag.descricao})` : '';
  return {
    // JF, 08/12: "transferência entre contas não é gasto nem entrada, é só ajuste de saldo entre bancos, se for da mesma
    // pessoa pra mesma pessoa. O C.A.O.S. pergunta isso pra não dar erro": por isso a pergunta separa você × outra pessoa
    fato: `Opa, vi um agendamento nesse print: ${formatBRL(ag.valorCents)}${quem} marcado pra ${dm(ag.data)}. Quer que eu anote? Me fala: é pra você mesmo, de uma conta sua pra outra conta sua? Ou é uma conta ou um Pix pra outra pessoa?`,
    cru: true, sugestoes: ['Pra mim, entre minhas contas', 'Conta ou Pix pra outra pessoa', 'Não anota'],
    aguardar: { tipo: 'agendado', passo: 'tipo', ag, deId, resto },
  };
}

const proxima = (espera, fato) => {
  const p = perguntaDoAgendado(espera.resto || [], { deId: espera.deId });
  return p ? { ...p, fato: `${fato}\n\n${p.fato}` } : null;
};

// com mais de um agendamento no print, a pergunta do próximo vem junto (o Confirmar grava o atual)
const comProxima = (espera, r) => {
  const p = perguntaDoAgendado(espera.resto || [], { deId: espera.deId });
  return p ? { ...r, fato: `${r.fato}\n\nE tem mais um: ${p.fato.replace(/^Opa, vi um agendamento nesse print: /, '')}`, sugestoes: p.sugestoes, aguardar: p.aguardar } : r;
};

/**
 * A resposta de cada passo. Devolve { fato, sugestoes, acao?, aguardar? } ou null (a resposta não era pra ela).
 * Passos: tipo → (conta) repete → acao `criar_compromisso`; tipo → (transferência) [de] → para → acao `transferir`.
 */
export function respostaDoAgendado(espera, texto, { accounts = [] } = {}) {
  const tx = norm(texto).trim();
  const { ag } = espera;
  const pular = /^(nao|n|nao anota|deixa|deixa pra la|pula|pular|esquece|cancela|nada|depois)\b/.test(tx);
  if (pular && espera.passo === 'tipo') return proxima(espera, 'Beleza, não anotei esse.') || { fato: 'Beleza, não anotei nada.', cru: true, sugestoes: [] };
  if (/^(cancela|cancelar|esquece|parar|para)\b/.test(tx)) return { fato: 'Beleza, não anotei nada.', cru: true, sugestoes: [] };
  const contas = contasDe(accounts);
  const nomeDoAg = ag.descricao || 'Agendamento';
  if (espera.passo === 'tipo') {
    if (/\b(transf\w*|entre (as )?(minhas )?contas|minha conta|outra conta|pra mim|pra mim mesmo|guardar|poupanca|cofrinho)\b/.test(tx)) {
      if (contas.length < 2) return { fato: 'Pra anotar transferência entre contas, você precisa de pelo menos 2 contas cadastradas em 🏦 Contas.', cru: true, sugestoes: [] };
      if (!espera.deId) return { fato: 'De qual conta sai esse dinheiro?', cru: true, sugestoes: contas.slice(0, 4).map(accountLabel), aguardar: { ...espera, passo: 'de' } };
      const outras = contas.filter(c => c.id !== espera.deId);
      return { fato: `E vai pra qual conta? (sai de ${accountLabel(contas.find(c => c.id === espera.deId))})`, cru: true, sugestoes: outras.slice(0, 4).map(accountLabel), aguardar: { ...espera, passo: 'para' } };
    }
    if (/\b(conta|boleto|aluguel|mensalidade|parcela|pagar|pagamento|debito|fatura|luz|agua|internet|escola|faculdade|condominio|outra pessoa|outro|alguem|pix)\b/.test(tx)) {
      return { fato: PERGUNTA_REPETE, cru: true, sugestoes: ['Sim, todo mês', 'Só essa vez'], aguardar: { ...espera, passo: 'repete' } };
    }
    return { fato: 'Não entendi. É pra você mesmo (de uma conta sua pra outra) ou pra outra pessoa (conta, boleto, Pix)? Toca numa opção aí embaixo.', cru: true, sugestoes: ['Pra mim, entre minhas contas', 'Conta ou Pix pra outra pessoa', 'Não anota'], aguardar: espera };
  }
  if (espera.passo === 'repete') {
    const todo = /\b(todo|toda|todos|mensal|sempre|recorrente|repete|sim)\b/.test(tx);
    const uma = /\b(so essa|so esse|uma vez|essa vez|unica|nao repete|nao)\b/.test(tx);
    if (!todo && !uma) return { fato: PERGUNTA_REPETE, cru: true, sugestoes: ['Sim, todo mês', 'Só essa vez'], aguardar: espera };
    const dia = Number(ag.data.slice(8, 10));
    const acao = { tipo: 'criar_compromisso', nome: nomeDoAg, valorCents: ag.valorCents, dia, inicioMes: ag.data.slice(0, 7), vezes: todo ? null : 1, accountId: espera.deId || null };
    const fato = `Fechado: conta "${nomeDoAg}", ${formatBRL(ag.valorCents)}, ${todo ? `todo dia ${dia}, a partir de ${dm(ag.data).slice(3)}` : `só no dia ${dm(ag.data)}`}. Ela entra em 📅 Mês → Compromissos e eu te lembro perto do dia. Confirma aí embaixo.`;
    return comProxima(espera, { fato, cru: true, sugestoes: [], acao });
  }
  if (espera.passo === 'de') {
    const de = nomeDe(texto, accounts);
    if (!de) return { fato: 'Não achei essa conta. Toca num nome aí embaixo.', cru: true, sugestoes: contas.slice(0, 4).map(accountLabel), aguardar: espera };
    return { fato: 'E vai pra qual conta?', cru: true, sugestoes: contas.filter(c => c.id !== de.id).slice(0, 4).map(accountLabel), aguardar: { ...espera, deId: de.id, passo: 'para' } };
  }
  if (espera.passo === 'para') {
    const para = nomeDe(texto, accounts.filter(a => a.id !== espera.deId));
    const de = contas.find(c => c.id === espera.deId);
    if (!para || !de) return { fato: 'Não achei essa conta. Toca num nome aí embaixo.', cru: true, sugestoes: contas.filter(c => c.id !== espera.deId).slice(0, 4).map(accountLabel), aguardar: espera };
    return { fato: PERGUNTA_REPETE, cru: true, sugestoes: ['Sim, todo mês', 'Só essa vez'], aguardar: { ...espera, paraId: para.id, passo: 'repete_t' } };
  }
  if (espera.passo === 'repete_t') {
    const todo = /\b(todo|toda|todos|mensal|sempre|recorrente|repete|sim)\b/.test(tx);
    const uma = /\b(so essa|so esse|uma vez|essa vez|unica|nao repete|nao)\b/.test(tx);
    if (!todo && !uma) return { fato: PERGUNTA_REPETE, cru: true, sugestoes: ['Sim, todo mês', 'Só essa vez'], aguardar: espera };
    const de = contas.find(c => c.id === espera.deId), para = contas.find(c => c.id === espera.paraId);
    if (!de || !para) return { fato: 'Não achei mais essas contas. Confere em 🏦 Contas?', cru: true, sugestoes: [] };
    const acao = { tipo: 'transferir', deId: de.id, paraId: para.id, amountCents: ag.valorCents, date: ag.data, note: nomeDoAg, ...(todo ? { repete: 'mensal' } : {}) };
    const quando = todo ? `todo dia ${Number(ag.data.slice(8, 10))}, a partir de ${dm(ag.data)}` : `agendada pra ${dm(ag.data)}`;
    return comProxima(espera, { fato: `Fechado: transferência de ${formatBRL(ag.valorCents)} de ${accountLabel(de)} pra ${accountLabel(para)}, ${quando}. Como é de você pra você, não é gasto nem entrada: só o dinheiro mudando de banco, no dia.${todo ? ' Pra parar, é só cancelar a próxima no Início, em Transferências.' : ''} Confirma aí embaixo.`, cru: true, sugestoes: [], acao });
  }
  return null;
}
