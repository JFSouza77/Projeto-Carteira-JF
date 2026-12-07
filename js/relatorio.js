// 2.6.3 (JF, 07/12: "relatório mensal em PDF no último dia do mês"): o relatório do mês vira um PDF de verdade, montado
// aqui no aparelho, sem internet e sem biblioteca. Antes o "Resumo em PDF" abria a impressão do navegador, que no
// iPhone com o app instalado nem sempre aparece. Funções puras: montarRelatorio junta os números (só o motor) e
// pdfDoRelatorio desenha as páginas e devolve os bytes. Quem baixa o arquivo é a tela (js/telas/analise.js).
import {
  summarizeMonth, incomeIn, fluxoDeCaixa, distribuicaoDosSaldos, formatBRL, monthLabel, valorProprio, shiftMonth,
} from './engine.js';

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 10 : 0);
const pctTxt = p => `${String(p).replace('.', ',')}%`;

/** Qual relatório o Início oferece hoje: o do mês no último dia dele; o do mês passado nos 3 primeiros dias. */
export function mesDoRelatorio(hojeISO) {
  const [a, m, d] = hojeISO.split('-').map(Number);
  const ultimo = new Date(a, m, 0).getDate();
  const mes = hojeISO.slice(0, 7);
  if (d === ultimo) return mes;
  if (d <= 3) return shiftMonth(mes, -1);
  return null;
}

/** Os números do relatório do mês. Pura. */
export function montarRelatorio({ expenses = [], incomes = [], categories = [], accounts = [], transferencias = [], sources = [] }, mes, { hoje = '', apelido = '' } = {}) {
  const s = summarizeMonth(expenses, categories, mes);
  const entradas = incomeIn(incomes, mes);
  const fluxo = fluxoDeCaixa(expenses, incomes, mes);
  const gastoAnterior = summarizeMonth(expenses, categories, shiftMonth(mes, -1)).totalCents;
  const cats = s.rows.filter(r => r.spentCents > 0).sort((x, y) => y.spentCents - x.spentCents)
    .map(r => ({ nome: r.name, cents: r.spentCents, pct: pct(r.spentCents, s.totalCents), limite: r.budgetCents || 0, estourou: r.budgetCents > 0 && r.spentCents > r.budgetCents }));
  const catNome = id => categories.find(c => c.id === id)?.name || 'Gasto';
  const srcNome = id => sources.find(c => c.id === id)?.name || 'Entrada';
  const doMes = expenses.filter(e => e.month === mes);
  const maiores = [...doMes].sort((x, y) => valorProprio(y) - valorProprio(x)).slice(0, 5)
    .map(e => ({ data: e.date, nome: e.note || catNome(e.categoryId), cat: catNome(e.categoryId), cents: valorProprio(e) }));
  const lancamentos = [
    ...doMes.map(e => ({ data: e.date, nome: e.note || catNome(e.categoryId), tipo: 'Gasto', cents: -valorProprio(e) })),
    ...incomes.filter(i => i.month === mes).map(i => ({ data: i.date, nome: i.note || srcNome(i.sourceId), tipo: 'Entrada', cents: i.amountCents })),
  ].sort((x, y) => x.data.localeCompare(y.data));
  const dist = distribuicaoDosSaldos(accounts, expenses, incomes, transferencias);
  const sobrou = entradas - s.totalCents;
  const variacao = gastoAnterior > 0 ? Math.round(((s.totalCents - gastoAnterior) / gastoAnterior) * 100) : null;
  return {
    mes, titulo: `Relatório de ${monthLabel(mes)}`, hoje, apelido,
    entradas, gastos: s.totalCents, sobrou, gastoAnterior, variacao, qtdGastos: doMes.length,
    prolabore: fluxo.prolabore, cats, maiores, lancamentos, dist,
    palavra: palavraDoCaos({ sobrou, entradas, gastos: s.totalCents, variacao, cats }),
  };
}

/** O recado do C.A.O.S. no fim do relatório: sempre com o número e, quando der, um empurrão útil. Pura. */
export function palavraDoCaos({ sobrou, entradas, gastos, variacao, cats }) {
  const topo = cats[0];
  const estouradas = cats.filter(c => c.estourou).map(c => c.nome);
  const partes = [];
  if (!gastos && !entradas) return 'Mês em branco por aqui. Anota os gastos no Chat que no mês que vem o relatório sai recheado.';
  if (sobrou > 0) partes.push(`Fechou no azul: sobraram ${formatBRL(sobrou)}${entradas ? ` (${pctTxt(pct(sobrou, entradas))} do que entrou)` : ''}. Que tal guardar uma parte antes de o mês que vem começar?`);
  else if (sobrou < 0) partes.push(`Fechou no vermelho em ${formatBRL(-sobrou)}. Sem drama: o primeiro passo é saber, e agora você sabe.`);
  else partes.push('Fechou no zero a zero: tudo o que entrou, saiu.');
  if (topo) partes.push(`Quem mais pesou foi ${topo.nome}, com ${formatBRL(topo.cents)} (${pctTxt(topo.pct)} dos gastos).`);
  if (variacao != null && variacao !== 0) partes.push(variacao > 0 ? `Você gastou ${variacao}% a mais que no mês passado.` : `Você gastou ${-variacao}% a menos que no mês passado. Bonito!`);
  if (estouradas.length) partes.push(`Passou do limite em: ${estouradas.join(', ')}.`);
  return partes.join(' ');
}

