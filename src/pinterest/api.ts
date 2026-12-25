// Busca o pin completo na API interna do Pinterest, com a sessão de quem está na página
// (mesmo pedido que o site faz ao abrir um pin). Funciona também sem login, para pins públicos.
import type { Post } from "../shared/types.ts";
import { urlExiste } from "../download/cliente.ts";
import { AVISO_SO_PEDACOS, ErroPin, pinParaPost } from "./parser.ts";
import type { PinBruto } from "./types/index.ts";

export async function buscarPin(id: string): Promise<Post> {
  const dados = { options: { id, field_set_key: "detailed" }, context: {} };
  const url = `${location.origin}/resource/PinResource/get/?source_url=${encodeURIComponent(`/pin/${id}/`)}&data=${encodeURIComponent(JSON.stringify(dados))}`;
  const r = await fetch(url, {
    credentials: "include",
    headers: { Accept: "application/json, text/javascript, */*, q=0.01", "X-Requested-With": "XMLHttpRequest", "X-Pinterest-PWS-Handler": "www/pin/[id].js" },
  });
  if (r.status === 429) throw new ErroPin("O Pinterest limitou os pedidos. Espere 1–2 minutos e tente de novo.");
  let j: { resource_response?: { data?: PinBruto | null; error?: { message?: string } } };
  try { j = await r.json(); } catch { throw new ErroPin(`O Pinterest respondeu ${r.status}`); }
  const pin = j.resource_response?.data;
  if (!pin) throw new ErroPin(j.resource_response?.error?.message || `O Pinterest não devolveu este pin (${r.status})`);
  if (pin.id && String(pin.id) !== id) throw new ErroPin(`O Pinterest devolveu outro pin (${pin.id})`);
  const post = pinParaPost(pin, id);
  // vídeo que só veio em pedaços: fica com o primeiro MP4 inteiro que existir de verdade
  for (const m of post.midias) {
    if (!m.candidatas) continue;
    let achou: string | null = null;
    for (const url of m.candidatas) if (await urlExiste(url)) { achou = url; break; }
    if (!achou) throw new ErroPin(AVISO_SO_PEDACOS);
    m.url = achou;
    m.nomesArquivo = [achou.split("/").pop() ?? ""];
    delete m.candidatas;
  }
  return post;
}
