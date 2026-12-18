// Tela de Contas (16/11, corte do app.js): bancos, contas, cartões, raio-X do banco, investimentos e transferência
// entre contas. Mudou só de arquivo, o jeito de funcionar é o mesmo.

import { confirmar, perguntar } from '../pergunta.js';
import { descreverInvestimento } from '../caos/investimento.js'; // 2.8.5
import { infoDoBanco } from '../caos/bancos_info.js'; // 3.0.9.2: como é o cofrinho de cada banco (pesquisa de dez/2026)
import { CRIPTOS, comCotacoes, criptoPorSimbolo, lerQuantidade, textoQuantidade, textoVar } from '../criptomoedas.js'; // 2.9.0
import { $, catById, centsToInput, esc, state, renderizar } from '../estado.js';
import { distribuicaoDosSaldos, PAPEIS_CONTA, definirPapel, saldoDePartida, textoPapel, ajustarCartao, resumoCartoes, exposicaoCredito, faturasFuturas, monthLabel, BANKS, GRUPOS_BANCO, ehBancoDeSaldo, TIPOS_CONTA, TIPOS_INVESTIMENTO, accountBalance, accountLabel, agruparPorBanco, atualizarInvestimento, comReforco, createAccount, createCartao, createExpense, createIncome, createInvestimento, createTransferencia, diferencaDoSaldo, editarConta, faturaDoCartao, folgaDoPiso, formatBRL, parseAmount, parseSignedAmount, raioXCartao, gastosDoBanco, monthKey, rendimentoEstimado, rendeuDesde, pctCdiDoSaldo, textoRendeCdi, cdiEmUso, contaInternacional, moedaDaConta, formatMoeda, MOEDAS_CONTA, resumoInternacional, QUANDO_GUARDA, ehCartaoTransporte, resumoInvestimentos, toISODate, totalBalance } from '../engine.js';
import * as db from '../db.js';
import { corCategoria, temaBanco } from '../cores.js';
import { ic, icCat, narrate, pintarOlhos, saldoTxt, saldoVisivel, toast } from '../app.js';
import { renderLancar } from './lancar.js';

// 2.5.9: transferência entre moedas (real → dólar): o valor sai na moeda de quem manda e chega na de quem recebe
export function moedaDaTransf() {
  const de = state.accounts.find(a => a.id === $('#transf-de').value), para = state.accounts.find(a => a.id === $('#transf-para').value);
  const md = moedaDaConta(de), mp = moedaDaConta(para);
  $('#transf-simbolo').textContent = MOEDAS_CONTA[md].simbolo;
  $('#transf-chegou-campo').hidden = md === mp;
  $('#transf-chegou-simbolo').textContent = MOEDAS_CONTA[mp].simbolo;
  $('#transf-chegou-rotulo').textContent = `Quanto chegou em ${MOEDAS_CONTA[mp].nome.toLowerCase()} (o banco já descontou IOF e taxa)`;
}

export function renderTransf() {
  const contas = state.accounts.filter(a => a.tipo !== 'cartao' && !a.paraQuem); // dinheiro de outra pessoa não entra (achado do GPT, 13/11)
  $('#transf-card').hidden = contas.length < 2;
  const opts = opcoesDeConta(a => a.tipo !== 'cartao').replace('<option value="">Sem conta</option>', '');
  for (const sel of ['#transf-de', '#transf-para']) { const v = $(sel).value; $(sel).innerHTML = opts; if (contas.some(a => a.id === v)) $(sel).value = v; }
  if ($('#transf-de').value === $('#transf-para').value && contas[1]) $('#transf-para').value = contas[1].id;
  if (!$('#transf-data').value) $('#transf-data').value = toISODate();
  moedaDaTransf();
}

export async function onTransferir(ev) {
  ev.preventDefault();
  const err = $('#transf-erro');
  err.hidden = true;
  try {
    const chegou = $('#transf-chegou-campo').hidden ? null : parseAmount($('#transf-chegou').value);
    const t = createTransferencia({ deId: $('#transf-de').value, paraId: $('#transf-para').value, amountCents: parseAmount($('#transf-valor').value) || 0, date: $('#transf-data').value, recebidoCents: chegou },
      { accounts: state.accounts });
    const de = state.accounts.find(a => a.id === t.deId), para = state.accounts.find(a => a.id === t.paraId);
    const txtValor = `${formatMoeda(t.amountCents, moedaDaConta(de))}${t.recebidoCents ? ` (chegam ${formatMoeda(t.recebidoCents, moedaDaConta(para))})` : ''}`;
    if (!await confirmar(`Transferir ${txtValor} de ${accountLabel(de)} para ${accountLabel(para)}?`)) return;
    state.transferencias = [...state.transferencias, t];
    await db.setMeta('transferencias', state.transferencias);
    $('#transf-valor').value = ''; $('#transf-chegou').value = '';
    renderContas(); renderizar();
    toast(`Pronto, anotei: ${txtValor} foram de ${accountLabel(de)} pra ${accountLabel(para)}.`);
  } catch (e) {
    err.textContent = e.message; err.hidden = false;
  }
}

export function renderContas() {
  renderInvestimentos();
  renderTransf();
  $('#bank-total').textContent = saldoTxt(totalBalance(state.accounts, state.expenses, state.incomes, state.transferencias));
  pintarOlhos();
  renderResumoCartoes();
  renderDistribuicao();
  // 2.5.9: conta em outra moeda sai dos bancos em reais e vai pro bloco Contas internacionais
  const gruposBanco = agruparPorBanco(state.accounts.filter(a => !contaInternacional(a)));
  renderInternacionais();
  renderCofrinhos(); // 3.0.9.2
  $('#res-bancos').textContent = gruposBanco.length ? `${gruposBanco.length} ${gruposBanco.length === 1 ? 'banco' : 'bancos'}` : 'nenhum ainda';
  $('#account-list').innerHTML = gruposBanco.map(g => {
    const dinheiro = g.contas.filter(a => a.tipo !== 'cartao' && !a.paraQuem).reduce((t, a) => t + accountBalance(a, state.expenses, state.incomes, state.transferencias), 0);
    const temDinheiro = g.contas.some(a => a.tipo !== 'cartao');
    const tema = temaBanco(g.bank === 'Outro' ? (g.contas[0]?.nickname || 'Outro') : g.bank);
    return `
    <li class="banco-grupo" style="--banco-cor:${tema.cor};--banco-apoio:${tema.apoio};--banco-fundo:${tema.fundo};--banco-letra:${tema.letra}">
      <button type="button" class="banco-head" data-banco-abre="${esc(g.bank)}" aria-expanded="${bancosAbertos.has(g.bank)}">
        <strong><span class="banco-sigla${tema.marca ? ' com-marca' : ''}" aria-hidden="true">${tema.marca || esc(tema.sigla)}</span>${esc(g.bank === 'Outro' ? 'Outros' : g.bank)}</strong>
        <span class="banco-dir">${temDinheiro ? `<span class="num muted">${saldoTxt(dinheiro)}</span>` : ''}<span class="rx-seta" aria-hidden="true">${bancosAbertos.has(g.bank) ? '▴' : '▾'}</span></span>
      </button>
      ${bancosAbertos.has(g.bank) ? `<button type="button" class="ghost small raiox-btn" data-raiox="${esc(g.bank)}" aria-expanded="${raioXAberto.has(g.bank)}">${raioXAberto.has(g.bank) ? 'Fechar o raio-X' : 'Ver por dentro (raio-X)'}</button>` : ''}
      ${bancosAbertos.has(g.bank) && raioXAberto.has(g.bank) ? raioXDoBanco(g) : ''}
      ${bancosAbertos.has(g.bank) && !raioXAberto.has(g.bank) ? `<ul class="banco-partes">${g.contas.map(a => (a.tipo === 'cartao' ? itemCartao(a) : itemConta(a))).join('')}</ul>` : ''}
    </li>`;
  }).join('');
  if (!$('#bank-select').options.length) {
    // 2.7.2 (JF, 07/12): a lista vem separada por grupo (bancos, cartões de loja, cartões de mercado, benefícios)
    const opts = l => l.map(b => `<option>${esc(b)}</option>`).join('');
    const grupos = GRUPOS_BANCO.map(g => `<optgroup label="${esc(g.nome)}">${opts(g.itens)}</optgroup>`).join('');
    $('#bank-select').innerHTML = grupos + `<optgroup label="Outros">${opts(['Carteira (dinheiro vivo)', 'Outro'])}</optgroup>`;
    // 2.9.9.4: saldo em app não é cartão: o grupo dele fica fora da lista de cartões
    const gruposCartao = GRUPOS_BANCO.filter(g => !g.itens.every(ehBancoDeSaldo)) /* 3.0.9: nem app nem cartão de ônibus vira cartão de crédito */.map(g => `<optgroup label="${esc(g.nome)}">${opts(g.itens)}</optgroup>`).join('');
    $('#card-bank').innerHTML = gruposCartao + `<optgroup label="Outros">${opts(['Outro'])}</optgroup>`;
  }
  renderFormConta();
}

