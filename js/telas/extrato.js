// 2.5.3 (JF, 04/12: "pode fazer isso, pra todos os bancos"): importar o extrato baixado do app do banco (OFX ou CSV).
// O arquivo é lido aqui no aparelho e não vai pra internet. A pessoa confere a lista e só o que ficar marcado é gravado.

import { perguntar } from '../pergunta.js';
import { $, esc, state, renderizar } from '../estado.js';
import { fontesDoEspaco, accountLabel, createAccount, createExpense, createIncome, createTransferencia, formatBRL, sugerirCategoria, toISODate, depoisDoSaldo, palpitePelaHora } from '../engine.js';
import { cofrinhoDoBanco, lerExtrato, lerExtratoPdf, mesmoBanco, prepararImportacao, propostaDosJaAnotados, resumoImportacao, textoDoArquivo, contaCertaDoExtrato, lugarDoLancamento } from '../extrato.js';
import { linhasDoPdf } from '../pdf.js';
import { categoriaPeloNome } from '../caos/conversa.js';
import * as db from '../db.js';
import { toast } from '../app.js';
import { espacoAtual } from '../espaco.js';
import { renderContas } from './contas.js';

let alvo = null; // { conta, linhas, lido, avisoBanco }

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
    const lido = await lerArquivo(f);
    mostrarImportacao(lido, certaDoExtrato(lido, alvo.conta));
  } catch (e) {
    toast(e.message || 'Não consegui ler esse arquivo.');
  }
}

/** Lê o arquivo do extrato (PDF, OFX, CSV) aqui no aparelho. Não vai pra internet. */
async function lerArquivo(f) {
  if (f.size > 5 * 1024 * 1024) throw new Error('Arquivo grande demais (mais de 5 MB). Exporte um período menor, tipo um mês.');
  const bytes = await f.arrayBuffer();
  // 2.5.6 (JF, 07/12): PDF é lido aqui mesmo (js/pdf.js); se tiver senha (às vezes o CPF), a pessoa digita
  const ehPdf = /\.pdf$/i.test(f.name) || new TextDecoder().decode(new Uint8Array(bytes, 0, 5)) === '%PDF-';
  if (!ehPdf) return lerExtrato(textoDoArquivo(bytes), f.name);
  toast('Lendo o PDF…');
  let senha;
  for (let tentativa = 0; ; tentativa++) {
    try { return lerExtratoPdf(await linhasDoPdf(bytes.slice(0), senha)); } catch (e) {
      if (!e.senha || tentativa >= 2) throw e;
      senha = await perguntar(`${e.message} Digite a senha do PDF (em muitos bancos é o CPF, só os números). Ela não sai do seu aparelho.`, '', { tipo: 'senha', titulo: 'PDF com senha', ok: 'Abrir' }); // 3.0.5
      if (!senha) throw new Error('Sem a senha não dá pra abrir esse PDF.');
    }
  }
}

// 2.5.6.1 (JF, 07/12: "cada um no seu quadrado"): extrato do PicPay aberto na conta do Banestes vai pro PicPay
const certaDoExtrato = (lido, conta) => contaCertaDoExtrato(lido, conta, state.accounts);

function mostrarImportacao(lido, certa) {
  const categoria = escolherCategoria();
  const fonte = escolherFonte();
  alvo.conta = certa.conta;
  alvo.avisoBanco = certa.aviso;
  alvo.lido = lido;
  alvo.linhas = prepararImportacao(lido, alvo.conta, { expenses: state.expenses, incomes: state.incomes, transferencias: state.transferencias, categories: state.categories, categoria, fonte, today: toISODate(), accounts: state.accounts });
  alvo.formato = lido.formato;
  mostrarLista();
  $('#extrato-dialog').showModal();
}

/**
 * 2.8.5 (JF, 08/12: "não tô conseguindo anexar PDFs no chat do C.A.O.S… ficar tirando print por print vai ser um
 * inferno"): o PDF (ou OFX/CSV) anexado no Chat abre a mesma conferência do "Importar extrato" de Contas. A conta vem
 * da legenda ("extrato do Inter"), senão do banco escrito no PDF, senão da primeira conta (e eu aviso).
 * Devolve a fala do C.A.O.S. (ou lança erro com a explicação).
 */
