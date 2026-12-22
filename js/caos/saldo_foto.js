// Print de saldo (C.A.O.S. 3.4.8, JF, 08/12: mandou 2 prints do app do Banestes com a legenda "Esse é o meu saldo atual
// no Banestes. Conta Corrente e Poupança" e o C.A.O.S. respondeu "Não achei valor nessas fotos"). A leitura de foto só
// procurava gasto; print da tela do banco com o SALDO tem que virar "acertar o saldo" da conta certa (corrente,
// poupança…), igual ao "meu saldo no Inter é 850" do chat (3.3.1). Função pura: lê o que a IA devolveu e propõe; quem
// grava é a UI, depois do Confirmar.
import { BANKS, GRUPO_TRANSPORTE, accountBalance, accountLabel, ehCartaoTransporte, formatBRL, parseAmount } from '../engine.js';

const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** A legenda fala de saldo ("esse é meu saldo no Banestes")? Gasto e entrada continuam sendo gasto e entrada. */
export function pedeSaldo(legenda = '') {
  const t = norm(legenda);
  return /\bsaldos?\b/.test(t) && !/\b(gastei|paguei|comprei|recebi|caiu|transferi|explica|o que (e|significa))\b/.test(t);
}

/** Tipo da conta pelo rótulo do print: "Poupança" → poupanca; "Conta corrente" → corrente; "Cofrinho/Caixinha" → cofrinho. */
export function subtipoDoRotulo(rotulo = '') {
  const t = norm(rotulo);
  // 3.1.5.2 (JF, 22/12, print do Banestes com o "Saldo do cartão" do GVBus logo abaixo da conta corrente): saldo de
  // cartão de ônibus/metrô é do cartão de transporte, nunca da poupança ou da corrente do banco
  if (cartaoDoRotulo(rotulo)) return 'transporte';
  if (/poup/.test(t)) return 'poupanca';
  if (/cofrinho|caixinha|porquinho|reserva/.test(t)) return 'cofrinho';
  if (/corrente|conta pagamento|disponivel/.test(t)) return 'corrente';
  return null;
}

// 3.1.5.2: o cartão de transporte que o rótulo cita ("Cartão GVBus", "Bilhete Único") → o nome da lista de bancos.
// Sem nome conhecido mas com cara de transporte ("cartão de ônibus"), devolve 'transporte'.
const APELIDOS_TRANSPORTE = [[/gv ?bus|cartao gv\b|transcol/, 'Cartão GV (GVBus)'], [/bilhete unico/, 'Bilhete Único (SP)'], [/cartao top\b/, 'Cartão TOP (SP)'],
  [/riocard/, 'Riocard Mais'], [/\bjae\b/, 'Jaé (Rio)'], [/bhbus/, 'Cartão BHBUS'], [/\bvem\b/, 'VEM (Recife)'], [/salvador card/, 'Salvador Card'],
  [/cartao tri\b/, 'Cartão TRI (Porto Alegre)'], [/sitpass/, 'SitPass (Goiânia)'], [/cartao bom\b/, 'Cartão BOM (SP)']];
export function cartaoDoRotulo(rotulo = '') {
  const t = norm(rotulo);
  const achou = APELIDOS_TRANSPORTE.find(([re]) => re.test(t));
  if (achou && GRUPO_TRANSPORTE.includes(achou[1])) return achou[1];
  return /\b(onibus|metro|trem|passagem|vale transporte|cartao transporte|bilhete)\b/.test(t) ? 'transporte' : '';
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

// 2.8.6 (JF, 09/12: "o usuário não tem isso criado, mas está mandando um print dele: crio e já anoto. Vale até pra
// cartão de benefício, tipo Lecard com saldo"): o nome do banco/app que a IA leu, no jeito da lista de bancos do app
// ("LECARD" → "LeCard", "pluxee" → "Sodexo (Pluxee)"); fora da lista, o nome como veio, com a 1ª letra maiúscula.
const chave = t => norm(t).replace(/[^a-z0-9]/g, '');
export function nomeDoBanco(lido = '') {
  const k = chave(lido);
  if (k.length < 2) return '';
  const achou = BANKS.find(b => chave(b) === k) || BANKS.find(b => chave(b.replace(/\s*\(.*\)/, '')) === k)
    || BANKS.find(b => (b.match(/\(([^)]+)\)/) || [])[1] && chave(b.match(/\(([^)]+)\)/)[1]) === k)
    || BANKS.find(b => k.length >= 4 && chave(b).startsWith(k));
  if (achou && !/^(Outro|Carteira)/.test(achou)) return achou;
  const s = String(lido).trim().slice(0, 40);
  return s === s.toUpperCase() && s.length > 3 ? s[0] + s.slice(1).toLowerCase() : s[0].toUpperCase() + s.slice(1);
}
// conta do mesmo banco, mesmo escrito diferente ("Banco Inter" e "Inter"): na dúvida, não cria outra
const bancoTem = (contas, nome) => contas.filter(a => { const x = chave(a.bank), y = chave(nome);
  return x === y || (Math.min(x.length, y.length) >= 3 && (x.includes(y) || y.includes(x))); });