// 3.0.9.2 (JF, 17/12: "os cofrinhos estão bem divididos? cria uma área só de cofrinhos… mostrando quanto cada cofrinho
// rende"): todos os cofrinhos juntos, de qualquer banco, com o saldo, o % do CDI e quanto rende por mês e por ano
// (estimativa pelo CDI em uso). Cofrinho sem taxa mostra o que é comum no banco dele (pesquisa em bancos_info.js), como
// sugestão pra conferir no app; nunca preenche sozinho. Sem animação (celular batata).
export function renderCofrinhos() {
  const card = $('#cofre-card');
  if (!card) return;
  const cofs = state.accounts.filter(a => a.tipo !== 'cartao' && a.subtipo === 'cofrinho' && !contaInternacional(a));
  card.hidden = !cofs.length;
  if (!cofs.length) return;
  const cdi = cdiEmUso(state.perfil, state.mercado)?.valor || null;
  const linhas = cofs.map(a => {
    const bal = accountBalance(a, state.expenses, state.incomes, state.transferencias);
    const r = cdi ? rendimentoEstimado(bal, pctCdiDoSaldo(a, bal), cdi) : null;
    return { a, bal, r };
  }).sort((x, y) => y.bal - x.bal);
  const meus = linhas.filter(l => !l.a.paraQuem);
  const total = meus.reduce((t, l) => t + l.bal, 0);
  const mes = meus.reduce((t, l) => t + (l.r?.mesCents || 0), 0);
  const ano = meus.reduce((t, l) => t + (l.r?.anoCents || 0), 0);
  $('#res-cofre').textContent = `${cofs.length} ${cofs.length === 1 ? 'cofrinho' : 'cofrinhos'}`;
  $('#cofre-resumo').innerHTML = `<dl class="rx-conta">
      <dt>Guardado nos cofrinhos</dt><dd class="num">${saldoTxt(total)}</dd>
      ${cdi ? `<dt>Rende uns (por mês)</dt><dd class="num">${saldoVisivel() ? `~${formatBRL(mes)}` : '••••'}</dd>
      <dt>Em 1 ano, mantendo assim</dt><dd class="num">${saldoVisivel() ? `~${formatBRL(ano)}` : '••••'}</dd>` : ''}
    </dl>`;
  $('#cofre-list').innerHTML = linhas.map(({ a, bal, r }) => {
    const info = !a.rendeCdiPct ? infoDoBanco(a.bank) : null;
    const rende = a.rendeCdiPct
      ? `rende ${esc(textoRendeCdi(a, formatBRL))}${r && saldoVisivel() ? ` · ~${formatBRL(r.mesCents)}/mês · ~${formatBRL(r.anoCents)}/ano` : ''}`
      : `<span class="muted">quanto rende? toque em Editar e diga o % do CDI${info?.cdiPct ? ` (no ${esc(info.banco)} costuma ser ${info.cdiPct}%; confira no app)` : ''}</span>`;
    return `<li class="${a.paraQuem ? 'de-outro' : ''}">
      <div class="account-head"><strong>${iconeConta(a)} ${esc(accountLabel(a))}</strong><span class="num">${saldoTxt(bal)}</span></div>
      <small>${rende}</small>
      ${info?.fechado ? `<small class="bad" style="display:block;margin-top:6px">⚠️ ${esc(info.como)}</small>` : ''}${/* 3.1.2.2: Will Bank liquidado em 21/01/2026 */''}
      ${a.guardaCompra ? `<small class="muted">Guarda ${formatBRL(a.guardaCompra.valorCents)} ${esc(QUANDO_GUARDA[a.guardaCompra.quando] || '')}.</small>` : ''}
      ${a.paraQuem ? `<small class="muted">Guardado pra ${esc(a.paraQuem)}: fora do seu total.</small>` : ''}
      <div class="account-actions"><button class="ghost" data-acc-update="${esc(a.id)}">Atualizar saldo</button><button class="ghost" data-acc-edit="${esc(a.id)}">Editar</button></div>
    </li>`;
  }).join('');
  $('#cofre-nota').textContent = cdi
    ? `Estimativa pelo CDI de ${String(cdi).replace('.', ',')}% ao ano, antes do imposto. O banco é quem manda: confira no app de vez em quando e atualize o saldo.`
    : 'Pra eu calcular quanto rende, preciso do CDI: toque em "Informar o CDI" no raio-X de um banco (ou aguarde o servidor trazer).';
}

// 2.5.9 (JF, 07/12): contas em dólar, euro… num bloco só delas, com o equivalente em reais pela cotação do dia
export function renderInternacionais() {
  const r = resumoInternacional(state.accounts, state.expenses, state.incomes, state.transferencias, state.mercado);
  $('#fora-card').hidden = !r.contas.length;
  if (!r.contas.length) return;
  $('#res-fora').textContent = `${r.contas.length} ${r.contas.length === 1 ? 'conta' : 'contas'}`;
  const vis = saldoVisivel();
  $('#fora-resumo').innerHTML = r.moedas.map(m => `<p class="fora-moeda"><strong>${vis ? formatMoeda(m.cents, m.moeda) : `${MOEDAS_CONTA[m.moeda].simbolo} ••••`}</strong>
    <span class="muted small">${m.emReaisCents != null ? `≈ ${vis ? formatBRL(m.emReaisCents) : 'R$ ••••'} (1 ${MOEDAS_CONTA[m.moeda].nome.toLowerCase()} = ${formatBRL(Math.round(m.cotacao * 100))})` : 'sem cotação de hoje: ligue a IA online em Ajustes pra eu buscar'}</span></p>`).join('');
  $('#fora-list').innerHTML = r.contas.map(c => itemConta(c.conta)).join('');
}

// 2.8.5 (JF, 09/12: "anotar certinho… qual é o rendimento, anuidade, tudo isso"): rendimento, vencimento, liquidez e taxa
function detalhesInv(i) {
  const p = descreverInvestimento({ ...i, aplicadoCents: 0 }, { formatBRL });
  return p.length ? `<small class="muted inv-det">${esc(p.join(' · '))}</small>` : '';
}

// 2.9.0 (JF, 10/12: cripto "tem que ler, analisar, mostrar… se está rendendo bem"): quantidade, cotação e 24h
function linhaCripto(i) {
  if (!i.cripto) return '';
  const c = criptoPorSimbolo(i.cripto.moeda);
  const q = i.cotacao;
  const partes = [`${textoQuantidade(i.cripto.qtd, i.cripto.moeda)}${c ? ` (${c.nome})` : ''}`];
  if (q) {
    partes.push(`1 ${i.cripto.moeda} = ${formatBRL(Math.round(q.brl * 100))}`);
    if (q.var24h != null) partes.push(`<span class="${q.var24h >= 0 ? 'ganho' : 'perda'}">24h ${textoVar(q.var24h)}</span>`);
    if (q.em) partes.push(`cotação de ${new Date(q.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`);
  } else partes.push('sem cotação ainda: ligue a IA online em Ajustes');
  return `<small class="muted inv-det">${partes.join(' · ')}</small>`;
}

export function mostrarCamposCripto() {
  const sel = $('#inv-moeda');
  if (!sel.options.length) sel.innerHTML = CRIPTOS.map(c => `<option value="${c.simbolo}">${esc(c.simbolo)} · ${esc(c.nome)}</option>`).join('');
  const cripto = $('#inv-tipo').value === 'cripto';
  $('#inv-cripto').hidden = !cripto;
  $('#inv-atual').closest('.field').hidden = cripto; // cripto: o valor de hoje vem da cotação
}

export function renderInvestimentos() {
  const lista = comCotacoes(state.investimentos || [], state.mercado);
  const r = resumoInvestimentos(lista);
  const el = $('#inv-resumo');
  $('#res-inv').textContent = lista.length ? `${lista.length} ${lista.length === 1 ? 'investimento' : 'investimentos'}` : 'nenhum';
  el.hidden = !lista.length;
  if (lista.length) {
    const cls = r.ganhoCents >= 0 ? 'ganho' : 'perda';
    el.innerHTML = `<p class="label">Total investido hoje</p><p class="big">${formatBRL(r.atualCents)}</p>
      <p class="small">Você aplicou ${formatBRL(r.aplicadoCents)} · <span class="${cls}">${r.ganhoCents >= 0 ? '+' : '−'}${formatBRL(Math.abs(r.ganhoCents))} (${r.rendimentoPct.toLocaleString('pt-BR')}%)</span></p>`;
  }
  const dia = ms => new Date(ms).toLocaleDateString('pt-BR');
  $('#inv-list').innerHTML = lista.map(i => {
    const g = i.atualCents - i.aplicadoCents;
    const valorDe = i.cotacao ? 'valor pela cotação' : `valor de ${dia(i.valorEm)}`;
    return `<li>
      <div class="account-head"><strong>${ic('e-rendimento')} ${esc(i.nome)}</strong><span class="num">${formatBRL(i.atualCents)}</span></div>
      <small class="muted">${esc(TIPOS_INVESTIMENTO[i.tipo] || 'Outro')}${i.instituicao ? ` · ${esc(i.instituicao)}` : ''} · aplicou ${formatBRL(i.aplicadoCents)} · <span class="${g >= 0 ? 'ganho' : 'perda'}">${g >= 0 ? '+' : '−'}${formatBRL(Math.abs(g))}</span> · ${valorDe}</small>${linhaCripto(i)}${detalhesInv(i)}
      <div class="account-actions">
        <button class="ghost" data-inv-atualizar="${esc(i.id)}">${i.cripto ? 'Atualizar quantidade' : 'Atualizar valor'}</button>
        <button class="ghost" data-inv-aporte="${esc(i.id)}">＋ Coloquei mais</button>
        <button class="ghost" data-inv-del="${esc(i.id)}">Remover</button>
      </div>
    </li>`;
  }).join('');
  if (!$('#inv-tipo').options.length) $('#inv-tipo').innerHTML = Object.entries(TIPOS_INVESTIMENTO).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('');
  mostrarCamposCripto();
}

