// 3.0.9.2 (JF, 17/12: "não lancei nada desde sábado… preciso exportar todos os meus saldos pra poder refazer o
// controle"): a conferência de todos os saldos numa janela só. Mostra o que o app calcula, deixa copiar a lista e
// pôr o saldo de verdade de cada banco; "Salvar" troca só os que mudaram (saldo novo a partir de agora, sem virar gasto
// nem entrada: os lançamentos anteriores já ficam dentro dele, como no "Atualizar saldo").
import { $, esc, state, centsToInput, renderizar } from '../estado.js';
import { listaDeSaldos, textoDosSaldos, formatMoeda, parseSignedAmount, toISODate } from '../engine.js';
import * as db from '../db.js';
import { toast } from '../app.js';
import { renderContas } from './contas.js';

function lista() { return listaDeSaldos({ ...state, transferencias: state.transferencias || [] }); }

export function abrirConferencia() {
  const l = lista();
  if (!l.length) return toast('Você ainda não tem conta cadastrada. Comece em 🏦 Contas → Adicionar banco.');
  $('#sd-lista').innerHTML = l.map(x => `<li><label><span class="sd-nome">${esc(x.nome)}<small class="muted">no app: ${esc(formatMoeda(x.saldoCents, x.moeda))}</small></span>
    <input type="text" inputmode="decimal" class="sd-valor" data-sd="${esc(x.id)}" value="${esc(centsToInput(x.saldoCents) || '0')}" aria-label="Saldo de verdade de ${esc(x.nome)}"></label></li>`).join('');
  $('#saldos-dialog').showModal();
}

async function copiar() {
  const txt = textoDosSaldos(lista(), toISODate());
  try {
    if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) await navigator.share({ title: 'Meus saldos', text: txt });
    else { await navigator.clipboard.writeText(txt); toast('Lista copiada. Cola onde quiser (WhatsApp, bloco de notas).'); }
  } catch { /* cancelou o compartilhar */ }
}

async function salvar() {
  const antes = new Map(lista().map(x => [x.id, x.saldoCents]));
  let mudou = 0;
  for (const inp of document.querySelectorAll('#sd-lista [data-sd]')) {
    const v = parseSignedAmount(inp.value);
    if (v == null) { inp.focus(); return toast('Tem um valor que eu não entendi. Confere e tenta de novo.'); }
    const id = inp.dataset.sd;
    if (v === antes.get(id)) continue;
    const a = state.accounts.find(x => x.id === id);
    if (!a) continue;
    const upd = { ...a, balanceCents: v, balanceAt: Date.now() };
    await db.put(db.STORES.accounts, upd);
    state.accounts = state.accounts.map(x => (x.id === id ? upd : x));
    mudou += 1;
  }
  $('#saldos-dialog').close();
  renderContas(); renderizar();
  toast(mudou ? `Pronto: ${mudou} ${mudou === 1 ? 'saldo atualizado' : 'saldos atualizados'}. Daqui pra frente é só ir anotando.` : 'Nada mudou: os saldos já batiam.');
}

export function ligarConferencia() {
  $('#conferir-saldos')?.addEventListener('click', abrirConferencia);
  $('#sd-copiar')?.addEventListener('click', copiar);
  $('#sd-salvar')?.addEventListener('click', () => salvar().catch(e => toast(e.message)));
}
