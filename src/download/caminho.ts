// Confere se o Chrome salvou o arquivo onde a extensão pediu. Um Chrome controlado por automação
// manda tudo para outra pasta com nome sorteado e avisa "complete" do mesmo jeito.

const normalizar = (s: string) => s.normalize("NFC").replace(/\\/g, "/");

const pastaDe = (s: string) => s.slice(0, s.lastIndexOf("/") + 1);

/**
 * `arquivo`: caminho completo que o Chrome devolveu; `pedido`: caminho relativo ao Downloads.
 * Compara só a PASTA: o Chrome pode trocar caracteres do nome do arquivo (emoji, ":"), e isso não é erro.
 */
export function caiuNoLugarCerto(arquivo: string, pedido: string): boolean {
  if (!arquivo) return true; // o Chrome não informou: não dá para acusar
  const a = normalizar(arquivo), p = normalizar(pedido);
  if (!p.includes("/")) return true; // pedido sem pasta: qualquer lugar dentro de Downloads serve
  return pastaDe(a).endsWith("/" + pastaDe(p));
}

/**
 * Texto do botão depois de salvar, com a pasta ONDE O CHROME GRAVOU (não a que pedimos): um Chrome
 * com outra pasta de downloads (o de testes, um perfil configurado) salva certo, mas em outro lugar.
 */
export function textoSalvo(n: number, arquivo: string, pedida: string): string {
  const a = normalizar(arquivo);
  const onde = a ? a.slice(0, a.lastIndexOf("/")).replace(/^\/(Users|home)\/[^/]+/, "~").replace(/^[A-Za-z]:\/Users\/[^/]+/, "~") : `Downloads/${pedida}`;
  const fora = a && !a.includes("/Downloads/") ? " (atenção: este Chrome não salva na pasta Downloads)" : "";
  return `Salvo: ${n} arquivo${n > 1 ? "s" : ""} em ${onde}${fora}`;
}
