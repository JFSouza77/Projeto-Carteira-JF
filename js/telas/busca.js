// Busca geral (3.0.9.1, JF, 17/12: "a busca geral no app, pode fazer"; ideia do C6 nas Pendências): a lupa do Início
// procura em tudo de uma vez (lançamentos de qualquer mês, contas, compromissos, planos e metas) e leva até o lugar.
// Só lê: quem procura é o motor (buscaGeral); aqui é só a janela e os toques.
import { $, esc, state } from '../estado.js';
import { buscaGeral, formatBRL, monthLabel } from '../engine.js';
import { editar } from './lancar.js';
import { abrirEditarConta } from './contas.js';
import { toast } from '../app.js';

const dataBR = d => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(2, 4)}` : '');
const GRUPOS = [
  ['lancamentos', 'Lançamentos'], ['contas', 'Contas'], ['compromissos', 'Compromissos'], ['planos', 'Planos'], ['metas', 'Metas'],
];

function linha(x) {
  const valor = x.valorCents ? `<strong class="num">${x.tipo === 'entrada' ? '+' : ''}${formatBRL(x.valorCents)}</strong>` : '';
  const sub = x.tipo === 'gasto' || x.tipo === 'entrada' ? `${esc(x.detalhe || '')} · ${dataBR(x.date)}`
    : x.tipo === 'plano' ? `Plano de ${esc(monthLabel(x.month))}` : esc(x.detalhe || '');
  return `<li><button type="button" class="bg-item" data-tipo="${x.tipo}" data-id="${esc(x.id)}" data-mes="${esc(x.month || '')}">
    <span class="bg-nome">${esc(x.nome || '(sem nome)')}${sub ? `<small>${sub}</small>` : ''}</span>${valor}</button></li>`;
}

export function renderBusca() {
  const q = $('#bg-campo').value;
  const r = buscaGeral(q, { ...state, metas: state.metas || [] });
  const el = $('#bg-lista');
  if (q.trim().length < 2) { el.innerHTML = '<p class="muted small">Digite um nome (Netflix, Nubank, aluguel), uma categoria ou um valor (45 ou 45,90).</p>'; return; }
  if (!r.total) { el.innerHTML = `<p class="muted small">Não achei nada com "${esc(q.trim())}".</p>`; return; }
  el.innerHTML = GRUPOS.filter(([k]) => r[k].length).map(([k, t]) => `<h3 class="bg-grupo">${t} <small>${r[k].length}${k === 'lancamentos' && r.mais ? `+${r.mais}` : ''}</small></h3><ul class="bg-ul">${r[k].map(linha).join('')}</ul>`).join('')
    + (r.mais ? `<p class="muted small">Mostrei os ${r.lancamentos.length} mais novos. Pra afinar, digite mais do nome ou o valor.</p>` : '');
}

export function abrirBusca() {
  $('#bg-campo').value = '';
  renderBusca();
  $('#busca-dialog').showModal();
  $('#bg-campo').focus();
}

async function irPara(b) {
  const { tipo, id, mes } = b.dataset;
  $('#busca-dialog').close();
  try {
    if (tipo === 'gasto' || tipo === 'entrada') return await editar(id, tipo);
    if (tipo === 'conta') { location.hash = 'contas'; return setTimeout(() => abrirEditarConta(id), 200); }
    if (tipo === 'plano' && mes) state.viewMonth = mes;
    location.hash = 'mes'; // compromissos, planos e metas moram em 📅 Mês
  } catch (e) { toast(e.message || 'Não deu pra abrir.'); }
}

export function ligarBusca() {
  let t = null;
  $('#abrir-busca').addEventListener('click', abrirBusca);
  $('#bg-campo').addEventListener('input', () => { clearTimeout(t); t = setTimeout(renderBusca, 150); });
  $('#bg-lista').addEventListener('click', e => { const b = e.target.closest('.bg-item'); if (b) irPara(b); });
}
