// 3.1.6 "C.A.O.S. de olho" (JF, 19/12: "que ele não fale só quando é chamado: aprenda com o que a pessoa anota e
// avise sozinho, tudo que for possível e sem gastar crédito de IA"). Tudo aqui é sem IA e PURO: recebe cópias dos dados
// e a memória do C.A.O.S., devolve textos e a memória nova. Nada é gravado aqui (1ª lei da espinha): quem salva a
// memória é a UI. Partes (plano em docs/Pendencias.md):
//  1. ficha da pessoa (salário e dia de costume, médias, rotinas, compras grandes, moedas);
//  2. recado do dia (1 observação por dia, sem repetir a mesma);
//  3. vigias ("me avisa se o delivery passar de 300"), conferidos ao abrir o app e depois de cada anotação;
//  4. dólar/euro/cripto desde a compra;
//  5. o plano do mês (3.1.4) virando acompanhamento.
import { formatBRL, monthKey, shiftMonth, accountBalance, contaInternacional, moedaDaConta, cotacaoDe, MOEDAS_CONTA, formatMoeda } from '../engine.js';
import { aprenderRotinas, linhaRotina } from './rotinas.js';

const DIA = 86_400_000;
const dataDe = iso => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
const diasEntre = (a, b) => Math.round((dataDe(b) - dataDe(a)) / DIA);
const diasDoMes = mes => new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0).getDate();
const mediana = v => { const s = [...v].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
const pct = v => `${Math.abs(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
const mesDe = x => x.month || monthKey(x.date);
const doMes = (lista, mes) => lista.filter(x => mesDe(x) === mes);
const soma = lista => lista.reduce((t, x) => t + (x.amountCents || 0), 0);

/** Média por mês nos últimos `n` meses em que a pessoa já anotava (mesma conta do 3.1.4). */
function mediaMensal(expenses, filtro, mes, n = 3) {
  const meses = [];
  for (let k = 1; k <= n; k++) { const m = shiftMonth(mes, -k); if (expenses.some(e => mesDe(e) === m)) meses.push(m); }
  if (!meses.length) return null;
  return Math.round(soma(expenses.filter(e => meses.includes(mesDe(e)) && filtro(e))) / meses.length);
}

/** O que caiu de salário em cada mês (os 6 últimos meses antes de `today`, sem as entradas previstas). */
function salarios(incomes, today) {
  const lista = incomes.filter(i => i.sourceId === 'salario' && !i.prevista && i.date <= today);
  const porMes = {};
  for (const i of lista) (porMes[mesDe(i)] ||= []).push(i);
  return Object.entries(porMes).sort(([a], [b]) => b.localeCompare(a)).slice(0, 6)
    .map(([mes, l]) => ({ mes, cents: soma(l), dia: Number([...l].sort((a, b) => b.amountCents - a.amountCents)[0].date.slice(8, 10)) }));
}

/**
 * 1. A ficha: o que o C.A.O.S. "fica sabendo" de tanto ver a pessoa anotar. Só leitura.
 * { salario: { cents, dia, meses, caiuEsteMes } | null, medias: [{ categoryId, nome, emoji, mediaCents, mesCents }],
 *   rotinas, grandes: [gasto], moedas: [{ moeda, nome, saldoCents, pagoPorUm, hojePorUm, varPct, emReaisCents }],
 *   criptos: [{ nome, aplicadoCents, atualCents, varPct }], fixosCents }
 */
export function fichaDaPessoa(dados = {}, today) {
  const { expenses = [], incomes = [], categories = [], accounts = [], transferencias = [], compromissos = [], investimentos = [], mercado = null } = dados;
  const mes = monthKey(today);
  const sal = salarios(incomes, today);
  const antes = sal.filter(s => s.mes !== mes);
  const salario = sal.length ? {
    cents: mediana((antes.length ? antes : sal).map(s => s.cents)),
    dia: mediana((antes.length ? antes : sal).map(s => s.dia)),
    meses: antes.length, caiuEsteMes: sal.some(s => s.mes === mes),
  } : null;
  const medias = categories.map(c => ({ categoryId: c.id, nome: c.name, emoji: c.emoji || '', mediaCents: mediaMensal(expenses, e => e.categoryId === c.id, mes) || 0,
    mesCents: soma(doMes(expenses, mes).filter(e => e.categoryId === c.id)) }))
    .filter(m => m.mediaCents > 0).sort((a, b) => b.mediaCents - a.mediaCents);
  // compra grande: dos últimos 90 dias, pelo menos R$ 300 e 4x o gasto típico da pessoa (separa a geladeira do mercado)
  const recentes = expenses.filter(e => diasEntre(e.date, today) >= 0 && diasEntre(e.date, today) <= 90);
  const tipico = mediana(recentes.map(e => e.amountCents)) || 0;
  const grandes = recentes.filter(e => e.amountCents >= Math.max(30000, tipico * 4)).sort((a, b) => b.amountCents - a.amountCents).slice(0, 3);
  // 4. moedas: o que a pessoa pagou (as compras de moeda são transferências do real pra conta lá fora) × a cotação de hoje
  const moedas = [];
  for (const moeda of [...new Set(accounts.filter(a => contaInternacional(a) && !a.paraQuem).map(moedaDaConta))]) {
    const contas = accounts.filter(a => contaInternacional(a) && !a.paraQuem && moedaDaConta(a) === moeda);
    const ids = new Set(contas.map(a => a.id));
    const compras = transferencias.filter(t => ids.has(t.paraId) && Number.isInteger(t.recebidoCents) && t.recebidoCents > 0
      && moedaDaConta(accounts.find(a => a.id === t.deId)) === 'BRL');
    const pagos = soma(compras), recebidos = compras.reduce((x, t) => x + t.recebidoCents, 0);
    const pagoPorUm = recebidos ? pagos / recebidos : null;
    const hojePorUm = cotacaoDe(moeda, mercado);
    const saldoCents = contas.reduce((x, a) => x + accountBalance(a, expenses, incomes, transferencias), 0);
    moedas.push({ moeda, nome: MOEDAS_CONTA[moeda]?.nome || moeda, saldoCents, pagoPorUm, hojePorUm,
      varPct: pagoPorUm && hojePorUm ? (hojePorUm / pagoPorUm - 1) * 100 : null,
      emReaisCents: hojePorUm ? Math.round(saldoCents * hojePorUm) : null, ultimaCompra: compras.map(t => t.date).sort().pop() || null });
  }
  const criptos = investimentos.filter(i => i.cripto && i.aplicadoCents > 0 && Number.isInteger(i.atualCents))
    .map(i => ({ nome: i.nome, aplicadoCents: i.aplicadoCents, atualCents: i.atualCents, varPct: (i.atualCents / i.aplicadoCents - 1) * 100 }));
  const fixosCents = compromissos.filter(c => !c.encerrado && c.ativo !== false && c.tipo !== 'plano').reduce((x, c) => x + (c.valorCents || 0), 0);
  return { salario, medias, rotinas: aprenderRotinas(expenses, categories, today), grandes, moedas, criptos, fixosCents };
}

/** Frase de uma moeda desde a compra ("o dólar subiu 4,2% desde que você comprou…"), ou null sem dados. */
export function textoMoeda(m) {
  if (m.varPct == null || !m.saldoCents) return null;
  const nome = m.nome.toLowerCase();
  const fala = Math.abs(m.varPct) < 0.5 ? `O ${nome} tá praticamente igual a quando você comprou`
    : `O ${nome} ${m.varPct > 0 ? 'subiu' : 'caiu'} ${pct(m.varPct)} desde que você comprou`;
  return `${fala} (você pagou ${formatBRL(Math.round(m.pagoPorUm * 100))}, hoje tá ${formatBRL(Math.round(m.hojePorUm * 100))}): seus ${formatMoeda(m.saldoCents, m.moeda)} valem uns ${formatBRL(m.emReaisCents)}.`;
}

/** "O que você sabe de mim?": a ficha em palavras. */
export function textoFicha(f) {
  const partes = [];
  if (f.salario) partes.push(`💼 Salário: uns ${formatBRL(f.salario.cents)}${f.salario.meses >= 2 ? `, costuma cair por volta do dia ${f.salario.dia}` : ''}${f.salario.caiuEsteMes ? ' (esse mês já caiu)' : ''}.`);
  if (f.fixosCents) partes.push(`🧾 Contas fixas: ${formatBRL(f.fixosCents)} por mês.`);
  if (f.medias.length) partes.push(`📊 Onde mais vai, na média: ${f.medias.slice(0, 3).map(m => `${m.emoji} ${m.nome} ${formatBRL(m.mediaCents)}`.trim()).join(', ')}.`);
  if (f.rotinas.length) partes.push(`🔁 ${f.rotinas.slice(0, 3).map(linhaRotina).join(' ')}`);
  if (f.grandes.length) partes.push(`🛒 Compra grande recente: ${f.grandes[0].note?.trim() || 'uma compra'} de ${formatBRL(f.grandes[0].amountCents)} (dia ${f.grandes[0].date.slice(8, 10)}/${f.grandes[0].date.slice(5, 7)}).`);
  for (const m of f.moedas) { const t = textoMoeda(m); if (t) partes.push(`🌎 ${t}`); }
  for (const c of f.criptos.slice(0, 2)) partes.push(`🪙 ${c.nome}: ${c.varPct >= 0 ? 'subiu' : 'caiu'} ${pct(c.varPct)} desde a compra (${formatBRL(c.aplicadoCents)} → ${formatBRL(c.atualCents)}).`);
  if (!partes.length) return 'Ainda sei pouco de você: quanto mais você anota, mais eu aprendo (salário, média de cada categoria, rotina). Tudo fica só no seu aparelho.';
  return `O que eu aprendi vendo você anotar (fica só aqui no aparelho): ${partes.join(' ')}`;
}

// ---------------------------------------------------------------------------------------------------------------
// 5. Plano do mês (3.1.4) vira acompanhamento. O plano fica na memória do C.A.O.S. (memoria.plano), como lembrança.

/** O plano guardado e como o mês está contra ele: { plano, gastoCents, livreCents, pctGasto, pctMes, passou } ou null. */
export function acompanharPlano(plano, dados = {}, today) {
  const mes = monthKey(today);
  if (!plano || plano.mes !== mes || !plano.livreCents) return null;
  const gasto = soma(doMes(dados.expenses || [], mes).filter(e => !e.compromissoId));
  const dia = Number(today.slice(8, 10));
  const pctMes = Math.round((dia / diasDoMes(mes)) * 100);
  const pctGasto = Math.round((gasto / plano.livreCents) * 100);
  return { plano, gastoCents: gasto, livreCents: plano.livreCents, pctGasto, pctMes, passou: gasto > plano.livreCents, restaCents: plano.livreCents - gasto };
}

export function textoPlano(a) {
  if (!a) return 'Você ainda não montou o plano deste mês. Quer montar? É só falar "me ajuda a montar um plano pro mês".';
  const guardar = a.plano.guardarCents ? ` A ideia era guardar ${formatBRL(a.plano.guardarCents)} assim que o dinheiro caísse.` : '';
  if (a.passou) return `Seu plano dava ${formatBRL(a.livreCents)} pro dia a dia e já foram ${formatBRL(a.gastoCents)}: passou ${formatBRL(-a.restaCents)}. Daqui pro fim do mês, só o essencial, combinado?${guardar}`;
  const ritmo = a.pctGasto <= a.pctMes ? 'tá dentro do ritmo' : a.pctGasto - a.pctMes <= 10 ? 'tá um pouco acima do ritmo' : 'tá acelerado';
  return `Plano do mês: ${formatBRL(a.livreCents)} pro dia a dia. Já foram ${formatBRL(a.gastoCents)} (${a.pctGasto}%) e o mês tá em ${a.pctMes}%: ${ritmo}. Sobram ${formatBRL(a.restaCents)}.${guardar}`;
}

// ---------------------------------------------------------------------------------------------------------------
// 3. Vigias ("fica de olho pra mim"). Ficam na memória do C.A.O.S. (memoria.vigias): é ele quem lembra.
export const MAX_VIGIAS = 10;

/** Descrição curta de um vigia, pra lista e pras confirmações. */
export function textoVigia(v, categories = []) {
  if (v.tipo === 'categoria') {
    const c = categories.find(x => x.id === v.categoryId);
    return `${c ? `${c.emoji || ''} ${c.name}`.trim() : 'categoria'} passar de ${formatBRL(v.limiteCents)} no mês`;
  }
  if (v.tipo === 'salario') return `salário cair${v.guardarCents ? ` (lembrar de guardar ${formatBRL(v.guardarCents)})` : ''}`;
  if (v.tipo === 'moeda') return `${(MOEDAS_CONTA[v.moeda]?.nome || v.moeda).toLowerCase()} ${v.acima ? 'passar de' : 'cair abaixo de'} ${formatBRL(v.valorCents)}`;
  return 'vigia';
}

/**
 * Confere os vigias contra os dados de agora. Pura: devolve { avisos: [{ id, texto }], vigias } (os vigias com a marca
 * de "já avisei neste mês" / os de moeda que já dispararam saem da lista).
 */
export function checarVigias(vigias = [], dados = {}, today) {
  const { expenses = [], incomes = [], categories = [], mercado = null } = dados;
  const mes = monthKey(today);
  const avisos = [];
  const ficam = [];
  for (const v of vigias) {
    let novo = v;
    if (v.tipo === 'categoria') {
      const c = categories.find(x => x.id === v.categoryId);
      const tot = soma(doMes(expenses, mes).filter(e => e.categoryId === v.categoryId));
      const nome = c ? `${c.emoji || ''} ${c.name}`.trim() : 'A categoria';
      if (tot > v.limiteCents && v.passouMes !== mes) {
        avisos.push({ id: v.id, texto: `👀 Você me pediu pra vigiar: ${nome} passou de ${formatBRL(v.limiteCents)} neste mês (tá em ${formatBRL(tot)}). Segura o que der até o mês virar.` });
        novo = { ...v, passouMes: mes, pertoMes: mes };
      } else if (tot >= v.limiteCents * 0.8 && tot <= v.limiteCents && v.pertoMes !== mes) {
        avisos.push({ id: v.id, texto: `👀 De olho: ${nome} já tá em ${formatBRL(tot)}, perto dos ${formatBRL(v.limiteCents)} que você combinou comigo. Sobram ${formatBRL(v.limiteCents - tot)}.` });
        novo = { ...v, pertoMes: mes };
      }
    } else if (v.tipo === 'salario') {
      const caiu = incomes.find(i => i.sourceId === 'salario' && !i.prevista && mesDe(i) === mes && (i.createdAt || 0) >= (v.criadoEm || 0) - DIA);
      if (caiu && v.avisadoMes !== mes) {
        avisos.push({ id: v.id, texto: `💰 O salário caiu (${formatBRL(caiu.amountCents)})!${v.guardarCents ? ` Você me pediu pra lembrar: guarda os ${formatBRL(v.guardarCents)} agora, antes de gastar. Já guardou?` : ' Bora separar a parte de guardar antes de gastar?'}` });
        novo = { ...v, avisadoMes: mes };
      }
    } else if (v.tipo === 'moeda') {
      const cot = cotacaoDe(v.moeda, mercado);
      if (cot && (v.acima ? cot * 100 >= v.valorCents : cot * 100 <= v.valorCents)) {
        avisos.push({ id: v.id, texto: `🌎 O ${(MOEDAS_CONTA[v.moeda]?.nome || v.moeda).toLowerCase()} ${v.acima ? 'passou de' : 'caiu abaixo de'} ${formatBRL(v.valorCents)}: hoje tá ${formatBRL(Math.round(cot * 100))}. Era isso que você queria saber!` });
        continue; // vigia de cotação é de uma vez só: avisou, sai
      }
    }
    ficam.push(novo);
  }
  return { avisos, vigias: ficam };
}

// ---------------------------------------------------------------------------------------------------------------
// 2. Recado do dia: 1 observação por dia, a mais útil agora, sem repetir a mesma em seguida.
const ESPERA = { salario: 2, plano: 4, categoria: 4, fim_mes: 3, moeda: 5, cripto: 5, plano_novo: 30, grande: 10 };

/** Os recados possíveis agora, do mais útil pro menos (cada um { chave, tipo, texto }). */
export function recadosPossiveis(dados = {}, today, memoria = {}) {
  const f = fichaDaPessoa(dados, today);
  const mes = monthKey(today);
  const dia = Number(today.slice(8, 10));
  const out = [];
  // salário de costume que ainda não apareceu (só depois de 2 meses vendo cair)
  if (f.salario && f.salario.meses >= 2 && !f.salario.caiuEsteMes && dia >= f.salario.dia + 1 && dia <= f.salario.dia + 7) {
    out.push({ chave: `salario:${mes}`, tipo: 'salario', texto: `Seu salário costuma cair por volta do dia ${f.salario.dia} e esse mês ainda não anotei. Já caiu? Me fala "recebi ${Math.round(f.salario.cents / 100)} de salário" que eu anoto.` });
  }
  const ap = acompanharPlano(memoria.plano, dados, today);
  if (ap && (ap.passou || ap.pctGasto > ap.pctMes + 10)) out.push({ chave: `plano:${mes}:${ap.passou ? 'passou' : 'rapido'}`, tipo: 'plano', texto: textoPlano(ap) });
  // categoria acima da média (pelo menos R$ 50 e 20% acima), a que mais passou
  const acima = f.medias.filter(m => m.mesCents - m.mediaCents >= 5000 && m.mesCents >= m.mediaCents * 1.2).sort((a, b) => (b.mesCents - b.mediaCents) - (a.mesCents - a.mediaCents))[0];
  if (acima) out.push({ chave: `categoria:${mes}:${acima.categoryId}`, tipo: 'categoria', texto: `${`${acima.emoji} ${acima.nome}`.trim()} já tá em ${formatBRL(acima.mesCents)} este mês, acima da sua média de ${formatBRL(acima.mediaCents)}. ${dia <= 20 ? 'Ainda dá tempo de segurar.' : 'Fica de olho até o mês virar.'}` });
  if (ap && !out.some(r => r.tipo === 'plano') && dia >= 8) out.push({ chave: `plano:${mes}:${Math.floor(dia / 7)}`, tipo: 'plano', texto: textoPlano(ap) });
  // fim do mês: o que sobra do que entrou
  const faltam = diasDoMes(mes) - dia;
  const entrou = soma(doMes((dados.incomes || []).filter(i => !i.prevista), mes));
  const saiu = soma(doMes(dados.expenses || [], mes));
  if (faltam <= 10 && faltam >= 1 && entrou > 0) {
    out.push({ chave: `fim_mes:${mes}:${faltam <= 3 ? 'fim' : 'perto'}`, tipo: 'fim_mes', texto: entrou >= saiu
      ? `Faltam ${faltam} ${faltam === 1 ? 'dia' : 'dias'} pro mês acabar e sobram ${formatBRL(entrou - saiu)} do que entrou. Dá uns ${formatBRL(Math.floor((entrou - saiu) / faltam))} por dia.`
      : `Faltam ${faltam} ${faltam === 1 ? 'dia' : 'dias'} pro mês acabar e já saiu ${formatBRL(saiu - entrou)} a mais do que entrou. Daqui pra frente, só o essencial.` });
  }
  for (const m of f.moedas) {
    const t = textoMoeda(m);
    if (t && Math.abs(m.varPct) >= 3) out.push({ chave: `moeda:${m.moeda}:${Math.round(m.varPct)}`, tipo: 'moeda', texto: t });
  }
  for (const c of f.criptos) {
    if (Math.abs(c.varPct) >= 10) out.push({ chave: `cripto:${c.nome}:${Math.round(c.varPct / 5)}`, tipo: 'cripto', texto: `${c.nome} ${c.varPct > 0 ? 'subiu' : 'caiu'} ${pct(c.varPct)} desde a compra: ${formatBRL(c.aplicadoCents)} viraram ${formatBRL(c.atualCents)}. Cripto sobe e desce rápido; decide com calma.` });
  }
  // mês novo e o plano ficou no mês passado: oferece montar de novo (1 vez)
  if (memoria.plano && memoria.plano.mes === shiftMonth(mes, -1) && dia <= 10) out.push({ chave: `plano_novo:${mes}`, tipo: 'plano_novo', texto: `Mês novo! O plano de ${memoria.plano.mes.slice(5, 7)}/${memoria.plano.mes.slice(0, 4)} acabou. Quer montar o deste mês? Fala "me ajuda a montar um plano pro mês".` });
  return out;
}

/**
 * O recado de hoje. O mesmo o dia todo (Início e Chat batem), e um recado não volta antes da espera do tipo dele.
 * Devolve { recado: { chave, tipo, texto } | null, memoria } (memória nova com recadoDia e recados).
 */
export function recadoDoDia(dados = {}, today, memoria = {}) {
  // no mesmo dia o assunto é o mesmo, mas os números vêm de agora (anotou mais um delivery, o valor do recado acompanha);
  // se o motivo sumiu (o salário caiu), o recado some também
  if (memoria.recadoDia?.dia === today) {
    const ch = memoria.recadoDia.recado?.chave;
    return { recado: ch ? recadosPossiveis(dados, today, memoria).find(r => r.chave === ch) || null : null, memoria };
  }
  const vistos = memoria.recados || {};
  const livres = recadosPossiveis(dados, today, memoria).filter(r => !(vistos[r.chave] && diasEntre(vistos[r.chave], today) < (ESPERA[r.tipo] ?? 3)));
  // o assunto de ontem dá a vez pra outro, se tiver (o recado não fica batendo na mesma tecla)
  const ontem = memoria.recadoDia?.recado?.tipo;
  const recado = livres.find(r => r.tipo !== ontem) || livres[0] || null;
  // guarda só os últimos 40 dias de recados (memória pequena)
  const recados = Object.fromEntries(Object.entries({ ...vistos, ...(recado ? { [recado.chave]: today } : {}) }).filter(([, d]) => diasEntre(d, today) <= 40));
  return { recado, memoria: { ...memoria, recadoDia: { dia: today, recado }, recados } };
}

// ---------------------------------------------------------------------------------------------------------------
// Leitura dos pedidos no Chat ("me avisa se o delivery passar de 300"). Devolve a intenção ou null.
const n = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const valorDe = s => { const m = s.match(/(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/); return m ? Number(m[1].replace(/\./g, '')) * 100 + (m[2] ? Number(m[2].padEnd(2, '0')) : 0) : null; };

export function lerPedidoDeOlho(texto, { acharCategoria } = {}) {
  const t = n(texto).replace(/[?!.]+$/, '').trim();
  if (/^(quais|que|o que|do que|me mostra|mostra|lista)\b.*\b(vigias?|vigiando|de olho|avisos que (eu )?pedi|ta vigiando)\b/.test(t)) return { intent: 'vigias_lista' };
  if (/\b(para|pare|parar|cancela|cancelar|esquece|tira|desliga|apaga)\b.*\b(de vigiar|vigias?|de olho|os avisos|o aviso|de me avisar)\b/.test(t)) {
    return { intent: 'vigias_parar', tudo: /\b(todos?|tudo|todas)\b/.test(t), t };
  }
  if (/\b(o que|oque|que) (voce|vc|tu) (sabe|aprendeu|ja sabe|descobriu) (de|sobre) mim\b|\bminha ficha\b|\bo que voce (ja )?percebeu\b/.test(t)) return { intent: 'ficha' };
  if (/\b(como (ta|esta|vai)|e o|e ai,? o|acompanha\w*) (o |meu )?plano\b|\bmeu plano (do mes|desse mes|deste mes)\b/.test(t)) return { intent: 'plano_acompanhar' };
  const pede = /\b(me avis\w*|me lembr\w*|avisa(r)? (me|quando|se)|fica (de olho|de olhos)|fique de olho|vigi\w*|me alerta\w*|alerta (quando|se))\b/.test(t);
  if (!pede) return null;
  // moeda: "me avisa quando o dólar passar de 6" / "cair abaixo de 5,20"
  const moeda = /\bdolar(es)?\b/.test(t) ? 'USD' : /\beuros?\b/.test(t) ? 'EUR' : /\blibras?\b/.test(t) ? 'GBP' : null;
  if (moeda && /\d/.test(t)) {
    const v = valorDe(t.replace(/^.*?\b(passar de|passar|chegar a|chegar em|bater|subir|cair|baixar|abaixo de|menor que|maior que|acima de)\b/, ''));
    if (v) return { intent: 'vigia_novo', vigia: { tipo: 'moeda', moeda, valorCents: v, acima: !/\b(cair|baixar|abaixo|menor|descer)\b/.test(t) } };
  }
  // salário: "me lembra de guardar 200 quando o salário cair"
  if (/\bsalario\b/.test(t) && /\b(cair|caiu|entrar|entrou|chegar|pingar|receber)\b/.test(t)) {
    const g = t.match(/\bguard\w*\s+(?:uns\s+|r\$\s*)?(\d[\d.,]*)/);
    return { intent: 'vigia_novo', vigia: { tipo: 'salario', guardarCents: g ? valorDe(g[1]) : null } };
  }
  // categoria: "me avisa se o delivery passar de 300", "fica de olho no mercado, máximo 800"
  const v = t.match(/\b(passar de|passar dos|passar|ultrapassar|maximo|limite de|limite|chegar a|chegar em|teto de|ate)\s*(?:r\$\s*)?(\d[\d.,]*)/);
  if (v && acharCategoria) {
    const cat = acharCategoria(t.replace(v[0], ' '));
    const catId = cat && typeof cat === 'object' ? cat.id : cat; // acharCategoria devolve a categoria inteira
    if (catId) return { intent: 'vigia_novo', vigia: { tipo: 'categoria', categoryId: catId, limiteCents: valorDe(v[2]) } };
    return { intent: 'vigia_sem_categoria' };
  }
  // "me lembra de pagar a luz" é lembrete de conta, não vigia: só explica o vigia quando a pessoa fala em vigiar
  return /\b(fica de olho|fique de olho|vigi\w*)\b/.test(t) ? { intent: 'vigia_como' } : null;
}

/** A resposta do Chat pros pedidos de olho. Devolve { fato, sugestoes, mem? } (mem = memória nova pros vigias/plano). */
export function responderDeOlho(intencao, dados = {}, today, memoria = {}) {
  const cats = dados.categories || [];
  const vigias = memoria.vigias || [];
  switch (intencao.intent) {
    case 'ficha': return { fato: textoFicha(fichaDaPessoa(dados, today)), sugestoes: ['Como tá meu plano?', 'Quais vigias eu pedi?'] };
    case 'plano_acompanhar': {
      const a = acompanharPlano(memoria.plano, dados, today);
      return { fato: textoPlano(a), sugestoes: a ? ['Onde mais gastei?', 'Me dá uma dica'] : ['Me ajuda a montar um plano pro mês'] };
    }
    case 'vigias_lista':
      return vigias.length
        ? { fato: `Tô de olho em ${vigias.length === 1 ? '1 coisa' : `${vigias.length} coisas`} pra você: ${vigias.map(v => textoVigia(v, cats)).join('; ')}. Quando acontecer, eu aviso aqui e no lembrete da noite.`, sugestoes: ['Para de vigiar tudo'] }
        : { fato: 'Não tô vigiando nada ainda. Me pede tipo "me avisa se o delivery passar de 300" ou "me lembra de guardar 200 quando o salário cair".', sugestoes: ['Me avisa se o delivery passar de 300'] };
    case 'vigias_parar': {
      if (!vigias.length) return { fato: 'Não tinha nenhum vigia ligado.', sugestoes: [] };
      const tn = n(intencao.t || '');
      const fica = intencao.tudo ? [] : vigias.filter(v => {
        const c = cats.find(x => x.id === v.categoryId);
        const bate = (c && tn.includes(n(c.name))) || (v.tipo === 'salario' && tn.includes('salario')) || (v.tipo === 'moeda' && tn.includes(n(MOEDAS_CONTA[v.moeda]?.nome || '')));
        return !bate;
      });
      const saiu = intencao.tudo || fica.length === vigias.length ? [] : vigias.filter(v => !fica.includes(v));
      if (!intencao.tudo && !saiu.length) return { fato: `Qual deles? Tô vigiando: ${vigias.map(v => textoVigia(v, cats)).join('; ')}. Ou fala "para de vigiar tudo".`, sugestoes: ['Para de vigiar tudo'] };
      return { fato: intencao.tudo ? 'Pronto, desliguei todos os vigias. Quando quiser, é só pedir de novo.' : `Pronto, parei de vigiar: ${saiu.map(v => textoVigia(v, cats)).join('; ')}.`, sugestoes: [], mem: { vigias: fica } };
    }
    case 'vigia_sem_categoria': return { fato: 'De qual categoria? Fala tipo "me avisa se o delivery passar de 300" ou "fica de olho no mercado, máximo 800".', sugestoes: ['Me avisa se o delivery passar de 300'] };
    case 'vigia_como': return { fato: 'Posso ficar de olho pra você! Exemplos: "me avisa se o delivery passar de 300", "me lembra de guardar 200 quando o salário cair", "me avisa quando o dólar passar de 6".', sugestoes: ['Me avisa se o delivery passar de 300', 'Quais vigias eu pedi?'] };
    case 'vigia_novo': {
      const v = intencao.vigia;
      if (v.tipo === 'categoria' && !(v.limiteCents > 0)) return { fato: 'Até quanto? Fala o valor, tipo "me avisa se o delivery passar de 300".', sugestoes: [] };
      // o mesmo vigia de novo troca o antigo (o limite novo vale)
      const igual = x => x.tipo === v.tipo && (v.tipo !== 'categoria' || x.categoryId === v.categoryId) && (v.tipo !== 'moeda' || x.moeda === v.moeda);
      const outros = vigias.filter(x => !igual(x));
      if (outros.length >= MAX_VIGIAS) return { fato: `Já tô vigiando ${MAX_VIGIAS} coisas, é o máximo pra não virar barulho. Fala "quais vigias eu pedi?" e desliga algum.`, sugestoes: ['Quais vigias eu pedi?'] };
      const novo = { ...v, id: `vg${Date.now().toString(36)}${outros.length}`, criadoEm: Date.now() };
      const ja = checarVigias([novo], dados, today);
      const agora = ja.avisos.length && v.tipo === 'categoria' ? ` Aliás: ${ja.avisos[0].texto.replace(/^👀 (De olho: )?/, '')}` : '';
      const quando = v.tipo === 'categoria' ? 'Te aviso quando chegar perto e quando passar, aqui no Chat e no lembrete da noite.'
        : v.tipo === 'salario' ? 'Quando você anotar o salário, eu te lembro na hora.' : 'Confiro a cotação toda vez que o app atualiza o mercado e te aviso uma vez.';
      return { fato: `Fechado, fico de olho: ${textoVigia(v, cats)}. ${quando}${agora}`, sugestoes: ['Quais vigias eu pedi?'],
        mem: { vigias: [...outros, ja.avisos.length && v.tipo === 'categoria' ? ja.vigias[0] : novo] } };
    }
    default: return null;
  }
}