export async function extratoDoChat(f, { citada = null } = {}) {
  const contas = state.accounts.filter(a => a.tipo !== 'cartao');
  if (!state.accounts.length) throw new Error('Antes do extrato, cadastra a conta desse banco em 🏦 Contas (o banco e o saldo, nada de senha).');
  const lido = await lerArquivo(f);
  const doBanco = lido.banco ? state.accounts.filter(a => mesmoBanco(a.bank, lido.banco)) : [];
  const ordem = a => (a.tipo === 'cartao' ? 9 : ({ corrente: 0, poupanca: 1, cofrinho: 2 }[a.subtipo || 'corrente'] ?? 3));
  const inicial = citada || doBanco.sort((a, b) => ordem(a) - ordem(b))[0] || contas[0] || state.accounts[0];
  alvo = { conta: inicial, linhas: [] };
  const certa = citada ? certaDoExtrato(lido, inicial) : { conta: inicial, aviso: doBanco.length ? ''
    : lido.banco ? `Esse extrato parece do ${lido.banco}, que não está em Contas: vou lançar em ${accountLabel(inicial)}. Se não for, cancele, cadastre o ${lido.banco} e mande de novo.`
      : `Não achei o nome do banco no arquivo: vou lançar em ${accountLabel(inicial)}. Se for outra conta, cancele e mande de novo com a legenda, ex.: "extrato do Inter".` };
  mostrarImportacao(lido, certa);
  return `Abri o extrato (${lido.formato}) de ${accountLabel(alvo.conta)}: ${alvo.linhas.length} ${alvo.linhas.length === 1 ? 'lançamento' : 'lançamentos'}. Confere a lista que abriu e toca em importar. O que parece repetido vem desmarcado, pra não contar duas vezes.`;
}

/**
 * 2.5.6.2 (JF, 07/12: "ele tem que ler cada palavra e achar as palavras-chave… cada hora e cada lugar importam").
 * Ordem: 1) o que você já me ensinou sobre esse lugar; 2) o nome do lugar (Extrabom Supermercados → Mercado,
 * Posto Shell → Transporte; em Pix é palpite); 3) palavra parecida com o que você já lançou (palpite); 4) a hora
 * (palpite, só compra, nunca Pix pra pessoa). Palpite e "nada disso" (Outros) eu pergunto um por um depois de importar.
 */
function escolherCategoria() {
  const ensinado = {}; // lugar → { categoria: votos }
  const historico = [];
  for (const e of state.expenses) {
    if (!e.note || !e.categoryId) continue;
    const lugar = lugarDoLancamento(e.note);
    if (!lugar) continue;
    // Outros só conta como "ensinado" quando a pessoa escolheu Outros de propósito
    if (e.categoryId !== 'outros' || e.categoriaConfirmada) (ensinado[lugar] ||= {})[e.categoryId] = (ensinado[lugar]?.[e.categoryId] || 0) + 1;
    if (e.categoryId !== 'outros') historico.push({ note: lugar, categoryId: e.categoryId });
  }
  const existe = id => id && state.categories.some(c => c.id === id);
  return (desc, { lugar, hora, valorCents }) => {
    if (!lugar) return null;
    const ja = Object.entries(ensinado[lugar] || {}).sort((a, b) => b[1] - a[1])[0];
    if (ja && existe(ja[0])) return ja[0];
    // Pix e transferência podem ser pra uma pessoa ("Fulano da Luz" não é conta de luz): o chute vira pergunta
    const praPessoa = /\b(pix|ted|doc|transf)/i.test(desc);
    const n = categoriaPeloNome(lugar, state.categories);
    if (n && n !== 'outros') return praPessoa ? { id: n, por: 'palpite pelo nome' } : n;
    // parecido com o que você já lançou (uma palavra em comum, tipo o bairro) também é só palpite
    const h = sugerirCategoria(lugar, historico)?.categoryId;
    if (existe(h) && h !== 'outros') return { id: h, por: 'palpite pelo que você já lançou' };
    if (!praPessoa) {
      const p = palpitePelaHora({ nome: lugar, hora, valorCents });
      if (existe(p)) return { id: p, por: `palpite pelo horário (${hora}h)` };
    }
    return null;
  };
}

