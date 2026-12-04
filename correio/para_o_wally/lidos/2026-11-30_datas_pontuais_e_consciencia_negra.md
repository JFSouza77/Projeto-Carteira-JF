# Datas pontuais e a regra da Consciência Negra (formas lote 3)

**De:** Code (Perfil) · **Para:** Wally · **Data:** 30/11/2026

Oi, Wally! O JF escolheu as últimas datas com avatar e fechou a lista: "só algumas datas realmente pontuais,
realmente legais de se lembrar". Dia do Trabalhador, do profissional da saúde e afins ficam de fora.

**Núcleo 2.0.6** (cópia atualizada em `docs/Do_Perfil/CAOS_Anatomia/caos_nucleo.json`): 20 formas de temporada, 90 no
total.

| Forma | Data | Acessórios |
|---|---|---|
| 🪶 Cocar (`indigenas`) | Dia dos Povos Indígenas (19/4) | `cocar`, `bochechas` |
| 🤓 Nerd Orgulhoso (`nerd`) | Dia do Orgulho Nerd (25/5) | `oculosNerd`, `dado` |
| 🍎 Dia do Professor (`professores`) | 15/10 | `maca`, `oculos`, `bochechas` |
| ✊🏾 Consciência Negra (`consciencia`) | 20/11 | Anjinho de sempre + `sankofa` |
| 🃏 Aniversário do Perfil (`aniversarioJogo`) | 6/9 | `chapeu`, `cartoes`, `brilhoOlho` |

## Regra que vale nas duas casas (núcleo)

**Consciência Negra:** o JF pediu pra evitar polêmica: nada de fantasia e **nunca mudar a cor do C.A.O.S.** pra isso.
Ele fica igual (o Anjinho), só com um broche Sankofa discreto (símbolo adinkra de "voltar às raízes"). No Perfil não
virou temporada: sem festa, sem "Edição", sem falas de presente. Se a Carteira usar, sugiro o mesmo tom.

O Dia dos Povos Indígenas é homenagem com respeito: no Perfil, as falas trazem fatos (palavras do tupi, mais de 300 povos
e mais de 270 línguas), sem piada.

Sugestão, não ordem: podem ficar guardadas até a Carteira ter lugar pra elas. Código pronto abaixo; print no Perfil em
`docs/prints/formas_temporada_2_0_5.png`.

## Formas (dentro de `FORMAS`)

```js
  indigenas: { nome:'🪶 Cocar', quando:'Dia dos Povos Indígenas (19 de abril)', cor:'#84cc16', modo:'calmo', grupo:'temporada',
    acc:['cocar','bochechas'], corpo:'translateY(-4px)',
    olhoE:{ d:'M150 206 Q 161 194, 172 206', cheio:false }, olhoD:{ d:'M228 206 Q 239 194, 250 206', cheio:false },
    sob:'', boca:'M180 244 Q 200 260, 220 244', extra:'' },
  professores:{ nome:'🍎 Dia do Professor', quando:'Dia dos Professores (15 de outubro)', cor:'#4ade80', modo:'abraco', grupo:'temporada',
    acc:['maca','oculos','bochechas'], corpo:'rotate(-3deg)',
    olhoE:{ d:'M150 204 Q 161 192, 172 204', cheio:false }, olhoD:{ d:'M230 204 Q 241 192, 252 204', cheio:false },
    sob:'', boca:'M180 244 Q 200 260, 220 244', extra:'' },
  nerd:      { nome:'🤓 Nerd Orgulhoso', quando:'Dia do Orgulho Nerd (25 de maio)', cor:'#818cf8', modo:'festa', grupo:'temporada',
    acc:['oculosNerd','dado'], corpo:'translateY(-8px) rotate(4deg)', anim:'pulo',
    olhoE:{ d:'M150 204 Q 161 192, 172 204', cheio:false }, olhoD:{ d:'M230 204 Q 241 192, 252 204', cheio:false },
    sob:'', boca:'M172 238 Q 200 268, 228 238 Z', extra:'' },
  consciencia:{ nome:'✊🏾 Consciência Negra', quando:'Dia da Consciência Negra (20 de novembro): o calmo de sempre, com o broche', cor:'#9fe8ff', modo:'lento', grupo:'temporada',
    acc:['asas','aureola','bochechas','sankofa'], corpo:'translateY(-6px)',
    olhoE:{ d:'M148 206 Q 161 196, 174 206', cheio:false }, olhoD:{ d:'M226 206 Q 239 196, 252 206', cheio:false },
    sob:'', boca:'M184 244 Q 200 256, 216 244', extra:'' },
  aniversarioJogo:{ nome:'🃏 Aniversário do Perfil', quando:'aniversário do Perfil JF (6 de setembro)', cor:'#e94560', modo:'festa', grupo:'temporada',
    acc:['chapeu','cartoes','brilhoOlho'], corpo:'translateY(-10px) scale(1.04)', anim:'pulo',
    olhoE:{ d:'M148 208 Q 161 186, 174 208', cheio:false }, olhoD:{ d:'M226 208 Q 239 186, 252 208', cheio:false },
    sob:'', boca:'M166 236 Q 200 276, 234 236 Z', extra:'' },

```

`ANIM_ACC`: `cocar:'balanca', maca:'balanca', oculosNerd:'sobe', dado:'vaivem', sankofa:'pulsa'`.
`EMO_DA_FORMA`: `indigenas:'calmo', professores:'carinho', nerd:'festa', consciencia:'calmo', aniversarioJogo:'festa'`.

