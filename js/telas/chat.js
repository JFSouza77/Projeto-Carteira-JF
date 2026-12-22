// Tela do Chat (16/11, corte do app.js): mensagens, pergunta pro C.A.O.S. e pra IA online, fila do "amanhã eu trago",
// confirmar o que ele propôs, foto e print no chat. Mudou só de arquivo, o jeito de funcionar é o mesmo.
// Quem grava continua sendo a UI (via db.js), depois do Confirmar da pessoa.

import { $, catById, dados, esc, renderizar, state } from '../estado.js';
import { FORMAS, criarAvatar, formaPara, rostoDaForma } from '../avatar.js';
import { aplicarVariante, expressaoNaFala, pararExpressao, varianteDaMsg } from '../avatar_variantes.js'; // 2.6.2 (JF, 07/12): 4 caras extras por emoção
import { IDENTIDADE, SUGESTOES, ajeitarRapaz, comoChamar, conversar, curiosidadeDoGasto, humorParaIA, emocaoDoMomento, rostoAvulso, LEVA_MS } from '../caos/index.js';
import { cadastroCompleto, createPlano, accountBalance, createAccount, createCartao, lancamentoNaConta, formatMoeda, moedaDaConta, saldoDePartida, contaDoPapel, textoPapel, createCompromisso, createIncome, createInvestimento, ajustarCartao, transferenciasNaDataDoGasto, accountLabel, createTransferencia, marcarEstorno, diaDoMes, shiftMonth, depoisDoSaldo, marcarRecebido, editarConta, editarLancamento, formatBRL, textoRendeCdi, sugerirCategoria, toISODate, palpitePelaHora, faturaDoCartao, parcelasQueFaltam } from '../engine.js';
import * as conta from '../conta.js';
import { pareceConversa } from '../caos/nome.js'; // 3.7.0
import { assuntoDeDinheiro, contaCitada, cartaoDaFatura, categoriaPeloNome, lerPagamento, perguntaDePesquisaGeral, MEDIA_ESGOTADA, MEDIA_POR_DIA, PESADA_ESGOTADA, PESADA_USADA, respostaAcordando, respostaTextoLongo, textoLongoDemais, respostaForaDoFoco, respostaPapoLivre, seguirPagamento } from '../caos/conversa.js';
import * as db from '../db.js';
import { nomeDoPrint, separarRepetidos, lugarDoLancamento } from '../extrato.js';
import { falar, falaTerminou } from '../voz.js';
import { fraseDoPrint, resumoDoPrint } from '../caos/ofertas.js';
import { avisoDaTaxa, avisoDoPagamento, descricaoDaLegenda, dicaDaCompra, jurosDoPrint, lojaOnline, notaComProduto, notaDoPrint, pagamentoDoPrint, parcelasDoPrint, propostaDeAssinatura } from '../caos/economia.js'; // 3.2.5: print de app
import { ehRecusa, fatoDaRecusa, printRecusado } from '../caos/recusa.js'; // 3.3.0: compra recusada
import { ehInvestimentoFeito } from '../caos/investimento.js'; // 2.8.5
import { propostaDoCartao } from '../caos/cartao_print.js'; // 2.8.5.1
import { ATALHOS_CHAT } from '../caos/atalhos.js'; // 2.8.7: atalhos do Chat (jeito C6 Assistant)
import { agendadosDaLeitura, perguntaDoAgendado } from '../caos/agendados.js'; // 3.5.0: agendamento no print
import { cofrinhoDaLeitura, estornosDaLeitura, propostasDeCofrinho, propostasDeEstorno } from '../caos/estornos.js'; // 2.9.9.1: estorno e cofrinho no print
import { PERGUNTA_SALDO, nomeDoBanco, falaDoRendimento, pedeSaldo, propostaDeSaldos, propostaDosPontos, rendimentoNovo, saldosDaLeitura, saldosDoTexto } from '../caos/saldo_foto.js'; // 3.4.8: print de saldo
import * as ia from '../ia.js';
import * as imagens from '../imagens.js';
import { garantirCadastro, MENOS_MOVIMENTO, avatarFala, avatares, formaDaMsg, guardarMemoria, ic, narrate, respostaDeTrabalho, nomeForma, onboardingResposta, pintarRosto, renderPerfil, rostoAtual, setRosto } from '../app.js';
import { onDelete, registrarEntrada, registrarGasto } from './lancar.js';
import { guardarEmMeta, iniciarMeta, metaResposta, renderMes, salvarMetas } from './mes.js';
import { ligarFinalAoCartao, renderContas } from './contas.js';

// 3.0.9: lembra quais assinaturas o print já ofereceu como compromisso, pra o Confirmar do gasto não oferecer de novo
const assinaturaOferecida = new Set();
const chaveAssinatura = g => `${g.note || ''}|${g.amountCents || 0}`;

// A IA online não recebe o nome da pessoa (privacidade): ela escreve {nome} e o app troca aqui, no aparelho (JF, 16/11)

export function trocarNome(texto, nome) {
  const t = String(texto ?? '');
  if (!t.includes('{nome}')) return t;
  if (nome) return t.replaceAll('{nome}', nome);
  return t.replace(/,\s*\{nome\}/g, '').replace(/\{nome\}\s*,\s*/g, '').replace(/\{nome\}/g, '').replace(/\s{2,}/g, ' ').trim();
}

export function addMsg(msg) {
  if (msg.texto) msg.texto = trocarNome(ajeitarRapaz(msg.texto, comoChamar(state.perfil)), comoChamar(state.perfil)); // 2.3.6.10: "Rapaz…" sem o nome logo depois
  if (msg.de === 'caos' && !msg.rosto) {
    msg.rosto = msg.temp
      ? rostoAvulso('pensando', { mood: state.settings.mood, memory: state.caosMemory })
      : emocaoDoMomento(state.caosMemory, state.settings.mood).rosto
        || rostoAvulso(undefined, { mood: state.settings.mood, memory: state.caosMemory });
  }
  // 2.7.5.1 (JF, 08/12: "ele tá com o ar de festeiro, mas respondeu com o economista; tá dissociado"): mensagem do
  // C.A.O.S. com assunto próprio (o Economista do cartão recusado e da dica do print) troca também o avatar do topo
  if (msg.de === 'caos' && !msg.temp && msg.assunto) pintarRosto(msg.rosto, msg.assunto);
  // 2.8.6 (JF, 09/12: elfo no topo, robô no balão): a fala nasce com a forma que o topo mostra (a do assunto dela)
  if (msg.de === 'caos' && !msg.temp && !msg.digitando && !msg.forma && rostoAtual.forma && (!msg.rosto || msg.rosto === rostoAtual.rosto || msg.assunto)) msg.forma = rostoAtual.forma;
  state.chat.push(msg);
  if (state.chat.length > 60) state.chat.splice(0, state.chat.length - 60);
  db.setMeta('chat', state.chat.filter(m => !m.temp).map(({ url, ...m }) => m)).catch(() => {});
  renderChat();
}


// 2.5.9.3: retrato parado de cada forma (feito uma vez, com o avatar de verdade, e reaproveitado nos balões antigos)
const retratos = new Map();
// 2.6.2 (JF, 07/12): o retrato guarda também a cara (v), pra mensagens seguidas não repetirem a mesma expressão
function retratoDaForma(forma, v = 0) {
  const chave = `${forma}:${v}`;
  if (retratos.has(chave)) return retratos.get(chave);
  const tmp = document.createElement('span');
  tmp.style.cssText = 'position:fixed;left:-200px;top:0;width:40px;height:40px';
  document.body.appendChild(tmp);
  let r = null;
  try {
    const a = criarAvatar(tmp, { tamanho: 'pequeno', forma });
    aplicarVariante(tmp, forma, v);
    // 2.8.1.1 (JF, 08/12: "dá umas travadinhas"): o retrato do balão antigo levava os acessórios de todas as formas
    // (~880 peças cada); fica só o que aparece. A forma do retrato não muda, então nada some na tela
    tmp.querySelectorAll('.acc:not(.on)').forEach(e => e.remove());
    r = { html: tmp.innerHTML, cor: tmp.style.getPropertyValue('--cor'), forma: tmp.dataset.forma, veste: tmp.dataset.veste || '' };
    a.destruir();
  } catch { r = null; }
  tmp.remove();
  retratos.set(chave, r);
  return r;
}
let ultimaFalada = -1; // o índice do último balão cuja boca já falou (re-render não fala de novo)
function avatarDosBaloes(log) {
  if (avatares.balao) pararExpressao(avatares.balao.el); // 2.6.4: trocas de cara pendentes não sobram pro balão novo
  try { avatares.balao?.destruir(); } catch { /* segue */ }
  avatares.balao = null;
  const els = [...log.querySelectorAll('[data-msg]')];
  const vivoEl = els.at(-1);
  for (const el of els) {
    const i = Number(el.dataset.msg), m = state.chat[i];
    if (!m) continue;
    const f = formaDaMsg(m), forma = FORMAS[f];
    if (!forma) { setRosto(el, rostoDaForma(f, m.rosto, i)); continue; } // forma desconhecida: o rostinho segura (3ª lei)
    el.className = 'caos-face mini av-balao';
    el.title = forma.nome.replace(/^\S+\s/, '');
    if (el === vivoEl) {
      try {
        avatares.balao = criarAvatar(el, { tamanho: 'pequeno', forma: f });
        aplicarVariante(el, f, varianteDaMsg(i));
        if (i > ultimaFalada && !m.digitando && !m.temp) {
          ultimaFalada = i;
          const fala = String(m.texto || '').slice(0, 400);
          avatares.balao.falarPor?.(fala);
          // 2.6.4 (JF, 07/12): enquanto fala, a cara muda de leve 1 ou 2 vezes e volta
          expressaoNaFala(el, { forma: f, texto: fala, av: avatares.balao, menosMov: MENOS_MOVIMENTO.matches });
        }
        continue;
      } catch { /* cai no retrato */ }
    }
    const r = retratoDaForma(f, varianteDaMsg(i));
    if (!r) { setRosto(el, rostoDaForma(f, m.rosto, i)); continue; }
    el.classList.add('avatar', 'avatar-pequeno', 'parado');
    el.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--cor', r.cor || forma.cor);
    el.dataset.forma = r.forma; el.dataset.veste = r.veste;
    el.innerHTML = r.html;
  }
}

// 2.8.6 (JF, 09/12: "o avatar que tá no chat e o avatar que tá lá no topo"): o topo do Chat mostra a mesma forma e a
// mesma cara (a variação da emoção) do balão mais novo do C.A.O.S.
let topoVar = 0;
function topoIgualAoBalao() {
  let i = state.chat.length - 1;
  while (i >= 0 && !(state.chat[i].de === 'caos' && !state.chat[i].digitando)) i--;
  if (i < 0) return;
  const m = state.chat[i], f = formaDaMsg(m);
  if (!FORMAS[f]) return;
  const av = avatares.chat, el = $('#chat-avatar');
  try {
    const v = m.temp ? 0 : varianteDaMsg(i);
    if (av && av.atual !== f) av.mostrar(f, { imediato: true });
    else if (av && topoVar && !v) av.rosto(f); // estava com uma cara extra: volta pra cara da forma
    if (el && v) aplicarVariante(el, f, v);
    topoVar = v;
  } catch { /* o avatar é enfeite: se falhar, a conversa segue */ }
  setRosto($('#chat-face'), rostoDaForma(f, m.rosto, i));
  $('#chat-mood').textContent = nomeForma(f);
}

export function renderChat() {
  const log = $('#chat-log');
  if (!state.chat.length) {
    log.innerHTML = `<li class="msg caos-msg"><span class="who">C.A.O.S.</span>Oi! Sou o C.A.O.S. ${esc(IDENTIDADE.slogan)} Me pergunta dos seus gastos, manda "gastei 30 no mercado" ou a foto de um comprovante.</li>`;
  } else {
    log.innerHTML = state.chat.map((m, i) => {
      if (m.de === 'eu') {
        return `<li class="msg eu">${m.url ? `<img src="${esc(m.url)}" alt="Foto enviada">` : ''}${esc(m.texto || '')}</li>`;
      }
      const acao = m.acao && !m.acaoFeita
        ? `<div class="acao"><button class="sim" data-acao="${i}" data-ok="1">${ic('i-ok')} Confirmar</button><button class="nao" data-acao="${i}" data-ok="0">Cancelar</button></div>`
        : '';
      const f = formaDaMsg(m), fcor = FORMAS[f]?.cor || 'var(--caos)';
      if (m.digitando) return `<li class="msg caos-msg pensando digitando" style="--msg-cor:${fcor}" aria-label="C.A.O.S. está digitando"><span class="who" aria-hidden="true"><span class="caos-face mini" data-msg="${i}"></span></span><span class="pontos" aria-hidden="true"><i></i><i></i><i></i></span> digitando</li>`;
      return `<li class="msg caos-msg ${m.temp ? 'pensando' : ''}" style="--msg-cor:${fcor}"><span class="who" aria-label="C.A.O.S.${m.ia ? ' com IA' : ''}"><span class="caos-face mini" data-msg="${i}" aria-hidden="true"></span>${m.ia ? '<span class="tag-ia">IA</span>' : ''}</span>${textoDaMsg(m.texto)}${acao}</li>`;
    }).join('');
    // 2.5.9.3 (JF, 07/12: "eu queria que você realmente colocasse o avatar, igual estão fazendo no Perfil"): cada balão
    // leva o avatar da forma que fala, no lugar do rostinho de texto. O do balão mais novo é vivo (pisca, mexe e a boca
    // acompanha a fala); os de antes ficam parados (um retrato da forma), pra conversa longa não pesar no celular
    avatarDosBaloes(log);
    topoIgualAoBalao();
  }
  const ult = [...state.chat].reverse().find(m => m.de === 'caos');
  // 2.8.7 (JF, 10/12: "sugestões do que pesquisar… sucinto, direto"): sem sugestão própria da fala, os atalhos curtos
  const sug = ult?.sugestoes?.length ? ult.sugestoes : ATALHOS_CHAT;
  // atalhos pras outras abas (ideia do AI Studio, 13/11): só levam até lá, nunca fazem nada sozinhos
  const ATALHOS = [['#lancar', 'i-lancar', 'Lançar'], ['#contas', 'i-contas', 'Contas'], ['#mes', 'i-mes', 'Mês']];
  $('#chat-suggestions').innerHTML = sug.map(s => `<button type="button" class="chip" data-sug="${esc(s)}">${esc(s)}</button>`).join('')
    + (state.onboarding || state.metaFlow ? [] : ATALHOS).map(([h, i, t]) => `<button type="button" class="chip atalho" data-ir="${h}" aria-label="Ir para ${t}">${ic(i)} ${t}</button>`).join('');
  if (!$('#tela-conversa').hidden) window.scrollTo(0, document.body.scrollHeight);
}

export const IA_POR_DIA = 20;

export const iaRecentes = new Map();

export async function usoDaIAHoje() {
  const u = await db.getMeta('iaUso', null).catch(() => null);
  return u && u.dia === toISODate() ? u : { dia: toISODate(), n: 0 };
}

// 2.9.9.8 (JF, 14/12: "o próprio aplicativo poderia informar… por hoje você acabou enviando muitas fotos… seu timer reseta
// amanhã no horário tal"; "não significa que eu quero limitar"): quando faltam 5, falta 1 e no último uso do dia, o
// C.A.O.S. avisa uma vez, depois da resposta. Quando o servidor já recusou (429), a própria mensagem de erro explica.
const avisosDeUso = new Set();
ia.aoMudarUso((u, contou) => {
  const el = $('#ai-uso-dia');
  if (el) el.textContent = ia.textoUsoDia(u);
  const a = contou && !u.esgotou && ia.avisoDeUso(u); // só olhar o uso em Ajustes não gera aviso
  if (!a || avisosDeUso.has(`${u.dia}:${a.chave}`)) return;
  avisosDeUso.add(`${u.dia}:${a.chave}`);
  setTimeout(() => addMsg({ de: 'caos', texto: a.texto }), 1500);
});

// 2.1.3.1 (GPT, 16/11): conta o uso do mês (aparelho × IA online × memória) pra ver onde vai o crédito
async function anotarUso(tipo) {
  try {
    const mes = toISODate().slice(0, 7);
    const uso = ia.contarUsoIA(await db.getMeta('iaMes', null), mes, tipo);
    await db.setMeta('iaMes', uso);
    const el = $('#ai-uso');
    if (el) el.textContent = ia.descreverUsoIA(uso, mes); // Ajustes já mostra o número novo, sem reabrir o app
  } catch { /* contador é só informação: se falhar, a conversa segue */ }
}

/** Foco da conversa (2.3.1): 'financas' (padrão) ou 'livre'. O criador começa no livre (JF: "pode me responder assim"). */
export function focoAtual() {
  return state.settings.iaFoco || (state.perfil?.seloCriador ? 'livre' : 'financas');
}

