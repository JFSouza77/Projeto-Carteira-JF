import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 2.8.1.1 (JF, 08/12: "a tela inicial dá umas travadinhas"): no celular simulado, o Início caía pra ~18 quadros por
// segundo. Causas: ~190 animações de acessórios escondidos rodando sempre, o laço do avatar forçando o navegador a
// recalcular a tela a cada quadro e os retratos do Chat com ~880 peças cada. Este teste segura as 3 correções
// (e avisa se uma importação do avatar do Perfil apagar a do laço).
const ler = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('2.8.1.1: acessório escondido fica parado (CSS da Carteira, fora do avatar.css importado)', () => {
  assert.match(ler('css/styles.css'), /\.avatar \.acc:not\(\.on\), \.avatar \.acc:not\(\.on\) \* \{ animation-play-state: paused; \}/);
});

test('2.8.1.2: um brilho só no avatar inteiro (o Safari do iPhone desenhava ~350 filtros a cada quadro)', () => {
  const css = ler('css/styles.css');
  assert.match(css, /\.avatar svg \.neon \{ filter: none; \}/);
  assert.match(css, /\.avatar svg \{ filter: drop-shadow\(0 0 3px var\(--cor\)\); \}/);
});

test('2.8.1.1: o laço do avatar não pergunta "estou na tela?" a cada quadro', () => {
  const av = ler('js/avatar.js');
  assert.match(av, /a\._vistoAte = agora \+ 500/);
  assert.match(ler('ferramentas/importar_avatar_perfil.cjs'), /_vistoAte/, 'a importação reaplica a correção');
});

test('2.8.1.1: o retrato do balão antigo leva só os acessórios que aparecem', () => {
  assert.match(ler('js/telas/chat.js'), /querySelectorAll\('\.acc:not\(\.on\)'\)\.forEach\(e => e\.remove\(\)\)/);
});
