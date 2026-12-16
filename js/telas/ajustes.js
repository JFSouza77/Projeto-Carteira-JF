// Tela de Ajustes (16/11, corte do app.js): orçamentos, ajustes, lembretes, backup, glossário, calculadora e
// Novidades. Mudou só de arquivo.

import { confirmar } from '../pergunta.js';
import { $, catById, centsToInput, esc, state, renderizar } from '../estado.js';
import { ATUALIZADO_EM, GLOSSARIO, GLOS_TEMAS, temaDoTermo } from '../caos/glossario.js';
import { CAOS_VERSAO, IDENTIDADE, MOODS } from '../caos/index.js';
import { NOVIDADES, VERSAO_APP, partesDoItem, temNovidade } from '../novidades.js';
import { NUCLEO } from '../caos/nucleo.js';
import { calcularJuros } from '../caos/conversa.js';
import * as db from '../db.js';
import { ditadoDisponivel, ritmoDaVoz, vozDisponivel } from '../voz.js';
import { BACKUP_ADIA_DIAS, avisoDeBackup, formatBRL, parseAmount, somarDiasISO, toISODate, validarBackup, zerarSaldos, quitarVencidos } from '../engine.js';
import * as lembretes from '../notificacoes.js';
import { focoAtual } from './chat.js';
import { descreverUsoIA, textoUsoDia, usoAtual, usoDoDia } from '../ia.js';
import { prepararFormCompromisso, renderMetas } from './mes.js';
import { renderInvestimentos } from './contas.js';
import { renderLancar } from './lancar.js';
import { MENOS_MOVIMENTO, icCat, renderPerfil, toast } from '../app.js';

export function alternarEstudio(ligar = $('#estudio').hidden) {
  $('#estudio').hidden = !ligar;
  $('#tela-conversa').classList.toggle('modo-estudio', ligar);
  $('#estudio-btn').setAttribute('aria-pressed', String(ligar));
  // dica do Code (13/11): deixar claro como voltar pra conversa
  $('#estudio-btn').innerHTML = ligar ? '← Conversa' : '<svg class="ico" aria-hidden="true"><use href="#i-livro"/></svg> Glossário';
  if (ligar) { renderEstudio(); window.scrollTo(0, 0); }
}

export let estudioMontado = false;

export function renderEstudio() {
  renderGlossario();
}

// 15/11 (Anne): leis e linha do tempo moram nos Ajustes ("Mais sobre o C.A.O.S."); a calculadora, em Contas
export function montarInfoCaos() {
  if (!estudioMontado) {
    estudioMontado = true;
    // núcleo 1.3.0: cada lei tem o sentido geral e a frase de cada casa (aqui, a da Carteira)
    // 2.5.6 (JF, 07/12: "só tem minúscula, isso me incomoda"): o núcleo guarda as frases em minúscula (servem no meio de
    // uma fala); na tela, cada frase começa com maiúscula e fecha com ponto. O núcleo não muda.
    const frase = t => { const s = String(t || '').trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1) + (/[.!?)]$/.test(s) ? '' : '.') : ''; };
    $('#leis').innerHTML = NUCLEO.leis.map(l => `<li><strong>${esc(frase(String(l.lei || l).replace(/^\d+ª:\s*/, '')))}</strong>${l.carteira ? `<small>${esc(frase(l.carteira))}</small>` : ''}</li>`).join('');
    const dataBR = iso => { const [a, m, d] = iso.split('-'); return `${d}/${m}/${a}`; };
    $('#linha-tempo').innerHTML = NUCLEO.vida.map(v => `<li><small>${dataBR(v.data)}</small>${esc(frase(v.fato))}</li>`).join('');
  }
  renderCalculadora();
}

export const semAcento = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export let glosTema = '';

export const GLOS_TEMA_DE = new Map(GLOSSARIO.map(g => [g, temaDoTermo(g)]));

