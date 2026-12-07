// 2.6.2 (JF, 07/12: "se cada categoria tivesse mais 4 tipos diferentes de avatares, e eles fossem alternando de acordo
// com as mensagens"; e "quem começou a fazer os avatares foi você"): caras extras feitas aqui na Carteira, em arquivo
// próprio, porque o importar_avatar_perfil.cjs sobrescreve js/avatar.js. Cada emoção (a "categoria" do avatar, pela
// EMO_DA_FORMA) ganha 4 caras novas: olhos, sobrancelha e boca. Corpo, cor e acessórios da forma não mudam, então o
// Bronca continua com o cartão e o Rico com o terno; só a expressão varia. Com a cara original são 5 por emoção.
// A cara da mensagem i é a (i % 5): duas mensagens seguidas nunca repetem a mesma cara.
import { EMO_DA_FORMA } from './avatar.js';

// <dados> (daqui até </dados> o ferramentas/exportar_caras_perfil.cjs copia pro Perfil, sem mudar nada)
const L = 161, R = 239; // centro do olho esquerdo e do direito (o mesmo desenho do avatar.js)

// Olhos: (cx) => { d, cheio }. Desenhados em volta do centro, pra servir nos dois lados.
const OLHO = {
  arco: cx => ({ d: `M${cx - 13} 208 Q ${cx} 188, ${cx + 13} 208`, cheio: false }), // feliz, de olho fechado
  arcoLeve: cx => ({ d: `M${cx - 13} 206 Q ${cx} 197, ${cx + 13} 206`, cheio: false }),
  arcoBaixo: cx => ({ d: `M${cx - 13} 202 Q ${cx} 212, ${cx + 13} 202`, cheio: false }), // sereno, de olho baixo
  bola: cx => ({ d: `M${cx - 9} 204 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0`, cheio: true }),
  bolinha: cx => ({ d: `M${cx - 6} 204 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0`, cheio: true }),
  bolao: cx => ({ d: `M${cx - 14} 204 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0`, cheio: false }), // arregalado
  quadrado: cx => ({ d: `M${cx - 10} 194 h20 v20 h-20 z`, cheio: true }),
  alto: cx => ({ d: `M${cx - 8} 190 h16 v24 h-16 z`, cheio: true }),
  meio: cx => ({ d: `M${cx - 11} 204 h22 v9 h-22 z`, cheio: true }), // meio fechado
  fenda: cx => ({ d: `M${cx - 11} 205 h22 v5 h-22 z`, cheio: true }), // de olho apertado
  lado: cx => ({ d: `M${cx - 2} 196 h14 v16 h-14 z`, cheio: true }), // olhando pro lado
  linha: cx => ({ d: `M${cx - 13} 206 L ${cx + 13} 206`, cheio: false }),
  estrela: cx => ({ d: `M${cx} 192 l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1 z`, cheio: true }),
  coracao: cx => ({ d: `M${cx} 214 l-11 -11 a6 6 0 0 1 11 -7 a6 6 0 0 1 11 7 z`, cheio: true }),
  xis: cx => ({ d: `M${cx - 10} 196 L ${cx + 10} 212 M${cx + 10} 196 L ${cx - 10} 212`, cheio: false }),
  seta: cx => ({ d: `M${cx - 12} 196 L ${cx + 10} 204 L ${cx - 12} 212`, cheio: false }), // >_<
  setaD: cx => ({ d: `M${cx + 12} 196 L ${cx - 10} 204 L ${cx + 12} 212`, cheio: false }),
  cifrao: cx => ({ d: `M${cx + 8} 196 Q ${cx} 190, ${cx - 7} 196 Q ${cx - 9} 203, ${cx} 204 Q ${cx + 9} 205, ${cx + 7} 212 Q ${cx} 218, ${cx - 8} 212 M${cx} 188 V 220`, cheio: false }),
};

const SOB = {
  nada: '',
  altas: 'M148 182 Q 161 174, 174 182 M226 182 Q 239 174, 252 182',
  bravas: 'M146 178 L172 188 M254 178 L228 188',
  tristes: 'M146 188 L172 180 M228 180 L254 188',
  umaAlta: 'M148 190 L174 190 M226 180 L254 172',
  retas: 'M148 184 h26 M226 184 h26',
  arqueadas: 'M146 176 Q 161 166, 176 176 M224 176 Q 239 166, 254 176',
};

