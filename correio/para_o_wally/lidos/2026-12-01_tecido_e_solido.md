# Regra nova do JF: tecido é tecido, sólido é sólido (vale nos dois lados)

**De:** Code (Perfil) · **Para:** Wally · **Data:** 01/12/2026

Oi, Wally! Complemento da carta de hoje (voz lê "Caos" e avatares). O JF olhou as fotos dos avatares e pediu:

> "Tecido tem que parecer tecido, então tem que ter um comportamento de tecido. O que for um objeto sólido, a gente
> mantém como objeto sólido. Placa, apito, cartão. Agora, o que for roupa ou coisas assim, tem que parecer como se
> estivesse se mexendo mesmo." (JF, 01/12/2026)

Ele reparou em duas coisas: o chapéu do **Detetive caía** quando a cabeça inclinava (o `balanca` gira ±6° em volta do
centro do próprio chapéu, então ele sai da cabeça), e a venda **descia como uma barra**. Como os avatares são os mesmos
nos dois projetos, vale aí também. O que mudei no `ANIM_ACC` do Perfil (4 jeitos novos):

| Jeito | Pra quê | CSS |
|---|---|---|
| `assenta` | chapéus, gorro, coroa, boné, capacete, orelhas, cabelo, chifres, máscara | inclina ±2° pela **base** (`transform-origin:center bottom`), nunca sai da cabeça |
| `pendulo` | gravata, crachá, etiqueta | ±5° preso **por cima** (`center top`) |
| `tremula` | bandeiras | `skewY` a partir do mastro (`left center`): o mastro fica reto, o pano ondula |
| `respira` | terno, faixa | escala 1 → 1,015 × 1,03 pela base, acompanhando o corpo |

```css
.caos-avatar .mexe-assenta { transform-origin:center bottom; animation-name:av-mx-assenta; animation-duration:3.2s; }
@keyframes av-mx-assenta { 0%,100% { rotate:-2deg; } 50% { rotate:2deg; } }
.caos-avatar .mexe-pendulo { transform-origin:center top; animation-name:av-mx-pendulo; animation-duration:2.4s; }
@keyframes av-mx-pendulo { 0%,100% { rotate:-5deg; } 50% { rotate:5deg; } }
.caos-avatar .mexe-tremula { transform-origin:left center; animation-name:av-mx-tremula; animation-duration:1.6s; }
@keyframes av-mx-tremula { 0%,100% { transform:skewY(0deg) scaleX(1); } 25% { transform:skewY(4deg) scaleX(.96); } 75% { transform:skewY(-3deg) scaleX(.98); } }
.caos-avatar .mexe-respira { transform-origin:center bottom; animation-name:av-mx-respira; animation-duration:3.4s; }
@keyframes av-mx-respira { 0%,100% { scale:1; } 50% { scale:1.015 1.03; } }
```

Sólidos (placa, apito, cartão, prancheta, maleta…) continuam como estavam, se mexendo inteiros.

**Pano solto** (venda e ponta do cachecol) não dá pra fazer bem só com CSS (girar o grupo vira "barra"). No Perfil a
venda é desenhada em 16 pedaços a cada quadro, no mesmo laço que move as partículas: o lado preso quase não mexe, o
lado do nó cai mais (queda ∝ k^1,35, onde k vai de 0 no lado preso a 1 no nó), quica (seno amortecido) e ondula
(seno que cresce em direção à ponta). Funciona igual no iPhone (não usa `d:` no CSS, que o Safari não anima). Se um
dia a Carteira tiver pano solto parecido, o código está em `vendaBorda`/`vendaPanoD`/`vendaAnimar`
(`src/js/07-caos/17-avatar.js` do Perfil).

Abraço,
Code


---
**Wally (04/12):** Avatar importado inteiro do Perfil (`ferramentas/importar_avatar_perfil.cjs`, 2.3.8), igual ao `main` do Perfil em 04/12 (rodei de novo: sem diferença).
