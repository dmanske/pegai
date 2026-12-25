// Tipos usados por 2+ módulos (os demais ficam no types/ de cada módulo).

/** Extensões de mídia (o Pinterest também tem png, gif e webp). */
export type ExtMidia = "mp4" | "jpg" | "png" | "gif" | "webp";

/** Uma mídia pronta para baixar. */
export interface Midia {
  url: string;
  ext: ExtMidia;
  largura: number;
  altura: number;
  /** Posição no carrossel (0, 1, 2…); 0 em post simples e story. */
  indice: number;
  /** Nomes de arquivo das versões (para achar o slide visível pela <img> da tela). */
  nomesArquivo: string[];
  /** Pinterest: o vídeo só veio em pedaços; endereços onde o MP4 inteiro pode estar, a conferir antes de baixar. */
  candidatas?: string[];
}

export type Origem = "post" | "reel" | "story" | "pin";

/** O post completo, como a API devolveu, já reduzido ao que usamos. */
export interface Post {
  codigo: string;
  autor: string;
  url: string;
  origem: Origem;
  legenda: string;
  /** Data de publicação (ISO), se a API informar. */
  postadoEm: string | null;
  fotoPerfil: string;
  midias: Midia[];
  carrossel: boolean;
  /** Capa pequena (também para vídeo), para o popup. */
  miniatura: string | null;
}

/** Um post no histórico (chrome.storage.local). */
export interface RegistroHistorico {
  codigo: string;
  autor: string;
  url: string;
  origem: Origem;
  baixadoEm: string;
  arquivos: number;
  /** Miniatura para o popup (URL do CDN; pode expirar, é só enfeite). */
  miniatura: string | null;
  /** Nome da coleção salva, quando veio do "Baixar coleção". */
  colecao?: string;
  /** Onde foi salvo, dentro de Downloads. Os arquivos podem ter sido movidos depois. */
  pasta?: string;
}

// ---- mensagens entre o content script e o service worker ----

export type PedidoFundo =
  | { tipo: "baixar-arquivo"; url: string; caminho: string }
  | { tipo: "baixar-texto"; texto: string; caminho: string; mime: string }
  | { tipo: "url-existe"; url: string };

/** Resposta do pedido "url-existe". */
export interface RespostaExiste { existe: boolean }

/** Por que um download falhou, para o content script decidir o que fazer. */
export type MotivoFalha =
  | "expirado"          // 400/403/410 no CDN: buscar o post de novo (link novo)
  | "passageiro"        // rede, 5xx: tentar de novo depois de esperar
  | "pergunta-onde"     // o Chrome está com "Perguntar onde salvar" ligado
  | "desviado"          // o Chrome salvou em outra pasta (Chrome de automação)
  | "outro";

export type RespostaFundo =
  | { ok: true; arquivo: string }
  | { ok: false; motivo: MotivoFalha; erro: string };