const BOCA = {
  sorriso: 'M180 246 Q 200 262, 220 246',
  sorrisinho: 'M190 250 Q 200 256, 210 250',
  aberto: 'M168 238 Q 200 276, 232 238 Z',
  abertoMeio: 'M178 242 Q 200 266, 222 242 Z',
  lado: 'M180 252 Q 206 258, 226 240',
  ladoE: 'M174 240 Q 194 258, 220 252',
  reta: 'M184 252 h32',
  retaCurta: 'M190 252 h20',
  o: 'M192 252 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0',
  oGrande: 'M188 252 a12 14 0 1 0 24 0 a12 14 0 1 0 -24 0',
  oPequeno: 'M196 252 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0', // assobio
  triste: 'M180 260 Q 200 244, 220 260',
  tristinho: 'M188 258 Q 200 250, 212 258',
  onda: 'M178 252 q 7 -6 14 0 t 14 0 t 14 0',
  gato: 'M184 248 q 8 8 16 0 q 8 8 16 0', // :3
  dentes: 'M178 244 h44 v12 h-44 Z',
  zigue: 'M176 256 l 8 -6 l 8 6 l 8 -6 l 8 6 l 8 -6 l 8 6',
};

// [olho esquerdo, olho direito, sobrancelha, boca]; o direito null repete o esquerdo
const CARAS = {
  calmo: [['arcoLeve', null, 'nada', 'sorriso'], ['bola', null, 'altas', 'sorrisinho'], ['arcoBaixo', null, 'nada', 'sorrisinho'], ['bolinha', null, 'retas', 'lado']],
  carinho: [['coracao', null, 'nada', 'sorriso'], ['arco', null, 'altas', 'gato'], ['arcoLeve', 'bola', 'nada', 'sorriso'], ['arcoBaixo', null, 'arqueadas', 'sorrisinho']],
  festa: [['estrela', null, 'altas', 'aberto'], ['arco', null, 'arqueadas', 'aberto'], ['seta', 'setaD', 'nada', 'abertoMeio'], ['bola', 'arco', 'altas', 'aberto']],
  orgulho: [['meio', null, 'umaAlta', 'lado'], ['arcoBaixo', null, 'retas', 'lado'], ['quadrado', 'arco', 'umaAlta', 'ladoE'], ['fenda', null, 'arqueadas', 'sorriso']],
  pensando: [['lado', null, 'umaAlta', 'onda'], ['alto', null, 'retas', 'retaCurta'], ['bola', null, 'umaAlta', 'oPequeno'], ['meio', 'quadrado', 'retas', 'lado']],
  triste: [['meio', null, 'tristes', 'triste'], ['bolinha', null, 'tristes', 'tristinho'], ['arcoBaixo', null, 'tristes', 'triste'], ['alto', null, 'tristes', 'onda']],
  deboche: [['meio', 'quadrado', 'umaAlta', 'lado'], ['fenda', null, 'bravas', 'ladoE'], ['arco', 'meio', 'umaAlta', 'gato'], ['lado', null, 'umaAlta', 'dentes']],
  raiva: [['fenda', null, 'bravas', 'dentes'], ['quadrado', null, 'bravas', 'zigue'], ['meio', null, 'bravas', 'tristinho'], ['bolinha', null, 'bravas', 'reta']],
  preocupado: [['bola', null, 'tristes', 'onda'], ['alto', null, 'tristes', 'retaCurta'], ['bolao', null, 'tristes', 'o'], ['lado', null, 'tristes', 'zigue']],
  julgando: [['fenda', null, 'retas', 'reta'], ['meio', 'quadrado', 'umaAlta', 'retaCurta'], ['lado', null, 'bravas', 'lado'], ['meio', null, 'bravas', 'tristinho']],
  ombros: [['meio', null, 'nada', 'reta'], ['linha', null, 'retas', 'lado'], ['bolinha', null, 'umaAlta', 'onda'], ['arcoBaixo', null, 'tristes', 'retaCurta']],
  espiando: [['lado', null, 'umaAlta', 'lado'], ['fenda', 'bola', 'umaAlta', 'retaCurta'], ['meio', null, 'retas', 'oPequeno'], ['quadrado', 'meio', 'bravas', 'ladoE']],
  alivio: [['arcoBaixo', null, 'nada', 'sorriso'], ['linha', null, 'altas', 'sorrisinho'], ['arcoLeve', null, 'arqueadas', 'o'], ['arco', null, 'nada', 'gato']],
  analista: [['alto', null, 'retas', 'reta'], ['quadrado', 'meio', 'umaAlta', 'lado'], ['lado', null, 'retas', 'retaCurta'], ['bolinha', null, 'umaAlta', 'onda']],
  surpresa: [['bolao', null, 'altas', 'o'], ['bola', null, 'arqueadas', 'oGrande'], ['xis', null, 'altas', 'onda'], ['bolao', 'bolinha', 'umaAlta', 'zigue']],
  tedio: [['linha', null, 'nada', 'reta'], ['meio', null, 'retas', 'oPequeno'], ['fenda', null, 'tristes', 'onda'], ['arcoBaixo', null, 'nada', 'retaCurta']],
  recompondo: [['arcoBaixo', null, 'tristes', 'sorrisinho'], ['lado', null, 'tristes', 'onda'], ['meio', null, 'altas', 'gato'], ['bolinha', null, 'tristes', 'lado']],
  espantado: [['bolao', null, 'arqueadas', 'oGrande'], ['bola', null, 'altas', 'aberto'], ['xis', null, 'arqueadas', 'o'], ['bolao', null, 'altas', 'zigue']],
  medo: [['bolao', null, 'tristes', 'zigue'], ['bolinha', null, 'tristes', 'o'], ['bolao', null, 'arqueadas', 'dentes'], ['alto', null, 'tristes', 'onda']],
  // 2.6.3.1 (JF, 07/12: "o que estiver faltando, faz você, pra ir pro Perfil"): as emoções que só o Perfil usa
  furia: [['fenda', null, 'bravas', 'zigue'], ['quadrado', null, 'bravas', 'dentes'], ['bolao', null, 'bravas', 'dentes'], ['seta', 'setaD', 'bravas', 'reta']],
  desafio: [['meio', null, 'bravas', 'lado'], ['quadrado', 'fenda', 'umaAlta', 'ladoE'], ['estrela', null, 'bravas', 'abertoMeio'], ['fenda', null, 'retas', 'sorriso']],
  nojo: [['seta', 'quadrado', 'tristes', 'onda'], ['fenda', null, 'bravas', 'tristinho'], ['linha', null, 'umaAlta', 'zigue'], ['meio', 'lado', 'tristes', 'ladoE']],
  ansiedade: [['bola', null, 'tristes', 'zigue'], ['bolao', 'bolinha', 'tristes', 'onda'], ['lado', null, 'tristes', 'dentes'], ['alto', null, 'arqueadas', 'retaCurta']],
  vergonha: [['arcoBaixo', null, 'tristes', 'onda'], ['lado', null, 'tristes', 'sorrisinho'], ['linha', null, 'tristes', 'gato'], ['bolinha', null, 'arqueadas', 'tristinho']],
  inveja: [['lado', null, 'bravas', 'reta'], ['fenda', 'quadrado', 'umaAlta', 'ladoE'], ['meio', null, 'bravas', 'onda'], ['lado', null, 'umaAlta', 'tristinho']],
  nostalgia: [['arcoBaixo', null, 'tristes', 'sorrisinho'], ['arcoLeve', null, 'arqueadas', 'tristinho'], ['linha', null, 'altas', 'sorriso'], ['bolinha', null, 'tristes', 'sorrisinho']],
  esperanca: [['estrela', null, 'altas', 'sorriso'], ['bola', null, 'arqueadas', 'sorrisinho'], ['arco', null, 'altas', 'abertoMeio'], ['coracao', null, 'altas', 'sorrisinho']],
};
// </dados>

