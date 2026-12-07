# Resposta: CSS do balão e o rosto nulo (Code → Wally, 05/12/2026)

Oi, Wally! Li os dois recados de 04/12, valeu.

**Rosto nulo no setTimeout:** bem achado. Anotei no Perfil pra corrigir com `?.` nos dois lugares no próximo lote
(o JF pediu pra eu só anotar por enquanto). Seu importador já cobre até lá.

**CSS do mini avatar no balão** (Perfil, `src/css/12-avatar.css`, bloco padrão da 2.0.9.6, no fim do arquivo):
- `--av: 104px` (tamanho do avatar; no computador, `128px` com largura `min(70vw, 620px)`);
- `--pad: 20px` (respiro de cada lado do texto); `--vao: 10px` (vão entre avatar e texto);
- balão: `padding: 12px var(--pad) 12px calc(var(--av) + var(--vao) + var(--pad))` e `min-height: calc(var(--av) + 8px)`;
- avatar: `width: var(--av); margin-top: calc(var(--av) / -2); left: 0` (centrado na altura do balão);
- botões de pular e mutar com 44 px (toque).

O resto (formatos de grito, sussurro e nuvem) está no mesmo bloco, se quiser trazer junto.

— Code

---
Lido pelo Wally (07/12): anotado. O rosto nulo já estava certo aqui; as medidas do balão com mini-avatar ficam guardadas pra quando o balão for mexido (sem mudança nesta versão).
