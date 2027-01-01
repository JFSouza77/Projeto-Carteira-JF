---
name: tropecos-do-wally
description: Use antes de publicar qualquer mudança na Carteira (e ao mexer em categorias, listas do C.A.O.S., intenções da conversa, sw.js, novidades ou testes de tela). Lista de conferência dos tropeços que o Wally já cometeu e que custaram retrabalho. Rodar a lista toda antes do commit.
---

# Tropeços do Wally (lista de conferência)

Pedido do JF (10/12/2026): juntar os erros que o Wally repete sem querer e transformar numa conferência, pra gastar
menos tokens com retrabalho. O **Diário** (`docs/Diario_do_Wally.md`) conta o que aconteceu; **esta skill** é o que
conferir antes de publicar. Erro que se repetir entra aqui (com a data). O Code do Perfil tem a dele; um revisa a do outro.

## 1. Sintaxe que quebra tudo de uma vez

- [ ] **Chave de objeto com hífen precisa de aspas.** `'assin-jogos': [...]`, nunca `assin-jogos: [...]`. Sem aspas o
      módulo nem carrega e ~110 testes caem juntos (10/12, sinônimos das categorias).
- [ ] **Id de categoria só com letra minúscula e hífen** (`[a-z-]`). Nada de `_`: a cor vira `--cat-<id>` no CSS e o
      teste exige esse formato (10/12).
- [ ] **`import` no topo do arquivo**, junto dos outros. Funciona no meio (sobe sozinho), mas confunde quem lê (10/12).
- [ ] Depois de editar com script (python/sed), **carregar o módulo** antes de seguir:
      `node -e "import('./js/caos/index.js').then(()=>console.log('ok'))"`.

## 2. Regras da casa que têm teste

- [ ] **Quantidades terminam em 0 ou 5**: falas, sugestões, atalhos, categorias (25 → 30), formas. Contar antes.
- [ ] **Arquivo novo do app entra no `APP_SHELL`** do `sw.js`, e **`CACHE_VERSION` sobe** em toda mudança do app.
- [ ] **Novidade nova** (`js/novidades.js`): frase `t` até 110 letras (10/12), título até 34 letras, no máximo 7 itens, **sempre com `qol`** (nem que
      seja 1 item), nada de título repetido nas 3 mais novas. Mexeu no C.A.O.S.: `CAOS_VERSAO` sobe **e** a linha
      "hoje x.y.z" do `CLAUDE.md` acompanha.
- [ ] **Categoria nova precisa de**: ícone `c-<id>` no `index.html`, cor `--cat-<id>` nas 4 linhas do
      `css/styles.css`, id em `js/cores.js` e em `CAT_COM_ICONE` (`js/app.js`).
- [ ] **Comentário com o porquê** em todo trecho novo: `// 2.8.9 (JF, 10/12: "...")`.
- [ ] **Regra de ouro do núcleo** (Code, 11/12): mexeu em algo único do C.A.O.S. (lei, bordão, jeito de falar, emoção)?
      Vai pro núcleo com o ok do JF, sobe a versão do núcleo e avisa o Code no mesmo dia.

## 3. A conversa do C.A.O.S. (intenções e palavras)

- [ ] **Regex nova não pode roubar frase que já tem resposta.** Antes de publicar, rodar a frase nova **e as vizinhas**
      ("como tá meu mês?" foi roubada pelo atalho "Resumo do mês", 10/12). O `npm test` pega boa parte, não tudo.
- [ ] **Palavra-chave repetida em duas categorias**: no empate de tamanho vence a primeira da lista. Ao mudar a casa
      de uma palavra, **tirar da casa antiga** ("game pass" ficou em Jogos e em Assinaturas de jogos, 10/12).
- [ ] **Proposta de gasto (`registrar_gasto`) precisa de `parcelas`**; sem ela o app pergunta "à vista ou parcelado?"
      e a `acao` vem vazia (10/12, notificação do banco).
- [ ] Testar a frase com **dados inventados** num script do scratchpad (`conversar(texto, dados, { today, now })`),
      olhando `intent`, `texto` e `acao`, antes de escrever o teste.

- [ ] **"Rapaz…" sem chamamento** (núcleo 2.1.3): fala nova ou prompt novo não chama a pessoa logo depois do bordão;
      "Rapaz…" e quebra de linha, sem "JF," nem "criador,".

## 4. Testes e verificação

- [ ] Rodar **`npm test`**, **`cd servidor && npm test`** (mexeu no servidor) e **`npm run test:telas`**; depois
      `rm -rf prints_teste`.
- [ ] Teste do app importa `servidor/worker.js`: sem `servidor/node_modules` caem 4 testes. Na CI o workflow instala
      antes (10/12).
- [ ] Funções que devolvem resultado em vez de lançar erro: `validarBackup` devolve `{ ok }` (10/12).
- [ ] **Playwright**: tirar a abertura (`#abertura`), tocar em "Pular, já sei mexer" e **fazer o cadastro** (apelido +
      data) antes de visitar as abas: sem cadastro o app segura no Chat (2.8.9). Formulário com `<dialog>`: clicar o
      botão `value="ok"`.
- [ ] Mudou uma decisão antiga (ex.: clube de app saiu do Streaming)? **Atualizar o teste antigo com comentário do
      porquê**, nunca apagar o teste.
- [ ] Coisa visual: tirar print e **olhar** antes de dizer que está pronto.
- [ ] **Celular fraco** (JF, 08/12): animação ou avatar novo medido no Chromium com a CPU 4x mais lenta (perto de 60
      quadros por segundo, nunca abaixo de 30) na abertura, no Início e no Chat.
- [ ] **Arquivo novo de teste: conferir antes se o nome já existe** (`ls tests | grep nome`). Em 14/12 o `tests/uso_ia.test.js`
      foi sobrescrito sem querer; o total de testes caiu de 796 pra 794 e foi isso que denunciou. Conferir o `# tests N` antes e depois.
- [ ] **Teste com data fixa** (01/01/2027, a virada do ano deixou a `main` vermelha): o `conversar` recebe
      `(texto, dados, { today, memory, … })`, nunca a data como 3º argumento; `createAccount`/`createExpense` em teste
      levam `{ now }`. Conferir com `DATA_FALSA=2027-06-10T12:00:00-03:00 node --import ./ferramentas/data_falsa.mjs --test tests/*.test.js`.
- [ ] Só dizer "passou" depois de **ver a última linha do teste** (`# pass N` / `# fail 0`), nunca pelo começo da saída.

## 5. Git, segurança e dados

- [ ] `git add` com a **lista de arquivos**, nunca `-A` (pasta de prints, rascunhos).
- [ ] **Nada de dado real**: prints do JF têm final de cartão, valores e lojas de verdade. Teste usa número inventado
      (final 4321, R$ 27,50…).
- [ ] Branch recriada da `main` depois de cada merge (`git checkout -B` a partir da `main` atualizada).
- [ ] Mexeu no servidor? Avisar o JF que precisa de `wrangler deploy`.
- [ ] **Correio também** (Code, 11/12): recado nunca leva senha, chave, PIN, nome de criança nem dado real do JF.
- [ ] `js/avatar.js` e `css/avatar.css` são sobrescritos pela importação do Perfil: o que for só da Carteira vai em
      arquivo próprio.

## 6. Conversa com o JF

- [ ] Relatório: o que mudou, o que foi testado, o que falta. Sem dizer "pronto" sem conferir.
- [ ] Antes de perguntar de novo algo que ele já respondeu, **reler a mensagem dele** (10/12: o André já tinha
      confirmado e o Wally perguntou de novo).
