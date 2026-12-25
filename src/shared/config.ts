// Valores configuráveis num lugar só.

export const CONFIG = {
  /**
   * Pasta dentro de Downloads (sem acento: evita problema em alguns programas). Dá para trocar no popup.
   * Até a 1.0.0 era "Pegai", o mesmo nome da pasta da extensão descompactada: os downloads caíam no meio dos
   * arquivos da extensão. Quem ainda tem "Pegai" gravado passa para esta (ver `pastaAntiga`).
   */
  pastaBasePadrao: "Pegai Downloads",
  /** Nome padrão da 1.0.0, trocado automaticamente pelo novo. */
  pastaAntiga: "Pegai",
  /** Subpastas da pasta geral. A árvore é montada em download/pastas.ts. */
  pastaInstagram: "Instagram",
  pastaPinterest: "Pinterest",
  /** Caixa de entrada de cada rede. O "0" a deixa sempre no alto. */
  pastaChegando: "0 - Chegando",
  /** Pinterest: o botão fica na borda ESQUERDA da foto, a `topo` px de cima (no meio, se a foto for baixa).
   *  Os cantos já são usados pelo próprio Pinterest (o de cima à direita é o do "Salvar"). */
  botaoPinterest: { lado: "esquerda", topo: 64 },
  /** Esperas entre as novas tentativas (429, 5xx, rede), em ms. */
  esperasNovaTentativa: [2_000, 5_000, 30_000],
  /** Quantos posts o histórico guarda (os mais antigos saem). */
  limiteHistorico: 2_000,
  /** Quantos aparecem no popup. */
  ultimosNoPopup: 20,
  /** Quanto tempo o check verde fica no botão, em ms. */
  tempoPronto: 3_000,
  /** Atraso da dica ao passar o mouse, em ms. */
  atrasoDica: 250,
  /** Menor altura (px) para uma imagem/vídeo contar como mídia de post. */
  alturaMinimaMidia: 150,
  /** Coleção salva: pausa entre um post e outro, em ms (evita o 429 do Instagram). */
  pausaEntrePostsColecao: 1_500,
  /** Coleção salva: espera quando o Instagram limita (429), em ms, e quantas vezes tenta. */
  esperaLimiteColecao: 30_000,
  tentativasLimiteColecao: 3,
  /** Pinterest, "Baixar todos": pausa entre um pin e outro, em ms; quantos pins por vez (a busca e o
   *  início não têm fim); e quantas roladas sem pin novo até considerar que a página acabou. */
  pausaEntrePins: 1_500,
  limiteBaixarTodos: 200,
  voltasSemPinNovo: 4,
} as const;

/** Chaves do chrome.storage.local. */
export const CHAVES = {
  historico: "historico",
  pastaBase: "pastaBase",
} as const;
