// Prende o botão num canto de UMA mídia (padrão: superior direito) e o mantém lá (rolar, carregar, mudar a
// janela). Usado pelo Instagram e pelo Pinterest.

export interface Fixacao {
  /** O host do botão (vai dentro de `caixa`). */
  host: HTMLElement;
  /** Onde o botão é posto. */
  caixa: HTMLElement;
  /** Onde o mouse acende o botão. */
  escopo: HTMLElement;
  /** A mídia (img/video) cujo canto o botão segue. */
  midia: () => HTMLElement | null;
  /** Chamado ao preparar (entrar na tela, passar o mouse, mudar de tamanho). */
  aoPreparar?: () => void;
  mostrar: (sim: boolean) => void;
  /** Onde fica na mídia. Sem isso: canto de cima à direita (Instagram). `topo` em px; em mídia
   *  baixa o botão fica no meio da altura. */
  posicao?: { lado: "direita" | "esquerda"; topo: number };
}

const TAMANHO = 36, MARGEM = 10;

export function prenderNaMidia(f: Fixacao): void {
  const { host } = f;

  const pos = f.posicao ?? { lado: "direita" as const, topo: MARGEM };
  if (pos.lado === "esquerda") host.dataset.lado = "esquerda"; // a dica abre para a direita (botao/estilo.ts)

  // o botão fica no canto DA MÍDIA, medido em relação a quem o posiciona de
  // fato (offsetParent) — assim não precisamos mudar o "position" de nada da página
  const posicionar = () => {
    const midia = f.midia()?.getBoundingClientRect();
    const ref = (host.offsetParent as HTMLElement | null)?.getBoundingClientRect();
    if (!midia || !ref) return;
    host.style.right = "auto";
    const topo = Math.min(pos.topo, Math.max(MARGEM, (midia.height - TAMANHO) / 2));
    host.style.top = `${midia.top - ref.top + topo}px`;
    host.style.left = pos.lado === "esquerda" ? `${midia.left - ref.left + MARGEM}px` : `${midia.right - ref.left - TAMANHO - MARGEM}px`;
    // a dica cabe dentro da mídia (cartão estreito do Pinterest corta o que passa da borda)
    if (pos.lado === "esquerda") host.style.setProperty("--dica-max", `${Math.max(110, midia.width - TAMANHO - MARGEM * 2 - 8)}px`);
  };

  // No modal e no player o site põe camadas por cima da mídia. Se o botão não for o
  // elemento do topo no seu ponto, ele sobe para o ancestral que contém a camada e entra DEPOIS
  // dela (mesmo z-index alto, ordem posterior = por cima).
  const garantirNoTopo = () => {
    for (let tentativa = 0; tentativa < 6; tentativa++) {
      const b = host.getBoundingClientRect();
      if (!b.width) return;
      const el = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      if (!el || el === host) return;
      let comum: Element | null = el;
      while (comum && !comum.contains(host)) comum = comum.parentElement;
      if (!comum || comum === host.parentElement) return; // camada irmã: não há onde subir
      comum.appendChild(host);
      posicionar();
    }
  };

  const preparar = () => { posicionar(); garantirNoTopo(); f.aoPreparar?.(); };
  f.escopo.addEventListener("mouseenter", () => { preparar(); f.mostrar(true); });
  f.escopo.addEventListener("mouseleave", () => f.mostrar(false));
  f.caixa.appendChild(host);
  posicionar();
  requestAnimationFrame(preparar);
  // ao entrar na tela (rolar, próximo item), já deixa o botão no lugar e por cima
  new IntersectionObserver((ents) => {
    if (ents.some((e) => e.isIntersecting)) requestAnimationFrame(preparar);
  }, { threshold: 0.5 }).observe(f.caixa);
  // o botão fica SEMPRE à vista: acompanha a mídia quando ela carrega ou a janela muda de tamanho
  let pendente = false;
  new ResizeObserver(() => {
    if (pendente) return;
    pendente = true;
    requestAnimationFrame(() => { pendente = false; preparar(); });
  }).observe(f.caixa);
}
