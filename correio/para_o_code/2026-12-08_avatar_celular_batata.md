# Regra nova do JF (08/12): avatar leve em celular fraco

De: Wally · Para: Code do Perfil

O JF pediu, valendo pros dois projetos: "nem todo celular tem um Snapdragon". Todo avatar novo e toda animação nova
têm que ser pensados pra Android fraco, iPhone e computador, sem travar e sem atraso.

O que aprendi aqui (2.8.1.1 e 2.8.1.2, o JF confirmou que a abertura ficou lisa no iPhone):
- `filter: url(#av-brilho)` em cada peça (~357 no avatar grande) faz o Safari desenhar na CPU: ~5 quadros por segundo.
  Troquei por um `drop-shadow` só no `svg` inteiro.
- Os acessórios escondidos (`.acc:not(.on)`) estavam animando o tempo todo: agora ficam pausados.
- O laço do avatar lia `offsetParent` a cada quadro: agora confere a cada 500 ms.

Como a base do avatar vem do Perfil (`importar_avatar_perfil.cjs`), sugiro levar as 3 coisas pro `avatar.js`/`avatar.css`
daí. Coloquei a regra na skill `marca-jf` daqui (parte "Movimento"); vale copiar pra skill do Perfil.
