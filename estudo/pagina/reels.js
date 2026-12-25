/* Tela Reels e pins: cartões com número fixo (R45), nota do Claude e estrelas, e o post aberto. */
'use strict';
const minhas = p => D.estrelas[p.chave] || 0;
const estrelas = (atual, alvo, rotulo) => `<div class="es" role="group" aria-label="Estrelas de ${rotulo}">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="${n <= atual ? 'on' : ''}" ${alvo} data-n="${n}" aria-pressed="${n === atual}" aria-label="${n} ${n === 1 ? 'estrela' : 'estrelas'}">★</button>`).join('')}</div>`;
const nota = p => p.a.nota ? `<span class="et" title="Quanto o Claude acha que serve como referência, de 1 a 5">Nota do Claude: ${e(p.a.nota)}</span>` : '<span class="et">Sem análise</span>';
const avatar = p => p.foto ? `<img class="av" src="${e(p.foto)}" alt="" loading="lazy">` : `<span class="av">${e(p.perfil[0])}</span>`;
const capa = p => p.videos[0] ? `<video muted playsinline preload="metadata" src="${e(p.videos[0].url)}#t=1"></video>` : `<img loading="lazy" src="${e(p.imagens[0].url)}" alt="">`;
const tituloPost = p => p.a.titulo_curto || p.titulo || p.codigo;
const efDoPost = p => efVivos().filter(x => x.chave === p.chave);
const pedidoPost = p => `Use a referência R${p.num} do meu Estudo dos Reels ("${tituloPost(p)}") neste trabalho. Para ver a referência, rode: ${D.ajustes.python} "${D.ajustes.programa}/efeitos.py" R${p.num}\n\nO que quero: `;

function filtrados() {
  const n = numero();
  return D.posts.filter(p => n ? (n.l === 'e' ? false : p.num === n.n)
    : (est.pasta === null || p.assunto === est.pasta) && (est.rede === 'todos' || p.rede === est.rede) && (est.cat === 'todos' || (p.a.categorias || []).includes(est.cat))
      && minhas(p) >= est.minimo && (!est.q || casa(textoPost(p))))
    .sort((a, b) => (est.ordem === 'estrelas' ? minhas(b) - minhas(a) : est.ordem === 'nota' ? (b.a.nota || 0) - (a.a.nota || 0) : est.ordem === 'numero' ? a.num - b.num : 0) || b.postado.localeCompare(a.postado) || b.num - a.num);
}
const opcoes = (lista, atual) => lista.map(([v, r]) => `<option value="${e(v)}" ${String(v) === String(atual) ? 'selected' : ''}>${e(r)}</option>`).join('');

T.reels = {
  html() {
    const l = filtrados(), cats = [...new Set(D.posts.flatMap(p => p.a.categorias || []))].sort();
    if (!D.posts.length) return `<h1>Reels e pins</h1><div class="card"><p><b>Ainda não há posts.</b></p><p>Baixe um Reels ou pin com a extensão. O Estudo procura em <code>${e(D.ajustes.pasta_midia)}</code>${D.ajustes.midia_existe ? '' : ' (essa pasta ainda não existe)'}, dentro de <code>Instagram</code> e <code>Pinterest</code>.</p><p class="m">Se a extensão salva em outro lugar, aponte a pasta em <code>${e(D.ajustes.config)}</code>.</p></div>`;
    return `<h1>${est.pasta === null ? 'Reels e pins' : e(est.pasta || 'Na caixa de entrada')}</h1>
    <div class="filtros"><select id="f-rede" aria-label="Rede">${opcoes([['todos', 'Rede: todas'], ['instagram', 'Instagram'], ['pinterest', 'Pinterest']], est.rede)}</select>
    <select id="f-cat" aria-label="Serve para">${opcoes([['todos', 'Serve para: tudo'], ...cats.map(c => [c, c.replace(/-/g, ' ')])], est.cat)}</select>
    <select id="f-min" aria-label="Suas estrelas">${opcoes([[0, 'Estrelas: todas'], [1, 'Com alguma estrela'], [3, '3 estrelas ou mais'], [5, 'Só 5 estrelas']], est.minimo)}</select>
    <select id="f-ordem" aria-label="Ordem">${opcoes([['data', 'Mais recentes primeiro'], ['numero', 'Por número'], ['estrelas', 'Suas estrelas primeiro'], ['nota', 'Nota do Claude primeiro']], est.ordem)}</select></div>
    ${est.q ? `<p class="m" role="status">${l.length} ${l.length === 1 ? 'resultado' : 'resultados'} para "${e(est.q)}".</p>` : ''}
    ${l.length ? `<div class="grade">${l.map(p => { const n = efDoPost(p).length; return `<article class="card pc"><button class="capa" data-post="${e(p.chave)}" aria-label="Abrir o R${p.num}">${capa(p)}<span class="num">R${p.num}</span></button>
      <div class="pc-c"><div class="linha">${avatar(p)}<span>@${e(p.perfil)}</span></div>${estrelas(minhas(p), `data-ep="${e(p.chave)}"`, 'R' + p.num)}<b>${e(tituloPost(p))}</b><div>${nota(p)} <span class="tag">${p.rede === 'pinterest' ? 'Pinterest' : 'Instagram'}</span> <span class="n m">${dia(p.postado)}</span></div>
      ${n ? `<button class="l" data-efpost="${p.num}">${n} ${n === 1 ? 'efeito' : 'efeitos'}</button>` : ''}${usadoTxt({ post: p.chave })}</div></article>`; }).join('')}</div>` : '<div class="card vazio">Nada encontrado. Tente outra palavra ou tire um filtro.</div>'}`;
  },
  ligar(t) {
    [['f-rede', 'rede'], ['f-cat', 'cat'], ['f-min', 'minimo'], ['f-ordem', 'ordem']].forEach(([id, k]) => { const s = t.querySelector('#' + id); if (s) s.onchange = () => { est[k] = k === 'minimo' ? +s.value : s.value; desenha(); }; });
  },
};
const abrirPost = (chave, aba, ef) => { const x = ef && efeito(ef); Object.assign(est, { aberto: chave, aba: aba || 'post', midia: x ? x.video : 0, ef: ef || null, marca: null }); desenha(); };

/* Ligações que valem em qualquer tela e dentro do post aberto. */
T.ligar = raiz => {
  raiz.querySelectorAll('[data-post]').forEach(b => b.onclick = () => abrirPost(b.dataset.post));
  raiz.querySelectorAll('[data-efpost]').forEach(b => b.onclick = () => { est.q = $('busca').value = 'R' + b.dataset.efpost; ir({ tela: 'efeitos', pasta: null, grupo: null }); });
  raiz.querySelectorAll('[data-ep]').forEach(b => b.onclick = () => {
    const chave = b.dataset.ep, n = +b.dataset.n;
    api('/api/estrela', { chave, n: D.estrelas[chave] === n ? 0 : n }).then(d => { D.estrelas = d.estrelas; desenha(); }).catch(falhou);
  });
  raiz.querySelectorAll('[data-pedidopost]').forEach(b => b.onclick = () => { const p = postDe(b.dataset.pedidopost); copiar(pedidoPost(p), `Pedido do R${p.num} copiado. Cole no Claude e complete.`); });
};

const blocos = o => Object.entries(o || {}).map(([k, v]) => `<div class="bloco"><b>${e(k.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()))}</b>${Array.isArray(v) ? `<ul>${v.map(x => `<li>${e(x)}</li>`).join('')}</ul>` : e(v)}</div>`).join('');
T.gaveta = () => {
  const g = $('gaveta'), p = est.aberto && postDe(est.aberto);
  if (!p) { est.aberto = null; g.classList.remove('aberta'); g.innerHTML = ''; return; }
  const a = p.a, mids = [...p.videos.map(v => ({ v: v.url })), ...p.imagens.map(v => ({ i: v.url }))], m = mids[est.midia] || mids[0];
  const abas = [['post', 'Post', 1], ['ensina', 'O que ensina', (a.o_que_ensina || []).length], ['ferr', 'Ferramentas', (a.ferramentas || []).length], ['efeitos', 'Efeitos', p.videos.length],
    ['edicao', 'Edição', Object.keys(a.edicao || {}).length], ['visual', 'Visual', Object.keys(a.visual || {}).length], ['prompts', 'Prompts', (a.prompts_mostrados || []).length], ['fala', 'Fala', p.transcricoes.some(Boolean)]].filter(x => x[2]);
  if (!abas.some(x => x[0] === est.aba)) est.aba = 'post';
  const corpo = {
    post: () => `<h2>${e(tituloPost(p))}</h2><p>${e(a.resumo || 'Ainda não analisado. Use o botão Atualizar.')}</p>
      <div class="linha"><button class="b pri" data-usar="P${e(p.chave)}">Usar num vídeo</button><button class="b" data-pedidopost="${e(p.chave)}">Copiar pedido</button></div>${usadoTxt({ post: p.chave })}
      ${a.nota_motivo ? `<div class="bloco"><b>Por que essa nota</b>${e(a.nota_motivo)}</div>` : ''}${p.legenda ? `<div class="bloco"><b>Legenda do post</b><p class="pre">${e(p.legenda)}</p></div>` : ''}
      ${(a.palavras_chave || []).length ? `<div class="bloco"><b>Palavras-chave</b>${a.palavras_chave.map(c => `<span class="tag">${e(c)}</span>`).join('')}</div>` : ''}${a.duvidas ? `<div class="bloco"><b>Dúvidas</b>${e(a.duvidas)}</div>` : ''}`,
    ensina: () => a.o_que_ensina.map(d => `<div class="bloco"><b>${e(d.dica)}</b>${d.como_fazer ? `<div><span class="m">Como fazer:</span> ${e(d.como_fazer)}</div>` : ''}${d.exemplo_de_uso ? `<div><span class="m">Exemplo de uso:</span> ${e(d.exemplo_de_uso)}</div>` : ''}</div>`).join(''),
    ferr: () => '<p class="m">Citadas no post. Confira o endereço antes de instalar qualquer coisa.</p>' + a.ferramentas.map(f => `<div class="bloco"><b>${e(f.nome)} <span class="tag">${e(f.tipo)}</span></b>${e(f.o_que_faz)}<div>${e(f.endereco)}</div>${f.duvida ? `<div class="m">Dúvida: ${e(f.duvida)}</div>` : ''}</div>`).join(''),
    efeitos: () => abaEfeitos(p), edicao: () => blocos(a.edicao), visual: () => blocos(a.visual),
    prompts: () => a.prompts_mostrados.map(t => `<pre>${e(t)}</pre>`).join(''), fala: () => p.transcricoes.map(t => `<div class="bloco">${e(t || '(sem fala)')}</div>`).join(''),
  }[est.aba]();
  const lado = `<div class="g-cab"><div class="linha"><span class="num" style="position:static">R${p.num}</span><div class="quem"><b>@${e(p.perfil)}</b><div class="m">${dia(p.postado)} · ${link(p.url, 'Abrir no ' + (p.rede === 'pinterest' ? 'Pinterest' : 'Instagram'))}</div></div><button class="fechar" aria-label="Fechar">✕</button></div>
    <div class="linha">${estrelas(minhas(p), `data-ep="${e(p.chave)}"`, 'R' + p.num)}${nota(p)}</div></div>
    <div class="g-abas">${abas.map(([k, r]) => `<button class="${est.aba === k ? 'on' : ''}" data-aba="${k}">${r}</button>`).join('')}</div><div class="g-corpo">${corpo}</div>`;
  const id = p.chave + '#' + est.midia, velho = g.querySelector('.post');
  if (velho && velho.dataset.id === id) velho.querySelector('.lado').innerHTML = lado;   // trocar de aba não reinicia o vídeo
  else g.innerHTML = `<div class="post" data-id="${e(id)}"><div class="palco"><div class="m-tela">${!m ? '' : m.v ? `<video controls autoplay muted playsinline src="${e(m.v)}"></video>` : `<img src="${e(m.i)}" alt="">`}</div>
    ${mids.length > 1 ? `<div class="tira">${mids.map((x, n) => `<button class="${n === est.midia ? 'on' : ''}" data-midia="${n}">${x.v ? 'Vídeo' : 'Imagem'} ${n + 1}</button>`).join('')}</div>` : ''}</div><div class="lado">${lado}</div></div>`;
  g.classList.add('aberta');
  g.querySelectorAll('.tira button').forEach(b => b.classList.toggle('on', +b.dataset.midia === est.midia));
  g.querySelector('.fechar').onclick = () => { est.aberto = null; desenha(); };
  g.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => { est.aba = b.dataset.aba; T.gaveta(); });
  g.querySelectorAll('[data-midia]').forEach(b => b.onclick = () => { Object.assign(est, { midia: +b.dataset.midia, ef: null, marca: null }); T.gaveta(); });
  g.onclick = ev => { if (ev.target === g) { est.aberto = null; desenha(); } };
  T.ligar(g);
  ligarEfeitos(g);
  ligarUsos(g);
};