export async function salvarInvestimentos(lista) {
  state.investimentos = lista;
  await db.setMeta('investimentos', lista);
  renderInvestimentos();
}

export async function onAddInvestimento(ev) {
  ev.preventDefault();
  const err = $('#inv-error');
  err.hidden = true;
  try {
    const aplicado = parseAmount($('#inv-aplicado').value);
    const atualTxt = $('#inv-atual').value.trim();
    const tipo = $('#inv-tipo').value;
    let atual = atualTxt && tipo !== 'cripto' ? parseSignedAmount(atualTxt) : null;
    let cripto = null;
    if (tipo === 'cripto') {
      const qtd = lerQuantidade($('#inv-qtd').value);
      if (!qtd) throw new Error('Quantas moedas você tem? (ex.: 0,005)');
      cripto = { moeda: $('#inv-moeda').value, qtd };
    }
    let inv = createInvestimento({ nome: $('#inv-nome').value, tipo, instituicao: $('#inv-inst').value, aplicadoCents: aplicado, atualCents: atual, cripto });
    // já nasce com o valor da cotação guardada (se tiver)
    const [comValor] = comCotacoes([inv], state.mercado);
    if (comValor.cotacao) inv = { ...inv, atualCents: comValor.atualCents };
    await salvarInvestimentos([...(state.investimentos || []), inv]);
    for (const id of ['#inv-nome', '#inv-inst', '#inv-aplicado', '#inv-atual', '#inv-qtd']) $(id).value = '';
    toast(`${inv.nome} adicionado. Pergunte pro C.A.O.S.: "${inv.cripto ? 'como tá minha cripto?' : 'como estão meus investimentos?'}"`);
  } catch (e) {
    err.textContent = e.message;
    err.hidden = false;
  }
}

export async function acaoInvestimento(e) {
  const b = e.target.closest('[data-inv-atualizar],[data-inv-aporte],[data-inv-del]');
  if (!b) return;
  const id = b.dataset.invAtualizar || b.dataset.invAporte || b.dataset.invDel;
  const inv = state.investimentos.find(x => x.id === id);
  if (!inv) return;
  try {
    if (b.dataset.invDel) {
      if (!await confirmar(`Remover ${inv.nome} da lista? (Não mexe em nada no banco.)`, { perigo: true, sim: 'Remover' })) return;
      return salvarInvestimentos(state.investimentos.filter(x => x.id !== id));
    }
    if (b.dataset.invAtualizar && inv.cripto) {
      // 2.9.0: cripto o valor vem da cotação; o que a pessoa corrige é a quantidade
      const r = await perguntar(`Quantos ${inv.cripto.moeda} você tem hoje? (olhe no app ou na carteira)`, String(inv.cripto.qtd).replace('.', ','), { tipo: 'decimal', titulo: inv.nome, rotulo: 'Quantidade', ok: 'Atualizar' }); // 3.0.5
      if (r == null) return;
      const qtd = lerQuantidade(r);
      if (!qtd) return toast('Quantidade inválida.');
      const novo = { ...inv, cripto: { ...inv.cripto, qtd }, valorEm: Date.now() };
      const [v] = comCotacoes([novo], state.mercado);
      await salvarInvestimentos(state.investimentos.map(x => (x.id === id ? { ...novo, atualCents: v.atualCents } : x)));
      return toast('Quantidade atualizada.');
    }
    if (b.dataset.invAtualizar) {
      const r = await perguntar(`Quanto ${inv.nome} vale hoje? (olhe no app do banco)`, (inv.atualCents / 100).toFixed(2).replace('.', ','), { tipo: 'valor', titulo: inv.nome, ok: 'Atualizar' }); // 3.0.5
      if (r == null) return;
      const v = parseSignedAmount(r);
      if (v == null || v < 0) return toast('Valor inválido.');
      await salvarInvestimentos(state.investimentos.map(x => (x.id === id ? atualizarInvestimento(x, { atualCents: v }) : x)));
      return toast('Valor atualizado.');
    }
    const r = await perguntar(`Quanto você colocou a mais em ${inv.nome}?`, '', { tipo: 'valor', titulo: 'Aporte', ok: 'Anotar' }); // 3.0.5
    if (r == null) return;
    const v = parseAmount(r);
    if (!v) return toast('Valor inválido.');
    // 2.9.0: cripto pergunta também quantas moedas vieram, pra a cotação seguir certa
    let qtdMais = 0;
    if (inv.cripto) {
      const q = await perguntar(`Quantos ${inv.cripto.moeda} vieram com esse aporte? (ex.: 0,001)`, '', { tipo: 'decimal', titulo: 'Aporte', rotulo: 'Quantidade', ok: 'Anotar' }); // 3.0.5
      if (q == null) return;
      qtdMais = lerQuantidade(q);
      if (!qtdMais) return toast('Quantidade inválida.');
    }
    await salvarInvestimentos(state.investimentos.map(x => (x.id === id ? atualizarInvestimento(x, { atualCents: x.atualCents + v, aporteCents: v, qtdMais }) : x)));
    toast(`Aporte de ${formatBRL(v)} anotado.`);
  } catch (err) {
    toast(err.message);
  }
}

export function itemConta(a) {
  const bal = accountBalance(a, state.expenses, state.incomes, state.transferencias);
  // 2.5.9: conta internacional mostra tudo na moeda dela
  const moeda = moedaDaConta(a);
  const fmt = c => formatMoeda(c, moeda);
  const saldoDaConta = c => (moeda === 'BRL' ? saldoTxt(c) : saldoVisivel() ? fmt(c) : `${MOEDAS_CONTA[moeda].simbolo} ••••`);
  const desde = new Date(a.balanceAt).toLocaleDateString('pt-BR');
  const reforca = a.reforcaCartaoId && state.accounts.find(c => c.id === a.reforcaCartaoId);
  // etiquetas (13/11): o que essa conta é, quanto rende, se aumenta limite, se o dinheiro é de outra pessoa
  const tags = [
    a.rendeCdiPct ? `<span class="tag rende">rende ${esc(textoRendeCdi(a, formatBRL))}</span>` : '', // 2.8.6.2: com faixa
    reforca ? `<span class="tag reforca">aumenta o limite do ${esc(accountLabel(reforca))}</span>` : '',
    a.paraQuem ? `<span class="tag outro">guardado pra ${esc(a.paraQuem)}</span>` : '',
    a.papel || a.papelNota ? `<span class="tag papel">${esc(textoPapel(a, state.categories))}</span>` : '', // 2.5.2
    (() => { const p = folgaDoPiso(a, bal); if (!p) return '';
      return `<span class="tag ${p.abaixo ? 'piso-abaixo' : p.perto ? 'piso-perto' : 'piso-ok'}">${p.abaixo ? 'abaixo do piso' : `piso ${saldoVisivel() ? formatBRL(p.pisoCents) : '••••'}`}${!p.abaixo && saldoVisivel() ? ` · folga ${formatBRL(p.folgaCents)}` : ''}</span>`; })(),
  ].join('');
  return `
    <li class="${a.paraQuem ? 'de-outro' : ''}"><details class="conta-det"${contasAbertas.has(a.id) ? ' open' : ''} data-conta-det="${esc(a.id)}">
      <summary class="account-head"><strong>${iconeConta(a)} ${esc(accountLabel(a))}${moeda !== 'BRL' ? ` <span class="tag moeda">${esc(moeda)}</span>` : ''}</strong><span class="num ${bal < 0 && saldoVisivel() ? 'bad' : ''}">${saldoDaConta(bal)}</span></summary>
      ${tags ? `<div class="tags">${tags}</div>` : ''}
      <small class="muted">${saldoVisivel() ? `Saldo informado ${fmt(a.balanceCents)} em ${desde}${bal !== a.balanceCents ? ', mais os lançamentos desde então' : ''}.` : `Saldo atualizado em ${desde}. Toque no olhinho pra ver os valores.`}${a.paraQuem ? ' Não entra no seu saldo total.' : ''}${(() => { const r = saldoVisivel() && rendeuDesde(a, bal, cdiEmUso(state.perfil, state.mercado)?.valor); return r ? ` Pelo CDI, rendeu uns ${formatBRL(r.cents)} desde então (estimativa, antes do imposto): quando conferir no banco, atualize o saldo.` : ''; })()}</small>
      ${(() => { const i = infoDoBanco(a.bank); return i?.fechado ? `<small class="bad" style="display:block;margin-top:6px">⚠️ ${esc(i.como)}</small>` : ''; })()}${/* 3.1.2.2: conta em banco liquidado (Will Bank) avisa */''}
      <div class="account-actions">
        <button class="ghost" data-acc-update="${esc(a.id)}">Atualizar saldo</button>
        ${/* 3.1.2.1 (pendência do JF): recarga direto no cartão de transporte, sem ir ao Chat digitar */''}${ehCartaoTransporte(a) ? `<button class="ghost" data-acc-recarga="${esc(a.id)}">Recarregar</button>` : ''}
        <button class="ghost" data-acc-partida="${esc(a.id)}">Já tinha antes</button>
        ${moeda === 'BRL' ? `<button class="ghost" data-extrato="${esc(a.id)}">Importar extrato</button>` : ''}
        <button class="ghost" data-acc-edit="${esc(a.id)}">Editar</button>
        <button class="ghost" data-acc-del="${esc(a.id)}">Remover</button>
      </div>
    </details></li>`;
}

