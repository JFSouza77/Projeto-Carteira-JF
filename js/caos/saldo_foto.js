// Print de saldo (C.A.O.S. 3.4.8, JF, 08/12: mandou 2 prints do app do Banestes com a legenda "Esse é o meu saldo atual
// no Banestes. Conta Corrente e Poupança" e o C.A.O.S. respondeu "Não achei valor nessas fotos"). A leitura de foto só
// procurava gasto; print da tela do banco com o SALDO tem que virar "acertar o saldo" da conta certa (corrente,
// poupança…), igual ao "meu saldo no Inter é 850" do chat (3.3.1). Função pura: lê o que a IA devolveu e propõe; quem
// grava é a UI, depois do Confirmar.
import { accountBalance, accountLabel, formatBRL, parseAmount } from '../engine.js';

const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** A legenda fala de saldo ("esse é meu saldo no Banestes")? Gasto e entrada continuam sendo gasto e entrada. */
export function pedeSaldo(legenda = '') {
  const t = norm(legenda);
  return /\bsaldos?\b/.test(t) && !/\b(gastei|paguei|comprei|recebi|caiu|transferi|explica|o que (e|significa))\b/.test(t);
}

/** Tipo da conta pelo rótulo do print: "Poupança" → poupanca; "Conta corrente" → corrente; "Cofrinho/Caixinha" → cofrinho. */
export function subtipoDoRotulo(rotulo = '') {
  const t = norm(rotulo);
  if (/poup/.test(t)) return 'poupanca';
  if (/cofrinho|caixinha|porquinho|reserva/.test(t)) return 'cofrinho';
  if (/corrente|conta pagamento|disponivel/.test(t)) return 'corrente';
  return null;
}

const VALOR = '(-?)\\s*R\\$\\s*(-?)\\s*([\\d.]+,\\d{2})';

/**
 * Saldos escritos num texto da IA. Primeiro o formato pedido ("SALDO: Poupança = R$ 3.021,83"); sem ele, só valor
 * que venha logo depois da palavra "saldo" (o print do banco também mostra Pix e transações, que não são saldo).
 */
export function saldosDoTexto(texto = '') {
  const s = String(texto || '');
  const fora = [];
  const pedido = new RegExp(`SALDO:\\s*([^=\\n]{0,40})=\\s*${VALOR}`, 'gi');
  for (const m of s.matchAll(pedido)) {
    const v = parseAmount(m[4]);
    if (v != null) fora.push({ rotulo: m[1].trim(), valorCents: (m[2] || m[3] ? -1 : 1) * v });
  }
  if (fora.length) return fora;
  const solto = new RegExp(`((?:[\\wÀ-ú]+\\s+){0,4})saldo([^R\\n]{0,40})${VALOR}`, 'gi');
  for (const m of s.matchAll(solto)) {
    const v = parseAmount(m[5]);
    if (v != null) fora.push({ rotulo: `${m[1]} ${m[2]}`.trim(), valorCents: (m[3] || m[4] ? -1 : 1) * v });
  }
  return fora;
}

/** Os saldos que vieram da leitura da foto: o campo `saldos` (servidor novo) ou o que a IA escreveu no resumo. */
export function saldosDaLeitura(r = {}) {
  if (Array.isArray(r.saldos) && r.saldos.length) {
    return r.saldos.filter(x => x && Number.isInteger(x.valor_centavos)).map(x => ({ rotulo: String(x.conta || ''), valorCents: x.valor_centavos }));
  }
  return saldosDoTexto(r.resumo || '');
}

/** A pergunta que vai pra IA (rota de explicar) quando o servidor ainda não devolve `saldos`. */
export const PERGUNTA_SALDO = 'Qual é o SALDO que aparece neste print do app do banco? Não conte Pix, transações, favoritos nem limite: só o saldo. Responda só assim, uma linha por saldo: SALDO: <tipo da conta, ex.: Conta corrente ou Poupança> = R$ <valor>. Se não tiver saldo, responda SEM SALDO.';

const mesmoBanco = (a, b) => norm(a.bank) === norm(b.bank);
// 3.4.9 (JF, 08/12: tinha "Banestes · Poupança" e o C.A.O.S. disse que não tinha poupança): o tipo vem do subtipo ou,
// se a conta foi cadastrada como corrente com o apelido "Poupança", do apelido
const tipoDaConta = a => (a.subtipo && a.subtipo !== 'corrente' ? a.subtipo : subtipoDoRotulo(a.nickname) || a.subtipo || 'corrente');

