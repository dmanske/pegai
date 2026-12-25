// Número do story pelo React da PRÓPRIA mídia (mundo da página). Usado quando a URL é
// /stories/<usuario>/ sem o número — o primeiro story aberto pela bolinha do feed. A API que
// listava os stories (feed/reels_media) passou a responder 500.
// Formatos vistos no Instagram:
//   vídeo: props.coreVideoPlayerMetaData.videoFBID (também dentro de coreVideoPlayerProps)
//   foto:  props.media.pk  (ou props.media.id = "<pk>_<dono>")

type Qualquer = Record<string, unknown>;

const SO_NUMERO = /^\d{10,}$/;

function numero(v: unknown): string | null {
  const s = typeof v === "string" || typeof v === "number" ? String(v).split("_")[0] : "";
  return SO_NUMERO.test(s) ? s : null;
}

function idNasProps(p: unknown): string | null {
  if (!p || typeof p !== "object") return null;
  const props = p as Qualquer;
  const meta = (props.coreVideoPlayerMetaData ?? (props.coreVideoPlayerProps as Qualquer | undefined)?.coreVideoPlayerMetaData) as Qualquer | undefined;
  const doVideo = numero(meta?.videoFBID);
  if (doVideo) return doVideo;
  const media = props.media as Qualquer | undefined;
  return numero(media?.pk) ?? numero(media?.id);
}

/** Sobe a árvore a partir do fiber da mídia; o primeiro número achado (o mais perto) vale. */
export function idDoStoryNaArvore(fiber: unknown): string | null {
  let f = fiber as Qualquer | null;
  for (let saltos = 0; f && saltos < 45; saltos++) {
    const id = idNasProps(f.memoizedProps);
    if (id) return id;
    f = f.return as Qualquer | null;
  }
  return null;
}
