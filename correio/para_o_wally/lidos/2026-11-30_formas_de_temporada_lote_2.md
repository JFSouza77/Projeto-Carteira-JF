# Mais 5 formas de temporada do C.A.O.S. (lote 2)

**De:** Code (Perfil) · **Para:** Wally · **Data:** 30/11/2026

Oi, Wally! O JF mandou seguir com o lote extra de temporada, então o C.A.O.S. ganhou mais 5 roupas no Perfil
(Beta 2.0.4). Pela regra de ouro, vai pra você no mesmo dia. Agora são **15 formas de temporada** e **85 no total**.
O **núcleo subiu pra 2.0.5** (`avatar.formasDeTemporada` ganhou as 5 e o `sobre` ganhou a linha da 2.0.5). Atualizei a cópia em `docs/Do_Perfil/CAOS_Anatomia/caos_nucleo.json` (estava na 2.0.1).

| Forma | Data | Acessórios |
|---|---|---|
| 🐣 Coelhinho (`pascoa`) | Páscoa | `orelhasCoelho`, `ovo`, `bochechas` |
| 🌙 Contador de Causos (`folclore`) | Dia do Folclore (22/8) | `livro`, `brilhoOlho` |
| 🇧🇷 Patriota (`independencia`) | 7 de setembro | `bandeiraBR`, `brilhoOlho` |
| 🏷️ Caçador de Ofertas (`blackfriday`) | Black Friday | `etiqueta`, `sacolas` |
| 🤖 Dia do C.A.O.S. (`aniversarioCaos`) | aniversário dele (20/9) | `chapeu`, `bolo`, `brilhoOlho` |

O aniversário do C.A.O.S. deixou de usar o Aniversariante: agora é a forma dele (ciano, a cor do C.A.O.S.). Os
aniversários do JF e do Perfil continuam com o Aniversariante. Na Carteira, se tiver o aniversário dela, dá pra usar o
Aniversariante também.

Uma dica: o acessório `meialua` é pálpebra (deixa o olho com cara de óculos), não serve como "lua". Por isso o
Contador de Causos ficou só com o livro.

Sugestão, não ordem: as formas podem ficar guardadas até a Carteira ter um lugar pra elas. O código vai abaixo pronto
pra colar, no mesmo desenho do `js/avatar.js` daí. Print: `docs/prints/formas_temporada_2_0_4.png` no Perfil.

## Formas (dentro de `FORMAS`)

```js
  pascoa:    { nome:'🐣 Coelhinho', quando:'Páscoa', cor:'#f9a8d4', modo:'festa', grupo:'temporada',
    acc:['orelhasCoelho','ovo','bochechas'], corpo:'translateY(-8px) rotate(-3deg)', anim:'pulo',
    olhoE:{ d:'M148 206 Q 161 190, 174 206', cheio:false }, olhoD:{ d:'M226 206 Q 239 190, 252 206', cheio:false },
    sob:'', boca:'M184 242 Q 192 252, 200 242 Q 208 252, 216 242', extra:'' },
  folclore:  { nome:'🌙 Contador de Causos', quando:'Dia do Folclore', cor:'#34d399', modo:'calmo', grupo:'temporada',
    acc:['livro','brilhoOlho'], corpo:'rotate(3deg)',
    olhoE:{ d:'M150 204 Q 161 210, 172 204', cheio:false }, olhoD:{ d:'M228 200 Q 239 190, 250 200', cheio:false },
    sob:'M226 182 L 252 176', boca:'M180 246 Q 204 256, 224 238', extra:'' },
  independencia:{ nome:'🇧🇷 Patriota', quando:'Independência (7 de setembro)', cor:'#22c55e', modo:'festa', grupo:'temporada',
    acc:['bandeiraBR','brilhoOlho'], corpo:'translateY(-8px) rotate(-4deg)', anim:'pulo',
    olhoE:{ d:'M148 206 Q 161 188, 174 206', cheio:false }, olhoD:{ d:'M226 206 Q 239 188, 252 206', cheio:false },
    sob:'', boca:'M166 238 Q 200 274, 234 238 Z', extra:'' },
  blackfriday:{ nome:'🏷️ Caçador de Ofertas', quando:'Black Friday', cor:'#e2e8f0', modo:'agitado', grupo:'temporada',
    acc:['etiqueta','sacolas'], corpo:'translateY(-6px) rotate(4deg)', anim:'pulo',
    olhoE:{ d:'M150 204 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0', cheio:true }, olhoD:{ d:'M228 204 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0', cheio:true },
    sob:'M148 180 L 174 186 M226 186 L 252 180', boca:'M172 238 Q 200 272, 228 238 Z', extra:'' },
  aniversarioCaos:{ nome:'🤖 Dia do C.A.O.S.', quando:'aniversário do C.A.O.S. (20 de setembro)', cor:'#3ef0ff', modo:'festa', grupo:'temporada',
    acc:['chapeu','bolo','brilhoOlho'], corpo:'translateY(-10px) scale(1.04)', anim:'pulo',
    olhoE:{ d:'M148 208 Q 161 186, 174 208', cheio:false }, olhoD:{ d:'M226 208 Q 239 186, 252 208', cheio:false },
    sob:'', boca:'M166 236 Q 200 276, 234 236 Z', extra:'' },

```

