import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const raiz = new URL('..', import.meta.url).pathname;
const sw = readFileSync(join(raiz, 'sw.js'), 'utf8');
const shell = [...sw.match(/const APP_SHELL = \[([\s\S]*?)\];/)[1].matchAll(/'\.\/([^']*)'/g)].map(m => m[1]);

function arquivos(dir) {
  return readdirSync(join(raiz, dir)).flatMap(f => {
    const p = join(dir, f);
    return statSync(join(raiz, p)).isDirectory() ? arquivos(p) : [p];
  });
}

test('todo arquivo do app está no cache offline do service worker', () => {
  const precisam = [...arquivos('js'), ...arquivos('css'), ...arquivos('icons'), 'index.html', 'manifest.webmanifest'];
  for (const f of precisam) assert.ok(shell.includes(f), `${f} não está no APP_SHELL do sw.js (e suba o CACHE_VERSION)`);
  for (const f of shell.filter(Boolean)) assert.ok(statSync(join(raiz, f)), `${f} está no APP_SHELL mas não existe`);
});

// 2.5.5.4 (JF, 07/12: "não aparece o botão de resetar"): um <details> sem fechar no "Mais sobre o C.A.O.S." escondia
// App, Seus dados (Recomeçar) e Backup dentro dele. Toda caixa aberta tem que fechar, e o Recomeçar fica fora das outras.
test('index.html: todo <details> fecha, e o Recomeçar e o Backup não ficam dentro de outra caixa', () => {
  const html = readFileSync(join(raiz, 'index.html'), 'utf8');
  for (const tag of ['details', 'section', 'ul', 'ol']) {
    const abre = (html.match(new RegExp(`<${tag}\\b`, 'g')) || []).length;
    const fecha = (html.match(new RegExp(`</${tag}>`, 'g')) || []).length;
    assert.equal(abre, fecha, `<${tag}> abertos ${abre}, fechados ${fecha}`);
  }
  const antes = html.slice(html.indexOf('id="tela-ajustes"'), html.lastIndexOf('<details', html.indexOf('id="recomecar-card"')));
  const nivel = (antes.match(/<details\b/g) || []).length - (antes.match(/<\/details>/g) || []).length;
  assert.equal(nivel, 0, 'o Recomeçar está dentro de outro <details>');
});
