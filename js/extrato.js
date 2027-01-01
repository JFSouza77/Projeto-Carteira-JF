// 2.5.3 (JF, 04/12: "pode fazer, pra todos os bancos; uso C6, Mercado Pago, PicPay, Inter e Banestes"): importar o
// extrato que o app do banco deixa baixar (arquivo OFX ou CSV). Nada vai pra internet: o arquivo é lido aqui no aparelho.
// Funções puras: lê o texto, devolve a lista pra pessoa conferir. Quem grava é a UI, depois do Confirmar.

import { formatBRL, toISODate } from './engine.js';
import { limparNomeLoja, notaDaLoja } from './caos/notificacao.js'; // 3.1.5.1: "IFD*código NOME" do iFood

/** Lê os bytes do arquivo: UTF-8; se vier com letra quebrada (banco antigo manda em Windows-1252), tenta de novo. */
export function textoDoArquivo(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const utf = new TextDecoder('utf-8').decode(u8);
  if (!utf.includes('�')) return utf.replace(/^﻿/, '');
  try { return new TextDecoder('windows-1252').decode(u8); } catch { return utf; }
}

/** "1.234,56", "-1234.56", "R$ 1.234,56", "(12,00)", "12,00 D" → centavos com sinal (null se não for número). */
export function lerValor(txt) {
  let t = String(txt ?? '').trim().replace(/\s|R\$|"/g, '');
  if (!t) return null;
  let neg = false;
  if (/^\(.*\)$/.test(t)) { neg = true; t = t.slice(1, -1); }
  if (/[Dd]$/.test(t)) { neg = true; t = t.slice(0, -1); } else if (/[Cc]$/.test(t)) t = t.slice(0, -1);
  if (t.startsWith('-')) { neg = !neg; t = t.slice(1); } else if (t.startsWith('+')) t = t.slice(1);
  if (t.endsWith('-')) { neg = !neg; t = t.slice(0, -1); }
  if (!/^\d[\d.,]*$/.test(t)) return null;
  const ultVirg = t.lastIndexOf(','), ultPonto = t.lastIndexOf('.');
  const dec = ultVirg > ultPonto ? ',' : ultPonto > ultVirg && t.length - ultPonto - 1 !== 3 ? '.' : ultVirg > -1 ? ',' : null;
  let inteiro = t, frac = '';
  if (dec) { const i = t.lastIndexOf(dec); inteiro = t.slice(0, i); frac = t.slice(i + 1); }
  inteiro = inteiro.replace(/[.,]/g, '');
  if (!/^\d*$/.test(inteiro) || !/^\d*$/.test(frac) || frac.length > 2) return null;
  const v = Number(inteiro || '0') * 100 + Number((frac + '00').slice(0, 2));
  if (!(v <= 1e12)) return null; // 2.5.8 (teste de estresse): número gigante não é valor de extrato
  return neg ? -v : v;
}

/** "25/11/2026", "25/11/26", "2026-11-25", "20261125", "2026-11-25T10:00" → "2026-11-25" (null se não for data). */
export function lerData(txt) {
  const t = String(txt ?? '').trim().replace(/"/g, '');
  let m = t.match(/^(\d{4})-?(\d{2})-?(\d{2})/);
  let y, mo, d;
  if (m) [, y, mo, d] = m;
  else if ((m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})\b/))) { [, d, mo, y] = m; if (y.length === 2) y = `20${y}`; }
  else return null;
  const iso = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const dt = new Date(`${iso}T12:00:00`);
  return Number.isNaN(dt.getTime()) || toISODate(dt) !== iso ? null : iso;
}

// OFX (o formato que quase todo banco solta, inclusive em SGML, sem fechar as tags)
function campoOfx(bloco, tag) {
  const m = bloco.match(new RegExp(`<${tag}>([^<\\r\\n]*)`, 'i'));
  return m ? m[1].trim() : '';
}

export function lerOfx(texto) {
  const itens = [];
  const cartao = /<CREDITCARDMSGSRSV1>|<CCSTMTRS>/i.test(texto);
  for (const bloco of texto.split(/<STMTTRN>/i).slice(1)) {
    const corpo = bloco.split(/<\/STMTTRN>/i)[0];
    const valor = lerValor(campoOfx(corpo, 'TRNAMT'));
    const data = lerData(campoOfx(corpo, 'DTPOSTED'));
    const desc = [campoOfx(corpo, 'MEMO'), campoOfx(corpo, 'NAME')].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(' · ');
    if (valor == null || !data || valor === 0) continue;
    itens.push({ data, valorCents: valor, descricao: desc || campoOfx(corpo, 'TRNTYPE') || 'Sem descrição', idBanco: campoOfx(corpo, 'FITID') || null });
  }
  return { formato: 'OFX', cartao, itens };
}

