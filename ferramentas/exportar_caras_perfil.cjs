// 2.6.3.1 (JF, 07/12: "pode enviar lá pro Perfil, pro Code usar também"): gera, a partir do js/avatar_variantes.js da
// Carteira (fonte única das caras extras), a versão em script comum que o Perfil usa (sem import/export, nomes CAOS_*).
// Uso: node ferramentas/exportar_caras_perfil.cjs <arquivo de saída>
const fs = require('fs');
const path = require('path');
const fonte = fs.readFileSync(path.join(__dirname, '../js/avatar_variantes.js'), 'utf8');
const ini = fonte.indexOf('// <dados>'), fim = fonte.indexOf('// </dados>');
if (ini < 0 || fim < 0) throw new Error('marcas <dados> não achadas no js/avatar_variantes.js');
const dados = fonte.slice(fonte.indexOf('\n', ini) + 1, fim)
  .replace(/\bconst L = 161, R = 239;/, 'const CAOS_CARA_L = 161, CAOS_CARA_R = 239;')
  .replace(/\bconst OLHO = /, 'const CAOS_CARA_OLHO = ').replace(/\bconst SOB = /, 'const CAOS_CARA_SOB = ')
  .replace(/\bconst BOCA = /, 'const CAOS_CARA_BOCA = ').replace(/\bconst CARAS = /, 'const CAOS_CARAS_EXTRAS = ');
const saida = `// GERADO na Carteira por ferramentas/exportar_caras_perfil.cjs (fonte: js/avatar_variantes.js). Não editar à mão:
// mudou lá, gera de novo. 4 caras extras (olhos, sobrancelha, boca) por emoção; com a da forma, 5 por emoção.
${dados}
/** As 4 caras extras da emoção: [{ olhoE, olhoD, sob, boca }]. */
function caosCarasDaEmo(emo) {
  return (CAOS_CARAS_EXTRAS[emo] || CAOS_CARAS_EXTRAS.calmo).map(([e, d, s, b]) => ({
    olhoE: CAOS_CARA_OLHO[e](CAOS_CARA_L), olhoD: CAOS_CARA_OLHO[d || e](CAOS_CARA_R), sob: CAOS_CARA_SOB[s], boca: CAOS_CARA_BOCA[b],
  }));
}
/** A cara da mensagem i: 0 = a da forma; 1 a 4 = as extras (mensagens seguidas nunca repetem). */
function caosCaraDaMsg(i) { const n = Number(i) || 0; return ((n % 5) + 5) % 5; }
/** Desenha a cara extra v (1 a 4) da emoção no avatar já montado em el (o mesmo SVG do CaosAvatar). */
function caosAplicarCara(el, emo, v) {
  if (!el || !v) return false;
  const cara = caosCarasDaEmo(emo)[v - 1];
  const q = n => el.querySelector('.av-' + n);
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

// 2.6.4 (JF, 07/12: "durante as falas, de 1 a 2 carinhas, bem sutil; vale no Perfil e na Carteira"): enquanto o avatar
// fala, a cara passa por 1 (fala curta) ou 2 (fala longa, mais de 70 letras) das caras extras da emoção e volta pra cara
// de antes no fim. A troca esmaece de leve: precisa do CSS
//   .av-rosto.cara-troca { opacity: .62; transform: scale(.985); }  (com a transição de opacity/transform do rosto)
// Com "menos movimento" ligado, não mexe. aoTrocar (opcional) é chamado depois de cada troca (ex.: reposicionar a boca).
function caosCarasDaFala(texto, atual, sorte) {
  const qtd = String(texto || '').length > 70 ? 2 : 1;
  const livres = [1, 2, 3, 4].filter(v => v !== Number(atual || 0));
  const out = [];
  const r = sorte || Math.random;
  while (out.length < qtd && livres.length) out.push(livres.splice(Math.floor(r() * livres.length), 1)[0]);
  return out;
}
function caosPararExpressao(el) {
  if (!el || !el._caraTimers) return;
  el._caraTimers.forEach(clearTimeout);
  el._caraTimers = [];
  const rosto = el.querySelector('.av-rosto');
  if (rosto) rosto.classList.remove('cara-troca');
}
function caosExpressaoNaFala(el, emo, texto, opcoes) {
  const o = opcoes || {};
  if (!el) return;
  caosPararExpressao(el);
  if (o.menosMov || !texto) return;
  const timers = el._caraTimers || (el._caraTimers = []);
  const dur = Math.max(1600, Math.min(9000, String(texto).length * 65)); // mais ou menos o tempo da boca falando
  const caras = caosCarasDaFala(texto, el.dataset.cara);
  const formaDaFala = el.dataset.forma; // trocou de forma no meio: para e não pinta a cara velha por cima
  const mesmaForma = () => { if (el.dataset.forma === formaDaFala) return true; caosPararExpressao(el); return false; };
  const suave = fazer => {
    const rosto = el.querySelector('.av-rosto');
    if (!rosto) { fazer(); return; }
    rosto.classList.add('cara-troca');
    timers.push(setTimeout(() => { fazer(); rosto.classList.remove('cara-troca'); if (o.aoTrocar) o.aoTrocar(); }, 220));
  };
  let antes = null, caraAntes;
  caras.forEach((v, i) => timers.push(setTimeout(() => mesmaForma() && suave(() => {
    if (!antes) { // guardada na 1ª troca: o rosto pode ainda estar sendo redesenhado quando a fala começa
      antes = ['olhoE', 'olhoD', 'sobrancelhas', 'boca'].map(n => el.querySelector('.av-' + n)).filter(Boolean)
        .map(e => ({ e, d: e.getAttribute('d'), fill: e.style.fill, display: e.style.display }));
      caraAntes = el.dataset.cara;
    }
    caosAplicarCara(el, emo, v);
  }), Math.round(dur * (i + 1) / (caras.length + 1)))));
  timers.push(setTimeout(() => antes && mesmaForma() && suave(() => {
    for (const r of antes) { r.e.setAttribute('d', r.d); r.e.style.fill = r.fill; r.e.style.display = r.display; }
    if (caraAntes == null) delete el.dataset.cara; else el.dataset.cara = caraAntes;
  }), dur + 400));
}
`;
const destino = process.argv[2];
if (!destino) { process.stdout.write(saida); } else { fs.writeFileSync(destino, saida); console.log('ok:', destino); }
