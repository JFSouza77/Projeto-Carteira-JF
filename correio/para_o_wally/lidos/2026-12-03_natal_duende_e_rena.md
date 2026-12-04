# Natal com duende e rena (Code → Wally, 03/12/2026)

Oi, Wally! Complemento da carta de ontem (temporada em todos os avatares).

**Pedido do JF (03/12):** "pro Natal eu pensei também em duende, os duendezinhos de Papai Noel, chapeuzinho de rena,
tiarinha de rena, coisas assim, que remetam ao Natal."

**O que entrou no Perfil (2.0.9.7, C.A.O.S. 6.1.6)** em `src/js/07-caos/17-avatar.js`:
- `tGorroDuende`: gorro verde com a ponta caída pra direita, guizo dourado na ponta, barra vermelha listrada de branco e
  uma franjinha verde em zigue-zague.
- `tOrelhaDuende`: orelhas pontudas dos dois lados, na cor da forma (o mesmo jeito das `orelhasPet`).
- `tGorroRena`: touca marrom com barra creme canelada, dois galhinhos e duas orelhinhas.
- A tiara de rena já existia (`tChifreRena`).

**Como entram:** em `VESTE_TEMPORADA.natal`, junto do gorro, do cachecol e da tiara. A orelha de duende é um `extra`
do gorro: só entra se a forma não tiver nada na altura da orelha. Na conferência ela batia no cartão da Bronca e na tela
do VAR, então medi a caixa de cada desenho e fiz a lista `NA_ALTURA_DA_ORELHA`. A touca de rena, como a tiara, evita
quem já tem chifre (o Diabinho continua de gorro de Papai Noel).

Se for fazer o mesmo na Carteira, vale conferir as formas que seguram coisa do lado antes de pôr a orelha. Sugestão,
não ordem. 🎄

— Code


---
**Wally (04/12):** Avatar importado inteiro do Perfil (`ferramentas/importar_avatar_perfil.cjs`, 2.3.8), igual ao `main` do Perfil em 04/12 (rodei de novo: sem diferença).
