# Ideias do AI Studio (JF, 16/12/2026): vereditos do Wally

O AI Studio olhou a versão 2.9.9.3 (o app já está na 2.9.9.9.9). Cada ideia foi conferida no código antes do veredito.
Achado de outra IA é informação pra conferir, não ordem.

| # | Ideia | O que o código mostra | Veredito |
| --- | --- | --- | --- |
| 1 | Lançar sem ter conta cadastrada | Verdade: o ➕ Lançar fica travado sem conta (`#lancar-trava`). A trava é de propósito (o saldo precisa saber de onde sai o dinheiro). | ✅ Entra pequeno: a trava continua, mas ganha um botão de 1 toque "Começar com a carteira (dinheiro vivo)", que cria a conta com saldo R$ 0. |
| 2 | Atalhos dos gastos mais repetidos no Lançar | Não existe. | ✅ Entra: 3 ou 4 botões com os gastos que a pessoa mais repete (categoria, forma e descrição); o valor continua sendo digitado. |
| 3 | Trocar `prompt()`/`confirm()` por janela do app | Verdade: cerca de 30 lugares (Contas, Ajustes, metas, conta na nuvem). No iPhone instalado eles ficam feios e às vezes somem. | ✅ Entra aos poucos, começando pelos que pedem valor (saldo, fatura, investimento, CDI). Uma janela só, reaproveitada. |
| 4 | "Ações de hoje" no Início | Metade já existe: entrada prevista e racha já têm "Recebi" no Início. Falta a conta fixa que vence hoje ou amanhã com "Paguei". | ✅ Entra: só a parte que falta (conta fixa vencendo). |
| 5 | Busca geral | Já estava na lista (item 6 do Mercado Pago/C6). Hoje tem busca na Análise e no glossário. | 🕒 Depois, como já estava. |
| 6 | Repetição semanal e quinzenal | Já estava na lista (item 1, em 1º lugar). | ✅ Entra (já ia entrar). |
| 7 | Dinheiro em garantia e prazo de resgate | O prazo de resgate (D+0, D+30…) **já existe** na ficha do investimento (2.8.5). A garantia do cartão já estava na lista (item 4). | ✅ Entra a garantia (já ia). Novo: o C.A.O.S. usar o prazo de resgate quando falar de reserva de emergência. |
| 8a | Senha ou biometria pra abrir o app | Já está nas Ideias (nº 10). Mexe em segurança: precisa do ok do JF e de cuidado (quem esquece a senha não pode perder os dados). | 🕒 Depois. |
| 8b | Lembrete de backup pra quem usa sem conta | Não existe. Quem não tem conta perde tudo se limpar o navegador. | ✅ Entra: aviso leve a cada 30 dias (só pra quem não tem conta), com o botão do backup. |
| 9 | Pausar avatar escondido | **Já existe** desde 13/11: o avatar para quando a tela está escondida ou ele não aparece, e acessório escondido não anima (lição da 2.8.1.2). | ❌ Não entra (já tem). Fica a medição de sempre com a CPU 4x mais lenta antes de publicar avatar novo. |
| 10 | Dividir os arquivos grandes | Verdade que cresceram (`conversa.js` 5.114 linhas). Mas dividir tudo de uma vez é muito risco de quebrar e não muda nada pra quem usa. | 🕒 Aos poucos: quando uma parte for mexida, ela sai pro próprio arquivo (como foi o corte do `app.js` em `js/telas/` em 16/11). |
| 11 | Proxy local / liberar localhost no servidor | Não existe `server.js`; o teste usa `http-server`, e o Mercado e as Notícias já têm teste com servidor de mentira. Liberar localhost no servidor de verdade abriria uma porta à toa. | ❌ Não entra. |

**Ordem pra rodada de quinta (a partir das 18h) e sexta:** 8b (backup), 1 (carteira em 1 toque), 4 (Paguei no Início),
6 (semanal/quinzenal), 3 (janelas do app, começando pelas de valor), 2 (atalhos), 7 (garantia).
