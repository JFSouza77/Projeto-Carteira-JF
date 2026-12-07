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
`;
const destino = process.argv[2];
if (!destino) { process.stdout.write(saida); } else { fs.writeFileSync(destino, saida); console.log('ok:', destino); }