// conta aberta continua aberta quando a lista é redesenhada
export const contasAbertas = new Set();

export const raioXAberto = new Set();

// 14/11 (Anne): banco fechado de começo; 1º toque mostra as contas dele, 2º abre a conta por dentro
export const bancosAbertos = new Set();

export function raioXDoBanco(g) {
  // CDI: o mais recente entre o que a pessoa digitou e o do servidor (mercado, atualizado todo dia útil)
  // 2.5.8: a mesma regra da conversa (cdiEmUso, no motor)
  const fonte = cdiEmUso(state.perfil, state.mercado);
  const cdi = fonte?.valor || null;
  // data do CDI (achado do GPT, 13/11): a taxa muda; depois de 30 dias avisa que pode estar velha
  const cdiEm = fonte?.em || null;
  const cdiVelho = !!(cdi && (!cdiEm || Date.now() - cdiEm > 30 * 864e5));
  const linhas = g.contas.map(a => {
    if (a.tipo === 'cartao') {
      const r = raioXCartao(a, state.accounts, state.expenses, state.incomes, state.transferencias);
      const f = faturaDoCartao(comReforco(a, state.accounts, state.expenses, state.incomes, state.transferencias), state.expenses, toISODate());
      return `<li class="rx-cartao"><strong>${ic('a-cartao')} ${esc(accountLabel(a))}</strong>
        <dl class="rx-conta">
          <dt>Limite do próprio cartão</dt><dd>${formatBRL(r.limiteCartaoCents)}</dd>
          ${r.cofrinhos.map(c => `<dt>+ do cofrinho ${esc(accountLabel(c.conta))}</dt><dd>${formatBRL(c.saldoCents)}</dd>`).join('')}
          <dt class="soma">= Limite que você vê</dt><dd class="soma">${formatBRL(r.limiteTotalCents)}</dd>
          <dt>Já usado</dt><dd>${formatBRL(f.usadoCents)}</dd>
          <dt>Livre agora</dt><dd>${formatBRL(f.disponivelCents)}</dd>
        </dl>
        ${r.cofrinhos.length ? `<small class="muted">Se tirar dinheiro do cofrinho, o limite diminui junto.</small>` : '<small class="muted">Nenhum cofrinho aumenta esse limite. Se um aumenta, toque em Editar no cofrinho.</small>'}</li>`;
    }
    const bal = accountBalance(a, state.expenses, state.incomes, state.transferencias);
    const rende = rendimentoEstimado(bal, pctCdiDoSaldo(a, bal), cdi); // 2.8.6.2: faixa (até R$ X um %, acima outro)
    const reforca = a.reforcaCartaoId && state.accounts.find(c => c.id === a.reforcaCartaoId);
    return `<li><strong>${iconeConta(a)} ${esc(accountLabel(a))}</strong>
      <dl class="rx-conta">
        <dt>O que é</dt><dd>${esc(TIPOS_CONTA[a.subtipo || 'corrente'] || 'Conta')}</dd>
        <dt>Saldo</dt><dd>${formatBRL(bal)}</dd>
        <dt>Rendimento</dt><dd>${a.rendeCdiPct ? `${esc(textoRendeCdi(a, formatBRL))}${rende ? ` · ~${formatBRL(rende.mesCents)} por mês` : ''}` : '<span class="muted">não informado</span>'}</dd>
        ${(() => { const r = rendeuDesde(a, bal, cdi); return r ? `<dt>Rendeu desde ${new Date(a.balanceAt).toLocaleDateString('pt-BR')}</dt><dd>~${formatBRL(r.cents)} <small class="muted">(${r.diasUteis} ${r.diasUteis === 1 ? 'dia útil' : 'dias úteis'}, antes do imposto)</small></dd>` : ''; })()}
        ${a.rendeuPrint ? `<dt>No app do banco</dt><dd>${esc(a.rendeuPrint.texto || `Rendeu ${formatBRL(a.rendeuPrint.cents)}`)} <small class="muted">(print de ${new Date(a.rendeuPrint.em).toLocaleDateString('pt-BR')})</small></dd>` : ''}
        ${reforca ? `<dt>Aumenta o limite de</dt><dd>${esc(accountLabel(reforca))}</dd>` : ''}
        ${a.guardaCompra ? `<dt>Guarda a cada compra</dt><dd>${formatBRL(a.guardaCompra.valorCents)} ${esc(QUANDO_GUARDA[a.guardaCompra.quando] || '')}</dd>` : ''}
        <dt>De quem é</dt><dd>${a.paraQuem ? `de ${esc(a.paraQuem)} (fora do seu saldo)` : 'seu'}</dd>
      </dl></li>`;
  }).join('');
  const temCdi = g.contas.some(a => a.rendeCdiPct);
  // 3.5.1 (JF, 08/12, "Gastos de dezembro" do Mercado Pago): quanto saiu deste banco no mês, por categoria. Sem animação
  // (regra do celular batata): barras paradas, desenhadas uma vez
  const mes = monthKey(toISODate());
  const gb = gastosDoBanco(g.contas.map(a => a.id), state.expenses, mes);
  const nomeMes = new Date(`${mes}-15T12:00:00`).toLocaleDateString('pt-BR', { month: 'long' });
  const [top, ...resto] = gb.categorias;
  const cat = id => catById(id) || { id: 'outros', name: 'Outros', emoji: '' };
  const gastos = `<section class="rx-gastos" aria-label="Gastos de ${nomeMes} no ${esc(g.bank)}">
      <p class="rx-gastos-tit">Gastos de ${nomeMes} no ${esc(g.bank)}</p>
      <p class="rx-gastos-total num">${formatBRL(gb.totalCents)}</p>
      ${top ? `<div class="rx-top" style="--cor-cat:${corCategoria(top.categoryId)}"><span>${icCat(cat(top.categoryId))} ${esc(cat(top.categoryId).name)}<small class="num">${formatBRL(top.cents)}</small></span><b class="num">${top.pct}%</b></div>
      ${resto.length ? (() => {
        // como no Mercado Pago: até 3 à mostra; o resto em "Outras categorias", que abre com um toque (sem JS, <details>)
        const li = c => `<li style="--cor-cat:${corCategoria(c.categoryId)};--pct:${Math.max(2, c.pct)}%"><span>${icCat(cat(c.categoryId))} ${esc(cat(c.categoryId).name)}</span><span class="num">${formatBRL(c.cents)} · ${c.pct}%</span></li>`;
        const vis = resto.length > 4 ? resto.slice(0, 3) : resto, outras = resto.length > 4 ? resto.slice(3) : [];
        return `<ul class="rx-cats">${vis.map(li).join('')}</ul>${outras.length ? `<details class="rx-outras"><summary>Outras categorias <small>(${outras.length})</small><span class="num">${formatBRL(outras.reduce((t, c) => t + c.cents, 0))}</span></summary><ul class="rx-cats">${outras.map(li).join('')}</ul></details>` : ''}`;
      })() : ''}`
    : `<p class="muted small">Nenhum gasto anotado neste banco em ${nomeMes}.</p>`}
    </section>`;
  // 16/11 (JF): com o raio-X aberto, as linhas de sempre (cartão, saldo, botões) somem pra não repetir; o aviso diz como voltar
  return `<div class="raio-x" id="rx-${esc(g.bank)}">
    ${gastos}
    <ul class="rx-lista">${linhas}</ul>
    <p class="muted small rx-dica">Pra lançar, atualizar o saldo ou remover, feche o raio-X.</p>
    ${temCdi ? `<p class="rx-cdi muted${cdiVelho ? ' velho' : ''}">${cdi ? `Estimativa com o CDI de ${String(cdi).replace('.', ',')}% ao ano${cdiEm ? `, informado em ${new Date(cdiEm).toLocaleDateString('pt-BR')}` : ''}.${cdiVelho ? ' Faz mais de um mês: confira se mudou.' : ''}` : 'Pra eu estimar quanto rende, me diga o CDI de hoje.'} <button type="button" class="ghost small" data-cdi>${cdi ? 'Mudar o CDI' : 'Informar o CDI'}</button></p>` : ''}
  </div>`;
}

