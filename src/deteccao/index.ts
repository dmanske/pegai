// Content script (mundo isolado): observa a página, põe um botão em cada mídia e cuida do
// clique — buscar o post DESTA mídia, escolher o slide, baixar e mostrar o resultado.
import { criarBotao, type Botao } from "../botao/index.ts";
import { prenderNaMidia } from "../botao/prender.ts";
import { verificarColecao } from "../colecao/index.ts";
import { textoSalvo } from "../download/caminho.ts";
import { baixarPost, ErroDownload } from "../download/cliente.ts";
import { aoMudar, jaBaixado } from "../historico/index.ts";
import { buscarPost, buscarStory, ErroIg } from "../midia/api.ts";
import { extensaoRecarregada, MSG_EXTENSAO_RECARREGADA } from "../shared/erros.ts";
import type { Post } from "../shared/types.ts";
import { novosAlvos, slideVisivel } from "./alvos.ts";
import type { Alvo, Referencia } from "./types/index.ts";

interface Montado { alvo: Alvo; botao: Botao; carrossel: boolean; atualizarTodos: () => void }
const montados = new Set<Montado>();
let contador = 0;

const dataCurta = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

async function atualizarJaBaixado(m: Montado) {
  const codigo = m.alvo.codigoRapido();
  const reg = codigo ? await jaBaixado(codigo) : null;
  m.botao.marcarJaBaixado(reg ? `Já baixado em ${dataCurta(reg.baixadoEm)} — clique para baixar de novo` : null);
}

function buscar(ref: Referencia): Promise<Post> {
  return ref.tipo === "story" ? buscarStory(ref.usuario, ref.id, ref.pista) : buscarPost(ref.codigo, ref.origem);
}

function mensagemDeErro(e: unknown): string {
  if (extensaoRecarregada(e)) return MSG_EXTENSAO_RECARREGADA;
  if (e instanceof ErroIg && e.status === 429) return "O Instagram limitou os pedidos. Espere 1–2 minutos e tente de novo.";
  if (e instanceof ErroIg || e instanceof ErroDownload) return e.message;
  return "Algo deu errado: " + (e instanceof Error ? e.message : String(e));
}

async function aoClicar(m: Montado, todos: boolean) {
  const { alvo, botao } = m;
  botao.mudar("baixando", "Procurando o post…");
  try {
    const ref = await alvo.resolver();
    if (!ref) {
      // anúncio ("Patrocinado") não tem link de post
      const anuncio = alvo.tipo === "artigo" && /\b(Patrocinado|Sponsored)\b/.test(alvo.caixa.innerText.slice(0, 600));
      botao.mudar("erro", anuncio ? "Anúncio: o Instagram não dá o link deste post para baixar." : "Não consegui saber qual é este post. Abra o post e tente de novo.");
      return;
    }
    const post = await buscar(ref);
    m.carrossel = post.carrossel;
    m.atualizarTodos();

    let indices: number[] | undefined;
    let aviso = "";
    if (post.carrossel && !todos) {
      const i = slideVisivel(alvo, post);
      if (i === null) aviso = " (não deu para saber o slide da tela: baixei todos)";
      else indices = [i];
    }
    const salvo = await baixarPost(post, {
      indices,
      rebuscar: () => buscar(ref),
      aoProgredir: ({ feitos, total }) => botao.mudar("baixando", total > 1 ? `Baixando ${Math.min(feitos + 1, total)} de ${total}…` : "Baixando…"),
    });
    botao.mudar("pronto", textoSalvo(salvo.total, salvo.arquivo, salvo.pasta) + aviso);
    await atualizarJaBaixado(m);
  } catch (e) {
    console.warn("[Pegaí]", e);
    botao.mudar("erro", mensagemDeErro(e));
  }
}

function montar(alvo: Alvo) {
  const m: Montado = { alvo, botao: undefined as unknown as Botao, carrossel: false, atualizarTodos: () => {} };
  // carrossel: a API confirmou (depois de um clique) ou a página mostra uma lista com 2+ slides
  const ehCarrossel = () => m.carrossel || (alvo.tipo === "artigo" && !!alvo.caixa.querySelector("ul li ~ li img, ul li ~ li video"));
  m.botao = criarBotao({ carrossel: ehCarrossel, aoClicar: (todos) => aoClicar(m, todos) });
  m.atualizarTodos = () => m.botao.mostrarTodos(ehCarrossel());
  const host = m.botao.host;
  // número fixo ligando botão e mídia (diagnóstico: o botão pode mudar de pai)
  const numero = String(++contador);
  host.setAttribute("data-ig-grabber-botao", numero);
  alvo.caixa.setAttribute("data-ig-grabber-n", numero);

  prenderNaMidia({
    host, caixa: alvo.caixa, escopo: alvo.escopo, midia: alvo.midia,
    aoPreparar: () => m.atualizarTodos(), mostrar: (sim) => m.botao.mostrar(sim),
  });
  montados.add(m);
  void atualizarJaBaixado(m);
}

// ---- observador único: procura mídias novas quando a página muda ----
let agendado = false;
function varrer() {
  agendado = false;
  for (const m of montados) if (!m.alvo.caixa.isConnected) montados.delete(m);
  for (const alvo of novosAlvos()) montar(alvo);
  verificarColecao(); // página de coleção salva: botão "Baixar coleção"
}
function agendar() {
  if (agendado) return;
  agendado = true;
  setTimeout(varrer, 250);
}

new MutationObserver(agendar).observe(document.documentElement, { childList: true, subtree: true });
window.addEventListener("popstate", agendar);
aoMudar(() => { for (const m of montados) void atualizarJaBaixado(m); });
agendar();
