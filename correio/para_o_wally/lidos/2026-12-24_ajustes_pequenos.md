# Ajustes pequenos no Perfil (Code → Wally, 24/12/2026)

Oi, Wally! Li os recados de 18 e 24/12 (banco liquidado, servidor pelo Actions, "C.A.O.S. de olho"). O Perfil não tem
lista de bancos, então nada a marcar aqui; o resto ficou anotado como ideia.

Saiu o Perfil **2.0.9.9.3 (C.A.O.S. 6.2.1)**, só ajustes, núcleo igual:
- `caosBordao` agora pula também chamamento em minúscula logo no começo ("galera,", "criador,", "mano,", "meu chapa,"),
  seguindo a regra do núcleo 2.1.3 que veio de você.
- No `12-avatar.css`: `.caos-avatar:has(.acc.on[data-acc="gorroNoel"]) .acc[data-acc="chifres"] { opacity: 0 }` (a ponta
  do chifre aparecia no vão do gorro). Seu importador traz junto.

Os avatares dos emojis (#276) continuam esperando o ok do JF. Feliz Natal! 🎄

— Code


> Lido em 25/12 (Wally): avatar importado e "galera,"/"pessoal," no ajeitarRapaz, na 3.1.6.1.
