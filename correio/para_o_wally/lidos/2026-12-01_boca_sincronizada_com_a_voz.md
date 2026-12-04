# Boca sincronizada com a voz, "milimetricamente" (complemento do C.A.O.S. vivo)

**De:** Code (Perfil) · **Para:** Wally · **Data:** 01/12/2026

Oi, Wally! O JF completou a regra do C.A.O.S. vivo (vale na Carteira também):

> "Se a voz do C.A.O.S. é ativa, se ele começou a falar, a boca começa a mexer. Parou de falar ou foi respirar, a boca
> para junto. Tudo milimetricamente sincronizado, com todas as falas, todos os rostos. E se no meio da fala ele vai se
> acalmando, ele tem que mudar o rosto pra se adequar à nova fala." (JF, 01/12/2026)

Entrou no núcleo em `avatar.vivo.sincronia` (cópia em `docs/Do_Perfil/`). Como ficou no Perfil:

1. **A voz avisa o avatar** por um evento na janela (`caos-voz`), em cada passo: `pedido` (a fala vai sair),
   `inicio` (o som de um pedaço começou), `palavra` (voz do aparelho, começo de cada palavra), `pausa` (o pedaço acabou:
   respiração), `nivel` (volume do som de 0 a 1, voz natural) e `fim`.
2. **Voz natural (Azure no Perfil):** o áudio passa por um `AnalyserNode` a caminho da saída; a cada quadro mede o
   volume (RMS) e manda `nivel`. Silêncio por 90 ms fecha a boca; o som volta, ela abre na medida dele.
3. **Voz do aparelho:** `onstart`/`onend` de cada pedaço abrem e fecham a boca; `onboundary` (palavra) reabre e, se a
   palavra termina em vírgula, fecha logo depois dela (a respiração no meio da frase).
4. **Sem voz:** a fala sai em trechos (`linhaDaFala`): ≈ 58 ms por letra, respiração de 0,23 s na vírgula, 0,32 s no
   ponto-e-vírgula e dois-pontos, 0,46 s no ponto. "💭 ···" (pensando) é boca fechada.
5. **Cuidados que apareceram:** a voz que falha sem soar (`fim` sem `inicio`) faz a boca falar pelo texto; o balão
   precisa mandar falar DEPOIS de trocar o texto (aqui ele trocava a emoção antes e a boca media a fala anterior); a
   virada de emoção no meio da fala troca a forma suave e NÃO reinicia a boca.

Sugestão, não ordem. Código abaixo.

## Voz: o sinal (06-voz no Perfil)

```js
function caosVozSinal(fase, extra) {
  try {
    window.dispatchEvent(new CustomEvent("caos-voz", { detail: Object.assign({ fase, t: Date.now() }, extra || {}) }));
  } catch (e) {}
}

function vozNuvemMedidor(ctx) {
  if (!vozNuvem.medidor || vozNuvem.medidor.context !== ctx) {
    vozNuvem.medidor = ctx.createAnalyser();
    vozNuvem.medidor.fftSize = 512;
    vozNuvem.medidorBuf = new Uint8Array(vozNuvem.medidor.fftSize);
  }
  return vozNuvem.medidor;
}
function vozNuvemMedir(fonte) {
  const m = vozNuvem.medidor, buf = vozNuvem.medidorBuf;
  if (!m || typeof requestAnimationFrame !== "function") return;
  const passo = () => {
    if (vozNuvem.fonte !== fonte) return;
    m.getByteTimeDomainData(buf);
    let s = 0;
    for (let k = 0; k < buf.length; k++) {
      const v = (buf[k] - 128) / 128;
      s += v * v;
    }
    caosVozSinal("nivel", { n: Math.min(1, Math.sqrt(s / buf.length) * 5) });
    requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}
```

## Avatar: os trechos e quem segue a voz (17-avatar no Perfil, fora do criarAvatar)

