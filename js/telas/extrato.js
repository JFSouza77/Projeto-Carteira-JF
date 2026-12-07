// 2.5.3 (JF, 04/12: "pode fazer isso, pra todos os bancos"): importar o extrato baixado do app do banco (OFX ou CSV).
// O arquivo é lido aqui no aparelho e não vai pra internet. A pessoa confere a lista e só o que ficar marcado é gravado.

import { $, esc, state, renderizar } from '../estado.js';
import { fontesDoEspaco, accountLabel, createExpense, createIncome, formatBRL, sugerirCategoria, toISODate, depoisDoSaldo } from '../engine.js';
import { lerExtrato, lerExtratoPdf, prepararImportacao, resumoImportacao, textoDoArquivo } from '../extrato.js';
import { linhasDoPdf } from '../pdf.js';
import { categoriaPeloNome } from '../caos/conversa.js';
import * as db from '../db.js';
import { toast } from '../app.js';
import { espacoAtual } from '../espaco.js';
import { renderContas } from './contas.js';

let alvo = null; // { conta, linhas }

/** Botão "Importar extrato" da conta/cartão: abre o seletor de arquivo. */
export function abrirImportar(contaId) {
  alvo = { conta: state.accounts.find(a => a.id === contaId), linhas: [] };
  if (!alvo.conta) return;
  const inp = $('#extrato-arquivo');
  inp.value = '';
  inp.click();
}

export async function arquivoEscolhido(ev) {
  const f = ev.target.files?.[0];
  if (!f || !alvo?.conta) return;
  try {
    if (f.size > 5 * 1024 * 1024) throw new Error('Arquivo grande demais (mais de 5 MB). Exporte um período menor, tipo um mês.');
    const bytes = await f.arrayBuffer();
    // 2.5.6 (JF, 07/12): PDF é lido aqui mesmo (js/pdf.js); se tiver senha (às vezes o CPF), a pessoa digita
    const ehPdf = /\.pdf$/i.test(f.name) || new TextDecoder().decode(new Uint8Array(bytes, 0, 5)) === '%PDF-';
    let lido;
    if (ehPdf) {
      toast('Lendo o PDF…');
      let senha;
      for (let tentativa = 0; ; tentativa++) {
        try { lido = lerExtratoPdf(await linhasDoPdf(bytes.slice(0), senha)); break; } catch (e) {
          if (!e.senha || tentativa >= 2) throw e;
          senha = prompt(`${e.message} Digite a senha do PDF (em muitos bancos é o CPF, só os números). Ela não sai do seu aparelho.`);
          if (!senha) throw new Error('Sem a senha não dá pra abrir esse PDF.');
        }
      }
    } else lido = lerExtrato(textoDoArquivo(bytes), f.name);
    const categoria = d => {
      const n = categoriaPeloNome(d, state.categories);
      if (n && n !== 'outros') return n;
      return sugerirCategoria(d, state.expenses)?.categoryId || null;
    };
    alvo.linhas = prepararImportacao(lido, alvo.conta, { expenses: state.expenses, incomes: state.incomes, categories: state.categories, categoria, today: toISODate() });
    alvo.formato = lido.formato;
    mostrarLista();
    $('#extrato-dialog').showModal();
  } catch (e) {
    toast(e.message || 'Não consegui ler esse arquivo.');
  }
}

const dia = iso => `${iso.slice(8)}/${iso.slice(5, 7)}`;

