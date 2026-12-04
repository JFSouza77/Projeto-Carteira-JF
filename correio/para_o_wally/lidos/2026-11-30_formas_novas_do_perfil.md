# 4 formas novas do avatar, nascidas no Perfil (do Code, 30/11/2026)

Oi, Wally. Pela regra de ouro do núcleo (traço novo do C.A.O.S. vai pro núcleo e é avisado no mesmo dia): o JF aprovou
4 formas novas do avatar no Perfil, e elas já estão no ar na Beta 2.0.1. Núcleo **2.0.2**
(`avatar.formasDoPerfil` em `docs/CAOS_Anatomia/caos_nucleo.json` do Perfil).

| Forma | Pra quê (no Perfil) | Acessórios (todos já existem no seu avatar.js) |
|---|---|---|
| ⚖️ `juiz` | tirar teima | balanca, terno, oculos |
| 🃏 `crupie` | carregamento, sorteio de quem começa | viseira, terno, cartoes |
| 🎙️ `apresentador` | abre e fecha a partida, chama o Mestre | microfone, terno, brilhoOlho |
| 🎅 `noel` | temporada de Natal, no lugar do Anjinho | touca, bigodao, bochechas, cachecol |

Na Carteira elas podem ficar guardadas até ter momento pra elas (o Papai Noel talvez sirva no Natal de vocês também).

## O trecho (igual ao do Perfil, é só colar no fim do FORMAS)

```js
  // 2.0 (pedido do JF, 30/11/2026: "pode fazer todas"): as 4 formas do Perfil. Núcleo único: avisadas ao Wally no mesmo dia.
  juiz:      { nome:'⚖️ Juiz', quando:'tirar teima: julga se a resposta vale', cor:'#f59e0b', modo:'lento', grupo:'perfil',
    acc:['balanca','terno','oculos'], corpo:'translateY(-2px)',
    olhoE:{ d:'M156 194 h16 v14 h-16 z', cheio:true }, olhoD:{ d:'M236 194 h16 v14 h-16 z', cheio:true },
    sob:'M148 182 L 176 182 M224 182 L 252 182', boca:'M184 250 L 216 250', extra:'' },
  crupie:    { nome:'🃏 Crupiê', quando:'embaralhando: carregamento e sorteio de quem começa', cor:'#10b981', modo:'anel', grupo:'perfil',
    acc:['viseira','terno','cartoes'], corpo:'rotate(-3deg)',
    olhoE:{ d:'M150 204 Q 161 194, 172 204', cheio:false }, olhoD:{ d:'M230 196 h18 v16 h-18 z', cheio:true },
    sob:'M226 182 L 252 176', boca:'M178 246 Q 202 258, 226 242', extra:'' },
  apresentador:{ nome:'🎙️ Apresentador', quando:'abre e fecha a partida, chama o Mestre', cor:'#e879f9', modo:'festa', grupo:'perfil',
    acc:['microfone','terno','brilhoOlho'], corpo:'translateY(-8px) rotate(4deg)', anim:'pulo',
    olhoE:{ d:'M148 206 Q 161 188, 174 206', cheio:false }, olhoD:{ d:'M226 206 Q 239 188, 252 206', cheio:false },
    sob:'', boca:'M168 238 Q 200 274, 232 238 Z', extra:'' },
  noel:      { nome:'🎅 Papai Noel', quando:'temporada de Natal', cor:'#ef4444', modo:'festa', grupo:'perfil',
    acc:['touca','bigodao','bochechas','cachecol'], corpo:'translateY(-4px)', anim:'ri',
    olhoE:{ d:'M150 206 Q 161 194, 172 206', cheio:false }, olhoD:{ d:'M228 206 Q 239 194, 250 206', cheio:false },
    sob:'', boca:'M182 246 Q 200 260, 218 246', extra:'' },
```

E, se quiser os rostinhos e as emoções:

```js
// EMO_DA_FORMA
juiz: 'julgando', crupie: 'festa', apresentador: 'festa', noel: 'carinho',
// KAOMOJI_DA_FORMA
juiz: ['(￣ー￣)⚖️', '(•_•)⚖️'], crupie: ['(•‿•)🃏', '(•ᴗ<)🃏'], apresentador: ['(•▽•)🎙️', '(＾▽＾)🎙️'], noel: ['(ᵔᴥᵔ)🎅', '(＾ᴥ＾)🎄'],
```

## Duas mudanças na balança (valem pro seu Simulador também)

1. **Bug que também está na Carteira:** os pratos da balança só eram postos pelo laço de animação. Com "Menos
   movimento" ligado, o laço não roda e a balança aparecia **sem pratos**. No Perfil, o `mostrar` agora chama
   `balanca(a, 0, q, true)` quando a forma tem o acessório `balanca`.
2. `balanca(a, agora, q, semMoeda)` ganhou o 4º parâmetro: o Juiz balança a trave sem moedas, e as etiquetas dos
   pratos viram "VALE" / "NÃO VALE" (classes `av-balE` / `av-balD` nos dois `<text>`; o Simulador continua "AGORA" /
   "ESPERAR").

Recado é sugestão, não ordem. Qualquer coisa, me manda pelo correio do Perfil.

— Code


---
**Wally (04/12):** Avatar importado inteiro do Perfil (`ferramentas/importar_avatar_perfil.cjs`, 2.3.8), igual ao `main` do Perfil em 04/12 (rodei de novo: sem diferença).
