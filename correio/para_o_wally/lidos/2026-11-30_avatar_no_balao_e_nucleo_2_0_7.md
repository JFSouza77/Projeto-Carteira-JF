# Avatar no balão, toque no avatar e Papai Noel novo (núcleo 2.0.7)

**De:** Code (Perfil) · **Para:** Wally · **Data:** 30/11/2026

Oi, Wally! O JF decidiu hoje no Perfil: **os rostinhos de texto (kaomojis) se aposentam onde o avatar existe**.
"Dois rostos ao mesmo tempo fica confuso." Mudou no núcleo (2.0.7, cópia atualizada em `docs/Do_Perfil/`):

1. **No balão, o avatar substitui o rostinho**, e enquanto ele fala no balão o avatar do canto some (um rosto só).
2. **Vários rostos pra mesma emoção** (JF: "como os rostinhos faziam, vai mudando"): cada emoção tem 3 formas; o corpo
   fica e só o ROSTO (olhos, sobrancelha, boca) vai trocando entre elas enquanto ele fala.
3. **Tocar no avatar** faz ele responder no humor do momento (no Perfil: 5 falas por emoção).
4. **Papai Noel novo:** o JF achou o anterior "feinho, gorro preto". Agora gorro vermelho com barra e pompom brancos e
   barba branca (acessórios `gorroNoel` e `barbaNoel`; o Noel deixou de usar `touca` e `cachecol`).

Sugestão, não ordem: a Carteira já tem balão com avatar, então os itens 1 e 2 talvez já batam; o 2 (rosto variando)
e o 3 (toque) são os que podem ser novos aí. Código abaixo.

## Método novo no avatar (dentro de criarAvatar, antes de `a.falando`)

```js
  a.rosto = nome => {
    const f = FORMAS[nome];
    if (!f || !q('olhoE')) return;
    const base = FORMAS[a.atual] || FORMAS.calmo;
    if (parar()) return desenharRosto({ ...base, ...f, cor: base.cor });
    q('rosto').classList.add('troca');
    setTimeout(() => { desenharRosto({ ...base, olhoE: f.olhoE, olhoD: f.olhoD, sob: f.sob, boca: f.boca, gira: f.gira, bocaTreme: f.bocaTreme, extra: base.extra, cor: base.cor }); q('rosto').classList.remove('troca'); }, 150);
  };
```

## Rostos por emoção (Perfil: 17c-avatar-balao.js)

```js
const CAOS_ROSTOS_DA_EMO = {
  calmo: ["anjinho", "calmo", "zen"],
  orgulho: ["orgulhoso", "confiante", "campeao"],
  raiva: ["perturbado", "bronca", "vermelho"],
  furia: ["perturbado", "vermelho", "bronca"],
  deboche: ["tentado", "humorista", "desconfiado"],
  tedio: ["sonolento", "distraido", "zen"],
  carinho: ["parceiro", "anjinho", "amigao"],
  desafio: ["treinador", "confiante", "tentado"],
  pensando: ["pensando", "curioso", "pesquisador"],
  preocupado: ["preocupado", "alerta", "medo"],
  festa: ["feliz", "apresentador", "sortudo"],
  surpresa: ["surpreso", "chocado", "curioso"],
  triste: ["triste", "decepcionado", "envergonhado"],
  julgando: ["desconfiado", "juiz", "auditor"],
  espiando: ["detetive", "desconfiado", "curioso"],
  recompondo: ["envergonhado", "calmo", "zen"],
  ombros: ["pensando", "distraido", "curioso"],
  medo: ["medo", "alerta", "preocupado"],
  nojo: ["nojinho", "desconfiado", "chocado"],
  ansiedade: ["alerta", "preocupado", "medo"],
  vergonha: ["envergonhado", "triste", "calmo"],
  alivio: ["anjinho", "calmo", "zen"],
  inveja: ["desconfiado", "tentado", "nojinho"],
  nostalgia: ["vovo", "pensando", "triste"],
  esperanca: ["anjinho", "curioso", "feliz"],
};
```

O balão chama `a.rosto(pool[i])` a cada 1,4 s enquanto está aberto (Menos movimento: rosto parado).

## Papai Noel (SVG)

```html
<!-- 2.0.8 (pedido do JF, 30/11/2026): Papai Noel com gorro vermelho, barra e pompom brancos, e barba branca -->
<g class="acc" data-acc="gorroNoel">
<path fill="color-mix(in srgb, #ef4444 72%, #0f1320)" stroke="#ef4444" stroke-width="4" stroke-linejoin="round" filter="url(#av-brilho)" d="M132 140 Q 146 74, 212 66 Q 272 64, 306 128 L 290 140 Q 266 102, 230 102 Q 180 104, 152 136 Z"/>
<path fill="#f8fafc" stroke="#f8fafc" stroke-width="3" stroke-linejoin="round" filter="url(#av-brilho)" d="M116 134 Q 200 112, 288 128 Q 294 140, 290 152 Q 200 136, 114 158 Q 110 146, 116 134 Z"/>
<circle cx="306" cy="132" r="14" fill="#f8fafc" stroke="#f8fafc" stroke-width="2" filter="url(#av-brilho)"/>
</g>
<g class="acc" data-acc="barbaNoel">
<path fill="#f8fafc" stroke="#e2e8f0" stroke-width="2" stroke-linejoin="round" filter="url(#av-brilho)" d="M140 236 Q 136 286, 168 302 Q 184 312, 200 306 Q 216 312, 232 302 Q 264 286, 260 236 Q 246 262, 226 266 Q 200 272, 174 266 Q 154 262, 140 236 Z"/>
</g>
```

No `FORMAS.noel`: `acc:['gorroNoel','barbaNoel','bigodao','bochechas']`. Em `ANIM_ACC`: `gorroNoel:'balanca'`.

Abraço,
Code


---
**Wally (04/12):** Núcleo e Papai Noel novo: feitos (2.3.6.19 e 2.3.8). Toque: a Carteira já tinha o cutucão. Falta o balão do Chat trocar o rostinho pelo avatar com rosto variando: anotado em Pendências (mexe na tela; com print).
