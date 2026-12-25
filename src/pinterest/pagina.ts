// Roda no MUNDO DA PÁGINA do Pinterest (world: MAIN) para ler o React, que o content script não
// enxerga. Responde só por UMA mídia marcada com data-ig-grabber-alvo (mesmo combinado do
// Instagram, src/pagina/index.ts), com o número do pin dela ou null.
import { idDoPinNaArvore } from "./arvore.ts";

function fiberDe(el: Element): unknown {
  const chave = Object.keys(el).find((k) => k.startsWith("__reactFiber$") || k.startsWith("__reactInternalInstance$"));
  return chave ? (el as unknown as Record<string, unknown>)[chave] : null;
}

window.addEventListener("ig-grabber:pedir", (ev) => {
  let id = "";
  let codigo: string | null = null;
  try {
    id = (JSON.parse(String((ev as CustomEvent).detail)) as { id: string }).id;
    const el = document.querySelector(`[data-ig-grabber-alvo="${CSS.escape(id)}"]`);
    if (el) codigo = idDoPinNaArvore(fiberDe(el));
  } catch { /* responde null */ }
  window.dispatchEvent(new CustomEvent("ig-grabber:resposta", { detail: JSON.stringify({ id, codigo }) }));
});
