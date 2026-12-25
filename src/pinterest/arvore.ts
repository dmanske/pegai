// Número do pin pelo React da PRÓPRIA mídia (mundo da página). Formatos vistos no Pinterest:
//   pin aberto:      props.pinKey.entityId
//   cartão da grade: props.item = { id, type: "pin" }   ·   vídeo da grade: props.pinId
// Nunca lê __fragmentOwner: lá está o número do pin ABERTO na página, não o do cartão.
// O nível mais perto da mídia vale; listas (items[]) são ignoradas.

type Qualquer = Record<string, unknown>;

const SO_NUMERO = /^\d{6,}$/;
const numero = (v: unknown) => (typeof v === "string" || typeof v === "number") && SO_NUMERO.test(String(v)) ? String(v) : null;

function idNasProps(p: unknown): string | null {
  if (!p || typeof p !== "object") return null;
  const props = p as Qualquer;
  const daChave = numero((props.pinKey as Qualquer | undefined)?.entityId);
  if (daChave) return daChave;
  const direto = numero(props.pinId);
  if (direto) return direto;
  for (const v of Object.values(props)) {
    if (!v || typeof v !== "object" || Array.isArray(v)) continue;
    const o = v as Qualquer;
    if (o.$$typeof) continue; // elemento React
    if (o.type === "pin") { const id = numero(o.id); if (id) return id; }
  }
  return null;
}

export function idDoPinNaArvore(fiber: unknown): string | null {
  let f = fiber as Qualquer | null;
  for (let saltos = 0; f && saltos < 40; saltos++) {
    const id = idNasProps(f.memoizedProps);
    if (id) return id;
    f = f.return as Qualquer | null;
  }
  return null;
}