export async function enviarPergunta(texto, { doPrint = false } = {}) {
  const t = String(texto || '').trim();
  if (!t) return;
  // 3.7.0: na pergunta única "como te chamo?", uma pergunta ou pedido não vira apelido; fecha a pergunta e segue a conversa
  if (state.onboarding?.unico && state.onboarding.passo === 'chamar' && pareceConversa(t)) state.onboarding = null;
  // 2.9.6: o mesmo na pergunta "você trabalha com quê?" (a não ser que a resposta diga um trabalho)
  if (state.onboarding?.unico && state.onboarding.passo === 'trabalho' && pareceConversa(t) && !respostaDeTrabalho(t)) state.onboarding = null;
  if (state.onboarding) return onboardingResposta(t);
  if (state.metaFlow) return metaResposta(t);
  if (!doPrint) addMsg({ de: 'eu', texto: t });
  // 2.3.4.2 (JF, 17/11): texto enorme não vai pra IA nem pro entendimento; ele pede pra resumir (com palpites)
  if (!doPrint && textoLongoDemais(t)) {
    const r = respostaTextoLongo(t, state.categories);
    await respiro(r.texto);
    addMsg({ de: 'caos', texto: r.texto, sugestoes: r.sugestoes.length ? r.sugestoes : SUGESTOES.slice(0, 5), assunto: 'texto_longo' });
    pintarRosto(null, 'texto_longo'); // 2.3.4.3: o Recalculando (GPS)
    if (state.settings.voice) falar(r.texto);
    await anotarUso('local');
    return;
  }
  // 3.1.9 (JF, 07/12: "a gente pode dar um reporte nisso"): o criador pede o relatório das piadas no Chat
  if (state.perfil?.seloCriador && /relat[oó]rio d[ae]s? (piadas|zoeiras|feedback)/i.test(t) && state.settings.aiUrl) {
    try {
      const { itens = [] } = await ia.relatorioFeedback(state.settings.aiUrl);
      const linhas = itens.slice(0, 10).map(x => `• ${x.trecho ? `"${x.trecho}"` : `(sem piada, ${x.evento})`}: ${x.ofendeu} não curtiram, ${x.gostou} curtiram`);
      addMsg({ de: 'caos', texto: linhas.length ? `Relatório das piadas (as que mais incomodaram primeiro):\n${linhas.join('\n')}` : 'Ninguém reportou nada ainda. Ou todo mundo ri, ou ninguém fala.' });
    } catch (e) {
      addMsg({ de: 'caos', texto: `Não consegui pegar o relatório: ${e.message}` });
    }
    return;
  }
  const { fala, memoria } = conversar(t, dados(), { mood: state.settings.mood, memory: state.caosMemory, now: Date.now(), perfil: state.perfil });
  guardarMemoria(memoria);
  // 3.1.9 (JF, 07/12): o "me senti ofendido" / "essa foi boa" vai pro servidor (se tiver servidor), sem esperar e sem
  // atrapalhar a conversa se falhar. Resposta da IA online não tem piada do banco: vai só o tipo.
  if (fala.feedback && state.settings.aiUrl) {
    const ultima = [...state.chat].reverse().find(m => m.de === 'caos');
    const fb = ultima?.ia && !fala.feedback.trechos.length ? { ...fala.feedback, evento: 'ia_online' } : fala.feedback;
    ia.mandarFeedback(state.settings.aiUrl, fb).catch(() => {});
  }
  pintarRosto(fala.rosto, fala.avatar || fala.intent);

  // Travas de crédito no aparelho (15/11, JF: "IA de bolso, sem abusar"): a mesma pergunta na última meia hora usa a
  // resposta guardada; e cada aparelho manda no máximo IA_POR_DIA perguntas por dia pra IA (o servidor tem os dele).
  // revisão do Gemini (16/11): a chave do cache e a fila usam o texto que vai pra IA (com o assunto junto) e o humor
  const textoIA = fala.perguntaIA || t;
  const humorIA = humorParaIA(state.settings.mood, state.perfil);
  const chaveIA = `${humorIA}|${textoIA.toLowerCase().replace(/\s+/g, ' ').trim()}`;
  const repetida = iaRecentes.get(chaveIA);
  if (!fala.entendeu && repetida && Date.now() - repetida.em < 30 * 60_000) {
    addMsg({ de: 'caos', texto: repetida.texto, ia: true, sugestoes: SUGESTOES.slice(0, 5), rosto: fala.rosto });
    await anotarUso('memoria');
    return;
  }
  // 2.3.1 (JF, 17/11: "o pessoal pode perder o foco e usar o C.A.O.S. como chatbot comum"): no foco "Só finanças"
  // (padrão), pergunta sem nada de dinheiro não vai pra IA; ele responde aqui e puxa de volta pro bolso. A pesquisa que
  // o próprio C.A.O.S. montou (planos, combustível, piso…) segue normal.
  // 2.3.3.4 (JF, 17/11): no "Papo livre" ele conversa, mas pesquisa de tudo um pouco (filme em cartaz, time, capital)
  // não vai pra IA: gasta crédito à toa e tira o foco. Ele indica um chat de uso geral e volta pro bolso.
  const foraDoFoco = !fala.entendeu && !fala.perguntaIA && (focoAtual() === 'financas' ? !assuntoDeDinheiro(t) : perguntaDePesquisaGeral(t));
  if (foraDoFoco) {
    const texto = focoAtual() === 'financas' ? respostaForaDoFoco(t) : respostaPapoLivre();
    await respiro(texto);
    addMsg({ de: 'caos', texto, sugestoes: ['Quanto gastei este mês?', 'Me dá uma dica', 'O que é juros compostos?'], rosto: fala.rosto, assunto: 'fora_do_foco' });
    pintarRosto(fala.rosto, 'fora_do_foco'); // 2.3.4.4: o Recalculando
    if (state.settings.voice) falar(texto, fala.emocao);
    await anotarUso('local');
    return;
  }
  // 2.3.4.6 (JF): pesquisa pesada (tecnologia, conferir link) é uma por dia por aparelho; depois ele indica outras IAs
  // e dá o caminho das pedras, sem deixar a pessoa na mão. O criador não tem esse limite (como no resto da IA).
  if (fala.pesada && state.settings.aiOn && state.settings.aiUrl && !state.perfil?.seloCriador) {
    const pesada = await db.getMeta('pesquisaPesada', null);
    if (pesada?.dia === toISODate()) {
      const texto = `${PESADA_ESGOTADA[Math.floor(Math.random() * PESADA_ESGOTADA.length)]} ${fala.caminho || ''}`.trim();
      await respiro(texto);
      addMsg({ de: 'caos', texto, sugestoes: ['Dá pra gastar quanto até o salário?', 'Me dá uma dica'], rosto: fala.rosto, assunto: 'ti' });
      pintarRosto(fala.rosto, 'ti');
      if (state.settings.voice) falar(texto, fala.emocao);
      await anotarUso('local');
      return;
    }
  }
  // 2.3.5 (JF): pesquisa média (preço rápido) até MEDIA_POR_DIA por dia por aparelho; o criador sem limite
  if (fala.nivelIA === 'media' && state.settings.aiOn && state.settings.aiUrl && !state.perfil?.seloCriador) {
    const m = await db.getMeta('pesquisaMedia', null);
    if (m?.dia === toISODate() && m.n >= MEDIA_POR_DIA) {
      const texto = `${MEDIA_ESGOTADA[Math.floor(Math.random() * MEDIA_ESGOTADA.length)]} ${fala.caminho || 'Compare o preço em 2 ou 3 lugares e veja se cabe no mês antes de fechar.'}`;
      await respiro(texto);
      addMsg({ de: 'caos', texto, sugestoes: ['Dá pra gastar quanto até o salário?', 'Me dá uma dica'], rosto: fala.rosto, assunto: 'sonolento' });
      pintarRosto(fala.rosto);
      if (state.settings.voice) falar(texto, fala.emocao);
      await anotarUso('local');
      return;
    }
  }
  const usoIA = await usoDaIAHoje();
  // o criador não tem limite no aparelho (JF, 16/11: "quem tá pagando sou eu"); o servidor também libera pelo selo da conta
  const iaCansada = !fala.entendeu && state.settings.aiOn && state.settings.aiUrl && usoIA.n >= IA_POR_DIA && !state.perfil?.seloCriador;
  if (iaCansada) {
    fala.texto = `Por hoje a minha IA online já respondeu ${IA_POR_DIA} perguntas: sou uma IA de bolso e economizo pra não pesar no bolso de ninguém. Amanhã eu volto com tudo! Enquanto isso, pergunta dos seus gastos que eu respondo aqui mesmo.`;
  } else if (!fala.entendeu && state.settings.aiOn && state.settings.aiUrl) {
    const pensando = rostoAvulso('pensando', { mood: state.settings.mood, memory: state.caosMemory });
    pintarRosto(pensando);
    addMsg({ de: 'caos', texto: 'Deixa eu pensar com a IA…', temp: true, rosto: pensando });
    try {
      const resposta = await ia.perguntar(state.settings.aiUrl, { pergunta: textoIA, humor: humorIA, dados: dados(), modo: fala.modoIA, semBusca: fala.intent === 'papo_pessoal', emocao: fala.emocao, foco: focoAtual() });
      await db.setMeta('iaUso', { dia: toISODate(), n: usoIA.n + 1 });
      await anotarUso(ia.motivoDaIA(fala));
      iaRecentes.set(chaveIA, { texto: resposta, em: Date.now() });
      state.chat = state.chat.filter(m => !m.temp);
      // 2.3.2: depois da média pesquisada, os botões de "quer juntar pra isso?" / "só curiosidade"
      addMsg({ de: 'caos', texto: resposta, ia: true, sugestoes: fala.intent === 'custo_medio' ? fala.sugestoes : SUGESTOES.slice(0, 5), rosto: fala.rosto, assunto: fala.avatar || null });
      pintarRosto(fala.rosto, fala.avatar || null);
      if (state.settings.voice) falar(trocarNome(ajeitarRapaz(resposta, comoChamar(state.perfil)), comoChamar(state.perfil)).replace(/\*\*/g, ''));
      if (fala.nivelIA === 'media') { // 2.3.5: conta a pesquisa média do dia
        const m = await db.getMeta('pesquisaMedia', null);
        await db.setMeta('pesquisaMedia', { dia: toISODate(), n: (m?.dia === toISODate() ? m.n : 0) + 1 });
      }
      // 2.3.4.6: marcou a pesquisa pesada do dia e avisa, num 2º balão, que pra ir além vale outra IA
      // 2.3.5.1 (JF): depois da passagem, o caminho das pedras pro resto da viagem ("te ensina a pescar")
      if (fala.depoisIA) { await respiro(fala.depoisIA); addMsg({ de: 'caos', texto: fala.depoisIA, rosto: fala.rosto, assunto: 'plano_viagem' }); }
      if (fala.pesada && !state.perfil?.seloCriador) {
        await db.setMeta('pesquisaPesada', { dia: toISODate() });
        await respiro(PESADA_USADA);
        addMsg({ de: 'caos', texto: PESADA_USADA, rosto: fala.rosto, assunto: 'ti' });
      }
      return;
    } catch (e) {
      state.chat = state.chat.filter(m => !m.temp);
      const guardou = fala.palpite ? false : await guardarPergunta(textoIA);
      // 2.3.3.5 (JF, 17/11): nada de mensagem técnica; ele diz que está "acordando" e ensina a reiniciar e perguntar de novo
      console.warn('IA online não respondeu:', e?.message);
      const texto = guardou ? `${respostaAcordando()} Se preferir esperar, guardei sua pergunta e trago a resposta depois.` : respostaAcordando();
      addMsg({ de: 'caos', texto, sugestoes: fala.sugestoes, rosto: fala.rosto, assunto: 'ia_acordando' });
      pintarRosto(fala.rosto, 'ia_acordando'); // 2.3.4.3: o Recalculando (GPS)
      if (state.settings.voice) falar(texto, fala.emocao);
      pintarRosto(fala.rosto);
      return;
    }
  }
  if (!iaCansada && !fala.entendeu && !fala.palpite && await guardarPergunta(textoIA)) {
    // Fila geral (1.6.0): o que ele não sabe vai pro servidor quando der; a resposta volta na conversa.
    fala.texto = 'Ainda não sei responder isso, mas guardei sua pergunta. Quando eu tiver conexão com o servidor do C.A.O.S. Finanças, eu trago a resposta aqui.';
  }
  if (fala.entendeu) await anotarUso('local');
  await respiro(fala.texto);
  addMsg({ de: 'caos', texto: fala.texto, sugestoes: fala.sugestoes, acao: fala.acao, rosto: fala.rosto, assunto: fala.avatar || fala.intent });
  pintarRosto(fala.rosto, fala.avatar || fala.intent);
  avatarFala(fala.texto);
  if (state.settings.voice) falar(fala.texto, fala.emocao);
  // 2º balão (JF, 16/11): "digitando…" de novo e o "ah, e…" logo depois, como amigo no WhatsApp
  if (fala.posTexto) {
    // 2.1.5 (JF): respiro de verdade. Com voz, espera a 1ª fala acabar; sem voz, dá tempo de ler o 1º balão
    if (state.settings.voice) await falaTerminou();
    else await new Promise(r => setTimeout(r, MENOS_MOVIMENTO.matches ? 300 : Math.min(2500, 700 + fala.texto.length * 12)));
    await respiro(fala.posTexto);
    addMsg({ de: 'caos', texto: fala.posTexto, rosto: fala.rosto, assunto: fala.posAssunto || fala.intent });
    pintarRosto(fala.rosto, fala.posAssunto || fala.intent); // 2.1.3.2: o "digitando…" deixava o topo preso no pensador
    avatarFala(fala.posTexto);
    if (state.settings.voice) falar(fala.posTexto, fala.emocao, { emenda: true });
  }
  if (fala.filaIA) await perguntaPraDepois(fala.filaIA);
  if (fala.fluxoMeta) iniciarMeta(fala.fluxoMeta.nome, { jaFalou: true });
  if (fala.modoFoto) state.modoFoto = { tipo: fala.modoFoto, duvida: t, ate: Date.now() + 10 * 60_000 };
}

// Respiro antes da resposta (pedido do JF, 06/11): instantâneo demais "dá medo e quebra a imersão".
// 0,6 a 1,8 s conforme o tamanho da resposta; com "menos movimento", espera curta e sem animação. Não trava nada.
export const tempoDePensar = (texto, menosMovimento = false) =>
  menosMovimento ? 300 : Math.round(Math.min(1800, Math.max(600, 450 + String(texto || '').length * 9)));

export async function respiro(texto) {
  const id = `d${Date.now()}${Math.random()}`;
  const pensando = rostoAvulso('pensando', { mood: state.settings.mood, memory: state.caosMemory });
  pintarRosto(pensando);
  addMsg({ de: 'caos', texto: 'digitando…', temp: id, digitando: true, rosto: pensando });
  const espera = tempoDePensar(texto, MENOS_MOVIMENTO.matches);
  avatarFala(espera);
  await new Promise(r => setTimeout(r, espera));
  state.chat = state.chat.filter(m => m.temp !== id);
}

export async function perguntaPraDepois(item) {
  const pronto = state.settings.aiOn && state.settings.aiUrl && navigator.onLine;
  if (pronto) {
    const pensando = rostoAvulso('pensando', { mood: state.settings.mood, memory: state.caosMemory });
    addMsg({ de: 'caos', texto: 'Vou buscar a comparação com a IA…', temp: true, rosto: pensando });
    try {
      const texto = await ia.perguntarBancos(state.settings.aiUrl, { bancos: item.bancos, cdi: state.mercado?.cdi?.valor });
      state.chat = state.chat.filter(m => !m.temp);
      addMsg({ de: 'caos', ia: true, texto });
      return;
    } catch {
      state.chat = state.chat.filter(m => !m.temp);
    }
  }
  const fila = (await db.getMeta('fila', [])).filter(x => x.tipo !== item.tipo);
  fila.push({ ...item, id: crypto.randomUUID?.() || String(Date.now()), criadoEm: Date.now() });
  await db.setMeta('fila', fila);
  addMsg({ de: 'caos', texto: 'Hoje eu não consigo trazer a comparação certinha, mas guardei sua pergunta. Assim que eu tiver conexão com o servidor do C.A.O.S. Finanças, eu trago a resposta aqui. 😉' });
}

export async function guardarPergunta(pergunta) {
  try {
    const fila = await db.getMeta('fila', []);
    const p = String(pergunta).trim().slice(0, 300);
    if (!p || fila.some(x => x.tipo === 'pergunta' && x.pergunta.toLowerCase() === p.toLowerCase())) return true;
    const perguntas = fila.filter(x => x.tipo === 'pergunta');
    if (perguntas.length >= 10) return false;
    fila.push({ tipo: 'pergunta', pergunta: p, id: crypto.randomUUID?.() || String(Date.now()), criadoEm: Date.now() });
    await db.setMeta('fila', fila);
    return true;
  } catch {
    return false;
  }
}