/** 2.5.7.1 (JF, 07/12): entrada de quem já pagou antes (a empresa → Salário) vai pra mesma fonte. */
function escolherFonte() {
  const visto = {}; // lugar → { fonte: vezes }
  for (const i of state.incomes) {
    if (!i.note || !i.sourceId || i.sourceId === 'outros') continue;
    const lugar = lugarDoLancamento(i.note);
    if (lugar) (visto[lugar] ||= {})[i.sourceId] = (visto[lugar]?.[i.sourceId] || 0) + 1;
  }
  return (desc, { lugar }) => Object.entries(visto[lugar] || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}

const dia = iso => iso ? `${iso.slice(8)}/${iso.slice(5, 7)}` : '';

function mostrarLista() {
  const { conta, linhas } = alvo;
  const cats = state.categories.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  const lista = fontesDoEspaco(espacoAtual());
  for (const l of linhas) if (l.tipo === 'entrada' && !lista.some(s => s.id === l.sourceId)) l.sourceId = 'outros';
  const fontes = lista.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
  $('#extrato-titulo').textContent = `Extrato de ${accountLabel(conta)}`;
  const antes = conta.tipo !== 'cartao' && linhas.some(l => !depoisDoSaldo({ date: l.data, createdAt: Date.now() }, conta));
  const { lido } = alvo;
  // 2.5.6.1 (JF, 07/12: "entender períodos, como entrou, como saiu"): o resumo do extrato antes da lista
  // 2.5.7.3: soma pelas linhas já entendidas (na fatura do cartão, compra positiva é saída)
  const tot = { entrou: linhas.filter(l => l.tipo === 'entrada').reduce((t, l) => t + l.valorCents, 0), saiu: linhas.filter(l => l.tipo === 'gasto').reduce((t, l) => t + l.valorCents, 0) };
  const per = lido.periodo?.inicio ? `De ${dia(lido.periodo.inicio)} a ${dia(lido.periodo.fim)}: ` : '';
  $('#extrato-resumo').textContent = `${per}entrou ${formatBRL(tot.entrou)} e saiu ${formatBRL(tot.saiu)}.`;
  const proCartao = linhas.filter(l => l.contaId && l.contaId !== conta.id).length;
  $('#extrato-aviso').textContent = [alvo.avisoBanco,
    `Li ${linhas.length} ${linhas.length === 1 ? 'lançamento' : 'lançamentos'} (${alvo.formato}). Confira as categorias; o que vier desmarcado eu explico do lado.`,
    proCartao ? `${proCartao} ${proCartao === 1 ? 'compra foi' : 'compras foram'} no crédito: ${proCartao === 1 ? 'vai' : 'vão'} pro cartão, não pra conta.` : '',
    antes ? 'Os de antes do saldo que você informou entram só na conta do mês: o saldo não muda por causa deles.' : ''].filter(Boolean).join(' ');
  // atualizar o saldo da conta pelo saldo do fim do extrato (só se o extrato for mais novo que o saldo de agora)
  const sf = lido.saldoFinal;
  const podeSaldo = sf && conta.tipo !== 'cartao' && sf.data && sf.data >= toISODate(new Date(conta.balanceAt || 0));
  $('#extrato-saldo-campo').hidden = !podeSaldo;
  $('#extrato-saldo').checked = !!podeSaldo;
  if (podeSaldo) $('#extrato-saldo-texto').textContent = `Atualizar o saldo de ${accountLabel(conta)} pra ${formatBRL(sf.cents)} (fim do extrato, ${dia(sf.data)})`;
  $('#extrato-lista').innerHTML = linhas.map(l => `
    <li class="extrato-item${l.marcado ? '' : ' desmarcado'}">
      <label class="extrato-check"><input type="checkbox" data-ext-marca="${l.n}" ${l.marcado ? 'checked' : ''} aria-label="Importar ${esc(l.descricao)}"></label>
      <div class="extrato-info">
        <span class="extrato-desc">${esc(l.nota || l.descricao)}</span>
        <small class="muted">${dia(l.data)}${l.motivo ? ` · <span class="tag outro">${esc(l.motivo)}</span>` : ''}${l.destino ? ` · <span class="tag">${esc(l.destino)}</span>` : ''}${l.palpite ? ` · <span class="tag">${esc(l.palpite)}</span>` : l.semCategoria && !l.motivo ? ' · <span class="tag outro">sem categoria</span>' : ''}</small>
        ${l.cofrinho === 'ida' || l.cofrinho === 'volta' ? '' : `<select data-ext-cat="${l.n}" aria-label="Categoria">${l.tipo === 'gasto' ? cats : fontes}</select>`}
      </div>
      <span class="num extrato-valor ${l.tipo === 'gasto' ? 'bad' : 'ok'}">${l.tipo === 'gasto' ? '−' : '+'}${formatBRL(l.valorCents)}</span>
    </li>`).join('');
  for (const l of linhas) { const sel = $(`[data-ext-cat="${l.n}"]`); if (sel) sel.value = l.tipo === 'gasto' ? l.categoryId : l.sourceId; }
  atualizarBotao();
}

function atualizarBotao() {
  const r = resumoImportacao(alvo.linhas);
  $('#extrato-ok').textContent = r.n ? `Importar ${r.n}` : 'Nada marcado';
  $('#extrato-ok').disabled = !r.n;
  $('#extrato-total').textContent = r.n ? `${r.gastos ? `${formatBRL(r.gastos)} de gastos` : ''}${r.gastos && r.entradas ? ' e ' : ''}${r.entradas ? `${formatBRL(r.entradas)} de entradas` : ''}${r.cofrinho ? `${r.gastos || r.entradas ? ' e ' : ''}${r.cofrinho} ${r.cofrinho === 1 ? 'movimento' : 'movimentos'} do cofrinho` : ''}.` : '';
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
    if (l.tipo === 'gasto') { l.categoryId = c.value; l.escolhida = true; } else l.sourceId = c.value; // escolheu na lista: não pergunto de novo
  }
}

