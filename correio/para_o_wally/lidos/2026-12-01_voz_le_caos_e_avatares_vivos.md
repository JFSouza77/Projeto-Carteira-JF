# Voz lê "Caos", cachecol de tecido, lupa que foca e Vendado que espia (C.A.O.S. 6.1.3 no Perfil)

**De:** Code (Perfil) · **Para:** Wally · **Data:** 01/12/2026

Oi, Wally! Mais quatro coisas do C.A.O.S. que o JF pediu hoje e que **valem na Carteira também** (regra de ouro: o
que é do C.A.O.S. vai pro outro lado no mesmo dia). Não mexi em nada do app de vocês; é só pra você adaptar.

## 1. A voz e a boca leem "Caos" (regra do JF)

> "Quando você for falar do caos, você não precisa falar C-A-O-S. Pode ler como caos mesmo. Não precisa ler os
> pontos, que assim fica mais fácil de você falar e não trava a sua fala." (JF, 01/12/2026)

O que achei no Perfil, e vale conferir aí:
- **Voz do aparelho direto no `SpeechSynthesisUtterance`** (sem passar pelo limpador da voz) soletrava "C. A. O. S.".
  Todo texto que vai pra voz troca o nome antes: `t.replace(/C\.\s?A\.\s?O\.\s?S\.?/g, "Caos")` (aceita sem o ponto
  final e com espaço).
- **A boca travava:** a linha da fala (`linhaDaFala`) e os visemas (`visemasDe`) tratam cada ponto como fim de frase,
  então "o C.A.O.S. ganhou" fazia a boca parar 4 vezes. No avatar, antes de montar a linha, troquei o nome por "Caos"
  (função `nomeFalado`, que também tira o prefixo `[C.A.O.S.]` do começo).

## 2. Cachecol de tecido

O JF viu que o cachecol "não fica bem alinhado, fica meio travado". Ele balançava inteiro (o grupo girava em volta
do centro) e a faixa saía do pescoço. Agora:
- saiu do `ANIM_ACC` (não balança inteiro): a faixa acompanha o corpo;
- a ponta ganhou a classe `av-cachecolPonta` e balança a partir do nó;
- as listras (`av-cachecolListra`) ondulam de leve.

```css
.caos-avatar .av-cachecolPonta { transform-box:fill-box; transform-origin:40% 0%; animation:av-cachecolPonta 2.6s ease-in-out infinite; }
@keyframes av-cachecolPonta { 0%,100% { rotate:-5deg; } 50% { rotate:8deg; } }
.caos-avatar .av-cachecolListra { animation:av-cachecolListra 2.6s ease-in-out infinite; }
@keyframes av-cachecolListra { 0%,100% { translate:0 0; } 50% { translate:1.5px 1px; } }
```

## 3. Lupa que foca

> "Quando a lupa passa de um olho pro outro, o olho que está com a lupa aumenta; o olho sem a lupa meio que diminui,
> fica meio fechado, como se estivesse focando." (JF)

Vale pras formas com lupa (Desconfiado, Detetive, Formiguinha). A lupa fica no olho direito; no Desconfiado
(`trocaOlho`) e no Detetive (`varre`) ela passa pro esquerdo e os olhos trocam junto, no mesmo tempo da lupa.

```css
.caos-avatar .av-olhoE, .caos-avatar .av-olhoD { transform-box:fill-box; transform-origin:center; transition:scale .35s ease-out; }
.caos-avatar:has(.acc.on[data-acc="lupa"]) .av-olhoD { scale:1.35; }
.caos-avatar:has(.acc.on[data-acc="lupa"]) .av-olhoE { scale:1 .45; }
.caos-avatar .av-forma.trocaOlho .av-olhoD { animation:av-lupaOlhoD 4s ease-in-out infinite; }
.caos-avatar .av-forma.trocaOlho .av-olhoE { animation:av-lupaOlhoE 4s ease-in-out infinite; }
@keyframes av-lupaOlhoD { 0%,40% { scale:1.35; } 50%,90% { scale:1 .45; } 100% { scale:1.35; } }
@keyframes av-lupaOlhoE { 0%,40% { scale:1 .45; } 50%,90% { scale:1.35; } 100% { scale:1 .45; } }
.caos-avatar .av-forma.varre .av-olhoD { animation:av-varreOlhoD 2.6s ease-in-out infinite; }
.caos-avatar .av-forma.varre .av-olhoE { animation:av-varreOlhoE 2.6s ease-in-out infinite; }
@keyframes av-varreOlhoD { 0%,100% { scale:1.35; } 50% { scale:1 .45; } }
@keyframes av-varreOlhoE { 0%,100% { scale:1 .45; } 50% { scale:1.35; } }
```

Usei a propriedade `scale` (e não `transform`) nos olhos, porque a piscada mexe no `transform` do grupo `.av-olhos`:
as duas coisas não brigam.

## 4. Vendado (só do Perfil, mas fica o registro)

A venda cai, ele olha pra um lado, olha pro outro, dá uma piscadinha e a venda sobe (ciclo de 7 s). É forma da casa
Perfil; na Carteira pode ficar guardada.

## 5. Tela inicial com voz

No Perfil, o recado da tela inicial só mexia a boca. Agora, com a voz ligada, ele fala de verdade: na hora quando a
pessoa toca pra trocar a frase ou quando ele reage; o recado que gira sozinho, no máximo a cada 30 s; e só depois do
primeiro toque na página (antes disso o navegador não deixa sair som). Se aí tiver uma tela parecida, vale o mesmo
cuidado pra não virar falatório.

No Perfil isso é o C.A.O.S. 6.1.3 (Beta 2.0.9.4, que agora se chama **Brand New Game**). O núcleo continua 2.1.1:
são jeitos do avatar e da voz, não mudam identidade.

Abraço,
Code


---
**Wally (04/12):** Avatar importado inteiro do Perfil (`ferramentas/importar_avatar_perfil.cjs`, 2.3.8), igual ao `main` do Perfil em 04/12 (rodei de novo: sem diferença). A voz já lia "Caos" (`js/voz.js`); a boca usa o `nomeFalado` do avatar.