export function renderGlossario() {
  const q = semAcento($('#glos-busca').value.trim());
  const chips = $('#glos-temas');
  if (chips && !chips.childElementCount) {
    // 14/11 (JF: "mais lúdico, com coresinhas"): um chip colorido por tema, que filtra a lista
    chips.innerHTML = [{ id: '', nome: 'Todos', cor: 'outros' }, ...GLOS_TEMAS].map(t =>
      `<button type="button" class="glos-chip" data-tema="${t.id}" style="--tema:var(--cat-${t.cor})" aria-pressed="${t.id === glosTema}">${esc(t.nome)}</button>`).join('');
    chips.addEventListener('click', e => {
      const b = e.target.closest('.glos-chip');
      if (!b) return;
      glosTema = b.dataset.tema;
      chips.querySelectorAll('.glos-chip').forEach(c => c.setAttribute('aria-pressed', String(c === b)));
      renderGlossario();
    });
  }
  const achados = GLOSSARIO.filter(g => (!glosTema || GLOS_TEMA_DE.get(g) === glosTema)
    && (!q || semAcento(g.termo).includes(q) || g.chaves.some(k => semAcento(k).includes(q)) || semAcento(g.adulto).includes(q)));
  $('#glos-total').textContent = q || glosTema ? `${achados.length} de ${GLOSSARIO.length} termos.` : `${GLOSSARIO.length} termos.`;
  const corDe = id => GLOS_TEMAS.find(t => t.id === id)?.cor || 'outros';
  $('#glos-lista').innerHTML = achados.length ? achados.map(g => {
    const tema = GLOS_TEMA_DE.get(g);
    return `
    <details style="--tema:var(--cat-${corDe(tema)})"><summary><span class="glos-bola" aria-hidden="true">${esc(g.termo[0])}</span>${esc(g.termo)}</summary>
      <div class="glos-corpo">
        <p>${esc(g.adulto)}</p>
        ${g.crianca ? `<p class="glos-crianca"><b>Bem simples:</b> ${esc(g.crianca)}</p>` : ''}
        <p class="mais">${esc(g.mais)}</p>
        ${g.governo ? `<p class="mais">Regra de ${esc(ATUALIZADO_EM)}: confira no canal oficial, porque muda com o tempo.</p>` : ''}
      </div>
    </details>`;
  }).join('') : '<p class="muted">Não achei esse termo. Tente outra palavra ou pergunte pro C.A.O.S. na conversa.</p>';
}

export function renderCalculadora() {
  const valor = parseAmount($('#calc-valor').value) || 0;
  const pct = Math.max(0, Math.min(100, Number(String($('#calc-taxa').value).replace(',', '.')) || 0)) / 100;
  const meses = Number($('#calc-meses').value);
  const anual = $('#calc-periodo').value === 'ano';
  $('#calc-meses-txt').textContent = meses % 12 === 0 && meses >= 12 ? `${meses} meses (${meses / 12} ${meses === 12 ? 'ano' : 'anos'})` : `${meses} ${meses === 1 ? 'mês' : 'meses'}`;
  if (!valor) { $('#calc-res').innerHTML = '<p class="muted">Digite um valor.</p>'; return; }
  // mesma regra da conversa: ao ano vira mensal equivalente no composto e ÷12 no simples
  const s = calcularJuros({ tipo: 'simples', valor, taxa: anual ? pct / 12 : pct, meses });
  const c = calcularJuros({ tipo: 'compostos', valor, taxa: anual ? Math.pow(1 + pct, 1 / 12) - 1 : pct, meses });
  const dif = c.finalCents - s.finalCents;
  $('#calc-res').innerHTML = `
    <div><small>Juros simples</small><b>${formatBRL(s.finalCents)}</b><small>+ ${formatBRL(s.jurosCents)} de juros</small></div>
    <div><small>Juros compostos</small><b>${formatBRL(c.finalCents)}</b><small>+ ${formatBRL(c.jurosCents)} de juros</small></div>
    <p class="dif">${dif > 0 ? `A bola de neve dos compostos dá ${formatBRL(dif)} a mais. Ótimo quando você investe, perigoso quando você deve.` : 'Com esses números, as duas contas dão igual.'}</p>`;
}

export function renderBudgets() {
  $('#budget-list').innerHTML = state.categories.map(c => `
    <li>
      <label for="b-${esc(c.id)}">${icCat(c)} ${esc(c.name)}</label>
      <span class="amount small"><span>R$</span>
        <input id="b-${esc(c.id)}" data-budget="${esc(c.id)}" type="text" inputmode="decimal" placeholder="sem limite" value="${centsToInput(c.budgetCents)}">
      </span>
    </li>`).join('');
}

export const FOCO_DESC = Object.freeze({
  financas: 'Ele só responde o que for de dinheiro: gastos, contas, preços, metas e planos. O resto ele manda pro Google, com jeitinho.',
  livre: 'Ele também bate papo sobre outros assuntos com a IA online. Pesquisa de curiosidade (filme, futebol, capital…) ele indica o ChatGPT, o Gemini, o Copilot ou o Claude: é uma IA de bolso.',
});

