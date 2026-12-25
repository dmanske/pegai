/* O que todas as telas usam: dados, conversa com o programa, busca, menu e o botão Atualizar. */
'use strict';
const TOKEN = document.querySelector('meta[name=token]').content;
let D = null, S = null;           // dados das pastas e estado do programa
const T = {};                     // telas: cada arquivo põe a sua aqui
const est = { tela: 'reels', q: '', rede: 'todos', pasta: null, cat: 'todos', minimo: 0, ordem: 'data', aberto: null, aba: 'post', midia: 0, ef: null, marca: null };

const $ = id => document.getElementById(id);
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const seg = n => String(Math.round(n * 10) / 10).replace('.', ',');
const dia = s => String(s || '').slice(0, 10).split('-').reverse().join('/');
const link = (u, texto) => /^https:\/\//i.test(u || '') ? `<a href="${e(u)}" target="_blank" rel="noopener noreferrer">${e(texto || u)}</a>` : e(texto || u || '');

function api(caminho, corpo) {
  return fetch(caminho, { method: corpo ? 'POST' : 'GET', headers: { 'X-Token': TOKEN }, body: corpo ? JSON.stringify(corpo) : undefined })
    .then(r => r.json().catch(() => ({ erro: 'resposta estranha' })).then(d => { if (!r.ok || d.erro && !('rodando' in d)) throw new Error(r.status === 403 ? 'recarregue a página (o programa foi ligado de novo)' : d.erro); return d; }))
    .catch(x => { throw x instanceof TypeError ? new Error('o programa do Estudo está fechado. Rode abrir.py de novo') : x; });
}
let relogioAviso = 0;
function avisar(texto, rotulo, acao) {
  const a = $('aviso');
  a.innerHTML = `${e(texto)}${rotulo ? ` <button class="b">${e(rotulo)}</button>` : ''}`;
  a.style.display = 'block';
  if (rotulo) a.querySelector('button').onclick = () => { a.style.display = 'none'; acao(); };
  clearTimeout(relogioAviso);
  relogioAviso = setTimeout(() => a.style.display = 'none', rotulo ? 7000 : 4000);
}
const falhou = x => avisar('Não deu: ' + x.message + '.');
function copiar(texto, aviso) {
  const ok = () => avisar(aviso);
  (navigator.clipboard ? navigator.clipboard.writeText(texto) : Promise.reject()).then(ok).catch(() => {
    const a = document.createElement('textarea'); a.value = texto; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); ok();
  });
}

/* ---------- busca: sem acento, por começo de palavra, com alguns sinônimos; "R45" é um post e "E12" um efeito ---------- */
const nz = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const SINONIMOS = [['dashboard', 'painel'], ['referencia', 'inspiracao'], ['site', 'landing'], ['logo', 'marca', 'logotipo'], ['legenda', 'caption', 'subtitulo'], ['poster', 'cartaz', 'capa'],
  ['transicao', 'transition'], ['gancho', 'hook'], ['cta', 'chamada para acao'], ['video', 'reels', 'reel'], ['carrossel', 'carousel'], ['cor', 'cores', 'paleta'], ['fonte', 'tipografia', 'letra'],
  ['animacao', 'motion', 'movimento'], ['musica', 'song'], ['casa', 'home'], ['viagem', 'travel'], ['comida', 'food', 'receita'], ['dica', 'tip', 'tutorial'], ['venda', 'sales', 'anuncio'], ['efeito', 'efeitos', 'vfx']];
