// Pin do Pinterest (JSON do PinResource) → Post, no mesmo formato do Instagram, para usar o mesmo
// download. Ordem: pin com quadros (story_pin_data) → carrossel → vídeo → imagem original.
import type { ExtMidia, Midia, Post } from "../shared/types.ts";
import type { MapaImagens, PinBruto, VideosPin } from "./types/index.ts";

/** Erro com texto pronto para mostrar no botão. */
export class ErroPin extends Error {}

export const AVISO_SO_PEDACOS = "Este vídeo só existe em pedaços (streaming) no Pinterest; ainda não dá para baixar.";

interface Video { url: string; width?: number; height?: number; candidatas?: string[] }

/**
 * Endereço dos pedaços (.m3u8) → onde o MP4 inteiro costuma estar, na ordem de tentar.
 * O primeiro formato é o que costuma responder; o segundo é a reserva.
 */
export function mp4sDoM3u8(url: string): string[] {
  const m = url.split("?")[0].match(/^(https:\/\/[^/]+\/videos\/[^/]+)\/hls\/(.+)\.m3u8$/);
  return m ? [`${m[1]}/expMp4/${m[2]}_720w.mp4`, `${m[1]}/720p/${m[2]}.mp4`] : [];
}

function extDe(url: string): ExtMidia {
  const m = url.split("?")[0].match(/\.(mp4|jpe?g|png|gif|webp)$/i);
  const e = (m?.[1] ?? "jpg").toLowerCase();
  return (e === "jpeg" ? "jpg" : e) as ExtMidia;
}

const area = (v: { width?: number; height?: number }) => (v.width ?? 0) * (v.height ?? 0);

/** A maior imagem do mapa; "orig"/"originals" quando não há medida. */
function maiorImagem(imgs: MapaImagens | undefined): { url: string; width?: number; height?: number } | null {
  if (!imgs) return null;
  const lista = Object.entries(imgs).filter(([, v]) => v?.url).map(([k, v]) => ({ k, url: v!.url!, width: v!.width, height: v!.height }));
  if (!lista.length) return null;
  const original = lista.find((v) => v.k === "orig" || v.k === "originals");
  const maior = lista.reduce((a, b) => (area(b) > area(a) ? b : a));
  return original && area(original) >= area(maior) ? original : area(maior) > 0 ? maior : original ?? maior;
}

/**
 * O maior MP4 da lista; null se não houver vídeo. Só com .m3u8: devolve os MP4 a conferir
 * (`candidatas`); se nem isso der para montar, "so-pedacos".
 */
function maiorMp4(v: VideosPin | null | undefined): Video | null | "so-pedacos" {
  const lista = Object.values(v?.video_list ?? {}).filter((x): x is Video => !!x?.url);
  if (!lista.length) return null;
  const mp4 = lista.filter((x) => /\.mp4(\?|$)/i.test(x.url));
  if (mp4.length) return mp4.reduce((a, b) => (area(b) > area(a) ? b : a));
  const candidatas = [...new Set(lista.flatMap((x) => mp4sDoM3u8(x.url)))];
  if (!candidatas.length) return "so-pedacos";
  const maior = lista.reduce((a, b) => (area(b) > area(a) ? b : a));
  return { url: candidatas[0], width: maior.width, height: maior.height, candidatas };
}

function midia(url: string, ext: ExtMidia, largura: number | undefined, altura: number | undefined, indice: number, candidatas?: string[]): Midia {
  const nome = url.split("?")[0].split("/").pop();
  const m: Midia = { url, ext, largura: largura ?? 0, altura: altura ?? 0, indice, nomesArquivo: nome ? [nome] : [] };
  if (candidatas) m.candidatas = candidatas;
  return m;
}

function midiasDoPin(p: PinBruto): Midia[] {
  // pin com quadros: cada bloco de foto ou vídeo, na ordem das páginas
  const paginas = p.story_pin_data?.pages ?? [];
  if (paginas.length) {
    const lista: Midia[] = [];
    for (const pagina of paginas) {
      for (const bloco of pagina.blocks ?? []) {
        if (bloco.video) {
          const v = maiorMp4(bloco.video);
          if (v === "so-pedacos") throw new ErroPin(AVISO_SO_PEDACOS);
          if (v) { lista.push(midia(v.url, "mp4", v.width, v.height, lista.length, v.candidatas)); continue; }
        }
        const img = maiorImagem(bloco.image?.images);
        if (img) lista.push(midia(img.url, extDe(img.url), img.width, img.height, lista.length));
      }
    }
    if (lista.length) return lista;
  }
  const slots = p.carousel_data?.carousel_slots ?? [];
  if (slots.length) {
    const lista = slots.map((s) => maiorImagem(s.images)).filter((x): x is NonNullable<typeof x> => !!x)
      .map((img, i) => midia(img.url, extDe(img.url), img.width, img.height, i));
    if (lista.length) return lista;
  }
  const v = maiorMp4(p.videos);
  if (v === "so-pedacos") throw new ErroPin(AVISO_SO_PEDACOS);
  if (v) return [midia(v.url, "mp4", v.width, v.height, 0, v.candidatas)];
  const img = maiorImagem(p.images);
  return img ? [midia(img.url, extDe(img.url), img.width, img.height, 0)] : [];
}

/** `idPedido`: o número que o botão pediu (vale se o Pinterest não devolver o id). */
export function pinParaPost(p: PinBruto, idPedido?: string): Post {
  const id = String(p.id ?? idPedido ?? "");
  const midias = midiasDoPin(p);
  if (!midias.length) throw new ErroPin("Este pin não tem foto nem vídeo para baixar");
  const titulo = (p.title || p.grid_title || "").trim();
  const descricao = (p.closeup_unified_description || p.description || "").trim();
  const partes = [titulo, descricao !== titulo ? descricao : "", p.link ? `Fonte: ${p.link}` : ""].filter(Boolean);
  const pessoa = p.native_creator?.username ? p.native_creator : p.pinner;
  const data = p.created_at ? new Date(p.created_at) : null;
  const capa = maiorImagem(p.images);
  return {
    codigo: id,
    autor: pessoa?.username || "pinterest",
    url: `https://www.pinterest.com/pin/${id}/`,
    origem: "pin",
    legenda: partes.join("\n\n"),
    postadoEm: data && !isNaN(data.getTime()) ? data.toISOString() : null,
    fotoPerfil: pessoa?.image_large_url || pessoa?.image_medium_url || "",
    midias,
    carrossel: midias.length > 1,
    miniatura: p.images?.["236x"]?.url ?? capa?.url ?? null,
  };
}