export async function renderSettings() {
  prepararFormCompromisso();
  $('#mood-options').innerHTML = Object.entries(MOODS).map(([id, label]) => `
    <label><input type="radio" name="mood" value="${id}" ${state.settings.mood === id ? 'checked' : ''}><span>${label}</span></label>`).join('');
  $('#voice-toggle').checked = state.settings.voice;
  // 2.3.1 (JF): foco da conversa
  const foco = focoAtual();
  for (const r of document.querySelectorAll('input[name="iafoco"]')) r.checked = r.value === foco;
  $('#iafoco-desc').textContent = FOCO_DESC[foco];
  for (const r of document.querySelectorAll('input[name="letra"]')) r.checked = r.value === (state.settings.letra || 'normal');
  for (const r of document.querySelectorAll('input[name="tema"]')) r.checked = r.value === (state.settings.tema || 'auto');
  for (const r of document.querySelectorAll('input[name="estilo"]')) r.checked = r.value === (state.settings.estilo || 'atual');
  $('#estilo-desc').textContent = ESTILO_DESC[state.settings.estilo || 'atual'];
  $('#voz-vel').value = ritmoDaVoz(state.settings); // 2.3.6.9: 1,0 a 2,0 (normal 1,2, como no Perfil)
  $('#voz-vel-out').textContent = `${ritmoDaVoz(state.settings).toFixed(1).replace('.', ',')}×`;
  $('#menos-mov').checked = MENOS_MOVIMENTO.matches;
  $('#voice-toggle').closest('label').hidden = !vozDisponivel();
  $('#caos-version').textContent = `${IDENTIDADE.nome} ${CAOS_VERSAO} (núcleo ${IDENTIDADE.nucleo}) · ${IDENTIDADE.sigla}. ${IDENTIDADE.slogan} Criado por ${IDENTIDADE.criador}, veio do ${IDENTIDADE.origem}.`;
  $('#ai-toggle').checked = state.settings.aiOn;
  $('#ai-url').value = state.settings.aiUrl;
  const usoMes = await db.getMeta('iaMes', null).catch(() => null);
  $('#ai-uso').textContent = descreverUsoIA(usoMes, toISODate().slice(0, 7));
  // 2.9.9.8: quanto da IA já foi hoje (olhar não gasta); sem servidor, fica a regra
  $('#ai-uso-dia').textContent = textoUsoDia(usoAtual()) || 'Limite da IA: 20 usos por dia, fotos e conversa juntas. Renova à meia-noite (horário de Brasília).';
  if (state.settings.aiOn && state.settings.aiUrl) usoDoDia(state.settings.aiUrl).then(u => { $('#ai-uso-dia').textContent = textoUsoDia(u); }).catch(() => {});
  $('#chat-mic').hidden = !ditadoDisponivel();
  const lem = await lembretes.config().catch(() => ({}));
  $('#remind-toggle').checked = !!lem.ativo;
  $('#remind-time').value = lem.hora || '20:30';
  $('#remind-status').textContent = lem.ativo ? lembretes.descreverModo(lem.modo) : 'Desligado.';
}

export async function onBudgetChange(input) {
  const cat = catById(input.dataset.budget);
  if (!cat) return;
  const raw = input.value.trim();
  const cents = raw === '' ? 0 : parseAmount(raw);
  if (cents === null) { toast('Valor de orçamento inválido.'); input.value = ''; return; }
  const updated = { ...cat, budgetCents: cents };
  await db.put(db.STORES.categories, updated);
  state.categories = state.categories.map(c => (c.id === cat.id ? updated : c));
  input.value = centsToInput(cents);
  renderizar();
  toast(cents ? `Orçamento de ${cat.name}: ${formatBRL(cents)}` : `${cat.name} sem limite.`);
}

// abrir vê meu saldo") ----------
// Cada seção grande vira um bloco que abre e fecha (<details data-bloco>); o app lembra do jeito que a pessoa deixou.
// Saldo das contas começa escondido (R$ ••••); o olhinho mostra.
// Estilo do app (Anne, 14/11): Atual (a cara C.A.O.S.), Limpo (sem brilho neon, menos cor) e Direto (só o essencial)
export const ESTILO_DESC = {
  atual: 'A cara do C.A.O.S.: neon, cores por categoria e tudo à mão.',
  limpo: 'Sem brilho neon e com menos cor. Tudo continua lá, mais calmo.',
  direto: 'Só o que você precisa: resumo, lançar e a lista. Gráficos e extras somem do Início e do Mês.',
};

