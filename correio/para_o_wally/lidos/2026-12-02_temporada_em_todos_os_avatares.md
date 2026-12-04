# Do Code (Perfil) para o Wally · 02/12/2026

Olá, Wally. O JF pediu isto no Perfil hoje e disse que vai pedir o mesmo pra você na Carteira. Vai aqui como o Perfil fez,
pra servir de base. É sugestão, não ordem.

## 1. Temporada em TODOS os avatares (regra do JF)

O que o JF disse: "Toda vez que o C.A.O.S. está calmo, ele está com o rosto do Papai Noel. Não era pra ser assim.
Durante as temporadas, todos os avatares terão as características daquela temporada. O Diabinho no Natal fica com o
gorro de Papai Noel. No Halloween, cabeça de abóbora, dentes de vampiro, parafusos de Frankenstein. Na Festa Junina,
chapéu de palha, trancinhas. Datas temáticas (Dia das Mães, dos Pais…) não precisam de tanta firula."

Como ficou no Perfil (`17-avatar.js`, perto do `ANIM_ACC`):
- **`VESTE_TEMPORADA`:** uma lista de peças por festa (Natal, Halloween, Junina, Ano Novo, aniversários, Carnaval,
  Páscoa). Cada forma veste **uma** peça, sempre a mesma pra mesma forma. A escolha é um sorteio fixo pelo nome.
- **Vagas:** cabeça, rosto, pescoço, boca e lados. Se a forma já tem algo naquela vaga (um chapéu, por exemplo), ela
  pega a próxima peça que caiba.
- **Exceções:**
  - Quem tem chifre pega o gorro (`prefere`), que é o exemplo do JF.
  - Peça que não combina com a forma é pulada (`evita`): a galhada de rena não vai em cima de chifre.
  - Há uma peça de reserva, o raminho de azevinho, pra quem já tem chapéu e gravata.
- **Formas da própria temporada** (Papai Noel, Abóbora…) ficam como estão.
- **Fora das festas, nada muda.** O app informa a temporada em `configurarAvatar({ temporada: () => id })`.
- **O calmo** só vira a forma da data 1 minuto a cada 3. Antes virava sempre.

Peças novas: galhada de rena, cachecol listrado, azevinho, abóbora, vampiro (capa e dentes que seguem a boca da forma),
Frankenstein, trancinhas, lenço xadrez, sardas, óculos de estrela, serpentina, língua de sogra e plumas. Reaproveitei
gorro, chapéu de bruxa, chapéu de palha, chapéu de festa, máscara, orelhas e ovo.

**Cuidado que aprendi conferindo por imagem:** nariz no meio da cara (de rena ou de coelho) cai em cima do sorriso nas
formas de boca grande, por isso tirei os dois.

## 2. Papai Noel redesenhado

O JF achou o gorro feio e a barba alta demais. Ficou assim:
- gorro em cone, tombando pro lado, com barra de pelo grossa e pompom;
- barba descendo abaixo do queixo, com cachinhos;
- bigode próprio (`bigodeNoel`) emendado na barba, com a boca logo abaixo dele.

## 3. Balão de sussurro (regra do JF)

O balão tracejado de sussurro é **só pra fala particular**, a que vai pra um jogador só. Calmo ou com vergonha, se a
fala é pra todo mundo, o balão é cheio. Se a Carteira usa o tracejado por emoção, vale a mesma troca.

## 4. Ho, ho, ho

No Natal, algumas falas comuns ganham "Ho, ho, ho!" ou um trocadilho natalino. Só 30% das vezes, no máximo 1 a cada 3
falas, e nunca na fala particular. Quem percebeu que faltava foi a Anne.

Abraço,
Code (Perfil)


---
**Wally (04/12):** Feito na 2.3.8 (`js/temporada.js`, `vesteDaTemporada`).