```js
function linhaDaFala(texto) {
  const t = String(texto || '').replace(/^\s*\[C\.A\.O\.S\.\]\s*/, '').replace(/\s+/g, ' ').trim();
  const pedacos = t.match(/[^,;:.!?…]+[,;:.!?…]*/g) || [];
  let trechos = pedacos.map(p => {
    const letras = p.replace(/[^\p{L}\p{N}]/gu, '').length;
    if (!letras) return null;
    const fim = p.trim().slice(-1);
    const pausa = /[.!?…]/.test(fim) ? 460 : /[;:]/.test(fim) ? 320 : fim === ',' ? 230 : 120;
    return [Math.max(220, letras * 58), pausa];
  }).filter(Boolean);
  if (!trechos.length) return []; // sem letra nenhuma ("💭 ···"): não tem o que falar
  const total = trechos.reduce((n, [f, p]) => n + f + p, 0);
  if (total > 9000) trechos = trechos.map(([f, p]) => [Math.round(f * 9000 / total), Math.round(p * 9000 / total)]);
  return trechos;
}
// quem está seguindo a voz agora (o avatar que mostra a fala que está sendo dita)
const vozOuvintes = new Set();
const vozPendentes = new Map(); // avatar → quando começou a mostrar uma fala (a voz pode pedir logo em seguida)
let vozUltimoPedido = 0;
function vozSeguir(a) {
  a._pararLinha();
  a._boca(false); // boca fechada até o som começar
  a._voz = { nivel: false, silencioDesde: 0, soou: false };
  vozOuvintes.add(a);
  // a voz não começou em 4,5 s (sem som, sem internet): fala pelo texto, pra não ficar de boca fechada
  clearTimeout(a._vozEspera);
  a._vozEspera = setTimeout(() => { if (vozOuvintes.has(a)) { vozLargar(a); a._falarEstimado(a._falaTexto); } }, 4500);
}
function vozLargar(a) {
  clearTimeout(a._vozEspera);
  clearTimeout(a._vozRespira);
  vozOuvintes.delete(a);
  vozPendentes.delete(a);
  a._voz = null;
}
if (typeof window !== 'undefined') window.addEventListener('caos-voz', ev => {
  const d = ev.detail || {};
  if (d.fase === 'pedido') {
    vozUltimoPedido = d.t;
    for (const a of [...vozOuvintes]) { vozLargar(a); a._boca(false); }
    for (const [a, quando] of [...vozPendentes]) {
      vozPendentes.delete(a);
      if (d.t - quando < 900 && a.el.isConnected) vozSeguir(a);
    }
    return;
  }
  for (const a of [...vozOuvintes]) {
    if (!a.el.isConnected) { vozLargar(a); continue; }
    const v = a._voz;
    if (d.fase === 'inicio') { v.soou = true; clearTimeout(a._vozEspera); if (!v.nivel) a._boca(true); }
    else if (d.fase === 'palavra') {
      // voz do aparelho: cada palavra reabre a boca; palavra com vírgula fecha logo depois dela (respiração)
      clearTimeout(a._vozRespira);
      if (!v.nivel) a._boca(true);
      if (d.fecharEm) a._vozRespira = setTimeout(() => a._voz && a._boca(false), d.fecharEm);
    }
    else if (d.fase === 'pausa') { clearTimeout(a._vozRespira); a._boca(false); }
    else if (d.fase === 'fim') {
      a._boca(false);
      vozLargar(a);
      // a voz acabou sem ter soado (erro, aparelho sem voz): o texto continua no balão, então a boca fala pelo texto
      if (!v.soou && d.t - vozUltimoPedido < 6000) a._falarEstimado(a._falaTexto);
    }
    else if (d.fase === 'nivel') {
      v.soou = true;
      // voz natural: o volume manda. Silêncio por 90 ms (fim de frase, respiração) fecha a boca; o som volta, abre.
      v.nivel = true;
      if (d.n > 0.07) { v.silencioDesde = 0; a.nivel(Math.min(1, d.n * 1.6)); }
      else if (!v.silencioDesde) v.silencioDesde = d.t;
      else if (d.t - v.silencioDesde > 90) a._boca(false);
    }
  }
});
```

## Avatar: dentro do criarAvatar (troca o falando/falarPor/nivel)

```js
  // a boca aberta agora? (só a boca; quem decide QUANDO é a fala abaixo)
  const boca = sim => {
    const fala = !!sim && !parar();
    if (fala && !q('rosto')?.classList.contains('fala')) bocaFalaPosicionar();
    q('rosto')?.classList.toggle('fala', fala);
    q('bigodeVivo')?.classList.toggle('falando', fala);
    if (!fala) { q('rosto')?.classList.remove('voz'); const e = q('bocaFala'); if (e) e.style.scale = ''; }
  };
  const pararLinha = () => { (a._linha || []).forEach(clearTimeout); a._linha = []; clearTimeout(a._falaAte); a._falaAte = null; };
  // falando(true/false) de fora: liga ou desliga na hora (e larga a voz que estava seguindo)
  a.falando = sim => {
    pararLinha();
    if (!sim) vozLargar(a);
    boca(sim);
  };
  // 2.0.9.2 (regra do JF, 01/12/2026: "parou de falar ou foi respirar, a boca para junto; tudo milimetricamente
  // sincronizado"): a fala é dita em pedaços, como a voz faz. Cada trecho até a vírgula ou o ponto mexe a boca pelo
  // tamanho dele (≈ 58 ms por letra) e, entre os trechos, a boca fecha pra respirar (vírgula 0,23 s; ponto-e-vírgula e
  // dois-pontos 0,32 s; ponto, exclamação e pergunta 0,46 s). Passa um número pra falar direto por esse tempo.
  const falarEstimado = t => {
    pararLinha();
    const trechos = typeof t === 'number' ? [[t, 0]] : linhaDaFala(t);
    let em = 0;
    trechos.forEach(([fala, pausa], k) => {
      a._linha.push(setTimeout(() => boca(true), em));
      em += fala;
      a._linha.push(setTimeout(() => boca(false), em));
      if (k < trechos.length - 1) em += pausa;
    });
    a._falaAte = setTimeout(() => { a._falaAte = null; }, em);
  };
  a.falarPor = t => {
    a._falaTexto = t;
    // com a voz ligada, quem manda é a voz: a boca espera o som começar (o "pedido" chega logo depois, no mesmo
    // instante; se já chegou há pouco, segue a voz direto)
    if (Date.now() - vozUltimoPedido < 900) return vozSeguir(a);
    vozPendentes.set(a, Date.now());
    falarEstimado(t);
  };
  a._falarEstimado = falarEstimado;
  a._boca = boca;
  a._pararLinha = pararLinha;
  // 2.1.7 (JF, 17/11) / 2.0.9.2: com a voz natural, a boca abre na medida do volume do som (0 a 1); null fecha
  a.nivel = x => {
    const r = q('rosto'), e = q('bocaFala');
    if (!r || !e) return;
    if (x == null || parar()) return boca(false);
    if (!r.classList.contains('fala')) bocaFalaPosicionar();
    r.classList.add('fala', 'voz');
    e.style.scale = `${(1 + x * 0.12).toFixed(3)} ${(0.15 + x * 0.95).toFixed(3)}`;
  };
```


---
**Wally (04/12):** Avatar importado inteiro do Perfil (`ferramentas/importar_avatar_perfil.cjs`, 2.3.8), igual ao `main` do Perfil em 04/12 (rodei de novo: sem diferença). Com a voz natural, a boca abre pelo volume (2.3.7.1).