export function abrirEditarConta(id) {
  const a = state.accounts.find(x => x.id === id);
  if (!a) return;
  const dlg = $('#conta-dialog');
  dlg.dataset.id = id;
  $('#cd-titulo').textContent = a.tipo === 'cartao' ? `${accountLabel(a)}: pra que uso?` : `Editar ${accountLabel(a)}`;
  $('#cd-apelido').value = a.nickname || '';
  // 2.5.2 (JF, 04/12): o papel (faz tudo, só mercado, coringa…); no cartão, só isso e o apelido
  $('#cd-papel').innerHTML = '<option value="">Não sei / sem papel</option>' + Object.entries(PAPEIS_CONTA).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('');
  $('#cd-papel').value = a.papel || '';
  $('#cd-papel-cat').innerHTML = state.categories.filter(c => c.id !== 'outros').map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  $('#cd-papel-cat').value = a.papelCat || 'mercado';
  $('#cd-papel-nota').value = a.papelNota || '';
  $('#cd-so-conta').hidden = a.tipo === 'cartao';
  $('#cd-tipo').value = a.subtipo || 'corrente';
  const cartoes = state.accounts.filter(c => c.tipo === 'cartao');
  $('#cd-reforca').innerHTML = '<option value="">Não aumenta limite</option>' + cartoes.map(c => `<option value="${esc(c.id)}">${esc(accountLabel(c))}</option>`).join('');
  $('#cd-reforca').value = a.reforcaCartaoId || '';
  // guardar a cada compra (16/11): a conta de origem é do mesmo banco primeiro
  const origens = state.accounts.filter(c => c.tipo !== 'cartao' && c.id !== a.id && !c.paraQuem)
    .sort((x, y) => (y.bank === a.bank) - (x.bank === a.bank));
  $('#cd-guarda-origem').innerHTML = origens.map(c => `<option value="${esc(c.id)}">${esc(accountLabel(c))}</option>`).join('');
  $('#cd-guarda').checked = !!a.guardaCompra;
  $('#cd-guarda-valor').value = a.guardaCompra ? centsToInput(a.guardaCompra.valorCents) : '';
  if (a.guardaCompra) $('#cd-guarda-origem').value = a.guardaCompra.origemId;
  $('#cd-guarda-quando').value = a.guardaCompra?.quando || 'todas';
  $('#cd-cdi').value = a.rendeCdiPct ? String(a.rendeCdiPct).replace('.', ',') : '';
  // 2.8.6.2 (André, 10/12): faixa do rendimento (Mercado Pago: 130% até R$ 10 mil, 120% acima)
  $('#cd-cdi-ate').value = a.rendeFaixa ? centsToInput(a.rendeFaixa.ateCents) : '';
  $('#cd-cdi-acima').value = a.rendeFaixa ? String(a.rendeFaixa.pctAcima).replace('.', ',') : '';
  // 2.5.9: conta em dólar/euro não rende CDI (o motor já zera); o campo some pra não confundir
  $('#cd-cdi').closest('.field').hidden = contaInternacional(a);
  $('#cd-faixa').hidden = contaInternacional(a);
  $('#cd-piso').value = a.pisoCents ? centsToInput(a.pisoCents) : '';
  $('#cd-outro').checked = !!a.paraQuem;
  $('#cd-quem').value = a.paraQuem || '';
  $('#cd-erro').hidden = true;
  mostrarCamposConta();
  dlg.returnValue = '';
  dlg.showModal();
}

export function mostrarCamposConta() {
  $('#cd-papel-cat-campo').hidden = $('#cd-papel').value !== 'categoria';
  $('#cd-reforca-campo').hidden = $('#cd-tipo').value !== 'cofrinho' || !state.accounts.some(c => c.tipo === 'cartao');
  $('#cd-guarda-campo').hidden = $('#cd-tipo').value !== 'cofrinho' || !$('#cd-guarda-origem').options.length;
  $('#cd-guarda-det').hidden = !$('#cd-guarda').checked;
  $('#cd-quem-campo').hidden = !$('#cd-outro').checked;
}

export async function salvarConta(ev) {
  if (ev.submitter?.value !== 'ok') return;
  ev.preventDefault();
  const dlg = $('#conta-dialog');
  const a = state.accounts.find(x => x.id === dlg.dataset.id);
  if (!a) return dlg.close();
  try {
    const papel = { papel: $('#cd-papel').value, papelCat: $('#cd-papel-cat').value, papelNota: $('#cd-papel-nota').value };
    if (a.tipo === 'cartao') { // 2.5.2: cartão só muda apelido e papel
      const novo = definirPapel({ ...a, nickname: $('#cd-apelido').value.trim().slice(0, 30) || undefined }, papel, { categories: state.categories });
      if (!novo.nickname) delete novo.nickname;
      await db.put(db.STORES.accounts, novo);
      state.accounts = state.accounts.map(x => (x.id === novo.id ? novo : x));
      dlg.close();
      renderContas(); renderLancar(); renderizar();
      return toast(novo.papel ? `Anotado: ${accountLabel(novo)} é ${textoPapel(novo, state.categories)}.` : `${accountLabel(novo)} atualizado.`);
    }
    const cdiTxt = $('#cd-cdi').value.trim().replace(',', '.').replace('%', '');
    if (cdiTxt && !Number.isFinite(Number(cdiTxt))) throw new Error('Rendimento: só o número, ex.: 102.');
    // 2.8.6.2: faixa opcional; os dois campos juntos ou nenhum
    const ateTxt = $('#cd-cdi-ate').value.trim(), acimaTxt = $('#cd-cdi-acima').value.trim().replace(',', '.').replace('%', '');
    let rendeFaixa = null;
    if (ateTxt || acimaTxt) {
      const ate = parseAmount(ateTxt);
      if (!cdiTxt) throw new Error('Faixa: primeiro diga quanto rende (% do CDI) até esse valor.');
      if (ate == null || ate <= 0 || !acimaTxt || !Number.isFinite(Number(acimaTxt))) throw new Error('Faixa: preencha até quanto (ex.: 10.000,00) e quanto rende acima (ex.: 120).');
      rendeFaixa = { ateCents: ate, pctAcima: Number(acimaTxt) };
    }
    if ($('#cd-outro').checked && !$('#cd-quem').value.trim()) throw new Error('De quem é esse dinheiro?');
    const pisoTxt = $('#cd-piso').value.trim();
    const piso = pisoTxt ? parseAmount(pisoTxt) : null;
    if (pisoTxt && piso == null) throw new Error('Piso: digite um valor, ex.: 2.000,00.');
    let guardaCompra = null;
    if ($('#cd-tipo').value === 'cofrinho' && $('#cd-guarda').checked) {
      const v = parseAmount($('#cd-guarda-valor').value.trim());
      if (v == null || v <= 0) throw new Error('Quanto guardar a cada compra? Ex.: 5,00.');
      guardaCompra = { valorCents: v, origemId: $('#cd-guarda-origem').value, quando: $('#cd-guarda-quando').value };
    }
    const novo = definirPapel(editarConta(a, {
      pisoCents: piso, guardaCompra,
      nickname: $('#cd-apelido').value, subtipo: $('#cd-tipo').value, reforcaCartaoId: $('#cd-reforca').value || null,
      rendeCdiPct: cdiTxt ? Number(cdiTxt) : null, rendeFaixa, paraQuem: $('#cd-outro').checked ? $('#cd-quem').value : '',
    }, { accounts: state.accounts }), papel, { categories: state.categories });
    await db.put(db.STORES.accounts, novo);
    state.accounts = state.accounts.map(x => (x.id === novo.id ? novo : x));
    dlg.close();
    renderContas(); renderLancar(); renderizar();
    toast(`${accountLabel(novo)} atualizada.`);
  } catch (e) {
    $('#cd-erro').textContent = e.message;
    $('#cd-erro').hidden = false;
  }
}

export async function informarCdi() {
  const atual = state.perfil?.cdiAnualPct;
  const r = await perguntar('CDI de hoje, em % ao ano (ex.: 10,65). Confira no site do Banco Central ou no app do seu banco.', atual ? String(atual).replace('.', ',') : '', { tipo: 'decimal', titulo: 'CDI de hoje', rotulo: '% ao ano', ok: 'Salvar' }); // 3.0.5
  if (r == null) return;
  const v = Number(r.trim().replace(',', '.').replace('%', ''));
  if (!(v > 0 && v < 100)) return toast('Digite só o número, ex.: 10,65.');
  state.perfil = { ...(state.perfil || {}), cdiAnualPct: Math.round(v * 100) / 100, cdiEm: Date.now() };
  await db.setMeta('perfil', state.perfil);
  renderContas();
  toast(`CDI anotado: ${String(state.perfil.cdiAnualPct).replace('.', ',')}% ao ano.`);
}

