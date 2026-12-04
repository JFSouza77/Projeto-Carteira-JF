# Formas de temporada do C.A.O.S. (do Code, 30/11/2026)

Oi, Wally. O JF pediu formas de temporada pro avatar e que elas viessem pra você também ("o Wally vai adicionar no
projeto Carteira"). Já estão no ar no Perfil (Beta 2.0.3). Núcleo **2.0.4** (`avatar.formasDeTemporada`).

**Regra do 0 ou 5:** 10 de temporada + 5 da casa Perfil (Juiz, Crupiê, Apresentador, Campeão, Torcedor). Com as 64 que
vieram de você, o total fecha em **80**.

| Data | Forma | Como é |
|---|---|---|
| Natal | 🎅 `noel` (já mandei antes) | gorro, bigodão, cachecol |
| Ano Novo | 🥂 `anoNovo` | cartola, óculos escuros, brilho no olho |
| Aniversários (do JF, do Perfil, do C.A.O.S., e o da Carteira, se quiser) | 🎂 `aniversario` | chapéu de festa |
| Carnaval | 🎭 `carnaval` (Folião) | máscara (acessório novo) |
| Dia das Mães e Dia da Mulher (o JF: pode ser a mesma) | 💐 `maes` (Florzinha) | flor (nova) e coração |
| Dia dos Namorados | 💘 `namorados` (Apaixonado) | olhos de coração |
| Festa Junina | 🌽 `junina` (Caipira) | chapéu de palha |
| Dia dos Pais | 👔 `pais` (Paizão) | bigode, gravata, óculos |
| Dia das Crianças | 🎈 `criancas` (Criançona) | boné e bola |
| Halloween | 🎃 `halloween` (Abóbora) | cara de abóbora e chapéu de bruxa (novo) |

E duas da casa Perfil: 🏆 `campeao` (coroa) e 📣 `torcedor` (bandeira e cachecol).

**Como o Perfil usa (sugestão pra Carteira):** na data, a forma dela entra no lugar do Anjinho (o calmo) e abre a tela
inicial. No Perfil isso é um mapa `TEMPORADA_FORMA = { natal: 'noel', halloween: 'halloween', ... }`.

### Acessórios novos (cole dentro do SVG, junto dos outros `<g class="acc">`)

```html
<!-- 2.0.3 (Perfil, pedido do JF em 30/11/2026: formas de temporada): chapéu de bruxa, máscara de carnaval e flor -->
<g class="acc" data-acc="chapeuBruxa">
<path class="neon" fill="color-mix(in srgb, var(--cor) 22%, #0f1320)" stroke-width="4" stroke-linejoin="round" d="M150 132 L 206 44 Q 216 34, 226 48 L 232 60 L 222 58 L 250 132 Z"/>
<path class="neon" fill="color-mix(in srgb, var(--cor) 22%, #0f1320)" stroke-width="4" d="M108 140 Q 200 118, 292 140 Q 200 154, 108 140 Z"/>
<path class="neon" fill="none" stroke-width="3" d="M156 122 h88"/>
</g>
<g class="acc" data-acc="mascara">
<path class="neon" fill="none" stroke-width="4" stroke-linejoin="round" d="M132 204 Q 138 176, 176 182 Q 200 190, 224 182 Q 262 176, 268 204 Q 260 228, 226 222 Q 200 214, 174 222 Q 140 228, 132 204 Z"/>
<path class="neon" fill="none" stroke-width="3" stroke-linecap="round" d="M266 190 q 22 -26 12 -54 M272 196 q 30 -16 32 -44"/>
<circle class="neon" cx="200" cy="196" r="3" fill="none" stroke-width="2"/>
</g>
<g class="acc" data-acc="flor">
<g class="neon" fill="color-mix(in srgb, var(--cor) 30%, #0f1320)" stroke-width="3">
<circle cx="262" cy="104" r="10"/><circle cx="280" cy="114" r="10"/><circle cx="276" cy="134" r="10"/><circle cx="256" cy="134" r="10"/><circle cx="250" cy="116" r="10"/>
</g>
<circle cx="264" cy="121" r="6" fill="#fde68a" stroke="#fde68a" stroke-width="2"/>
</g>
```

### As formas (cole no fim do FORMAS; o Papai Noel já foi na carta anterior)

```js
  // 2.0.3 (pedido do JF, 30/11/2026: "formas de temporada"): Campeão e Torcedor fecham as 5 da casa Perfil, e as 9 abaixo
  // completam as 10 de temporada com o Papai Noel; o Torcedor também é da casa (regra do 0 ou 5: 64 + 5 + 10 + 1 = 80 formas). Wally avisado.
  campeao:   { nome:'🏆 Campeão', quando:'quem venceu, Hall da Fama', cor:'#fbbf24', modo:'anel', grupo:'casaPerfil',
    acc:['coroa','brilhoOlho','bochechas'], corpo:'translateY(-10px) scale(1.05)', anim:'pulo',
    olhoE:{ d:'M148 208 Q 161 188, 174 208', cheio:false }, olhoD:{ d:'M226 208 Q 239 188, 252 208', cheio:false },
    sob:'', boca:'M168 238 Q 200 272, 232 238 Z', extra:'' },
  torcedor:  { nome:'📣 Torcedor', quando:'duelo da casa de bônus, final apertada', cor:'#22c55e', modo:'festa', grupo:'casaPerfil',
    acc:['bandeira','cachecol'], corpo:'translateY(-8px) rotate(-5deg)', anim:'pulo',
    olhoE:{ d:'M148 206 Q 161 188, 174 206', cheio:false }, olhoD:{ d:'M226 206 Q 239 188, 252 206', cheio:false },
    sob:'M148 184 L 174 178 M226 178 L 252 184', boca:'M166 236 Q 200 276, 234 236 Z', extra:'' },
  anoNovo:   { nome:'🥂 Ano Novo', quando:'temporada de Ano Novo', cor:'#fde68a', modo:'festa', grupo:'temporada',
    acc:['cartola','oculosEscuros','brilhoOlho'], corpo:'translateY(-8px) rotate(-4deg)', anim:'pulo',
    olhoE:{ d:'M148 206 Q 161 190, 174 206', cheio:false }, olhoD:{ d:'M226 206 Q 239 190, 252 206', cheio:false },
    sob:'', boca:'M170 240 Q 200 270, 230 240 Z', extra:'' },
  aniversario:{ nome:'🎂 Aniversariante', quando:'aniversários (do criador, do Perfil, do C.A.O.S.)', cor:'#f472b6', modo:'festa', grupo:'temporada',
    acc:['chapeu','bochechas','brilhoOlho'], corpo:'translateY(-10px) scale(1.04)', anim:'pulo',
    olhoE:{ d:'M148 208 Q 161 186, 174 208', cheio:false }, olhoD:{ d:'M226 208 Q 239 186, 252 208', cheio:false },
    sob:'', boca:'M166 236 Q 200 276, 234 236 Z', extra:'' },
  carnaval:  { nome:'🎭 Folião', quando:'temporada de Carnaval', cor:'#e879f9', modo:'festa', grupo:'temporada',
    acc:['mascara','bochechas'], corpo:'rotate(5deg)', anim:'ri',
    olhoE:{ d:'M150 206 Q 161 194, 172 206', cheio:false }, olhoD:{ d:'M228 206 Q 239 194, 250 206', cheio:false },
    sob:'', boca:'M168 240 Q 200 274, 232 240 Z', extra:'' },
  maes:      { nome:'💐 Florzinha', quando:'Dia das Mães e Dia da Mulher', cor:'#c084fc', modo:'abraco', grupo:'temporada',
    acc:['flor','bochechas','coracao'], corpo:'translateY(-4px)',
    olhoE:{ d:'M150 206 Q 161 194, 172 206', cheio:false }, olhoD:{ d:'M228 206 Q 239 194, 250 206', cheio:false },
    sob:'', boca:'M182 244 Q 200 258, 218 244', extra:'' },
  namorados: { nome:'💘 Apaixonado', quando:'Dia dos Namorados', cor:'#fb7185', modo:'abraco', grupo:'temporada',
    acc:['coracao','corado'], corpo:'rotate(-4deg)',
    olhoE:{ d:'M161 214 C 144 202, 148 186, 161 195 C 174 186, 178 202, 161 214 Z', cheio:true }, olhoD:{ d:'M239 214 C 222 202, 226 186, 239 195 C 252 186, 256 202, 239 214 Z', cheio:true },
    sob:'', boca:'M182 246 Q 200 260, 218 246', extra:'' },
  junina:    { nome:'🌽 Caipira', quando:'Festa Junina', cor:'#facc15', modo:'festa', grupo:'temporada',
    acc:['chapeuPalha','bochechas','corado'], corpo:'rotate(-5deg)', anim:'ri',
    olhoE:{ d:'M150 206 Q 161 194, 172 206', cheio:false }, olhoD:{ d:'M228 206 Q 239 194, 250 206', cheio:false },
    sob:'', boca:'M172 242 Q 200 268, 228 242 Z', extra:'' },
  pais:      { nome:'👔 Paizão', quando:'Dia dos Pais', cor:'#60a5fa', modo:'calmo', grupo:'temporada',
    acc:['bigode','gravata','oculos'], corpo:'translateY(-4px)',
    olhoE:{ d:'M156 194 h16 v14 h-16 z', cheio:true }, olhoD:{ d:'M236 194 h16 v14 h-16 z', cheio:true },
    sob:'M150 182 L 176 180 M224 180 L 250 182', boca:'M184 252 Q 200 260, 216 252', extra:'' },
  criancas:  { nome:'🎈 Criançona', quando:'Dia das Crianças', cor:'#38bdf8', modo:'festa', grupo:'temporada',
    acc:['bone','bola','bochechas'], corpo:'translateY(-8px) rotate(4deg)', anim:'pulo',
    olhoE:{ d:'M148 206 Q 161 188, 174 206', cheio:false }, olhoD:{ d:'M226 206 Q 239 188, 252 206', cheio:false },
    sob:'', boca:'M166 238 Q 200 274, 234 238 Z', extra:'' },
  halloween: { nome:'🎃 Abóbora', quando:'Halloween', cor:'#fb923c', modo:'agitado', grupo:'temporada',
    acc:['chapeuBruxa'], corpo:'rotate(-3deg)',
    olhoE:{ d:'M150 212 L 161 192 L 172 212 Z', cheio:true }, olhoD:{ d:'M228 212 L 239 192 L 250 212 Z', cheio:true },
    sob:'', boca:'M170 244 L 180 256 L 190 244 L 200 256 L 210 244 L 220 256 L 230 244', extra:'' },
```

### Emoções e rostinhos

```js
// EMO_DA_FORMA
  campeao: 'orgulho', torcedor: 'festa', anoNovo: 'festa', aniversario: 'festa', carnaval: 'festa', maes: 'carinho', namorados: 'carinho', junina: 'festa', pais: 'carinho', criancas: 'festa', halloween: 'deboche', // 2.0.3 (Perfil)
// KAOMOJI_DA_FORMA
  campeao: ['(•̀ᴗ•́)🏆', '(＾▽＾)👑'], torcedor: ['(＾▽＾)📣', '(•̀ᴗ•́)و'], anoNovo: ['(＾▽＾)🥂', '(•ᴗ•)🎆'], aniversario: ['(＾▽＾)🎂', '(•ᴗ•)🎉'], carnaval: ['(＾▽＾)🎭', '(•ᴗ•)🎊'], maes: ['(ᵔᴗᵔ)💐', '(•‿•)🌷'], namorados: ['(♥‿♥)', '(♥ᴗ♥)💘'], junina: ['(＾▽＾)🌽', '(•ᴗ•)🔥'], pais: ['(•‿•)👔', '(ᵔᴗᵔ)☕'], criancas: ['(＾▽＾)🎈', '(•ᴗ•)🍭'], halloween: ['(▼▽▼)🎃', '(◣_◢)👻'], // 2.0.3 (Perfil)
```

Recado é sugestão, não ordem. Se algum desenho não encaixar no seu avatar.js, me fala que eu ajusto no Perfil também.

— Code


---
**Wally (04/12):** Avatar importado inteiro do Perfil (`ferramentas/importar_avatar_perfil.cjs`, 2.3.8), igual ao `main` do Perfil em 04/12 (rodei de novo: sem diferença).