/**
 * Proposta de acertar os saldos lidos. `banco` é a conta citada na legenda (se houver): os saldos vão pras contas
 * daquele banco, cada um no tipo certo (corrente, poupança, cofrinho). Saldo sem conta que combine não é gravado
 * em outra conta: o C.A.O.S. avisa e diz como cadastrar.
 * Devolve { texto, acao } (acao null quando não tem o que acertar).
 */
export function propostaDeSaldos(saldos, { accounts = [], expenses = [], incomes = [], transferencias = [], banco = null } = {}) {
  const contas = accounts.filter(a => a.tipo !== 'cartao');
  // o mesmo saldo em 2 prints (ou repetido pela IA) conta uma vez só
  const vistos = new Set();
  const lista = (saldos || []).filter(x => {
    const k = `${subtipoDoRotulo(x.rotulo) || ''}:${x.valorCents}`;
    if (vistos.has(k)) return false;
    vistos.add(k); return true;
  });
  if (!lista.length) return { texto: '', acao: null };
  if (!contas.length) return { texto: `Li ${lista.map(x => formatBRL(x.valorCents)).join(' e ')} de saldo, mas você ainda não tem conta cadastrada. Cadastra em 🏦 Contas (o banco e o tipo) que eu guardo.`, acao: null };
  const doBanco = banco ? contas.filter(a => mesmoBanco(a, banco)) : contas;
  const usadas = new Set();
  const itens = [], linhas = [], sobras = [];
  for (const x of lista) {
    const sub = subtipoDoRotulo(x.rotulo);
    const livres = doBanco.filter(a => !usadas.has(a.id));
    let a = null;
    if (sub) a = livres.find(c => tipoDaConta(c) === sub) || null;
    else if (livres.length === 1) a = livres[0];
    else a = livres.find(c => tipoDaConta(c) === 'corrente') || null;
    // sem banco na legenda e com mais de uma conta daquele tipo, não dá pra adivinhar
    if (a && !banco && doBanco.filter(c => tipoDaConta(c) === tipoDaConta(a)).length > 1) a = null;
    const nomeDoPrint = x.rotulo ? x.rotulo.replace(/\s+/g, ' ').trim() : 'Saldo';
    if (!a) { sobras.push({ x, sub, nomeDoPrint }); continue; }
    usadas.add(a.id);
    const atual = accountBalance(a, expenses, incomes, transferencias);
    const dif = x.valorCents - atual;
    const comp = dif === 0 ? 'igualzinho ao que eu tinha' : `eu tinha ${formatBRL(atual)}, ${dif > 0 ? `${formatBRL(dif)} a mais` : `${formatBRL(-dif)} a menos`}`;
    linhas.push(`• ${accountLabel(a)}: ${formatBRL(x.valorCents)} (${comp})`);
    itens.push({ accountId: a.id, valorCents: x.valorCents });
  }
  const nomeBanco = banco ? banco.bank : 'esse banco';
  const avisos = sobras.map(({ x, sub, nomeDoPrint }) => sub && sub !== 'corrente'
    ? `• ${nomeDoPrint}: ${formatBRL(x.valorCents)}, mas não tem ${sub === 'poupanca' ? 'poupança' : 'cofrinho'} d${banco ? 'o ' : 'e '}${nomeBanco} cadastrad${sub === 'poupanca' ? 'a' : 'o'}. Cadastra em 🏦 Contas (tipo ${sub === 'poupanca' ? 'Poupança' : 'Cofrinho'}) e me manda o print de novo que eu guardo.`
    : `• ${nomeDoPrint}: ${formatBRL(x.valorCents)}, mas não sei de qual conta é. Manda de novo com a legenda dizendo o banco, tipo "meu saldo no Nubank".`);
  if (!itens.length) return { texto: `Li o saldo do print:\n${avisos.join('\n')}`, acao: null };
  const acao = itens.length === 1 ? { tipo: 'atualizar_saldo', ...itens[0] } : { tipo: 'atualizar_saldo', itens };
  return {
    texto: `Li o saldo do print:\n${linhas.join('\n')}${avisos.length ? `\n${avisos.join('\n')}` : ''}\nIsso não vira gasto nem entrada: só acerto o saldo ${itens.length === 1 ? 'da conta' : 'das contas'}. Confirma aí embaixo.`,
    acao,
  };
}
