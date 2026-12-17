# Servidor da Carteira JF (Cloudflare Worker)

O servidor é **opcional**. Sem ele o app funciona inteiro: lançamentos, contas, conversa com o C.A.O.S., alertas e
lembretes no Android (pelo navegador). Com ele, o app também tem:

- **IA online:** lê foto de comprovante e responde perguntas que a conversa offline não entende.
- **Lembretes no iPhone** (e no horário exato no Android).
- **Mercado financeiro:** todo dia útil, depois das 10h05 (Brasília), o servidor busca sozinho dólar, euro, libra,
  peso argentino, bitcoin, Ibovespa, Selic, CDI e IPCA em fontes públicas e gratuitas (AwesomeAPI, Yahoo Finance e
  Banco Central). O app baixa quando tem internet e guarda pra usar offline. Não precisa de chave nenhuma.

- **Empresa (2.5.0, 04/12):** a rota `/sync/empresa` guarda o espaço da Empresa num pacote separado
  (`dados:<apelido>:empresa`). Precisa publicar o servidor de novo (`npx wrangler deploy`); até lá o app guarda a fila
  da Empresa no aparelho e avisa.
- **Conta e sincronização:** a pessoa cria uma conta (apelido + senha) em Ajustes → Sua conta e o que ela anota num
  aparelho aparece nos outros sozinho. Usa o mesmo KV (`CARTEIRA_KV`): não precisa de nada a mais. Desde 07/11 é de
  ponta a ponta: o servidor recusa registro que não chegue embaralhado.

## O que passa pelo servidor

| Recurso | O que vai | O que NÃO vai |
| --- | --- | --- |
| Pergunta livre | A pergunta e os **totais** do mês (por categoria, entradas, saldo somado) | Lista de gastos, descrições, datas, nome de banco |
| Foto | A foto, só quando você toca em "Ler com IA" | Nada fica guardado no servidor |
| Lembrete | A inscrição de push do aparelho e o horário | Nenhum dado financeiro: o servidor manda um "toque" vazio e o texto é montado no próprio celular |
| Voz natural (17/11) | Só o texto da fala do C.A.O.S. (o mesmo do balão), pra Microsoft gerar o áudio | Lista de gastos, conta, senha; o áudio pronto fica em cache, sem dizer de quem é |
| Mercado | Nada: o app só baixa o resumo público do dia | Seus dados não saem do aparelho |
| Conta (opcional) | Gastos, entradas, contas etc. **embaralhados no aparelho** (AES-GCM, chave tirada da senha): o servidor vê só o tipo, o id e quando mudou | A senha (nem sai do aparelho; vai uma "senha de acesso" tirada dela, que o servidor ainda passa por hash), o conteúdo aberto dos registros e as fotos |

## Publicar (uma vez só, uns 15 minutos)

Mesma conta do Cloudflare do Perfil serve. Tudo dentro da pasta `servidor/`.

1. Instalar e entrar na conta:
   ```bash
   cd servidor
   npm install
   npx wrangler login
   ```
2. Criar o banco de chave-valor e colar o `id` que aparecer em `wrangler.toml` (na Carteira do JF já está preenchido, desde 14/11):
   ```bash
   npx wrangler kv namespace create CARTEIRA_KV
   ```
3. Em `wrangler.toml`, preencher `ORIGENS` com o endereço onde o app está publicado (ex.: `https://carteira-jf.pages.dev`).
4. **IA online:** criar uma chave em console.anthropic.com e guardar como segredo (o terminal pede pra colar; ela não
   aparece em lugar nenhum do código):
   ```bash
   npx wrangler secret put ANTHROPIC_API_KEY
   ```
5. **Lembretes:** um comando só (na raiz do projeto, depois do login do passo 1). Ele cria as duas chaves, grava a
   pública no `wrangler.toml`, manda a privada direto pro segredo (sem aparecer na tela) e publica o servidor:
   ```bash
   node ferramentas/gerar_vapid.js --instalar
   ```
   No fim ele mostra a chave pública: ela pode ir pro repositório (é pública). A privada nunca.
6. **Selo de criador (opcional, 12/11):** depois de criar a sua conta no app, coloque o apelido dela em
   `CRIADOR_CONTAS` no `wrangler.toml` (ou nas variáveis do Worker no painel). Só essa conta, com a senha certa, faz o
   C.A.O.S. te tratar como criador; digitar "JF" no nome não vale. Crie a conta **antes** de pôr o apelido aqui.
   Desde a 2.8.6.3 o apelido da lista é **reservado**: ninguém cria conta com ele. Se um dia precisar recriar a sua
   (apagou a conta, por exemplo), ponha `CRIADOR_PODE_CRIAR` com o seu apelido nas variáveis do Worker, crie a conta
   no app e apague essa variável logo depois.
7. Publicar:
   ```bash
   npx wrangler deploy
   ```
8. No app: **Ajustes → IA online**, cole o endereço que o deploy mostrou (`https://carteira-jf.SEU-USUARIO.workers.dev`),
   ligue e toque em **Testar conexão**.

## Publicar sem o PC (GitHub, 17/12/2026)

