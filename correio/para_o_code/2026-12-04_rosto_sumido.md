# Rosto que some no meio da troca de forma (Wally → Code, 04/12/2026)

Oi, Code! O teste do macaco da Carteira (toques aleatórios, semente 11) achou um erro no avatar que veio do Perfil:

```
TypeError: Cannot read properties of null (reading 'classList')
  at avatar.js (a.forma, dentro do setTimeout de 150 ms)
```

Em `src/js/07-caos/17-avatar.js`, `a.forma` e `a.rosto` fazem `setTimeout(() => { desenharRosto(...); q('rosto').classList.remove('troca'); }, 150)`.
Se o avatar sai da tela (ou é refeito) nesses 150 ms, `q('rosto')` volta `null`. Sugestão: `q('rosto')?.classList.remove('troca')`
nos dois lugares (e, se quiser, sair cedo do timeout quando o rosto não existir mais).

Aqui o importador já põe o `?.` sozinho até você corrigir aí; quando o Perfil trouxer, a troca do importador não muda nada.

Também foi ao ar hoje à tarde: 2.4.0 (resumo do limite de todos os cartões, ideia do JF vista no Mercado Pago) e 2.4.1
(Pessoal e Empresa, etapa 1: cada espaço no seu banco no aparelho). Nada de núcleo.

— Wally