// 2.4.0 (JF, 04/12, visto no Mercado Pago): "Você usou R$ X do limite dos cartões em N bancos", a barra do total e cada
// cartão com a cor do banco. Tocar num cartão abre o banco dele na lista (lá ficam a fatura e os botões).
function renderResumoCartoes() {
  const r = resumoCartoes(state.accounts, state.expenses, state.incomes, state.transferencias, toISODate());
  $('#cartoes-card').hidden = !r.itens.length && !r.lojas.length;
  if (!r.itens.length && !r.lojas.length) return;
  const cls = p => (p >= 100 ? 'cheio' : p >= 80 ? 'alto' : '');
  $('#res-cartoes').textContent = r.itens.length ? `${saldoTxt(r.usadoCents)} de ${saldoTxt(r.limiteCents)}` : `${r.lojas.length} de loja`;
  // 2.5.9.2 (JF, 07/12): o total é só dos cartões de banco; os de loja e o crediário aparecem embaixo, à parte
  const linha = i => {
    const tema = temaBanco(i.bank === 'Outro' ? i.nome : i.bank);
    return `<li><button type="button" class="cartao-linha" data-cartao-banco="${esc(i.bank)}" style="--banco-cor:${tema.cor};--banco-fundo:${tema.fundo};--banco-letra:${tema.letra}">
      <span class="cartao-mini" aria-hidden="true">${tema.marca || esc(tema.sigla)}</span>
      <span class="cartao-info"><strong>${esc(i.nome.replace(/ · Cartão$/, ''))}</strong>${i.atrasada ? '<small class="bad">Fatura vencida</small>' : `<small class="muted">${i.pct}% usado</small>`}</span>
      <span class="cartao-num"><strong class="num">${saldoTxt(i.usadoCents)}</strong><small class="muted">de ${saldoTxt(i.limiteCents)}</small></span>
      <span class="limite-bar fina ${cls(i.pct)}" aria-hidden="true"><i style="width:${Math.min(100, i.pct)}%"></i></span>
    </button></li>`;
  };
  $('#cartoes-resumo').innerHTML = `${r.itens.length ? `
    <p class="cartoes-titulo">Você usou <b>${saldoTxt(r.usadoCents)}</b> do limite ${r.itens.length === 1 ? 'do cartão' : `dos cartões${r.bancos > 1 ? ` em ${r.bancos} bancos` : ''}`}</p>
    <div class="limite-bar ${cls(r.pct)}" role="img" aria-label="${r.pct}% do limite total usado"><i style="width:${Math.min(100, r.pct)}%"></i></div>
    <p class="muted cartoes-total">Limite total de ${saldoTxt(r.limiteCents)} · sobram ${saldoTxt(r.disponivelCents)}${r.lojas.length ? ' (só cartões de banco)' : ''}</p>
    <ul class="cartoes-lista">${r.itens.map(linha).join('')}</ul>` : ''}${linhaExposicao()}${r.lojas.length ? `
    <p class="cartoes-titulo cartoes-loja">Cartões de loja e crediário <small class="muted">(fora do total)</small></p>
    <ul class="cartoes-lista">${r.lojas.map(linha).join('')}</ul>` : ''}`;
}

// 2.9.1 (auditoria do GPT): quanto o crédito pesa na renda, separando o que dá pra gastar (limite) do que já deve
function linhaExposicao() {
  const e = exposicaoCredito(state.accounts, state.expenses, state.incomes, state.transferencias, toISODate());
  if (!e || (!e.realCents && !e.limiteCents)) return '';
  const renda = e.rendaCents ? ` (${e.rendaDoMesPassado ? 'renda do mês passado' : 'renda do mês'}: ${saldoTxt(e.rendaCents)})` : '';
  const real = e.pctReal != null ? `<b class="${e.nivel === 'alto' ? 'bad' : ''}">${e.pctReal}% da renda</b>` : '<span class="muted">anote uma entrada pra ver o %</span>';
  return `<p class="muted small exposicao-credito" data-nivel="${e.nivel || ''}">Já deve nos cartões: <b>${saldoTxt(e.realCents)}</b> (${real})${e.parcelasCents ? `, ${saldoTxt(e.parcelasCents)} disso em parcelas futuras` : ''}.${e.pctPotencial != null && e.limiteCents ? ` Se usasse todo o limite, seriam ${e.pctPotencial}% da renda.` : ''}${renda}</p>`;
}

// 2.6.1 (JF, 07/12, ideia do PicPay): a barra dividida com a cor de cada banco e a lista com quanto e quantos %
function renderDistribuicao() {
  const d = distribuicaoDosSaldos(state.accounts, state.expenses, state.incomes, state.transferencias);
  $('#dist-card').hidden = !d.itens.length;
  if (!d.itens.length) return;
  $('#res-dist').textContent = `${d.itens.length} ${d.itens.length === 1 ? 'banco' : 'bancos'}`;
  const pct = p => `${String(p).replace('.', ',')}%`;
  const cor = i => temaBanco(i.bank === 'Outro' ? i.nome : i.bank);
  $('#dist-resumo').innerHTML = `
    <p class="cartoes-titulo">Seu dinheiro em reais: <b>${saldoTxt(d.totalCents)}</b></p>
    <div class="dist-barra" role="img" aria-label="${esc(d.itens.map(i => `${i.nome} ${pct(i.pct)}`).join(', '))}">${d.itens.map(i => `<i style="width:${i.pct}%;background:${cor(i).cor}"></i>`).join('')}</div>
    <ul class="cartoes-lista">${d.itens.map(i => {
    const tema = cor(i);
    return `<li><button type="button" class="cartao-linha" data-cartao-banco="${esc(i.bank)}" style="--banco-cor:${tema.cor};--banco-fundo:${tema.fundo};--banco-letra:${tema.letra}">
        <span class="cartao-mini" aria-hidden="true">${tema.marca || esc(tema.sigla)}</span>
        <span class="cartao-info"><strong>${esc(i.nome)}</strong><small class="muted">${i.contas === 1 ? '1 conta' : `${i.contas} contas`}</small></span>
        <span class="cartao-num"><strong class="num">${saldoTxt(i.cents)}</strong><small class="muted">${pct(i.pct)}</small></span>
        <span class="limite-bar fina" aria-hidden="true"><i style="width:${Math.min(100, i.pct)}%;background:${tema.cor}"></i></span>
      </button></li>`;
  }).join('')}</ul>
    <p class="muted small">Só contas em reais com saldo positivo. Cartão, conta no vermelho e dinheiro guardado pra outra pessoa ficam de fora.</p>`;
}

export function itemCartao(a) {
  const f = faturaDoCartao(comReforco(a, state.accounts, state.expenses, state.incomes, state.transferencias), state.expenses, toISODate());
  // 2.3.5.9 (André): o que já está agendado, mês a mês (pelo mês em que a fatura vence)
  const proximas = faturasFuturas(a, state.expenses, toISODate());
  const cls = f.pct >= 100 ? 'cheio' : f.pct >= 80 ? 'alto' : '';
  const dia = iso => `${iso.slice(8)}/${iso.slice(5, 7)}`;
  const sit = f.pct >= 100 ? ['critico', 'Limite crítico'] : f.pct >= 80 ? ['atencao', 'Atenção'] : ['saudavel', 'Saudável'];
  return `
    <li class="cartao-item">
      <div class="account-head"><strong>${ic('a-cartao')} ${esc(accountLabel(a))} <span class="sit-limite ${sit[0]}">${sit[1]}</span>${a.papel || a.papelNota ? ` <span class="tag papel">${esc(textoPapel(a, state.categories))}</span>` : ''}</strong><span class="num ${f.pct >= 100 ? 'bad' : ''}">${formatBRL(f.disponivelCents)} livre</span></div>${f.reforcoCents ? `<small class="muted">Limite ${formatBRL(a.limiteCents)} + ${formatBRL(f.reforcoCents)} do cofrinho.</small>` : ''}
      <div class="limite-bar ${cls}" role="img" aria-label="${f.pct}% do limite usado"><i style="width:${Math.min(100, Math.max(0, f.pct))}%"></i></div>
      <small class="muted">Usado ${formatBRL(f.usadoCents)} de ${formatBRL(f.limiteCents)} (${f.pct}%). Fatura aberta ${formatBRL(f.abertaCents)}, fecha ${dia(f.fechamento)}.${f.fechadaCents ? ` Fatura fechada ${formatBRL(f.fechadaCents)} vence ${dia(f.vencimento)}.` : ''}${f.futurasCents ? ` Parcelas das próximas faturas: ${formatBRL(f.futurasCents)}${f.presoFuturoCents ? ` (${formatBRL(f.presoFuturoCents)} preso no limite)` : ''}.` : ''}</small>
      ${proximas.length ? `<small class="muted proximas-faturas">Próximas faturas (já parcelado): ${proximas.map(p => `${esc(monthLabel(p.mes).split(' ')[0].slice(0, 3))} ${formatBRL(p.valorCents)}`).join(' · ')}</small>` : ''}
      ${f.atrasada ? `<small class="bad">A fatura de ${formatBRL(f.fechadaCents)} venceu dia ${dia(f.vencimento)}. Já pagou? Marca aqui que ela sai do limite.</small>` : ''}
      <div class="account-actions">
        <button class="ghost" data-compra-cartao="${esc(a.id)}">＋ Lançar compra neste cartão</button>
        <button class="ghost" data-cartao-ajustar="${esc(a.id)}">Atualizar com o app do banco</button>
        <button class="ghost" data-acc-edit="${esc(a.id)}">Pra que uso?</button>
        <button class="ghost" data-extrato="${esc(a.id)}">Importar extrato</button>
        ${f.fechadaCents > 0 ? `<button class="ghost" data-fatura-paga="${esc(a.id)}">Paguei a fatura</button>` : ''}
        <button class="ghost" data-acc-del="${esc(a.id)}">Remover</button>
      </div>
    </li>`;
}