function termos(q) {
  return nz(q).split(/\s+/).filter(Boolean).map(t => {
    const raiz = t.length > 4 ? t.replace(/(es|s)$/, '') : t, g = SINONIMOS.find(x => x.some(y => y === t || y === raiz));
    return [raiz, ...(g || []).filter(y => y !== raiz)].map(x => new RegExp('(^|[^a-z0-9])' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (x.length <= 2 ? '($|[^a-z0-9])' : '')));
  });
}
const numero = () => { const m = est.q.match(/^#?\s*([re]?)[\s.-]*0*(\d{1,6})$/i); return m ? { l: m[1].toLowerCase(), n: +m[2] } : null; };
const casa = texto => { const t = nz(texto); return termos(est.q).every(alt => alt.some(r => r.test(t))); };
const textoPost = p => [p.perfil, p.titulo, p.legenda, p.assunto, p.a.titulo_curto, p.a.resumo, (p.a.palavras_chave || []).join(' '), (p.a.categorias || []).join(' '),
  (p.a.o_que_ensina || []).map(d => d.dica + ' ' + d.como_fazer).join(' '), (p.a.ferramentas || []).map(f => f.nome).join(' '), (p.a.prompts_mostrados || []).join(' '), p.transcricoes.join(' ')].join(' | ');

/* ---------- dados ---------- */
const postDe = chave => D.posts.find(p => p.chave === chave);
const efeito = id => D.efeitos.find(x => x.id === +id);
const efVivos = () => D.efeitos.filter(x => !x.fora && postDe(x.chave) && postDe(x.chave).videos[x.video]);
const carregar = () => api('/api/dados').then(d => { D = d; desenha(); });

/* ---------- telas, menu e voltar (o voltar do navegador funciona) ---------- */
function ir(mudancas) {
  Object.assign(est, { aberto: null }, mudancas);
  history.pushState({ tela: est.tela, pasta: est.pasta }, '', '#' + est.tela);
  desenha(); scrollTo(0, 0);
}
addEventListener('popstate', ev => { Object.assign(est, { tela: 'reels', pasta: null, aberto: null }, ev.state || {}); desenha(); });

function menu() {
  const assuntos = {};
  D.posts.forEach(p => assuntos[p.assunto] = (assuntos[p.assunto] || 0) + 1);
  const itens = [['reels', 'Reels e pins', D.posts.length], ['efeitos', 'Efeitos', efVivos().length], ['tipos', 'Tipos de efeito', new Set(efVivos().map(x => x.grupo)).size],
    ['videos', 'Meus vídeos', D.usos.lista.length], ['usados', 'Já usamos', T.quantosUsados()], ['separar', 'Separar', S ? S.chegando : null]];
  $('menu').innerHTML = itens.map(([t, r, n]) => `<button class="${est.tela === t && est.pasta === null ? 'on' : ''}" data-tela="${t}"><span>${r}</span>${n != null ? `<i>${n}</i>` : ''}</button>`).join('')
    + (D.posts.length ? '<h6>Assuntos</h6>' + Object.keys(assuntos).sort((a, b) => a.localeCompare(b, 'pt')).map(a => `<button class="sub ${est.pasta === a ? 'on' : ''}" data-pasta="${e(a)}"><span>${e(a || 'Na caixa de entrada')}</span><i>${assuntos[a]}</i></button>`).join('') : '');
}
function desenha() {
  if (!D) return;
  menu();
  $('limpa').style.visibility = est.q ? 'visible' : 'hidden';
  const tela = $('tela');
  tela.innerHTML = T[est.tela].html();
  T.ligar(tela);
  if (T[est.tela].ligar) T[est.tela].ligar(tela);
  T.gaveta();
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-tela],[data-pasta]');
  if (!b) return;
  if (b.dataset.pasta !== undefined) ir({ tela: 'reels', pasta: b.dataset.pasta });
  else ir({ tela: b.dataset.tela, pasta: null, grupo: null });
});
$('busca').oninput = ev => {
  est.q = ev.target.value.trim();
  const n = numero();
  if (n && n.l === 'e') est.tela = 'efeitos';
  else if (est.q && !['reels', 'efeitos', 'videos', 'usados'].includes(est.tela)) est.tela = 'reels';
  else if (n && n.l === 'r') est.tela = 'reels';
  if (n) est.pasta = null;
  desenha();
};
$('limpa').onclick = () => { est.q = $('busca').value = ''; desenha(); $('busca').focus(); };
document.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape') return;
  if ($('janela').classList.contains('aberta')) fechaJanela();
  else if (est.aberto) { est.aberto = null; desenha(); }
});

/* ---------- janela por cima e o botão Atualizar ---------- */
function janela(html) {
  const j = $('janela');
  j.innerHTML = `<div class="card janela" role="dialog" aria-modal="true">${html}</div>`;
  j.classList.add('aberta');
  j.onclick = ev => { if (ev.target === j || ev.target.closest('[data-fecha]')) fechaJanela(); };
  return j;
}
const fechaJanela = () => { $('janela').classList.remove('aberta'); $('janela').innerHTML = ''; };
const posts = n => n === 1 ? '1 post' : `${n} posts`;

