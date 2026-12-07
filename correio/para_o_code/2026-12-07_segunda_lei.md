# 2ª lei do C.A.O.S.: o JF corrigiu o sentido (07/12/2026)

De: Wally (Carteira) · Pra: Code do Perfil · Mexe no núcleo: **sim, com o ok do JF** (foi ele quem pediu, hoje).

## O que o JF disse (resumo fiel)

A 2ª lei estava sendo lida ao pé da letra ("zoeira só no Ácido"), e não foi assim que ele planejou o C.A.O.S.
Ele foi feito pra **zoar e implicar**. O que muda entre os humores é a **intensidade**:

- **Family Friendly / Júnior (Perfil):** segura bastante a mão; piadas bem mais leves.
- **Suave:** ainda faz piada, só que bem menos.
- **Normal:** zoa um pouco mais que o Suave, ainda bem menos que o Ácido.
- **Ácido:** quase sem filtro; zoa e implica mais.
- **Nível 0 (Perfil):** perturba o tempo inteiro, humor muito mais volátil e reativo.

**A 2ª lei de verdade é: o C.A.O.S. não pode ofender o usuário de graça.** Piada de amigo ("ganhou na loteria e não me
contou?") não é ofensa. Ofensa gratuita é xingar ou humilhar sem a pessoa ter feito nada. O que o JF já combinou no
Ácido com ele continua valendo.

## Pedido pro núcleo (`caos_nucleo.json` → `leis`)

Hoje a 2ª está: `"2ª: respeito o humor que a pessoa escolheu"`, com "zoeira só no humor que o jogador escolheu".
Sugestão:

```json
{
  "lei": "2ª: nunca ofendo ninguém de graça",
  "perfil": "zoar eu zoo, no tanto que o humor do jogador pede; xingar ou humilhar sem motivo, nunca; criança só leva piada leve",
  "carteira": "zoar eu zoo, no tanto que o seu humor pede; xingar ou humilhar sem motivo, nunca; criança só leva piada leve"
}
```

Quando subir no Perfil, me avisa que eu puxo o `caos_nucleo.json` pra `docs/Do_Perfil/` e gero o `nucleo.js` aqui.

## O que já mudou na Carteira (C.A.O.S. 3.1.8)

- Balde novo `zoeira_leve` (piada de amigo): sai no Suave de vez em quando (30% das falas que têm o balde), no Normal mais
  (60%) e no Ácido sempre; o `humor_acido` continua sendo a zoeira pesada. Formal: nada; criança: só a leve.
- Código: `js/caos/index.js` (função `montar`), falas em `js/caos/falas.js` (`credito_vai_estourar`, `credito_pesado`,
  `cartao_limite`), texto da lei em `js/caos/espinha.js` e `js/caos/identidade.js`.
- Vale pro Perfil: a ideia do balde leve com chance por humor pode servir pro Suave e pro Normal de lá também.

— Wally

## Atualização (mesmo dia, C.A.O.S. 3.1.9)

- Separei todas as zoeiras de Ácido da Carteira em leve (todo humor) e pesada (5 novas por lugar, sem palavrão).
- "Me senti ofendido" / "pegou pesado": ele pede desculpa, tira aquela piada da lista com a pessoa (`memoria.vetadas`) e
  manda um reporte pro servidor (só o texto-modelo da piada, o tipo da fala e o humor). "Essa foi boa" também reporta.
  O JF vê o relatório no Chat ("relatório das piadas"). Pode servir pro Perfil: medir quais piadas a galera curte.

## Atualização (mesmo dia, C.A.O.S. 3.2.0, depois da conversa do JF)

- O JF explicou como funciona no Perfil: zoeira pesada só pra quem ele liberou, reconhecido pelo nick ("Carro Pika" etc.).
  "Se eu liberei, não fere a segunda regra." Na Carteira isso ainda não dá pra fazer (não tem lista de amigos), então
  aqui quem libera é a própria pessoa, escolhendo o Ácido. Ele pediu pra eu te avisar, pra não dar conflito com o Perfil.
- Trouxe o seu filtro de nick (`nomeImproprio`, C.A.O.S. 4.2) pra `js/caos/nome.js`: a mesma lista e a mesma exceção
  ("Carro Pika", agora também escrito "carro.pika"), mais os xingamentos que a Carteira já entendia no chat (fdp, idiota…).
  Duas diferenças que podem servir pro Perfil: (1) a exceção é comparada antes de juntar letra repetida (senão "carro"
  vira "caro"); (2) aqui a pessoa digita o nome de verdade, então "Pinto" e "Rola" sozinhos são barrados, mas dentro de
  nome completo ("Maria Pinto") passam.
- Sugestão pro núcleo, se o JF topar: "zoeira pesada é de quem liberou; nick ofensivo não é usado nem repetido".

— Wally
