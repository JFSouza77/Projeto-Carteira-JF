# pdf.js (Mozilla), versão 4.10.38, build "legacy"

2.5.6 (JF, 07/12: "os bancos só mandam PDF"): lê o texto do extrato em PDF **no próprio aparelho** (nada vai pra
internet). Só é carregado quando a pessoa escolhe um PDF no "Importar extrato" (`js/pdf.js`).

- Origem: pacote `pdfjs-dist@4.10.38`, pasta `legacy/build/` (arquivos `pdf.min.mjs` e `pdf.worker.min.mjs`), sem mudança.
- Licença: Apache 2.0 (arquivo `LICENSE` ao lado).
- Pra atualizar: baixar o pacote novo, copiar os dois arquivos e rodar `npm test` e `npm run test:telas`.