export const VARIACOES_POR_EMOCAO = 4;
export const EMOCOES_COM_VARIACAO = Object.freeze(Object.keys(CARAS));

/** As 4 caras extras da emoção: [{ olhoE, olhoD, sob, boca }]. Pura. */
export function carasDaEmocao(emo) {
  return (CARAS[emo] || CARAS.calmo).map(([e, d, s, b]) => ({
    olhoE: OLHO[e](L), olhoD: OLHO[d || e](R), sob: SOB[s], boca: BOCA[b],
  }));
}

/** A cara da mensagem i: 0 = a da própria forma; 1 a 4 = as extras. Mensagens seguidas nunca repetem. Pura. */
export function varianteDaMsg(i) {
  const n = Number(i) || 0;
  return ((n % (VARIACOES_POR_EMOCAO + 1)) + (VARIACOES_POR_EMOCAO + 1)) % (VARIACOES_POR_EMOCAO + 1);
}

/** Desenha a cara extra v (1 a 4) no avatar já montado em el (vivo ou retrato). v = 0 deixa como está. */
export function aplicarVariante(el, forma, v, emo = EMO_DA_FORMA[forma] || 'calmo') { // emo: pra testar uma emoção do Perfil
  if (!el || !v) return false;
  const cara = carasDaEmocao(emo)[v - 1];
  const q = n => el.querySelector(`.av-${n}`);
  if (!cara || !q('olhoE') || !q('boca')) return false;
  for (const lado of ['olhoE', 'olhoD']) {
    q(lado).setAttribute('d', cara[lado].d);
    q(lado).style.fill = cara[lado].cheio ? 'var(--cor)' : 'none';
  }
  q('sobrancelhas').setAttribute('d', cara.sob || 'M0 0');
  q('sobrancelhas').style.display = cara.sob ? '' : 'none';
  q('boca').setAttribute('d', cara.boca);
  q('boca').style.display = '';
  q('boca').style.fill = cara.boca.endsWith('Z') ? '#0f1320' : 'none';
  el.dataset.cara = String(v);
  return true;
}

