// Lado do content script: baixa um post arquivo por arquivo, pedindo ao service worker,
// com novas tentativas e link renovado. Onde salva (ver pastas.ts):
//   <pasta do post>/<data> <começo da legenda> [<código>][ NN].ext + .txt + info.json + perfil.jpg
// O código do post vai no nome entre colchetes: nomes não repetem e dá para achar o original.
import { CONFIG } from "../shared/config.ts";
import type { Midia, PedidoFundo, Post, RespostaExiste, RespostaFundo } from "../shared/types.ts";
import { pastaBase, registrar } from "../historico/index.ts";
import { nomeDoPost } from "./nome.ts";
import { pastaDoPost } from "./pastas.ts";

export { nomeDoPost };

/** Erro com texto pronto para mostrar no botão. */
export class ErroDownload extends Error {}

export interface Progresso { feitos: number; total: number }

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

function pedirFundo(p: PedidoFundo): Promise<RespostaFundo> {
  return chrome.runtime.sendMessage(p);
}

/** O endereço responde com um arquivo? (conferido pelo service worker, que tem a permissão do site) */
export async function urlExiste(url: string): Promise<boolean> {
  try { return ((await chrome.runtime.sendMessage({ tipo: "url-existe", url } satisfies PedidoFundo)) as RespostaExiste).existe; }
  catch { return false; }
}

/** O Chrome salvou fora da pasta pedida (acontece em Chrome controlado por automação). */
const ajudaDesviado = (arquivo: string) =>
  `Não salvou em Downloads: este Chrome mandou o arquivo para ${arquivo.replace(/[^/\\]+$/, "")} com outro nome. ` +
  "Parece um Chrome controlado por automação. Baixe pelo seu Chrome normal.";

const AJUDA_PERGUNTA = "O Chrome está perguntando onde salvar. Desligue em chrome://settings/downloads → \"Perguntar onde salvar cada arquivo\".";

/** Baixa uma mídia; em link expirado chama `renovar` para pegar a URL nova do mesmo slide. */
async function baixarMidia(m: Midia, caminho: string, renovar: () => Promise<Midia | null>): Promise<string> {
  let url = m.url;
  let renovou = false;
  for (let tentativa = 0; ; tentativa++) {
    const r = await pedirFundo({ tipo: "baixar-arquivo", url, caminho });
    if (r.ok) return r.arquivo;
    if (r.motivo === "pergunta-onde") throw new ErroDownload(AJUDA_PERGUNTA);
    if (r.motivo === "desviado") throw new ErroDownload(ajudaDesviado(r.erro));
    if (r.motivo === "expirado" && !renovou) {
      renovou = true;
      const nova = await renovar();
      if (nova) { url = nova.url; continue; }
    }
    if ((r.motivo === "passageiro" || r.motivo === "expirado") && tentativa < CONFIG.esperasNovaTentativa.length) {
      await esperar(CONFIG.esperasNovaTentativa[tentativa]);
      continue;
    }
    throw new ErroDownload(`Falhou ao salvar o arquivo (${r.erro})`);
  }
}

export interface OpcoesDownload {
  /** Baixar só estes slides (índices do carrossel). Sem isso: todos. */
  indices?: number[];
  aoProgredir?: (p: Progresso) => void;
  /** Busca o post de novo (link novo do CDN). */
  rebuscar: () => Promise<Post>;
  /** Nome da coleção salva: vai no info.json. */
  colecao?: string;
}

/** Quantos arquivos de mídia foram salvos, o caminho completo do primeiro, como o Chrome gravou, e a pasta pedida. */
export interface Salvo { total: number; arquivo: string; pasta: string }

export async function baixarPost(post: Post, op: OpcoesDownload): Promise<Salvo> {
  const nome = nomeDoPost(post);
  const pasta = pastaDoPost(await pastaBase(), post);
  const escolhidas = op.indices ? post.midias.filter((m) => op.indices!.includes(m.indice)) : post.midias;
  if (!escolhidas.length) throw new ErroDownload("Este post não tem mídia para baixar");

  const total = escolhidas.length;
  let primeiro = "";
  op.aoProgredir?.({ feitos: 0, total });
  for (const [i, m] of escolhidas.entries()) {
    // número pela posição no carrossel inteiro (o slide 3 é sempre 03, baixando um ou todos)
    const sufixo = post.midias.length > 1 ? ` ${String(m.indice + 1).padStart(2, "0")}` : "";
    const arquivo = await baixarMidia(m, `${pasta}/${nome}${sufixo}.${m.ext}`, async () => {
      const novo = await op.rebuscar();
      return novo.midias.find((x) => x.indice === m.indice) ?? null;
    });
    primeiro ||= arquivo;
    op.aoProgredir?.({ feitos: i + 1, total });
  }

  // legenda completa e info.json, ao lado da mídia
  if (post.legenda) await pedirFundo({ tipo: "baixar-texto", texto: post.legenda, caminho: `${pasta}/${nome}.txt`, mime: "text/plain" });
  const tipo = post.carrossel ? "carrossel" : escolhidas[0].ext === "mp4" ? "video" : "foto";
  const imagemDoPopup = escolhidas.find((m) => m.ext !== "mp4")?.url ?? null;
  await pedirFundo({
    tipo: "baixar-texto", mime: "application/json", caminho: `${pasta}/info.json`,
    texto: JSON.stringify({
      autor: post.autor, codigo: post.codigo, url: post.url, origem: post.origem,
      midias: total, baixadoEm: new Date().toISOString(),
      tipo, postadoEm: post.postadoEm, slides: post.carrossel ? escolhidas.map((m) => m.indice + 1) : undefined,
      colecao: op.colecao, extensao: `Pegaí ${chrome.runtime.getManifest().version}`,
    }, null, 2),
  });
  // foto do perfil, junto do post (vai com ele quando for separado); falhar aqui não estraga o post
  if (post.fotoPerfil) await pedirFundo({ tipo: "baixar-arquivo", url: post.fotoPerfil, caminho: `${pasta}/perfil.jpg` }).catch(() => null);

  await registrar({
    codigo: post.codigo, autor: post.autor, url: post.url, origem: post.origem,
    baixadoEm: new Date().toISOString(), arquivos: total,
    miniatura: post.miniatura ?? imagemDoPopup,
    colecao: op.colecao,
    pasta,
  });
  return { total, arquivo: primeiro, pasta };
}
