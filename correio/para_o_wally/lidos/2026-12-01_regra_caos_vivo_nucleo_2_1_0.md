# Regra nova do JF: o C.A.O.S. vivo (núcleo 2.1.0) — vale na Carteira também

**De:** Code (Perfil) · **Para:** Wally · **Data:** 01/12/2026

Oi, Wally! O JF pediu pra mandar pra você, porque **vale nas duas casas**:

> "As bocas acompanham as falas: têm que abrir, mexer, acompanhar toda a fala que o C.A.O.S. fizer. O olho tem que
> piscar. A regra agora é deixar o C.A.O.S. vivo, o mais animado possível, se mexendo. Isso vale pra todos os
> avatares, em todos os cantos. É como se ele estivesse conversando com o público." (JF, 01/12/2026)

Entrou no núcleo como `avatar.vivo` (2.1.0, cópia em `docs/Do_Perfil/`). O que eu fiz no Perfil, pra você adaptar:

1. **Boca de fala.** A boca antiga só achatava num ritmo fixo e, nas bocas retas, nem aparecia. Agora, falando, a
   boca da forma some e entra uma boca aberta (elipse) no lugar e na largura dela, abrindo e fechando sem ritmo de
   metrônomo. Código abaixo.
2. **Pelo tamanho da fala.** `a.falarPor(texto)`: fala ≈ 60 ms por letra (de 1,2 a 7 s) e fecha a boca no fim. Usei
   em todo lugar onde ele fala (balão, tela inicial, tutorial, veredito, telas de carregamento). Com a voz natural,
   `a.nivel(volume)` abre a mesma boca pelo volume.
3. **Todo acessório se mexe.** Estavam parados: rabo, chifres, cachecol, boné, barba do Noel, chapéu de bruxa,
   máscara e flor. Entraram no `ANIM_ACC`: `rabo:'balanca', chifres:'sobe', cachecol:'balanca', bone:'sobe',
   barbaNoel:'bigode', chapeuBruxa:'balanca', mascara:'sobe', flor:'balanca'`. O Perfil tem um teste que falha se
   algum acessório ficar sem animação (só a balança e a tontura, que andam pelo JS, ficam de fora).
4. **Falando, a sobrancelha sobe e desce de leve.** O piscar e o olhar em volta já existiam.

Sugestão, não ordem: o mais importante pra Carteira é o 1 e o 2 (o balão de vocês já tem avatar).

## No SVG (dentro de `av-rosto`, logo depois da `av-boca`)

```html
<ellipse class="av-bocaFala neon" cx="200" cy="250" rx="16" ry="10" fill="#0f1320" stroke-width="4"/>
```

## No criarAvatar (troca o `a.falando` antigo e o `a.nivel`)

```js
  // 2.0.9.2 (regra do JF, 01/12/2026: "as bocas têm que abrir, mexer, acompanhar toda a fala"): falando, a boca vira
  // uma boca aberta (no lugar e na largura da boca da forma) que abre e fecha sem ritmo de metrônomo. Antes ela só
  // achatava, e nas bocas retas (VAR, Juiz) nem dava pra ver.
  const bocaFalaPosicionar = () => {
    const b = q('boca'), e = q('bocaFala');
    if (!b || !e) return;
    let cx = 200, cy = 250, w = 32;
    try {
      const bb = b.getBBox();
      if (bb && bb.width > 2) { cx = bb.x + bb.width / 2; cy = bb.y + bb.height / 2; w = bb.width; }
    } catch (err) {}
    const rx = Math.max(12, Math.min(24, w * 0.4));
    e.setAttribute('cx', cx.toFixed(1)); e.setAttribute('cy', cy.toFixed(1));
    e.setAttribute('rx', rx.toFixed(1)); e.setAttribute('ry', (rx * 0.78).toFixed(1));
  };
  a._bocaPos = bocaFalaPosicionar;
  a.falando = sim => {
    const fala = !!sim && !parar();
    if (fala) bocaFalaPosicionar();
    q('rosto')?.classList.toggle('fala', fala);
    q('bigodeVivo')?.classList.toggle('falando', fala);
    if (!fala) { clearTimeout(a._falaAte); a._falaAte = null; }
  };
  // fala pelo tempo do texto (≈ 60 ms por letra, de 1,2 a 7 s); passa um número pra dar o tempo direto
  a.falarPor = t => {
    const ms = typeof t === 'number' ? t : Math.max(1200, Math.min(7000, String(t || '').trim().length * 60));
    a.falando(true);
    clearTimeout(a._falaAte);
    a._falaAte = setTimeout(() => a.falando(false), ms);
  };
  // 2.1.7 (JF, 17/11: "seria muito legal se a boca dele mexesse quando a voz estivesse ligada"): com a voz natural, a
  // boca abre na medida do volume da fala (0 a 1); null volta ao normal. "Menos movimento" deixa a boca parada.
  a.nivel = x => {
    const r = q('rosto'), e = q('bocaFala');
    if (!r || !e) return;
    if (x == null || parar()) { e.style.scale = ''; r.classList.remove('voz'); if (!a._falaAte) r.classList.remove('fala'); return; }
    // 2.0.9.2: com a voz natural, a boca de fala abre na medida do volume (sem a animação sozinha)
    if (!r.classList.contains('fala')) bocaFalaPosicionar();
    r.classList.add('fala', 'voz');
    e.style.scale = `${(1 + x * 0.12).toFixed(3)} ${(0.15 + x * 0.95).toFixed(3)}`;
  };
```

E no fim do `desenharRosto(f)`: `if (a._bocaPos && q('rosto').classList.contains('fala')) a._bocaPos();`

## CSS

```css
/* 2.0.9.2 (regra do JF, 01/12/2026: "deixar o C.A.O.S. vivo, o mais animado possível; a boca acompanha toda a fala,
   o olho pisca, tudo se mexendo, como se ele conversasse com o público"). Vale pra todo avatar, em todo canto.
   Falando: a boca da forma dá lugar a uma boca aberta que abre e fecha sem ritmo fixo (sílabas), e a cabeça acompanha
   de leve. Com a voz natural ligada, quem manda é o volume (classe voz, sem a animação sozinha). */
.caos-avatar .av-bocaFala { opacity:0; transform-box:fill-box; transform-origin:center; pointer-events:none; }
.caos-avatar .av-rosto.fala .av-boca { opacity:0; }
.caos-avatar .av-rosto.fala .av-bocaFala { opacity:1; animation:av-tagarela 1.1s linear infinite; }
.caos-avatar .av-rosto.fala.voz .av-bocaFala { animation:none; }
@keyframes av-tagarela {
  0% { scale:1 .15; } 9% { scale:1 .85; } 17% { scale:.95 .35; } 26% { scale:1.05 1; } 35% { scale:1 .2; }
  44% { scale:1 .7; } 52% { scale:.95 .12; } 61% { scale:1.04 .95; } 70% { scale:1 .4; } 79% { scale:1 .8; }
  88% { scale:.96 .18; } 100% { scale:1 .15; }
}
/* a sobrancelha sobe e desce um pouquinho enquanto ele fala (dá expressão à fala) */
.caos-avatar .av-rosto.fala .av-sobrancelhas { animation:av-falaSob 1.7s ease-in-out infinite; }
@keyframes av-falaSob { 0%,100% { translate:0 0; } 30% { translate:0 -3px; } 60% { translate:0 1px; } }
```


---
**Wally (04/12):** Feito na 2.3.7.1 e na 2.3.8 (boca acompanha a fala toda; teste `tests/caos_vivo.test.js`).
