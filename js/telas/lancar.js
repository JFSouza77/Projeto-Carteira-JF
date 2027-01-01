// Tela de Lançar (16/11, corte do app.js): formulário de gasto e entrada, parcelas, racha, foto, editar e apagar.
// Mudou só de arquivo. Quem grava continua sendo a UI (via db.js).

import { confirmar } from '../pergunta.js';
import { perguntasDoParcelado } from '../caos/parcelado.js'; // 3.1.6.7
import { dicaDaCompra, notaDoPrint, pagamentoDoPrint, assuntoDaDica, notaComProduto, parcelasDoPrint } from '../caos/economia.js'; // 3.2.4: dica de loja no Lançar; 3.2.5: print de app
import { categoriaPeloNome, lerPagamento } from '../caos/conversa.js'; // 3.2.5: forma e banco lidos no print
import { comentarioDaRotina } from '../caos/rotinas.js'; // 3.2.8: rotinas (a feira)
import { printRecusado } from '../caos/recusa.js'; // 3.3.0: compra recusada
import { $, catById, centsToInput, dados, esc, state, renderizar } from '../estado.js';
import { createAccount, partesDoPagamento, contaDoPapel, descricaoAutomatica, ritmoCredito, definirPapel, pedeSaldoDePartida, sugestaoDePapel, textoPapel, fontesDoEspaco, transferenciasNaDataDoGasto, FORMAS_PAGAMENTO, INCOME_SOURCES, accountBalance, accountLabel, comReforco, comValorOriginal, cotacaoDe, sugerirCategoria, moedaDaConta, MOEDAS_CONTA, createExpense, createIncome, createTransferencia, guardarACadaCompra, depoisDoSaldo, detectExpenseEvents, previaDoGasto, dividirIgual, editarLancamento, marcarEstorno, tirarEstorno, faturaDoCartao, formatBRL, gastosRepetidos, juntarNomes, parseAmount, toISODate, valorForaDoComum, valorProprio, parcelasQueFaltam } from '../engine.js';
import * as conta from '../conta.js';
import { corCategoria, corFonte, corForma } from '../cores.js';
import * as db from '../db.js';
import * as ia from '../ia.js';
import * as imagens from '../imagens.js';
import { espacoAtual } from '../espaco.js';
import { separarRepetidos } from '../extrato.js'; // 2.9.9.8.2: o print já anotado avisa
import { informarPartida, ligarFinalAoCartao, opcoesDeConta, renderContas } from './contas.js';
import { rostoEspantado } from '../caos/index.js';
import { ICONE_FORMA, avatares, ic, icCat, icFonte, narrate, setRosto, toast } from '../app.js';
import { eventoOfensiva, ofensivaAgora } from './inicio.js';

// Valor fora do comum (13/11): o C.A.O.S. leva um susto (rosto espantado) e pergunta antes de gravar.
// Era um await confirmar() do navegador; o JF pediu o C.A.O.S. reagindo ("R$ 17 mil na Cacau Show?!").
export function confirmarEspanto(valorCents, ehGasto) {
  const dlg = $('#espanto-dialog');
  const nota = $('#note').value.trim();
  $('#espanto-titulo').textContent = `${formatBRL(valorCents)}?!`;
  $('#espanto-texto').textContent = `${ehGasto ? 'De gasto' : 'De entrada'}${nota ? ` em "${nota}"` : ''}? É bem mais que o seu normal. Confere se não faltou a vírgula dos centavos.`;
  setRosto($('#espanto-face'), rostoEspantado());
  avatares.espanto?.mostrar('surpreso', { imediato: true });
  return new Promise(resolve => {
    dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok'), { once: true });
    dlg.returnValue = '';
    dlg.showModal();
  });
}

export function perguntarContaDoPix(nome, valorCents) {
  const contas = state.accounts.filter(a => a.tipo !== 'cartao');
  const dlg = $('#pix-dialog');
  $('#pix-texto').textContent = `${nome} te pagou ${formatBRL(valorCents)}. Em qual conta o dinheiro caiu?`;
  $('#pix-conta').innerHTML = opcoesDeConta(a => a.tipo !== 'cartao').replace('Sem conta', 'Não sei / dinheiro vivo');
  if (contas.length) $('#pix-conta').value = contas[0].id;
  return new Promise(resolve => {
    dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok' ? $('#pix-conta').value : null), { once: true });
    dlg.returnValue = '';
    dlg.showModal();
  });
}

export function nomesDoRacha() {
  return $('#racha-nomes').value.split(/[,;\n]| e /).map(n => n.trim()).filter(Boolean);
}

export function previaRacha() {
  const nomes = nomesDoRacha();
  const total = parseAmount($('#amount').value);
  if (!nomes.length || !total) { $('#racha-previa').textContent = 'Digite o valor total que você pagou e os nomes. A conta é dividida por igual.'; return; }
  try {
    const partes = dividirIgual(total, nomes);
    const minha = total - partes.reduce((t, p) => t + p.valorCents, 0);
    $('#racha-previa').textContent = `${partes.length + 1} pessoas: cada amigo te paga ${formatBRL(partes[0].valorCents)}. No seu orçamento entra só a sua parte, ${formatBRL(minha)}.`;
  } catch (er) {
    $('#racha-previa').textContent = er.message;
  }
}

// 3.0 (ideia do AI Studio, JF 16/12: "Lançar sem barreira"): a trava continua (o saldo precisa saber de onde sai o
// dinheiro), mas quem não quer cadastrar banco agora começa em 1 toque com a Carteira (dinheiro vivo) e o que tem nela.
// O banco entra depois, em Contas. Já com a carteira, não cria outra.
let formaAnterior = null; // 3.0: pra saber quando a forma acabou de virar dinheiro
export async function comecarComCarteira() {
  // 3.0: quanto tem na carteira (vazio = R$ 0,00); sem isso o 1º gasto deixava a carteira negativa
  const txt = $('#trava-carteira-valor').value.trim();
  const saldo = !txt || /^0+([.,]0+)?$/.test(txt) ? 0 : parseAmount(txt);
  const erro = $('#trava-carteira-erro');
  erro.hidden = saldo != null;
  if (saldo == null) { erro.textContent = 'Não entendi o valor. Ex.: 50 ou 32,50 (ou deixe vazio).'; return; }
  let c = state.accounts.find(a => a.tipo !== 'cartao' && /dinheiro vivo/i.test(a.bank));
  if (!c) {
    c = createAccount({ bank: 'Carteira (dinheiro vivo)', balanceCents: saldo });
    await db.put(db.STORES.accounts, c);
    state.accounts.push(c);
  }
  state.forma = 'dinheiro';
  renderContas();
  renderLancar();
  renderizar();
  $('#trava-carteira-valor').value = '';
  toast(`Pronto: sua Carteira (dinheiro vivo) começou com ${formatBRL(c.balanceCents)}. Pode anotar! Os bancos você cadastra em Contas quando quiser.`);
}