export async function processarFila() {
  if (!(state.settings.aiOn && state.settings.aiUrl && navigator.onLine)) return;
  const fila = await db.getMeta('fila', []);
  if (!fila.length) return;
  const resta = [];
  for (const item of fila) {
    try {
      if (item.tipo === 'pergunta') {
        const texto = await ia.perguntar(state.settings.aiUrl, { pergunta: item.pergunta, humor: humorParaIA(state.settings.mood, state.perfil), dados: dados() });
        const nome = state.perfil?.apelido;
        addMsg({ de: 'caos', ia: true, texto: `Ei${nome ? `, ${nome}` : ''}, sabe aquela sua pergunta? "${item.pergunta}" Agora eu consigo responder: ${texto}` });
        $('#caos-line').textContent = 'Lembra daquela pergunta? Agora eu sei responder. Toca aqui pra ver.';
        continue;
      }
      if (item.tipo === 'explicar') {
        const img = await imagens.pegar(item.imagemId);
        if (!img) continue; // a foto foi apagada: tira da fila
        const texto = await ia.explicarImagem(state.settings.aiUrl, { base64: await imagens.paraBase64(img.blob), duvida: item.duvida, humor: humorParaIA(state.settings.mood, state.perfil) });
        const nome = state.perfil?.apelido;
        addMsg({ de: 'caos', ia: true, texto: `Ei${nome ? `, ${nome}` : ''}, sabe aquele print do banco que você me mandou? Agora eu consigo explicar: ${texto}` });
        $('#caos-line').textContent = 'Expliquei aquele print do banco. Toca aqui pra ver.';
        continue;
      }
      if (item.tipo !== 'bancos') continue;
      const texto = await ia.perguntarBancos(state.settings.aiUrl, { bancos: item.bancos, cdi: state.mercado?.cdi?.valor });
      addMsg({ de: 'caos', ia: true, texto: `Lembra que você perguntou qual banco rende mais? Trouxe: ${texto}` });
      $('#caos-line').textContent = 'Trouxe a resposta que eu fiquei devendo. Toca aqui pra ver.';
    } catch {
      resta.push(item);
    }
  }
  await db.setMeta('fila', resta);
}

// 2.5.9.2: "Anotei os 5 gastos no Inter · Cartão, R$ 148,65 no total: Mercado R$ 82,88, Restaurante R$ 40,00 e Outros R$ 25,77."
function resumoDosItens(itens, total) {
  const porCat = new Map();
  for (const x of itens) porCat.set(x.categoryId, (porCat.get(x.categoryId) || 0) + x.amountCents);
  const partes = [...porCat].sort((a, b) => b[1] - a[1]).map(([c, v]) => `${catById(c)?.name || 'Outros'} ${formatBRL(v)}`);
  const lista = partes.length > 1 ? `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}` : partes[0];
  const contas = [...new Set(itens.map(x => x.accountId || ''))];
  const conta = contas.length === 1 && contas[0] && state.accounts.find(c => c.id === contas[0]);
  const onde = conta ? ` em ${accountLabel(conta)}` : contas.length === 1 && !contas[0] ? ' sem conta (o saldo não mudou)' : '';
  return `Anotei os ${itens.length} gastos${onde}, ${formatBRL(total)} no total: ${lista}.`;
}

// 3.8.8 (JF, 15/12): encerra o compromisso (ativo: false). Não apaga: o que já foi lançado continua ligado a ele.
async function encerrarCompromisso(id) {
  const c = state.compromissos.find(x => x.id === id);
  if (!c) return false;
  const novo = { ...c, ativo: false };
  await db.put(db.STORES.compromissos, novo);
  state.compromissos = state.compromissos.map(x => (x.id === c.id ? novo : x));
  renderMes(); renderizar();
  return true;
}

