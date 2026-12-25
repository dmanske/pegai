// Nome dos arquivos de um post: "<data> <começo da legenda> [<código>]". Separado de cliente.ts
// para ter teste: o Chrome RECUSA o download quando o nome tem caractere que ele não aceita.
import type { Post } from "../shared/types.ts";

/** "O melhor bolo 🍰 #receita" → "O melhor bolo" (até ~50 letras, sem palavra solta no fim). */
export function tituloDaLegenda(legenda: string): string {
  // invisíveis (espaço de largura zero, hífen mole, marcas de direção, tags de emoji) saem; controle vira espaço.
  // O Chrome recusa o download com qualquer um deles no nome.
  const limpa = (legenda || "").replace(/\p{Cf}/gu, "").replace(/[^\P{Cc}\n]/gu, " ");
  const linha = limpa.split("\n").map((l) => l.trim()).find((l) => l.replace(/[#@]\S+/g, "").trim()) ?? "";
  let titulo = linha
    .replace(/[#@]\S+/g, " ")                                                       // hashtags e menções
    .replace(/\p{Extended_Pictographic}|\p{Emoji_Modifier}|[\u200d\ufe0f]/gu, " ") // emojis
    .replace(/[<>:"/\\|?*\u0000-\u001f[\]]+/g, " ")                               // proibidos em arquivo (e os colchetes do código)
    .replace(/\s+/g, " ").trim().replace(/[.,;:!\-–—\s]+$/u, "");
  const letras = [...titulo]; // por letra inteira: cortar no meio de um emoji ou letra enfeitada deixa um nome inválido
  if (letras.length > 50) {
    const corte = letras.slice(0, 50).join("");
    const espaco = corte.lastIndexOf(" ");
    titulo = (espaco > 25 ? corte.slice(0, espaco) : corte).replace(/[.,;:!\-–—\s]+$/u, "");
  }
  const SOLTAS = /\s+(e|ou|de|da|do|das|dos|a|o|as|os|um|uma|uns|umas|com|sem|para|pra|por|em|no|na|nos|nas|que|se|ao|à)$/iu;
  while (SOLTAS.test(titulo)) titulo = titulo.replace(SOLTAS, "").replace(/[.,;:!\-–—\s]+$/u, "");
  return titulo;
}

/** "2026-10-11" no fuso de quem baixa. (toISOString é UTC: um post das 22h no Brasil saía com a data do dia seguinte.) */
function dataLocal(d: Date): string {
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

/** "2026-10-11 O melhor bolo [CxYz123AbcD]" — o código no fim: nome único, acha o original e o "já baixado". */
export function nomeDoPost(post: Post): string {
  const data = dataLocal(post.postadoEm ? new Date(post.postadoEm) : new Date());
  const titulo = tituloDaLegenda(post.legenda) || `${post.origem === "story" ? "story" : post.origem === "pin" ? "pin" : "post"} de @${post.autor}`;
  return `${data} ${titulo} [${post.codigo}]`.normalize("NFC").replace(/[<>:"/\\|?*]|\p{Cc}|\p{Cf}|\p{Cs}/gu, " ").replace(/\s+/g, " ").trim();
}

/** Reserva: o caminho só com letras simples, quando o Chrome recusa o nome ("Invalid filename"). */
export function caminhoPadrao(caminho: string): string {
  const partes = caminho.split("/"); // só a pasta do post e o arquivo: as de cima já são nossas e podem ter acento
  return partes.map((parte, i) => i < partes.length - 2 ? parte :
    parte.normalize("NFD").replace(/[^A-Za-z0-9 ._\-[\]()@]+/g, "").replace(/\s+/g, " ").replace(/^[ .]+|[ .]+$/g, "") || "x",
  ).join("/");
}