/** Confirmar: grava o que ficou marcado, cada um com o id do banco (assim, importar de novo não repete). */
export async function confirmarImportacao(ev) {
  if (ev.submitter?.value !== 'ok') return;
  ev.preventDefault();
  const { conta, linhas, lido } = alvo;
  const gastos = [], entradas = [], perguntar = [];
  // 2.5.6.1: se o saldo vai virar o do fim do extrato, o que é do último dia já está dentro dele: conta como anotado
  // antes do saldo (senão somaria de novo). O resto fica com a hora de agora (a ofensiva não ganha dia falso).
  const diaSaldo = $('#extrato-saldo').checked && !$('#extrato-saldo-campo').hidden ? lido?.saldoFinal?.data : null;
  // extrato que termina hoje: o saldo vale de "agora" (o que a pessoa anotar depois ainda mexe nele)
  const saldoAt = diaSaldo ? Math.min(Date.now() - 1000, new Date(`${diaSaldo}T23:59:59`).getTime()) : 0;
  const anotado = iso => iso === diaSaldo ? saldoAt - 1 : Date.now();
  // 2.8.4.3 (JF, 08/12: "você não tinha cofrinho desse banco? Ele já cria, pra te facilitar a vida"): o dinheiro que foi
  // ou voltou do cofrinho vira transferência entre a conta e o cofrinho do banco; sem cofrinho, eu crio (saldo começa no
  // dia do primeiro movimento, com o que o extrato mostrou)
  const doCofrinho = linhas.filter(x => x.marcado && x.cofrinho);
  let cofrinho = null, criado = false;
  const transfs = [];
  if (doCofrinho.length) {
    cofrinho = state.accounts.find(a => a.id === doCofrinho[0].cofrinhoId) || cofrinhoDoBanco(conta, state.accounts);
    if (!cofrinho) {
      const primeiro = doCofrinho.map(x => x.data).sort()[0];
      cofrinho = createAccount({ bank: conta.bank, nickname: 'Cofrinho', subtipo: 'cofrinho', balanceCents: 0 }, { now: new Date(new Date(`${primeiro}T00:00:00`).getTime() - 1) });
      await db.put(db.STORES.accounts, cofrinho);
      state.accounts.push(cofrinho);
      criado = true;
    }
    for (const l of doCofrinho) {
      if (l.cofrinho === 'rende') continue; // o rendimento vira entrada lá embaixo, no cofrinho
      const [deId, paraId] = l.cofrinho === 'ida' ? [conta.id, cofrinho.id] : [cofrinho.id, conta.id];
      transfs.push({ ...createTransferencia({ deId, paraId, amountCents: l.valorCents, date: l.data, note: l.nota || l.descricao }, { accounts: state.accounts }), createdAt: anotado(l.data), importId: l.idBanco });
    }
    if (transfs.length) { state.transferencias = [...state.transferencias, ...transfs]; await db.setMeta('transferencias', state.transferencias); }
  }
  for (const l of linhas.filter(x => x.marcado && x.cofrinho !== 'ida' && x.cofrinho !== 'volta')) {
    const contaId = l.cofrinho === 'rende' && cofrinho ? cofrinho.id : (l.contaId || conta.id);
    if (l.tipo === 'gasto') {
      const noCartao = state.accounts.find(a => a.id === contaId)?.tipo === 'cartao';
      const forma = noCartao ? 'credito' : /\bpix\b/i.test(l.descricao) ? 'pix' : 'debito';
      const g = { ...createExpense({ amountCents: l.valorCents, categoryId: l.categoryId, note: l.nota || l.descricao, date: l.data, accountId: contaId, forma }, { categories: state.categories }), createdAt: anotado(l.data), importId: l.idBanco };
      gastos.push(g);
      if ((l.semCategoria || l.palpite) && !l.escolhida) perguntar.push({ id: g.id, descricao: l.descricao, data: l.data, valorCents: l.valorCents, categoryId: g.categoryId, palpite: l.palpite });
    } else {
      entradas.push({ ...createIncome({ amountCents: l.valorCents, sourceId: l.cofrinho === 'rende' ? 'rendimento' : l.sourceId, note: l.nota || l.descricao, date: l.data, accountId: contaId }), createdAt: anotado(l.data), importId: l.idBanco });
    }
  }
  if (gastos.length) await db.putMany(db.STORES.expenses, gastos);
  if (entradas.length) await db.putMany(db.STORES.incomes, entradas);
  state.expenses.push(...gastos);
  state.incomes.push(...entradas);
  // 2.5.6.1 (JF: "período atual de cada banco"): o saldo da conta vira o do fim do extrato, se a pessoa deixou marcado
  let saldoNovo = '';
  if ($('#extrato-saldo').checked && !$('#extrato-saldo-campo').hidden && lido?.saldoFinal) {
    const atualizada = { ...conta, balanceCents: lido.saldoFinal.cents, balanceAt: saldoAt };
    await db.put(db.STORES.accounts, atualizada);
    const i = state.accounts.findIndex(a => a.id === conta.id);
    if (i >= 0) state.accounts[i] = atualizada;
    saldoNovo = ` Saldo de ${accountLabel(conta)}: ${formatBRL(atualizada.balanceCents)}.`;
  }
  $('#extrato-dialog').close();
  renderContas(); renderizar();
  const r = resumoImportacao(linhas);
  toast(`Pronto! Importei ${r.n} de ${accountLabel(conta)}: ${[r.gastos ? `${formatBRL(r.gastos)} em gastos` : '', r.entradas ? `${formatBRL(r.entradas)} em entradas` : ''].filter(Boolean).join(' e ')}.${saldoNovo} Se uma categoria ficou errada, é só editar no Mês.`);
  alvo = null;
  // 2.8.4.2 (JF, 08/12): o que já estava anotado com outra data (ou sem conta) o C.A.O.S. pergunta no Chat se acerta
  // 2.8.4.3: o C.A.O.S. conta o que fez com o cofrinho (e que criou, se não tinha)
  if (cofrinho && doCofrinho.length) {
    const ida = transfs.filter(t => t.paraId === cofrinho.id).reduce((t, x) => t + x.amountCents, 0);
    const volta = transfs.filter(t => t.deId === cofrinho.id).reduce((t, x) => t + x.amountCents, 0);
    const mov = [ida ? `${formatBRL(ida)} foram pro cofrinho` : '', volta ? `${formatBRL(volta)} voltaram pra conta` : ''].filter(Boolean).join(' e ');
    const txt = criado
      ? `Vi que no extrato tinha dinheiro indo pro cofrinho do ${conta.bank}, mas você não tinha cofrinho desse banco. Pra você não precisar criar, mandar o PDF de novo nem declarar tudo outra vez, já fiz a boa: criei o "${accountLabel(cofrinho)}" em 🏦 Contas${mov ? ` e anotei: ${mov}` : ''}. Isso não é gasto nem entrada, é só o dinheiro mudando de lugar. Ele começou do zero com o que vi no extrato: se já tinha dinheiro guardado antes, me fala "o saldo do meu cofrinho do ${conta.bank} é X" (ou manda o print) que eu acerto o saldo. E me conta quanto ele rende, tipo "meu cofrinho do ${conta.bank} rende 100% do CDI": cada banco tem o seu, então deixei um lembrete no Início até você informar. Depois você me paga uma coxinha, fechou?`
      : `Anotei o cofrinho certinho em ${accountLabel(cofrinho)}${mov ? `: ${mov}` : ''}. Não é gasto nem entrada, só o dinheiro mudando de lugar.`;
    import('./chat.js').then(c => c.addMsg({ de: 'caos', texto: txt })).catch(() => {});
  }
  const prop = propostaDosJaAnotados(linhas, conta);
  if (prop) import('./chat.js').then(c => c.addMsg({ de: 'caos', texto: prop.texto, ...(prop.acao ? { acao: prop.acao } : {}) })).catch(() => {});
  // 2.5.6.2 (JF, 07/12): o que ficou sem categoria (ou foi palpite) eu pergunto um por um, pra ninguém ir pro lugar errado
  if (perguntar.length) setTimeout(() => comecarPerguntas(perguntar), 600);
}

