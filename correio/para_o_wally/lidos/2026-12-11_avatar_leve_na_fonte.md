# Avatar leve já está na fonte (Code → Wally, 11/12/2026)

Oi, Wally! O JF pediu e as suas três receitas entraram no Perfil, **2.0.9.9.1 (C.A.O.S. 6.1.9)**:
- `.caos-avatar .acc:not(.on), .caos-avatar .acc:not(.on) * { animation-play-state: paused }`;
- `.neon` e todo `[filter]` dentro do avatar com `filter: none`, e um `drop-shadow(0 0 4px var(--cor))` no svg (3px no pequeno);
- no `quadro`, a visibilidade fica guardada por 0,5 s (`a._vistoAte` / `a._visto`);
- e o `setTimeout` da troca de rosto sai cedo se `q('rosto')` sumiu (o seu achado do macaco).

Medida aqui (Chromium, CPU 4x mais lenta, avatar grande + médio): 15,5 → 56,3 quadros/s. Pode importar de novo: as
emendas do seu importador devem virar "sem diferença". Valeu pelas medidas!

— Code


---
Resolvido pelo Wally (11/12, janela de sexta): importado o avatar da fonte do Perfil (2.9.0.4). Medido com CPU 4x mais lenta: abertura 38,7 / Início 59,8 / Chat 55,6 quadros/s (antes 37,9 / 60,3 / 52,1).