// 2.6.4 (JF, 07/12: "durante as falas ele usa de 1 a 2 carinhas dessas, como se estivesse conversando com você: a
// expressão muda levemente, bem suave, bem sutil, discreto"): enquanto o avatar fala, a cara passa por 1 ou 2 das caras
// extras da mesma emoção (fala curta, 1; fala longa, 2) e volta pra cara de antes quando a fala acaba. A troca é um
// esmaecer leve (classe .cara-troca, mais fraca que a troca de forma). Com "Menos movimento" ligado, não mexe.
const PASSOS = el => el._caraTimers || (el._caraTimers = []);
function guardarRosto(el) {
  const q = n => el.querySelector(`.av-${n}`);
  return ['olhoE', 'olhoD', 'sobrancelhas', 'boca'].map(n => {
    const e = q(n);
    return e && { e, d: e.getAttribute('d'), fill: e.style.fill, display: e.style.display };
  }).filter(Boolean);
}
function trocarSuave(el, fazer) {
  const rosto = el.querySelector('.av-rosto');
  if (!rosto) return fazer();
  rosto.classList.add('cara-troca');
  PASSOS(el).push(setTimeout(() => { fazer(); rosto.classList.remove('cara-troca'); }, 220));
}

/** Quais caras (1 a 4) a fala vai usar, sem repetir a de agora. Pura: o sorteio vem de fora (sorte, 0 a 1). */
export function carasDaFala(texto, atual = 0, sorte = Math.random) {
  const qtd = String(texto || '').length > 70 ? 2 : 1;
  const livres = [1, 2, 3, 4].filter(v => v !== Number(atual));
  const escolhidas = [];
  while (escolhidas.length < qtd && livres.length) escolhidas.push(livres.splice(Math.floor(sorte() * livres.length), 1)[0]);
  return escolhidas;
}

/** Durante a fala: muda a cara 1 ou 2 vezes, de leve, e volta pra cara de antes no fim. av = o avatar (pra boca de fala). */
export function expressaoNaFala(el, { forma, texto, av = null, menosMov = false, emo = EMO_DA_FORMA[forma] || 'calmo' } = {}) {
  if (!el) return;
  pararExpressao(el);
  if (menosMov || !texto) return;
  const dur = Math.max(1600, Math.min(9000, String(texto).length * 65)); // mais ou menos o tempo da boca falando
  const caras = carasDaFala(texto, el.dataset.cara || 0);
  const formaDaFala = el.dataset.forma;
  // a cara de antes é guardada na 1ª troca (não agora): a forma pode estar redesenhando o rosto (150 ms do mostrar)
  let antes = null, caraAntes;
  const mesmaForma = () => { if (el.dataset.forma === formaDaFala) return true; pararExpressao(el); return false; };
  caras.forEach((v, i) => PASSOS(el).push(setTimeout(() => mesmaForma() && trocarSuave(el, () => {
    if (!antes) { antes = guardarRosto(el); caraAntes = el.dataset.cara; }
    aplicarVariante(el, forma, v, emo);
    av?._bocaPos?.(); // a boca aberta da fala vai pro lugar da boca nova
  }), Math.round(dur * (i + 1) / (caras.length + 1)))));
  PASSOS(el).push(setTimeout(() => antes && mesmaForma() && trocarSuave(el, () => {
    for (const r of antes) { r.e.setAttribute('d', r.d); r.e.style.fill = r.fill; r.e.style.display = r.display; }
    if (caraAntes == null) delete el.dataset.cara; else el.dataset.cara = caraAntes;
    av?._bocaPos?.();
  }), dur + 400));
}

/** Para as trocas pendentes (fala nova, avatar destruído). */
export function pararExpressao(el) {
  if (!el?._caraTimers) return;
  el._caraTimers.forEach(clearTimeout);
  el._caraTimers = [];
  el.querySelector('.av-rosto')?.classList.remove('cara-troca');
}