export async function confirmarAcao(i, ok) {
  const m = state.chat[i];
  if (!m?.acao || m.acaoFeita) return;
  m.acaoFeita = true;
  if (!ok) {
    addMsg({ de: 'caos', texto: 'Cancelado. Nada foi anotado.' });
    return;
  }
  // 2.8.9 (JF, 10/12): sem cadastro completo (apelido e data de nascimento) nada é gravado
  if (!cadastroCompleto(state.perfil)) {
    m.acaoFeita = false;
    addMsg({ de: 'caos', texto: 'Antes de eu anotar qualquer coisa, termina o cadastro: só o apelido e a data de nascimento.' });
    garantirCadastro();
    return;
  }
  try {
    let a = m.acao;
    // sem conta cadastrada, gasto e entrada esperam (Anne, 15/11): primeiro a conta
    if (['registrar_gasto', 'registrar_entrada', 'registrar_varios'].includes(a.tipo) && !state.accounts.some(x => x.tipo !== 'cartao')) {
      m.acaoFeita = false;
      addMsg({ de: 'caos', texto: 'Antes de anotar, cadastra uma conta (o banco e o saldo, nada de senha). Toca em Contas aqui embaixo, ou no passo 2 do "Comece por aqui", que eu te levo.' });
      return;
    }
    if (a.tipo === 'dia_sem_gasto') {
      const { marcarDiaSemGasto } = await import('./inicio.js');
      const fala = await marcarDiaSemGasto(a.date);
      addMsg({ de: 'caos', texto: fala ? fala.texto : 'Anotado: dia sem gasto. Economia de quem tem bons amigos!', rosto: fala?.rosto });
      return;
    }
    if (a.tipo === 'atualizar_saldo' && Array.isArray(a.itens)) { // 3.4.8: vários saldos de uma vez (print da corrente e da poupança)
      const feitas = [];
      for (const it of a.itens) {
        // 2.8.6 (JF, 09/12: "não está cadastrado? crio e salvo pra ele"): conta nova com o saldo do print
        if (it.criar && Number.isInteger(it.valorCents)) {
          const nova = createAccount({ bank: it.criar.bank, subtipo: it.criar.subtipo || 'corrente', balanceCents: it.valorCents });
          await db.put(db.STORES.accounts, nova);
          state.accounts = [...state.accounts, nova];
          feitas.push(`${accountLabel(nova)} (nova): ${formatBRL(it.valorCents)}`);
          continue;
        }
        const c = state.accounts.find(x => x.id === it.accountId);
        if (!c || !Number.isInteger(it.valorCents)) continue;
        const upd = { ...c, balanceCents: it.valorCents, balanceAt: Date.now() };
        await db.put(db.STORES.accounts, upd);
        state.accounts = state.accounts.map(x => (x.id === upd.id ? upd : x));
        feitas.push(`${accountLabel(upd)}: ${formatBRL(it.valorCents)}`);
      }
      renderContas(); renderizar();
      addMsg({ de: 'caos', texto: feitas.length ? `Pronto! Saldos atualizados: ${feitas.join('; ')}.` : 'Não achei essas contas. Confere em Contas?' });
      return;
    }
    if (a.tipo === 'atualizar_saldo') { // 3.3.1 (JF, 08/12): "meu saldo no banco X é Y": acerta o saldo, sem lançamento
      const c = state.accounts.find(x => x.id === a.accountId);
      if (!c) return addMsg({ de: 'caos', texto: 'Não achei essa conta. Confere em Contas?' });
      const antes = accountBalance(c, state.expenses, state.incomes, state.transferencias);
      // 3.5.2 (JF, 08/12: "rendimento é um tipo de entrada… contar se já entrou, se mudou o saldo"): compara com o print anterior
      const rd = a.rendeu ? rendimentoNovo({ anterior: c.rendeuPrint, agora: a.rendeu, hoje: toISODate(), accountId: c.id, incomes: state.incomes }) : null;
      const upd = { ...c, balanceCents: a.valorCents, balanceAt: Date.now(), ...(a.rendeu ? { rendeuPrint: { ...a.rendeu, em: Date.now() } } : {}) }; // 3.5.1: rendimento lido no print
      await db.put(db.STORES.accounts, upd);
      state.accounts = state.accounts.map(x => (x.id === upd.id ? upd : x));
      renderContas(); renderizar();
      const dif = a.valorCents - antes;
      const extra = a.investido ? ` Os ${formatBRL(a.investido)} foram pro investimento.` : dif < 0 ? ` Ficou ${formatBRL(-dif)} a menos do que eu tinha anotado: se foi um gasto que escapou, me conta o que foi que eu anoto.`
        : dif > 0 && !rd?.novoCents ? ` Ficou ${formatBRL(dif)} a mais do que eu tinha anotado: se foi uma entrada que escapou, me conta.` : '';
      addMsg({ de: 'caos', texto: `Pronto! Saldo de ${accountLabel(upd)} atualizado: ${formatBRL(a.valorCents)}.${extra}` });
      if (rd) { const f = falaDoRendimento({ r: rd, difCents: Math.max(0, dif), conta: upd, agora: a.rendeu }); addMsg({ de: 'caos', texto: f.texto, acao: f.acao || undefined }); }
      return;
    }
    if (a.tipo === 'anotar_rendimento') { // 3.5.2: rendimento do print vira entrada; já está no saldo, então entra "antes" dele
      const c = state.accounts.find(x => x.id === a.accountId);
      if (!c) return addMsg({ de: 'caos', texto: 'Não achei essa conta. Confere em Contas?' });
      const hoje = toISODate();
      const base = createIncome({ amountCents: a.valorCents, sourceId: 'rendimento', note: a.note || 'Rendimento', accountId: c.id, date: hoje });
      // mesmo dia do saldo e anotado antes dele: o saldo do print já tem esse dinheiro, não soma de novo
      const novo = { ...base, doPrint: true, createdAt: toISODate(new Date(c.balanceAt)) === hoje ? Math.min(base.createdAt, c.balanceAt - 1) : base.createdAt };
      await db.put(db.STORES.incomes, novo);
      state.incomes = [...state.incomes, novo];
      renderizar();
      addMsg({ de: 'caos', texto: `Anotado: ${formatBRL(a.valorCents)} de rendimento em ${accountLabel(c)}, como entrada do mês. O saldo continua ${formatBRL(accountBalance(c, state.expenses, state.incomes, state.transferencias))}, porque ele já estava lá dentro. Dinheiro trabalhando por você!` });
      return;
    }
    if (a.tipo === 'saldo_partida') { // 2.9.8 (JF, 04/12): o que já estava na conta antes; quem grava é a UI
      const c = state.accounts.find(x => x.id === a.accountId);
      if (!c) return addMsg({ de: 'caos', texto: 'Não achei essa conta. Confere em Contas?' });
      const upd = { ...saldoDePartida(c, a.valorCents, state), partidaPerguntada: true };
      await db.put(db.STORES.accounts, upd);
      state.accounts = state.accounts.map(x => (x.id === upd.id ? upd : x));
      renderContas(); renderizar();
      addMsg({ de: 'caos', texto: `Pronto! ${accountLabel(upd)} agora fica com ${formatBRL(accountBalance(upd, state.expenses, state.incomes, state.transferencias))}: o trocadinho de antes mais o que você anotou.` });
      return;
    }
    if (a.tipo === 'criar_meta') {
      await salvarMetas([...state.metas, a.meta]);
      addMsg({ de: 'caos', texto: `Meta ${a.meta.nome} salva! Ela fica na aba 📅 Mês. Quando guardar dinheiro, me fala "guardei 50 na meta ${a.meta.nome}" que eu somo.` });
      return;
    }
    if (a.tipo === 'meta_guardar') {
      await guardarEmMeta(a.metaId, a.valorCents);
      return;
    }
    if (a.tipo === 'mudar_apelido') {
      // 2.3.3: "me chama de…" vale na hora, por cima do tratamento escolhido antes (Dona, Senhor…)
      state.perfil = { ...(state.perfil || {}), apelido: a.apelido, chamarDe: null, chamarPerguntado: true, nome: state.perfil?.nome || a.apelido };
      await db.setMeta('perfil', state.perfil);
      renderPerfil();
      addMsg({ de: 'caos', texto: `Fechado! A partir de agora te chamo de ${a.apelido}.` });
      return;
    }
    if (a.tipo === 'definir_piso') {
      const conta = state.accounts.find(x => x.id === a.accountId);
      if (!conta) { addMsg({ de: 'caos', texto: 'Não achei mais essa conta.' }); return; }
      const novo = editarConta(conta, { pisoCents: a.pisoCents }, { accounts: state.accounts });
      await db.put(db.STORES.accounts, novo);
      state.accounts = state.accounts.map(x => (x.id === novo.id ? novo : x));
      renderContas(); renderizar();
      addMsg({ de: 'caos', texto: `Piso de ${accountLabel(novo)} salvo: ${formatBRL(a.pisoCents)}. Quando o saldo chegar perto, eu aviso.` });
      return;
    }
    if (a.tipo === 'abrir_recomecar') {
      // 2.3.5.5 (Dona Débora: "queria zerar tudo, mas não achei onde"): leva até o Recomeçar; quem apaga é a pessoa, lá
      location.hash = 'ajustes';
      setTimeout(() => { const c = document.querySelector('#recomecar-card'); if (c) { c.open = true; c.scrollIntoView({ block: 'start' }); } }, 350);
      return;
    }
    if (a.tipo === 'apagar_lancamento') {
      // 2.3.3.6 (JF): o C.A.O.S. achou e propôs; a pessoa confirmou; o app apaga (o mesmo caminho do ×)
      const lista = a.kind === 'entrada' ? state.incomes : state.expenses;
      if (!lista.some(x => x.id === a.id)) { addMsg({ de: 'caos', texto: 'Esse lançamento já não está mais aqui. Talvez já tenha sido apagado.' }); return; }
      await onDelete(a.id, a.kind, { jaConfirmou: true });
      addMsg({ de: 'caos', texto: `Pronto, apaguei ${a.kind === 'entrada' ? 'a entrada' : 'o gasto'}. Os totais já foram atualizados.` });
      return;
    }
    if (a.tipo === 'editar_data') {
      // "esse gasto foi na quarta" (14/11): o C.A.O.S. propõe, a pessoa confirma, o app grava
      const x = state.expenses.find(e => e.id === a.expenseId);
      if (!x) { addMsg({ de: 'caos', texto: 'Não achei mais esse gasto. Ele foi apagado?' }); return; }
      const novo = editarLancamento(x, { amountCents: x.amountCents, note: x.note, date: a.date, categoryId: x.categoryId }, { kind: 'gasto', categories: state.categories });
      await db.put(db.STORES.expenses, novo);
      state.expenses = state.expenses.map(e => (e.id === x.id ? novo : e));
      // 2.3.6.2: o "guardar a cada compra" acompanha a data nova
      const tr = transferenciasNaDataDoGasto(state.transferencias, x.id, novo.date);
      if (tr !== state.transferencias) { state.transferencias = tr; await db.setMeta('transferencias', tr); }
      renderizar();
      addMsg({ de: 'caos', texto: `Pronto: agora está no dia ${Number(a.date.slice(8, 10))}/${Number(a.date.slice(5, 7))}.` });
      return;
    }
    if (a.tipo === 'carro_oleo' || a.tipo === 'carro_km') {
      // 2.3.9 (JF, 30/11): o caderno do carro fica no perfil (já sincroniza entre aparelhos)
      const carro = { ...(state.perfil?.carro || {}) };
      if (a.tipo === 'carro_oleo') carro.oleo = { ...(carro.oleo || {}), km: a.km, data: a.data };
      else carro.kmAtual = { km: a.km, data: a.data };
      // 2.3.9.1 (JF, 30/11, item 9): depois da 1ª troca guardada, oferece (uma vez) o lembrete semanal de olhar o óleo
      const oferece = a.tipo === 'carro_oleo' && carro.lembreteOleo == null && !carro.ofereceuLembrete;
      if (oferece) { carro.ofereceuLembrete = true; }
      state.perfil = { ...(state.perfil || {}), carro };
      await db.setMeta('perfil', state.perfil);
      addMsg({ de: 'caos', texto: a.tipo === 'carro_oleo' ? 'Pronto, guardei no caderno do carro. Pergunta "quando troco o óleo?" quando quiser.' : 'Pronto, km anotado.' });
      if (oferece) setTimeout(() => addMsg({ de: 'caos', texto: 'Quer um lembrete semanal pra dar uma olhadinha no nível do óleo? Que tal toda quarta?',
        sugestoes: ['Lembrete toda quarta', 'Lembrete todo sábado', 'Não precisa'] }), 700);
      return;
    }
    if (a.tipo === 'carro_lembrete') {
      const carro = { ...(state.perfil?.carro || {}), lembreteOleo: a.dia };
      state.perfil = { ...(state.perfil || {}), carro };
      await db.setMeta('perfil', state.perfil);
      const cfg = await db.getMeta('lembrete', null).catch(() => null);
      addMsg({ de: 'caos', texto: a.dia == null ? 'Lembrete do óleo desligado.'
        : `Anotado.${cfg?.ativo ? '' : ' Só falta ligar os lembretes: ⚙️ Ajustes → Lembretes.'}` });
      return;
    }
    if (a.tipo === 'recategorizar') {
      // 2.8.8 (JF, 10/12: "DeviantArt não é streaming"): cada gasto vai pra casa certa da família Assinaturas. Só a
      // categoria muda; valor, data, conta e descrição ficam como estavam
      let feitos = 0;
      for (const it of a.itens || []) {
        const x = state.expenses.find(e => e.id === it.expenseId);
        if (!x || !state.categories.some(c => c.id === it.para)) continue;
        const novo = editarLancamento(x, { amountCents: x.amountCents, note: x.note, date: x.date, categoryId: it.para }, { kind: 'gasto', categories: state.categories });
        await db.put(db.STORES.expenses, novo);
        state.expenses = state.expenses.map(e => (e.id === x.id ? novo : e));
        feitos++;
      }
      renderizar();
      addMsg({ de: 'caos', texto: feitos ? `Pronto: ${feitos === 1 ? '1 gasto mudou' : `${feitos} gastos mudaram`} de casa. Agora o Streaming é só filme, série e música.` : 'Não achei mais esses gastos. Foram apagados?', sugestoes: ['Assinaturas do mês'] });
      return;
    }
    if (a.tipo === 'parcelar_lancamento') {
      // 2.3.6.13 (JF: "lembrando que eu parcelei"): o gasto já anotado vira as parcelas (conta a pagar com fim); a entrada,
      // se teve, fica como gasto. Assim cada parcela só conta quando for paga (sem contar duas vezes)
      const x = state.expenses.find(e => e.id === a.expenseId);
      if (!x) { addMsg({ de: 'caos', texto: 'Não achei mais esse gasto. Ele foi apagado?' }); return; }
      const p = a.parcelasConta;
      const c = createCompromisso({ nome: p.nome, valorCents: p.valorCents, tipo: 'conta', categoryId: p.categoryId, dia: p.dia, cadaMeses: 1, inicioMes: p.inicioMes, vezes: p.vezes }, { categories: state.categories });
      await db.put(db.STORES.compromissos, c);
      state.compromissos.push(c);
      if (a.novoValorCents > 0) {
        const novo = editarLancamento(x, { amountCents: a.novoValorCents, note: x.note, date: x.date, categoryId: x.categoryId }, { kind: 'gasto', categories: state.categories });
        await db.put(db.STORES.expenses, { ...novo, parcelas: 1, forma: novo.forma === 'credito' && !novo.accountId ? null : novo.forma });
        state.expenses = state.expenses.map(e => (e.id === x.id ? { ...novo, parcelas: 1 } : e));
      } else {
        await onDelete(x.id, 'gasto', { jaConfirmou: true });
      }
      renderMes();
      renderizar();
      addMsg({ de: 'caos', texto: `Pronto: as ${p.vezes} parcelas de ${formatBRL(p.valorCents)} estão em 📅 Mês → Compromissos. Quando pagar cada uma, me fala "paguei a parcela" ou toca em Lançar lá.` });
      return;
    }
    if (a.tipo === 'editar_conta' || a.tipo === 'editar_contas') {
      // 3.4.6 (JF, 08/12: "esse auxílio caiu no C6 Bank"): muda só a conta do lançamento; o saldo das contas acompanha.
      // 3.4.7 (JF, 08/12: "tem alguma conta que eu não declarei?"): vários de uma vez, com forma (cartão = crédito,
      // dinheiro) e a descrição que faltava
      const itens = a.tipo === 'editar_contas' ? a.itens : [a];
      let feitos = 0, ultima = null;
      for (const it of itens) {
        const entrada = it.kind === 'entrada';
        const x = (entrada ? state.incomes : state.expenses).find(e => e.id === it.id);
        const conta = it.accountId ? state.accounts.find(c => c.id === it.accountId) : null;
        if (!x || (it.accountId && !conta)) continue;
        const novo = { ...x, editadoEm: Date.now() };
        if (conta) { novo.accountId = conta.id; delete novo.semConta; ultima = conta; }
        if (!entrada && it.forma) novo.forma = it.forma;
        else if (!entrada && conta && conta.tipo !== 'cartao' && (x.forma === 'credito' || x.forma === 'dinheiro')) novo.forma = 'debito';
        if (!entrada && it.forma === 'dinheiro') novo.accountId = null;
        if (it.semConta) novo.semConta = true;
        if (it.note && !x.note) novo.note = String(it.note).slice(0, 120);
        await db.put(entrada ? db.STORES.incomes : db.STORES.expenses, novo);
        if (entrada) state.incomes = state.incomes.map(e => (e.id === x.id ? novo : e));
        else state.expenses = state.expenses.map(e => (e.id === x.id ? novo : e));
        feitos++;
      }
      renderizar();
      addMsg({ de: 'caos', texto: !feitos ? 'Não achei mais esses lançamentos. Foram apagados?'
        : itens.length === 1 && ultima ? `Pronto: agora está no ${accountLabel(ultima)}.` : `Pronto: acertei ${feitos === 1 ? '1 lançamento' : `${feitos} lançamentos`}. Os saldos já acompanharam.` });
      return;
    }
    if (a.tipo === 'editar_valor') {
      // "errei, foi 45, não 50" (revisão do Gemini, 16/11): o C.A.O.S. propõe, a pessoa confirma, o app grava
      const x = state.expenses.find(e => e.id === a.expenseId);
      if (!x) { addMsg({ de: 'caos', texto: 'Não achei mais esse gasto. Ele foi apagado?' }); return; }
      const novo = editarLancamento(x, { amountCents: a.amountCents, note: x.note, date: x.date, categoryId: x.categoryId }, { kind: 'gasto', categories: state.categories });
      await db.put(db.STORES.expenses, novo);
      state.expenses = state.expenses.map(e => (e.id === x.id ? novo : e));
      renderizar();
      addMsg({ de: 'caos', texto: `Pronto: agora está ${formatBRL(a.amountCents)}.` });
      return;
    }
    if (a.tipo === 'fatura_paga') {
      // "já paguei a fatura do C6" (16/11): mesma baixa do botão em Contas
      const cartao = state.accounts.find(x => x.id === a.cartaoId);
      if (!cartao) { addMsg({ de: 'caos', texto: 'Não achei mais esse cartão.' }); return; }
      const novo = { ...cartao, faturaPagaAte: a.ate };
      await db.put(db.STORES.accounts, novo);
      state.accounts = state.accounts.map(x => (x.id === novo.id ? novo : x));
      renderizar();
      addMsg({ de: 'caos', texto: `Fatura do ${accountLabel(novo)} paga. Limite de volta!` });
      return;
    }
    if (a.tipo === 'racha_recebido') {
      // "o João me pagou" (16/11): dá baixa na parte dele da rachadinha
      const x = state.expenses.find(e => e.id === a.expenseId);
      if (!x) { addMsg({ de: 'caos', texto: 'Não achei mais essa conta dividida.' }); return; }
      const novo = marcarRecebido(x, a.pessoaId);
      await db.put(db.STORES.expenses, novo);
      state.expenses = state.expenses.map(e => (e.id === x.id ? novo : e));
      renderizar();
      addMsg({ de: 'caos', texto: `Anotado: ${a.nome} te pagou ${formatBRL(a.valorCents)}.` });
      return;
    }
    if (a.tipo === 'estornar') { // 2.9.9.1: compra reembolsada (o print mostrou o estorno)
      const x = state.expenses.find(e => e.id === a.expenseId);
      if (!x) { addMsg({ de: 'caos', texto: 'Não achei mais essa compra. Ela foi apagada?' }); return; }
      let novo;
      try { novo = marcarEstorno(x, a.valorCents, a.data); } catch (e) { return addMsg({ de: 'caos', texto: e.message }); }
      await db.put(db.STORES.expenses, novo);
      state.expenses = state.expenses.map(e => (e.id === x.id ? novo : e));
      renderizar(); renderContas();
      addMsg({ de: 'caos', texto: `Pronto: "${x.note || 'a compra'}" marcada como reembolsada (${formatBRL(a.valorCents)}). Saiu do que você gastou e o dinheiro voltou pra conta. Pra desfazer, abre o gasto no lápis.` });
      return;
    }
    if (a.tipo === 'cofrinho_mov') { // 2.9.9.1: dinheiro indo pro cofrinho (ou voltando), e a reserva programada
      let { deId, paraId } = a;
      if (!deId || !paraId) { // não tinha cofrinho desse banco: cria (como no extrato, 2.8.4.3)
        const c = createAccount({ bank: a.bank, nickname: 'Cofrinho', subtipo: 'cofrinho', balanceCents: 0 }, { now: new Date(new Date(`${a.date}T00:00:00`).getTime() - 1) });
        await db.put(db.STORES.accounts, c);
        state.accounts = [...state.accounts, c];
        if (!deId) deId = c.id; else paraId = c.id;
      }
      let novas;
      try {
        novas = [createTransferencia({ deId, paraId, amountCents: a.amountCents, date: a.date, note: a.note || 'Cofrinho' }, { accounts: state.accounts })];
        // programada: a próxima, no mesmo dia do mês que vem, fica agendada todo mês (se ainda não tem uma igual)
        const jaTem = state.transferencias.some(t => t.agendada && t.repete && t.deId === deId && t.paraId === paraId && t.amountCents === a.amountCents);
        if (a.programada && !jaTem) {
          const prox = diaDoMes(shiftMonth(a.date.slice(0, 7), 1), Number(a.date.slice(8, 10)));
          novas.push(createTransferencia({ deId, paraId, amountCents: a.amountCents, date: prox > toISODate() ? prox : diaDoMes(shiftMonth(toISODate().slice(0, 7), 1), Number(a.date.slice(8, 10))), note: a.note || 'Cofrinho', repete: 'mensal' }, { accounts: state.accounts }));
        }
      } catch (e) { return addMsg({ de: 'caos', texto: e.message }); }
      state.transferencias = [...state.transferencias, ...novas];
      await db.setMeta('transferencias', state.transferencias);
      renderizar(); renderContas();
      const ag = novas[1];
      addMsg({ de: 'caos', texto: `Anotado: ${formatBRL(a.amountCents)} ${a.deId ? 'pro cofrinho' : 'de volta pra conta'}. Não conta como gasto.${ag ? ` E a próxima já está agendada pra ${ag.date.slice(8, 10)}/${ag.date.slice(5, 7)}, todo mês.` : ''}` });
      return;
    }
    if (a.tipo === 'criar_conta_cambio') { // 3.1.4 (JF, 19/12: "se a conta não existe, tem que fazer"): cria a conta na moeda e anota a compra
      let c, t;
      try {
        c = createAccount({ bank: a.conta.bank, nickname: a.conta.nickname || '', balanceCents: 0, moeda: a.conta.moeda });
        t = createTransferencia({ deId: a.deId, paraId: c.id, amountCents: a.amountCents, date: a.date, recebidoCents: a.recebidoCents }, { accounts: [...state.accounts, c] });
      } catch (e) { return addMsg({ de: 'caos', texto: e.message }); }
      await db.put(db.STORES.accounts, c);
      state.accounts = [...state.accounts, c];
      state.transferencias = [...state.transferencias, t];
      await db.setMeta('transferencias', state.transferencias);
      renderContas(); renderizar();
      addMsg({ de: 'caos', texto: `Pronto: criei ${accountLabel(c)} em 🏦 Contas e anotei a compra: ${formatMoeda(a.recebidoCents, a.conta.moeda)} chegaram lá. Se o app do banco mostrar outro saldo, acerta em Contas.` });
      return;
    }
    if (a.tipo === 'transferir') {
      // "transferi 200 do Inter pro C6" (revisão do Gemini, 16/11): mesma gravação da tela de Contas
      const t = createTransferencia({ deId: a.deId, paraId: a.paraId, amountCents: a.amountCents, date: a.date, note: a.note || '', recebidoCents: a.recebidoCents ?? null, repete: a.repete || null }, { accounts: state.accounts }); // 3.5.0: agendada e recorrente // 2.5.9: entre moedas
      state.transferencias = [...state.transferencias, t];
      await db.setMeta('transferencias', state.transferencias);
      renderizar();
      const deC = state.accounts.find(x => x.id === a.deId);
      addMsg({ de: 'caos', texto: t.agendada ? `Transferência agendada: ${formatMoeda(a.amountCents, moedaDaConta(deC))} ${t.repete ? `todo dia ${t.dia}, a partir de ${t.date.slice(8, 10)}/${t.date.slice(5, 7)}` : `no dia ${t.date.slice(8, 10)}/${t.date.slice(5, 7)}`}. Os saldos só mudam no dia.` // 3.5.0
        : `Transferência anotada: ${formatMoeda(a.amountCents, moedaDaConta(deC))}. Os saldos das duas contas já mudaram.` });
      return;
    }
    if (a.tipo === 'ajustar_cartao') { // 2.8.5.1: o que o print do cartão mostrou (mesma regra do "Ajustar pelo banco")
      const c = state.accounts.find(x => x.id === a.accountId);
      if (!c) return addMsg({ de: 'caos', texto: 'Não achei esse cartão. Confere em Contas?' });
      let novo;
      try { novo = ajustarCartao(c, { usadoCents: a.usadoCents, limiteCents: a.limiteCents }, state.expenses); } catch (e) { return addMsg({ de: 'caos', texto: e.message }); }
      await db.put(db.STORES.accounts, novo);
      state.accounts = state.accounts.map(x => (x.id === novo.id ? novo : x));
      renderContas(); renderizar();
      addMsg({ de: 'caos', texto: `Pronto: ${accountLabel(novo)} com ${formatBRL(a.usadoCents)} usado. Pergunta "quanto tenho de limite?" que eu somo todos os cartões de novo.` });
      return;
    }
    if (a.tipo === 'criar_cartao') { // 2.8.6 (JF, 09/12: "cartão não cadastrado no print: cria e já anota")
      const volta = d => ((d - 1 + 31) % 31) + 1; // dia 3 - 7 = dia 27 (do mês anterior)
      const venc = a.vencimentoDia || (a.fechamentoDia ? volta(a.fechamentoDia + 7) : 10);
      const fech = a.fechamentoDia || volta(venc - 7);
      let c;
      try { c = createCartao({ bank: a.bank, limiteCents: a.limiteCents, fechamentoDia: fech, vencimentoDia: venc, usadoCents: a.usadoCents || 0 }); } catch (e) { return addMsg({ de: 'caos', texto: e.message }); }
      await db.put(db.STORES.accounts, c);
      state.accounts = [...state.accounts, c];
      renderContas(); renderizar();
      if (a.vencimentoDia) { addMsg({ de: 'caos', texto: `Pronto: ${accountLabel(c)} está em 🏦 Contas, com ${formatBRL(c.usadoInicialCents)} usado de ${formatBRL(c.limiteCents)}.` }); return; }
      // sem o vencimento no print: pergunta, e a resposta curta ("dia 15") acerta o cartão (memória do C.A.O.S.)
      guardarMemoria({ ...state.caosMemory, aguardando: { tipo: 'venc_cartao', accountId: c.id, nome: accountLabel(c), fechLido: !!a.fechamentoDia, em: Date.now() } });
      addMsg({ de: 'caos', texto: `Pronto: ${accountLabel(c)} está em 🏦 Contas, com ${formatBRL(c.usadoInicialCents)} usado de ${formatBRL(c.limiteCents)}. Qual o dia do vencimento da fatura? Fala só o dia, tipo "dia 15". Por enquanto deixei dia ${venc}.`, sugestoes: ['Dia 5', 'Dia 10', 'Dia 15', 'Dia 20'] });
      return;
    }
    if (a.tipo === 'dias_cartao') { // 2.8.6: a resposta do "qual o dia do vencimento?"
      const c = state.accounts.find(x => x.id === a.accountId && x.tipo === 'cartao');
      if (!c) return addMsg({ de: 'caos', texto: 'Não achei esse cartão. Confere em Contas?' });
      const novo = { ...c, vencimentoDia: a.vencimentoDia, ...(a.fechamentoDia ? { fechamentoDia: a.fechamentoDia } : {}) };
      await db.put(db.STORES.accounts, novo);
      state.accounts = state.accounts.map(x => (x.id === novo.id ? novo : x));
      renderContas(); renderizar();
      addMsg({ de: 'caos', texto: `Acertei: ${accountLabel(novo)} fecha dia ${novo.fechamentoDia} e vence dia ${novo.vencimentoDia}. Eu te lembro antes de vencer.` });
      return;
    }
    if (a.tipo === 'criar_investimento') { // 2.8.5 (JF, 09/12): o investimento dito no Chat (ou lido no print) vai pra lista
      let inv;
      try { inv = createInvestimento(a.inv); } catch (e) { return addMsg({ de: 'caos', texto: e.message }); }
      state.investimentos = [...(state.investimentos || []), inv];
      await db.setMeta('investimentos', state.investimentos);
      renderContas(); renderizar();
      addMsg({ de: 'caos', texto: `Anotado: ${inv.nome}, ${formatBRL(inv.aplicadoCents)}. Fica em 🏦 Contas → Investimentos. Pergunta "como estão meus investimentos?" quando quiser.` });
      const c = inv.accountId && state.accounts.find(x => x.id === inv.accountId);
      if (c) {
        const saldo = accountBalance(c, state.expenses, state.incomes, state.transferencias);
        addMsg({ de: 'caos', texto: `O dinheiro saiu da conta ${accountLabel(c)}? Se saiu, o saldo dela vai de ${formatBRL(saldo)} pra ${formatBRL(saldo - inv.aplicadoCents)}. Não é gasto: o dinheiro só foi pro investimento. Se não saiu dela, é só ignorar.`,
          acao: { tipo: 'atualizar_saldo', accountId: c.id, valorCents: saldo - inv.aplicadoCents, investido: inv.aplicadoCents } });
      }
      return;
    }
    if (a.tipo === 'guardar_pontos') { // 2.8.4.7 (JF, 09/12): pontos (C6 Átomos, Livelo…) ficam à parte, fora do saldo
      state.perfil = { ...(state.perfil || {}), pontos: { ...(state.perfil?.pontos || {}), [a.programa]: { nome: a.nome, pontos: a.pontos, data: a.data } } };
      await db.setMeta('perfil', state.perfil);
      renderizar();
      addMsg({ de: 'caos', texto: a.emReais ? `Guardei: ${formatBRL(Math.round(a.pontos * 100))} em ${a.nome}, à parte do seu saldo. Pergunta "quanto tenho de Meli Dólar?" quando quiser.` // 2.8.5.4
        : `Guardei: ${a.pontos.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} pontos ${a.em || 'no'} ${a.nome}. Pergunta "quanto valem meus átomos?" quando quiser que eu faça a conta.` });
      return;
    }
    if (a.tipo === 'definir_cdi') { // 3.5.3 (JF, 08/12): "meu cofrinho rende 100% do CDI" guarda o rendimento na conta
      const c = state.accounts.find(x => x.id === a.accountId);
      if (!c) return addMsg({ de: 'caos', texto: 'Não achei essa conta. Confere em Contas?' });
      // 2.8.6.2 (André): a faixa vem junto ("130% até 10 mil, 120% acima"); sem faixa na frase, a que já tinha fica
      const novo = editarConta(c, { rendeCdiPct: a.pct, ...(a.faixa ? { rendeFaixa: a.faixa } : {}) }, { accounts: state.accounts });
      await db.put(db.STORES.accounts, novo);
      state.accounts = state.accounts.map(x => (x.id === novo.id ? novo : x));
      renderContas(); renderizar();
      addMsg({ de: 'caos', texto: `Pronto: ${accountLabel(novo)} agora rende ${textoRendeCdi(novo, formatBRL)}. Pergunta "quanto rende minha conta?" que eu faço a conta.` });
      return;
    }
    if (a.tipo === 'acertar_anotados') { // 2.8.4.2 (JF, 08/12): o que já estava anotado ganha a data (e a conta) do extrato
      let n = 0;
      for (const it of a.itens || []) {
        const entrada = it.tipo === 'entrada';
        const lista = entrada ? state.incomes : state.expenses;
        const x = lista.find(y => y.id === it.id);
        if (!x) continue;
        const novo = { ...editarLancamento(x, { date: it.date }, { kind: entrada ? 'entrada' : 'gasto' }), ...(it.accountId && !x.accountId ? { accountId: it.accountId } : {}) };
        await db.put(entrada ? db.STORES.incomes : db.STORES.expenses, novo);
        lista.splice(lista.indexOf(x), 1, novo);
        n++;
      }
      renderContas(); renderizar();
      addMsg({ de: 'caos', texto: n ? `Pronto: acertei ${n === 1 ? '1 lançamento' : `${n} lançamentos`} pela data do extrato. Nada foi anotado duas vezes.` : 'Não achei mais esses lançamentos. Confere no Mês?' });
      return;
    }
    if (a.tipo === 'guardar_a_cada_compra') { // 3.0.9.1 (JF, 17/12): reserva por gasto ligada pelo Chat
      const cof = state.accounts.find(x => x.id === a.cofrinhoId);
      if (!cof) { addMsg({ de: 'caos', texto: 'Não achei mais esse cofrinho. Confere em 🏦 Contas?' }); return; }
      const novo = editarConta(cof, { guardaCompra: { valorCents: a.valorCents, origemId: a.origemId, quando: a.quando || 'todas' } }, { accounts: state.accounts });
      await db.put(db.STORES.accounts, novo);
      state.accounts = state.accounts.map(x => (x.id === novo.id ? novo : x));
      renderContas(); renderizar();
      addMsg({ de: 'caos', texto: `Pronto: a cada compra, ${formatBRL(a.valorCents)} vão pro ${accountLabel(novo)}. Pra mudar ou desligar: 🏦 Contas → ${accountLabel(novo)} → Editar. Quer saber quanto deu? Pergunta "quanto guardei a cada compra?".` });
      return;
    }
    if (a.tipo === 'criar_plano') { // 3.0.9 (JF, 17/12): orçamento do mecânico vira plano do mês (referência, não gasto)
      const catId = a.categoryId && state.categories.some(x => x.id === a.categoryId) ? a.categoryId : 'outros';
      const p = createPlano({ nome: a.nome, valorCents: a.valorCents, categoryId: catId, month: a.month });
      await db.put(db.STORES.planos, p);
      state.planos.push(p);
      renderMes(); renderizar();
      addMsg({ de: 'caos', texto: `Pronto: "${p.nome}" está em 📅 Mês → Planos deste mês, como referência. Quando pagar, me fala quanto foi que eu anoto o gasto.` });
      return;
    }
    if (a.tipo === 'criar_compromisso') { // 3.5.0 (JF, 08/12): agendamento do print que é conta → Mês → Compromissos
      // 2.8.6 (JF, 10/12): também vem do chat ("tenho que pagar academia dia 11"), com categoria e, quando outra pessoa
      // paga ("meus pais pagam a psicóloga"), o `pagaQuem`
      const catId = a.categoryId && state.categories.some(x => x.id === a.categoryId) ? a.categoryId : 'contas';
      const c = createCompromisso({ nome: a.nome, valorCents: a.valorCents || 0, tipo: 'conta', categoryId: catId, dia: a.dia, cadaMeses: [1, 2, 3, 6, 12].includes(a.cadaMeses) ? a.cadaMeses : 1 /* 3.0.9: plano anual */, inicioMes: a.inicioMes, accountId: a.accountId, vezes: a.vezes, pagaQuem: a.pagaQuem }, { categories: state.categories });
      await db.put(db.STORES.compromissos, c);
      state.compromissos.push(c);
      renderMes(); renderizar();
      addMsg({ de: 'caos', texto: c.pagaQuem
        ? `Pronto: "${c.nome}" está em 📅 Mês → Compromissos, pago por ${c.pagaQuem}. Não mexe no seu saldo; eu pergunto todo mês se já foi pago. Quando pagarem, me fala "já pagaram ${c.nome.toLowerCase()}".`
        : `Pronto: "${c.nome}" está em 📅 Mês → Compromissos${a.vezes === 1 ? ', só essa vez' : c.cadaMeses === 12 ? ', todo ano' : ', todo mês'}. Quando pagar, me fala "paguei" ou toca em Lançar lá.` });
      return;
    }
    if (a.tipo === 'quitar_compromisso') { // 2.8.6: "já pagaram a psicóloga": marca o mês como pago, sem lançar gasto
      const c = state.compromissos.find(x => x.id === a.id);
      if (!c) { addMsg({ de: 'caos', texto: 'Não achei mais esse compromisso. Confere em 📅 Mês → Compromissos?' }); return; }
      const novo = { ...c, quitados: [...new Set([...(c.quitados || []), a.mes])] };
      await db.put(db.STORES.compromissos, novo);
      state.compromissos = state.compromissos.map(x => (x.id === c.id ? novo : x));
      renderMes(); renderizar();
      addMsg({ de: 'caos', texto: `Marquei: ${c.nome} deste mês está pago. Mês que vem eu pergunto de novo.` });
      return;
    }
    if (a.tipo === 'encerrar_compromisso') { // 3.8.8 (JF, 15/12: "o seguro está quitado"): sai do mês, o histórico fica
      const ok = await encerrarCompromisso(a.id);
      addMsg({ de: 'caos', texto: ok ? `Pronto: ${a.nome} quitado e encerrado. 🎉 Sai de 📅 Mês → Compromissos e eu paro de lembrar; o que já foi lançado continua no histórico.`
        : 'Não achei mais esse compromisso. Confere em 📅 Mês → Compromissos?' });
      return;
    }
    if (a.tipo === 'registrar_varios') {
      let eventos = [];
      // revisão do Gemini (16/11): junta os eventos de todos (antes só o último contava e um estouro do 1º sumia)
      for (const x of a.itens) eventos.push(...(await registrarGasto({ ...x, imageId: x.imageId || a.imageId }))); // 2.5.9.4: a foto de cada item
      const total = a.itens.reduce((t, x) => t + x.amountCents, 0);
      // 2.3.6.12 (JF: "como o caos vai me lembrar que a 1ª parcela vence dia 30?"): o parcelado fora do cartão vira conta a
      // pagar com fim (N parcelas); cada parcela entra como gasto quando for paga (sem contar duas vezes)
      if (a.parcelasConta) {
        const p = a.parcelasConta;
        const c = createCompromisso({ nome: p.nome, valorCents: p.valorCents, tipo: 'conta', categoryId: p.categoryId, dia: p.dia, cadaMeses: 1, inicioMes: p.inicioMes, vezes: p.vezes }, { categories: state.categories });
        await db.put(db.STORES.compromissos, c);
        state.compromissos.push(c);
        renderMes();
      }
      // 2.3.6.8 (JF, a geladeira em duas partes): a compra dividida também fecha o plano do mês
      if (a.planoId) {
        const p = state.planos.find(x => x.id === a.planoId);
        if (p && !p.feito) { const upd = { ...p, feito: true }; await db.put(db.STORES.planos, upd); state.planos = state.planos.map(x => (x.id === p.id ? upd : x)); renderMes(); }
      }
      // 2.5.9.2 (JF, 07/12: "anotei 32 em mercado? a soma dá mais"): o resumo é de TODOS os itens (total, por categoria e
      // onde caiu); a fala do 1º gasto ("R$ 32,00 em Mercado, registrado") saía como se fosse o todo. Dos eventos, só os avisos
      const fala = narrate(eventos.filter(e => e.type !== 'gasto_cadastrado'), { ignoreCooldown: true });
      const p = a.parcelasConta;
      const abre = p ? `Anotado: ${formatBRL(total)} à vista. As ${p.vezes} parcelas de ${formatBRL(p.valorCents)} estão em 📅 Mês → Compromissos, e eu te lembro de cada vencimento.`
        : a.itens.length === 1 ? `Anotado: ${formatBRL(total)}.` : resumoDosItens(a.itens, total);
      addMsg({ de: 'caos', texto: `${abre}${fala ? ` ${fala.texto}` : ''}`, rosto: fala?.rosto });
      return;
    }
    // 2.5.2 (JF, 04/12): gasto sem conta dita vai pra conta/cartão marcado pra aquele tipo de gasto (o "cartão de mercado")
    const doPapel = a.tipo === 'registrar_gasto' && !a.accountId ? contaDoPapel(state.accounts, a.categoryId) : null;
    if (doPapel && (doPapel.tipo === 'cartao' ? !a.forma || a.forma === 'credito' : a.forma !== 'credito')) {
      a = { ...a, accountId: doPapel.id };
      setTimeout(() => addMsg({ de: 'caos', texto: `Anotei em ${accountLabel(doPapel)}, ${textoPapel(doPapel, state.categories)}. Se foi em outro, é só editar no Mês.` }), 400);
    }
    // 3.1.5.3 (JF, 22/12: "dar a opção de criar o cartão caso o cartão não tenha"): o final lido não era de nenhum cartão
    // e a pessoa confirmou: o cartão nasce aqui (limite e vencimento provisórios, ajustados em Contas) e o gasto vai nele
    if (a.tipo === 'registrar_gasto' && a.criarCartao && !a.accountId) {
      const fim = a.criarCartao.final;
      let c;
      try { c = createCartao({ bank: a.criarCartao.bank || `Cartão final ${fim}`, nickname: a.criarCartao.bank ? `final ${fim}` : '', limiteCents: 100000, fechamentoDia: 3, vencimentoDia: 10 }); } catch (e) { return addMsg({ de: 'caos', texto: e.message }); }
      c = { ...c, finais: [fim] };
      await db.put(db.STORES.accounts, c);
      state.accounts = [...state.accounts, c];
      renderContas();
      a = { ...a, accountId: c.id, forma: 'credito', final: null };
      setTimeout(() => addMsg({ de: 'caos', texto: `Criei o ${accountLabel(c)} em 🏦 Contas e anotei nele. Deixei limite de R$ 1.000,00 e vencimento dia 10 só pra começar: em 🏦 Contas, toca no cartão e acerta o limite e as datas de verdade.` }), 500);
    }
    // 2.5.9: caiu numa conta em dólar ou euro? O valor vai na moeda dela (e em reais pro mês); sem cotação, não grava
    const contaEscolhida = a.accountId && state.accounts.find(x => x.id === a.accountId);
    const naConta = lancamentoNaConta(a, contaEscolhida, state.mercado);
    if (naConta.erro) { addMsg({ de: 'caos', texto: naConta.erro }); return; }
    const extraMoeda = naConta.moeda ? { moeda: naConta.moeda, valorMoedaCents: naConta.valorMoedaCents } : {};
    if (naConta.moeda && naConta.amountCents !== a.amountCents) a = { ...a, amountCents: naConta.amountCents };
    if (naConta.moeda) setTimeout(() => addMsg({ de: 'caos', texto: `Em ${accountLabel(contaEscolhida)}: ${formatMoeda(naConta.valorMoedaCents, naConta.moeda)}, que dão uns ${formatBRL(naConta.amountCents)} no seu mês.` }), 300);
    const events = a.tipo === 'registrar_entrada'
      ? await registrarEntrada({ amountCents: a.amountCents, sourceId: a.sourceId, note: a.note, date: a.date, accountId: a.accountId || null, prevista: !!a.prevista, ...extraMoeda })
      : await registrarGasto({ amountCents: a.amountCents, categoryId: a.categoryId, note: a.note, date: a.date, imageId: a.imageId || fotoDaLegenda(a.amountCents), compromissoId: a.compromissoId, accountId: a.accountId,
          forma: a.forma || null, parcelas: a.parcelas || 1, limiteModo: a.limiteModo || 'total', ...extraMoeda, creditaId: a.creditaId || null }); // 3.0.9.1: recarga sobe o saldo do app
    // 2.9.9.8.2: o final do cartão lido no print fica ligado ao cartão escolhido (da próxima vez não pergunta)
    if (a.final && a.accountId && await ligarFinalAoCartao(a.final, a.accountId)) {
      setTimeout(() => addMsg({ de: 'caos', texto: `Guardei: cartão final ${a.final} é o ${accountLabel(state.accounts.find(x => x.id === a.accountId))}. Da próxima vez eu já sei.` }), 500);
    }
    // 3.8.8: a última parcela, ao ser lançada, já encerra o compromisso
    if (a.encerrarCompromisso && a.compromissoId && await encerrarCompromisso(a.compromissoId)) {
      setTimeout(() => addMsg({ de: 'caos', texto: 'Última parcela anotada: compromisso encerrado. Uma conta a menos! 🎉' }), 400);
    }
    if (a.compromissoId) renderMes();
    // 3.8.4 (JF, 15/12): parcelado com data antiga (ou de hoje): quantas parcelas faltam, até quando, e o que fica preso no limite
    if (a.tipo === 'registrar_gasto' && (a.parcelas || 1) > 1) {
      const pq = parcelasQueFaltam({ amountCents: a.amountCents, date: a.date, parcelas: a.parcelas });
      const cartao = a.accountId && state.accounts.find(x => x.id === a.accountId && x.tipo === 'cartao');
      const f = cartao ? faturaDoCartao(cartao, state.expenses) : null;
      const dia = d => `${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}${d.slice(0, 4) !== toISODate().slice(0, 4) ? `/${d.slice(2, 4)}` : ''}`;
      if (pq) {
        const quando = pq.faltam ? `Faltam ${pq.faltam} de ${formatBRL(pq.valorParcelaCents)}: a próxima cai em ${dia(pq.proxima)} e a última em ${dia(pq.ultima)}.` : `As ${pq.total} parcelas já caíram (a última em ${dia(pq.ultima)}).`;
        const ja = pq.jaCairam > 1 && pq.faltam ? ` ${pq.jaCairam} já caíram nas faturas.` : ''; // 3.8.5: sem repetir quando todas já caíram
        const limite = f && (a.limiteModo || 'total') === 'total' && pq.faltam ? ` Até lá, ${formatBRL(pq.faltamCents)} ficam comprometidos no limite do ${accountLabel(cartao)} (livre agora: ${formatBRL(f.disponivelCents)}).` : '';
        setTimeout(() => addMsg({ de: 'caos', texto: `Parcelado em ${pq.total}x.${ja} ${quando}${limite}` }), 700);
      }
    }
    // 2.3.9: sem o km, a pergunta vem agora, depois do Confirmar; a resposta ("57.400") volta pro C.A.O.S. pela memória
    if (a.pedirKmOleo) {
      guardarMemoria({ ...(state.caosMemory || {}), aguardando: { tipo: 'km_oleo', em: Date.now() } });
      setTimeout(() => addMsg({ de: 'caos', texto: 'Com quantos km você trocou o óleo? Me fala tipo "57.400 km" (tá no painel do carro) que eu guardo e te aviso da próxima.' }), 600);
    }
    // 2.3.9: troca de óleo com o km na mesma frase vai junto pro caderno do carro
    if (a.carroOleo) {
      const carro = { ...(state.perfil?.carro || {}), oleo: { ...(state.perfil?.carro?.oleo || {}), km: a.carroOleo.km, data: a.date || toISODate() } };
      state.perfil = { ...(state.perfil || {}), carro };
      await db.setMeta('perfil', state.perfil);
    }
    // 2.3.6.5 (JF): o gasto confirmado fecha o plano do mês (a mesma marca do ✓ em Mês → Planos)
    if (a.planoId) {
      const p = state.planos.find(x => x.id === a.planoId);
      if (p && !p.feito) { const upd = { ...p, feito: true }; await db.put(db.STORES.planos, upd); state.planos = state.planos.map(x => (x.id === p.id ? upd : x)); renderMes(); }
    }
    const fala = narrate(events, { ignoreCooldown: true });
    // 3.0.9.1: uso de saldo pré-pago (passagem no cartão de ônibus, compra com gift card) diz de onde saiu e quanto sobrou
    const pre = !fala && a.tipo === 'registrar_gasto' && a.accountId && state.accounts.find(x => x.id === a.accountId && x.subtipo === 'app' && x.tipo !== 'cartao');
    addMsg({ de: 'caos', texto: fala ? fala.texto : pre ? `Anotado: saiu ${formatBRL(a.amountCents)} do saldo do ${pre.nickname || pre.bank}, sobram ${formatBRL(accountBalance(pre, state.expenses, state.incomes, state.transferencias))}. Não conta de novo como gasto: a recarga já contou.` : 'Anotado!', rosto: fala?.rosto });
    // JF, 14/11: lançamento com data de antes do saldo informado já está dentro dele; o C.A.O.S. explica
    const conta = a.accountId && state.accounts.find(x => x.id === a.accountId && x.tipo !== 'cartao');
    if (conta && a.date && !depoisDoSaldo({ date: a.date, createdAt: Date.now() }, conta)) {
      addMsg({ de: 'caos', texto: `Só lembrando: como isso foi dia ${Number(a.date.slice(8, 10))}/${Number(a.date.slice(5, 7))}, antes do saldo de ${accountLabel(conta)} que você informou, o valor já está dentro dele. Anotei pra conta do mês, mas o saldo do banco não mudou.` });
    }
    if (state.settings.voice && fala) falar(fala.texto, fala.emocao);
    // 3.0.9 (JF, 17/12: "compromisso anual é muito bom… a minha Amazon Prime agora é anual"): gasto de assinatura digitado
    // no Chat também ganha a oferta de virar compromisso (mensal ou todo ano). Antes só o print oferecia; se o print já
    // ofereceu pra esse mesmo gasto, não repete.
    if (a.tipo === 'registrar_gasto' && !a.compromissoId && !assinaturaOferecida.has(chaveAssinatura(a))) {
      const assin = propostaDeAssinatura(a, { compromissos: state.compromissos || [], formatar: formatBRL });
      if (assin) setTimeout(() => addMsg({ de: 'caos', texto: assin.texto, acao: assin.acao }), 700);
    }
    // 2.1.4 (JF, 16/11): pergunta curiosa de amigo depois do gasto ("valeu a pena?"), às vezes e nunca junto de alerta
    if (a.tipo === 'registrar_gasto' && !fala?.alerta && !a.pedirKmOleo) { // 2.3.9: a pergunta do km vem no lugar
      const c = curiosidadeDoGasto({ categoryId: a.categoryId, amountCents: a.amountCents, compromissoId: a.compromissoId || null },
        { memory: state.caosMemory, now: Date.now() });
      if (c.fala) {
        guardarMemoria(c.memoria);
        if (state.settings.voice) await falaTerminou(); // a pergunta espera o "Anotado" acabar de ser falado
        await respiro(c.fala.texto);
        addMsg({ de: 'caos', texto: c.fala.texto, sugestoes: c.fala.sugestoes, assunto: 'curiosidade' });
        pintarRosto(null, 'curiosidade');
        if (state.settings.voice) falar(c.fala.texto);
      }
    }
  } catch (e) {
    m.acaoFeita = false;
    addMsg({ de: 'caos', texto: `Não consegui anotar: ${e.message}` });
  }
}

