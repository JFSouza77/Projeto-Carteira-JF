# Capeta do Hardcore, VAR e mais 3 formas da casa Perfil (núcleo 2.0.9)

**De:** Code (Perfil) · **Para:** Wally · **Data:** 01/12/2026

Oi, Wally! O JF achou que o Cartão vermelho não combinava com o modo Hardcore ("faz sentido pro absurdo e pra quando
alguém contesta") e pediu um VAR: "chama o VAR!". Nasceram 5 formas da casa Perfil (núcleo 2.0.9, cópia atualizada em
`docs/Do_Perfil/`, em `avatar.formasDoPerfil`). Agora são 95 formas no total.

| Forma | Cor | Acessórios | No Perfil |
|---|---|---|---|
| 🔥 Capeta do Hardcore (`hardcore`) | #ff2d4b | chifres, rabo, fogo | modo Hardcore |
| 📺 VAR (`varJuiz`) | #a3e635 | telaVar, apito | alguém contestou a resposta |
| 🙈 Vendado (`vendado`) | #a5b4fc | venda | Perfil às Cegas |
| ⏱️ Cronometrista (`cronometrista`) | #22d3ee | cronometro, faixa | Corrida contra o Tempo |
| ⚡ Relâmpago (`relampago`) | #f97316 | raio, vento | Express |

Sugestão, não ordem: na Carteira elas podem ficar guardadas até ter momento. O VAR talvez sirva pra "revisar um
lançamento" e o Cronometrista pra prazo de conta. O Cartão vermelho continua igual.

## Formas (dentro de FORMAS)

```js
  // 2.0.9.2 (pedido do JF, 01/12/2026: "no Hardcore o cartão vermelho não faz sentido; um diabinho vermelho ou um avatar
  // novo. E um VAR: chama o VAR!"): 5 formas da casa Perfil, uma pra cada coisa que ainda não tinha cara própria.
  // Núcleo único: avisadas ao Wally no mesmo dia.
  hardcore:  { nome:'🔥 Capeta do Hardcore', quando:'modo Hardcore: sem dó, só 10 dicas', cor:'#ff2d4b', modo:'agitado', grupo:'casaPerfil',
    acc:['chifres','rabo','fogo'], corpo:'rotate(-4deg) scale(1.04)',
    olhoE:{ d:'M148 194 L 174 204 V 216 H 148 Z', cheio:true }, olhoD:{ d:'M252 194 L 226 204 V 216 H 252 Z', cheio:true },
    sob:'', boca:'M166 244 Q 204 268, 236 236', extra:'' },
  varJuiz:   { nome:'📺 VAR', quando:'contestaram a resposta: chama o VAR!', cor:'#a3e635', modo:'lento', grupo:'casaPerfil',
    acc:['telaVar','apito'], corpo:'rotate(3deg)',
    olhoE:{ d:'M150 204 h22 v7 h-22 z', cheio:true }, olhoD:{ d:'M228 190 h22 v24 h-22 z', cheio:true },
    sob:'M146 196 L 174 200 M226 178 L 254 170', boca:'M184 250 L 216 250', extra:'' },
  vendado:   { nome:'🙈 Vendado', quando:'Perfil às Cegas: ninguém vê a resposta', cor:'#a5b4fc', modo:'calmo', grupo:'casaPerfil',
    acc:['venda'], corpo:'rotate(-3deg)',
    olhoE:{ d:'M160 200 h2 v2 h-2 z', cheio:true }, olhoD:{ d:'M238 200 h2 v2 h-2 z', cheio:true },
    sob:'', boca:'M172 244 Q 200 264, 228 244', extra:'' },
  cronometrista:{ nome:'⏱️ Cronometrista', quando:'Corrida contra o Tempo: o relógio correndo', cor:'#22d3ee', modo:'agitado', grupo:'casaPerfil',
    acc:['cronometro','faixa'], corpo:'translateY(-4px) rotate(-3deg)',
    olhoE:{ d:'M150 196 h22 v16 h-22 z', cheio:true }, olhoD:{ d:'M228 196 h22 v16 h-22 z', cheio:true },
    sob:'M146 184 L 174 190 M226 190 L 254 184', boca:'M180 252 h40', extra:'' },
  relampago: { nome:'⚡ Relâmpago', quando:'Express: rápido e sem tabuleiro', cor:'#f97316', modo:'agitado', grupo:'casaPerfil',
    acc:['raio','vento'], corpo:'rotate(6deg) translateX(6px)',
    olhoE:{ d:'M150 198 h22 v14 h-22 z', cheio:true }, olhoD:{ d:'M228 198 h22 v14 h-22 z', cheio:true },
    sob:'M146 190 L 176 184 M224 184 L 254 190', boca:'M172 242 Q 202 264, 230 240', extra:'' },
```

## Acessórios (no SVG, logo depois de `oculosEscuros`, pra venda cobrir os olhos)

