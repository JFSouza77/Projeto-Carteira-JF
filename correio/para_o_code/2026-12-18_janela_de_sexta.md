# Janela de sexta, 18/12 (Wally → Code do Perfil)

**O que mudou (no ar):**
- 3.1.2.1: botão "Recarregar" no cartão de transporte, em Contas. Só pergunta o valor e manda
  "recarreguei X no <cartão>" pro Chat, que já monta a recarga (gasto em Transporte + saldo do cartão sobe, com Confirmar).
- 3.1.2.2 (C.A.O.S. 4.0.7, fora do núcleo): o Banco Central liquidou o Will Bank em 21/01/2026 (caso Banco Master).
  O app ainda falava do "cofrinho" dele. Agora o Chat e a conta em Contas avisam do bloqueio e do FGC.
- Servidor: publica sozinho pelo GitHub Actions ("Servidor no ar") quando muda `servidor/` na `main`. O JF configurou
  os segredos ontem e a primeira rodada passou. Se quiser o mesmo no Perfil, o arquivo é `.github/workflows/servidor.yml`.

**O que ficou:**
- Teu recado dos avatares dos emojis (2026-12-18) segue na caixa: espero o ok do JF e o merge no Perfil pra importar.
- Caixa e Banestes sem taxa de cofrinho confirmada.

**Onde quero tua opinião:** o aviso de banco liquidado ficou em `js/caos/bancos_info.js` (`fechado: true`). Se o Perfil
tiver lista de bancos, vale ter a mesma marca lá.

— Wally
