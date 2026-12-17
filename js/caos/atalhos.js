// 2.8.7 (JF, 10/12, com prints do C6 Assistant: "sugestões do que pesquisar… sucinto, direto… sem rodeios e sem
// enrolação. E que o caos possa responder de modo mais tranquilo"): os atalhos do Chat. A pergunta é curta (cabe num
// botão) e a resposta é conta feita, em poucas linhas. Puro: só lê as cópias dos dados, nunca grava.
import { formatBRL, monthKey, shiftMonth, monthLabel, parcelasDe, faturaDoCartao, accountLabel, GRUPOS_CATEGORIA, grupoDaCategoria } from '../engine.js';

/** Os botões (10, regra do 0 ou 5). "Compras parceladas" já tem resposta própria (2.3.5.9). */
export const ATALHOS_CHAT = Object.freeze([
  'Resumo do mês',
  'Gastos por categoria',
  'Gastos que se destacam',
  'Gastos no iFood',
  'Gastos no Uber',
  'Gastos no fim de semana',
  'Assinaturas do mês', // 2.8.8 (JF, 10/12): a família Assinaturas; o Pix continua respondendo se perguntar
  'Compras parceladas',
  'Comparar faturas',
  'O que tenho pra pagar?',
]);

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[?!.]+$/g, '').trim();

/** Qual atalho o texto pede (ou null). Aceita o botão e jeitos parecidos de escrever. */
export function lerAtalho(texto, categorias = []) {
  const t = norm(texto);
  if (t.length > 60) return null;
  if (/^(me (da|de|faz|mostra) (um |o )?)?resumo( do| deste| desse)? mes$/.test(t)) return { tipo: 'resumo' }; // "como tá meu mês?" já tem resposta própria
  if (/^(gastos?|gastei|despesas?) por categoria$/.test(t) || /^(quanto gastei|gastos?) (em cada|por) categoria$/.test(t)) return { tipo: 'categorias' };
  if (/^(gastos?|compras?|despesas?) que (se )?destaca(m)?$/.test(t) || /^(meus )?maiores gastos( do mes)?$/.test(t) || /^gastos? (fora da curva|que chamam atencao)$/.test(t)) return { tipo: 'destaques' };
  if (/^(gastos?|gastei|compras?)( (no|nos|de|do))? fi(m|ns) de semana$/.test(t)) return { tipo: 'fim_de_semana' };
  if (/^(comparar|compara|comparacao d[ae]s?) faturas?$/.test(t) || /^faturas? (comparadas?|mes a mes)$/.test(t)) return { tipo: 'faturas' };
  // 2.8.8: "minhas assinaturas", "quanto gasto com assinatura?"
  if (/^(minhas |as |meus? )?(gastos? (com|em|de) |quanto (eu )?(gasto|gastei|pago) (com|em|de) )?assinaturas?( do mes| deste mes| no mes| por mes)?$/.test(t)) return { tipo: 'grupo', grupo: 'assinaturas' };
  if (/^(gastos?|gastei|pagamentos?|paguei)( (no|de|por|via|com))? pix$/.test(t)) return { tipo: 'forma', forma: 'pix', nome: 'no Pix' };
  // "Gastos no iFood", "gastos com Uber": a loja pela descrição. Se for nome de categoria ("gastos no mercado"),
  // fica com a resposta de categoria que já existe.
  const m = t.match(/^(?:gastos?|gastei|compras?|quanto gastei)\s+(?:no|na|nos|nas|com|em|de|do|da)\s+(.{2,30})$/);
  if (m) {
    const loja = m[1].trim();
    const ehCategoria = categorias.some(c => norm(c.name) === loja || norm(c.id) === loja);
    if (!ehCategoria && !/\b(mes|semana|ano|hoje|ontem|cartao|credito|debito|dinheiro)\b/.test(loja)) return { tipo: 'loja', loja, original: texto.trim().replace(/[?!.]+$/, '').split(/\s+/).slice(-loja.split(/\s+/).length).join(' ') };
  }
  return null;
}

const MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const mesDe = e => e.month || monthKey(e.date);
const doMes = (expenses, mes) => expenses.filter(e => mesDe(e) === mes);
const soma = lista => lista.reduce((s, e) => s + (e.amountCents || 0), 0);
const nomeCat = (categorias, id) => { const c = categorias.find(x => x.id === id); return c ? `${c.emoji ? `${c.emoji} ` : ''}${c.name}` : 'Outros'; };
const vezes = n => (n === 1 ? '1 vez' : `${n} vezes`);
const diaSemana = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).getDay(); };

/**
 * Responde o atalho. Devolve { fato, sugestoes } ou null quando não tem o que mostrar (aí a conversa segue o caminho de
 * sempre). `dados` = { expenses, incomes, categories, accounts }.
 */
export function responderAtalho(a, dados = {}, today) {
  const { expenses = [], incomes = [], categories = [], accounts = [] } = dados;
  const mes = monthKey(today);
  const doMesAtual = doMes(expenses, mes);
  const total = soma(doMesAtual);
  const vazio = { fato: `Ainda não tem gasto anotado em ${monthLabel(mes).toLowerCase()}. Quando anotar, eu faço a conta.`, sugestoes: ['Gastei 25 no mercado'] };

  if (a.tipo === 'resumo') {
    if (!doMesAtual.length) return vazio;
    const entrou = incomes.filter(i => (i.month || monthKey(i.date)) === mes).reduce((s, i) => s + (i.amountCents || 0), 0);
    const porCat = agrupar(doMesAtual, e => e.categoryId);
    const [catId, catV] = porCat[0];
    const ant = soma(doMes(expenses, shiftMonth(mes, -1)));
    const rotulo = monthLabel(mes);
    const linhas = [`${rotulo[0].toUpperCase()}${rotulo.slice(1)} até agora: ${formatBRL(total)} em ${doMesAtual.length} gasto${doMesAtual.length > 1 ? 's' : ''}.`];
    if (entrou) linhas.push(`Entrou ${formatBRL(entrou)}${entrou >= total ? `, sobra ${formatBRL(entrou - total)}` : `, faltando ${formatBRL(total - entrou)} pra empatar`}.`);
    linhas.push(`Onde mais foi: ${nomeCat(categories, catId)} (${formatBRL(catV)}).`);
    if (ant) linhas.push(total > ant ? `Já passou o mês passado inteiro (${formatBRL(ant)}).` : `O mês passado inteiro deu ${formatBRL(ant)}.`);
    return { fato: linhas.join('\n'), sugestoes: ['Gastos por categoria', 'Gastos que se destacam', 'Comparar faturas'] };
  }

  if (a.tipo === 'categorias') {
    if (!doMesAtual.length) return vazio;
    const porCat = agrupar(doMesAtual, e => e.categoryId).slice(0, 6);
    const linhas = porCat.map(([id, v]) => `${nomeCat(categories, id)}: ${formatBRL(v)} (${Math.round((v / total) * 100)}%)`);
    return { fato: `Seu mês por categoria, de ${formatBRL(total)}:\n${linhas.join('\n')}`, sugestoes: ['Gastos que se destacam', 'Resumo do mês'] };
  }

  if (a.tipo === 'destaques') {
    if (!doMesAtual.length) return vazio;
    // os 3 maiores gastos do mês e a categoria que passou da média dos últimos 3 meses
    const maiores = [...doMesAtual].sort((x, y) => y.amountCents - x.amountCents).slice(0, 3);
    const linhas = maiores.map(e => `${formatBRL(e.amountCents)} · ${e.note || nomeCat(categories, e.categoryId)} (dia ${Number(e.date.slice(8))})`);
    // a média só dos meses que têm gasto anotado (quem começou a usar agora não tem "normal" ainda): precisa de 2 meses
    const comDado = [1, 2, 3].map(i => doMes(expenses, shiftMonth(mes, -i))).filter(l => l.length);
    const media = id => (comDado.length < 2 ? 0 : comDado.reduce((s, l) => s + soma(l.filter(e => e.categoryId === id)), 0) / comDado.length);
    const subiu = agrupar(doMesAtual, e => e.categoryId).map(([id, v]) => ({ id, v, m: media(id) }))
      .filter(x => x.m > 0 && x.v > x.m * 1.3 && x.v - x.m >= 5000).sort((x, y) => (y.v - y.m) - (x.v - x.m))[0];
    const fecho = subiu ? `\nE ${nomeCat(categories, subiu.id)} já está ${formatBRL(Math.round(subiu.v - subiu.m))} acima do seu normal.` : '';
    return { fato: `O que mais pesou no mês:\n${linhas.join('\n')}${fecho}`, sugestoes: ['Gastos por categoria', 'Resumo do mês'] };
  }

  if (a.tipo === 'fim_de_semana') {
    if (!doMesAtual.length) return vazio;
    const fds = doMesAtual.filter(e => [0, 6].includes(diaSemana(e.date)));
    if (!fds.length) return { fato: `Nenhum gasto em sábado ou domingo neste mês. Fim de semana raiz, de graça.`, sugestoes: ['Resumo do mês'] };
    const v = soma(fds);
    const dias = new Set(fds.map(e => e.date)).size;
    const [catId] = agrupar(fds, e => e.categoryId)[0];
    return { fato: `Nos fins de semana do mês: ${formatBRL(v)} (${Math.round((v / total) * 100)}% do mês), em ${dias} dia${dias > 1 ? 's' : ''}.\nO que mais saiu: ${nomeCat(categories, catId)}.`, sugestoes: ['Gastos por categoria', 'Resumo do mês'] };
  }

  if (a.tipo === 'grupo') {
    // 2.8.8 (JF, 10/12): a família inteira (Streaming, jogos, apps, criadores, clubes, leitura) e as de dentro
    const def = GRUPOS_CATEGORIA[a.grupo];
    const lista = doMesAtual.filter(e => grupoDaCategoria(e.categoryId) === a.grupo);
    const fixas = (dados.compromissos || []).filter(c => c.tipo === 'assinatura' || grupoDaCategoria(c.categoryId) === a.grupo);
    const fixasTxt = fixas.length ? `\nCadastradas em Mês → Compromissos: ${fixas.length} (${formatBRL(fixas.reduce((s, c) => s + (c.valorCents || 0), 0))} quando todas vencem).` : '';
    if (!lista.length) return { fato: `Nenhum gasto de ${def.nome.toLowerCase()} anotado neste mês.${fixasTxt}`, sugestoes: ['Resumo do mês'] };
    const v = soma(lista);
    const linhas = agrupar(lista, e => e.categoryId).map(([id, x]) => `${nomeCat(categories, id)}: ${formatBRL(x)}`);
    return { fato: `${def.nome} neste mês: ${formatBRL(v)}, ${vezes(lista.length)}.\n${linhas.join('\n')}${fixasTxt}`, sugestoes: ['Gastos por categoria', 'Resumo do mês'] };
  }

  if (a.tipo === 'forma') {
    const lista = doMesAtual.filter(e => e.forma === a.forma);
    if (!lista.length) return { fato: `Nada anotado como Pix neste mês.`, sugestoes: ['Resumo do mês'] };
    const maior = [...lista].sort((x, y) => y.amountCents - x.amountCents)[0];
    return { fato: `${a.nome[0].toUpperCase()}${a.nome.slice(1)} neste mês: ${formatBRL(soma(lista))}, ${vezes(lista.length)}.\nO maior: ${formatBRL(maior.amountCents)} (${maior.note || nomeCat(categories, maior.categoryId)}).`, sugestoes: ['Resumo do mês', 'Gastos por categoria'] };
  }

  if (a.tipo === 'loja') {
    const alvo = norm(a.loja).replace(/\s+/g, ' ');
    const bate = e => norm(e.note).includes(alvo);
    const lista = doMesAtual.filter(bate);
    const ant = doMes(expenses, shiftMonth(mes, -1)).filter(bate);
    const nome = a.original || a.loja;
    if (!lista.length && !ant.length) return null; // nunca anotou com esse nome: deixa a conversa normal responder
    if (!lista.length) return { fato: `Neste mês, nada no ${nome} ainda. No mês passado foram ${formatBRL(soma(ant))}.`, sugestoes: ['Resumo do mês'] };
    const v = soma(lista);
    const comp = ant.length ? (v > soma(ant) ? ` Já passou o mês passado (${formatBRL(soma(ant))}).` : ` No mês passado inteiro: ${formatBRL(soma(ant))}.`) : '';
    // 4.0.1 (JF, 17/12): no Uber/99, o botão da dica de gastar menos com corrida
    const corrida = /\b(uber|99|indrive|taxi)\b/.test(alvo);
    return { fato: `No ${nome} neste mês: ${formatBRL(v)}, ${vezes(lista.length)}. Média de ${formatBRL(Math.round(v / lista.length))} por vez.${comp}`, sugestoes: corrida ? ['Como gastar menos com Uber?', 'Resumo do mês'] : ['Gastos por categoria', 'Resumo do mês'] };
  }

  if (a.tipo === 'faturas') {
    const cartoes = accounts.filter(c => c.tipo === 'cartao');
    if (!cartoes.length) return { fato: 'Você ainda não tem cartão cadastrado. Dá pra pôr em 🏦 Contas.', sugestoes: ['Como adiciono uma conta?'] };
    const linhas = cartoes.map(c => {
      // as 3 últimas faturas pelo que foi lançado (cada parcela na fatura dela), da mais nova pra mais velha
      const f = faturaDoCartao(c, expenses, today);
      const parcelas = expenses.filter(e => e.accountId === c.id).flatMap(e => parcelasDe(e).map(p => ({ date: p.date, v: p.valorCents })));
      const fechs = [f.ultimoFechamento];
      for (let i = 1; i <= 3; i++) fechs.push(fechamentoAntes(fechs[i - 1], c.fechamentoDia));
      const valores = [0, 1, 2].map(i => parcelas.filter(p => p.date > fechs[i + 1] && p.date <= fechs[i]).reduce((s, p) => s + p.v, 0));
      const rot = i => MES_CURTO[Number(shiftMonth(fechs[i].slice(0, 7), c.vencimentoDia > c.fechamentoDia ? 0 : 1).slice(5)) - 1]; // o mês do vencimento
      const partes = valores.map((v, i) => `${rot(i)} ${formatBRL(v)}`).join(' · ');
      const dif = valores[1] ? valores[0] - valores[1] : 0;
      const tend = !valores[1] ? '' : dif > 0 ? ` A última subiu ${formatBRL(dif)}.` : dif < 0 ? ` A última caiu ${formatBRL(-dif)}.` : ' Empatou com a anterior.';
      return `${accountLabel(c)}: ${partes}.${tend} A aberta está em ${formatBRL(f.abertaCents)}.`;
    });
    return { fato: `Últimas faturas, pelo mês do vencimento (só o que foi anotado aqui):\n${linhas.join('\n')}`, sugestoes: ['Compras parceladas', 'Resumo do mês'] };
  }
  return null;
}

function agrupar(lista, chave) {
  const m = new Map();
  for (const e of lista) m.set(chave(e), (m.get(chave(e)) || 0) + (e.amountCents || 0));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

function fechamentoAntes(iso, dia) {
  const mes = shiftMonth(iso.slice(0, 7), -1);
  const [y, m] = mes.split('-').map(Number);
  const ult = new Date(y, m, 0).getDate();
  return `${mes}-${String(Math.min(dia, ult)).padStart(2, '0')}`;
}