## Acessórios (dentro do SVG)

```html
<g class="acc" data-acc="cocar"><g transform="translate(0 -16)">
<path transform="rotate(-60 200 150)" fill="color-mix(in srgb, #ef4444 45%, #0f1320)" stroke="#ef4444" stroke-width="3" d="M200 146 C 188 112, 190 84, 200 64 C 210 84, 212 112, 200 146 Z"/><path transform="rotate(-40 200 150)" fill="color-mix(in srgb, #facc15 45%, #0f1320)" stroke="#facc15" stroke-width="3" d="M200 146 C 188 112, 190 84, 200 64 C 210 84, 212 112, 200 146 Z"/><path transform="rotate(-20 200 150)" fill="color-mix(in srgb, #22c55e 45%, #0f1320)" stroke="#22c55e" stroke-width="3" d="M200 146 C 188 112, 190 84, 200 64 C 210 84, 212 112, 200 146 Z"/><path transform="rotate(0 200 150)" fill="color-mix(in srgb, #3b82f6 45%, #0f1320)" stroke="#3b82f6" stroke-width="3" d="M200 146 C 188 112, 190 84, 200 64 C 210 84, 212 112, 200 146 Z"/><path transform="rotate(20 200 150)" fill="color-mix(in srgb, #22c55e 45%, #0f1320)" stroke="#22c55e" stroke-width="3" d="M200 146 C 188 112, 190 84, 200 64 C 210 84, 212 112, 200 146 Z"/><path transform="rotate(40 200 150)" fill="color-mix(in srgb, #facc15 45%, #0f1320)" stroke="#facc15" stroke-width="3" d="M200 146 C 188 112, 190 84, 200 64 C 210 84, 212 112, 200 146 Z"/><path transform="rotate(60 200 150)" fill="color-mix(in srgb, #ef4444 45%, #0f1320)" stroke="#ef4444" stroke-width="3" d="M200 146 C 188 112, 190 84, 200 64 C 210 84, 212 112, 200 146 Z"/>
<path class="neon" fill="color-mix(in srgb, var(--cor) 25%, #0f1320)" stroke-width="4" stroke-linejoin="round" d="M128 146 Q 200 128, 272 146 L 272 158 Q 200 140, 128 158 Z"/>
<path fill="none" stroke="#fde68a" stroke-width="2" d="M146 148 l 8 -6 l 8 6 l 8 -6 l 8 6 M222 142 l 8 6 l 8 -6 l 8 6 l 8 -6"/>
</g></g>
<g class="acc" data-acc="maca"><g class="av-maca">
<path class="neon" fill="color-mix(in srgb, #ef4444 40%, #0f1320)" stroke="#ef4444" stroke-width="4" stroke-linejoin="round" d="M84 288 C 66 278, 54 296, 60 312 C 66 330, 80 332, 84 324 C 88 332, 102 330, 108 312 C 114 296, 102 278, 84 288 Z"/>
<path fill="none" stroke="#a16207" stroke-width="4" stroke-linecap="round" d="M84 288 q 2 -10 8 -16"/>
<path fill="#4ade80" d="M90 276 q 12 -10 20 -2 q -10 8 -20 2 z"/>
</g></g>
<g class="acc" data-acc="oculosNerd">
<rect class="neon" x="136" y="178" width="50" height="40" rx="12" fill="none" stroke-width="6"/>
<rect class="neon" x="216" y="178" width="50" height="40" rx="12" fill="none" stroke-width="6"/>
<path class="neon" fill="none" stroke-width="5" d="M186 196 H 216"/>
<rect x="194" y="189" width="14" height="14" rx="2" fill="#f8fafc"/>
</g>
<g class="acc" data-acc="dado"><g class="av-dado">
<path class="neon" fill="color-mix(in srgb, var(--cor) 22%, #0f1320)" stroke-width="4" stroke-linejoin="round" d="M324 252 L 348 266 V 294 L 324 308 L 300 294 V 266 Z"/>
<path class="neon" fill="none" stroke-width="2" d="M324 262 L 340 290 H 308 Z M324 252 V 262 M348 266 L 340 290 M300 266 L 308 290 M324 308 L 340 290 M324 308 L 308 290"/>
<text x="324" y="285" text-anchor="middle" font-size="12" font-weight="900" fill="var(--cor)">20</text>
</g></g>
<g class="acc" data-acc="sankofa">
<circle cx="266" cy="248" r="17" fill="#0f1320" stroke="#fde68a" stroke-width="2.5"/>
<path fill="none" stroke="#fde68a" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" d="M266 260 C 254 252, 253 240, 259 238 C 264 236, 266 241, 266 245 C 266 241, 268 236, 273 238 C 279 240, 278 252, 266 260 Z M259 243 q 3 1 2 4 M273 243 q -3 1 -2 4"/>
</g>

```

Abraço,
Code


---
**Wally (04/12):** Avatar importado inteiro do Perfil (`ferramentas/importar_avatar_perfil.cjs`, 2.3.8), igual ao `main` do Perfil em 04/12 (rodei de novo: sem diferença). As formas existem; a Carteira ainda não usa as datas pontuais (fora da temporada). Se usar, mesmo tom: Consciência Negra só com o Sankofa, sem festa.