export async function explicarPrint(img, duvida) {
  const pronto = state.settings.aiOn && state.settings.aiUrl && navigator.onLine;
  if (pronto) {
    await respiro('Deixa eu olhar com calma o que o banco quis dizer.');
    addMsg({ de: 'caos', texto: 'Olhando o print com a IA…', temp: true, rosto: rostoAvulso('pensando', { mood: state.settings.mood, memory: state.caosMemory }) });
    try {
      const texto = await ia.explicarImagem(state.settings.aiUrl, { base64: await imagens.paraBase64(img.blob), duvida, humor: humorParaIA(state.settings.mood, state.perfil) });
      state.chat = state.chat.filter(m => !m.temp);
      addMsg({ de: 'caos', ia: true, texto });
      if (state.settings.voice) falar(trocarNome(ajeitarRapaz(texto, comoChamar(state.perfil)), comoChamar(state.perfil)).replace(/\*\*/g, ''));
      return;
    } catch {
      state.chat = state.chat.filter(m => !m.temp);
    }
  }
  const fila = await db.getMeta('fila', []);
  fila.push({ tipo: 'explicar', imagemId: img.id, duvida: String(duvida || '').slice(0, 300), id: crypto.randomUUID?.() || String(Date.now()), criadoEm: Date.now() });
  await db.setMeta('fila', fila);
  addMsg({ de: 'caos', texto: 'Agora eu não consigo falar com o servidor do C.A.O.S. Finanças, mas guardei o print aqui no aparelho. Assim que tiver conexão, eu explico e te aviso.' });
}