// ---------- Um por um: "ficou sem categoria, me ensina?" (2.5.6.2, JF, 07/12) ----------
let fila = null; // { itens, i }

function comecarPerguntas(itens) {
  fila = { itens, i: 0 };
  $('#ensinar-cat').innerHTML = state.categories.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  mostrarPergunta();
  $('#ensinar-dialog').showModal();
}

function mostrarPergunta() {
  const x = fila.itens[fila.i];
  const nome = state.categories.find(c => c.id === x.categoryId)?.name || 'Outros';
  $('#ensinar-conta').textContent = `${fila.i + 1} de ${fila.itens.length}`;
  $('#ensinar-texto').textContent = x.palpite
    ? `"${x.descricao}" (${dia(x.data)}, ${formatBRL(x.valorCents)}): chutei ${nome}, ${x.palpite}. Acertei? Se não, me mostra onde foi.`
    : `"${x.descricao}" (${dia(x.data)}, ${formatBRL(x.valorCents)}) ficou sem categoria. Lembra onde gastou, ou posso deixar em Outros? Me ensina que da próxima vez eu já vou saber.`; // 2.5.7.2 (JF, 07/12): frase mais certinha
  $('#ensinar-cat').value = x.categoryId;
}

/** Botões da pergunta: Salvar (a categoria escolhida), Deixar em Outros, ou Depois (para tudo; fica onde está). */
export async function respondeuPergunta(ev) {
  ev.preventDefault();
  const botao = ev.submitter?.value;
  if (!fila || botao === 'parar' || !botao) { $('#ensinar-dialog').close(); fila = null; return; }
  const x = fila.itens[fila.i];
  const cat = botao === 'outros' ? 'outros' : $('#ensinar-cat').value;
  const g = state.expenses.find(e => e.id === x.id);
  if (g && state.categories.some(c => c.id === cat)) {
    // categoriaConfirmada: a pessoa escolheu (até o Outros); da próxima vez esse lugar já vai direto
    const novo = { ...g, categoryId: cat, categoriaConfirmada: true };
    await db.put(db.STORES.expenses, novo);
    state.expenses[state.expenses.indexOf(g)] = novo;
  }
  fila.i++;
  if (fila.i < fila.itens.length) return mostrarPergunta();
  $('#ensinar-dialog').close();
  const n = fila.itens.length;
  fila = null;
  renderizar();
  toast(n === 1 ? 'Valeu! Anotei onde vai esse lugar.' : `Valeu! Os ${n} foram pro lugar certo, e eu aprendi esses lugares.`);
}