// 3.0.6 (ideia do AI Studio aprovada, JF 16/12): os gastos que a pessoa mais repete viram botões no topo do Lançar.
// Um toque preenche descrição, categoria, forma e conta; o valor continua com a pessoa (cada vez é um).
let atalhosGasto = [];
function renderAtalhosGasto(gasto) {
  atalhosGasto = gasto ? gastosRepetidos(state.expenses, toISODate()).filter(a => !a.accountId || state.accounts.some(c => c.id === a.accountId)) : [];
  $('#atalhos-gasto').hidden = !atalhosGasto.length;
  $('#atalhos-gasto').innerHTML = atalhosGasto.length ? '<span class="muted small">De novo?</span>' + atalhosGasto.map((a, i) => {
    const cat = catById(a.categoryId);
    return `<button type="button" class="chip colorido" style="--cor-chip:${corCategoria(a.categoryId)}" data-atalho-gasto="${i}" aria-label="Repetir ${esc(a.note)}${a.forma ? `, ${esc(FORMAS_PAGAMENTO[a.forma].replace(/^\S+\s/, ''))}` : ''}">${cat ? icCat(cat) : ''} ${esc(a.note)}</button>`;
  }).join('') : '';
}

export function usarAtalhoGasto(i) {
  const a = atalhosGasto[Number(i)];
  if (!a) return;
  $('#note').value = a.note;
  state.selectedCategory = a.categoryId;
  state.forma = a.forma;
  renderLancar();
  if (a.accountId && [...$('#account-select').options].some(o => o.value === a.accountId)) $('#account-select').value = a.accountId;
  $('#account-select').dispatchEvent(new Event('change', { bubbles: true }));
  $('#amount').focus();
  toast(`${a.note}: falta só o valor.`);
}