// Negrito simples (14/11: a IA às vezes manda **R$ 238,58** e os asteriscos apareciam). Escapa antes, então é seguro.
export const textoDaMsg = t => esc(t || '').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*\*/g, '');

// Teclado do iPhone (14/11, JF: "as barras descem junto com a tela"): quando o teclado fecha, o iPhone às vezes deixa
// as barras de baixo no meio da tela. O app percebe o teclado, esconde a barra de abas enquanto ele está aberto e,
// quando fecha, dá um "empurrãozinho" na rolagem pra ele recalcular o lugar das barras.
export function ligarTeclado() {
  const vv = window.visualViewport;
  if (!vv) return;
  let aberto = false;
  const bar = document.querySelector('.chat-bar');
  // 2.8.6 (JF, 09/12: "se eu começo a olhar alguma coisa lá em cima da conversa e volto pra digitar, às vezes o campo
  // de digitação buga, até eu sair e entrar de novo"): no iPhone, com o teclado aberto, rolar a conversa move a parte
  // visível da tela (visualViewport) e a barra fixa fica pra trás: ela aparece num lugar e o toque cai em outro. A barra
  // passa a acompanhar a parte visível (só transform, leve), em cima do teclado, onde quer que a pessoa role.
  const colar = () => {
    if (!bar) return;
    const sobra = aberto ? Math.round(innerHeight - vv.height - vv.offsetTop) : 0;
    const tr = sobra > 0 ? `translateY(${-sobra}px)` : '';
    bar.style.transform = tr;
    const anexo = document.querySelector('#chat-anexo'); // a foto anexada fica logo acima da barra: vai junto
    if (anexo) anexo.style.transform = tr;
  };
  const conferir = () => {
    const agora = innerHeight - vv.height > 140;
    if (agora !== aberto) {
      aberto = agora;
      document.body.classList.toggle('teclado', aberto);
      if (!aberto) requestAnimationFrame(() => { window.scrollTo(window.scrollX, window.scrollY + 1); window.scrollTo(window.scrollX, window.scrollY - 1); });
    }
    colar();
  };
  vv.addEventListener('resize', conferir);
  vv.addEventListener('scroll', colar);
  document.addEventListener('focusout', () => setTimeout(() => {
    conferir();
    if (!document.activeElement?.matches?.('input, textarea, select')) window.scrollTo(window.scrollX, window.scrollY);
  }, 60));
  // voltar pro app (trocou de app com o teclado aberto) recalcula, pra barra não ficar presa no meio
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(conferir, 120); });
  // 2.8.6: tocar em qualquer lugar da barra (fora dos botões) põe o cursor no campo, mesmo se o iPhone errar o alvo
  bar?.addEventListener('click', e => {
    if (e.target.closest('button, label, input, textarea, a')) return;
    const campo = document.querySelector('#chat-input');
    if (campo && document.activeElement !== campo) campo.focus();
  });
}

export function tirarAnexo() {
  state.fotoPendente = null;
  const n = $('#chat-anexo-n'); if (n) n.textContent = 'Foto anexada.';
  $('#chat-anexo').hidden = true;
  const img = $('#chat-anexo-img');
  if (img.src) { URL.revokeObjectURL(img.src); img.removeAttribute('src'); }
  $('#chat-input').placeholder = 'Pergunte ao C.A.O.S.…';
}

// 2.3.0 (JF, 17/11: "fotos com legendas no chat pra ajudar a explicar o gasto"): a foto do que foi comprado (não
// comprovante) com a legenda contando o gasto ("comprei esse tênis por 250 no cartão"). Sem IA, ou quando a IA não acha
// valor na foto, a legenda vira o lançamento e a foto vai junto. Se ele ainda perguntar "pagou como?", a foto espera
// 10 minutos pela confirmação.
function fotoDaLegenda(valor) {
  const f = state.fotoDaLegenda;
  if (!f || f.ate < Date.now() || (f.valor && f.valor !== valor)) return undefined; // gasto de outro assunto: sem foto
  state.fotoDaLegenda = null;
  return f.id;
}
// 2.8.5 (JF, 09/12: "comecei a investir, tá aqui o investimento que eu fiz"): print (ou legenda) de investimento vira
// a proposta de anotar o investimento, pelo mesmo caminho da conversa (o C.A.O.S. lê o texto e propõe; o Confirmar grava)
function proporInvestimento(texto) {
  const { fala, memoria } = conversar(texto, dados(), { mood: state.settings.mood, memory: state.caosMemory, now: Date.now(), perfil: state.perfil });
  guardarMemoria(memoria);
  addMsg({ de: 'caos', texto: fala.texto, sugestoes: fala.sugestoes, acao: fala.acao, rosto: fala.rosto, assunto: fala.intent });
  if (state.settings.voice) falar(fala.texto, fala.emocao);
}
/** O que a IA leu no comprovante, em frase ("apliquei R$ 1.000,00 em CDB no Nubank, rende 110% do CDI…"). Pura. */
export function textoDoInvestimentoLido(r, legenda = '') {
  const v = r?.investimento;
  if (!v || !(v.valor_centavos > 0)) return null;
  const data = /^\d{4}-\d{2}-\d{2}$/.test(v.vencimento || '') ? `${v.vencimento.slice(8, 10)}/${v.vencimento.slice(5, 7)}/${v.vencimento.slice(0, 4)}` : v.vencimento;
  return [`apliquei ${formatBRL(v.valor_centavos)} em ${v.produto || 'investimento'}${v.instituicao || r.banco ? ` no ${v.instituicao || r.banco}` : ''}`,
    v.rentabilidade && `rende ${v.rentabilidade}`, data && `vencimento ${data}`, v.liquidez && `liquidez ${v.liquidez}`, v.taxa && `taxa ${v.taxa}`, legenda]
    .filter(Boolean).join(', ').replace(/\bR\$\s?/g, '').replace(/\u00a0/g, ' ');
}

async function legendaComoGasto(img, legenda) {
  if (!/\d/.test(legenda)) return false;
  const antes = state.caosMemory?.aguardando;
  const { fala, memoria } = conversar(legenda, dados(), { mood: state.settings.mood, memory: state.caosMemory, now: Date.now(), perfil: state.perfil });
  const perguntou = memoria?.aguardando && memoria.aguardando !== antes;
  if (fala.intent !== 'registrar_gasto' || !(fala.acao || perguntou)) return false;
  guardarMemoria(memoria);
  state.fotoDaLegenda = { id: img.id, ate: Date.now() + 10 * 60_000, valor: fala.acao?.amountCents ?? memoria.aguardando?.acao?.amountCents ?? memoria.aguardando?.valor ?? null };
  await respiro(fala.texto);
  addMsg({ de: 'caos', texto: fala.texto, sugestoes: fala.sugestoes, acao: fala.acao ? { ...fala.acao, imageId: img.id } : null, rosto: fala.rosto, assunto: fala.intent });
  pintarRosto(fala.rosto, fala.intent);
  if (state.settings.voice) falar(fala.texto, fala.emocao);
  return true;
}

// 2.5.9.4: a proposta de vários gastos (de um print ou de até 5 fotos juntas): de qual cartão, sem repetir o que já foi
// anotado (nem o que aparece em 2 prints), e um Confirmar pra todos. Cada item guarda a foto de onde veio
const peloNomeCat = id => (id && id !== 'outros' ? id : null);
function proporVarios(itens, { legenda = '', fatura = false, baixa = false, imageId = null, aviso = '' } = {}) {
  const peloNome = peloNomeCat;
  const hoje = toISODate();
  // 2.5.7.4 (JF, 07/12, prints da fatura do Inter): de qual cartão é. A legenda diz ("fatura do Inter"); sem legenda,
  // fatura com um cartão só cadastrado vai pra ele
  // 2.5.9.2 (JF, 07/12: "Cartão de crédito Inter" mandou a fatura pra CONTA do Inter, que ficou negativa): fatura é
  // sempre de cartão. Nunca cai numa conta; sem dar pra saber qual cartão, pergunta
  const ehFatura = fatura || /\b(fatura|cart[aã]o|cr[eé]dito)\b/i.test(legenda || '');
  // 2.9.9.9.4 (JF, 15/12: prints de pedido da Shein com a legenda "essas foram no crédito"): pedido de loja não é fatura
  const soPedidos = !fatura && itens.length > 0 && itens.every(x => x.pedido);
  const pag = ehFatura ? {} : lerPagamento(legenda || '', state.accounts);
  const cartaoF = ehFatura ? cartaoDaFatura(legenda, state.accounts) : null;
  if (cartaoF) { pag.accountId = cartaoF.id; pag.forma = 'credito'; }
  const cartoes = state.accounts.filter(a => a.tipo === 'cartao');
  const destino = pag.accountId ? { accountId: pag.accountId, ...(pag.forma ? { forma: pag.forma } : {}) } : {};
  const todos = itens.map(x => {
    // o nome sem cidade e "BRA" (como vem da maquininha) acha a categoria melhor; a do banco (Supermercado,
    // Restaurantes…) a IA já traduz em x.categoria
    const nome = nomeDoPrint(x.estabelecimento);
    const lugar = lugarDoLancamento(nome);
    // 2.9.9.9.4: print de app ou de loja online vira "Shein · Loja · Produto" e o produto ajuda na categoria (vestido = Roupas)
    const nota = x.app || x.produto ? notaComProduto(notaDoPrint(x), x.produto) : nome;
    const c = catById(peloNome(x.categoria)) || (x.produto && catById(peloNome(categoriaPeloNome(x.produto, state.categories)))) || catById(peloNome(sugerirCategoria(lugar, state.expenses)?.categoryId)) || catById(peloNome(categoriaPeloNome(lugar, state.categories)))
      || catById(peloNome(categoriaPeloNome(nome, state.categories))) || catById('outros'); // 2.9.9.9.4 (AliExpress): "AliExpress" vira "ali express" no lugar e se perdia
    // 2.9.9.9.4: sem conta pela legenda, o pagamento escrito no print (cartão final 1234, Pix do banco) escolhe a conta
    const doPrint = !destino.accountId && x.pagamento ? lerPagamento(pagamentoDoPrint(x).print, state.accounts) : {};
    const nParc = x.pedido || x.app ? parcelasDoPrint(x) : 1;
    const parc = nParc > 1 ? { parcelas: nParc, forma: 'credito', limiteModo: 'total' } : {};
    const semData = !/^\d{4}-\d{2}-\d{2}$/.test(x.data || '');
    return { amountCents: x.valor_centavos, categoryId: c.id, ...(x.imageId ? { imageId: x.imageId } : {}), date: semData ? hoje : x.data, note: nota.slice(0, 120), ...destino,
      ...(soPedidos && !destino.forma && /cr[eé]dito/i.test(legenda || '') ? { forma: 'credito' } : {}), // 2.9.9.9.4: "foram no crédito"
      ...(doPrint.accountId ? { accountId: doPrint.accountId, forma: doPrint.forma } : doPrint.forma && !destino.forma ? { forma: doPrint.forma } : {}), ...parc,
      ...(x.pedido && semData ? { semData: true } : {}), ...(x.pedido && nParc < 2 && /parcel/i.test(x.pagamento || '') ? { semVezes: true } : {}) };
  });
  // print que pega o pedaço de outro (ou o que já anotei): não anota duas vezes
  const { novos: lista, repetidos } = separarRepetidos(todos, state.expenses);
  const jaTinha = repetidos.length ? ` ${repetidos.length === 1 ? '1 repetido' : `${repetidos.length} repetidos`} (já anotado ou em mais de um print: ${repetidos.map(x => `${x.note || 'sem nome'} ${formatBRL(x.amountCents)}`).join(', ')}), então deixei de fora.` : '';
  if (!lista.length) { addMsg({ de: 'caos', ia: true, texto: `Esses ${todos.length} eu já tenho anotados, nada de novo nesse print.` }); return; }
  const contaNome = pag.accountId ? ` no ${accountLabel(state.accounts.find(a => a.id === pag.accountId))}` : '';
  const semCartao = !pag.accountId && ehFatura && soPedidos && lista.some(x => !x.accountId)
    ? (cartoes.length ? ' De qual cartão foram essas compras? Manda de novo com o cartão na legenda (tipo "no crédito do Nubank") que eu ponho no cartão certo. Se confirmar assim, anoto sem cartão (não mexe em conta nenhuma).'
      : ' Você ainda não tem cartão cadastrado: se confirmar, anoto sem cartão (não mexe em conta nenhuma). Pra acompanhar a fatura, cadastra o cartão em Contas.')
    : !pag.accountId && ehFatura && !soPedidos
    ? (cartoes.length ? ' De qual cartão é essa fatura? Manda de novo com a legenda (tipo "fatura do Inter") que eu ponho no cartão certo. Se confirmar assim, anoto sem cartão (não mexe em conta nenhuma).'
      : ' Você ainda não tem cartão cadastrado: se confirmar, anoto os gastos sem cartão (não mexe em conta nenhuma). Pra acompanhar a fatura, cadastra o cartão em Contas.')
    : '';
  // 2.9.9.9.4 (JF, 15/12, pedidos do AliExpress e da Temu pagos no Pix): o print diz Pix mas não o banco; pergunta igual
  const semBanco = !semCartao && lista.some(x => !x.accountId && (x.forma === 'pix' || x.forma === 'debito')) && state.accounts.some(a => a.tipo !== 'cartao')
    ? ` ${lista.every(x => x.forma === 'pix') ? 'Saíram no Pix' : 'Tem Pix ou débito aí'}: de qual banco? Manda de novo com o banco na legenda (tipo "pix do Nubank") que eu tiro da conta certa. Se confirmar assim, anoto sem conta (não mexe em saldo nenhum).` : '';
  // 2.9.9.9.8 (JF, 15/12): aviso que diz só "cartão" não vira crédito por palpite: pergunta
  const semTipo = !destino.accountId && !destino.forma && lista.some(x => !x.forma && !x.accountId) && itens.some(x => x.pagamento && pagamentoDoPrint(x).semTipo)
    ? ' Os avisos dizem só "cartão", sem dizer se foi crédito ou débito: manda de novo com isso na legenda (tipo "crédito do C6") que eu ponho no lugar certo. Se confirmar assim, anoto sem conta.' : '';
  const total = lista.reduce((t, x) => t + x.amountCents, 0);
  // 2.9.9.9.4 (JF, 15/12: print da Shein sem a data da compra, só a da entrega): avisa que pôs hoje; "com parcelamento"
  // sem dizer em quantas vezes também é avisado (a pessoa acerta no lápis)
  const linhas = lista.map((x, i) => `${i + 1}. ${x.note || 'Sem nome'}: ${formatBRL(x.amountCents)} em ${catById(x.categoryId).name} (${x.date.slice(8)}/${x.date.slice(5, 7)}${x.semData ? ', o print não mostra a data da compra: pus hoje' : ''})${x.parcelas > 1 ? `, em ${x.parcelas}x` : ''}${x.semVezes ? ', parcelado sem dizer em quantas vezes' : ''}`).join('\n');
  for (const x of lista) { delete x.semData; delete x.semVezes; }
  addMsg({
    de: 'caos', ia: true,
    texto: `Achei ${lista.length} ${lista.length === 1 ? 'gasto' : 'gastos'}${contaNome}, total ${formatBRL(total)}:\n${linhas}\n${jaTinha.trim() ? `${jaTinha.trim()}\n` : ''}Anoto ${lista.length === 1 ? 'esse' : 'todos'}?${baixa ? ' Li com pouca certeza, confere os valores.' : ''}${aviso}${semCartao}${semBanco}${semTipo} Se algum sair errado, dá pra corrigir no lápis depois.`,
    acao: { tipo: 'registrar_varios', itens: lista, imageId },
  });
  // 2.9.9.8.1: assinatura no meio da lista também ganha a proposta de virar compromisso (no máximo 2, pra não encher)
  for (const p of lista.map(x => propostaDeAssinatura(x, { compromissos: state.compromissos || [], formatar: formatBRL })).filter(Boolean).slice(0, 2)) {
    addMsg({ de: 'caos', texto: p.texto, acao: p.acao });
  }
  return;
}

