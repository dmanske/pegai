// A árvore das pastas, num lugar só. Baixar é sempre igual: tudo cai na caixa de entrada da rede.
// Separar por assunto fica para depois (à mão ou com outra ferramenta).
//   <pasta geral>/Instagram/0 - Chegando/@perfil - título [código]/     a extensão salva aqui
//   <pasta geral>/Instagram/<Assunto>/...                               o que for organizado depois
//   <pasta geral>/Pinterest/...                                         igual
import { CONFIG } from "../shared/config.ts";
import type { Post } from "../shared/types.ts";
import { tituloDaLegenda } from "./nome.ts";

/** Nome legível de UMA pasta (mantém acentos e espaços). */
const pastaLegivel = (s: string): string =>
  String(s || "").normalize("NFC").replace(/[^\p{L}\p{N} ._-]+/gu, "_").replace(/\s+/g, " ").trim().replace(/^[. ]+|[. ]+$/g, "");

/** Pasta geral digitada no popup: aceita subpastas ("Meus vídeos/Referências") e nunca sai do Downloads. */
export function pastaGeral(s: string): string {
  return String(s || "").split(/[\\/]+/).map(pastaLegivel).filter(Boolean).join("/") || CONFIG.pastaBasePadrao;
}

/** Caixa de entrada da rede: tudo o que se baixa cai aqui. */
export const chegando = (geral: string, rede: "instagram" | "pinterest"): string =>
  `${pastaGeral(geral)}/${rede === "pinterest" ? CONFIG.pastaPinterest : CONFIG.pastaInstagram}/${CONFIG.pastaChegando}`;

const perfil = (s: string): string => String(s || "").replace(/[^\w.-]+/g, "_").replace(/^\.+|\.+$/g, "") || "x";

/** "@padaria.exemplo - Bolo de cenoura fofinho [CxYz123AbcD]". O código evita que dois posts parecidos caiam na mesma pasta. */
export function nomeDaPasta(post: Post): string {
  const titulo = tituloDaLegenda(post.legenda) || (post.origem === "story" ? "story" : post.origem === "pin" ? "pin" : "post");
  return `@${perfil(post.autor)} - ${titulo} [${post.codigo}]`.normalize("NFC").replace(/[<>:"/\\|?*]|\p{Cc}|\p{Cf}|\p{Cs}/gu, " ").replace(/\s+/g, " ").trim();
}

export const pastaDoPost = (geral: string, post: Post): string =>
  `${chegando(geral, post.origem === "pin" ? "pinterest" : "instagram")}/${nomeDaPasta(post)}`;
