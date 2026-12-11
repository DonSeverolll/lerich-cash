/**
 * Exportação CSV padrão do site: separador `;` e BOM UTF-8, para o Excel em
 * português abrir com acentos e colunas certas.
 */

function celula(valor: string | number): string {
  const texto = String(valor);
  return /[";\n\r]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto;
}

export function baixarCsv(nomeArquivo: string, cabecalho: string[], linhas: Array<Array<string | number>>) {
  const conteudo = [cabecalho, ...linhas].map((linha) => linha.map(celula).join(';')).join('\r\n');
  const blob = new Blob(['﻿', conteudo], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();

  // Revogar na hora cancela o download em alguns navegadores.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** `aaaa-mm-dd` de hoje, para compor o nome do arquivo. */
export function hojeIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Número no formato brasileiro, sem símbolo de moeda: 1234.5 -> "1234,50". */
export function numeroCsv(valor: number): string {
  return valor.toFixed(2).replace('.', ',');
}