// 3.5.0 (JF, 08/12, print do Mercado Pago com "Agendado para 5/jan/2027"): o C.A.O.S. vê o agendamento e pergunta se é
// conta (vira compromisso) ou transferência entre as contas (fica agendada). A conta do print vem da legenda ou do app lido.
// 2.9.9.1: o que o print mostrou de estorno e de cofrinho vira proposta (uma mensagem com Confirmar cada). Devolve quantas.
function proporEstornosECofrinho(leituras) {
  const ps = [...propostasDeEstorno(estornosDaLeitura(leituras), { expenses: state.expenses }),
    ...propostasDeCofrinho(cofrinhoDaLeitura(leituras), { accounts: state.accounts, transferencias: state.transferencias })];
  for (const p of ps) addMsg({ de: 'caos', ia: true, texto: p.texto, acao: p.acao || undefined });
  return ps.length;
}

function perguntarAgendados(leituras, legenda) {
  const vistos = new Set();
  const fila = leituras.filter(Boolean).flatMap(r => agendadosDaLeitura(r, toISODate()))
    .filter(x => { const k = `${x.valorCents}:${x.data}`; if (vistos.has(k)) return false; vistos.add(k); return true; });
  if (!fila.length) return;
  const doPrint = leituras.find(r => r?.banco)?.banco || '';
  const de = contaCitada(legenda, state.accounts) || contaCitada(doPrint, state.accounts);
  const p = perguntaDoAgendado(fila, { deId: de?.id || null });
  guardarMemoria({ ...state.caosMemory, aguardando: { ...p.aguardar, em: Date.now() } });
  addMsg({ de: 'caos', texto: p.fato, sugestoes: p.sugestoes });
}

// 3.4.8 (JF, 08/12: 2 prints do Banestes, "esse é o meu saldo atual… Conta Corrente e Poupança", e veio "Não achei
// valor"): print da tela do banco com SALDO vira "acertar o saldo" da conta certa, não gasto. O servidor novo devolve
// `saldos`; o antigo (antes do deploy) não, então a gente pergunta o saldo pela rota de explicar e lê a resposta.
async function proporSaldoDasFotos(imgs, leituras, legenda) {
  const saldos = [];
  for (const [k, img] of imgs.entries()) {
    const r = leituras[k];
    let s = r ? saldosDaLeitura(r) : [];
    if (!s.length && !(r && Array.isArray(r.saldos))) {
      try { s = saldosDoTexto(await ia.explicarImagem(state.settings.aiUrl, { base64: await imagens.paraBase64(img.blob), duvida: PERGUNTA_SALDO, humor: 'normal' })); } catch { /* sem resposta: segue sem esse */ }
    }
    saldos.push(...s);
  }
  if (!saldos.length) return false;
  // 3.5.0: sem banco na legenda, vale o banco/app que a IA leu no print
  const banco = contaCitada(legenda, state.accounts) || contaCitada(leituras.find(r => r?.banco)?.banco || '', state.accounts);
  let { texto, acao } = propostaDeSaldos(saldos, { accounts: state.accounts, expenses: state.expenses, incomes: state.incomes, transferencias: state.transferencias, banco, bancoLido: leituras.find(r => r?.banco)?.banco || '' }); // 2.8.6: banco sem conta → cria
  // 3.5.1 (JF, 08/12: "Rendeu R$ 12,60 nos últimos 5 meses" no Mercado Pago): o C.A.O.S. comenta e guarda no raio-X da conta
  const rd = leituras.find(r => r?.rendimento_centavos > 0);
  if (rd) {
    texto += `\nE olha só: ${rd.rendimento_texto || `rendeu ${formatBRL(rd.rendimento_centavos)}`}. Dinheiro parado trabalhando por você.${acao?.accountId ? ' Quando você confirmar, eu vejo quanto disso é novo desde o último print e te pergunto se anoto como entrada.' : ''}`;
    if (acao?.accountId) acao = { ...acao, rendeu: { cents: rd.rendimento_centavos, texto: (rd.rendimento_texto || '').slice(0, 80) } };
  }
  state.chat = state.chat.filter(m => !m.temp);
  addMsg({ de: 'caos', ia: true, texto, acao });
  perguntarAgendados(leituras, legenda); // 3.5.0
  return true;
}

// 2.5.9.4 (JF, 07/12: "a gente pode permitir que ele leia até 5 imagens por vez, ficar enviando uma por uma é um saco"):
// até 5 fotos de uma vez. Pra lançar, a IA lê uma por uma e tudo vira UMA proposta (sem repetir o que aparece em 2 prints).
// Pedido de explicar ou comparar oferta segue foto por foto.
export const FOTOS_POR_VEZ = 5;
// 2.8.5.2 (JF, 09/12: "nos próximos prints, até eu falar que acabou… foi feira? vai tudo na feira"): a leva de prints
// que a pessoa abriu na conversa (memória do C.A.O.S., vale 1 hora, LEVA_MS) decide a categoria de todo print até ela dizer "acabou"
function levaAtiva() {
  const l = state.caosMemory?.lote;
  return l && Date.now() - (l.em || 0) < LEVA_MS && catById(l.categoryId) ? l : null;
}
const naLeva = itens => { const l = levaAtiva(); return l ? itens.map(x => ({ ...x, categoria: l.categoryId })) : itens; };

export async function fotosNoChat(arquivos, legenda = '') {
  const lista = [...arquivos].slice(0, FOTOS_POR_VEZ);
  if (lista.length <= 1) return lista[0] ? fotoNoChat(lista[0], legenda) : undefined;
  const outroPedido = /\b(explica|explique|o que (e|é|significa)|nao entendi|não entendi|oferta|ofertas|compar|qual (e |é )?(melhor|mais barat)|vale a pena)\b/i.test(legenda)
    || (state.modoFoto && state.modoFoto.ate > Date.now()) || state.caosMemory?.aguardando?.tipo === 'ofertas';
  if (outroPedido || !(state.settings.aiOn && state.settings.aiUrl)) {
    for (const [k, f] of lista.entries()) await fotoNoChat(f, k === 0 ? legenda : (outroPedido ? legenda : ''));
    return;
  }
  try {
    const imgs = [];
    for (const [k, f] of lista.entries()) {
      const img = await imagens.guardar(f, 'chat');
      imgs.push(img);
      addMsg({ de: 'eu', texto: k === lista.length - 1 ? legenda : '', url: URL.createObjectURL(img.blob), imagemId: img.id });
    }
    addMsg({ de: 'caos', texto: `Lendo as ${imgs.length} fotos com a IA…`, temp: true });
    const leituras = [], porFoto = []; let falhou = 0;
    for (const img of imgs) {
      try {
        const r = await ia.lerImagem(state.settings.aiUrl, { base64: await imagens.paraBase64(img.blob), categorias: state.categories, legenda });
        leituras.push(r);
        const daFoto = Array.isArray(r.itens) && r.itens.some(x => x.valor_centavos > 0) ? r.itens.filter(x => x.valor_centavos > 0)
          // 2.9.9.9.4 (JF, 15/12, 3 prints da Shein juntos): print de uma compra só leva junto o app, o produto e o
          // pagamento lidos, como na leitura de 1 foto (antes a leva ficava só com o nome da loja e caía em Compras)
          : r.valor_centavos > 0 ? [{ valor_centavos: r.valor_centavos, data: r.data, estabelecimento: r.estabelecimento, categoria: r.categoria, app: r.app, produto: r.produto, pagamento: r.pagamento, forma: r.forma, parcelas: r.parcelas, banco: r.banco, resumo: r.resumo, pedido: r.tipo === 'pedido' }] : [];
        porFoto.push(daFoto.map(x => ({ ...x, imageId: img.id })));
      } catch { falhou++; leituras.push(null); porFoto.push([]); }
    }
    state.chat = state.chat.filter(m => !m.temp);
    // 2.8.5.4 (JF, 09/12: mandou o print do saldo e o do cartão do Inter juntos, "ele só leu um print, o outro ele
    // ignorou"): cada print tem o seu destino. Antes, achou saldo em um, o resto era jogado fora. Agora a tela do
    // cartão e o comprovante de investimento saem primeiro, cada um com a sua proposta; depois o saldo; o que sobra é gasto.
    const usados = new Set();
    for (const [k, r] of leituras.entries()) {
      if (!r) continue;
      // 2.8.6: print com o saldo de C6 Átomos ou Meli Dólar: proposta de guardar (e, se o print não tinha mais nada, acabou)
      const pp = propostaDosPontos(r.pontos, toISODate());
      if (pp) { addMsg({ de: 'caos', ia: true, texto: pp.texto, acao: pp.acao }); if (!r.cartao && !(r.valor_centavos > 0) && !saldosDaLeitura(r).length) { usados.add(k); continue; } }
      if (r.cartao && (r.tipo === 'cartao' || !(r.valor_centavos > 0))) {
        const pc = propostaDoCartao({ ...r.cartao, banco: r.banco }, { accounts: state.accounts, expenses: state.expenses, incomes: state.incomes, transferencias: state.transferencias, today: toISODate(), legenda });
        if (pc) { addMsg({ de: 'caos', ia: true, texto: pc.texto, acao: pc.acao || undefined }); usados.add(k); continue; }
      }
      const txtInv = r.tipo === 'investimento' ? textoDoInvestimentoLido(r, legenda) : '';
      if (txtInv) { proporInvestimento(txtInv); usados.add(k); }
    }
    let resto = imgs.map((_, k) => k).filter(k => !usados.has(k));
    if (!resto.length) return;
    // 3.4.8: print de saldo acerta o saldo, não vira gasto. Legenda de saldo sem nenhum print marcado como saldo = todos
    const daSaldo = resto.some(k => leituras[k]?.tipo === 'saldo') ? resto.filter(k => leituras[k]?.tipo === 'saldo') : pedeSaldo(legenda) ? resto : [];
    if (daSaldo.length && await proporSaldoDasFotos(daSaldo.map(k => imgs[k]), daSaldo.map(k => leituras[k]), legenda)) {
      resto = resto.filter(k => !daSaldo.includes(k));
      if (!resto.some(k => porFoto[k].length)) return; // o resto não tinha gasto: o saldo já respondeu
    }
    if (usados.size && !resto.some(k => porFoto[k].length || agendadosDaLeitura(leituras[k] || {}, toISODate()).length || estornosDaLeitura([leituras[k]]).length || cofrinhoDaLeitura([leituras[k]]).length)) return;
    const lidas = resto.map(k => leituras[k]);
    const itens = resto.flatMap(k => porFoto[k]);
    const fatura = lidas.some(r => r?.tipo === 'fatura'), baixa = lidas.some(r => r?.confianca === 'baixa');
    const vazias = resto.filter(k => leituras[k] && !porFoto[k].length).length;
    const aviso = [falhou ? ` ${falhou === 1 ? '1 foto eu não consegui ler' : `${falhou} fotos eu não consegui ler`}, manda de novo se quiser.` : '',
      vazias ? ` ${vazias === 1 ? 'Em 1 foto' : `Em ${vazias} fotos`} não achei valor.` : ''].join('');
    const extras = proporEstornosECofrinho(lidas); // 2.9.9.1
    if (!itens.length && (extras || lidas.some(r => agendadosDaLeitura(r || {}, toISODate()).length))) { perguntarAgendados(lidas, legenda); return; } // 3.5.0
    if (!itens.length) { addMsg({ de: 'caos', ia: true, texto: `Não achei valor nessas fotos.${aviso} Se for foto do que você comprou, manda com a legenda contando o gasto, tipo "comprei esse tênis por 250". Se for o saldo do banco, escreve na legenda "meu saldo no" e o banco.` }); return; }
    proporVarios(naLeva(itens), { legenda, fatura, baixa, imageId: imgs[resto[0]].id, aviso });
    perguntarAgendados(lidas, legenda); // 3.5.0
    return;
  } catch (e) {
    state.chat = state.chat.filter(m => !m.temp);
    addMsg({ de: 'caos', texto: e.message || 'Não consegui ler as fotos.' });
  }
}

// 3.3.0 (JF, 08/12: "meu cartão foi recusado; se eu mando o print, ele anota mesmo recusado"): compra recusada não
// vira proposta de gasto; o C.A.O.S. brinca no humor da pessoa e diz onde conferir o limite
function avisarRecusa(valorCents = 0, onde = '') {
  const fala = narrate([{ type: 'cartao_recusado', dica: fatoDaRecusa({ valorCents, onde }) }], { ignoreCooldown: true });
  const texto = fala?.texto || fatoDaRecusa({ valorCents, onde });
  addMsg({ de: 'caos', texto, rosto: fala?.rosto, assunto: 'plano_economizar' });
  if (state.settings.voice) falar(texto, fala?.emocao);
}

