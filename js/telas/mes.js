// Tela do Mês (16/11, corte do app.js): planejamento, compromissos, planos e metas. Mudou só de arquivo.

import { confirmar, perguntar } from '../pergunta.js';
import { $, cap, catById, dados, esc, srcById, state, renderizar } from '../estado.js';
import { SUGESTOES, conversar } from '../caos/index.js';
import { TIPOS_COMPROMISSO, accountLabel, analisarPlanejamento, createCompromisso, createMeta, createPlano, formatBRL, guardarNaMeta, lerMesAlvo, monthKey, monthLabel, parseAmount, progressoMeta, retrospectivaDoMes, MOTIVOS_GASTO, olhoNoFuturo, planosParaAdiar, faturaDoCartao, comReforco, shiftMonth, simularCompra, situacaoCompromissos, somarDiasISO, sugerirCategoria, summarizeMonth, toISODate, linhasPorFamilia } from '../engine.js';
import { addMsg, renderChat } from './chat.js';
import * as db from '../db.js';
import { opcoesDeConta } from './contas.js';
import { textoMeta } from '../caos/conversa.js';
import { caosDiz, ic, icCat, narrate, toast } from '../app.js';
import { registrarGasto, renderLancar } from './lancar.js';

export function iniciarMeta(nome = null, { jaFalou = false } = {}) {
  state.metaFlow = { passo: nome ? 'quanto' : 'pra_que', dados: { nome } };
  if (location.hash.slice(1) !== 'conversa') location.hash = 'conversa';
  if (nome) caosDiz('meta_quanto', { meta: nome }, ['Cancelar']);
  else if (!jaFalou) caosDiz('meta_pra_que', {}, ['Reserva de emergência', 'Uma viagem', 'Um show', 'Cancelar']);
  else {
    const ult = [...state.chat].reverse().find(m => m.de === 'caos');
    if (ult) { ult.sugestoes = ['Reserva de emergência', 'Uma viagem', 'Um show', 'Cancelar']; renderChat(); }
  }
}

export async function metaResposta(t) {
  const f = state.metaFlow;
  const d = f.dados;
  addMsg({ de: 'eu', texto: t });
  if (/^(cancela|cancelar|deixa|esquece|depois)/i.test(t)) {
    state.metaFlow = null;
    addMsg({ de: 'caos', texto: 'Sem problema, deixei pra lá. Quando quiser, é só falar "quero montar uma meta".', sugestoes: SUGESTOES.slice(0, 5) });
    return;
  }
  if (f.passo === 'pra_que') {
    d.nome = t.replace(/^(pra|para)\s+(um|uma|o|a)?\s*/i, '').trim().slice(0, 60);
    d.nome = d.nome ? d.nome[0].toUpperCase() + d.nome.slice(1) : 'Minha meta';
    f.passo = 'quanto';
    caosDiz('meta_quanto', { meta: d.nome }, ['Cancelar']);
  } else if (f.passo === 'quanto') {
    const v = parseAmount(t.replace(/[a-z]/gi, ' '));
    if (!v) return addMsg({ de: 'caos', texto: 'Não peguei o valor. Manda só o número, tipo 600 ou 1.500,00.', sugestoes: ['Cancelar'] });
    d.alvoCents = v;
    f.passo = 'tem';
    caosDiz('meta_tem', {}, ['0', 'Cancelar']);
  } else if (f.passo === 'tem') {
    const v = /^\s*(0|zero|nada|nenhum)/i.test(t) ? 0 : parseAmount(t.replace(/[a-z]/gi, ' '));
    if (v == null) return addMsg({ de: 'caos', texto: 'Manda só o número que já tem guardado (ou 0).', sugestoes: ['0', 'Cancelar'] });
    d.guardadoCents = Math.min(v, d.alvoCents);
    f.passo = 'ate';
    caosDiz('meta_ate', {}, ['Em 6 meses', 'Fim do ano', 'Em 1 ano', 'Sem prazo']);
  } else if (f.passo === 'ate') {
    const semPrazo = /sem prazo|nao sei|não sei|tanto faz/i.test(t);
    const ate = semPrazo ? null : lerMesAlvo(t, toISODate());
    if (!ate && !semPrazo) return addMsg({ de: 'caos', texto: 'Não entendi o prazo. Pode ser "dezembro", "em 6 meses", "04/2027" ou "sem prazo".', sugestoes: ['Em 6 meses', 'Fim do ano', 'Sem prazo'] });
    state.metaFlow = null;
    try {
      const meta = createMeta({ nome: d.nome, alvoCents: d.alvoCents, guardadoCents: d.guardadoCents, ate });
      const p = progressoMeta(meta, toISODate());
      addMsg({ de: 'caos', texto: `Montei assim: ${textoMeta(p)} Posso salvar essa meta?`, acao: { tipo: 'criar_meta', meta } });
    } catch (e) {
      addMsg({ de: 'caos', texto: `Não consegui montar: ${e.message}`, sugestoes: ['Quero montar uma meta'] });
    }
  }
}