// 3.4.9 (JF, 08/12: tinha "Banestes · Poupança" e o C.A.O.S. disse que não tinha poupança): o tipo vem do subtipo ou,
// se a conta foi cadastrada como corrente com o apelido "Poupança", do apelido
const tipoDaConta = a => (a.subtipo && a.subtipo !== 'corrente' ? a.subtipo : subtipoDoRotulo(a.nickname) || a.subtipo || 'corrente');

/**
 * Proposta de acertar os saldos lidos. `banco` é a conta citada na legenda (se houver): os saldos vão pras contas
 * daquele banco, cada um no tipo certo (corrente, poupança, cofrinho). Saldo sem conta que combine não é gravado
 * em outra conta: o C.A.O.S. avisa e diz como cadastrar.
 * Devolve { texto, acao } (acao null quando não tem o que acertar).
 */
export function propostaDeSaldos(saldos, { accounts = [], expenses = [], incomes = [], transferencias = [], banco = null, bancoLido = '' } = {}) {
  const contas = accounts.filter(a => a.tipo !== 'cartao');
  // o mesmo saldo em 2 prints (ou repetido pela IA) conta uma vez só
  const vistos = new Set();
  const lista = (saldos || []).filter(x => {
    const k = `${subtipoDoRotulo(x.rotulo) || ''}:${x.valorCents}`;
    if (vistos.has(k)) return false;
    vistos.add(k); return true;
  });
  if (!lista.length) return { texto: '', acao: null };
  // 3.1.5.2: saldo de cartão de transporte vai pro cartão de transporte (o que já existe, ou crio), à parte do banco
  const transp = lista.filter(x => subtipoDoRotulo(x.rotulo) === 'transporte');
  if (transp.length) {
    const resto = propostaDeSaldos(lista.filter(x => !transp.includes(x)), { accounts: accounts.filter(a => !ehCartaoTransporte(a)), expenses, incomes, transferencias, banco, bancoLido });
    const itens = [], linhas = [];
    for (const x of transp) {
      const nome = cartaoDoRotulo(x.rotulo);
      const tc = accounts.filter(ehCartaoTransporte);
      const a = (nome !== 'transporte' && tc.find(c => c.bank === nome)) || (tc.length === 1 ? tc[0] : null);
      if (a) {
        const atual = accountBalance(a, expenses, incomes, transferencias);
        const dif = x.valorCents - atual;
        linhas.push(`• ${accountLabel(a)}: ${formatBRL(x.valorCents)} (${dif === 0 ? 'igualzinho ao que eu tinha' : `eu tinha ${formatBRL(atual)}, ${dif > 0 ? `${formatBRL(dif)} a mais` : `${formatBRL(-dif)} a menos`}`})`);
        itens.push({ accountId: a.id, valorCents: x.valorCents });
      } else if (nome !== 'transporte') {
        linhas.push(`• ${nome} (novo, em Saldo em app): ${formatBRL(x.valorCents)}`);
        itens.push({ criar: { bank: nome, subtipo: 'app' }, valorCents: x.valorCents });
      } else linhas.push(`• ${x.rotulo || 'Cartão de transporte'}: ${formatBRL(x.valorCents)}, mas não sei qual cartão é. Cadastra em 🏦 Contas (Saldo em app) e me manda o print de novo.`);
    }
    const doResto = resto.acao ? (resto.acao.itens || [{ accountId: resto.acao.accountId, valorCents: resto.acao.valorCents }]) : [];
    const todos = [...doResto, ...itens];
    const linhasResto = resto.texto ? resto.texto.split('\n').filter(l => l.startsWith('• ')) : [];
    if (!todos.length) return { texto: `Li o saldo do print:\n${[...linhasResto, ...linhas].join('\n')}`, acao: null };
    return {
      texto: `Li o saldo do print:\n${[...linhasResto, ...linhas].join('\n')}\nO saldo do cartão de transporte é o que o app mostrou na última leitura do cartão; passagem paga depois disso ainda vai descontar. Nada disso vira gasto: só acerto o saldo. Confirma aí embaixo.`,
      acao: todos.length === 1 && !todos[0].criar ? { tipo: 'atualizar_saldo', ...todos[0] } : { tipo: 'atualizar_saldo', itens: todos },
    };
  }
  // 2.8.6: banco do print que ainda não tem conta no app: crio a conta (a pessoa confirma) com o saldo do print, em vez
  // de jogar o saldo numa conta de outro banco ou mandar cadastrar antes
  const novoBanco = !banco && nomeDoBanco(bancoLido);
  if (novoBanco && !bancoTem(contas, novoBanco).length) {
    const vistosSub = new Set();
    const criar = lista.filter(x => { const s = subtipoDoRotulo(x.rotulo) || 'corrente'; if (vistosSub.has(s)) return false; vistosSub.add(s); return true; })
      .map(x => ({ criar: { bank: novoBanco, subtipo: subtipoDoRotulo(x.rotulo) || 'corrente' }, valorCents: x.valorCents }));
    const nomeTipo = s => (s === 'poupanca' ? 'Poupança' : s === 'cofrinho' ? 'Cofrinho' : 'Conta');
    return {
      texto: `Li o saldo do print, e ${novoBanco} ainda não está nas suas contas. Crio e já anoto:\n${criar.map(c => `• ${novoBanco} · ${nomeTipo(c.criar.subtipo)}: ${formatBRL(c.valorCents)}`).join('\n')}\nIsso não vira gasto nem entrada: é o saldo de partida. Confirma aí embaixo.`,
      acao: { tipo: 'atualizar_saldo', itens: criar },
    };
  }
  if (!contas.length) return { texto: `Li ${lista.map(x => formatBRL(x.valorCents)).join(' e ')} de saldo, mas não sei de qual banco é. Manda de novo com a legenda dizendo o banco, tipo "meu saldo no Nubank", que eu crio a conta e guardo.`, acao: null };
  const doBanco = banco ? contas.filter(a => mesmoBanco(a, banco)) : novoBanco ? bancoTem(contas, novoBanco) : contas; // 2.8.6: o banco do print, se a IA leu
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
  // 2.8.6: poupança ou cofrinho que o print mostra num banco que você já tem, mas sem esse tipo: crio junto
  if (banco) {
    for (const s of [...sobras]) {
      if (!s.sub || s.sub === 'corrente') continue;
      itens.push({ criar: { bank: banco.bank, subtipo: s.sub }, valorCents: s.x.valorCents });
      linhas.push(`• ${banco.bank} · ${s.sub === 'poupanca' ? 'Poupança' : 'Cofrinho'} (nova): ${formatBRL(s.x.valorCents)}`);
      sobras.splice(sobras.indexOf(s), 1);
    }
  }
  const avisos = sobras.map(({ x, sub, nomeDoPrint }) => sub && sub !== 'corrente'
    ? `• ${nomeDoPrint}: ${formatBRL(x.valorCents)}, mas não tem ${sub === 'poupanca' ? 'poupança' : 'cofrinho'} d${banco ? 'o ' : 'e '}${nomeBanco} cadastrad${sub === 'poupanca' ? 'a' : 'o'}. Cadastra em 🏦 Contas (tipo ${sub === 'poupanca' ? 'Poupança' : 'Cofrinho'}) e me manda o print de novo que eu guardo.`
    : `• ${nomeDoPrint}: ${formatBRL(x.valorCents)}, mas não sei de qual conta é. Manda de novo com a legenda dizendo o banco, tipo "meu saldo no Nubank".`);
  if (!itens.length) return { texto: `Li o saldo do print:\n${avisos.join('\n')}`, acao: null };
  const acao = itens.length === 1 && !itens[0].criar ? { tipo: 'atualizar_saldo', ...itens[0] } : { tipo: 'atualizar_saldo', itens };
  return {
    texto: `Li o saldo do print:\n${linhas.join('\n')}${avisos.length ? `\n${avisos.join('\n')}` : ''}\nIsso não vira gasto nem entrada: só acerto o saldo ${itens.length === 1 ? 'da conta' : 'das contas'}. Confirma aí embaixo.`,
    acao,
  };
}