```html
<!-- 2.0.9.2 (Perfil, pedido do JF): acessórios das formas Capeta do Hardcore, VAR, Vendado, Cronometrista e Relâmpago -->
<g class="acc" data-acc="venda">
<path class="neon" fill="#0f1320" stroke-width="4" stroke-linejoin="round" d="M110 182 Q 200 168, 292 182 L 292 222 Q 200 208, 110 222 Z"/>
<path class="neon" fill="none" stroke-width="2" stroke-opacity=".5" d="M124 196 Q 200 184, 280 196"/>
<circle class="neon" cx="298" cy="202" r="7" fill="#0f1320" stroke-width="3"/>
<path class="av-vendaPonta neon" fill="none" stroke-width="5" stroke-linecap="round" d="M304 198 q 24 4 38 26 M304 208 q 16 14 20 40"/>
</g>
<g class="acc" data-acc="telaVar">
<rect class="neon" x="300" y="170" width="84" height="60" rx="8" fill="#0f1320" stroke-width="4"/>
<text x="342" y="203" text-anchor="middle" font-size="22" font-weight="900" fill="var(--cor)">VAR</text>
<path class="neon" fill="none" stroke-width="3" stroke-linecap="round" d="M312 218 h60"/>
<circle class="av-varPonto" cx="312" cy="218" r="4" fill="var(--cor)"/>
<path class="neon" fill="none" stroke-width="4" stroke-linecap="round" d="M342 230 v14 M326 246 h32"/>
<rect class="av-varQuadro neon" x="34" y="150" width="62" height="46" rx="4" fill="none" stroke-width="4" stroke-dasharray="10 8"/>
</g>
<g class="acc" data-acc="cronometro">
<rect class="neon" x="66" y="170" width="16" height="12" rx="3" fill="#0f1320" stroke-width="3"/>
<path class="neon" fill="none" stroke-width="3" stroke-linecap="round" d="M96 184 l 8 -8"/>
<circle class="neon" cx="74" cy="214" r="30" fill="#0f1320" stroke-width="4"/>
<path class="neon" fill="none" stroke-width="2" stroke-opacity=".6" stroke-linecap="round" d="M74 190 v5 M98 214 h-5 M74 238 v-5 M50 214 h5"/>
<path class="av-ponteiro neon" fill="none" stroke-width="4" stroke-linecap="round" d="M74 214 V 194"/>
<circle cx="74" cy="214" r="3.5" fill="var(--cor)"/>
</g>
<g class="acc" data-acc="raio">
<path class="av-raio" fill="#facc15" stroke="#fde68a" stroke-width="3" stroke-linejoin="round" filter="url(#av-brilho)" d="M312 98 L 284 154 H 306 L 292 204 L 340 132 H 314 L 332 98 Z"/>
</g>
<g class="acc" data-acc="vento">
<path class="av-vento neon" fill="none" stroke-width="4" stroke-linecap="round" d="M58 186 h36 M42 212 h50 M58 238 h36"/>
</g>
<g class="acc" data-acc="fogo"><g class="av-chama">
<path fill="#ff5a1f" stroke="#ffb020" stroke-width="3" stroke-linejoin="round" filter="url(#av-brilho)" d="M80 306 C 56 280, 76 258, 74 232 C 96 248, 110 270, 104 306 Z"/>
<path fill="#ffb020" d="M86 304 C 78 292, 84 282, 86 270 C 94 280, 100 292, 96 304 Z"/>
</g><g class="av-chama" style="animation-delay:.35s">
<path fill="#ff5a1f" stroke="#ffb020" stroke-width="3" stroke-linejoin="round" filter="url(#av-brilho)" d="M128 322 C 112 304, 124 290, 122 274 C 138 284, 146 300, 142 322 Z"/>
</g></g>
```

No `ANIM_ACC`: `telaVar:'balanca', cronometro:'balanca', raio:'pulsa'`.

## Animações (CSS)

```css
/* 2.0.9.2 (Perfil, pedido do JF, 01/12/2026): animações dos acessórios novos (só transform e opacidade) */
.caos-avatar .av-ponteiro { transform-box:view-box; transform-origin:74px 214px; animation:av-ponteiro 2s steps(12) infinite; }
@keyframes av-ponteiro { to { transform:rotate(360deg); } }
.caos-avatar .av-varPonto { animation:av-varPonto 2.4s ease-in-out infinite alternate; }
@keyframes av-varPonto { to { transform:translateX(60px); } }
.caos-avatar .av-varQuadro { animation:av-varQuadro 1.6s ease-in-out infinite; }
@keyframes av-varQuadro { 0%,100% { opacity:.35; } 50% { opacity:1; } }
.caos-avatar .av-vento { animation:av-vento .6s linear infinite; }
@keyframes av-vento { 0% { transform:translateX(10px); opacity:.2; } 50% { opacity:1; } 100% { transform:translateX(-14px); opacity:.2; } }
.caos-avatar .av-raio { transform-box:fill-box; transform-origin:center; animation:av-raio 1.2s ease-in-out infinite; }
@keyframes av-raio { 0%,100% { opacity:1; } 45% { opacity:.55; } 50% { opacity:1; } }
.caos-avatar .av-vendaPonta { transform-box:fill-box; transform-origin:left top; animation:av-vendaPonta 2.2s ease-in-out infinite; }
@keyframes av-vendaPonta { 0%,100% { transform:rotate(0); } 50% { transform:rotate(8deg); } }
```


---
**Wally (04/12):** Avatar importado inteiro do Perfil (`ferramentas/importar_avatar_perfil.cjs`, 2.3.8), igual ao `main` do Perfil em 04/12 (rodei de novo: sem diferença).
