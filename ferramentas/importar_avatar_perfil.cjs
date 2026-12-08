// 2.3.8 (04/12, pedido do JF: "temporada em todos os avatares"; regra do "C.A.O.S. vivo"): o avatar do Perfil é a fonte.
// Este script traz o avatar do Perfil pra Carteira: tira o embrulho CaosAvatar (aqui é módulo), troca .caos-avatar por
// .avatar e põe o rostoDaForma da Carteira (rostinho de texto, ainda usado no Chat e no Início).
//
// Uso (com o repositório do Perfil clonado ao lado):
//   node ferramentas/importar_avatar_perfil.cjs ../projeto_perfil_jf
// Gera js/avatar.js e css/avatar.css. Depois: npm test, npm run test:telas, subir o CACHE_VERSION e conferir por print.
const fs = require('fs'), path = require('path');
const PERFIL = path.resolve(process.argv[2] || path.join(__dirname, '../../projeto_perfil_jf'));
const RAIZ = path.resolve(__dirname, '..');

const js = fs.readFileSync(path.join(PERFIL, 'src/js/07-caos/17-avatar.js'), 'utf8').split('\n');
const ini = js.findIndex(l => l.startsWith('const CaosAvatar = (() => {'));
const fim = js.map(l => l.trim()).lastIndexOf('})();');
const ret = js.findIndex((l, i) => i > ini && l.trim().startsWith('return { criarAvatar'));
if (ini < 0 || fim < 0 || ret < 0) throw new Error('O formato do avatar do Perfil mudou: confira o embrulho CaosAvatar.');
let corpo = js.slice(ini + 1, ret).join('\n').replace(/caos-avatar/g, 'avatar');
// 2.4.1 (Wally, 04/12; o teste do macaco achou com a semente 11): 150 ms depois de trocar de forma, o rosto às vezes já
// saiu da tela e o q('rosto') vem vazio ("Cannot read properties of null"). Proteção até o Perfil corrigir na fonte
// (recado em correio/para_o_code/2026-12-04_rosto_sumido.md); se o Perfil já trouxer o "?.", isto não muda nada.
corpo = corpo.replace(/q\('rosto'\)\.classList\.remove\('troca'\)/g, "q('rosto')?.classList.remove('troca')");
// 2.8.1.1 (JF, 08/12: "a tela inicial dá umas travadinhas"): o laço perguntava "estou na tela?" (offsetParent) a cada
// quadro, o que força o navegador a recalcular a página inteira. Agora a resposta vale meio segundo. Até o Perfil
// trazer na fonte (recado em correio/para_o_code/2026-12-08_avatar_travando.md); se já vier, isto não muda nada.
corpo = corpo.replace(
  "    if (a.el.offsetParent === null && getComputedStyle(a.el).position !== 'fixed') continue; // não aparece: não gasta",
  `    // 2.8.1.1 (JF, 08/12: "a tela inicial dá umas travadinhas"): perguntar "estou na tela?" força o navegador a recalcular
    // tudo; a cada quadro isso pesava. Agora a resposta vale por meio segundo
    if (!(agora < a._vistoAte)) { a._visto = !(a.el.offsetParent === null && getComputedStyle(a.el).position !== 'fixed'); a._vistoAte = agora + 500; }
    if (!a._visto) continue; // não aparece: não gasta`);

const ROSTO = `
// ---------- Carteira: rostinho de texto (kaomoji) da forma ----------
/**
 * Rostinho de texto que combina com a forma do avatar (função pura).
 * Forma com rostinho próprio: usa o dele. Senão, mantém o rosto da fala se for da mesma emoção (guarda a intensidade);
 * senão, o rostinho da emoção da forma. A emoção (cor, tremida) vem de EMO_DA_FORMA.
 */
// emoção do Perfil que a Carteira não tem nos rostinhos → a mais perto (o Apavorado do Perfil é "medo")
const EMO_PERTO = { medo: 'preocupado' };
function rostoDaForma(forma, rosto = null, semente = 0) {
  const f = FORMAS[forma] ? forma : 'calmo';
  const e0 = EMO_DA_FORMA[f] || 'calmo';
  const emo = EMOS[e0] || ['espantado', 'analista'].includes(e0) ? e0 : EMO_PERTO[e0] || 'calmo';
  const proprio = KAOMOJI_DA_FORMA[f];
  if (!proprio && rosto?.quadros && rosto.emo === emo) return rosto;
  const base = rostoDaEmo(emo, semente);
  return proprio ? { ...base, quadros: [...proprio], forma: f } : { ...base, forma: f };
}

export { criarAvatar, configurarAvatar, formaPara, FORMAS, trocarCor, linhaDaFala, visemasDe, ANIM_ACC, VESTE_TEMPORADA, vesteDaTemporada,
  EMO_DA_FORMA, KAOMOJI_DA_FORMA, rostoDaForma };
`;

const CAB = `// GERADO por ferramentas/importar_avatar_perfil.cjs a partir do Perfil (src/js/07-caos/17-avatar.js). Não edite aqui:
// mude no Perfil (pelo correio com o Code) e importe de novo.
// Avatar animado do C.A.O.S.: telinha neon que muda de forma com o humor, a roupa da temporada e a boca que fala.

import { EMOS, rostoDaEmo } from './caos/rostos.js';
`;
fs.writeFileSync(path.join(RAIZ, 'js/avatar.js'), CAB + corpo + '\n' + ROSTO);

const css = fs.readFileSync(path.join(PERFIL, 'src/css/12-avatar.css'), 'utf8').replace(/caos-avatar/g, 'avatar');
fs.writeFileSync(path.join(RAIZ, 'css/avatar.css'), `/* GERADO por ferramentas/importar_avatar_perfil.cjs a partir do Perfil (src/css/12-avatar.css). */\n` + css);
console.log('avatar.js e avatar.css importados do Perfil.');