// ---------- PDF (A4, Helvetica, texto em WinAnsi) ----------

// Larguras da Helvetica (AFM, em milésimos do tamanho da letra) do espaço ao "~"
const LARG = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
  278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722,
  667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556,
  333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];

// O que não existe na Helvetica do PDF vira o mais perto (emoji sai; o sinal de menos vira hífen)
const TROCA = { '−': '-', '–': '-', '—': '-', '’': "'", '‘': "'", '“': '"', '”': '"', '…': '...', ' ': ' ', ' ': ' ' };
export function textoPdf(t) {
  return String(t ?? '').replace(/[−–—‘’“”…  ]/g, c => TROCA[c])
    .replace(/[^\x20-\x7e¡-ÿ]/gu, '').replace(/\s+/g, ' ').trim();
}
function largura(t, tam, negrito = false) {
  let w = 0;
  for (const ch of t) {
    const c = ch.charCodeAt(0);
    const base = c >= 32 && c <= 126 ? LARG[c - 32] : (ch.normalize('NFD').charCodeAt(0) >= 32 && ch.normalize('NFD').charCodeAt(0) <= 126 ? LARG[ch.normalize('NFD').charCodeAt(0) - 32] : 556);
    w += base;
  }
  return w * tam / 1000; // os números têm a mesma largura no negrito: o valor fica alinhado à direita
}
function cortar(t, tam, max, negrito) {
  if (largura(t, tam, negrito) <= max) return t;
  while (t.length > 1 && largura(`${t}...`, tam, negrito) > max) t = t.slice(0, -1);
  return `${t.trimEnd()}...`;
}
const esc = t => t.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => (v / 255).toFixed(3)).join(' '); };

const COR = { tinta: '#1f2433', apagado: '#6b7280', verde: '#15803d', vermelho: '#b91c1c', linha: '#e5e7eb', destaque: '#6d28d9', barra: ['#7c3aed', '#0ea5e9', '#f59e0b', '#10b981', '#ef4444', '#ec4899', '#84cc16', '#14b8a6'] };