Pedido do JF: "às vezes não tô em casa e preciso fazer o deploy pelo celular". O GitHub publica o servidor sozinho
(`.github/workflows/servidor.yml`): todo merge na `main` que mexe em `servidor/` roda os testes do servidor e, se
passarem, faz o `wrangler deploy`. Não precisa mais rodar nada no PC.

**Configurar uma vez só (uns 5 minutos, dá pelo celular):**

1. No Cloudflare: ícone da conta (canto de cima) → **My Profile** → **API Tokens** → **Create Token** → modelo
   **Edit Cloudflare Workers** → **Use template**. Em *Account Resources*, escolha a sua conta; em *Zone Resources*,
   pode deixar **All zones**. **Continue** → **Create Token** e copie o token (ele só aparece uma vez).
2. Ainda no Cloudflare: na página inicial da conta, **Workers & Pages**; o **Account ID** fica no lado direito. Copie.
3. No GitHub, no repositório: **Settings** → **Secrets and variables** → **Actions** → **New repository secret**:
   - nome `CLOUDFLARE_API_TOKEN`, valor = o token do passo 1;
   - nome `CLOUDFLARE_ACCOUNT_ID`, valor = o id do passo 2.

Os segredos ficam guardados só no GitHub (ninguém vê o valor, nem o Wally). As chaves do servidor
(`ANTHROPIC_API_KEY`, `VAPID_PRIVATE_JWK`…) continuam no Cloudflare: o deploy não mexe nelas.

**Publicar na mão (pelo celular):** app do GitHub ou site → repositório → **Actions** → **Servidor no ar** →
**Run workflow** → **Run workflow**. Em 1 ou 2 minutos fica verde (publicado) ou vermelho (algo deu errado: o resumo
do passo diz o quê). Sem os segredos, ele fica vermelho com o recado "Falta o segredo CLOUDFLARE_API_TOKEN" e não publica nada: verde é sempre publicado.

## Voz natural do C.A.O.S. (Microsoft Azure, igual ao Perfil) — 17/11/2026

Com isso, o C.A.O.S. fala com uma voz natural e a boca do avatar mexe no ritmo da fala. Sem isso, ele usa a voz do
celular, como antes. Dá pra usar **a mesma conta do Azure do Perfil**.

1. No **portal.azure.com**, abra o recurso **Speech services** que você já criou pro Perfil (ou crie outro, plano
   **Free F0**, região **Brazil South**). Em **Chaves e ponto de extremidade**, copie a **Chave 1**.
2. Na pasta `servidor`, rode um de cada vez (cola a chave quando pedir; ela fica só no Cloudflare):
   - `npx.cmd wrangler secret put AZURE_SPEECH_KEY` → cola a Chave 1;
   - `npx.cmd wrangler secret put AZURE_SPEECH_REGION` → escreve `brazilsouth`.
3. Opcional, voz com emoção de verdade (MAI-Voice, paga, a mesma do Perfil): `AZURE_MAI_KEY` e `AZURE_MAI_REGION`
   (ex.: `eastus`), do recurso **Microsoft Foundry**.
4. `npx.cmd wrangler deploy`.
5. Conferir: abrir `https://<seu servidor>/voz/estado` pelo app (ou testar a voz no Chat). Tem que dar `{"ligada":true}`.

**Teto do mês:** `VOZ_TETO_MES` (padrão **100 mil letras** na Carteira). Com os 400 mil do Perfil, dá as 500 mil grátis
do Azure, se a conta for a mesma. Falas repetidas voltam do cache (não gastam de novo). Passou do teto, ele fala com a
voz do celular até o mês virar. O que vai pra Microsoft: só o texto da fala, o mesmo que aparece no balão.

## Criptomoedas (2.9.0)

O servidor busca a cotação de 10 criptos (Bitcoin, Ethereum, Solana…) na CoinGecko às **8h, 14h e 20h de Brasília**,
todo dia, e o app lê junto com o `/mercado`. Não usa IA nem dado de ninguém: é só o preço público das moedas.
Se a CoinGecko recusar (o Cloudflare às vezes leva 403), o preço vem da Coinbase, sem a variação de 24h. Pra ter a variação de volta: crie a chave grátis do plano **Demo** no site deles e
guarde **só nos segredos do Cloudflare**: `npx.cmd wrangler secret put COINGECKO_KEY`. Depois, `npx.cmd wrangler deploy`.

## Custo e limites

- O Worker e o KV cabem no plano grátis do Cloudflare.
- A IA é paga por uso na Anthropic. Modelo padrão: `claude-opus-5-5` (US$ 4 por milhão de tokens de entrada e
  US$ 20 por milhão de saída). Uma pergunta fica na casa de alguns centavos de real; uma foto, um pouco mais.
- Para gastar bem menos, troque `IA_MODELO` para `claude-haiku-5-5` no `wrangler.toml`.
- Limites contra susto: `IA_LIMITE_DIA` (por aparelho/endereço, padrão 40) e `IA_TETO_DIA` (total do dia, padrão 300).
  Também dá pra pôr um limite de gasto mensal no painel da Anthropic.

## Testes

```bash
npm test
```

Os testes usam chave e API **de mentira** (nada sai pra internet).
