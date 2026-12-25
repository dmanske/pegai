// "Baixar todos": um botão no pé da página do Pinterest (perfil, pasta, busca, início) que baixa,
// um por um, os pins da grade e vai rolando a página para carregar os próximos. Usa os mesmos botões já montados em cada pin: o número
// do pin vem da própria mídia, conferido de novo na hora de baixar. Não aparece no pin aberto.
import { criarPilula, type Pilula } from "../botao/pilula.ts";
import { baixarPost } from "../download/cliente.ts";
import { chegando } from "../download/pastas.ts";
import { jaBaixado, pastaBase } from "../historico/index.ts";
import { CONFIG } from "../shared/config.ts";
import { buscarPin } from "./api.ts";

/** Um pin da grade que já tem botão. */
export interface PinDaGrade {
  caixa: HTMLElement;
  /** Número visto quando o botão foi montado (só para não repetir). */
  idMontado: string;
  /** Número conferido agora (a grade reaproveita elementos ao rolar). */
  id: () => Promise<string | null>;
}

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));
const noPinAberto = () => /^\/pin\//.test(location.pathname);
const AVISO_PARAR = "Clique de novo para parar.";

let pilula: Pilula | null = null;
let rodando = false;
let pedirParada = false;
let fonte: () => PinDaGrade[] = () => [];

/** Os pins da tela que ainda não foram vistos, de cima para baixo e da esquerda para a direita. */
function fila(vistos: Set<string>): PinDaGrade[] {
  return fonte()
    .filter((p) => p.caixa.isConnected && !vistos.has(p.idMontado))
    .map((p) => ({ p, r: p.caixa.getBoundingClientRect() }))
    .sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left)
    .map(({ p }) => p);
}

async function rodar(p: Pilula) {
  const pagina = location.pathname;
  const vistos = new Set<string>();
  const falhas: string[] = [];
  let baixados = 0, pulados = 0, semNovos = 0, n = 0;
  const limite = CONFIG.limiteBaixarTodos;
  while (!pedirParada && location.pathname === pagina && n < limite) {
    const proximo = fila(vistos)[0];
    if (!proximo) {
      // nada novo na tela: rola para o Pinterest carregar mais; depois de algumas voltas, acabou
      if (++semNovos > CONFIG.voltasSemPinNovo) break;
      p.mudar("ocupado", `Procurando mais pins… ${n} até agora`, AVISO_PARAR);
      window.scrollBy({ top: innerHeight * 0.9 });
      await esperar(CONFIG.pausaEntrePins);
      continue;
    }
    semNovos = 0;
    vistos.add(proximo.idMontado);
    proximo.caixa.scrollIntoView({ block: "center" });
    const id = await proximo.id();
    if (!id || (id !== proximo.idMontado && vistos.has(id))) continue;
    vistos.add(id);
    n++;
    p.mudar("ocupado", `Baixando o pin ${n}…`, AVISO_PARAR);
    if (await jaBaixado(id)) { pulados++; continue; }
    try {
      await baixarPost(await buscarPin(id), { rebuscar: () => buscarPin(id) });
      baixados++;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      falhas.push(msg);
      // o Chrome salvando fora de Downloads ou perguntando onde salvar: não adianta seguir
      if (/Não salvou em Downloads|perguntando onde salvar/.test(msg)) { p.mudar("erro", "Parei: o Chrome não salvou", msg); return; }
      if (/limitou os pedidos/.test(msg)) await esperar(CONFIG.esperaLimiteColecao);
    }
    await esperar(CONFIG.pausaEntrePins);
  }
  const partes = [
    `em Downloads/${chegando(await pastaBase(), "pinterest")}`,
    pulados ? `${pulados} já ${pulados > 1 ? "estavam" : "estava"}` : "",
    falhas.length ? `${falhas.length} com erro (${falhas[0]})` : "",
  ].filter(Boolean).join(" · ");
  const salvos = `${baixados} ${baixados === 1 ? "pin salvo" : "pins salvos"}`;
  if (pedirParada) p.mudar("normal", `Parado: ${salvos}`, partes + " · clique para continuar");
  else if (n >= limite) p.mudar("normal", `Parei no limite de ${limite}: ${salvos}`, partes + " · clique para continuar");
  else if (falhas.length && !baixados && !pulados) p.mudar("erro", "Não consegui baixar os pins", falhas[0]);
  else p.mudar("pronto", `Pronto: ${salvos}`, partes);
}

async function aoClicar() {
  if (!pilula) return;
  if (rodando) { pedirParada = true; pilula.mudar("ocupado", "Parando depois deste pin…"); return; }
  rodando = true; pedirParada = false;
  try { await rodar(pilula); }
  catch (e) { console.warn("[Pegaí] baixar todos os pins", e); pilula.mudar("erro", "Algo deu errado", e instanceof Error ? e.message : String(e)); }
  finally { rodando = false; pedirParada = false; }
}

/** Chamado a cada varredura da página: mostra o botão onde há uma grade de pins. */
export function verificarTodos(pinsDaGrade: () => PinDaGrade[]): void {
  fonte = pinsDaGrade;
  const mostrar = rodando || (!noPinAberto() && pinsDaGrade().length >= 2);
  if (!mostrar) { pilula?.host.remove(); return; }
  if (!pilula) {
    pilula = criarPilula(() => void aoClicar(), { flutuante: true });
    pilula.mudar("normal", "Baixar todos os pins");
  }
  if (!pilula.host.isConnected) {
    if (!rodando) pilula.mudar("normal", "Baixar todos os pins");
    document.body.appendChild(pilula.host);
  }
}