export async function onRemindToggle(e) {
  const box = e.target;
  try {
    const c = box.checked
      ? await lembretes.ativar({ hora: $('#remind-time').value || '20:30', servidor: state.settings.aiOn ? state.settings.aiUrl : '' })
      : await lembretes.desativar({ servidor: state.settings.aiUrl });
    $('#remind-status').textContent = c.ativo ? lembretes.descreverModo(c.modo) : 'Desligado.';
  } catch (err) {
    box.checked = false;
    $('#remind-status').textContent = err.message;
  }
}

export async function onRemindTime() {
  const c = await lembretes.config();
  if (!c.ativo) return db.setMeta('lembrete', { ...c, hora: $('#remind-time').value });
  // inscreve de novo com o horário novo
  try {
    const n = await lembretes.ativar({ hora: $('#remind-time').value, servidor: state.settings.aiOn ? state.settings.aiUrl : '' });
    $('#remind-status').textContent = lembretes.descreverModo(n.modo);
    toast(`Lembrete às ${n.hora}.`);
  } catch (err) {
    $('#remind-status').textContent = err.message;
  }
}

export function exportBackup() {
  const data = {
    app: 'carteira-jf', version: 3, exportedAt: new Date().toISOString(),
    categories: state.categories, expenses: state.expenses, incomes: state.incomes, accounts: state.accounts,
    compromissos: state.compromissos, planos: state.planos, perfil: state.perfil, metas: state.metas, investimentos: state.investimentos, transferencias: state.transferencias,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `carteira-backup-${toISODate()}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  // 3.0 (lembrete de backup): guarda o dia do backup neste aparelho (fica no meta do espaço, não sincroniza)
  state.backupInfo = { feito: toISODate() };
  db.setMeta('backupAviso', state.backupInfo).catch(() => {});
  renderAvisoBackup();
}

// 3.0 (ideia do AI Studio, JF 16/12): quem usa sem conta tem tudo só no aparelho. O Início lembra do backup
// (regra em avisoDeBackup, no engine); "Fazer backup" baixa na hora e "Agora não" adia 7 dias.
export function renderAvisoBackup() {
  const el = $('#backup-aviso');
  if (!el) return;
  // só depois de saber que não tem conta (state.temConta começa vazio até a conta ser lida)
  const av = state.temConta === false && state.backupInfo != null
    ? avisoDeBackup({ temConta: false, info: state.backupInfo, expenses: state.expenses, incomes: state.incomes }) : null;
  el.hidden = !av;
  if (!av) return;
  $('#backup-aviso-txt').textContent = av.nunca
    ? 'Seus dados estão só neste aparelho e você ainda não fez backup. Se o navegador for limpo, some tudo. É 1 toque.'
    : `Seu último backup foi há ${av.dias} dias. Bora guardar outro? Seus dados estão só neste aparelho.`;
}
export function adiarAvisoBackup() {
  state.backupInfo = { ...(state.backupInfo || {}), adiadoAte: somarDiasISO(toISODate(), BACKUP_ADIA_DIAS) };
  db.setMeta('backupAviso', state.backupInfo).catch(() => {});
  renderAvisoBackup();
}

export async function importBackup(file) {
  try {
    if (file.size > 20 * 1024 * 1024) throw new Error('Arquivo grande demais para ser um backup.');
    let bruto;
    try { bruto = JSON.parse(await file.text()); } catch { throw new Error('Esse arquivo não parece um backup do C.A.O.S. Finanças.'); }
    // Valida TUDO antes de perguntar e antes de gravar: se algo estiver errado, nada muda.
    const v = validarBackup(bruto);
    if (!v.ok) throw new Error(`Não importei: ${v.erros[0]}`);
    const d = v.dados;
    if (!await confirmar(`Substituir os dados atuais por ${d.expenses.length} gastos, ${d.incomes.length} entradas, ${d.accounts.length} contas e ${d.compromissos.length} compromissos do backup?`, { perigo: true, sim: 'Substituir' })) return;
    // tudo numa gravação só (achado do GPT, 13/11): ou entra o backup inteiro, ou nada muda; a tela só troca depois
    await db.replaceAll({ expenses: d.expenses, categories: d.categories, incomes: d.incomes, accounts: d.accounts, compromissos: d.compromissos, planos: d.planos },
      { perfil: d.perfil, metas: d.metas, investimentos: d.investimentos, transferencias: d.transferencias || [] });
    Object.assign(state, { expenses: d.expenses, categories: d.categories, incomes: d.incomes, accounts: d.accounts, compromissos: d.compromissos, planos: d.planos,
      metas: d.metas, investimentos: d.investimentos, transferencias: d.transferencias || [] });
    // backup sem perfil (decisão do Wally, 13/11): mantém quem você é neste aparelho (nome, aniversário, selo)
    if (d.perfil) { state.perfil = d.perfil; renderPerfil(); }
    renderMetas(); renderInvestimentos();
    renderLancar();
    renderBudgets();
    renderizar();
    toast('Backup restaurado.');
  } catch (e) {
    toast(e.message || 'Não deu para importar.');
  }
}

export function itemNovidade(item) {
  const p = partesDoItem(item);
  if (!p.titulo) return `<li class="nov-solto">${esc(p.texto)}</li>`;
  const texto = p.texto.charAt(0).toUpperCase() + p.texto.slice(1);
  return `<li><details class="nov-drop"><summary class="nov-tag">${esc(p.icone)} ${esc(p.titulo)}</summary>`
    + `<div class="nov-drop-txt">${esc(texto)}</div></details></li>`;
}

export function versaoNovidade(n, i) {
  return `<details class="nov-item"${i === 0 ? ' open' : ''}><summary>`
    + `<span class="nov-v">Versão ${esc(n.v)}${n.ate ? ` · até a ${esc(n.ate)}` : ''}</span>`
    + (n.nome ? `<span class="nov-nome">${esc(n.nome)}</span>` : '')
    + (n.data ? `<span class="nov-data">${esc(n.data)}</span>` : '')
    + `<span class="nov-t">${esc(n.t)}</span></summary>`
    + (n.itens.length ? `<ul>${n.itens.map(itemNovidade).join('')}</ul>` : '')
    + (n.qol.length ? `<div class="nov-qol">Ajustes e correções</div><ul>${n.qol.map(itemNovidade).join('')}</ul>` : '')
    + `</details>`;
}

export const NOV_A_MOSTRA = 3;

export function renderNovidades() {
  const antigas = NOVIDADES.length - NOV_A_MOSTRA;
  $('#novidades-lista').innerHTML =
    `<div class="nov-ic" aria-hidden="true">🆕</div><p class="nov-sub">O que mudou nas últimas versões. Toque num item pra ver a explicação.</p>`
    + NOVIDADES.slice(0, NOV_A_MOSTRA).map(versaoNovidade).join('')
    + (antigas > 0
      ? `<button type="button" class="ghost nov-antigas" id="novidades-antigas" aria-expanded="false">Ver versões antigas (${antigas})</button>`
        + `<div id="novidades-antigas-lista" class="nov-antigas-lista" hidden>${NOVIDADES.slice(NOV_A_MOSTRA).map((n, i) => versaoNovidade(n, i + NOV_A_MOSTRA)).join('')}</div>`
      : '');
}

export function alternarAntigas(b) {
  const l = $('#novidades-antigas-lista'), abrir = l.hidden;
  l.hidden = !abrir;
  b.setAttribute('aria-expanded', String(abrir));
  b.textContent = abrir ? 'Esconder versões antigas' : `Ver versões antigas (${NOVIDADES.length - NOV_A_MOSTRA})`;
}

export async function abrirNovidades() {
  renderNovidades();
  const dlg = $('#novidades-dialog');
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  state.novidadesVistas = VERSAO_APP;
  $('#novidade-aviso').hidden = true;
  await db.setMeta('novidadesVistas', VERSAO_APP).catch(() => {});
}

export function renderAvisoNovidade() {
  $('#novidade-aviso').hidden = !temNovidade(state.novidadesVistas);
  $('#novidades-versao').textContent = `Versão ${VERSAO_APP} · o que mudou no app`;
}

// ---------- Recomeçar (JF, 16/11: "zerar os valores dos bancos sem apagar os bancos; vou começar de verdade em dezembro") ----------
// 2.7.1.2 (JF, 07/12: "qual é a lógica?"): dois resets com papéis diferentes.
//  · Zerar saldos ("zerar o dinheiro"): apaga entradas, saídas (inclusive no cartão) e transferências, de todos os
//    meses, e zera bancos, "já usado" e faturas dos cartões. Os cadastros (bancos, cartões, contas fixas) continuam.
//    Antes (até a 2.7.0) ele zerava só o saldo e o C.A.O.S. dizia "você recebeu 5 mil" com o saldo zerado.
//  · Começar do zero: apaga TUDO (bancos, cartões, contas, metas, conversa) e ele esquece quem você é. Ficam só os
//    ajustes do app (tema, voz, servidor) e a conta da nuvem, se tiver (o que foi apagado some de lá também).
export async function zerarSaldosELancamentos() {
  if (!await confirmar('Zerar os saldos? Zera todo o dinheiro: saldos dos bancos, "já usado" e faturas abertas dos cartões viram R$ 0,00, e TODAS as entradas (salário, auxílios, previstas), gastos e transferências são apagados. O cadastro dos bancos, cartões, contas fixas, planos e metas continua.', { perigo: true, sim: 'Zerar' })) return false;
  if (!await confirmar('Tem certeza? Isso não dá pra desfazer (a não ser com um backup).', { perigo: true, sim: 'Tenho certeza' })) return false;
  await apagarLancamentos();
  if (state.perfil) { state.perfil = { ...state.perfil, diasSemGasto: [], mesesSemEntrada: [] }; await db.setMeta('perfil', state.perfil); }
  return true;
}

export async function comecarDoZero() {
  if (!await confirmar('Começar do zero? Apaga TUDO: bancos, cartões, contas a pagar, lançamentos, metas, investimentos, fotos e a nossa conversa. Eu esqueço quem você é e a gente começa de novo. Ficam só os ajustes do app.', { perigo: true, sim: 'Começar do zero' })) return false;
  if (!await confirmar('Tem certeza mesmo? Isso não dá pra desfazer (a não ser com um backup). Se tiver conta, apaga da nuvem também.', { perigo: true, sim: 'Tenho certeza' })) return false;
  const S = db.STORES;
  for (const store of [S.expenses, S.incomes, S.accounts, S.compromissos, S.planos, S.images]) {
    for (const r of await db.getAll(store)) await db.remove(store, r.id);
  }
  // o que sincroniza vai vazio (pra apagar nos outros aparelhos); o resto sai do aparelho
  await db.setMeta('perfil', null);
  for (const k of ['metas', 'investimentos', 'transferencias']) await db.setMeta(k, []);
  for (const k of ['caosMemory', 'chat', 'fila', 'mercado', 'lembrete', 'noticias']) await db.remove(S.meta, k);
  return true;
}

// Zerar saldos (2.7.1.3, JF, 07/12: "é zerar o dinheiro: entradas, saídas, o saldo, faturas que você deixou aberto,
// os cartões, salário, auxílios, transferências"): apaga todos os lançamentos, inclusive as compras no cartão, e zera
// os bancos e o "já usado" dos cartões. Os cadastros (bancos, cartões, contas fixas, planos, metas) ficam.
async function apagarLancamentos() {
  const [gastos, entradas] = await Promise.all([db.getAll(db.STORES.expenses), db.getAll(db.STORES.incomes)]);
  for (const g of gastos) await db.remove(db.STORES.expenses, g.id);
  for (const e of entradas) await db.remove(db.STORES.incomes, e.id);
  await db.setMeta('transferencias', []);
  Object.assign(state, { expenses: [], incomes: [], previstas: [], transferencias: [] });
  // conta fixa que já venceu conta como paga (os pagamentos foram apagados junto); senão viraria "atrasada"
  const quitadas = quitarVencidos(state.compromissos || [], toISODate());
  if (quitadas.length) {
    await db.putMany(db.STORES.compromissos, quitadas);
    const porId = new Map(quitadas.map(c => [c.id, c]));
    state.compromissos = state.compromissos.map(c => porId.get(c.id) || c);
  }
  if (state.accounts.length) {
    // faturas abertas somem junto: o "pago até" também zera, porque não sobrou compra antiga no cartão
    const zerados = zerarSaldos(state.accounts).map(a => (a.tipo === 'cartao' ? { ...a, faturaPagaAte: null } : a));
    await db.putMany(db.STORES.accounts, zerados);
    state.accounts = zerados;
  }
  return true;
}