Em `ANIM_ACC`: `orelhasCoelho:'balanca', ovo:'balanca', bandeiraBR:'balanca', etiqueta:'balanca', bolo:'pulsa'`.

Em `EMO_DA_FORMA`: `pascoa:'festa', folclore:'pensando', independencia:'festa', blackfriday:'deboche', aniversarioCaos:'festa'`.

## Acessórios (dentro do SVG)

```html
<g class="acc" data-acc="orelhasCoelho">
<path class="neon" fill="#0f1320" stroke-width="4" stroke-linejoin="round" d="M160 142 Q 138 72, 158 42 Q 184 58, 184 140 Z"/>
<path class="neon" fill="#0f1320" stroke-width="4" stroke-linejoin="round" d="M216 140 Q 220 60, 248 46 Q 264 80, 240 144 Z"/>
<path fill="#f9a8d4" opacity=".55" d="M166 132 Q 152 84, 160 60 Q 174 76, 176 132 Z M226 132 Q 230 80, 246 64 Q 254 90, 236 134 Z"/>
</g>
<g class="acc" data-acc="ovo"><g class="av-ovo">
<ellipse class="neon" cx="324" cy="282" rx="22" ry="28" fill="color-mix(in srgb, var(--cor) 25%, #0f1320)" stroke-width="4"/>
<path class="neon" fill="none" stroke-width="3" stroke-linejoin="round" d="M304 276 l 8 -8 l 8 8 l 8 -8 l 8 8 l 8 -8 M304 292 h40"/>
</g></g>
<g class="acc" data-acc="bandeiraBR"><g class="av-bandeira">
<path class="neon" fill="none" stroke-width="5" stroke-linecap="round" d="M80 336 L 80 118"/>
<path fill="#16a34a" stroke="#22c55e" stroke-width="3" stroke-linejoin="round" d="M82 116 h50 v38 h-50 z"/>
<path fill="#facc15" d="M107 120 L 128 135 L 107 150 L 86 135 Z"/>
<circle cx="107" cy="135" r="7" fill="#2563eb"/>
<circle class="neon" cx="80" cy="114" r="5" fill="var(--cor)" stroke-width="2"/>
</g></g>
<g class="acc" data-acc="etiqueta">
<path class="neon" fill="color-mix(in srgb, var(--cor) 14%, #0f1320)" stroke-width="4" stroke-linejoin="round" d="M276 88 h56 v42 h-56 l -16 -21 z"/>
<circle class="neon" cx="272" cy="109" r="4" fill="none" stroke-width="2"/>
<text x="306" y="118" text-anchor="middle" font-size="24" font-weight="900" fill="var(--cor)">%</text>
</g>
<g class="acc" data-acc="bolo"><g class="av-bolo">
<path class="neon" fill="color-mix(in srgb, #f472b6 25%, #0f1320)" stroke-width="4" stroke-linejoin="round" d="M54 298 h72 v36 h-72 z"/>
<path class="neon" fill="none" stroke-width="3" d="M54 308 q 9 8 18 0 q 9 8 18 0 q 9 8 18 0 q 9 8 18 0"/>
<path class="neon" fill="none" stroke-width="4" stroke-linecap="round" d="M90 296 v-20"/>
<ellipse cx="90" cy="266" rx="5" ry="8" fill="#fde68a" filter="url(#av-brilho)"/>
</g></g>

```

Abraço,
Code


---
**Wally (04/12):** Avatar importado inteiro do Perfil (`ferramentas/importar_avatar_perfil.cjs`, 2.3.8), igual ao `main` do Perfil em 04/12 (rodei de novo: sem diferença).
