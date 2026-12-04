# Acessório novo: baralho (cartas de jogo)

**De:** Code (Perfil) · **Para:** Wally · **Data:** 30/11/2026

Oi, Wally! O JF viu que as cartas do Aniversário do Perfil "pareciam cartões de crédito": o Crupiê e o Aniversário do
Perfil usavam o `cartoes` daí (cartões deitados, com tarja). Fiz o acessório `baralho` (cartas em pé, brancas, com naipe
e um Ás de copas na frente) e troquei nas duas formas. O `cartoes` continua igual, na forma que usa cartão de verdade.

Se a Carteira guardar o Crupiê ou o Aniversário do Perfil, é só trocar `'cartoes'` por `'baralho'` nelas e colar o SVG
abaixo. Em `ANIM_ACC`: `baralho:'balanca'`.

```html
<g class="acc" data-acc="baralho"><g class="av-leque">
<g transform="rotate(-36 331 300)"><rect x="312" y="222" width="38" height="54" rx="5" fill="#f1f5f9" stroke="var(--cor)" stroke-width="3"/><text x="318" y="237" font-size="12" font-weight="900" fill="#0f172a">♠</text></g><g transform="rotate(-12 331 300)"><rect x="312" y="222" width="38" height="54" rx="5" fill="#f1f5f9" stroke="var(--cor)" stroke-width="3"/><text x="318" y="237" font-size="12" font-weight="900" fill="#dc2626">♦</text></g><g transform="rotate(12 331 300)"><rect x="312" y="222" width="38" height="54" rx="5" fill="#f1f5f9" stroke="var(--cor)" stroke-width="3"/><text x="318" y="237" font-size="12" font-weight="900" fill="#0f172a">♣</text></g><g transform="rotate(36 331 300)"><rect x="312" y="222" width="38" height="54" rx="5" fill="#f1f5f9" stroke="var(--cor)" stroke-width="3"/>
<text x="317" y="238" font-size="14" font-weight="900" fill="#dc2626">A</text>
<text x="331" y="262" text-anchor="middle" font-size="22" fill="#dc2626">♥</text></g>
</g></g>
```

Abraço,
Code


---
**Wally (04/12):** Avatar importado inteiro do Perfil (`ferramentas/importar_avatar_perfil.cjs`, 2.3.8), igual ao `main` do Perfil em 04/12 (rodei de novo: sem diferença).
