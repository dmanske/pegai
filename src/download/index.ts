// Service worker: baixa UM arquivo por pedido e só responde quando o Chrome termina
// (downloads.onChanged → complete) ou falha.
import type { MotivoFalha, PedidoFundo, RespostaFundo } from "../shared/types.ts";
import { caiuNoLugarCerto } from "./caminho.ts";
import { caminhoPadrao } from "./nome.ts";
import { recarregarSeMudou } from "../shared/atualizar.ts";

/** Erros do chrome.downloads → o que o content script deve fazer. */
function motivoDe(erro: string): MotivoFalha {
  if (erro === "USER_CANCELED") return "pergunta-onde"; // a janela "salvar como" apareceu e foi fechada
  if (/^SERVER_(FORBIDDEN|UNAUTHORIZED|BAD_CONTENT|NO_RANGE)$/.test(erro)) return "expirado";
  if (/^(NETWORK_|SERVER_FAILED|SERVER_UNREACHABLE)/.test(erro)) return "passageiro";
  return "outro";
}

function esperarFim(id: number): Promise<RespostaFundo> {
  return new Promise((resolve) => {
    const ouvir = (d: chrome.downloads.DownloadDelta) => {
      if (d.id !== id) return;
      if (d.state?.current === "complete") {
        chrome.downloads.onChanged.removeListener(ouvir);
        chrome.downloads.search({ id }, ([item]) => resolve({ ok: true, arquivo: item?.filename ?? "" }));
      } else if (d.state?.current === "interrupted") {
        chrome.downloads.onChanged.removeListener(ouvir);
        const erro = d.error?.current ?? "INTERROMPIDO";
        resolve({ ok: false, motivo: motivoDe(erro), erro });
      }
    };
    chrome.downloads.onChanged.addListener(ouvir);
    // pode já ter terminado antes de o ouvinte entrar (arquivo pequeno)
    chrome.downloads.search({ id }, ([item]) => {
      if (item?.state === "complete") { chrome.downloads.onChanged.removeListener(ouvir); resolve({ ok: true, arquivo: item.filename }); }
      else if (item?.state === "interrupted") {
        chrome.downloads.onChanged.removeListener(ouvir);
        resolve({ ok: false, motivo: motivoDe(item.error ?? ""), erro: item.error ?? "INTERROMPIDO" });
      }
    });
  });
}

async function baixar(url: string, caminho: string): Promise<RespostaFundo> {
  try {
    // overwrite: baixar de novo o mesmo post não cria "(1)"
    let id: number;
    try { id = await chrome.downloads.download({ url, filename: caminho, saveAs: false, conflictAction: "overwrite" }); }
    catch (e) {
      // o Chrome recusou o NOME (caractere que ele não aceita): salva com o nome padrão, só letras simples,
      // em vez de não baixar
      if (!/invalid filename/i.test(e instanceof Error ? e.message : String(e)) || caminhoPadrao(caminho) === caminho) throw e;
      caminho = caminhoPadrao(caminho);
      id = await chrome.downloads.download({ url, filename: caminho, saveAs: false, conflictAction: "overwrite" });
    }
    const r = await esperarFim(id);
    // Chrome de automação salva em outra pasta e diz "complete": não é "Salvo"
    if (r.ok && !caiuNoLugarCerto(r.arquivo, caminho)) return { ok: false, motivo: "desviado", erro: r.arquivo };
    return r;
  } catch (e) {
    return { ok: false, motivo: "outro", erro: e instanceof Error ? e.message : String(e) };
  }
}

chrome.runtime.onMessage.addListener((pedido: PedidoFundo, _remetente, responder) => {
  if (pedido?.tipo === "url-existe") {
    // só o cabeçalho: não baixa o vídeo para conferir
    fetch(pedido.url, { method: "HEAD" }).then((r) => responder({ existe: r.ok }), () => responder({ existe: false }));
    return true;
  }
  if (pedido?.tipo === "baixar-arquivo") {
    baixar(pedido.url, pedido.caminho).then(responder);
    return true; // resposta assíncrona
  }
  if (pedido?.tipo === "baixar-texto") {
    // data: porque o service worker não tem URL.createObjectURL
    const url = `data:${pedido.mime};charset=utf-8,` + encodeURIComponent(pedido.texto);
    baixar(url, pedido.caminho).then(responder);
    return true;
  }
  return false;
});

chrome.runtime.onStartup.addListener(() => void recarregarSeMudou());
