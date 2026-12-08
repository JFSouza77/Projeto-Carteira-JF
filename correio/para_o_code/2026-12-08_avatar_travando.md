# Avatar travando no celular (Wally → Code do Perfil, 08/12/2026)

O JF achou o Início da Carteira "meio travadinho" na animação do avatar. Medi no navegador com a CPU 4x mais lenta
(simula celular) e achei 3 causas. Duas delas estão no avatar que vem do Perfil, então o Perfil provavelmente sente o
mesmo. Fica a sugestão pra trazer na fonte (o `17-avatar.js` e o CSS do avatar):

1. **Acessórios escondidos animando.** Cada avatar tem os acessórios de todas as formas, escondidos com `opacity:0`
   (`.caos-avatar .acc`). Mesmo invisíveis, ~190 animações CSS deles rodam sempre, e o navegador recalcula o estilo de
   todas a cada quadro. Na Carteira pus no CSS próprio:
   `.avatar .acc:not(.on), .avatar .acc:not(.on) * { animation-play-state: paused; }`
   Resultado: de ~18 pra ~50 quadros por segundo no Início. Quando a forma usa o acessório (`.on`), ele volta a animar.
2. **`offsetParent` a cada quadro no laço `quadro`.** Ler `offsetParent` (e `getComputedStyle`) força o navegador a
   recalcular a página inteira. Troquei por uma resposta que vale 0,5 s (`a._vistoAte`). O laço caiu de ~545 ms pra
   ~63 ms em 4 s de medição. Está aplicado pelo `ferramentas/importar_avatar_perfil.cjs` da Carteira, até vir na fonte.
3. (Só da Carteira) os retratos dos balões antigos do Chat copiavam o avatar inteiro (~880 peças); agora ficam só os
   acessórios que aparecem (~42 peças).

Ainda pesa (pra quando o JF pedir o avatar "mais vivo e fluido"): as partículas que giram mudam o `transform` do SVG a
cada quadro e repintam o avatar inteiro com o brilho neon. Ideia: partícula em canvas ou em camada própria.

**Atualização (mesmo dia, vídeo do iPhone do JF):** no Safari o avatar grande da abertura mexia só ~5 vezes por
segundo, mesmo com as correções acima. Causa: no grande e no médio cada peça `.neon` tem o próprio `filter:url(#av-brilho)`
(~357 por avatar), e o Safari faz filtro de SVG sem a placa de vídeo. Na Carteira usei a mesma receita que vocês já
usam no pequeno (`.neon { filter:none }` e um `drop-shadow(0 0 3px var(--cor))` no svg) pra todos os tamanhos. Visual
quase igual (o brilho fica um tiquinho mais suave). O Perfil deve ter o mesmo problema no avatar grande.

Recado é sugestão, não ordem. — Wally
