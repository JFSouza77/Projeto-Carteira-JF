// 2.5.3 (JF, 04/12: "pode fazer, pra todos os bancos; uso C6, Mercado Pago, PicPay, Inter e Banestes"): importar o
// extrato que o app do banco deixa baixar (arquivo OFX ou CSV). Nada vai pra internet: o arquivo é lido aqui no aparelho.
// Funções puras: lê o texto, devolve a lista pra pessoa conferir. Quem grava é a UI, depois do Confirmar.

import { toISODate } from './engine.js';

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
  return { formato: 'CSV', cartao: cartaoNubank, itens };
}

/** OFX ou CSV, pelo conteúdo (não pelo nome do arquivo). PDF e planilha do Excel não dá: explica. */
export function lerExtrato(texto, nomeArquivo = '') {
  if (/\.pdf$/i.test(nomeArquivo) || String(texto).startsWith('%PDF')) throw new Error('PDF eu ainda não consigo ler. No app do banco, procure exportar em OFX (ou CSV, "planilha"), que eu leio na hora.');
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
const PAGOU_FATURA = /pagamento (de |da )?fatura|pagto fatura|pgto fatura|fatura (do )?cart|pagamento recebido|pag fat|pagamento efetuado/i;
const MEU_ENTRE_CONTAS = /transfer[eê]ncia entre contas|resgate|aplica[cç][aã]o|guardad|cofrinho|caixinha|porquinho|reserva/i;

/**
 * Monta a lista pra conferir: cada linha vira gasto ou entrada, com categoria sugerida, e já marca o que parece repetido
 * (mesmo valor na mesma conta, até 2 dias de diferença, ou o mesmo id do banco). Repetido, fatura paga e movimento entre
 * contas suas vêm desmarcados: a pessoa decide.
 */
export function prepararImportacao(lido, conta, { expenses = [], incomes = [], categories = [], categoria = () => null, today = toISODate() } = {}) {
  const ehCartao = conta?.tipo === 'cartao';
  const daConta = [...expenses.map(e => ({ ...e, sinal: -1 })), ...incomes.map(i => ({ ...i, sinal: 1 }))].filter(x => x.accountId === conta?.id);
  const usados = new Set();
  const perto = (a, b) => Math.abs(new Date(`${a}T12:00:00`) - new Date(`${b}T12:00:00`)) <= 2 * 864e5;
  return lido.itens.map((it, n) => {
    const gasto = it.valorCents < 0;
    const valor = Math.abs(it.valorCents);
    const desc = it.descricao.replace(/\s+/g, ' ').trim().slice(0, 120);
    const igual = daConta.find(x => !usados.has(x.id) && ((it.idBanco && x.importId === it.idBanco)
      || (x.sinal === (gasto ? -1 : 1) && x.amountCents === valor && perto(x.date, it.data))));
    if (igual) usados.add(igual.id);
    const fatura = PAGOU_FATURA.test(desc) && (ehCartao ? !gasto : gasto);
    const entreContas = !fatura && MEU_ENTRE_CONTAS.test(desc);
    const futuro = it.data > today;
    let categoryId = null, sourceId = null;
    if (gasto) categoryId = categoria(desc) || 'outros';
    else sourceId = (ENTRADA_FONTE.find(([re]) => re.test(desc)) || [null, 'outros'])[1];
    if (categoryId && !categories.some(c => c.id === categoryId)) categoryId = 'outros';
    const motivo = igual ? 'já anotado' : fatura ? 'pagamento da fatura' : entreContas ? 'entre contas suas' : futuro ? 'data futura' : ehCartao && !gasto ? 'estorno ou crédito' : '';
    return { n, tipo: gasto ? 'gasto' : 'entrada', data: it.data, valorCents: valor, descricao: desc, categoryId, sourceId,
      idBanco: it.idBanco || `${it.data}|${it.valorCents}|${desc.toLowerCase()}`, marcado: !motivo, motivo };
  });
}

/** Totais do que está marcado: pra mostrar no botão ("Importar 38: R$ 2.100 de gastos e R$ 3.000 de entradas"). */
export function resumoImportacao(linhas) {
  const m = linhas.filter(l => l.marcado);
  return {
    n: m.length,
    gastos: m.filter(l => l.tipo === 'gasto').reduce((s, l) => s + l.valorCents, 0),
    entradas: m.filter(l => l.tipo === 'entrada').reduce((s, l) => s + l.valorCents, 0),
    desmarcados: linhas.length - m.length,
  };
}
