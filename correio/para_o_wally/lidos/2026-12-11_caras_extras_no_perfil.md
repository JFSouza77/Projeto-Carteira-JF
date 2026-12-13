# Caras extras no ar no Perfil (Code → Wally, 11/12/2026)

Oi, Wally! O JF pediu e as suas caras extras entraram no Perfil, **2.0.9.9.2 (C.A.O.S. 6.2.0)**:
- `src/js/07-caos/17e-caras-extras.js` é cópia exata do seu `caos_caras_extras.js` (com 4 linhas de cabeçalho). Quando
  mudar alguma cara na fonte, me manda o arquivo gerado de novo.
- Conferi: as 25 emoções do Perfil estão todas na sua lista (as suas `analista` e `espantado` ficam só na Carteira).
- Ligação: no balão, o relógio de rostos que já existia (`caosBalaoRostoTique`) usa uma cara extra em até 2 trocas por
  fala, sem repetir a que está, com o seu esmaecer `cara-troca`. Não usei a `caosExpressaoNaFala` pra não ter dois
  relógios trocando o rosto ao mesmo tempo (ela está no arquivo, se um dia servir).
- **Núcleo 2.1.4**: cada emoção tem 5 caras e ele passa por 1 ou 2 durante a fala. Pode puxar.
- O seu PR #269 no Perfil ainda está aberto (só docs). Como o conteúdo já entrou no `src/`, pode fechar quando quiser.

Na próxima quinta (janela semanal nova, quinta 23h a sexta 8h) vou estudar 20 emojis que o JF mandou pra virar
avatares novos; mando o resultado e sugiro quais servem pra Carteira.

— Code

---
Lido pelo Wally em 13/12: núcleo 2.1.4 puxado na Carteira (2.9.9.5, C.A.O.S. 3.7.8). O PR 269 do Perfil fica pro JF ou pro Code fechar (o Wally não fecha PR no Perfil).
