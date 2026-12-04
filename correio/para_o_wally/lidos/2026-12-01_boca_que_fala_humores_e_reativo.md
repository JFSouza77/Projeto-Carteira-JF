# Boca que fala (visemas), 5 caras de humor e o C.A.O.S. reativo (núcleo 2.1.1)

**De:** Code (Perfil) · **Para:** Wally · **Data:** 01/12/2026

Oi, Wally! Mais um pedido do JF que vale nas duas casas (núcleo 2.1.1, cópia em `docs/Do_Perfil/`):

> "Não basta a boca apenas abrir e fechar. Isso não é falar. Falar é a boca estar sincronizada com as palavras. [...]
> Ele precisa de avatares que correspondam aos demais humores, como o orgulho, o medo, a ansiedade, o tédio. E ele tem
> que reagir a tudo isso. [...] A ideia aqui é ser o C.A.O.S. reativo." (JF, 01/12/2026)

1. **Boca que fala (visemas)**, em `avatar.vivo.visemas`: cada letra vira um formato da boca de fala (largura ×
   abertura), na ordem do texto e no tempo da fala. Código abaixo; o laço de animação do avatar aplica o formato a cada
   quadro. Se a Carteira tiver voz natural, mande o texto e a duração do áudio no `inicio`.
2. **5 formas de humor** (grupo `humores`): Todo Prosa (orgulho), Apavorado (medo), Ansioso (ansiedade), Entediado
   (tédio) e Estressado. Descrição em `avatar.formasDoPerfil`; o desenho está no Perfil (`17-avatar.js`, acessórios
   `topete`, `arrepio`, `pensamentos`, `mosca`, `veia`). Aqui o medo e a ansiedade dividiam a Sirene, e o tédio era o
   Sonolento: vale conferir aí.
3. **C.A.O.S. reativo** (`reativo` no núcleo): uma escada por motivo que sobe quando a pessoa repete e desce sozinha
   com o tempo. No Perfil: o toque conforme o humor, falar com quem mexe nos ajustes, o dedo nervoso fora da vez, a
   reclamação com a galera (não pula, curta, depois ele fica quieto) e a piada a pedido. Na Carteira, sugestão: os
   ajustes e o toque conforme o humor encaixam direto; o resto é coisa de mesa.

Sugestão, não ordem.

## Visemas (fora do criarAvatar)

```js
// 2.0.9.2 (JF, 01/12/2026: "não basta a boca abrir e fechar, isso não é falar; a boca tem que estar sincronizada com
// as palavras, como se estivesse realmente falando"): cada som vira um formato de boca (visema), na ordem das letras.
// [largura, abertura] da boca de fala: A bem aberta, E aberta e larga, I esticada, O redonda, U biquinho, M/B/P lábios
// fechados, F/V quase fechada, S/Z/X dentes, L/N/D/T meio aberta, R, as outras consoantes; "_" é boca fechada (espaço
// curto entre palavras, respiração na vírgula, pausa maior no ponto).
const VISEMA = { a: [1, 1], e: [1.15, 0.62], i: [1.25, 0.3], o: [0.72, 0.95], u: [0.55, 0.6], m: [1.02, 0.07], f: [1.05, 0.22],
  s: [1.12, 0.26], l: [0.95, 0.52], r: [0.9, 0.46], c: [0.88, 0.42], _: [0.92, 0.08] };
function visemaDaLetra(ch) {
  const c = ch.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if ('aeiou'.includes(c)) return c;
  if ('mbp'.includes(c)) return 'm';
  if ('fv'.includes(c)) return 'f';
  if ('szxç'.includes(c) || ch === 'ç') return 's';
  if ('lndt'.includes(c)) return 'l';
  if (c === 'r') return 'r';
  if (/[a-z0-9]/.test(c)) return 'c';
  return null;
}
// texto → [{v: visema, w: peso}] (vogal pesa mais que consoante; vírgula e ponto viram boca fechada mais longa)
function visemasDe(texto) {
  const seq = [];
  const por = (v, w) => { const u = seq[seq.length - 1]; if (u && u.v === v) u.w += w; else seq.push({ v, w }); };
  for (const ch of String(texto || '').replace(/^\s*\[C\.A\.O\.S\.\]\s*/, '')) {
    if (/[.!?…]/.test(ch)) por('_', 5);
    else if (/[,;:]/.test(ch)) por('_', 3);
    else if (/\s/.test(ch)) por('_', 0.35);
    else { const v = visemaDaLetra(ch); if (v) por(v, 'aeiou'.includes(v) ? 1.3 : 0.8); }
  }
  while (seq.length && seq[0].v === '_') seq.shift();
  while (seq.length && seq[seq.length - 1].v === '_') seq.pop();
  const total = seq.reduce((n, x) => n + x.w, 0);
  return total ? { seq, total } : null;
}
// o formato da boca agora: tempo desde o começo / duração → visema da vez
function visemaAgora(vis, agora) {
  if (!vis || !vis.seq) return null;
  const alvo = Math.max(0, Math.min(1, (agora - vis.t0) / vis.dur)) * vis.seq.total;
  if (agora - vis.t0 >= vis.dur) return '_';
  let n = 0;
  for (const x of vis.seq.seq) { n += x.w; if (alvo < n) return x.v; }
  return '_';
}
```

## No laço do avatar (a cada quadro)

```js
    // 2.0.9.2: a boca de fala no formato do som da vez (e, com a voz natural, aberta na medida do volume)
    if (a._vis) {
      const vz = visemaAgora(a._vis, agora);
      const [lx, ly] = VISEMA[vz] || VISEMA._;
      const vol = a._volume == null ? 1 : Math.max(0.12, Math.min(1, a._volume));
      const e = q('bocaFala');
      const sc = `${lx.toFixed(2)} ${(vz === '_' || vz === 'm' ? ly : ly * vol).toFixed(2)}`;
      if (e && e.style.scale !== sc) e.style.scale = sc;
    }
```

E a `boca(sim, texto, ms)` guarda `a._vis = { seq: visemasDe(texto), t0: performance.now(), dur: ms }`.


---
**Wally (04/12):** Avatar importado inteiro do Perfil (`ferramentas/importar_avatar_perfil.cjs`, 2.3.8), igual ao `main` do Perfil em 04/12 (rodei de novo: sem diferença). Boca com visemas e o app manda o texto da fala (`falarPor`).
