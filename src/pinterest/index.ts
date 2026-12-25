// Content script do Pinterest: um botão em cada pin (pin aberto e cartões da grade) que baixa a
// foto original, o vídeo MP4 ou todos os quadros, na caixa de entrada do Pinterest.
// O número do pin sai da PRÓPRIA mídia (link do cartão ou React), nunca do meio da tela.
import { criarBotao, type Botao } from "../botao/index.ts";
import { prenderNaMidia } from "../botao/prender.ts";
import { caixaDaMidia } from "../deteccao/alvos.ts";
import { codigoPeloReact } from "../deteccao/pagina.ts";
import { textoSalvo } from "../download/caminho.ts";
import { extensaoRecarregada, MSG_EXTENSAO_RECARREGADA } from "../shared/erros.ts";
import { baixarPost, ErroDownload } from "../download/cliente.ts";
import { aoMudar, jaBaixado } from "../historico/index.ts";
import { CONFIG } from "../shared/config.ts";
import { buscarPin } from "./api.ts";
import { ErroPin } from "./parser.ts";
import { verificarTodos } from "./todos.ts";

const MARCA = "data-pin-grabber";
const RE_PIN = /\/pin\/(\d{6,})(?:\/|$|\?)/;

interface Montado { midia: HTMLElement; caixa: HTMLElement; botao: Botao; id: string }
const montados = new Set<Montado>();
let contador = 0;

/** Número do pin desta mídia: o link do cartão que a contém; senão o React dela. */
async function idDaMidia(midia: HTMLElement): Promise<string | null> {
  const link = midia.closest<HTMLAnchorElement>('a[href*="/pin/"]');
  const doLink = link?.getAttribute("href")?.match(RE_PIN)?.[1];
  if (doLink) return doLink;
  return codigoPeloReact(midia, "pin");
}

const dataCurta = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

async function atualizarJaBaixado(m: Montado) {
  const reg = await jaBaixado(m.id);
  m.botao.marcarJaBaixado(reg ? `Já baixado em ${dataCurta(reg.baixadoEm)} — clique para baixar de novo` : null);
}

async function aoClicar(m: Montado) {
  m.botao.mudar("baixando", "Procurando o pin…");
  try {
    // confere de novo na hora do clique: a grade do Pinterest reaproveita elementos ao rolar.
    // Sem o número agora, não baixa (nunca adivinhar).
    const id = m.midia.isConnected ? await idDaMidia(m.midia) : null;
    if (!id) { m.botao.mudar("erro", "Não consegui saber qual é este pin. Passe o mouse de novo e tente outra vez."); return; }
    m.id = id;
    const post = await buscarPin(id);
    const salvo = await baixarPost(post, {
      rebuscar: () => buscarPin(id),
      aoProgredir: ({ feitos, total }) => m.botao.mudar("baixando", total > 1 ? `Baixando ${Math.min(feitos + 1, total)} de ${total}…` : "Baixando…"),
    });
    m.botao.mudar("pronto", textoSalvo(salvo.total, salvo.arquivo, salvo.pasta));
    await atualizarJaBaixado(m);
  } catch (e) {
    console.warn("[Pegaí] Pinterest", e);
    m.botao.mudar("erro", extensaoRecarregada(e) ? MSG_EXTENSAO_RECARREGADA : e instanceof ErroPin || e instanceof ErroDownload ? e.message : "Algo deu errado: " + (e instanceof Error ? e.message : String(e)));
  }
}

async function montar(midia: HTMLElement, caixa: HTMLElement) {
  const id = await idDaMidia(midia);
  if (!id || !caixa.isConnected) {
    // não adivinha; a imagem pode ainda estar carregando: tenta de novo até 3 vezes
    const n = Number(caixa.getAttribute("data-pin-grabber-tentativas") ?? "0") + 1;
    caixa.setAttribute("data-pin-grabber-tentativas", String(n));
    caixa.setAttribute(MARCA, "sem-numero");
    if (n < 3) setTimeout(() => { caixa.removeAttribute(MARCA); agendar(); }, 2_000);
    return;
  }
  const m: Montado = { midia, caixa, id, botao: undefined as unknown as Botao };
  m.botao = criarBotao({ carrossel: () => false, aoClicar: () => void aoClicar(m) });
  const numero = String(++contador);
  m.botao.host.setAttribute("data-ig-grabber-botao", numero); // diagnóstico e testes
  caixa.setAttribute("data-ig-grabber-n", numero);
  // o cartão inteiro acende o botão (o Pinterest põe o "Salvar" por cima da imagem)
  const escopo = caixa.closest<HTMLElement>('[data-grid-item], [data-test-id="pin"], [data-test-id="pinWrapper"]') ?? caixa;
  prenderNaMidia({ host: m.botao.host, caixa, escopo, midia: () => (midia.isConnected ? midia : null), mostrar: (sim) => m.botao.mostrar(sim), posicao: CONFIG.botaoPinterest });
  montados.add(m);
  void atualizarJaBaixado(m);
}

/** Fotos e vídeos de pin na tela que ainda não têm botão. */
function varrer() {
  agendado = false;
  for (const m of montados) if (!m.caixa.isConnected) montados.delete(m);
  for (const el of document.querySelectorAll<HTMLElement>("img, video")) {
    const r = el.getBoundingClientRect();
    if (r.height < CONFIG.alturaMinimaMidia || r.width < 100) continue; // ícone, avatar ou ainda carregando
    if (el instanceof HTMLImageElement && !/pinimg\.com/.test(el.currentSrc || el.src)) continue;
    const caixa = caixaDaMidia(el);
    if (caixa.hasAttribute(MARCA)) continue;
    caixa.setAttribute(MARCA, "pin");
    void montar(el, caixa);
  }
  verificarTodos(() => [...montados].map((m) => ({ caixa: m.caixa, idMontado: m.id, id: () => (m.midia.isConnected ? idDaMidia(m.midia) : Promise.resolve(null)) })));
}

let agendado = false;
function agendar() {
  if (agendado) return;
  agendado = true;
  setTimeout(varrer, 300);
}

new MutationObserver(agendar).observe(document.documentElement, { childList: true, subtree: true });
window.addEventListener("popstate", agendar);
aoMudar(() => { for (const m of montados) void atualizarJaBaixado(m); });
agendar();