export function compraNoCartao(id) {
  document.querySelector('input[name="kind"][value="gasto"]').checked = true;
  state.kind = 'gasto';
  state.forma = 'credito';
  location.hash = 'lancar';
  renderLancar();
  const sel = $('#account-select');
  if ([...sel.options].some(o => o.value === id)) sel.value = id;
  setTimeout(() => $('#amount').focus(), 50);
}

export async function marcarFaturaPaga(id) {
  const cartao = state.accounts.find(a => a.id === id);
  if (!cartao) return;
  const f = faturaDoCartao(comReforco(cartao, state.accounts, state.expenses, state.incomes, state.transferencias), state.expenses, toISODate());
  if (!await confirmar(`Marcar a fatura de ${formatBRL(f.fechadaCents)} do ${accountLabel(cartao)} como paga?`)) return;
  const novo = { ...cartao, faturaPagaAte: f.ultimoFechamento };
  await db.put(db.STORES.accounts, novo);
  state.accounts = state.accounts.map(a => (a.id === id ? novo : a));
  renderizar();
  toast(`Pronto, anotei: fatura do ${accountLabel(cartao)} paga.`);
}

// 2.4.2 (JF, 04/12): depois do "Começar do zero" o "já usado" dos cartões zera; aqui a pessoa põe o que o banco mostra
export async function ajustarCartaoPeloBanco(id) {
  const c = state.accounts.find(a => a.id === id);
  if (!c) return;
  const f = faturaDoCartao(comReforco(c, state.accounts, state.expenses, state.incomes, state.transferencias), state.expenses, toISODate());
  const u = await perguntar(`Quanto o app do banco diz que está usado do limite hoje? (ex.: 431,00)`, centsToInput(Math.max(0, f.usadoCents)), { tipo: 'valor', titulo: accountLabel(c), rotulo: 'Usado (R$)', ok: 'Próximo' }); // 3.0.5
  if (u == null) return;
  const usado = u.trim() ? parseAmount(u) : 0;
  if (usado == null) return toast('Digite só o valor, ex.: 431,00.');
  const l = await perguntar('E o limite total do cartão? (deixe assim se não mudou)', centsToInput(c.limiteCents), { tipo: 'valor', titulo: accountLabel(c), rotulo: 'Limite (R$)', ok: 'Salvar' }); // 3.0.5
  if (l == null) return;
  const limite = parseAmount(l);
  try {
    const novo = ajustarCartao(c, { usadoCents: usado, limiteCents: limite || c.limiteCents }, state.expenses);
    await db.put(db.STORES.accounts, novo);
    state.accounts = state.accounts.map(a => (a.id === id ? novo : a));
    renderContas(); renderizar();
    toast(`Pronto: ${accountLabel(novo)} com ${formatBRL(usado)} usado de ${formatBRL(novo.limiteCents)}.`);
  } catch (e) {
    toast(e.message);
  }
}

export async function onAddCartao(ev) {
  ev.preventDefault();
  const err = $('#card-error');
  err.hidden = true;
  try {
    const limite = parseAmount($('#card-limite').value);
    if (!limite) throw new Error($('#card-modalidade').value === 'parcelado' ? 'Qual o limite do crediário? (está no app da loja ou do banco)' : 'Qual o limite do cartão?');
    const usado = $('#card-usado').value.trim() ? parseSignedAmount($('#card-usado').value) : 0;
    if (usado == null || usado < 0) throw new Error('O valor já usado está estranho.');
    const c = createCartao({ bank: $('#card-bank').value, nickname: $('#card-nick').value, limiteCents: limite, fechamentoDia: Number($('#card-fecha').value), vencimentoDia: Number($('#card-vence').value), usadoCents: usado, modalidade: $('#card-modalidade').value });
    await db.put(db.STORES.accounts, c);
    state.accounts.push(c);
    for (const id of ['#card-nick', '#card-limite', '#card-fecha', '#card-vence', '#card-usado']) $(id).value = '';
    renderContas();
    renderLancar();
    renderizar();
    toast(`${c.modalidade === 'parcelado' ? 'Crediário' : 'Cartão'} ${accountLabel(c)} adicionado. Ao lançar, escolha ele em "Conta".`);
  } catch (e) {
    err.textContent = e.message;
    err.hidden = false;
  }
}

// 2.9.9.4: saldo em app (iFood, Uber, pedágio, vale-presente) usa o ícone do celular de recibo
export const ICONE_CONTA = { corrente: 'i-contas', poupanca: 'a-poupanca', cofrinho: 'e-outros', app: 'i-recibo', cartao: 'a-cartao' };

export const iconeConta = a => ic(ICONE_CONTA[a.tipo === 'cartao' ? 'cartao' : a.subtipo || 'corrente']);

export function opcoesDeConta(filtro = () => true) {
  return '<option value="">Sem conta</option>' + agruparPorBanco(state.accounts.filter(filtro)).map(g =>
    `<optgroup label="${esc(g.bank)}">${g.contas.map(a => `<option value="${esc(a.id)}">${esc(accountLabel(a))}</option>`).join('')}</optgroup>`).join('');
}

export function renderFormConta() {
  // 2.5.9: moeda da conta: o símbolo do saldo acompanha, e conta lá fora não aumenta limite de cartão daqui
  const moeda = $('#bank-moeda')?.value || 'BRL';
  if ($('#bank-balance-simbolo')) $('#bank-balance-simbolo').textContent = MOEDAS_CONTA[moeda]?.simbolo || 'R$';
  if ($('#bank-moeda-dica')) $('#bank-moeda-dica').hidden = moeda === 'BRL';
  // 2.9.9.4 (JF, 13/12): escolheu iFood, Uber, Sem Parar…: o tipo já vira "Saldo em app" (e volta se trocar o banco)
  const ehApp = ehBancoDeSaldo($('#bank-select').value); // 3.0.9: cartão de ônibus também
  if (ehApp && $('#bank-subtipo').value === 'corrente') $('#bank-subtipo').value = 'app';
  else if (!ehApp && $('#bank-subtipo').value === 'app') $('#bank-subtipo').value = 'corrente';
  const cofrinho = $('#bank-subtipo').value === 'cofrinho' && moeda === 'BRL';
  const cartoes = state.accounts.filter(a => a.tipo === 'cartao');
  $('#bank-reforco-field').hidden = !cofrinho || !cartoes.length;
  $('#bank-reforco-cartao').innerHTML = cartoes.map(a => `<option value="${esc(a.id)}">${esc(accountLabel(a))}</option>`).join('');
  const doBanco = cartoes.find(a => a.bank === $('#bank-select').value);
  if (doBanco) $('#bank-reforco-cartao').value = doBanco.id;
}

export async function onAddAccount(ev) {
  ev.preventDefault();
  const err = $('#account-error');
  err.hidden = true;
  try {
    const bal = parseSignedAmount($('#bank-balance').value);
    if (bal == null) throw new Error('Digite o saldo atual (pode ser 0).');
    const subtipo = $('#bank-subtipo').value;
    const reforcaCartaoId = subtipo === 'cofrinho' && $('#bank-reforco').checked ? $('#bank-reforco-cartao').value || null : null;
    const moeda = $('#bank-moeda')?.value || 'BRL';
    const acc = createAccount({ bank: $('#bank-select').value, nickname: $('#bank-nick').value, balanceCents: bal, subtipo, reforcaCartaoId: moeda === 'BRL' ? reforcaCartaoId : null, moeda });
    await db.put(db.STORES.accounts, acc);
    state.accounts.push(acc);
    $('#bank-nick').value = '';
    $('#bank-balance').value = '';
    $('#bank-subtipo').value = 'corrente';
    if ($('#bank-moeda')) $('#bank-moeda').value = 'BRL';
    $('#bank-reforco').checked = false;
    renderFormConta();
    renderContas();
    renderLancar();
    renderizar();
    toast(`Pronto, anotei: ${accountLabel(acc)}.`);
  } catch (e) {
    err.textContent = e.message;
    err.hidden = false;
  }
}