export function renderLancar() {
  const gasto = state.kind === 'gasto';
  const semConta = !state.accounts.some(a => a.tipo !== 'cartao');
  $('#lancar-trava').hidden = !semConta;
  $('#entry-form').closest('.card').hidden = semConta;
  $('#mes-sem-entrada').hidden = gasto;
  $('#dia-sem-gasto').hidden = !gasto;
  renderAtalhosGasto(gasto);
  const opcoes = gasto ? state.categories : fontesDoEspaco(espacoAtual()); // 2.5.0: a Empresa tem as entradas dela
  const sel = gasto ? state.selectedCategory : state.selectedSource;
  $('#category-chips').setAttribute('aria-label', gasto ? 'Categoria' : 'De onde veio');
  $('#racha-box').hidden = !gasto;
  $('#motivo-box').hidden = !gasto; // 2.9.7
  $('#parte2-box').hidden = !gasto; // 2.9.9.5
  if (gasto) contasDaParte2();
  $('#prevista-field').hidden = gasto;
  $('#category-chips').innerHTML = opcoes.map(c => `
    <button type="button" class="chip colorido" style="--cor-chip:${gasto ? corCategoria(c.id) : corFonte(c.id)}" role="radio" aria-checked="${c.id === sel}" data-cat="${esc(c.id)}">${gasto ? icCat(c) : icFonte(c)} ${esc(c.name)}</button>`).join('');
  $('#cat-label').textContent = gasto ? 'Categoria' : 'De onde veio';
  // 2.3.5.8 (JF: "deixar o De onde veio mais bonitinho, coloridinho, sem carnaval"): na entrada são só 10 opções,
  // então viram botões com ícone e cor (cada cor é um grupo); no gasto continua a lista, que é maior
  $('#category-chips').hidden = gasto;
  $('#category-select').hidden = !gasto;
  const tiposAux = ['Transporte', 'Alimentação', 'Refeição', 'Moradia', 'Saúde', 'Creche', 'Gás', 'Bolsa Família', 'BPC', 'Outro'];
  $('#auxilio-tipos').hidden = gasto || sel !== 'beneficio';
  $('#auxilio-tipos').innerHTML = '<span class="muted small">Qual auxílio?</span>' + tiposAux.map(x => `<button type="button" class="chip" data-aux="${esc(x)}">${esc(x)}</button>`).join('');
  $('#category-select').innerHTML = `<option value="">${gasto ? 'Escolha a categoria' : 'Escolha de onde veio'}</option>`
    + opcoes.map(c => `<option value="${esc(c.id)}"${c.id === sel ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
  $('#entry-form').dataset.kind = gasto ? 'gasto' : 'entrada';
  $('#submit-btn').textContent = gasto ? 'Adicionar gasto' : 'Adicionar entrada';
  // Pagou como? (P8): a forma escolhe que contas aparecem e o que mais perguntar
  const forma = gasto ? state.forma : null;
  $('#forma-field').hidden = !gasto;
  $('#forma-chips').innerHTML = Object.entries(FORMAS_PAGAMENTO).map(([id, nome]) =>
    `<button type="button" class="chip colorido" style="--cor-chip:${corForma(id)}" role="radio" aria-checked="${id === forma}" data-forma="${id}">${ic(ICONE_FORMA[id])} ${esc(nome.replace(/^\S+\s/, ''))}</button>`).join('');
  $('#forma-select').innerHTML = '<option value="">Escolha</option>' + Object.entries(FORMAS_PAGAMENTO).map(([id, nome]) =>
    `<option value="${id}"${id === forma ? ' selected' : ''}>${esc(nome.replace(/^\S+\s/, ''))}</option>`).join('');
  const filtro = !gasto ? a => a.tipo !== 'cartao' // entrada não cai no cartão de crédito
    : forma === 'credito' ? a => a.tipo === 'cartao'
    : forma ? a => a.tipo !== 'cartao' : () => true;
  const cabem = state.accounts.filter(filtro);
  $('#account-field').hidden = cabem.length === 0;
  $('#account-label').textContent = forma === 'credito' ? 'Qual cartão?' : forma === 'pix' || forma === 'debito' ? 'De qual banco saiu?'
    : forma === 'dinheiro' ? 'Saiu de onde? (se quiser)' : 'Conta';
  const atual = $('#account-select').value;
  $('#account-select').innerHTML = opcoesDeConta(filtro);
  // 3.0 (JF, 16/12): pagou em dinheiro e tem a Carteira (dinheiro vivo)? Ela já vem escolhida (antes ficava "Sem conta"
  // e o gasto não descontava da carteira). Só quando a forma acabou de virar dinheiro ou nada estava escolhido.
  const carteira = forma === 'dinheiro' && cabem.find(a => /dinheiro vivo/i.test(a.bank));
  if (carteira && (!atual || formaAnterior !== 'dinheiro')) $('#account-select').value = carteira.id;
  else if (cabem.some(a => a.id === atual)) $('#account-select').value = atual;
  else if (forma === 'credito' && cabem.length === 1) $('#account-select').value = cabem[0].id;
  formaAnterior = forma;
  $('#parcelas-box').hidden = forma !== 'credito';
  if (!$('#parcelas-select').options.length) {
    $('#parcelas-select').innerHTML = '<option value="1">À vista (1x)</option>' +
      Array.from({ length: 23 }, (_, i) => `<option value="${i + 2}">Parcelado em ${i + 2}x</option>`).join('');
  }
  previaParcelas();
  atualizarMoedaLancar();
  previaGasto(); // 2.9.2
  $('#photo-ai').hidden = !(state.photo && state.settings.aiOn);
}

// 2.9.9.5 (JF, 13/12): a outra forma de pagar do mesmo gasto. As contas seguem a forma (crédito → cartões).
export function contasDaParte2() {
  const forma = $('#parte2-forma').value;
  const filtro = forma === 'credito' ? a => a.tipo === 'cartao' : a => a.tipo !== 'cartao';
  const atual = $('#parte2-conta').value;
  $('#parte2-conta-field').hidden = forma === 'dinheiro' || !state.accounts.some(filtro);
  $('#parte2-conta').innerHTML = opcoesDeConta(filtro);
  if ([...$('#parte2-conta').options].some(o => o.value === atual)) $('#parte2-conta').value = atual;
  previaParte2();
}

/** 2.9.9.5: as duas partes do gasto (ou null se o "Pagou de dois jeitos?" está fechado/vazio). Lança erro se não fecha. */
function partesDoForm(totalCents) {
  if (!$('#parte2-box').open || !$('#parte2-valor').value.trim()) return null;
  const v2 = parseAmount($('#parte2-valor').value);
  if (!v2) throw new Error('Quanto foi na outra forma de pagar? Digite tipo 1,00.');
  if (v2 >= totalCents) throw new Error(`A outra parte (${formatBRL(v2)}) tem que ser menor que o total (${formatBRL(totalCents)}). Lá em cima vai o total do gasto.`);
  const forma = $('#parte2-forma').value;
  return { v1: totalCents - v2, v2, forma, accountId: forma === 'dinheiro' ? null : $('#parte2-conta').value || null };
}

export function previaParte2() {
  const el = $('#parte2-previa');
  if (!el) return;
  try {
    const total = parseAmount($('#amount').value);
    const p = total ? partesDoForm(total) : null;
    if (!p) { el.textContent = ''; return; }
    const conta = p.accountId && state.accounts.find(a => a.id === p.accountId);
    el.textContent = `Fica: ${formatBRL(p.v1)} na forma lá de cima + ${formatBRL(p.v2)} ${conta ? `em ${accountLabel(conta)}` : FORMAS_PAGAMENTO[p.forma].replace(/^\S+\s/, '').toLowerCase()} = um gasto de ${formatBRL(total)}.`;
  } catch (e) { el.textContent = e.message; }
}

// 2.5.9 (JF, 07/12): conta internacional. O valor de cima vira o da moeda da conta (US$, €…); o "em reais" vem da
// cotação do dia (dá pra corrigir) e é o que conta no mês e no orçamento. Sem cotação, a pessoa digita.
export function atualizarMoedaLancar({ digitouReais = false } = {}) {
  const conta = state.accounts.find(a => a.id === $('#account-select').value);
  const moeda = moedaDaConta(conta);
  const box = $('#moeda-box');
  if (!box) return;
  $('#amount-simbolo').textContent = MOEDAS_CONTA[moeda].simbolo;
  box.hidden = moeda === 'BRL';
  if (moeda === 'BRL') { $('#valor-reais').value = ''; delete $('#valor-reais').dataset.mexeu; return; }
  if (digitouReais) { $('#valor-reais').dataset.mexeu = '1'; return; }
  const cot = cotacaoDe(moeda, state.mercado);
  const v = parseAmount($('#amount').value);
  $('#moeda-dica').textContent = `${accountLabel(conta)} é em ${MOEDAS_CONTA[moeda].nome.toLowerCase()}: digite lá em cima o valor em ${MOEDAS_CONTA[moeda].simbolo}.`
    + (cot ? ` Pela cotação de hoje, 1 ${MOEDAS_CONTA[moeda].simbolo} = ${formatBRL(Math.round(cot * 100))}.` : ' Sem a cotação de hoje: me diga quanto deu em reais.');
  if (cot && v && !$('#valor-reais').dataset.mexeu) $('#valor-reais').value = centsToInput(Math.round(v * cot));
}

// 2.9.2 (repaginada do AI Studio, fase 2: "isso estoura Delivery"): enquanto preenche, mostra como fica o limite da
// categoria se esse gasto entrar. Só categoria com limite; com "Dividir com amigos" preenchido, fica quieto (a parte é outra)
export function previaGasto() {
  const el = $('#gasto-previa');
  if (!el) return;
  const moedaFora = !$('#moeda-box').hidden;
  const valor = parseAmount((moedaFora ? $('#valor-reais') : $('#amount')).value);
  const p = state.kind === 'gasto' && !$('#racha-nomes').value.trim()
    ? previaDoGasto({ categoryId: state.selectedCategory, amountCents: valor, date: $('#date').value || toISODate() }, state.categories, state.expenses)
    : null;
  el.hidden = !p;
  if (!p) return;
  el.classList.toggle('bad', p.nivel === 'estoura');
  el.textContent = p.nivel === 'estoura'
    ? `⚠️ Com esse, ${p.nome} passa do limite do mês: ${formatBRL(p.depoisCents)} de ${formatBRL(p.limiteCents)} (${p.pct}%).`
    : p.nivel === 'perto'
      ? `Com esse, ${p.nome} chega a ${p.pct}% do limite: sobram ${formatBRL(p.sobraCents)} no mês.`
      : `${p.nome} no mês, com esse: ${formatBRL(p.depoisCents)} de ${formatBRL(p.limiteCents)} (${p.pct}%).`;
}

export function previaParcelas() {
  const n = Number($('#parcelas-select').value) || 1;
  $('#limite-modo-field').hidden = n < 2;
  const v = parseAmount($('#amount').value);
  // 3.1.6.7 (pendência do vídeo do parcelado, item 1, agora no Lançar): as mesmas 3 perguntas do Chat quando pesa
  const perg = n >= 2 && v ? perguntasDoParcelado(dados(), { valorCents: v, parcelas: n }, toISODate()) : null;
  $('#parcelas-perguntas').hidden = !perg;
  $('#parcelas-perguntas').textContent = perg ? `🧮 ${perg.replace(/^Antes de confirmar/, 'Antes de salvar')}` : '';
  if (n < 2 || !v) { $('#parcelas-previa').textContent = ''; return; }
  const parcela = Math.floor(v / n);
  const total = document.querySelector('input[name="limite-modo"]:checked')?.value !== 'parcela';
  $('#parcelas-previa').textContent = `${n}x de ${formatBRL(parcela)}. ` + (total
    ? `Agora o limite fica ${formatBRL(v)} menor e volta ${formatBRL(parcela)} a cada fatura paga.`
    : `Só ${formatBRL(parcela)} por mês ocupa o limite.`);
}

export function mostrarFoto() {
  const p = state.photo;
  $('#photo-preview').hidden = !p;
  if (p) $('#photo-img').src = p.url;
  $('#photo-ai').hidden = !(p && state.settings.aiOn);
}

export async function limparFoto({ apagar }) {
  if (state.photo) {
    URL.revokeObjectURL(state.photo.url);
    if (apagar) await imagens.apagar(state.photo.id).catch(() => {});
  }
  state.photo = null;
  $('#photo-input').value = '';
  mostrarFoto();
}

export async function registrarGasto({ amountCents, categoryId, note, date, accountId, imageId, compromissoId, rachaNomes = null, forma = null, parcelas = 1, limiteModo = 'total', moeda = null, valorMoedaCents = null, motivo = null, grupoPagamento = null, creditaId = null }) {
  const ofAntes = ofensivaAgora();
  // 3.0.9.1 (JF, 17/12: "o saldo do cartão do ônibus só serve pra passagem"): gasto pago com saldo de app, gift card ou
  // cartão de ônibus só desconta o saldo; o gasto já contou na recarga. A recarga (creditaId) é o gasto que sobe o saldo.
  const contaPaga = accountId && state.accounts.find(a => a.id === accountId);
  const prePago = !creditaId && contaPaga?.subtipo === 'app' && contaPaga.tipo !== 'cartao';
  // escolheu um cartão sem dizer a forma: é crédito
  if (!forma && accountId && state.accounts.find(a => a.id === accountId)?.tipo === 'cartao') forma = 'credito';
  const expense = comValorOriginal(createExpense({ amountCents, categoryId, note, date, accountId, imageId, compromissoId, forma, parcelas, limiteModo, motivo, grupoPagamento, creditaId: creditaId && creditaId !== accountId ? creditaId : null, prePago }, { categories: state.categories }), moeda, valorMoedaCents); // 2.5.9; 2.9.7: motivo; 2.9.9.4: pagamento em partes
  if (rachaNomes?.length) expense.racha = dividirIgual(amountCents, rachaNomes);
  const conta = accountId && state.accounts.find(a => a.id === accountId);
  const cartao = conta?.tipo === 'cartao';
  const antes = conta ? (cartao ? faturaDoCartao(comReforco(conta, state.accounts, state.expenses, state.incomes, state.transferencias), state.expenses, toISODate()).pct : accountBalance(conta, state.expenses, state.incomes, state.transferencias)) : null;
  await db.put(db.STORES.expenses, expense);
  avisarAntesDoSaldo(expense);
  state.expenses.push(expense);
  const events = detectExpenseEvents({ expenses: state.expenses, categories: state.categories, newExpense: expense });
  if (prePago) { // 3.0.9.1: sem "Transporte: mais R$ 5,50" (não é gasto novo); o aviso diz de onde saiu e quanto sobrou
    events.splice(0, events.length);
    const sobra = accountBalance(contaPaga, state.expenses, state.incomes, state.transferencias);
    if (location.hash.slice(1) !== 'conversa') setTimeout(() => toast(`Saiu ${formatBRL(amountCents)} do saldo do ${contaPaga.nickname || contaPaga.bank}: sobram ${formatBRL(sobra)}. Não conta de novo como gasto: a recarga já contou.`), 600); // no Chat, quem avisa é o C.A.O.S.
  }
  if (conta && cartao) {
    // passou de 80% ou de 100% do limite com esta compra: o C.A.O.S. avisa na hora
    const f = faturaDoCartao(comReforco(conta, state.accounts, state.expenses, state.incomes, state.transferencias), state.expenses, toISODate());
    if ((antes < 80 && f.pct >= 80) || (antes < 100 && f.pct >= 100)) {
      events.push({ type: 'cartao_limite', accountName: f.nome, pct: f.pct, amountCents: f.usadoCents, leftCents: f.disponivelCents, budgetCents: f.limiteCents });
    }
    // 2.6.9 (JF, 07/12: "tô vendo que você tem gastado bastante no crédito… dá uma segurada"): toda compra no crédito
    // olha o ritmo dos cartões; se o limite acaba antes do salário, ou se quase tudo está indo pro crédito, ele avisa
    const rc = ritmoCredito({ accounts: state.accounts, expenses: state.expenses, incomes: state.incomes, transferencias: state.transferencias }, toISODate());
    if (rc?.vaiEstourar) events.push({ type: 'credito_vai_estourar', days: rc.diasAteAcabar, leftCents: rc.disponivelCents, perDayCents: rc.porDiaCents, salario: !!rc.diaSalario });
    else if (rc?.pesado) events.push({ type: 'credito_pesado', pct: rc.pct, totalCents: rc.creditoCents, count: rc.compras });
  } else if (conta && moedaDaConta(conta) === 'BRL') { // 2.5.9: o aviso de conta negativa é em reais
    const depois = accountBalance(conta, state.expenses, state.incomes, state.transferencias);
    if (antes >= 0 && depois < 0) events.push({ type: 'conta_negativa', accountName: accountLabel(conta), balanceCents: depois });
  }
  if (expense.racha) {
    const nomes = expense.racha.map(p => p.nome);
    events.push({ type: 'racha_cadastrada', amountCents: valorProprio(expense), totalCents: expense.amountCents - valorProprio(expense), count: nomes.length,
      quem: juntarNomes(nomes) });
  }
  events.push(...eventoOfensiva(ofAntes));
  // 3.2.4 (JF, 07/12: "o gatilho pode ser na hora que ele estiver anotando os gastos"): compra pelo Lançar numa rede com
  // cartão ou clube próprio (primeira do mês nessa rede) ganha a dica, como no Chat
  const dicaLoja = dicaDaCompra({ texto: note, accountId, expenses: state.expenses, accounts: state.accounts, data: expense.date, seed: amountCents, excluirId: expense.id });
  if (dicaLoja) events.push({ type: 'dica_loja', dica: dicaLoja, assunto: assuntoDaDica(note) }); // 3.4.0: posto → Frentista
  // 3.2.8 (JF, 08/12): compra que bate com uma rotina aprendida ("entendi, é a feira, né?")
  const rot = comentarioDaRotina({ categoryId, amountCents, date: expense.date }, state.expenses, state.categories, { excluirId: expense.id });
  if (rot) events.push({ type: 'rotina', dica: rot });
  // guardar a cada compra (JF, 16/11, como no Mercado Pago): o cofrinho recebe o valor combinado, saindo da conta
  // de origem. Fica ligado ao gasto (autoDe): apagar o gasto apaga o que foi guardado por causa dele.
  const guardas = guardarACadaCompra(expense, state.accounts, state.expenses, state.incomes, state.transferencias);
  if (guardas.length) {
    const novas = guardas.map(gd => ({ ...createTransferencia({ deId: gd.deId, paraId: gd.cofrinhoId, amountCents: gd.amountCents, date: expense.date,
      note: 'Guardado a cada compra' }, { accounts: state.accounts }), autoDe: expense.id }));
    state.transferencias = [...state.transferencias, ...novas];
    await db.setMeta('transferencias', state.transferencias);
    const nomes = guardas.map(gd => `${formatBRL(gd.amountCents)} em ${accountLabel(state.accounts.find(a => a.id === gd.cofrinhoId))}`).join(' e ');
    setTimeout(() => toast(`Guardei ${nomes}, como você combinou no banco.`), 1200);
  }
  state.viewMonth = expense.month;
  renderizar();
  levarProlabore(expense);
  if (!perguntarPartida(expense)) sugerirPapel();
  return events;
}

// 2.5.2 (JF, 04/12: "eu já tinha um trocadinho na conta; esse saldo não é lançamento"): conta zerada (conta nova ou
// depois do "Começar do zero") recebendo o 1º lançamento: pergunta quanto já tinha nela antes. Uma vez por conta.
// 2.5.2: escolheu o tipo de gasto e ainda não escolheu a conta → já deixa marcada a conta/cartão daquele papel
export function contaPeloPapel() {
  if (state.kind !== 'gasto' || $('#account-select').value || !state.selectedCategory) return;
  const c = contaDoPapel(state.accounts, state.selectedCategory);
  if (!c || ![...$('#account-select').options].some(o => o.value === c.id)) return;
  $('#account-select').value = c.id;
  $('#account-select').dispatchEvent(new Event('change', { bubbles: true }));
  toast(`Deixei ${accountLabel(c)} marcado: é ${textoPapel(c, state.categories)}.`);
}

export function perguntarPartida(item) {
  const conta = item.accountId && state.accounts.find(a => a.id === item.accountId);
  if (!pedeSaldoDePartida(conta, item, state)) return false;
  setTimeout(() => informarPartida(conta.id, { item, perguntando: true }).catch(e => toast(e.message)), 800);
  return true;
}

// 2.5.2 (JF, 04/12: "o C.A.O.S. pode perceber: tenho notado que você usa muito esse cartão pro mercado, quer
// cadastrar ele como seu cartão de mercado?"). Cada conta é sugerida uma vez só (perfil.papeisOferecidos).
export function sugerirPapel() {
  const ja = state.perfil?.papeisOferecidos || [];
  const s = sugestaoDePapel(state.accounts, state.expenses, toISODate(), ja);
  if (!s) return;
  const a = state.accounts.find(x => x.id === s.accountId);
  const cat = catById(s.categoryId);
  const oQue = a.tipo === 'cartao' ? 'esse cartão' : 'essa conta';
  setTimeout(async () => {
    const sim = await confirmar(`C.A.O.S.: tenho percebido que você usa muito ${accountLabel(a)} pra ${cat?.name?.toLowerCase() || 'uma coisa só'} (${s.pct}% das ${s.n} últimas compras nele). Quer marcar ${oQue} como ${a.tipo === 'cartao' ? 'seu cartão' : 'sua conta'} de ${cat?.name?.toLowerCase() || 'uma coisa só'}? Assim eu te mostro pra onde vai o gasto de cada um.`);
    state.perfil = { ...(state.perfil || {}), papeisOferecidos: [...ja, a.id] };
    await db.setMeta('perfil', state.perfil);
    if (!sim) return toast('Combinado, não pergunto mais desse. Dá pra marcar depois em Contas, no "Editar".');
    const novo = definirPapel(a, { papel: 'categoria', papelCat: s.categoryId, papelNota: a.papelNota || '' }, { categories: state.categories });
    await db.put(db.STORES.accounts, novo);
    state.accounts = state.accounts.map(x => (x.id === novo.id ? novo : x));
    renderContas(); renderizar();
    toast(`Pronto: ${accountLabel(novo)} agora é ${textoPapel(novo, state.categories)}.`);
  }, 1500);
}

// 2.5.0 (JF, etapa 2 da Empresa): pró-labore é o "salário" que sai da empresa pro dono. Na Empresa, depois de anotar,
// o app oferece mandar a mesma quantia como entrada no Pessoal (chega lá na próxima vez que o Pessoal abrir).
export function levarProlabore(expense) {
  if (espacoAtual() !== 'empresa' || expense.categoryId !== 'prolabore') return;
  setTimeout(async () => {
    if (!await confirmar(`Pró-labore de ${formatBRL(valorProprio(expense))} anotado na Empresa. Quer que ele chegue também no seu espaço Pessoal, como entrada (salário)?`)) return;
    try {
      await db.deixarNoPessoal({ tipo: 'prolabore', amountCents: valorProprio(expense), date: expense.date, deId: expense.id });
      toast('Combinado: quando você abrir o Pessoal, o pró-labore já vai estar lá como entrada.');
    } catch (e) {
      toast(e.message || 'Não deu pra mandar pro Pessoal agora.');
    }
  }, 700);
}

export function avisarAntesDoSaldo(item) {
  const conta = item.accountId && state.accounts.find(a => a.id === item.accountId && a.tipo !== 'cartao');
  if (!conta || depoisDoSaldo(item, conta) || location.hash === '#conversa') return; // na conversa, o C.A.O.S. explica
  const dia = new Date(conta.balanceAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  setTimeout(() => toast(`Anotado com a data certa. O saldo de ${accountLabel(conta)} que você informou em ${dia} já inclui esse valor, então o saldo não mudou.`), 900);
}

export async function registrarEntrada({ amountCents, sourceId, note, date, accountId, prevista = false, moeda = null, valorMoedaCents = null }) {
  const ofAntes = ofensivaAgora();
  const income = comValorOriginal(createIncome({ amountCents, sourceId, note, date, accountId, prevista }), moeda, valorMoedaCents); // 2.5.9
  await db.put(db.STORES.incomes, income);
  if (prevista) { // 15/11 (JF): fica na lista do "a receber" até a pessoa tocar em Recebi
    state.previstas.push(income);
    renderizar();
    toast(`Anotado como previsto: ${formatBRL(amountCents)} pra ${date.slice(8, 10)}/${date.slice(5, 7)}. Quando cair, toca em "Recebi" na aba Entradas.`);
    return [];
  }
  state.incomes.push(income);
  avisarAntesDoSaldo(income);
  state.viewMonth = income.month;
  renderizar();
  perguntarPartida(income); // 2.5.2: salário caindo numa conta zerada → "quanto já tinha antes?"
  return [{ type: 'entrada_cadastrada', amountCents, sourceId }, ...eventoOfensiva(ofAntes)];
}

export async function onSubmit(ev) {
  ev.preventDefault();
  const err = $('#form-error');
  err.hidden = true;
  try {
    const digitado = parseAmount($('#amount').value);
    if (!digitado) throw new Error('Digite um valor, tipo 25,90.');
    // 2.5.9: conta internacional: o digitado é na moeda da conta; o que conta no mês é o "em reais"
    const contaSel = state.accounts.find(a => a.id === $('#account-select').value);
    const moeda = moedaDaConta(contaSel);
    const amountCents = moeda === 'BRL' ? digitado : parseAmount($('#valor-reais').value);
    if (!amountCents) throw new Error('Quanto deu em reais? Confira no app do banco.');
    const extraMoeda = moeda === 'BRL' ? {} : { moeda, valorMoedaCents: digitado };
    // valor muito acima do normal (13/11): pergunta antes, pra um 124,50 não virar 12.450,00
    const ehGasto = state.kind === 'gasto';
    if (valorForaDoComum(amountCents, ehGasto ? state.expenses : state.incomes, { tipo: ehGasto ? 'gasto' : 'entrada' })
      && !(await confirmarEspanto(amountCents, ehGasto))) { $('#amount').focus(); return; }
    const base = { amountCents, note: $('#note').value, date: $('#date').value, accountId: $('#account-select').value || null, ...extraMoeda };
    let events;
    if (state.kind === 'gasto') {
      if (!state.selectedCategory) throw new Error('Escolha uma categoria.');
      const rachaNomes = $('#racha-box').open ? nomesDoRacha() : null;
      if ($('#racha-box').open && !rachaNomes.length) throw new Error('Escreva o nome de quem vai te pagar, ou feche o "Dividir com amigos".');
      const forma = state.forma;
      const parcelas = forma === 'credito' ? Number($('#parcelas-select').value) || 1 : 1;
      const limiteModo = document.querySelector('input[name="limite-modo"]:checked')?.value || 'total';
      if (forma === 'credito' && !base.accountId && state.accounts.some(a => a.tipo === 'cartao')) throw new Error('Qual cartão? Escolha ali em cima.');
      // 2.6.7 (JF, 07/12: "todo e qualquer gasto, obrigatoriamente, tem que saber de onde saiu"): sem a forma, ou Pix e
      // débito sem o banco, não salva (dinheiro vivo é a própria origem)
      if (!forma) throw new Error('Pagou como? Escolha Pix, débito, crédito ou dinheiro.');
      if ((forma === 'pix' || forma === 'debito') && !base.accountId && state.accounts.some(a => a.tipo !== 'cartao')) throw new Error('De qual banco saiu? Escolha ali em cima.');
      // 2.5.9.4 (ideia do JF): "Compra do mês", "Gasolina da semana" quando a descrição está vazia ou genérica
      const autoG = descricaoAutomatica({ tipo: 'gasto', amountCents: base.amountCents, categoryId: state.selectedCategory, note: base.note });
      if (autoG) { base.note = autoG; toast(`Descrição: "${autoG}" (dá pra trocar no lápis).`); }
      const motivo = document.querySelector('input[name="motivo"]:checked')?.value || null; // 2.9.7
      // 2.9.9.5 (JF, 13/12): pagou de dois jeitos → duas partes com o mesmo grupo; a soma é o valor de cima (nunca o dobro)
      const duas = partesDoForm(base.amountCents);
      if (duas && rachaNomes) throw new Error('Gasto pago de dois jeitos e dividido com amigos ao mesmo tempo eu ainda não sei fazer: feche um dos dois.');
      if (duas && base.moeda) throw new Error('Conta em outra moeda não divide o pagamento: lance cada parte separada.');
      if (duas && duas.forma === 'credito' && !duas.accountId && state.accounts.some(a => a.tipo === 'cartao')) throw new Error('A outra parte foi no crédito: qual cartão?');
      if (duas && (duas.forma === 'pix' || duas.forma === 'debito') && !duas.accountId && state.accounts.some(a => a.tipo !== 'cartao')) throw new Error('A outra parte saiu de qual conta?');
      if (duas) {
        const grupoPagamento = `pg-${Date.now()}-${base.amountCents}`;
        const nota = base.note || catById(state.selectedCategory)?.name || 'Gasto';
        events = [
          ...(await registrarGasto({ ...base, amountCents: duas.v1, note: `${nota} (parte 1 de 2)`, categoryId: state.selectedCategory, imageId: state.photo?.id, forma, parcelas, limiteModo, compromissoId: state.compromissoPendente || undefined, motivo, grupoPagamento })),
          ...(await registrarGasto({ ...base, amountCents: duas.v2, note: `${nota} (parte 2 de 2)`, accountId: duas.accountId, categoryId: state.selectedCategory, imageId: state.photo?.id, forma: duas.forma, parcelas: 1, motivo, grupoPagamento })),
        ];
        $('#parte2-valor').value = ''; $('#parte2-box').open = false; previaParte2();
      } else {
        events = await registrarGasto({ ...base, categoryId: state.selectedCategory, imageId: state.photo?.id, rachaNomes, forma, parcelas, limiteModo, compromissoId: state.compromissoPendente || undefined, motivo });
      }
      state.compromissoPendente = null; // 2.6.7: o "Paguei · lançar" do Mês fica ligado ao compromisso
      // 2.9.9.8.2 (JF, 15/12): o final lido no print fica ligado ao cartão escolhido; da próxima vez já vem marcado
      if (state.finalLido && state.photo && base.accountId && await ligarFinalAoCartao(state.finalLido, base.accountId)) toast(`Guardei: cartão final ${state.finalLido} é esse. Da próxima vez já vem marcado.`);
      state.finalLido = null;
      // 3.8.4 (JF, 15/12): parcelado com data antiga: o que ainda vai cair e até quando (o limite já fica preso pelo motor)
      const pq = parcelas > 1 ? parcelasQueFaltam({ amountCents: base.amountCents, date: base.date, parcelas }) : null;
      if (pq && pq.jaCairam > 1) setTimeout(() => toast(pq.faltam ? `Parcelado: ${pq.jaCairam} de ${pq.total} já caíram; faltam ${pq.faltam} de ${formatBRL(pq.valorParcelaCents)} (até ${Number(pq.ultima.slice(8, 10))}/${Number(pq.ultima.slice(5, 7))}/${pq.ultima.slice(2, 4)}).` : `Parcelado: as ${pq.total} parcelas já caíram.`), 2500);
      $('#parcelas-select').value = '1';
      await limparFoto({ apagar: false });
      $('#racha-nomes').value = '';
      $('#racha-box').open = false;
      for (const r of document.querySelectorAll('input[name="motivo"]')) r.checked = false; // 2.9.7: o próximo começa sem motivo
      $('#motivo-box').open = false;
      previaRacha();
    } else {
      if (!state.selectedSource) throw new Error('Escolha de onde veio o dinheiro.');
      const prevista = $('#entrada-prevista').checked;
      if (prevista && base.date < toISODate()) throw new Error('Entrada prevista é pra uma data que ainda vai chegar.');
      const autoE = descricaoAutomatica({ tipo: 'entrada', sourceId: state.selectedSource, note: base.note, date: base.date }); // 2.5.9.4: "Salário de dezembro, referente a novembro"
      if (autoE) base.note = autoE;
      events = await registrarEntrada({ ...base, sourceId: state.selectedSource, prevista });
      $('#entrada-prevista').checked = false;
      await limparFoto({ apagar: true });
    }
    $('#amount').value = '';
    $('#valor-reais').value = ''; delete $('#valor-reais').dataset.mexeu;
    $('#note').value = '';
    state.catSugerida = false;
    state.selectedCategory = null; // o próximo lançamento começa livre pra o C.A.O.S. sugerir pela descrição
    $('#cat-sugestao').hidden = true;
    renderLancar();
    const fala = narrate(events);
    toast(fala ? fala.texto : 'Salvo!');
  } catch (e) {
    err.textContent = e.message || 'Não deu para salvar.';
    err.hidden = false;
  }
}

export async function onFoto(arquivo) {
  try {
    await limparFoto({ apagar: true });
    const img = await imagens.guardar(arquivo, 'comprovante');
    state.photo = { id: img.id, url: URL.createObjectURL(img.blob) };
    mostrarFoto();
    if (state.settings.aiOn) toast('Foto anexada. Toque em "Ler com IA" para preencher sozinho.');
  } catch (e) {
    toast(e.message || 'Não deu para anexar a foto.');
  }
}

export async function lerFotoComIA() {
  const btn = $('#photo-ai');
  try {
    btn.disabled = true;
    btn.textContent = 'Lendo…';
    const img = await imagens.pegar(state.photo.id);
    const r = await ia.lerImagem(state.settings.aiUrl, { base64: await imagens.paraBase64(img.blob), categorias: state.categories });
    // 3.3.0 (JF, 08/12): print de compra recusada não preenche o gasto (não saiu do bolso)
    if (printRecusado(r)) { toast(`Esse print é de compra recusada${r.valor_centavos > 0 ? ` (${formatBRL(r.valor_centavos)})` : ''}: não saiu do bolso, então não preenchi nada. Tá vendo, ó? Sinal pra economizar!`); return; }
    if (r.valor_centavos > 0) $('#amount').value = centsToInput(r.valor_centavos);
    if (/^\d{4}-\d{2}-\d{2}$/.test(r.data || '')) $('#date').value = r.data;
    // 2.9.9.8.2 (JF, 15/12: "tudo que o C.A.O.S. puder ler, a aba Lançamentos também tem que ler"): o produto entra na
    // descrição, o parcelado escrito no print ("Em 5x") marca o crédito e as parcelas, e a categoria segue a mesma ordem
    // do Chat (IA → produto → nome da loja → o que a pessoa já anotou com esse nome)
    const nota = notaComProduto(notaDoPrint(r), r.produto); // 3.2.5: "iFood · Burger do Zé"
    const nParc = parcelasDoPrint(r);
    if (nota && !$('#note').value) $('#note').value = nota;
    // 3.2.5 (JF, 07/12: "ler o print pagando com esses apps"): a forma e o banco escritos no print já vêm marcados
    const pag = lerPagamento(pagamentoDoPrint(r).print, state.accounts);
    if (['pix', 'debito', 'credito', 'dinheiro'].includes(pag.forma)) state.forma = pag.forma;
    if (nParc > 1) state.forma = 'credito';
    const contaLida = pag.accountId;
    state.finalLido = pag.final || null; // 2.9.9.8.2: o final do cartão do print, pra ligar ao cartão escolhido no Adicionar
    const semOutros = id => (id && id !== 'outros' && catById(id) ? id : null);
    const catLida = semOutros(r.categoria) || semOutros(categoriaPeloNome(r.produto || '', state.categories))
      || semOutros(categoriaPeloNome(r.estabelecimento || '', state.categories)) || semOutros(sugerirCategoria(r.estabelecimento || '', state.expenses)?.categoryId)
      || (r.categoria && catById(r.categoria) ? r.categoria : null);
    if (catLida) {
      state.kind = 'gasto';
      document.querySelector('input[name="kind"][value="gasto"]').checked = true;
      state.selectedCategory = catLida;
    }
    renderLancar();
    if (nParc > 1 && [...$('#parcelas-select').options].some(o => Number(o.value) === nParc)) { $('#parcelas-select').value = String(nParc); previaParcelas(); }
    if (contaLida && [...$('#account-select').options].some(o => o.value === contaLida)) $('#account-select').value = contaLida;
    const extra = [r.pagamento ? `pagamento: ${r.pagamento}` : '', nParc > 1 ? `${nParc}x no crédito` : '', r.desconto_centavos > 0 ? `desconto de ${formatBRL(r.desconto_centavos)}` : ''].filter(Boolean).join(', ');
    // 2.9.9.8.2: o mesmo cuidado do Chat: print com vários gastos vai pelo Chat; o que já está anotado avisa antes
    const itens = Array.isArray(r.itens) ? r.itens.filter(x => x.valor_centavos > 0) : [];
    const data = /^\d{4}-\d{2}-\d{2}$/.test(r.data || '') ? r.data : toISODate();
    const jaTem = r.valor_centavos > 0 && separarRepetidos([{ amountCents: r.valor_centavos, date: data, note: nota }], state.expenses).repetidos.length > 0;
    // 3.1.5.3 (JF, 22/12: "no Lançar ele simplesmente fala cartão não encontrado; o Lançar é pra ser mais direto"): quem
    // cria o cartão é o C.A.O.S., no Chat
    const semCartao = pag.final && !contaLida && (state.forma === 'credito' || pag.forma === 'credito')
      && !state.accounts.some(a => a.tipo === 'cartao' && (a.finais || []).includes(pag.final));
    const aviso = itens.length > 1 ? ` Esse print tem ${itens.length} gastos: preenchi o total. Pra anotar um por um, manda o print no Chat.`
      : jaTem ? ' Atenção: parece que esse gasto já está anotado (mesmo valor, dia e loja). Confere antes de adicionar.' : '';
    const avisoCartao = semCartao ? ` Cartão final ${pag.final} não encontrado.` : '';
    toast(r.confianca === 'baixa' ? `Li, mas com pouca certeza. Confere os campos!${avisoCartao}${aviso}` : `Pronto!${extra ? ` Li ${extra}.` : ''}${avisoCartao}${aviso || ' Confere e toca em Adicionar.'}`);
  } catch (e) {
    toast(e.message || 'Não consegui ler a foto.');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `${ic('i-ia')} Ler com IA`;
  }
}

// 2.3.6.2 (pendência de 15/11): a entrada prevista também se edita, com a mesma janela (kind 'prevista')
const listaDo = kind => (kind === 'prevista' ? state.previstas : kind === 'entrada' ? state.incomes : state.expenses);

export async function editar(id, kind) {
  const entrada = kind === 'entrada' || kind === 'prevista';
  const x = listaDo(kind).find(i => i.id === id);
  if (!x) return;
  const dlg = $('#editar-dialog');
  $('#editar-titulo').textContent = kind === 'prevista' ? 'Editar entrada prevista' : entrada ? 'Editar entrada' : 'Editar gasto';
  $('#ed-valor').value = centsToInput(x.amountCents);
  const rachada = Array.isArray(x.racha) && x.racha.length > 0;
  $('#ed-valor').disabled = rachada;
  $('#ed-data').value = x.date;
  $('#ed-nota').value = x.note || '';
  $('#ed-cat-rotulo').textContent = entrada ? 'De onde veio' : 'Categoria';
  $('#ed-cat').innerHTML = (entrada ? fontesDoEspaco(espacoAtual()) : state.categories).map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  $('#ed-cat').value = entrada ? x.sourceId : x.categoryId;
  // 2.9.9.1: marcar (ou desmarcar) o reembolso da compra
  $('#ed-estorno-linha').hidden = entrada;
  $('#ed-estorno').checked = !entrada && !!x.estorno;
  // 2.9.9.5: pra onde o reembolso voltou (a conta da compra, ou outra: o saldo do iFood, por exemplo)
  const contasVolta = state.accounts.filter(a => a.tipo !== 'cartao' && a.id !== x.accountId);
  $('#ed-estorno-conta').innerHTML = `<option value="">${x.accountId ? 'Pra mesma conta da compra' : 'Não sei / não mexe em conta'}</option>`
    + contasVolta.map(a => `<option value="${esc(a.id)}">${esc(accountLabel(a))}</option>`).join('');
  $('#ed-estorno-conta').value = (!entrada && x.estorno?.contaId) || '';
  mostrarContaDoEstorno();
  const avisos = [];
  // 2.9.9.5: parte de um gasto pago de mais de um jeito
  const partes = entrada ? [] : partesDoPagamento(state.expenses, x);
  if (partes.length > 1) avisos.push(`Parte ${partes.indexOf(x) + 1} de ${partes.length} de um gasto de ${formatBRL(partes.reduce((t, p) => t + p.amountCents, 0))}: aqui você muda só esta parte.`);
  if (!entrada && x.estorno) avisos.push(`Reembolsado: ${formatBRL(x.estorno.valorCents)} voltaram em ${x.estorno.data.slice(8, 10)}/${x.estorno.data.slice(5, 7)}.`);
  if (rachada) avisos.push('Essa conta foi dividida com amigos: o valor fica travado (pra mudar, apague e lance de novo).');
  if (x.parcelas > 1) avisos.push(`Parcelado em ${x.parcelas}x: o valor é o total da compra.`);
  $('#ed-aviso').hidden = !avisos.length;
  $('#ed-aviso').textContent = avisos.join(' ');
  $('#ed-erro').hidden = true;
  dlg.dataset.id = id;
  dlg.dataset.kind = kind;
  dlg.returnValue = '';
  dlg.showModal();
}

/** 2.9.9.5: "Voltou pra onde?" só aparece com o reembolso marcado. */
export function mostrarContaDoEstorno() {
  $('#ed-estorno-conta-linha').hidden = $('#ed-estorno-linha').hidden || !$('#ed-estorno').checked;
}

export async function salvarEdicao(ev) {
  const dlg = $('#editar-dialog');
  if (ev.submitter?.value !== 'ok') return; // Cancelar fecha sozinho
  ev.preventDefault();
  const tipo = ['entrada', 'prevista'].includes(dlg.dataset.kind) ? dlg.dataset.kind : 'gasto';
  const kind = tipo === 'gasto' ? 'gasto' : 'entrada';
  const lista = listaDo(tipo);
  const id = dlg.dataset.id;
  const x = lista.find(i => i.id === id);
  if (!x) return dlg.close();
  try {
    const valor = $('#ed-valor').disabled ? x.amountCents : parseAmount($('#ed-valor').value);
    let novo = editarLancamento(x, {
      amountCents: valor ?? 0, note: $('#ed-nota').value, date: $('#ed-data').value,
      ...(kind === 'entrada' ? { sourceId: $('#ed-cat').value } : { categoryId: $('#ed-cat').value }),
    }, { kind, categories: state.categories });
    // 2.9.9.1: o reembolso volta inteiro (a parte que era sua), no dia de hoje; desmarcar desfaz
    if (kind === 'gasto') {
      const quer = $('#ed-estorno').checked;
      const volta = $('#ed-estorno-conta').value || null; // 2.9.9.5
      if (quer && (!novo.estorno || (novo.estorno.contaId || null) !== volta)) novo = marcarEstorno(novo, novo.estorno?.valorCents || novo.amountCents, novo.estorno?.data || (toISODate() < novo.date ? novo.date : toISODate()), volta);
      else if (!quer && novo.estorno) novo = tirarEstorno(novo);
      else if (novo.estorno && novo.estorno.valorCents > novo.amountCents) novo = { ...novo, estorno: { ...novo.estorno, valorCents: novo.amountCents } };
    }
    await db.put(kind === 'entrada' ? db.STORES.incomes : db.STORES.expenses, novo);
    if (tipo === 'prevista') state.previstas = state.previstas.map(i => (i.id === id ? novo : i));
    else if (kind === 'entrada') state.incomes = state.incomes.map(i => (i.id === id ? novo : i));
    else state.expenses = state.expenses.map(i => (i.id === id ? novo : i));
    // 2.3.6.2 (ideia de 17/11): o "guardar a cada compra" acompanha a data nova do gasto
    if (kind === 'gasto') {
      const tr = transferenciasNaDataDoGasto(state.transferencias, id, novo.date);
      if (tr !== state.transferencias) { state.transferencias = tr; await db.setMeta('transferencias', tr); }
    }
    dlg.close();
    renderizar();
    toast(tipo === 'prevista' ? 'Entrada prevista atualizada.' : kind === 'entrada' ? 'Entrada atualizada.' : 'Gasto atualizado.');
  } catch (e) {
    $('#ed-erro').textContent = e.message || 'Não deu para salvar.';
    $('#ed-erro').hidden = false;
  }
}

// 2.3.3.6: { jaConfirmou } quando a pessoa já tocou em Confirmar no Chat (o C.A.O.S. propôs apagar)
export async function onDelete(id, kind, { jaConfirmou = false } = {}) {
  if (kind === 'transf') {
    const t = state.transferencias.find(x => x.id === id);
    if (!t || !await confirmar(`Apagar a transferência de ${formatBRL(t.amountCents)}?`, { perigo: true, sim: 'Apagar' })) return;
    state.transferencias = state.transferencias.filter(x => x.id !== id);
    await db.setMeta('transferencias', state.transferencias);
    renderizar(); renderContas();
    return toast('Transferência apagada.');
  }
  const lista = kind === 'entrada' ? state.incomes : state.expenses;
  const x = lista.find(i => i.id === id);
  if (!x || (!jaConfirmou && !await confirmar(`Apagar ${formatBRL(x.amountCents)}${x.note ? ` (${x.note})` : ''}?`, { perigo: true, sim: 'Apagar' }))) return false;
  // 2.9.9.5 (JF, 13/12): gasto pago em partes: pergunta se as outras partes vão junto (senão o gasto fica pela metade)
  const irmas = kind === 'entrada' ? [] : partesDoPagamento(state.expenses, x).filter(p => p.id !== x.id);
  const todas = irmas.length && await confirmar(`Esse gasto foi pago em ${irmas.length + 1} partes (total de ${formatBRL([x, ...irmas].reduce((t, p) => t + p.amountCents, 0))}). Apagar ${irmas.length === 1 ? 'a outra parte' : `as outras ${irmas.length} partes`} também?`, { titulo: 'Apagar as partes?', sim: 'Apagar todas', nao: 'Só esta', perigo: true })
    ? [x, ...irmas] : [x];
  const ids = new Set(todas.map(g => g.id));
  for (const g of todas) {
    await db.remove(kind === 'entrada' ? db.STORES.incomes : db.STORES.expenses, g.id);
    // a foto é a mesma nas partes: só apaga se nenhum lançamento que fica usa ela
    if (g.imageId && !lista.some(o => !ids.has(o.id) && o.imageId === g.imageId)) await imagens.apagar(g.imageId).catch(() => {});
  }
  // o que foi guardado no cofrinho por causa deste gasto sai junto (16/11)
  if (kind !== 'entrada' && state.transferencias.some(t => ids.has(t.autoDe))) {
    state.transferencias = state.transferencias.filter(t => !ids.has(t.autoDe));
    await db.setMeta('transferencias', state.transferencias);
  }
  if (kind === 'entrada') state.incomes = state.incomes.filter(i => i.id !== id);
  else state.expenses = state.expenses.filter(i => !ids.has(i.id));
  renderizar();
  toast(kind === 'entrada' ? 'Entrada apagada.' : todas.length > 1 ? `Gasto apagado (as ${todas.length} partes).` : 'Gasto apagado.');
  return true;
}

export async function verFoto(id) {
  const img = await imagens.pegar(id);
  if (!img) return toast('Foto não encontrada.');
  const url = URL.createObjectURL(img.blob);
  $('#photo-dialog-img').src = url;
  const dlg = $('#photo-dialog');
  dlg.showModal();
  dlg.addEventListener('close', () => URL.revokeObjectURL(url), { once: true });
}