function caixaAtualizar() {
  if (!S) return janela('<h2>Sem resposta</h2><p>O programa do Estudo não respondeu. Rode abrir.py de novo e recarregue a página.</p><button class="b largo" data-fecha>Fechar</button>');
  if (S.rodando) return janela(`<h2>Trabalhando</h2><p>${e(S.etapa)}${S.total ? `: ${S.feito} de ${S.total}` : ''}</p><div class="barra"><div style="width:${S.total ? Math.max(6, Math.round(S.feito / S.total * 100)) : 6}%"></div></div><p class="m">Pode fechar esta janela: o trabalho continua.</p><button class="b largo" data-fecha>Fechar</button>`);
  const u = S.ultimo;
  const ult = !u ? '' : u.ok ? `<p class="m">Última vez: ${u.analisados} ${u.analisados === 1 ? 'analisado' : 'analisados'}, ${u.efeitos} ${u.efeitos === 1 ? 'efeito novo' : 'efeitos novos'}, ${u.segundos} s${u.custo_usd ? `, cerca de US$ ${String(u.custo_usd).replace('.', ',')} (valor informado pelo Claude Code)` : ''}.</p>${u.falhas.length ? `<p>Ficaram sem análise: ${u.falhas.map(f => `@${e(f.post)} (${e(f.erro)})`).join('; ')}</p>` : ''}` : `<p><b>Não deu certo:</b> ${e(u.erro)}</p>`;
  const semClaude = S.claude ? '' : '<p><b>Claude Code não encontrado.</b> Instale, faça o login e feche e abra o Estudo.</p>';
  const j = janela(S.novos ? `<h2>${posts(S.novos)} sem análise</h2>
    <p><b>A análise usa a cota do Claude da sua conta.</b> Nesta rodada: ${posts(S.novos)}. O que ele lê de cada post (legenda, fala e quadros) é enviado à Anthropic.</p>
    ${S.whisper ? '' : '<p class="m">Sem o whisper configurado: a análise é feita sem a fala dos vídeos.</p>'}${semClaude}${ult}
    <button class="b pri largo" data-modo="rapido" ${S.claude ? '' : 'disabled'}>Analisar ${posts(S.novos)} (${e(S.modelo)}, mais barato)</button>
    <button class="b largo" data-modo="caprichado" ${S.claude ? '' : 'disabled'}>Analisar ${posts(S.novos)} caprichado (${e(S.caprichado)}, gasta mais)</button>
    <button class="b largo" data-modo="sem">Só preparar os quadros, sem IA</button><button class="b largo" data-fecha>Agora não</button>`
    : `<h2>Nada novo</h2><p>${S.total_posts ? 'Todos os posts das pastas já foram analisados.' : 'Ainda não há posts na pasta da mídia.'}</p>${ult}<button class="b largo" data-fecha>Fechar</button>`);
  j.querySelectorAll('[data-modo]').forEach(b => b.onclick = () => api('/api/atualizar', { modo: b.dataset.modo }).then(() => olhar(true)).catch(falhou));
}
let relogio = 0, ocupado = false;
function olhar(abrir) {
  clearTimeout(relogio);
  return api('/api/estado').then(d => {
    const terminou = ocupado && !d.rodando, mudou = !S || S.chegando !== d.chegando || S.novos !== d.novos || ocupado !== d.rodando;
    S = d; ocupado = d.rodando;
    $('bt-at').textContent = d.rodando ? 'Trabalhando' : d.novos ? `Atualizar (${d.novos})` : 'Atualizar';
    const aberta = $('janela').querySelector('[data-estado]');
    if (abrir || aberta) { caixaAtualizar(); if (S.rodando) $('janela').firstChild.dataset.estado = 1; }
    if (d.rodando) relogio = setTimeout(olhar, 1500);
    if (terminou) return carregar();
    if (D && mudou) { if (est.tela === 'separar') desenha(); else menu(); }
  }).catch(() => { S = null; $('bt-at').textContent = 'Programa fechado'; });
}
$('bt-at').onclick = () => olhar(false).then(() => { caixaAtualizar(); if (S && S.rodando) $('janela').firstChild.dataset.estado = 1; });