function mostrarLista() {
  const { conta, linhas } = alvo;
  const cats = state.categories.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  const lista = fontesDoEspaco(espacoAtual());
  for (const l of linhas) if (l.tipo === 'entrada' && !lista.some(s => s.id === l.sourceId)) l.sourceId = 'outros';
  const fontes = lista.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
  $('#extrato-titulo').textContent = `Extrato de ${accountLabel(conta)}`;
  const antes = conta.tipo !== 'cartao' && linhas.some(l => !depoisDoSaldo({ date: l.data, createdAt: Date.now() }, conta));
  $('#extrato-aviso').textContent = `Li ${linhas.length} ${linhas.length === 1 ? 'lançamento' : 'lançamentos'} (${alvo.formato}). Confira as categorias; o que vier desmarcado eu explico do lado.`
    + (antes ? ' Os de antes do saldo que você informou entram só na conta do mês: o saldo não muda por causa deles.' : '');
  $('#extrato-lista').innerHTML = linhas.map(l => `
    <li class="extrato-item${l.marcado ? '' : ' desmarcado'}">
      <label class="extrato-check"><input type="checkbox" data-ext-marca="${l.n}" ${l.marcado ? 'checked' : ''} aria-label="Importar ${esc(l.descricao)}"></label>
      <div class="extrato-info">
        <span class="extrato-desc">${esc(l.descricao)}</span>
        <small class="muted">${dia(l.data)}${l.motivo ? ` · <span class="tag outro">${esc(l.motivo)}</span>` : ''}</small>
        <select data-ext-cat="${l.n}" aria-label="Categoria">${l.tipo === 'gasto' ? cats : fontes}</select>
      </div>
      <span class="num extrato-valor ${l.tipo === 'gasto' ? 'bad' : 'ok'}">${l.tipo === 'gasto' ? '−' : '+'}${formatBRL(l.valorCents)}</span>
    </li>`).join('');
  for (const l of linhas) $(`[data-ext-cat="${l.n}"]`).value = l.tipo === 'gasto' ? l.categoryId : l.sourceId;
  atualizarBotao();
}

function atualizarBotao() {
  const r = resumoImportacao(alvo.linhas);
  $('#extrato-ok').textContent = r.n ? `Importar ${r.n}` : 'Nada marcado';
  $('#extrato-ok').disabled = !r.n;
  $('#extrato-total').textContent = r.n ? `${r.gastos ? `${formatBRL(r.gastos)} de gastos` : ''}${r.gastos && r.entradas ? ' e ' : ''}${r.entradas ? `${formatBRL(r.entradas)} de entradas` : ''}.` : '';
}

export function mexeuNaLista(ev) {
  const m = ev.target.closest('[data-ext-marca]');
  if (m) {
    const l = alvo.linhas[Number(m.dataset.extMarca)];
    l.marcado = m.checked;
    m.closest('.extrato-item').classList.toggle('desmarcado', !l.marcado);
    return atualizarBotao();
  }
  const c = ev.target.closest('[data-ext-cat]');
  if (c) {
    const l = alvo.linhas[Number(c.dataset.extCat)];
    if (l.tipo === 'gasto') l.categoryId = c.value; else l.sourceId = c.value;
  }
}

/** Confirmar: grava o que ficou marcado, cada um com o id do banco (assim, importar de novo não repete). */
export async function confirmarImportacao(ev) {
  if (ev.submitter?.value !== 'ok') return;
  ev.preventDefault();
  const { conta, linhas } = alvo;
  const ehCartao = conta.tipo === 'cartao';
  const gastos = [], entradas = [];
  for (const l of linhas.filter(x => x.marcado)) {
    if (l.tipo === 'gasto') {
      const forma = ehCartao ? 'credito' : /\bpix\b/i.test(l.descricao) ? 'pix' : 'debito';
      gastos.push({ ...createExpense({ amountCents: l.valorCents, categoryId: l.categoryId, note: l.descricao, date: l.data, accountId: conta.id, forma }, { categories: state.categories }), importId: l.idBanco });
    } else {
      entradas.push({ ...createIncome({ amountCents: l.valorCents, sourceId: l.sourceId, note: l.descricao, date: l.data, accountId: conta.id }), importId: l.idBanco });
    }
  }
  if (gastos.length) await db.putMany(db.STORES.expenses, gastos);
  if (entradas.length) await db.putMany(db.STORES.incomes, entradas);
  state.expenses.push(...gastos);
  state.incomes.push(...entradas);
  $('#extrato-dialog').close();
  renderContas(); renderizar();
  const r = resumoImportacao(linhas);
  toast(`Pronto! Importei ${r.n} de ${accountLabel(conta)}: ${[r.gastos ? `${formatBRL(r.gastos)} em gastos` : '', r.entradas ? `${formatBRL(r.entradas)} em entradas` : ''].filter(Boolean).join(' e ')}. Se uma categoria ficou errada, é só editar no Mês.`);
  alvo = null;
}
