/* Tela Separar: o Claude sugere a pasta de cada post da caixa de entrada; a pessoa confere e só então move.
   E o começo da página. */
'use strict';
const SEP = { lista: null, assuntos: [], adiada: false };

T.separar = {
  html() {
    const p = S && S.proposta;
    if (p && !SEP.lista && !SEP.adiada) { SEP.lista = p.lista.map(x => ({ ...x })); SEP.assuntos = p.assuntos; }
    let c;
    if (!S) c = '<div class="card vazio">O programa do Estudo não respondeu.</div>';
    else if (S.rodando) c = `<div class="card"><p><b>${e(S.etapa)}</b></p><p class="m">Acompanhe pelo botão do alto.</p></div>`;
    else if (SEP.lista && SEP.lista.length) c = `<p class="m">Confira e corrija. Assunto vazio: o post continua na caixa de entrada.</p><datalist id="dl-ass">${SEP.assuntos.map(a => `<option value="${e(a)}">`).join('')}</datalist>
      <div class="sep">${SEP.lista.map((x, n) => { const post = postDe(x.chave); return `<div class="card">${post ? `<button class="capa" data-post="${e(x.chave)}" aria-label="Ver o post">${capa(post)}</button>` : ''}<div><div class="m">@${e(x.perfil)}</div><label>Assunto<input class="in" list="dl-ass" data-n="${n}" data-k="pasta" value="${e(x.pasta)}" placeholder="Sem certeza"></label><label>Nome<input class="in" data-n="${n}" data-k="titulo" value="${e(x.titulo)}"></label></div></div>`; }).join('')}</div>
      <p class="linha"><button class="b pri" id="sep-mover"></button><button class="b" id="sep-depois">Deixar para depois</button></p>`;
    else if (S.chegando) c = `<div class="card"><p><b>${posts(S.chegando)} na caixa de entrada.</b></p><p>O Claude lê a legenda, a fala e o resumo de cada um e sugere o assunto. Nada sai do lugar antes de você conferir.</p>
      <p><b>Isso usa a cota do Claude da sua conta</b> (${posts(S.chegando)}).</p>${S.ultimo && !S.ultimo.ok ? `<p><b>Não deu certo:</b> ${e(S.ultimo.erro)}</p>` : ''}<p><button class="b pri" id="sep-propor" ${S.claude ? '' : 'disabled'}>Descobrir o assunto de ${posts(S.chegando)}</button></p>${S.claude ? '' : '<p class="m">Claude Code não encontrado.</p>'}</div>`;
    else c = '<div class="card vazio">A caixa de entrada está vazia. O que você baixar aparece aqui.</div>';
    return `<h1>Separar por assunto</h1>${c}`;
  },
  ligar(t) {
    const q = s => t.querySelector(s);
    if (q('#sep-propor')) q('#sep-propor').onclick = () => { SEP.lista = null; SEP.adiada = false; api('/api/propor', {}).then(() => olhar(true)).catch(falhou); };
    if (!q('#sep-mover')) return;
    const conta = () => { const n = SEP.lista.filter(x => x.pasta.trim()).length; q('#sep-mover').textContent = `Mover ${posts(n)}`; q('#sep-mover').disabled = !n; };
    conta();
    t.querySelectorAll('.sep input').forEach(i => i.oninput = () => { SEP.lista[i.dataset.n][i.dataset.k] = i.value; conta(); });
    q('#sep-depois').onclick = () => { SEP.lista = null; SEP.adiada = true; desenha(); };
    q('#sep-mover').onclick = () => {
      q('#sep-mover').disabled = true;
      api('/api/mover', { itens: SEP.lista }).then(d => {
        SEP.lista = null; if (S) S.proposta = null;
        avisar(`${posts(d.movidos)} no lugar.${d.erros.length ? ' Ficaram: ' + d.erros.join('; ') : ''}`);
        return olhar().then(carregar);
      }).catch(x => { falhou(x); desenha(); });
    };
  },
};

/* começo */
if (location.hash && T[location.hash.slice(1)]?.html) est.tela = location.hash.slice(1);
history.replaceState({ tela: est.tela, pasta: null }, '');
carregar().catch(x => $('tela').innerHTML = `<div class="card vazio">Não consegui ler as pastas: ${e(x.message)}</div>`);
olhar();
