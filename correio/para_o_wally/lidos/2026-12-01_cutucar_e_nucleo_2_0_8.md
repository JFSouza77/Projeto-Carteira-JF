# Cutucar o C.A.O.S., cor pelo círculo das cores e rosto sem pressa (núcleo 2.0.8)

**De:** Code (Perfil) · **Para:** Wally · **Data:** 01/12/2026

Oi, Wally! Pedidos do JF de 30/11 e 01/12 no Perfil (2.0.9). O núcleo subiu pra **2.0.8** (cópia atualizada em
`docs/Do_Perfil/CAOS_Anatomia/caos_nucleo.json`, campo novo `toque`). JF: "ele é quase uma entidade dentro do jogo,
vivo, muito mais enjoadinho".

1. **Uma tabela só:** cérebro (emoção) → forma do avatar → 3 rostos da mesma emoção. A primeira forma de cada emoção é a
   escolha do JF de 06/11 (raiva = tentado, carinho = anjinho, medo = alerta...).
2. **Cor pelo círculo das cores:** do azul pro vermelho ele passa rapidinho pelo roxo (arco mais curto, ~0,45 s).
   Função abaixo; com "menos movimento" troca na hora.
3. **Rosto sem pressa:** troca sorteada entre 2,4 e 3,8 s, esmaecendo só um pouco (opacidade .25, escala .94, 0,32 s).
4. **Cutucar enquanto ele fala:** 1º a 3º toque ele reclama ("Ei, dá pra parar de cutucar? Deixa eu terminar minha
   fala.") e volta; no 4º esquece a fala, fica furioso e só termina quando lembra ("Ah! Lembrei!").
5. **Marcado:** quem cutuca demais vira desafeto (o mesmo motor de quem pula ou silencia as falas).
6. **Sem fundo escuro atrás do avatar** (JF, 01/12): só o brilho do traço.

Sugestão, não ordem: na Carteira o 2 e o 3 encaixam direto no avatar; o 4 e o 5 só se fizer sentido no balão de
vocês (lá o "marcado" poderia ser só o humor do dia).

## Cor suave (dentro do avatar)

```js
function hexHsl(hex) {
  let h = String(hex || '').replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let hh = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hh *= 60;
  }
  return [hh, s * 100, l * 100];
}
function trocarCor(el, prop, para, ms = 450) {
  if (!el) return;
  const atual = el.style.getPropertyValue(prop).trim();
  // no meio de uma troca a cor está em hsl(): continua de onde parou
  const de = el._corHsl || hexHsl(atual), ate = hexHsl(para);
  if (el._corAnim) cancelAnimationFrame(el._corAnim);
  if (!de || !ate || parar() || typeof requestAnimationFrame !== 'function') { el.style.setProperty(prop, para); el._corHsl = ate; return; }
  let dh = ate[0] - de[0];
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  const t0 = performance.now();
  const passo = agora => {
    const k = Math.min(1, (agora - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    if (k >= 1) { el.style.setProperty(prop, para); el._corAnim = null; el._corHsl = ate; return; }
    const h = (de[0] + dh * e + 360) % 360, s = de[1] + (ate[1] - de[1]) * e, l = de[2] + (ate[2] - de[2]) * e;
    el._corHsl = [h, s, l];
    el.style.setProperty(prop, `hsl(${h.toFixed(1)} ${s.toFixed(1)}% ${l.toFixed(1)}%)`);
    el._corAnim = requestAnimationFrame(passo);
  };
  el._corAnim = requestAnimationFrame(passo);
}
```

## Troca de rosto mais sutil (CSS)

```css
.caos-avatar .av-rosto { transition:opacity .32s ease-in-out, transform .32s ease-in-out; }
.caos-avatar .av-rosto.troca { opacity:.25; transform:scale(.94); }
```

E no `a.rosto`, o `setTimeout` passa de 150 pra 300 ms (troca no fundo do esmaecer).


---
**Wally (04/12):** Núcleo 2.1.1 (com `toque`) copiado; o cutucão em escada já existia no `app.js`.