export async function salvarMetas(lista) {
  state.metas = lista;
  await db.setMeta('metas', lista);
  renderMetas();
}

// Anel de progresso das metas (V2 do AI Studio, 13/11): SVG simples, sem D3. Enche do valor anterior pro novo.
export const ANEL_R = 26, ANEL_C = 2 * Math.PI * ANEL_R;

export const pctAnteriorMeta = new Map();

export const anelMeta = (pct, batida, pctInicio) => `
  <svg class="anel${batida ? ' batida' : ''}" viewBox="0 0 64 64" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${pct}% da meta">
    <circle class="anel-fundo" cx="32" cy="32" r="${ANEL_R}"/>
    <circle class="anel-valor" cx="32" cy="32" r="${ANEL_R}" stroke-dasharray="${ANEL_C.toFixed(2)}" stroke-dashoffset="${(ANEL_C * (1 - pctInicio / 100)).toFixed(2)}" data-alvo="${(ANEL_C * (1 - pct / 100)).toFixed(2)}"/>
    <text x="32" y="32" class="anel-txt">${pct}%</text>
  </svg>`;

export function renderMetas() {
  const el = $('#meta-list');
  if (!el) return;
  const hoje = toISODate();
  const nM = state.metas.length;
  if ($('#res-metas')) $('#res-metas').textContent = nM ? `${nM} ${nM === 1 ? 'meta' : 'metas'}` : 'juntar dinheiro';
  el.innerHTML = state.metas.map(m => {
    const p = progressoMeta(m, hoje);
    const antes = pctAnteriorMeta.has(m.id) ? pctAnteriorMeta.get(m.id) : p.pct;
    pctAnteriorMeta.set(m.id, p.pct);
    return `<li class="meta-item">
      ${anelMeta(p.pct, p.batida, antes)}
      <div class="meta-corpo">
        <strong>${ic(p.batida ? 'i-trofeu' : 'i-meta')} ${esc(m.nome)}</strong>
        <small class="muted">${esc(p.batida ? `Meta batida! ${formatBRL(m.alvoCents)} guardados. 🎉` : textoMeta(p))}</small>
        <div class="account-actions">
          ${p.batida ? '' : `<button class="ghost" data-meta-guardar="${esc(m.id)}">＋ Guardar</button>`}
          <button class="ghost" data-meta-del="${esc(m.id)}">Remover</button>
        </div>
      </div>
    </li>`;
  }).join('') || '<li class="muted small">Nenhuma meta ainda. Monta uma com o C.A.O.S.!</li>';
  // dois quadros depois, o anel anda do valor anterior pro novo (a transição do CSS faz o resto)
  requestAnimationFrame(() => requestAnimationFrame(() => {
    for (const c of el.querySelectorAll('.anel-valor')) c.setAttribute('stroke-dashoffset', c.dataset.alvo);
  }));
}

export async function guardarEmMeta(id, valorCents) {
  const m = state.metas.find(x => x.id === id);
  if (!m) return;
  const { meta, batidaAgora } = guardarNaMeta(m, valorCents);
  await salvarMetas(state.metas.map(x => (x.id === id ? meta : x)));
  const p = progressoMeta(meta, toISODate());
  if (batidaAgora) {
    caosDiz('meta_batida', { meta: meta.nome, nome: state.perfil?.apelido || 'você' }, ['Quero montar uma meta']);
    $('#caos-line').textContent = `Meta ${meta.nome} batida! 🎉`;
  } else {
    caosDiz('meta_guardou', { meta: meta.nome, valor: formatBRL(valorCents), pct: p.pct, resta: formatBRL(p.faltaCents) });
  }
}

export const nomeMes = k => cap(monthLabel(k));