// CSV: cada banco põe as colunas de um jeito. Acha pela palavra do cabeçalho (data, valor, descrição…).
function separarLinha(linha, sep) {
  const out = []; let cur = '', aspas = false;
  for (let i = 0; i < linha.length; i += 1) {
    const c = linha[i];
    if (c === '"') { if (aspas && linha[i + 1] === '"') { cur += '"'; i += 1; } else aspas = !aspas; } else if (c === sep && !aspas) { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out.map(x => x.trim());
}

const semAcento = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const COL = {
  data: /^(data|date|dt|data (do )?(lancamento|movimento|movimentacao|transacao|compra)|release_date|data_lancamento|data de lancamento)$/,
  valor: /^(valor|amount|valor \(r\$\)|valor em r\$|valor r\$|quantia|transaction_net_amount|valor liquido|valor_liquido|net amount)$/,
  entrada: /^(entrada|credito|creditos|credit)$/,
  saida: /^(saida|debito|debitos|debit)$/,
  desc: /^(descricao|description|historico|title|titulo|lancamento|detalhes|estabelecimento|transaction_type|tipo de transacao|movimentacao|identificacao)$/,
  desc2: /^(descricao|detalhe|detalhes|complemento|estabelecimento|nome)$/,
  id: /^(identificador|id|reference_id|codigo|id da transacao|id_transacao)$/,
};

export function lerCsv(texto) {
  const linhas = texto.split(/\r?\n/).filter(l => l.trim());
  // acha a linha do cabeçalho (alguns bancos põem o nome da conta e o período em cima)
  let iCab = -1, sep = ';', cab = [];
  for (let i = 0; i < Math.min(linhas.length, 15); i += 1) {
    for (const s of [';', ',', '\t']) {
      const cols = separarLinha(linhas[i], s).map(semAcento);
      if (cols.some(c => COL.data.test(c)) && cols.some(c => COL.valor.test(c) || COL.entrada.test(c) || COL.saida.test(c))) { iCab = i; sep = s; cab = cols; break; }
    }
    if (iCab >= 0) break;
  }
  if (iCab < 0) throw new Error('Não achei as colunas de data e valor nesse arquivo. Tenta exportar em OFX, ou me manda outro CSV do banco.');
  const ix = k => cab.findIndex(c => COL[k].test(c));
  const iData = ix('data'), iValor = ix('valor'), iEnt = ix('entrada'), iSai = ix('saida'), iDesc = ix('desc'), iId = ix('id');
  const iDesc2 = cab.findIndex((c, i) => i !== iDesc && COL.desc2.test(c));
  // Nubank do cartão (date,title,amount): compra vem positiva
  const cartaoNubank = cab.join(',') === 'date,title,amount';
  const itens = [];
  for (const l of linhas.slice(iCab + 1)) {
    const c = separarLinha(l, sep);
    const data = lerData(c[iData]);
    let valor = iValor >= 0 ? lerValor(c[iValor]) : null;
    if (valor == null && (iEnt >= 0 || iSai >= 0)) {
      const e = iEnt >= 0 ? lerValor(c[iEnt]) : null, s = iSai >= 0 ? lerValor(c[iSai]) : null;
      valor = e ? Math.abs(e) : s ? -Math.abs(s) : null;
    }
    if (!data || valor == null || valor === 0) continue;
    if (cartaoNubank) valor = -valor;
    const desc = [iDesc >= 0 ? c[iDesc] : '', iDesc2 >= 0 ? c[iDesc2] : ''].filter(Boolean).join(' · ');
    itens.push({ data, valorCents: valor, descricao: desc || 'Sem descrição', idBanco: iId >= 0 && c[iId] ? c[iId] : null });
  }
  // 2.5.7.3 (CSV do Inter, JF 07/12): "Período ;07/11/2026 a 07/12/2026" e "Saldo ;1,82" vêm em cima da tabela
  let periodo = null, saldoFinal = null;
  for (const l of linhas.slice(0, iCab)) {
    const c = separarLinha(l, sep).map(x => x.trim());
    const k = semAcento(c[0] || '');
    const ds = [...(c[1] || '').matchAll(/(\d{1,2}\/\d{1,2}\/\d{4})/g)].map(m => lerData(m[1])).filter(Boolean);
    if (/^periodo/.test(k) && ds.length === 2) periodo = { inicio: ds[0], fim: ds[1] };
    if (/^saldo( atual| final| disponivel)?$/.test(k) && lerValor(c[1]) != null) saldoFinal = { cents: lerValor(c[1]) };
  }
  if (saldoFinal) saldoFinal.data = periodo?.fim || itens.map(i => i.data).sort().pop() || null;
  return { formato: 'CSV', cartao: cartaoNubank, itens, ...(periodo ? { periodo } : {}), ...(saldoFinal?.data ? { saldoFinal } : {}) };
}

// ---------- PDF (2.5.6, JF, 07/12: "uns bancos só mandam PDF") ----------
// O js/pdf.js tira o texto do PDF no aparelho e manda as linhas (colunas separadas por 3 espaços). Aqui, sem saber de
// banco nenhum em especial, a gente acha: o período (pro ano e o mês), o dono da conta (pra Pix pra si mesmo virar
// "entre contas suas") e cada movimento (data + descrição + valor), pulando linha de saldo, cabeçalho e rodapé.
// Três jeitos de quebrar a descrição em 2 linhas, vistos nos extratos de verdade (dados de teste são inventados):
//  · "antes": o pedaço sem valor vem ANTES da linha com o valor (Banestes, Inter e a maioria);
//  · "centro": a descrição fica uma linha acima e outra abaixo da data, centralizada (Mercado Pago);
//  · "depois": a linha com o valor vem primeiro e o resto da descrição embaixo (PicPay).

const MESES = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
const semAcentoX = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
const DINHEIRO = /(?:^|\s)([-+]?\s?(?:R\$\s?)?[-+]?\s?\d{1,3}(?:\.\d{3})*,\d{2}(?:\s?[CD]\b)?)(?=\s|$)/g;
const LINHA_SALDO = /(?<!com )\bsaldo\b|^saldos$|\bentradas\s*:|\bsa[ií]das\s*:|rendimento previsto|total (de )?(entradas|sa[ií]das|lan[cç]amentos)|limite (dispon|total)/i;
const LIXO = /^(data|hora)\b.*(valor|descri|tipo|lan[cç]amento|hist[oó]rico)|^\d+\s*(\/|de)\s*\d+$|documento emitido|d[uú]vidas\?|ouvidoria|\bcnpj\b|\bcpf\b|ag[eê]ncia\s*:|^extrato|per[ií]odo|^detalhe dos movimentos|^p[aá]gina|data\/hora emiss|consolidado|^da transa[cç][aã]o\b|de processamento$|^exportado em|informa[cç][oõ]es sujeitas|^[A-Za-z0-9+/]{20,}$/i;

function periodoDoTexto(linhas) {
  const t = semAcentoX(linhas.join(' \n ')).toLowerCase();
  const datas = [...t.matchAll(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/g)].map(m => lerData(`${m[1]}/${m[2]}/${m[3]}`)).filter(Boolean);
  const porExtenso = [...t.matchAll(/(\d{1,2}) de ([a-z]{3})[a-z]*(?: de)? (\d{4})/g)].map(m => MESES[m[2]] && lerData(`${m[1]}/${MESES[m[2]]}/${m[3]}`)).filter(Boolean);
  const per = t.match(/per[ií]odo[^\n]*/);
  const doPer = per ? [...per[0].matchAll(/(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/g)].map(m => lerData(`${m[1]}/${m[2]}/${m[3]}`)).filter(Boolean) : [];
  const todas = doPer.length ? doPer : [...datas, ...porExtenso];
  return todas.length ? { inicio: todas.reduce((a, b) => (a < b ? a : b)), fim: todas.reduce((a, b) => (a > b ? a : b)) } : null;
}

function titularDoTexto(linhas) {
  for (const [i, l] of linhas.slice(0, 15).entries()) {
    const m = l.match(/(?:cliente|titular|nome)\s*:\s*([A-Za-zÀ-ú ]{5,60}?)(?:\s{3}|$)/i);
    if (m) return m[1].trim();
    // "Fulano de Tal" sozinho na linha, logo antes (ou na mesma linha) do CPF
    if (/\bcpf\b/i.test(l)) {
      const mesma = l.split(/\s{3,}/).find(p => /\bcpf\b/i.test(p))?.replace(/cpf.*/i, '').replace(/[•·|-]\s*$/, '').trim() || ''; // C6: "FULANO • CPF: …"
      if (/^[A-Za-zÀ-ú]+( [A-Za-zÀ-ú]+){1,8}$/.test(mesma)) return mesma;
      const ant = (linhas[i - 1] || '').trim();
      if (/^[A-Za-zÀ-ú]+( [A-Za-zÀ-ú]+){1,8}$/.test(ant)) return ant;
    }
  }
  return null;
}

// 2.5.7.3: o banco é o que mais aparece fora das linhas de lançamento (cabeçalho e rodapé), com o topo valendo mais.
// Assim um "Pagamento BANCO INTER" no extrato do C6, ou um Pix pro "MERCADO PAGO" no do Banestes, não muda o banco.
const BANCOS = [
  ['PicPay', 'depois', /picpay/g],
  ['Mercado Pago', 'centro', /mercado ?pago|detalhe dos movimentos|id da operacao/g],
  ['Banestes', 'antes', /banestes|rende\+/g],
  ['Inter', 'antes', /\binter\b|banco inter/g],
  ['C6', 'antes', /\bc6\b|c6 ?bank/g],
  ['Nubank', 'antes', /nubank|nu pagamentos/g],
];
function bancoDoTexto(linhas) {
  // fora = linhas que não são de lançamento: nem começam com data/hora/mês, nem têm valor (a não ser as de saldo)
  const lancamento = l => /^\s*(\d{1,2}([/:-]|\s{2,}|\s+de\s)|[a-z]{3}\/\d{2}\b)/i.test(l) || (/\d,\d{2}\b/.test(l) && !/saldo/i.test(l));
  const fora = linhas.filter(l => !lancamento(l)).map(l => semAcentoX(l).toLowerCase());
  let melhor = null;
  for (const [nome, modo, re] of BANCOS) {
    const pontos = fora.reduce((t, l, i) => t + (l.match(re)?.length || 0) * (i < 8 ? 10 : 1), 0);
    if (pontos && (!melhor || pontos > melhor.pontos)) melhor = { nome, modo, pontos };
  }
  return melhor ? { nome: melhor.nome, modo: melhor.modo } : { nome: null, modo: 'antes' };
}

/** Dia sem mês ("01", como no Banestes): usa o mês do período e não deixa passar do fim dele. */
function diaNoPeriodo(dia, mesAtual, periodo) {
  const fim = periodo?.fim || toISODate();
  let [y, m] = mesAtual || [Number(fim.slice(0, 4)), Number(fim.slice(5, 7))];
  let iso = lerData(`${dia}/${m}/${y}`);
  if (!mesAtual && iso && iso > fim) { m -= 1; if (m < 1) { m = 12; y -= 1; } iso = lerData(`${dia}/${m}/${y}`); }
  return iso;
}

/** As linhas do PDF → { formato: 'PDF', banco, titular, itens: [{ data, valorCents, descricao, idBanco }] }. */
export function lerExtratoPdf(linhasBrutas) {
  // 2.5.6.2: linha limitada a 600 letras (PDF montado de propósito com linha enorme não trava a leitura)
  const linhas = (linhasBrutas || []).slice(0, 20000).map(l => String(l).slice(0, 600).replace(/[−–—]/g, '-').replace(/ /g, ' ').trimEnd()).filter(l => l.trim());
  if (!linhas.length) throw new Error('Esse PDF não tem texto (parece foto ou print). Manda o print no 💬 Chat que eu leio com a IA, ou baixe o extrato em PDF pelo app do banco.');
  const periodo = periodoDoTexto(linhas);
  const titular = titularDoTexto(linhas);
  const banco = bancoDoTexto(linhas);
  const itens = [];
  let dataAtual = null, mesAtual = null, pendente = [], colarNoAnterior = false;
  // 2.5.6.1 (JF, 07/12: "o período atual de cada banco"): o saldo do fim do extrato, pra oferecer atualizar a conta
  const saldos = []; // { peso, data, cents }: "saldo final" vale mais que "saldo conta", que vale mais que "saldo total"
  const valorDaLinha = t => { const v = [...t.matchAll(DINHEIRO)]; return v.length ? lerValor(v[v.length - 1][1].replace(/\s/g, '')) : null; };
  let esperaSaldoFinal = false;
  for (const bruta of linhas) {
    let l = bruta.trim();
    const sa = semAcentoX(l).toLowerCase();
    {
      const esperava = esperaSaldoFinal;
      esperaSaldoFinal = false; // 2.5.6.2: o valor do "Saldo final do período" vem só na linha logo abaixo
      const fin = sa.match(/saldo final[^\d-]*?(r\$\s*-?[\d.]+,\d{2}|-?[\d.]+,\d{2})/);
      if (fin) saldos.push({ peso: 4, data: periodo?.fim, cents: lerValor(fin[1].replace(/\s|r\$/g, '')) });
      else if (/saldo final do per|saldo no dia da exporta/.test(sa)) { // PicPay e C6: o valor vem na linha de baixo
        if (valorDaLinha(l) != null) saldos.push({ peso: 4, data: periodo?.fim, cents: valorDaLinha(l) }); else esperaSaldoFinal = true;
      } else if (esperava && valorDaLinha(l) != null) { saldos.push({ peso: 4, data: periodo?.fim, cents: valorDaLinha(l) }); continue; } // a linha é o quadro do saldo, não lançamento
      const cont = sa.match(/saldo contabil do dia (\d{2}\/\d{2}\/\d{2,4})/); // C6: o último do dia
      if (cont && valorDaLinha(l) != null) saldos.push({ peso: 1, data: lerData(cont[1]), cents: valorDaLinha(l) });
      if (/^saldo conta\b|saldo dispon[ií]vel/.test(sa) && valorDaLinha(l) != null) saldos.push({ peso: 3, data: periodo?.fim, cents: valorDaLinha(l) });
      if (/^saldo total\b/.test(sa) && valorDaLinha(l) != null) saldos.push({ peso: 2, data: periodo?.fim, cents: valorDaLinha(l) });
    }
    // "04 de dezembro 2026" (PicPay): muda o dia, mesmo com o "saldo ao final do dia" do lado
    const ext = sa.match(/^(\d{1,2}) de ([a-z]{3})[a-z]*(?: de)? (\d{4})\b/);
    if (ext && MESES[ext[2]]) {
      dataAtual = lerData(`${ext[1]}/${MESES[ext[2]]}/${ext[3]}`) || dataAtual;
      if (/saldo ao final do dia/.test(sa) && valorDaLinha(l) != null) saldos.push({ peso: 1, data: dataAtual, cents: valorDaLinha(l) });
      pendente = []; colarNoAnterior = false; continue;
    }
    if (/^(saldos|resumo|informa[cç][oõ]es)$/i.test(sa) || /^saldos\b/.test(sa)) { pendente = []; colarNoAnterior = false; continue; }
    if (LINHA_SALDO.test(sa)) { pendente = []; colarNoAnterior = false; continue; }
    if (LIXO.test(l) || LIXO.test(sa)) { pendente = []; colarNoAnterior = false; continue; }
    // "DEZ/26" (Banestes): o mês da coluna de data
    const mes = sa.match(/^([a-z]{3})\/(\d{2})\b/);
    if (mes && MESES[mes[1]]) { mesAtual = [2000 + Number(mes[2]), MESES[mes[1]]]; l = l.slice(mes[0].length).trim(); }
    let dataLinha = null;
    let m;
    if ((m = l.match(/^(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4})\b/))) { dataLinha = lerData(m[1]); l = l.slice(m[0].length).trim(); }
    else if ((m = l.match(/^(\d{1,2})\/(\d{1,2})(?=\s)/))) {
      dataLinha = diaNoPeriodo(m[1], [Number((periodo?.fim || toISODate()).slice(0, 4)), Number(m[2])], periodo);
      l = l.slice(m[0].length).trim().replace(/^\d{1,2}\/\d{1,2}(?=\s)/, '').trim(); // C6: a data de processamento vem do lado
    }
    else if ((m = l.match(/^(\d{1,2})(?=\s{2,})/))) { dataLinha = diaNoPeriodo(m[1], mesAtual, periodo); l = l.slice(m[0].length).trim(); }
    if (dataLinha) dataAtual = dataLinha;
    const hora = l.match(/^(\d{2}):(\d{2})(?::\d{2})?\b/);
    if (hora) l = l.slice(hora[0].length).trim();
    const valores = [...l.matchAll(DINHEIRO)];
    if (!valores.length) {
      // pedaço de descrição: no PicPay é o fim da anterior; no Mercado Pago, o fim da anterior se ela começou em cima
      const texto = l.replace(/\s{3,}/g, ' ').trim();
      if (!texto) continue;
      const ant = itens[itens.length - 1];
      if (ant && (banco.modo === 'depois' || colarNoAnterior) && !ant.fechado) {
        ant.descricao += ` ${texto}`;
        if (banco.modo === 'centro') { ant.fechado = true; colarNoAnterior = false; }
        continue;
      }
      pendente.push(texto);
      if (pendente.length > 2) pendente.shift();
      continue;
    }
    // com valor: 2 ou mais valores na linha = valor e saldo (o saldo é o último)
    const v = valores.length >= 2 ? valores[valores.length - 2] : valores[0];
    const cents = lerValor(v[1].replace(/\s/g, ''));
    let desc = l;
    for (const x of valores) desc = desc.replace(x[1], ' ');
    const idOp = [...pendente, desc].join(' ').match(/\b(\d{8,})\b/);
    pendente = pendente.map(p => p.replace(/\b\d{8,}\b/g, ' '));
    // 2.5.6.1 (JF: "levar os gastos pros cartões corretos"): compra no crédito vai pro cartão do banco; "com saldo +
    // cartão" (PicPay) foi parte em cada um: fica na conta, com aviso pra conferir
    const comCartao = /cart[aã]o de cr[eé]dito|\bno cr[eé]dito\b|compra (no )?cr[eé]dito|\bcr[eé]dito a vista|\bcr[eé]dito parcelado/i.test([...pendente, desc].join(' ')) ? 'credito'
      : /saldo \+ cart[aã]o/i.test(desc) ? 'misto' : null;
    desc = desc.replace(/\b\d{8,}\b/g, ' ').replace(/\b(com saldo( \+ cart[aã]o)?|cart[aã]o de cr[eé]dito|d[eé]bito)\s*$/i, ' ');
    const proprio = desc.replace(/\s+/g, ' ').trim();
    desc = [...pendente, proprio].join(' ').replace(/\s+/g, ' ').trim();
    const dentro = desc.match(/\b(\d{2}\/\d{2}\/\d{4})(?:[- ](\d{2}):\d{2})?/); // "Pix Enviado 01/12/2026-14:23:23"
    const data = (dentro && lerData(dentro[1])) || dataAtual;
    if (dentro) desc = desc.replace(dentro[0], ' ').replace(/:\d{2}\b/, '').replace(/\s+/g, ' ').trim();
    colarNoAnterior = banco.modo === 'centro' && (pendente.length > 0 || !proprio);
    pendente = [];
    if (cents == null || cents === 0 || !data) continue;
    // 2.5.6.2 (JF, sexta 04/12: "cada hora e cada lugar importam"): a hora vai junto, pro palpite de categoria
    const hh = hora ? Number(hora[1]) : dentro?.[2] ? Number(dentro[2]) : null;
    itens.push({ data, valorCents: cents, descricao: desc || 'Lançamento do extrato', idBanco: idOp ? `${banco.nome || 'pdf'}:${idOp[1]}` : '',
      ...(comCartao ? { cartao: comCartao } : {}), ...(hh != null && hh < 24 ? { hora: hh } : {}) });
  }
  for (const it of itens) delete it.fechado;
  if (!itens.length) throw new Error('Abri o PDF, mas não achei os lançamentos nele. Me manda um print desse extrato no 💬 Chat que eu leio com a IA (e conto pro Wally ensinar esse banco).');
  const datas = itens.map(i => i.data).sort();
  const per = periodo || { inicio: datas[0], fim: datas[datas.length - 1] };
  const melhor = saldos.filter(x => Number.isInteger(x.cents)).sort((a, b) => b.peso - a.peso || String(b.data).localeCompare(String(a.data)))[0];
  const saldoFinal = melhor ? { cents: melhor.cents, data: melhor.data || per.fim } : null;
  return { formato: banco.nome ? `PDF do ${banco.nome}` : 'PDF', banco: banco.nome, titular, periodo: per, saldoFinal, itens: itens.slice(0, 1000) };
}

// ---------- Cada um no seu quadrado (2.5.6.1, JF, 07/12) ----------
const nomeBanco = b => semAcentoX(b).toLowerCase().replace(/\b(banco|bank|s\.?a\.?|digital)\b/g, '').replace(/[^a-z0-9]/g, '');
export const mesmoBanco = (a, b) => { const x = nomeBanco(a), y = nomeBanco(b); return !!x && !!y && (x.includes(y) || y.includes(x)); };

/**
 * O PDF é de outro banco que não o da conta escolhida? Acha a conta certa (conta corrente primeiro). Devolve
 * { conta, aviso }: a conta onde lançar e, se trocou ou não achou, a frase pra pessoa.
 */
export function contaCertaDoExtrato(lido, escolhida, accounts = []) {
  if (!lido?.banco || !escolhida || mesmoBanco(escolhida.bank, lido.banco)) return { conta: escolhida, aviso: '' };
  const doBanco = accounts.filter(a => mesmoBanco(a.bank, lido.banco) && (a.tipo === 'cartao') === (escolhida.tipo === 'cartao'));
  const ordem = a => ({ corrente: 0, poupanca: 1, cofrinho: 2 }[a.subtipo || 'corrente'] ?? 3);
  const certa = doBanco.sort((a, b) => ordem(a) - ordem(b))[0];
  if (certa) return { conta: certa, aviso: `Esse extrato é do ${lido.banco}, então vou lançar lá (e não em ${escolhida.bank}).` };
  return { conta: escolhida, aviso: `Atenção: esse extrato parece do ${lido.banco}, mas você abriu ${escolhida.bank}. Se for isso mesmo, pode seguir; senão, cadastre o ${lido.banco} em Contas antes.` };
}

/** O nome do banco aparece como palavra na descrição? ("Pagamento BANCO INTER S A" tem "Inter") */
function palavraDoBanco(banco, desc) {
  const b = semAcentoX(banco).toLowerCase().replace(/\b(banco|bank|s\.?a\.?)\b/g, ' ').trim();
  return b.length >= 2 && new RegExp(`\\b${b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(semAcentoX(desc).toLowerCase());
}

/** O cartão de crédito do mesmo banco da conta (o primeiro, se tiver mais de um; crediário fica de fora). */
export function cartaoDoBanco(conta, accounts = []) {
  if (!conta || conta.tipo === 'cartao') return null;
  return accounts.find(a => a.tipo === 'cartao' && a.modalidade !== 'parcelado' && mesmoBanco(a.bank, conta.bank)) || null;
}

// ---------- O lugar do gasto (2.5.6.2, JF, 07/12: "ele tem que ler cada palavra e achar as palavras-chave") ----------
// O extrato escreve "Pix enviado", "Compra no débito", "Pagamento", "LTDA"… em volta do nome do lugar. Isso não diz
// nada da categoria e ainda atrapalha (um "Pix enviado Fulano" parecia com qualquer outro Pix). Sobra só o lugar.
const RUIDO_DO_BANCO = [
  /\b(pix|ted|doc|transf\w*)( (enviad[oa]|recebid[oa]|realizad[oa]|agendad[oa]|programad[oa]|via pix|para|de))*\b/g,
  /\b(compra|pagamento|pagto|pgto|pag|pagamentos)( (no|na|com|de|em|por|realizad[oa]|aprovad[oa]|efetuad[oa]))*( (cart[aã]o|qr ?code))?( (de )?(d[eé]bito|cr[eé]dito|elo|visa|master\w*))?\b/g,
  /\b(d[eé]bito|cr[eé]dito|cart[aã]o|qr ?code|maquininha|contactless|aproxima[cç][aã]o|estabelecimento|lan[cç]amento|opera[cç][aã]o)\b/g,
  /\b(mercado ?pago|picpay|nupay|pagseguro|pagbank|stone|cielo|getnet|sumup|sicredi|banestes|nubank|banco inter)\b( (institui[cç][aã]o|ip|s\.?a\.?))*/g,
  /\binstitui[cç][aã]o de pagamento\b|\b(ltda|lt|eireli|epp|me|mei|s\/?a|s\.a\.|cia|com[eé]rcio de|comercio)\b\.?/g,
  /\*|\b\d{2}\/\d{2}(\/\d{2,4})?\b|\b\d{1,2}:\d{2}\b|\b\d+\b|[|•·]/g,
  /\.com(\.br)?\b|\bwww\.|[^a-z0-9\s]/g, // "NETFLIX.COM", "PAG*Loja", "Zé's" → só letras
];
/** "Pix enviado EXTRABOM SUPERMERCADOS LTDA" → "extrabom supermercados". Pura. */
export function lugarDoLancamento(desc) {
  let t = semAcentoX(lojaDaMaquininha(String(desc || ''))).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(); // "PostoColorado" → "posto colorado"
  t = t.replace(/\s+bra$/, ' '); // país no fim ("VILA VELHA BRA")
  for (const re of RUIDO_DO_BANCO) t = t.replace(re, ' ');
  // "de", "para"… soltos no começo ou no fim (sobra de "cartão de débito") saem; sobrou só isso? Não tinha lugar nenhum
  const vazia = w => /^(de|da|do|das|dos|para|pra|em|no|na|a|o|e|com|por)$/.test(w);
  const palavras = t.split(/\s+/).filter(Boolean);
  while (palavras.length && vazia(palavras[0])) palavras.shift();
  while (palavras.length && vazia(palavras[palavras.length - 1])) palavras.pop();
  // app de entrega na frente ("IFOOD *RESTAURANTE X") é entrega, não restaurante
  const lugar = palavras.join(' ');
  const app = lugar.match(/^(ifood|rappi|aiqfome|99 ?food|uber ?eats|ze delivery)\b/);
  return app ? app[0] : lugar;
}

/**
 * 2.5.7.3 (CSV do Inter): a maquininha manda o nome com 22 letras, a cidade com 13 e o país, tudo colado
 * ("Hortifruti Dois Amigosvila Velha   Bra"). Separa: "Hortifruti Dois Amigos (Vila Velha)".
 */
export function lojaDaMaquininha(desc) {
  return String(desc).replace(/(^|· )([^·]{22})([^·]{13})BRA\s*$/i, (_, a, loja, cidade) => `${a}${loja.trim()} (${cidade.trim()})`);
}

// ---------- Prints de fatura e extrato no Chat (2.5.7.4, JF, 07/12: 3 prints da fatura do Inter) ----------
/** "PADARIA DA FAMILIA   PIUMA   BRA" → "PADARIA DA FAMILIA PIUMA": sem o país e sem espaço sobrando. Pura. */
export function nomeDoPrint(nome) {
  // 3.1.5.1 (JF, 21/12, notificação do banco: "IFD*47086605 VINICIUS"): é o iFood; o número é o código e o nome solto é
  // do dono, não do restaurante. Vira "iFood" (ou "Burger King · via iFood" quando o banco escreve o restaurante).
  if (/^\s*(ifd|ifood)\s?\*/i.test(String(nome || ''))) return notaDaLoja(limparNomeLoja(String(nome).trim()));
  return lojaDaMaquininha(String(nome || '')).replace(/\s+BRA\s*$/i, '').replace(/\s+/g, ' ').trim();
}

/**
 * Prints que se sobrepõem (o fim de um é o começo do outro) e o que já foi anotado: separa o que é novo do que já
 * está lá (mesmo valor, mesmo dia, e o mesmo lugar ou a mesma conta). Devolve { novos, repetidos }. Pura.
 */
// 2.9.9.8.1: palavras que dizem o tipo da loja, não qual loja é
const TIPO_DE_LOJA = /^(padaria|panificadora|posto|auto|farmacia|drogaria|restaurante|lanchonete|pizzaria|supermercado|supermercados|mercado|mercadinho|loja|lojas|acougue|conveniencia|comercio|comercial|distribuidora|bar)$/;
export function separarRepetidos(lista, expenses = []) {
  const novos = [], repetidos = [], usados = new Set();
  // 2.9.9.8.1 (JF, 14/12: banco que manda 2 avisos pro mesmo gasto, um com o nome em maiúsculas e outro não): o app na frente da nota ("Banco · Padaria…") sai, e palavra de tipo de loja (padaria, posto…) não decide
  // sozinha: "Padaria Pão Quente" e "Padaria Sabor da Vila" no mesmo valor e dia são duas compras.
  const semApp = t => String(t || '').split(' · ').pop();
  // 2.9.9.9.2 (JF, 15/12, print do Mercado Livre: "Constará como MERCADOLIVRE*MERCADOLI na fatura"): o pedido anotado
  // vira "Mercado Livre · Loja · Produto"; a fatura traz só o nome da loja. Quando um lado tem um nome só, ele é comparado
  // com cada pedaço do outro (dois pedidos com loja e produto continuam comparando só o produto).
  const pedacos = t => String(t || '').split(' · ').map(x => x.trim()).filter(Boolean);
  const mesmoLugar = (a, b) => {
    const pa = pedacos(a), pb = pedacos(b);
    if (pa.length === 1 && pb.length > 1) return pb.some(x => mesmoNome(pa[0], x));
    if (pb.length === 1 && pa.length > 1) return pa.some(x => mesmoNome(x, pb[0]));
    return mesmoNome(semApp(a), semApp(b));
  };
  const mesmoNome = (a, b) => {
    const x = lugarDoLancamento(a), y = lugarDoLancamento(b);
    if (!x || !y) return false;
    if (x === y) return true;
    // 2.9.9.9.2: "mercadolivre mercadoli" (fatura) e "mercado livre" (app): sem os espaços, um começa com o outro
    const jx = x.replace(/\s+/g, ''), jy = y.replace(/\s+/g, '');
    if (Math.min(jx.length, jy.length) >= 6 && (jx.startsWith(jy) || jy.startsWith(jx))) return true;
    // o começo do nome é que diz a loja (o fim costuma ser a cidade: duas lojas de Vila Velha não são a mesma)
    const ini = t => t.split(' ').slice(0, 2).filter(w => w.length >= 4);
    const nucleo = t => { const w = t.split(' ').slice(0, 3).filter(p => p.length >= 4 && !TIPO_DE_LOJA.test(p)); return w.length ? w.slice(0, 1) : null; };
    const nx = nucleo(x), ny = nucleo(y);
    if (nx && ny) return nx[0] === ny[0];
    const py = new Set(ini(y));
    return ini(x).some(w => py.has(w));
  };
  for (const it of lista) {
    const igualNaLista = novos.find(n => n.amountCents === it.amountCents && n.date === it.date && mesmoLugar(n.note, it.note));
    const jaAnotado = expenses.find(e => !usados.has(e.id) && e.amountCents === it.amountCents && e.date === it.date
      && (mesmoLugar(e.note, it.note) || (it.accountId && e.accountId === it.accountId)));
    if (jaAnotado) usados.add(jaAnotado.id);
    (igualNaLista || jaAnotado ? repetidos : novos).push(it);
  }
  return { novos, repetidos };
}

/** Quanto entrou e quanto saiu no extrato inteiro (antes de marcar ou desmarcar nada). */
export function totaisDoExtrato(lido) {
  const it = lido?.itens || [];
  return { entrou: it.filter(i => i.valorCents > 0).reduce((s, i) => s + i.valorCents, 0), saiu: it.filter(i => i.valorCents < 0).reduce((s, i) => s - i.valorCents, 0) };
}

/** OFX ou CSV, pelo conteúdo (não pelo nome do arquivo). PDF e planilha do Excel não dá: explica. */
export function lerExtrato(texto, nomeArquivo = '') {
  if (/\.pdf$/i.test(nomeArquivo) || String(texto).startsWith('%PDF')) throw new Error('PDF vai pelo leitor de PDF (lerExtratoPdf).'); // a tela manda o PDF pro js/pdf.js antes de chegar aqui
  if (/\.xlsx?$/i.test(nomeArquivo) || String(texto).startsWith('PK')) throw new Error('Planilha do Excel eu não leio. Se o banco deixar, escolha CSV ou OFX.');
  const r = /<OFX>|OFXHEADER/i.test(texto) ? lerOfx(texto) : lerCsv(texto);
  if (!r.itens.length) throw new Error('Abri o arquivo, mas não achei nenhum lançamento nele. Confere se é o extrato do período certo.');
  if (r.itens.length > 1000) r.itens = r.itens.slice(0, 1000);
  return r;
}

const ENTRADA_FONTE = [
  [/sal[aá]rio|folha|pagto salario|pgto salario|proventos|remunera/i, 'salario'],
  [/rendimento|rend pago|juros sobre|remunera[cç][aã]o (da )?conta|cdb|resgate/i, 'rendimento'],
  [/13[ºo°]?\s*sal|decimo terceiro/i, 'decimo'],
];
// o que não é gasto nem entrada de verdade: pagamento da fatura do cartão, estorno de compra (fica marcado pra conferir)
const PAGOU_FATURA = /pagamento (de |da )?fatura|pagto fatura|pgto fatura|fatura (do )?cart|pagamento recebido|pag fat|pagamento efetuado|pagamento realizado fatura|fatura \w+ card|pgto fat\b/i; // 2.5.6: "Pagamento realizado Fatura PicPay Card"
const MEU_ENTRE_CONTAS = /transfer[eê]ncia entre contas|resgate|aplica[cç][aã]o|guardad|cofrinho|caixinha|porquinho|reserva/i;
// 2.5.6: "Pix enviado Fulano de Tal" com o nome do dono do extrato = dinheiro indo pra outra conta sua (2 primeiros nomes)
function mesmoDono(desc, titular) {
  if (!titular) return false;
  const nomes = semAcentoX(titular).toLowerCase().split(/\s+/).filter(n => n.length > 2);
  if (nomes.length < 2) return false;
  const d = semAcentoX(desc).toLowerCase();
  return /\b(pix|ted|doc|transfer)/.test(d) && d.includes(`${nomes[0]} ${nomes[1]}`);
}

/**
 * Monta a lista pra conferir: cada linha vira gasto ou entrada, com categoria sugerida, e já marca o que parece repetido
 * (mesmo valor na mesma conta, até 2 dias de diferença, ou o mesmo id do banco). Repetido, fatura paga e movimento entre
 * contas suas vêm desmarcados: a pessoa decide.
 */
export function prepararImportacao(lido, conta, { expenses = [], incomes = [], transferencias = [], categories = [], categoria = () => null, fonte = () => null, today = toISODate(), accounts = [] } = {}) {
  const ehCartao = conta?.tipo === 'cartao';
  const cartao = cartaoDoBanco(conta, accounts); // 2.5.6.1: compra no crédito vai pro cartão do banco
  // 2.8.4.2 (JF, 08/12: "eu já declarei essa entrada de 2.500, meu medo é ele anotar 2 vezes… anotei o vale transporte
  // pro dia 2, mas no extrato veio dia 1, dia 3 ou uns dias antes do mês"): o que foi anotado SEM conta também conta, e a
  // janela é de até 5 dias pra qualquer lado (atravessa o mês). Entrada com valor quase igual (até 2% ou R$ 2) também.
  const daConta = [...expenses.map(e => ({ ...e, sinal: -1 })), ...incomes.filter(i => !i.prevista).map(i => ({ ...i, sinal: 1 }))]
    .filter(x => x.accountId === conta?.id || (cartao && x.accountId === cartao.id) || !x.accountId);
  const usados = new Set();
  const dias = (a, b) => Math.round(Math.abs(new Date(`${a}T12:00:00`) - new Date(`${b}T12:00:00`)) / 864e5);
  const quaseIgual = (a, b) => Math.abs(a - b) <= Math.max(200, Math.round(b * 0.02));
  // o mais parecido primeiro, em 3 rodadas pra uma entrada "quase igual" não roubar a igual: mesmo id do banco; valor
  // igual e a data mais perto; e (só entrada) valor quase igual
  const maisPerto = (l, data) => l.sort((a, b) => dias(a.date, data) - dias(b.date, data) || (a.accountId ? -1 : 1))[0];
  const achados = new Map();
  const rodada = (teste, extra = {}) => lido.itens.forEach((it0, n) => {
    if (achados.has(n)) return;
    const it = inverterSinal(it0);
    const gasto = it.valorCents < 0, valor = Math.abs(it.valorCents);
    const livres = daConta.filter(x => !usados.has(x.id) && teste(x, it, gasto, valor));
    const x = maisPerto(livres, it.data);
    if (x) { usados.add(x.id); achados.set(n, { ...x, ...extra }); }
  });
  // 2.5.7.3 (JF, 07/12: "o Inter eu uso muito o cartão de crédito"): fatura de cartão costuma trazer a compra com valor
  // positivo. No cartão, se a maioria vem positiva, positivo é compra e negativo é pagamento/estorno.
  const pos = lido.itens.filter(i => i.valorCents > 0).length;
  const inverter = ehCartao && !lido.cartao && pos > lido.itens.length - pos;
  function inverterSinal(it0) { return inverter ? { ...it0, valorCents: -it0.valorCents } : it0; }
  const tipoPerto = (x, it, gasto) => x.sinal === (gasto ? -1 : 1) && x.date && dias(x.date, it.data) <= 5;
  rodada((x, it) => !!it.idBanco && x.importId === it.idBanco, { mesmaOperacao: true });
  rodada((x, it, gasto, valor) => tipoPerto(x, it, gasto) && x.amountCents === valor);
  rodada((x, it, gasto, valor) => !gasto && tipoPerto(x, it, gasto) && quaseIgual(x.amountCents, valor));
  return lido.itens.map((it0, n) => {
    const it = inverterSinal(it0);
    const gasto = it.valorCents < 0;
    const valor = Math.abs(it.valorCents);
    const desc = lojaDaMaquininha(it.descricao).replace(/\s+/g, ' ').trim().slice(0, 120);
    const igual = achados.get(n) || null;
    // 2.5.7.3: "Pagamento BANCO INTER" saindo do C6 = fatura do cartão Inter (já contado nas compras do cartão)
    const faturaOutro = gasto && !ehCartao && /\b(pagamento|pagto|pgto|boleto)\b/i.test(desc) && accounts.some(a => a.tipo === 'cartao' && a.modalidade !== 'parcelado' && a.id !== cartao?.id && palavraDoBanco(a.bank, desc));
    const fatura = (PAGOU_FATURA.test(desc) && (ehCartao ? !gasto : gasto)) || faturaOutro;
    // Inter: o "ressarcimento" do débito automático da fatura é o troco da fatura, não entrada de verdade
    const voltaFatura = !gasto && /ressarc|estorno|devolu/i.test(desc) && /fatura|cart[aã]o|d[eé]bito autom/i.test(desc);
    // 2.5.6 (extratos do JF): rendimento não é entre contas ("Rendimento de Resgate"), e Pix pro próprio dono da conta é
    const rende = !gasto && /rendimento|\bjr\b|juros/i.test(desc);
    // 3.1.6.3 (pendência do Mercado Pago, 13/12: "Retirada com rendimento descontado"): tirar do Cofrinho Mercado Livre
    // antes do prazo desconta o rendimento que já tinha entrado. Não é gasto (nada foi comprado): vem desmarcado.
    const rendeDescontado = gasto && /rendimentos? (descontado|estornado|cancelado|perdido)|desconto (de|do) rendimento/i.test(desc);
    const praSiMesmo = mesmoDono(desc, lido.titular);
    const entreContas = !fatura && !rende && (MEU_ENTRE_CONTAS.test(desc) || praSiMesmo);
    const futuro = it.data > today;
    // 2.8.4.3 (JF, 08/12, PDF do Mercado Pago: "Reserva por gasto Cofrinho": "ele pode jogar isso pro cofrinho… você não
    // tinha cofrinho desse banco? Ele já cria, pra te facilitar a vida"): dinheiro indo pro cofrinho (ou voltando dele)
    // vira transferência entre a conta e o cofrinho do mesmo banco; o rendimento do cofrinho entra no cofrinho.
    const cofrinho = !ehCartao && !fatura && !futuro && !rendeDescontado && COFRINHO.test(desc)
      ? (rende ? 'rende' : gasto ? 'ida' : /resgat|retir|volt|saque|devol/i.test(desc) || !gasto ? 'volta' : null) : null;
    const jaTransf = cofrinho && cofrinho !== 'rende' && transferencias.some(t => t.importId && t.importId === (it.idBanco || `${it.data}|${it.valorCents}|${desc.toLowerCase()}`));
    let categoryId = null, sourceId = null;
    // 2.5.6.2 (JF, 07/12): a categoria sai do lugar (sem o "Pix enviado" em volta) e, se precisar, da hora. Não achou?
    // Vai pra Outros marcado como "sem categoria", e depois de importar eu pergunto um por um.
    let palpite = '';
    if (gasto) {
      const r = categoria(desc, { lugar: lugarDoLancamento(desc), hora: it.hora ?? null, valorCents: valor });
      categoryId = (typeof r === 'string' ? r : r?.id) || null;
      palpite = typeof r === 'object' && r?.por ? r.por : '';
    } else {
      // 2.5.7.1 (JF, 07/12: "a empresa que eu trabalho é o meu salário"): a fonte que a pessoa já usou pra esse nome vale
      // primeiro; depois as palavras (salário, rendimento, 13º)
      sourceId = fonte(desc, { lugar: lugarDoLancamento(desc) }) || (ENTRADA_FONTE.find(([re]) => re.test(desc)) || [null, 'outros'])[1];
    }
    if (categoryId && !categories.some(c => c.id === categoryId)) categoryId = null;
    const semCategoria = gasto && (!categoryId || categoryId === 'outros');
    if (gasto && !categoryId) categoryId = 'outros';
    // 2.8.4.2: o que parece já anotado vem desmarcado com o porquê (dia e valor de cada lado); marcar = anotar de novo
    const difData = igual && !igual.mesmaOperacao && igual.date !== it.data, difValor = igual && !igual.mesmaOperacao && igual.amountCents !== valor;
    const motivo = jaTransf ? 'já anotado' : cofrinho && cofrinho !== 'rende' ? '' : igual ? (difData || difValor ? `parece o que você já anotou: ${formatBRL(igual.amountCents)} em ${diaMes(igual.date)}${igual.accountId ? '' : ', sem conta'}. Marque só se for outro` : 'já anotado') : rendeDescontado ? 'rendimento descontado do cofrinho, não é gasto' : fatura ? 'pagamento da fatura' : voltaFatura ? 'volta do pagamento da fatura' : entreContas ? 'entre contas suas' : futuro ? 'data futura' : ehCartao && !gasto ? 'estorno ou crédito' : '';
    const proCartao = gasto && it.cartao === 'credito' && cartao;
    return { n, tipo: gasto ? 'gasto' : 'entrada', data: it.data, valorCents: valor, descricao: desc, categoryId, sourceId,
      contaId: proCartao ? cartao.id : conta?.id, ...(proCartao ? { destino: 'vai pro cartão' } : it.cartao === 'misto' && gasto ? { destino: 'saldo + cartão: confira' } : {}),
      ...(semCategoria ? { semCategoria: true } : {}), ...(palpite ? { palpite } : {}),
      idBanco: it.idBanco || `${it.data}|${it.valorCents}|${desc.toLowerCase()}`, marcado: !motivo, motivo,
      ...(cofrinho && !jaTransf ? { cofrinho, cofrinhoId: cofrinhoDoBanco(conta, accounts)?.id || null, destino: cofrinho === 'ida' ? 'vai pro cofrinho' : cofrinho === 'volta' ? 'volta do cofrinho' : 'rendeu no cofrinho' } : {}),
      nota: notaDoExtrato(desc),
      ...(igual && !igual.mesmaOperacao ? { jaAnotado: { id: igual.id, tipo: igual.sinal < 0 ? 'gasto' : 'entrada', date: igual.date, amountCents: igual.amountCents, semConta: !igual.accountId } } : {}) };
  });
}

const diaMes = iso => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

// 2.8.4.3: cofrinho, caixinha, porquinho e a "Reserva por gasto" do Mercado Pago (não o "Resgate" de CDB, que é outra coisa)
const COFRINHO = /cofrinho|caixinha|porquinho|reserva por gasto|\bcofre\b/i;

/** O cofrinho do mesmo banco da conta (tipo cofrinho, ou apelido de cofrinho). Null se não tiver. */
export function cofrinhoDoBanco(conta, accounts = []) {
  if (!conta || conta.tipo === 'cartao') return null;
  return accounts.find(a => a.id !== conta.id && a.tipo !== 'cartao' && !a.paraQuem && mesmoBanco(a.bank, conta.bank)
    && (a.subtipo === 'cofrinho' || /cofrinho|caixinha|porquinho|reserva/i.test(a.nickname || ''))) || null;
}

/**
 * 2.8.4.3 (JF, 08/12: "você pagou pra Fulano… ele coloca isso como descrição de pra onde foi o dinheiro, pra quem você
 * pagou"): a descrição do lançamento diz pra quem foi ou de quem veio, sem o jeitão do banco. Pura.
 */
export function notaDoExtrato(desc = '') {
  const d = String(desc).replace(/\s+/g, ' ').trim();
  const nome = t => t.replace(/\b(ltda|me|eireli|s\.?a\.?)\b\.?$/i, '').trim();
  let m;
  if ((m = d.match(/^pix (enviado|realizado|feito)( para| pra)?\s+(.+)$/i))) return `Pix pra ${nome(m[3])}`;
  if ((m = d.match(/^pix recebido( de)?\s+(.+)$/i))) return `Pix de ${nome(m[2])}`;
  if ((m = d.match(/^transfer[eê]ncia (enviada|realizada)( para| pra)?\s+(.+)$/i))) return `Transferência pra ${nome(m[3])}`;
  if ((m = d.match(/^transfer[eê]ncia recebida( de)?\s+(.+)$/i))) return `Transferência de ${nome(m[2])}`;
  if ((m = d.match(/^(pagamento|pagto|pgto|compra)( de| com| no| na| em)?( qr ?code)?\s+(.+)$/i)) && !/fatura/i.test(d)) return nome(m[4]);
  return d;
}

/**
 * 2.8.4.2 (JF, 08/12: "ele presume que eu só errei a data… e pergunta"): depois de importar, o que ficou de fora por já
 * estar anotado com OUTRA data ou sem conta vira uma proposta do C.A.O.S.: acertar a data pelo extrato e pôr na conta.
 * Devolve { texto, acao } ou null. Pura.
 */
export function propostaDosJaAnotados(linhas, conta) {
  const fora = linhas.filter(l => !l.marcado && l.jaAnotado);
  if (!fora.length) return null;
  const acertar = fora.filter(l => l.jaAnotado.date !== l.data || l.jaAnotado.semConta);
  const base = `Deixei de fora ${fora.length === 1 ? '1 lançamento que você já tinha anotado' : `${fora.length} lançamentos que você já tinha anotado`}, pra não contar duas vezes.`;
  if (!acertar.length) return { texto: `${base} Se algum era outro mesmo, importe de novo e marque ele na lista.`, acao: null };
  const lista = acertar.slice(0, 8).map(l => `• ${l.descricao || (l.tipo === 'gasto' ? 'Gasto' : 'Entrada')} ${formatBRL(l.valorCents)}: ${l.jaAnotado.date !== l.data ? `você anotou ${diaMes(l.jaAnotado.date)}, o banco diz ${diaMes(l.data)}` : 'estava sem conta'}`).join('\n');
  return {
    texto: `${base} ${acertar.length === 1 ? 'Nesse' : 'Nesses'}, acho que só a data (ou a conta) ficou diferente:\n${lista}\nQuer que eu acerte pelo extrato${acertar.some(l => l.jaAnotado.semConta) ? ` e ponha em ${conta?.bank || 'essa conta'}` : ''}? Se era outro lançamento mesmo, importe de novo e marque ele na lista.`,
    acao: { tipo: 'acertar_anotados', itens: acertar.slice(0, 8).map(l => ({ id: l.jaAnotado.id, tipo: l.jaAnotado.tipo, date: l.data, accountId: l.jaAnotado.semConta ? (l.contaId || conta?.id || null) : null })) },
  };
}

const movCofrinho = l => l.cofrinho === 'ida' || l.cofrinho === 'volta';

/** Totais do que está marcado: pra mostrar no botão ("Importar 38: R$ 2.100 de gastos e R$ 3.000 de entradas"). */
export function resumoImportacao(linhas) {
  const m = linhas.filter(l => l.marcado);
  return {
    n: m.length,
    // 2.8.4.3: o que vai ou volta do cofrinho não é gasto nem entrada (só muda de lugar)
    gastos: m.filter(l => l.tipo === 'gasto' && !movCofrinho(l)).reduce((s, l) => s + l.valorCents, 0),
    entradas: m.filter(l => l.tipo === 'entrada' && !movCofrinho(l)).reduce((s, l) => s + l.valorCents, 0),
    cofrinho: m.filter(movCofrinho).length,
    desmarcados: linhas.length - m.length,
  };
}