/** Desenha o relatório e devolve os bytes do PDF (Uint8Array). Pura. */
export function pdfDoRelatorio(r) {
  const W = 595, H = 842, M = 42, paginas = [];
  let ops = [], y = 0;
  const novaPagina = () => { ops = []; paginas.push(ops); y = H - M; };
  const precisa = h => { if (y - h < M + 20) novaPagina(); };
  const texto = (t, x, tam, { negrito = false, cor = COR.tinta, direita = false, max = W - 2 * M } = {}) => {
    const s = cortar(textoPdf(t), tam, max, negrito);
    const px = direita ? x - largura(s, tam, negrito) : x;
    ops.push(`BT /${negrito ? 'F2' : 'F1'} ${tam} Tf ${rgb(cor)} rg ${px.toFixed(1)} ${y.toFixed(1)} Td (${esc(s)}) Tj ET`);
  };
  const caixa = (x, yy, w, h, cor) => ops.push(`${rgb(cor)} rg ${x.toFixed(1)} ${yy.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
  const titulo = t => { precisa(40); y -= 14; texto(t, M, 13, { negrito: true, cor: COR.destaque }); y -= 6; caixa(M, y, W - 2 * M, 1, COR.linha); y -= 14; };
  const linha = (esq, dir, { cor = COR.tinta, negrito = false, sub = '' } = {}) => {
    precisa(16);
    texto(esq, M, 10, { negrito, max: W - 2 * M - 120 });
    texto(dir, W - M, 10, { negrito, cor, direita: true });
    if (sub) { y -= 11; texto(sub, M, 8, { cor: COR.apagado }); }
    y -= 15;
  };
  const dataBR = d => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

  novaPagina();
  texto('C.A.O.S. Finanças', M, 10, { cor: COR.destaque, negrito: true }); y -= 24;
  texto(cap(r.titulo), M, 20, { negrito: true }); y -= 16;
  texto(`Gerado em ${r.hoje ? r.hoje.split('-').reverse().join('/') : ''}${r.apelido ? ` para ${r.apelido}` : ''}. Valores como foram anotados no app.`, M, 9, { cor: COR.apagado }); y -= 22;

  // Quadros do resumo
  const qw = (W - 2 * M - 20) / 3;
  const quadros = [['Entrou', r.entradas, COR.verde], ['Saiu', r.gastos, COR.vermelho], [r.sobrou >= 0 ? 'Sobrou' : 'Faltou', Math.abs(r.sobrou), r.sobrou >= 0 ? COR.verde : COR.vermelho]];
  quadros.forEach(([nome, v, cor], i) => {
    const x = M + i * (qw + 10);
    caixa(x, y - 44, qw, 52, '#f4f2fb');
    const y0 = y; y -= 8; texto(nome, x + 10, 9, { cor: COR.apagado }); y -= 22; texto(formatBRL(v), x + 10, 15, { negrito: true, cor, max: qw - 16 }); y = y0;
  });
  y -= 64;
  texto(`${r.qtdGastos} gasto${r.qtdGastos === 1 ? '' : 's'} anotado${r.qtdGastos === 1 ? '' : 's'}${r.variacao != null ? ` · ${r.variacao >= 0 ? `${r.variacao}% a mais` : `${-r.variacao}% a menos`} que no mês passado (${formatBRL(r.gastoAnterior)})` : ''}.`, M, 9, { cor: COR.apagado });
  y -= 10;

  if (r.cats.length) {
    titulo('Gastos por categoria');
    r.cats.forEach((c, i) => {
      precisa(30);
      texto(c.nome, M, 10, { negrito: c.estourou, max: 200 });
      texto(`${formatBRL(c.cents)}  (${pctTxt(c.pct)})`, W - M, 10, { direita: true });
      y -= 8;
      const bw = W - 2 * M;
      caixa(M, y, bw, 5, '#eef0f4');
      caixa(M, y, Math.max(2, bw * c.pct / 100), 5, COR.barra[i % COR.barra.length]);
      if (c.limite) { y -= 10; texto(`Limite ${formatBRL(c.limite)}${c.estourou ? ` · passou ${formatBRL(c.cents - c.limite)}` : ' · dentro do limite'}`, M, 8, { cor: c.estourou ? COR.vermelho : COR.apagado }); }
      y -= 16;
    });
  }

  if (r.maiores.length) {
    titulo('Os maiores gastos');
    for (const g of r.maiores) linha(`${dataBR(g.data)}  ${g.nome}`, formatBRL(g.cents), { sub: g.nome === g.cat ? '' : g.cat });
  }

  if (r.dist.itens.length) {
    titulo('Onde está seu dinheiro (hoje)');
    for (const b of r.dist.itens) linha(`${b.nome} (${b.contas} conta${b.contas === 1 ? '' : 's'})`, `${formatBRL(b.cents)}  (${pctTxt(b.pct)})`);
    linha('Total em reais', formatBRL(r.dist.totalCents), { negrito: true });
  }

  titulo('A palavra do C.A.O.S.');
  // quebra o recado em linhas que cabem na página
  let atual = '';
  const linhasRecado = [];
  for (const p of textoPdf(r.palavra).split(' ')) {
    const t = atual ? `${atual} ${p}` : p;
    if (largura(t, 10.5) > W - 2 * M) { linhasRecado.push(atual); atual = p; } else atual = t;
  }
  if (atual) linhasRecado.push(atual);
  for (const l of linhasRecado) { precisa(15); texto(l, M, 10.5); y -= 15; }

  if (r.lancamentos.length) {
    titulo(`Todos os lançamentos (${r.lancamentos.length})`);
    for (const l of r.lancamentos) {
      linha(`${dataBR(l.data)}  ${l.nome}`, `${l.cents < 0 ? '-' : '+'}${formatBRL(Math.abs(l.cents))}`, { cor: l.cents < 0 ? COR.tinta : COR.verde });
    }
    precisa(14); texto('Gasto em conta rachada aparece só com a sua parte.', M, 8, { cor: COR.apagado }); y -= 12;
  }

  // rodapé com a página
  paginas.forEach((p, i) => p.push(`BT /F1 8 Tf ${rgb(COR.apagado)} rg ${M} 24 Td (${esc(`C.A.O.S. Finanças · ${cap(r.titulo)} · página ${i + 1} de ${paginas.length}`)}) Tj ET`));
  return montarPdf(paginas.map(p => p.join('\n')), W, H);
}

// Monta o arquivo: catálogo, páginas, duas fontes (normal e negrito) e o conteúdo de cada página.
function montarPdf(conteudos, W, H) {
  const objs = [];
  const n = conteudos.length;
  // 1 catálogo, 2 páginas, 3 fonte normal, 4 negrito, depois pares (página, conteúdo)
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objs[2] = `<< /Type /Pages /Count ${n} /Kids [${conteudos.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}] >>`;
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  conteudos.forEach((c, i) => {
    const pag = 5 + i * 2;
    objs[pag] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pag + 1} 0 R >>`;
    objs[pag + 1] = `<< /Length ${latin1(c).length} >>\nstream\n${c}\nendstream`;
  });
  let corpo = '%PDF-1.4\n%âãÏÓ\n';
  const pos = [];
  for (let i = 1; i < objs.length; i++) { pos[i] = latin1(corpo).length; corpo += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
  const xref = latin1(corpo).length;
  corpo += `xref\n0 ${objs.length}\n0000000000 65535 f \n${pos.slice(1).map(p => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}`;
  corpo += `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return latin1(corpo);
}

// Texto já limpo (só Latin-1) vira um byte por letra, que é o WinAnsi do PDF pras letras com acento
function latin1(s) {
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255;
  return b;
}