export function prepararFormCompromisso() {
  $('#comp-tipo').innerHTML = Object.entries(TIPOS_COMPROMISSO).map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('');
  const hoje = monthKey(toISODate());
  $('#comp-inicio').innerHTML = [0, 1, 2, 3].map(i => {
    const k = shiftMonth(hoje, i);
    return `<option value="${k}">${i === 0 ? 'este mês' : i === 1 ? 'mês que vem' : nomeMes(k)}</option>`;
  }).join('');
  $('#comp-cat').innerHTML = state.categories.map(c => `<option value="${esc(c.id)}" ${c.id === 'contas' ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  $('#comp-conta-field').hidden = !state.accounts.length;
  $('#comp-conta').innerHTML = opcoesDeConta();
  $('#comp-semana').value = String(new Date().getDay());
  ajustarRepeticao();
}

// 3.0.4 (JF, 16/12): "toda semana" e "a cada 15 dias" trocam o dia do mês e a "próxima vez" pelo dia da semana
export function ajustarRepeticao() {
  const semanal = $('#comp-cada').value.startsWith('s');
  $('#comp-semana-field').hidden = !semanal;
  $('#comp-dia-field').hidden = semanal;
  $('#comp-inicio-field').hidden = semanal;
}

// 3.0.4: a primeira vez é o próximo dia da semana escolhido (hoje, se for hoje)
function proximoDiaDaSemana(dow) {
  const hoje = toISODate();
  const delta = (dow - new Date(`${hoje}T12:00:00`).getDay() + 7) % 7;
  return somarDiasISO(hoje, delta);
}
const DIAS_DA_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export function textoStatus(c) {
  if (!c.noMes) return `próxima vez: ${nomeMes(c.proximaVez).toLowerCase()}`;
  // 2.8.6: conta de outra pessoa (ou mês marcado "já tinha pago") não tem lançamento: sem o "(R$ 0,00)"
  if (c.status === 'pago') return c.pagaQuem ? `pago este mês (por ${c.pagaQuem})` : c.pagoCents > 0 ? `pago este mês (${formatBRL(c.pagoCents)})` : 'pago este mês';
  // 3.0.4: semanal diz a próxima vez e quanto ainda falta no mês inteiro
  if (c.cadaSemanas) {
    const resto = c.restoMesCents > c.faltaCents ? ` · no mês faltam ${formatBRL(c.restoMesCents)}` : '';
    if (c.status === 'atrasado') return `venceu dia ${c.diaNoMes}: ${formatBRL(c.faltaCents)} atrasados${resto}`;
    return `${c.diasParaVencer === 0 ? 'vence hoje' : c.diasParaVencer === 1 ? 'vence amanhã' : `próxima: dia ${c.diaNoMes}`}${resto}`;
  }
  const parcial = c.parcial ? ` · pagou ${formatBRL(c.pagoCents)}, falta ${formatBRL(c.faltaCents)}` : '';
  // 2.6.5 (JF, 07/12): parcela do mês passado sem pagar: diz quando venceu e lembra dos juros
  if (c.anterior) return `venceu ${c.vencimento.slice(8, 10)}/${c.vencimento.slice(5, 7)}, há ${-c.diasParaVencer} ${-c.diasParaVencer === 1 ? 'dia' : 'dias'}: atraso gera juros e multa${parcial}`;
  if (c.status === 'atrasado') return `venceu dia ${c.diaNoMes}${parcial}`;
  if (c.parcial) return `${c.diaNoMes ? `vence dia ${c.diaNoMes}` : 'é deste mês'}${parcial}`;
  if (c.status === 'pendente') return 'é deste mês';
  return c.diasParaVencer === 0 ? 'vence hoje' : c.diasParaVencer === 1 ? 'vence amanhã' : `vence dia ${c.diaNoMes} (em ${c.diasParaVencer} dias)`;
}

export function renderMes() {
  renderMetas();
  renderRetrospectiva(); // 2.9.3
  renderFuturo(); // 2.9.5
  prepararSimCartao(); // 2.9.4
  const hoje = toISODate();
  const a = analisarPlanejamento(dados(), hoje);
  $('#mes-titulo').textContent = `Planejamento · ${nomeMes(a.month)}`;
  const el = $('#plan-sobra');
  if (a.sobraCents == null) {
    // sem entrada nem orçamento: frase no lugar do "—" gigante (revisão do Code, 12/11)
    el.textContent = 'Lance sua entrada pra eu calcular';
    el.className = 'big vazio';
  } else {
    el.textContent = formatBRL(a.sobraCents);
    el.className = `big ${a.sobraCents < 0 ? 'bad' : 'ok'}`;
  }
  // 2.3.2.2 (JF): o cartão ganha um tom pelo resultado (verde sobrando, vermelho faltando)
  $('#plan-resumo').classList.toggle('pos', a.sobraCents != null && a.sobraCents >= 0);
  $('#plan-resumo').classList.toggle('neg', a.sobraCents != null && a.sobraCents < 0);
  // 15/11 (Anne): cada linha abre e mostra o que tem dentro (entradas do mês, onde gastou, o que falta pagar, os planos)
  const dm = iso => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
  const det = (itens, vazio) => itens.length
    ? `<ul class="plan-det">${itens.map(([k, v]) => `<li><span>${k}</span><span class="num">${esc(v)}</span></li>`).join('')}</ul>`
    : `<p class="muted small plan-det-vazio">${esc(vazio)}</p>`;
  const entradasMes = state.incomes.filter(i => monthKey(i.date) === a.month).sort((x, y) => y.date.localeCompare(x.date));
  const contaNome = id => { const c = state.accounts.find(x => x.id === id); return c ? accountLabel(c) : ''; };
  const itensEntrada = entradasMes.map(i => [`${dm(i.date)} · ${esc(srcById(i.sourceId)?.name || 'Entrada')}${i.note ? ` <small>${esc(i.note)}</small>` : ''}${i.accountId ? ` <small>${esc(contaNome(i.accountId))}</small>` : ''}`, formatBRL(i.amountCents)]);
  const porCat = summarizeMonth(state.expenses, state.categories, a.month).rows.filter(r => r.spentCents > 0).sort((x, y) => y.spentCents - x.spentCents);
  // 2.8.8 (JF, 10/12: "entra a categoria assinaturas, e dentro tem streaming, games…"): a família aparece numa linha só,
  // com as de dentro logo embaixo
  const itensGasto = linhasPorFamilia(porCat).flatMap(r => (r.grupo
    ? [[`${ic(`g-${r.grupo}`)} ${esc(r.name)}`, formatBRL(r.spentCents)], ...r.filhos.map(f => [`<span class="sub-cat">${icCat(catById(f.id))} ${esc(f.name)}</span>`, formatBRL(f.spentCents)])]
    : [[`${icCat(catById(r.id))} ${esc(r.name)}`, formatBRL(r.spentCents)]]));
  const itensComp = a.compromissos.filter(c => c.status !== 'pago' && !c.pagaQuem).map(c => [`${esc(c.nome)} <small>${esc(textoStatus(c))}</small>`, formatBRL(c.faltaCents)]);
  const itensPlanos = a.planos.filter(p => !p.feito).map(p => [esc(p.nome), formatBRL(p.valorCents)]);
  const linhas = [
    [a.baseTipo === 'orcamento' ? 'Orçamento do mês' : 'Entradas do mês', a.baseTipo ? formatBRL(a.baseCents) : 'nenhuma ainda', 'entrada',
      a.baseTipo === 'orcamento' && !entradasMes.length ? '<p class="muted small plan-det-vazio">Sem entrada lançada este mês: a conta usa a soma dos orçamentos.</p>' : det(itensEntrada, 'Nenhuma entrada este mês. Use o botão Lançar quando receber.')],
    ['Já saiu', `− ${formatBRL(a.gastosCents)}`, 'saiu', det(itensGasto, 'Nenhum gasto este mês.')],
    ['Compromissos a pagar', `− ${formatBRL(a.compPendentesCents)}`, 'comp', det(itensComp, 'Nada pendente este mês.')],
    ['Planos a fazer', `− ${formatBRL(a.planosPendentesCents)}`, 'planos', det(itensPlanos, 'Nenhum plano pendente.')],
  ];
  const abertas = new Set([...document.querySelectorAll('#plan-linhas details[open]')].map(d => d.dataset.linha));
  $('#plan-linhas').innerHTML = linhas.map(([k, v, id, corpo]) => `<li><details class="plan-linha" data-linha="${id}" ${abertas.has(id) ? 'open' : ''}><summary><span>${esc(k)}</span><span class="num">${esc(v)}</span></summary>${corpo}</details></li>`).join('');
  // a análise do C.A.O.S. (só leitura: não muda a memória dele)
  const { fala } = conversar('cabe no mês?', dados(), { mood: state.settings.mood, memory: state.caosMemory, perfil: state.perfil });
  $('#plan-caos').textContent = fala.texto;

  const sit = situacaoCompromissos(state.compromissos, state.expenses, hoje);
  $('#comp-list').innerHTML = sit.length ? sit.map(c => {
    const cat = catById(c.categoryId);
    const rep = c.cadaSemanas ? `${c.cadaSemanas === 1 ? 'toda' : 'a cada 15 dias,'} ${DIAS_DA_SEMANA[new Date(`${c.inicioData}T12:00:00`).getDay()]}` // 3.0.4
      : c.cadaMeses === 1 ? 'todo mês' : c.cadaMeses === 12 ? 'todo ano' : `a cada ${c.cadaMeses} meses`;
    return `
    <li class="${c.status}">
      <span class="comp-info"><span>${icCat(cat)} ${esc(c.nome)}</span>
        <small>${esc(TIPOS_COMPROMISSO[c.tipo])} · ${rep}${c.dia ? ` · dia ${c.dia}` : ''}${c.pagaQuem ? ` · quem paga: ${esc(c.pagaQuem)}` : ''} · ${esc(textoStatus(c))}</small></span>
      <span class="num">${formatBRL(c.valorCents)}</span>
      <span class="comp-acoes">
        ${c.noMes && c.status !== 'pago' && !c.pagaQuem ? `<button class="lancar" data-comp-lancar="${esc(c.id)}">Paguei · lançar</button>` : ''}
        ${c.noMes && c.status !== 'pago' && c.pagaQuem && !c.anterior ? `<button class="lancar" data-comp-quitado="${esc(c.id)}" data-mes="${esc(hoje.slice(0, 7))}">Já foi pago</button>` : ''}
        ${c.anterior ? `<button data-comp-quitado="${esc(c.id)}" data-mes="${esc(c.mesAnterior)}">Já tinha pago</button>` : `<button data-comp-del="${esc(c.id)}">Remover</button>`}
      </span>
    </li>`;
  }).join('') : '<li class="muted">Nenhum compromisso ainda. Adicione contas fixas, faturas e assinaturas.</li>';

  const aPagar = sit.filter(c => c.noMes && c.status !== 'pago' && !c.pagaQuem); // 2.8.6: o que outra pessoa paga não conta aqui
  $('#res-comp').textContent = sit.length ? (aPagar.length ? `${aPagar.length} a pagar · ${formatBRL(aPagar.reduce((t, c) => t + c.valorCents, 0))}` : 'tudo pago') : 'contas fixas';
  const pend = a.planos.filter(p => !p.feito);
  $('#res-planos').textContent = a.planos.length ? `${pend.length} a fazer` : 'o que vai comprar';
  $('#plan-list').innerHTML = a.planos.length ? a.planos.map(p => `
    <li class="${p.feito ? 'feito' : ''}">
      <label class="plan-info"><input type="checkbox" data-plan-feito="${esc(p.id)}" ${p.feito ? 'checked' : ''}><span>${esc(p.nome)}</span></label>
      <span class="num">${formatBRL(p.valorCents)} <button class="icon-btn del" data-plan-del="${esc(p.id)}" aria-label="Remover plano">×</button></span>
    </li>`).join('') : '<li class="muted">Nada planejado ainda. O que você quer comprar ou gastar este mês?</li>';
}

export function onSimular(ev) {
  ev.preventDefault();
  const out = $('#sim-resultado');
  const valor = parseAmount($('#sim-valor').value);
  if (!valor) { out.hidden = false; out.className = 'sim-resultado'; out.textContent = 'Digite o valor da compra.'; return; }
  const a = analisarPlanejamento(dados(), toISODate());
  const r = simularCompra({ valorCents: valor, parcelas: Number($('#sim-parcelas').value) }, a);
  const resto = r.parcelas > 1 ? (r.parcelas === 2 ? ` Depois ainda vem 1 parcela de ${formatBRL(r.parcelaCents)} no mês que vem.` : ` Depois ainda vêm ${r.parcelas - 1} parcelas de ${formatBRL(r.parcelaCents)} nos próximos meses.`) : ''; // 2.9.4: "1 parcelas" virou "1 parcela"
  const textos = {
    sem_base: 'Lance sua entrada do mês (ou um orçamento) pra eu comparar com a sobra.',
    folga: `Cabe com folga. A sobra prevista vai de ${formatBRL(a.sobraCents)} pra ${formatBRL(r.sobraDepoisCents)}.${resto}`,
    aperta: `Cabe, mas aperta: a sobra prevista fica em ${formatBRL(r.sobraDepoisCents)}. Qualquer imprevisto passa do limite.${resto}`,
    nao_cabe: `Não cabe este mês: falta ${formatBRL(r.faltaCents)}.${r.parcelasQueCabem ? ` Em ${r.parcelasQueCabem} vezes a parcela caberia, mas pense se vale prender os próximos meses.` : ' Que tal esperar o mês que vem?'}`,
  };
  // 2.9.4 (repaginada, fase 2): não cabe ou aperta → quais planos do mês, adiados, abrem o espaço
  let extra = '';
  if (r.situacao === 'nao_cabe' || r.situacao === 'aperta') {
    const precisa = r.situacao === 'nao_cabe' ? r.faltaCents : Math.max(1, Math.round((a.baseCents || 0) * 0.1) - r.sobraDepoisCents);
    const ad = planosParaAdiar(a.planos, precisa);
    if (ad) extra += ` Se deixar ${ad.planos.map(p => `"${p.nome}" (${formatBRL(p.valorCents)})`).join(' e ')} pro mês que vem, ${r.situacao === 'nao_cabe' ? 'cabe' : 'fica com folga'}.`;
  }
  // e o limite do cartão escolhido, antes e depois (o banco prende o valor todo da compra parcelada)
  const cartao = state.accounts.find(c => c.id === $('#sim-cartao').value);
  if (cartao) {
    const f = faturaDoCartao(comReforco(cartao, state.accounts, state.expenses, state.incomes, state.transferencias), state.expenses, toISODate());
    const depois = f.disponivelCents - valor;
    extra += depois >= 0
      ? ` No ${accountLabel(cartao)}, o limite livre vai de ${formatBRL(f.disponivelCents)} pra ${formatBRL(depois)}.`
      : ` No ${accountLabel(cartao)} não passa: o limite livre é ${formatBRL(f.disponivelCents)}, faltam ${formatBRL(-depois)}.`;
  }
  out.hidden = false;
  out.className = `sim-resultado ${r.situacao}`;
  out.textContent = textos[r.situacao] + extra;
}

// 2.9.4: a lista de cartões do simulador (some quando não há cartão)
export function prepararSimCartao() {
  const cartoes = state.accounts.filter(c => c.tipo === 'cartao');
  $('#sim-cartao-field').hidden = !cartoes.length;
  const atual = $('#sim-cartao').value;
  $('#sim-cartao').innerHTML = '<option value="">Não quero ver o limite</option>' + cartoes.map(c => `<option value="${esc(c.id)}">${esc(accountLabel(c))}</option>`).join('');
  if (cartoes.some(c => c.id === atual)) $('#sim-cartao').value = atual;
}

export async function onAddCompromisso(ev) {
  ev.preventDefault();
  const err = $('#comp-error');
  err.hidden = true;
  try {
    const valor = $('#comp-valor').value.trim() ? parseAmount($('#comp-valor').value) : 0;
    if (valor == null) throw new Error('Valor inválido.');
    const cada = $('#comp-cada').value;
    const semanal = cada.startsWith('s') // 3.0.4
      ? { cadaSemanas: Number(cada.slice(1)), inicioData: proximoDiaDaSemana(Number($('#comp-semana').value)) }
      : { dia: $('#comp-dia').value || null, cadaMeses: Number(cada), inicioMes: $('#comp-inicio').value };
    const c = createCompromisso({
      nome: $('#comp-nome').value, valorCents: valor, tipo: $('#comp-tipo').value, categoryId: $('#comp-cat').value,
      ...semanal, accountId: $('#comp-conta').value || null,
    }, { categories: state.categories });
    await db.put(db.STORES.compromissos, c);
    state.compromissos.push(c);
    $('#comp-form').reset();
    prepararFormCompromisso();
    renderMes();
    renderizar();
    toast(`Pronto, anotei: ${c.nome}. Eu lembro quando chegar a hora.`);
  } catch (e) {
    err.textContent = e.message;
    err.hidden = false;
  }
}

export async function lancarCompromisso(id) {
  const c = state.compromissos.find(x => x.id === id);
  if (!c) return;
  const sit = situacaoCompromissos([c], state.expenses, toISODate())[0];
  let valor = sit?.faltaCents || c.valorCents;
  // 2.6.7 (JF, 07/12: "todo gasto tem que saber de onde saiu"): sem a conta do compromisso, abre o Lançar já preenchido
  // (valor, categoria, descrição) pra pessoa escolher como pagou e de qual banco; o gasto fica ligado ao compromisso
  if (!c.accountId && state.accounts.length) {
    state.kind = 'gasto';
    state.selectedCategory = c.categoryId;
    state.compromissoPendente = c.id;
    $('#amount').value = (valor / 100).toFixed(2).replace('.', ',');
    $('#note').value = c.nome;
    location.hash = 'lancar';
    renderLancar();
    toast(`${c.nome}: escolha como pagou e de onde saiu, e toca em Adicionar.`);
    return;
  }
  const r = await perguntar('Confira o valor e toca em Lançar.', (valor / 100).toFixed(2).replace('.', ','), { tipo: 'valor', titulo: c.nome, ok: 'Lançar' }); // 3.0.5
  if (r == null) return;
  valor = parseAmount(r);
  if (!valor) return toast('Valor inválido.');
  const events = await registrarGasto({ amountCents: valor, categoryId: c.categoryId, note: c.nome, date: toISODate(), accountId: c.accountId, compromissoId: c.id });
  const fala = narrate(events, { ignoreCooldown: true });
  renderMes();
  toast(fala ? fala.texto : `${c.nome} lançado.`);
}

// 2.6.8 (JF, 07/12: toda conta atrasada tem aviso): se a pessoa pagou aquele mês por fora e não anotou, marca o mês
// como pago sem lançar gasto nenhum (não inventa saída de dinheiro), e o aviso some
export async function jaTinhaPago(id, mes) {
  const c = state.compromissos.find(x => x.id === id);
  if (!c || !mes || !await confirmar(`Marcar ${c.nome} de ${nomeMes(mes).toLowerCase()} como pago? Não lanço gasto nenhum, só tiro o aviso.`)) return;
  const novo = { ...c, quitados: [...new Set([...(c.quitados || []), mes])] };
  await db.put(db.STORES.compromissos, novo);
  state.compromissos = state.compromissos.map(x => (x.id === id ? novo : x));
  renderMes();
  renderizar();
}

export async function removerCompromisso(id) {
  const c = state.compromissos.find(x => x.id === id);
  if (!c || !await confirmar(`Remover o compromisso ${c.nome}? Os lançamentos já feitos continuam.`, { perigo: true, sim: 'Remover' })) return;
  await db.remove(db.STORES.compromissos, id);
  state.compromissos = state.compromissos.filter(x => x.id !== id);
  renderMes();
  renderizar();
}

export async function onAddPlano(ev) {
  ev.preventDefault();
  const err = $('#plan-error');
  err.hidden = true;
  try {
    const nome = $('#plan-nome').value;
    const sug = sugerirCategoria(nome, state.expenses);
    const p = createPlano({ nome, valorCents: parseAmount($('#plan-valor').value) || 0, categoryId: sug?.categoryId || 'outros' });
    await db.put(db.STORES.planos, p);
    state.planos.push(p);
    $('#plan-nome').value = '';
    $('#plan-valor').value = '';
    renderMes();
  } catch (e) {
    err.textContent = e.message;
    err.hidden = false;
  }
}

export async function marcarPlano(id, feito) {
  const p = state.planos.find(x => x.id === id);
  if (!p) return;
  if (feito) {
    // Cancelou? Nada muda: o plano continua pendente e nenhum gasto é gravado (revisão 06/11).
    if (!await confirmar(`Lançar ${formatBRL(p.valorCents)} de ${p.nome} como gasto agora?`)) { renderMes(); return; }
    try {
      const events = await registrarGasto({ amountCents: p.valorCents, categoryId: p.categoryId, note: p.nome, date: toISODate() });
      narrate(events);
    } catch (e) {
      toast(e.message || 'Não deu pra lançar. O plano continua pendente.');
      renderMes();
      return;
    }
  }
  const upd = { ...p, feito };
  await db.put(db.STORES.planos, upd);
  state.planos = state.planos.map(x => (x.id === id ? upd : x));
  renderMes();
}

export async function removerPlano(id) {
  const p = state.planos.find(x => x.id === id);
  if (!p || !await confirmar(`Remover o plano ${p.nome}?`, { perigo: true, sim: 'Remover' })) return;
  await db.remove(db.STORES.planos, id);
  state.planos = state.planos.filter(x => x.id !== id);
  renderMes();
}

// 2.9.3 (repaginada do AI Studio, fase 3: "Retrospectiva do mês"): o mês passado em números. Só aparece com gasto ou
// entrada no mês passado; o C.A.O.S. não entra aqui (é só conta, sem fala nova)
function renderRetrospectiva() {
  const mes = shiftMonth(monthKey(toISODate()), -1);
  const r = retrospectivaDoMes({ expenses: state.expenses, incomes: state.incomes, categories: state.categories }, mes);
  $('#retro-card').hidden = !r;
  if (!r) return;
  const nome = nomeMes(mes).split(' ')[0].toLowerCase();
  const dm = iso => `${Number(iso.slice(8, 10))}/${iso.slice(5, 7)}`;
  $('#retro-tit').textContent = `Retrospectiva de ${nome}`;
  $('#res-retro').textContent = `${r.lancamentos} ${r.lancamentos === 1 ? 'gasto' : 'gastos'} · ${formatBRL(r.gastoCents)}`;
  const varTxt = r.variacaoPct == null ? 'sem mês anterior pra comparar'
    : r.variacaoPct === 0 ? 'igual ao mês anterior' : `${Math.abs(r.variacaoPct)}% ${r.variacaoPct > 0 ? 'a mais' : 'a menos'} que o mês anterior`;
  const itens = [
    [formatBRL(r.gastoCents), `gastou · ${varTxt}`, r.variacaoPct > 0 ? 'bad' : r.variacaoPct < 0 ? 'ok' : ''],
    r.sobraCents == null ? ['—', 'sem entrada anotada no mês', ''] : [formatBRL(r.sobraCents), `${r.sobraCents >= 0 ? 'sobrou' : 'faltou'} de ${formatBRL(r.entradasCents)} que entrou`, r.sobraCents >= 0 ? 'ok' : 'bad'],
    r.campea && [esc(r.campea.nome), `a campeã: ${formatBRL(r.campea.cents)} (${r.campea.pct}% do mês)`, ''],
    r.maior && [formatBRL(r.maior.cents), `maior gasto: ${esc(r.maior.nome)}, dia ${dm(r.maior.date)}`, ''],
    r.diaCaro && [dm(r.diaCaro.date), `dia mais caro: ${formatBRL(r.diaCaro.cents)}`, ''],
    [String(r.diasSemGasto), r.diasSemGasto === 1 ? 'dia sem nenhum gasto' : 'dias sem nenhum gasto', r.diasSemGasto >= 10 ? 'ok' : ''],
  ].filter(Boolean);
  $('#retro-corpo').innerHTML = `<ul class="retro-grade">${itens.map(([n, t, c]) => `<li><b class="${c}">${n}</b><small>${t}</small></li>`).join('')}${
    r.caiu ? `<li class="largo"><b class="ok">${esc(r.caiu.nome)} caiu ${formatBRL(r.caiu.menosCents)}</b><small>foi a categoria que mais diminuiu em relação ao mês anterior</small></li>` : ''}${
    // 2.9.7: o "por que comprou", quando a pessoa marcou (sem julgar: só mostra)
    Object.keys(r.motivos).length ? `<li class="largo"><b>${Object.entries(r.motivos).map(([k, v]) => `${MOTIVOS_GASTO[k].split(' ')[0]} ${formatBRL(v)}`).join(' · ')}</b><small>${Object.keys(r.motivos).map(k => MOTIVOS_GASTO[k].replace(/^\S+\s/, '').toLowerCase()).join(', ')}: o que você marcou em "Por que comprou?"</small></li>` : ''}
    ${r.estornos ? `<li class="largo"><b>↩️ ${formatBRL(r.estornos.cents)}</b><small>${r.estornos.qtd === 1 ? 'voltou de 1 reembolso ou estorno' : `voltou de ${r.estornos.qtd} reembolsos ou estornos`} (já tirado do que você gastou)</small></li>` : ''}</ul>`;
}

// 2.9.5 (repaginada do AI Studio, fase 3: "Olho no futuro"): os próximos 3 meses, com o que já está prometido
function renderFuturo() {
  const o = olhoNoFuturo({ accounts: state.accounts, expenses: state.expenses, incomes: state.incomes, compromissos: state.compromissos }, toISODate());
  $('#futuro-card').hidden = o.vazio;
  if (o.vazio) return;
  const total = o.meses.reduce((t, m) => t + m.totalCents, 0);
  $('#res-futuro').textContent = `${formatBRL(total)} em 3 meses`;
  $('#futuro-lista').innerHTML = o.meses.map(m => {
    const pct = o.rendaMediaCents ? Math.round((m.totalCents / o.rendaMediaCents) * 100) : null;
    const partes = [m.parcelasCents ? `cartões ${formatBRL(m.parcelasCents)}` : '', m.fixosCents ? `contas fixas ${formatBRL(m.fixosCents)} (${esc(m.fixos.slice(0, 3).join(', '))}${m.fixos.length > 3 ? '…' : ''})` : ''].filter(Boolean).join(' · ') || 'nada prometido ainda';
    const cls = pct == null ? '' : pct >= 100 ? 'cheio' : pct >= 70 ? 'alto' : '';
    return `<li><span class="mes">${esc(nomeMes(m.mes).split(' ')[0])}</span><span class="num">${formatBRL(m.totalCents)}</span>
      <small>${partes}${m.livreCents != null ? `. ${m.livreCents >= 0 ? `Sobram ${formatBRL(m.livreCents)} livres` : `Passa ${formatBRL(-m.livreCents)} da renda`}` : ''}</small>
      ${pct != null ? `<span class="limite-bar fina ${cls}" role="img" aria-label="${pct}% da renda média"><i style="width:${Math.min(100, pct)}%"></i></span>` : ''}</li>`;
  }).join('');
  $('#futuro-renda').textContent = o.rendaMediaCents ? `Livre = renda média dos últimos 3 meses (${formatBRL(o.rendaMediaCents)}) menos o que já está prometido. Gasto do dia a dia ainda não entra.` : 'Anote suas entradas que eu mostro quanto sobra livre em cada mês.';
}