export async function fotoNoChat(arquivo, legenda = '') {
  try {
    const img = await imagens.guardar(arquivo, 'chat');
    addMsg({ de: 'eu', texto: legenda, url: URL.createObjectURL(img.blob), imagemId: img.id });
    // a legenda também diz o que fazer (14/11): "explica esse print", "qual oferta é melhor?"
    const pedeExplicar = /\b(explica|explique|o que (e|é|significa)|nao entendi|não entendi|que cobranca|que cobrança)\b/i.test(legenda);
    const pedeOferta = /\b(oferta|ofertas|compar|qual (e |é )?(melhor|mais barat)|vale a pena)\b/i.test(legenda);
    const explicar = pedeExplicar ? { duvida: legenda } : state.modoFoto?.tipo === 'explicar' && state.modoFoto.ate > Date.now() ? state.modoFoto : null;
    // print de oferta (13/11): quando o C.A.O.S. pediu o print ou tem uma comparação aberta
    const ofertas = pedeOferta || (state.modoFoto?.tipo === 'ofertas' && state.modoFoto.ate > Date.now()) || state.caosMemory?.aguardando?.tipo === 'ofertas';
    state.modoFoto = null;
    if (explicar) return explicarPrint(img, explicar.duvida);
    if (ofertas) return lerPrintDeOferta(img);
    if (!(state.settings.aiOn && state.settings.aiUrl)) {
      if (ehRecusa(legenda)) return avisarRecusa(); // 3.3.0
      if (ehInvestimentoFeito(legenda)) return proporInvestimento(legenda); // 2.8.5
      if (await legendaComoGasto(img, legenda)) return;
      addMsg({ de: 'caos', texto: 'Guardei a foto. Pra eu ler o valor sozinho, ative a IA online em Ajustes. Ou escreve na legenda o que foi, tipo "comprei esse tênis por 250".' });
      return;
    }
    addMsg({ de: 'caos', texto: 'Lendo a foto com a IA…', temp: true });
    const r = await ia.lerImagem(state.settings.aiUrl, { base64: await imagens.paraBase64(img.blob), categorias: state.categories, legenda });
    state.chat = state.chat.filter(m => !m.temp);
    // 3.3.0: print de compra recusada não vira gasto
    if (printRecusado(r, legenda)) return avisarRecusa(r.valor_centavos, notaDoPrint(r));
    // 3.1.3 (JF, 18/12, "Comprar Dólar" no Inter pra Global Account): compra de moeda não é gasto. Vira a frase de
    // câmbio e a conversa monta a transferência real → moeda (com o custo do IOF e do spread)
    if (r.cambio && (r.tipo === 'cambio' || !(r.itens || []).length)) {
      const frase = `comprei ${formatMoeda(r.cambio.valor_moeda_centavos, r.cambio.moeda)}${r.valor_centavos > 0 ? ` com ${formatBRL(r.valor_centavos)}` : ''}${r.banco ? ` no ${r.banco}` : ''}${r.cambio.destino ? ` pra ${r.cambio.destino}` : ''}`;
      return enviarPergunta(frase, { doPrint: true });
    }
    // 2.8.6 (JF, 09/12): saldo de C6 Átomos ou Meli Dólar no print: proposta de guardar; se o print só tinha isso, pronto
    const pp = propostaDosPontos(r.pontos, toISODate());
    if (pp) {
      addMsg({ de: 'caos', ia: true, texto: pp.texto, acao: pp.acao });
      if (!r.cartao && !(r.valor_centavos > 0) && !saldosDaLeitura(r).length) return;
    }
    // 2.8.5.1 (JF, 09/12, print do cartão PicPay): tela do cartão (limite, usado, disponível) acerta o cartão cadastrado
    if (r.cartao && (r.tipo === 'cartao' || !(r.valor_centavos > 0))) {
      const pc = propostaDoCartao({ ...r.cartao, banco: r.banco }, { accounts: state.accounts, expenses: state.expenses, incomes: state.incomes, transferencias: state.transferencias, today: toISODate(), legenda });
      if (pc) { addMsg({ de: 'caos', ia: true, texto: pc.texto, acao: pc.acao || undefined }); return; }
    }
    // 3.4.8: print do saldo do banco acerta o saldo da conta (não é comprovante de gasto)
    if ((pedeSaldo(legenda) || r.tipo === 'saldo') && await proporSaldoDasFotos([img], [r], legenda)) return;
    // 2.8.5: comprovante de investimento (aplicação) não é gasto: vira a proposta de anotar o investimento
    const txtInv = textoDoInvestimentoLido(r, legenda);
    if (txtInv && (r.tipo === 'investimento' || ehInvestimentoFeito(legenda))) return proporInvestimento(txtInv);
    // 2.9.9.1: estorno e cofrinho no print (não são gasto nem renda): cada um com a sua proposta
    const extras = proporEstornosECofrinho([r]);
    // 3.5.0: print só com agendamento (sem gasto): pergunta do agendamento direto
    if (!(r.valor_centavos > 0) && (extras || agendadosDaLeitura(r, toISODate()).length)) return perguntarAgendados([r], legenda);
    // 2.3.5.10 (JF: "gastou R$ 500 na C&A, é loja de roupa"): a IA não soube a categoria? o nome da loja decide
    const peloNome = id => (id && id !== 'outros' ? id : null);
    // 2.9.9.8.2 (JF, 15/12, pedido da Amazon): o produto, quando aparece, diz a categoria melhor que o nome da loja
    // 2.9.9.9.7 (JF, 15/12: notificação do cartão "Novapark Locacao E Ser" com a legenda "Estacionamento do Shopping
    // Vitória"): a legenda que conta o que foi manda na categoria e entra na nota. Legenda só de pagamento ("Cartão C6",
    // "no crédito") não acha categoria e fica de fora.
    const legDesc = descricaoDaLegenda(legenda);
    const catLeg = legDesc ? catById(peloNome(categoriaPeloNome(legDesc, state.categories))) : null;
    let cat = catLeg || catById(peloNome(r.categoria)) || catById(peloNome(categoriaPeloNome(r.produto || '', state.categories))) || catById(peloNome(categoriaPeloNome(r.estabelecimento || '', state.categories))) || catById(r.categoria) || catById('outros');
    // 2.5.5 (JF, 05/12: "Brasa Urbana" às 22h34): nome que não diz nada, à noite e com valor de lanche → Restaurante.
    // A hora vem do comprovante; sem ela, vale a de agora (se a compra é de hoje)
    let pelaHora = '';
    const doHistorico = cat.id === 'outros' && r.estabelecimento ? catById(sugerirCategoria(r.estabelecimento, state.expenses)?.categoryId) : null;
    if (doHistorico) cat = doHistorico; // o que a pessoa já fez com esse nome vale mais que o palpite
    else if (cat.id === 'outros') {
      const hh = /^\d{2}:\d{2}$/.test(r.hora || '') ? r.hora : (!r.data || r.data === toISODate()) ? new Date().toTimeString().slice(0, 5) : null;
      const palpite = hh && catById(palpitePelaHora({ nome: r.estabelecimento, hora: Number(hh.slice(0, 2)), valorCents: r.valor_centavos }));
      if (palpite) { cat = palpite; pelaHora = ` Pelo horário (${hh.replace(':', 'h')}) e pelo valor, parece lanche na rua; se não for, troca no lápis depois.`; }
    }
    const leva = levaAtiva(); // 2.8.5.2: leva aberta manda na categoria
    if (leva) { cat = catById(leva.categoryId); pelaHora = ''; }
    // vários pagamentos no mesmo print (14/11, JF: "leu os 5 e só lançou 1"): um Confirmar lança todos
    const itens = Array.isArray(r.itens) ? r.itens.filter(x => x.valor_centavos > 0) : [];
    if (itens.length > 1) { proporVarios(naLeva(itens.map(x => ({ ...x, imageId: img.id }))), { legenda, fatura: r.tipo === 'fatura', baixa: r.confianca === 'baixa', imageId: img.id }); perguntarAgendados([r], legenda); return; }
    if (r.valor_centavos > 0) {
      // 3.2.5 (JF, 07/12: "ler o print pagando com esses apps; não só interpretar, ler"): o que está escrito no print
      // sobre o pagamento (Pix, cartão final tal, saldo do app), o app e o desconto aparecem na leitura e valem pra conta
      const nota = notaComProduto(notaComProduto(notaDoPrint(r), r.produto), catLeg ? legDesc : ''); // 2.9.9.8.2: "Amazon · Fone"; 2.9.9.9.7: "Loja · Estacionamento do Shopping Vitória"
      const nParc = parcelasDoPrint(r); // 2.9.9.8.2: "Em 5x de R$ 17,89" no print
      const pp = pagamentoDoPrint(r, legenda);
      const leuPag = r.pagamento ? ` Pagamento no print: ${r.pagamento}.` : '';
      const leuDesc = r.desconto_centavos > 0 ? ` O print mostra ${formatBRL(r.desconto_centavos)} de desconto: boa!` : '';
      const leitura = `${r.resumo || 'Li o comprovante.'} ${formatBRL(r.valor_centavos)} em ${cat.name}${nota ? ` (${nota})` : ''}.${leuPag}${leuDesc}${nParc > 1 ? ` Parcelado em ${nParc}x no crédito.` : ''}${r.confianca === 'baixa' ? ' Li com pouca certeza, confere o valor.' : ''}${r.tipo === 'pedido' && !/^\d{4}-\d{2}-\d{2}$/.test(r.data || '') ? ' O print não mostra a data da compra: pus hoje (dá pra mudar no lápis depois).' : ''}${pelaHora}`; // 2.9.9.9.4 (JF, 15/12: print da Shein só com a data da entrega)
      const base = { tipo: 'registrar_gasto', amountCents: r.valor_centavos, categoryId: cat.id, date: /^\d{4}-\d{2}-\d{2}$/.test(r.data || '') ? r.data : toISODate(), note: nota, imageId: img.id };
      // revisão do Gemini (16/11): com conta cadastrada, a foto também pergunta "pagou como?" e de qual conta (a legenda
      // já pode dizer: "pix do inter"), senão o gasto entrava sem conta e não mexia no saldo nem na fatura.
      // 3.2.5: sem forma na legenda, vale o pagamento lido no print
      const pagLeg = lerPagamento(pp.legenda, state.accounts);
      const pagPrint = lerPagamento(pp.print, state.accounts);
      const acao = { ...base, ...(pagLeg.forma || pagLeg.accountId ? pagLeg : pagPrint.forma || pagPrint.accountId ? pagPrint : pagLeg) };
      // 2.9.9.8.2: a legenda diz só "crédito" e o print tem o final de um cartão conhecido: vale o cartão do print
      if (!acao.accountId && pagPrint.accountId) { acao.accountId = pagPrint.accountId; if (!acao.forma) acao.forma = pagPrint.forma; }
      if (!acao.final && pagPrint.final) acao.final = pagPrint.final;
      if (acao.final && r.banco) acao.bancoCartao = nomeDoBanco(r.banco); // 3.1.5.3: se o cartão não existir, nasce com o banco do print
      // 2.9.9.9.8 (JF, 15/12: "Cartão C6" sem dizer crédito, débito ou Pix): pergunta a forma; o banco do print fica de dica
      if (pp.semTipo && !acao.forma && !acao.accountId && pp.print) acao.bancoDica = pp.print;
      // 2.9.9.9.9 (JF, 15/12, recibo da Uber "Apple Pay Visa ••••1234"): carteira do celular é cartão, nunca Pix nem
      // dinheiro: pergunta só "crédito ou débito?"
      if (pp.semTipo && !acao.forma && !acao.accountId && /\b(apple|google|samsung) ?pay\b/i.test(r.pagamento || '')) acao.forma = 'cartao';
      // 2.9.9.9.9: corrida e pedido em app (Uber, 99, iFood) não se parcela: não pergunta "à vista ou parcelado?"
      if (r.tipo === 'app' && acao.parcelas == null && nParc <= 1) acao.parcelas = 1;
      // 2.9.9.8.1: assinatura não é parcelada: não pergunta "à vista ou parcelado?" (e a proposta do compromisso aparece)
      if (acao.parcelas == null && propostaDeAssinatura(acao)) acao.parcelas = 1;
      if (nParc > 1) { acao.parcelas = nParc; acao.forma = 'credito'; acao.limiteModo = acao.limiteModo || 'total'; if (jurosDoPrint(r)) acao.juros = jurosDoPrint(r); } // 2.9.9.8.2: parcelado lido no print
      // 2.9.9.8.1 (JF, 14/12: banco que manda 2 notificações pro mesmo gasto; não pode anotar 2 vezes): o mesmo valor, no
      // mesmo dia e na mesma loja já anotado não vira proposta nova. Se foi outra compra mesmo, a pessoa escreve no chat.
      const jaAnotado = separarRepetidos([acao], state.expenses).repetidos.length > 0;
      if (jaAnotado) {
        addMsg({ de: 'caos', ia: true, texto: `${leitura} Esse eu já tenho anotado: ${nota || cat.name}, ${formatBRL(r.valor_centavos)}, no mesmo dia. Banco que manda 2 avisos pro mesmo gasto (tem banco que faz isso) não me pega: não anoto de novo. Se foi outra compra mesmo, me escreve, tipo "gastei ${formatBRL(r.valor_centavos).replace('R$', '').trim()} ${nota ? `na ${nota}` : 'de novo'}".` });
        return;
      }
      // 3.2.5: compra numa rede ou app com cartão/clube/cupom ganha a dica de economia (a mesma do Chat e do Lançar)
      const dicaPrint = dicaDaCompra({ texto: `${nota} ${legDesc}`, accountId: acao.accountId, expenses: state.expenses, accounts: state.accounts, data: base.date, seed: r.valor_centavos });
      const segue = state.accounts.length ? seguirPagamento(acao, dados()) : { acao: base };
      if (segue.aguardar) {
        guardarMemoria({ ...state.caosMemory, aguardando: { ...segue.aguardar, em: Date.now() } });
        addMsg({ de: 'caos', ia: true, texto: `${leitura} ${segue.fato}`, sugestoes: segue.sugestoes });
      } else if (cat.id === 'outros' && !leva && !legDesc && !r.produto && (segue.acao?.forma === 'pix' || /\bpix\b/i.test(`${r.pagamento || ''} ${r.resumo || ''}`))) {
        // 3.0.9.2 (JF, 17/12: prints de Pix de série e de site: "beleza, é um Pix, mas você gastou com o que exatamente?"):
        // comprovante de Pix pra pessoa ou nome que não diz nada pergunta o que foi; a resposta vira categoria e nota
        const quem = nota || notaDoPrint(r) || 'Pix';
        guardarMemoria({ ...state.caosMemory, aguardando: { tipo: 'produto_print', acao: segue.acao, loja: quem, em: Date.now() } });
        addMsg({ de: 'caos', ia: true, texto: `${leitura} Beleza, é um Pix. Mas foi com o quê? Tipo "séries", "mercado" ou "lanche". Assim o mês fica certinho. Se não quiser dizer, toca em Pular.`, sugestoes: ['Streaming', 'Mercado', 'Restaurante', 'Pular'] });
      } else if (lojaOnline(nota) && !r.produto && !legenda.trim()) {
        // 2.9.9.8.2 (JF, 15/12: "pode até não aparecer o que eu comprei… o C.A.O.S. pode perguntar: o que você comprou?")
        const loja = notaDoPrint(r) || nota;
        guardarMemoria({ ...state.caosMemory, aguardando: { tipo: 'produto_print', acao: { ...segue.acao, ...(acao.juros ? { juros: acao.juros } : {}) }, loja, em: Date.now() } });
        addMsg({ de: 'caos', ia: true, texto: `${leitura} O print não mostra o que você comprou. O que foi? Tipo "fone", "livro" ou "ração". Se não quiser dizer, toca em Pular.`, sugestoes: ['Pular'] });
      } else {
        addMsg({ de: 'caos', ia: true, texto: `${leitura} Anoto?`, acao: segue.acao });
      }
      if (dicaPrint) addMsg({ de: 'caos', texto: dicaPrint, assunto: 'plano_economizar' });
      const avisoPag = avisoDoPagamento(r); // 2.9.9.8: cheque especial lido no print ganha o aviso dos juros
      const avisoTaxa = avisoDaTaxa(r); // 3.1.2 (JF, 17/12, cobrança da Pay2All): taxa a mais lida no print
      if (avisoTaxa) addMsg({ de: 'caos', texto: avisoTaxa });
      if (avisoPag) addMsg({ de: 'caos', texto: avisoPag });
      // 2.9.9.8.1 (JF, 14/12: "o Microsoft 365 vem no meio do mês e eu sempre esqueço"): assinatura vira compromisso
      const assin = !segue.aguardar && propostaDeAssinatura({ ...acao, ...(segue.acao || {}) }, { compromissos: state.compromissos || [], formatar: formatBRL });
      if (assin) { assinaturaOferecida.add(chaveAssinatura({ ...acao, ...(segue.acao || {}) })); addMsg({ de: 'caos', texto: assin.texto, acao: assin.acao }); }
      if (!segue.aguardar) perguntarAgendados([r], legenda); // 3.5.0 (com pergunta aberta, o agendamento espera)
    } else {
      if (await legendaComoGasto(img, legenda)) return;
      addMsg({ de: 'caos', ia: true, texto: `${r.resumo || 'Não achei um valor nessa imagem.'}${legenda ? '' : ' Se for a foto do que você comprou, manda de novo com a legenda contando o gasto, tipo "comprei esse tênis por 250".'}` });
    }
  } catch (e) {
    state.chat = state.chat.filter(m => !m.temp);
    addMsg({ de: 'caos', texto: e.message || 'Não consegui ler a foto.' });
  }
}

export async function lerPrintDeOferta(img) {
  if (!(state.settings.aiOn && state.settings.aiUrl)) {
    addMsg({ de: 'caos', texto: 'Pra eu ler o print sozinho, preciso da IA online (Ajustes → IA online). Enquanto isso, me escreve: "geladeira 3500 no mercado livre e 3400 na amazon".' });
    return;
  }
  addMsg({ de: 'caos', texto: 'Lendo a oferta do print…', temp: true, rosto: rostoAvulso('pensando', { mood: state.settings.mood, memory: state.caosMemory }) });
  try {
    const lido = await ia.lerOfertas(state.settings.aiUrl, { base64: await imagens.paraBase64(img.blob) });
    state.chat = state.chat.filter(m => !m.temp);
    const frase = fraseDoPrint(lido);
    if (!frase) return addMsg({ de: 'caos', ia: true, texto: 'Não achei preço de loja nesse print. Manda um print que mostre o preço e o nome da loja, ou me escreve os valores.' });
    addMsg({ de: 'caos', ia: true, texto: resumoDoPrint(lido) });
    await enviarPergunta(frase, { doPrint: true });
  } catch (e) {
    state.chat = state.chat.filter(m => !m.temp);
    addMsg({ de: 'caos', texto: e.message || 'Não consegui ler o print.' });
  }
}