// 3.5.2 (JF, 08/12: "rendimento é um tipo de entrada. O C.A.O.S. vai ter que aprender a contar se esse rendimento já
// entrou, se ele mudou o saldo desde a última vez, se afetou ou não os gastos"). O banco mostra o rendimento de um
// PERÍODO ("hoje", "este mês", "nos últimos 5 meses"), então o novo é a diferença pro print anterior do mesmo período,
// menos o que a pessoa já anotou à mão como rendimento nessa conta desde então. Função pura.
const MESES = 'janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro';
/** Período do texto do banco: 'dia' (hoje/ontem), 'mes' (este mês, em dezembro) ou 'janela' (últimos N meses, total). */
export function periodoDoRendimento(texto = '') {
  const t = norm(texto);
  if (/\b(hoje|ontem|no dia|do dia)\b/.test(t)) return { tipo: 'dia', chave: 'dia' };
  if (new RegExp(`\\b((n?este|no|do) mes|mes atual|(em|de) (${MESES}))\\b`).test(t)) return { tipo: 'mes', chave: 'mes' };
  // a janela é comparável só se for a mesma ("nos ultimos 5 meses" × "nos ultimos 5 meses")
  const chave = t.replace(/r\$\s*[\d.,]+/g, '').replace(/\brendeu\b|\brendimentos?\b/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  return { tipo: 'janela', chave };
}

/**
 * Quanto do rendimento do print é NOVO. `anterior`: o `rendeuPrint` guardado na conta ({ cents, texto, em });
 * `agora`: { cents, texto }. Devolve { novoCents, jaAnotadoCents, motivo } com motivo:
 * 'primeira' (nunca vi), 'cresceu' (mesmo período, valor subiu), 'novo_periodo' (outro dia/mês: tudo é novo),
 * 'igual' (nada novo), 'periodo_mudou' (janela diferente: não dá pra saber).
 */
export function rendimentoNovo({ anterior = null, agora, hoje, accountId = null, incomes = [] }) {
  const p = periodoDoRendimento(agora?.texto);
  const diaAnt = anterior?.em ? isoLocal(anterior.em) : null;
  let bruto = 0, motivo, desde = null;
  if (!anterior || !Number.isInteger(anterior.cents)) {
    motivo = 'primeira'; bruto = agora.cents;
    desde = p.tipo === 'dia' ? hoje : p.tipo === 'mes' ? `${hoje.slice(0, 7)}-01` : null;
  } else {
    const pa = periodoDoRendimento(anterior.texto);
    const mesmo = p.tipo === 'dia' ? diaAnt === hoje : p.tipo === 'mes' ? diaAnt?.slice(0, 7) === hoje.slice(0, 7) : pa.chave === p.chave;
    if (pa.tipo !== p.tipo) { motivo = 'periodo_mudou'; }
    else if (!mesmo && p.tipo !== 'janela') { motivo = 'novo_periodo'; bruto = agora.cents; desde = diaAnt; }
    else if (!mesmo) { motivo = 'periodo_mudou'; }
    else if (agora.cents > anterior.cents) { motivo = 'cresceu'; bruto = agora.cents - anterior.cents; desde = diaAnt; }
    else motivo = 'igual';
  }
  // "contar se já entrou": rendimento anotado à mão nessa conta desde o último print não conta de novo
  const jaAnotadoCents = !bruto || !desde ? 0 : incomes
    .filter(i => i.sourceId === 'rendimento' && i.accountId === accountId && !i.prevista && i.date >= desde && !i.doPrint)
    .reduce((s, i) => s + i.amountCents, 0);
  return { novoCents: Math.max(0, bruto - jaAnotadoCents), jaAnotadoCents, motivo, periodo: p.tipo };
}
const isoLocal = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/**
 * A fala depois de atualizar o saldo: explica a diferença do saldo (quanto foi rendimento) e propõe anotar o rendimento
 * novo como entrada. Rendimento é entrada: não mexe nos gastos nem no orçamento. Ele já está dentro do saldo do print,
 * então a entrada é anotada "antes" do saldo (não soma duas vezes). Devolve { texto, acao|null }.
 */
export function falaDoRendimento({ r, difCents = 0, conta, agora }) {
  const nome = accountLabel(conta);
  const partes = [];
  if (r.motivo === 'igual') return { texto: `O rendimento de ${nome} continua ${formatBRL(agora.cents)}, igual ao último print: nada novo pra anotar.`, acao: null };
  if (r.motivo === 'periodo_mudou') return { texto: `O banco mudou o período do rendimento (agora: "${agora.texto || formatBRL(agora.cents)}"), então não dá pra saber quanto é novo. Guardei esse número como referência: no próximo print do mesmo jeito, eu calculo.`, acao: null };
  if (r.jaAnotadoCents) partes.push(`Você já tinha anotado ${formatBRL(r.jaAnotadoCents)} de rendimento nessa conta, então esse eu não conto de novo.`);
  if (!r.novoCents) return { texto: partes.join(' ') || 'Nada de rendimento novo pra anotar.', acao: null };
  if (difCents > 0) {
    const resto = difCents - r.novoCents;
    partes.push(resto > 0
      ? `Dos ${formatBRL(difCents)} a mais no saldo, ${formatBRL(r.novoCents)} é rendimento; os outros ${formatBRL(resto)} vieram de outra coisa (se foi uma entrada que escapou, me conta).`
      : `Os ${formatBRL(difCents)} a mais no saldo se explicam pelo rendimento.`);
  }
  const quando = r.motivo === 'primeira' && r.periodo === 'janela'
    ? ` É a primeira vez que eu vejo o rendimento dessa conta e ele é de um período longo ("${agora.texto}"): se boa parte é de meses atrás, melhor não anotar e deixar só de referência.`
    : r.motivo === 'cresceu' ? ' Desde o último print.' : '';
  partes.push(`Rendimento novo: ${formatBRL(r.novoCents)}.${quando} Quer que eu anote como entrada (📈 Rendimentos)? Ele já está dentro do saldo, então o saldo não muda; e rendimento é entrada, não mexe nos seus gastos nem no orçamento.`);
  return { texto: partes.join(' '), acao: { tipo: 'anotar_rendimento', accountId: conta.id, valorCents: r.novoCents, note: `Rendimento ${conta.bank || ''}`.trim() } };
}

// 2.8.6 (JF, 09/12: "o Meli Dólar funciona quase como um cofrinho, assim como os átomos do C6: mandou o print, ele já
// anota"): o saldo de pontos/Meli Dólar que a IA leu vira a proposta de guardar (o mesmo "guardar_pontos" do chat).
const PROGRAMAS = { c6_atomos: { nome: 'C6 Átomos', em: 'no' }, meli_dolar: { nome: 'Meli Dólar', em: 'em', emReais: true } };
export function propostaDosPontos(p, today) {
  const prog = p && PROGRAMAS[p.programa];
  const q = Number(p?.quantidade);
  if (!prog || !(q > 0 && q < 1e8)) return null;
  const n = Math.round(q * 100) / 100;
  const txt = prog.emReais
    ? `Li no print ${formatBRL(Math.round(n * 100))} em Meli Dólar. Guardo à parte, como um cofrinho: não mexe no seu saldo (o valor em reais sobe e desce com o dólar). Confirma aí embaixo.`
    : `Li no print ${n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} pontos no C6 Átomos. Guardo à parte, como um cofrinho: ponto não é dinheiro na conta e não mexe no seu saldo. Confirma aí embaixo.`;
  return { texto: txt, acao: { tipo: 'guardar_pontos', programa: p.programa, nome: prog.nome, em: prog.em, pontos: n, data: today, ...(prog.emReais ? { emReais: true } : {}) } };
}
