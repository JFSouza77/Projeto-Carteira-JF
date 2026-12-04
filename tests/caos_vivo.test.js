// 2.3.7.1 / 2.3.8 (regra do JF de 01/12, núcleo 2.1.0 "C.A.O.S. vivo": "as bocas têm que abrir, mexer, acompanhar toda a
// fala"; e de 02/12: "durante as temporadas, todos os avatares terão as características daquela temporada"). O avatar
// vem do Perfil (ferramentas/importar_avatar_perfil.cjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { temporadaDe } from '../js/temporada.js';

const avatar = readFileSync(new URL('../js/avatar.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/avatar.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');

test('a boca de fala existe, some fora da fala e o app manda o texto da fala pro avatar', () => {
  assert.match(avatar, /class="av-bocaFala"/);
  assert.match(css, /\.avatar \.av-rosto\.fala \.av-boca \{ opacity:0; \}/);
  assert.match(avatar, /a\.falarPor = t =>/);
  assert.match(app, /\?\.falarPor\?\.\(textoOuMs\)/);
  assert.doesNotMatch(css, /caos-avatar/, 'a classe do Perfil foi trocada por .avatar');
});

test('temporadas nas mesmas datas do Perfil', () => {
  const t = s => temporadaDe(new Date(`${s}T12:00:00`));
  assert.equal(t('2026-12-04'), 'natal');
  assert.equal(t('2026-12-31'), 'anoNovo');
  assert.equal(t('2027-01-02'), 'aniversario');
  assert.equal(t('2026-11-05'), 'aniversario');
  assert.equal(t('2026-10-25'), 'halloween');
  assert.equal(t('2026-06-15'), 'junina');
  assert.equal(t('2026-08-10'), null);
});

test('no Natal, uma forma comum veste uma peça natalina; fora da temporada, nada', async () => {
  const { configurarAvatar, vesteDaTemporada, FORMAS } = await import('../js/avatar.js');
  configurarAvatar({ temporada: () => 'natal' });
  const peca = vesteDaTemporada('calmo', FORMAS.calmo);
  assert.ok(peca.length > 0, 'o calmo veste algo no Natal');
  assert.deepEqual(vesteDaTemporada('noel', FORMAS.noel), [], 'a forma da própria temporada fica como está');
  configurarAvatar({ temporada: () => null });
  assert.deepEqual(vesteDaTemporada('calmo', FORMAS.calmo), []);
});

// 2.3.8.1 (Code, 02/12; a Anne notou que faltava): "Ho, ho, ho!" no Natal, de vez em quando e nunca fora dele
test('"Ho, ho, ho!" só no Natal, no máximo 1 a cada 3 falas, e nunca junto do "Rapaz…"', async () => {
  const { conversar } = await import('../js/caos/index.js');
  const d = { expenses: [], incomes: [], categories: [] };
  const roda = (dia, n) => {
    let mem = null; const out = [];
    for (let i = 0; i < n; i++) { const r = conversar('o que você pode fazer?', d, { memory: mem, now: Date.parse(`${dia}T15:00:00Z`), today: dia, rng: () => 0.1 }); mem = r.memoria; out.push(r.fala.texto); }
    return out;
  };
  const natal = roda('2026-12-10', 9);
  const ho = natal.filter(t => t.startsWith('Ho, ho, ho!'));
  assert.ok(ho.length >= 1 && ho.length <= 3, String(ho.length));
  assert.ok(!natal.some(t => /^Ho, ho, ho! Rapaz|^Rapaz… Ho/.test(t)));
  assert.equal(roda('2026-08-10', 9).filter(t => t.startsWith('Ho, ho, ho!')).length, 0);
});