export async function onUpdateAccount(id) {
  const a = state.accounts.find(x => x.id === id);
  if (!a) return;
  const atual = accountBalance(a, state.expenses, state.incomes, state.transferencias);
  const moeda = moedaDaConta(a);
  const r = await perguntar(`Saldo atual${moeda !== 'BRL' ? ` em ${MOEDAS_CONTA[moeda].simbolo}` : ''}, como está no app do banco:`, centsToInput(atual) || '0', { tipo: 'saldo', titulo: accountLabel(a), rotulo: moeda !== 'BRL' ? `Saldo (${MOEDAS_CONTA[moeda].simbolo})` : 'Saldo (R$)', ok: 'Atualizar' }); // 3.0.5
  if (r == null) return;
  const bal = parseSignedAmount(r);
  if (bal == null) return toast('Valor inválido.');
  // 2.5.9: conta internacional só atualiza o saldo (a diferença não vira gasto em reais sozinha: a moeda é outra)
  if (moeda !== 'BRL') {
    const updFora = { ...a, balanceCents: bal, balanceAt: Date.now() };
    await db.put(db.STORES.accounts, updFora);
    state.accounts = state.accounts.map(x => (x.id === id ? updFora : x));
    renderContas(); renderizar();
    return toast(`Saldo atualizado: ${formatMoeda(bal, moeda)}.`);
  }
  // 15/11 (JF): o saldo do banco não bate com o anotado? O C.A.O.S. avisa e oferece anotar a diferença.
  // A diferença é anotada ANTES do saldo novo, pra já ficar dentro dele (sem contar duas vezes).
  const dif = diferencaDoSaldo(atual, bal);
  let anotou = false;
  // 2.5.2 (JF, 04/12: "eu já tinha um trocadinho na conta… esse saldo não é lançamento"): conta zerada (recomeço) que
  // aparece com mais dinheiro do que o anotado: pergunta primeiro se é o que já estava lá antes (saldo de partida)
  if (dif && dif.tipo !== 'saldo_sem_gasto' && a.balanceCents === 0 && !a.paraQuem
    && await confirmar(`${accountLabel(a)} tem ${formatBRL(dif.valorCents)} a mais do que o anotado.\n\nEsse dinheiro já estava na conta antes dos seus lançamentos (um trocadinho que sobrou)? Se sim, eu guardo como saldo de partida, sem virar entrada.`)) {
    const upd = { ...saldoDePartida(a, dif.valorCents, { expenses: state.expenses, incomes: state.incomes, transferencias: state.transferencias }), partidaPerguntada: true };
    await db.put(db.STORES.accounts, upd);
    state.accounts = state.accounts.map(x => (x.id === id ? upd : x));
    renderContas(); renderizar();
    return toast(`Pronto: ${formatBRL(dif.valorCents)} de saldo de partida em ${accountLabel(a)}. Agora o saldo bate com o banco.`);
  }
  if (dif) {
    narrate([{ type: dif.tipo, accountName: accountLabel(a), valorCents: dif.valorCents }], { ignoreCooldown: true });
    const gasto = dif.tipo === 'saldo_sem_gasto';
    const pergunta = gasto
      ? `${accountLabel(a)} tem ${formatBRL(dif.valorCents)} a menos do que estava anotado. Pode ser um gasto que ficou sem anotar.\n\nQuer anotar ${formatBRL(dif.valorCents)} como gasto (em Outros)? Depois dá pra editar e escolher a categoria.`
      : `${accountLabel(a)} tem ${formatBRL(dif.valorCents)} a mais do que estava anotado. Pode ser uma entrada que ficou sem anotar.\n\nQuer anotar ${formatBRL(dif.valorCents)} como entrada (em Outros)? Depois dá pra editar.`;
    if (await confirmar(pergunta)) {
      const hoje = toISODate();
      if (gasto) {
        const e = createExpense({ amountCents: dif.valorCents, categoryId: 'outros', note: 'Gasto sem anotar (achado ao atualizar o saldo)', date: hoje, accountId: a.id }, { categories: state.categories });
        await db.put(db.STORES.expenses, e);
        state.expenses.push(e);
      } else {
        const i = createIncome({ amountCents: dif.valorCents, sourceId: 'outros', note: 'Entrada sem anotar (achada ao atualizar o saldo)', date: hoje, accountId: a.id });
        await db.put(db.STORES.incomes, i);
        state.incomes.push(i);
      }
      anotou = true;
    }
  }
  const upd = { ...a, balanceCents: bal, balanceAt: Date.now() };
  await db.put(db.STORES.accounts, upd);
  state.accounts = state.accounts.map(x => (x.id === id ? upd : x));
  renderContas();
  renderizar();
  toast(anotou ? 'Saldo atualizado, e a diferença ficou anotada.' : 'Saldo atualizado.');
}

// 2.5.2 (JF, 04/12): "quanto já tinha antes?" — o dinheiro que já estava na conta antes do 1º lançamento (não é entrada)
export async function informarPartida(id, { item = null, perguntando = false } = {}) {
  const a = state.accounts.find(x => x.id === id);
  if (!a || a.tipo === 'cartao') return;
  const texto = perguntando
    ? `${accountLabel(a)} estava zerada aqui no app. Antes desse lançamento, quanto já tinha nela? (um trocadinho que sobrou; deixe vazio se não tinha nada)`
    : `Quanto já tinha em ${accountLabel(a)} antes dos seus lançamentos? (não vira entrada; é o ponto de partida)`;
  const r = await perguntar(texto, perguntando ? '' : centsToInput(a.balanceCents), { tipo: 'saldo', titulo: accountLabel(a), ok: 'Salvar' }); // 3.0.5
  let upd = { ...a, partidaPerguntada: true };
  if (r != null && r.trim()) {
    const v = parseSignedAmount(r);
    if (v == null) return toast('Digite só o valor, ex.: 230,00.');
    upd = { ...saldoDePartida(a, v, { expenses: state.expenses, incomes: state.incomes, transferencias: state.transferencias, desde: item?.date || null }), partidaPerguntada: true };
  }
  await db.put(db.STORES.accounts, upd);
  state.accounts = state.accounts.map(x => (x.id === id ? upd : x));
  renderContas(); renderizar();
  if (upd.balanceCents !== a.balanceCents || r?.trim()) toast(`Anotado: ${formatMoeda(upd.balanceCents, moedaDaConta(a))} já estavam em ${accountLabel(a)}. Saldo agora: ${formatMoeda(accountBalance(upd, state.expenses, state.incomes, state.transferencias), moedaDaConta(a))}.`);
}

export async function onRemoveAccount(id) {
  const a = state.accounts.find(x => x.id === id);
  if (!a || !await confirmar(`Remover ${accountLabel(a)}? Os lançamentos continuam, só deixam de contar no saldo.`, { perigo: true, sim: 'Remover' })) return;
  await db.remove(db.STORES.accounts, id);
  state.accounts = state.accounts.filter(x => x.id !== id);
  // cartão removido: os cofrinhos que aumentavam o limite dele deixam de apontar pra ele (achado do GPT, 13/11)
  for (const c of state.accounts.filter(x => x.reforcaCartaoId === id)) {
    const solto = { ...c, reforcaCartaoId: null };
    await db.put(db.STORES.accounts, solto);
    state.accounts = state.accounts.map(x => (x.id === c.id ? solto : x));
  }
  renderContas();
  renderLancar();
  renderizar();
}

// 2.9.9.8.2 (JF, 15/12, pedido da Amazon "Mastercard terminando em 0019": "ele não pode perguntar em qual cartão foi"):
// liga o final lido no print ao cartão que a pessoa escolheu. Da próxima vez o C.A.O.S. reconhece sem perguntar. Um
// final é de um cartão só: se estava em outro, sai de lá. Fica só no aparelho (e na conta, embaralhado, como o resto).
export async function ligarFinalAoCartao(final, accountId) {
  if (!/^\d{4}$/.test(final || '') || !accountId) return false;
  const alvo = state.accounts.find(a => a.id === accountId);
  if (!alvo || alvo.tipo !== 'cartao' || (alvo.finais || []).includes(final)) return false;
  const mudou = state.accounts.map(a => {
    if (a.id === accountId) return { ...a, finais: [...(a.finais || []), final].slice(-4) };
    if ((a.finais || []).includes(final)) return { ...a, finais: a.finais.filter(f => f !== final) };
    return a;
  });
  for (const a of mudou) if (a !== state.accounts.find(x => x.id === a.id)) await db.put(db.STORES.accounts, a);
  state.accounts = mudou;
  return true;
}
