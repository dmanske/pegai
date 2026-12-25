/* Telas Efeitos e Tipos de efeito, e a aba Efeitos do post: cada cartão toca só o trecho, em repetição. */
'use strict';
Object.assign(est, { grupo: null, tipo: 'todos', quais: 'todos', efMin: 0, efOrdem: 'nota' });

const faixa = x => `<span class="n">${seg(x.de)} a ${seg(x.ate)} s</span>`;
const pedidoEf = x => `Use o efeito E${x.id} do meu Estudo dos Reels ("${x.nome}") neste vídeo. Para ver o efeito, rode: ${D.ajustes.python} "${D.ajustes.programa}/efeitos.py" E${x.id}\n\nOnde entra: `;
/* Efeito numa telinha dentro do vídeo: aproxima até ela encher o cartão. */
const zoom = x => { const r = x && x.recorte; if (!r) return ''; const s = Math.min(1 / r[3], 1 / (r[2] * .703)) * .98; return ` style="transform:scale(${s.toFixed(2)}) translate(${((.5 - r[0] - r[2] / 2) * 70.3).toFixed(1)}%,${((.5 - r[1] - r[3] / 2) * 100).toFixed(1)}%)"`; };
const trecho = (x, url) => `<video${zoom(x)} muted playsinline preload="none" data-src="${e(url)}" data-de="${x.de}" data-ate="${x.ate}"></video>`;

function achaEf() {
  const n = numero();
  return efVivos().concat(est.quais === 'escondidos' || n ? D.efeitos.filter(x => x.fora && postDe(x.chave)?.videos[x.video]) : []).filter(x => {
    const p = postDe(x.chave);
    if (n) return n.l === 'r' ? p.num === n.n : x.id === n.n;
    if (est.quais === 'escondidos' ? !x.fora : x.fora) return false;
    return (est.quais !== 'preferidos' || x.estrelas) && x.estrelas >= est.efMin && (!est.grupo || x.grupo === est.grupo) && (est.tipo === 'todos' || x.tipo === est.tipo)
      && (!est.q || casa([x.nome, x.tipo, x.grupo, x.o_que_acontece, x.como_fazer, p.perfil, p.assunto, p.a.titulo_curto].join(' | ')));
  }).sort((a, b) => est.efOrdem === 'numero' ? a.id - b.id : est.efOrdem === 'novos' ? b.id - a.id : b.estrelas - a.estrelas || b.nota - a.nota || a.id - b.id);
}
function cartaoEf(x) {
  const p = postDe(x.chave);
  return `<article class="card pc ${x.fora ? 'fora' : ''}"><button class="capa" data-abreef="${x.id}" aria-label="Abrir o E${x.id}">${trecho(x, p.videos[x.video].url)}<span class="num">E${x.id}</span></button>
  <div class="pc-c">${estrelas(x.estrelas, `data-ee="${x.id}"`, 'E' + x.id)}<b>${e(x.nome)}</b><div class="m">${e(x.grupo)} · R${p.num} · @${e(p.perfil)} · ${faixa(x)}</div>${usadoTxt({ ef: x.id })}
  <button class="b pri largo" data-usar="E${x.id}">Usar num vídeo</button><button class="l" data-pedido="${x.id}">Copiar pedido</button></div></article>`;
}
T.efeitos = {
  html() {
    const l = achaEf(), base = efVivos().filter(x => !est.grupo || x.grupo === est.grupo);
    const escondidos = D.efeitos.filter(x => x.fora).length;
    return `<h1>${e(est.grupo || 'Efeitos')}</h1><p class="m">Gostou de um? Peça pelo número, por exemplo "com o E12 na abertura".${est.grupo ? ' <button class="l" data-tela="efeitos">Ver todos os efeitos</button>' : ''}</p>
    <div class="filtros"><button data-quais="preferidos" class="${est.quais === 'preferidos' ? 'on' : ''}">Preferidos (${base.filter(x => x.estrelas).length})</button>
    ${escondidos ? `<button data-quais="escondidos" class="${est.quais === 'escondidos' ? 'on' : ''}">Escondidos (${escondidos})</button>` : ''}
    <select id="f-tipo" aria-label="Tipo">${opcoes([['todos', 'Tipo: todos'], ...D.tipos.map(t => [t, `${t} (${base.filter(x => x.tipo === t).length})`])], est.tipo)}</select>
    <select id="f-efmin" aria-label="Estrelas">${opcoes([[0, 'Estrelas: todas'], [3, '3 estrelas ou mais'], [5, 'Só 5 estrelas']], est.efMin)}</select>
    <select id="f-efordem" aria-label="Ordem">${opcoes([['nota', 'Melhores primeiro'], ['numero', 'Por número'], ['novos', 'Mais novos primeiro']], est.efOrdem)}</select></div>
    ${est.q && !numero() ? `<p class="m">${l.length} ${l.length === 1 ? 'efeito' : 'efeitos'} para "${e(est.q)}". <button class="l" data-tela="reels">Ver em Reels e pins (${D.posts.filter(p => casa(textoPost(p))).length})</button></p>` : ''}
    ${l.length ? `<div class="grade">${l.map(cartaoEf).join('')}</div>` : `<div class="card vazio">${D.efeitos.length ? 'Nenhum efeito com esse filtro.' : 'Nenhum efeito ainda. Eles aparecem depois da análise, ou você marca um abrindo um Reels, na aba Efeitos.'}</div>`}`;
  },
  ligar(t) {
    t.querySelectorAll('[data-quais]').forEach(b => b.onclick = () => { est.quais = est.quais === b.dataset.quais ? 'todos' : b.dataset.quais; desenha(); });
    [['f-tipo', 'tipo'], ['f-efmin', 'efMin'], ['f-efordem', 'efOrdem']].forEach(([id, k]) => { const s = t.querySelector('#' + id); if (s) s.onchange = () => { est[k] = k === 'efMin' ? +s.value : s.value; desenha(); }; });
    ligarEfeitos(t); ligarUsos(t);
  },
};
const porGrupo = () => D.grupos.map(g => [g, efVivos().filter(x => x.grupo === g).sort((a, b) => b.estrelas - a.estrelas || b.nota - a.nota || a.id - b.id)]).filter(g => g[1].length);
T.tipos = {
  html() {
    const l = porGrupo();
    return `<h1>Tipos de efeito</h1><p class="m">Cada cartão toca um exemplo. Toque para ver todos daquele tipo.</p>${l.length ? `<div class="grade">${l.map(([g, xs]) => `<article class="card pc"><button class="capa" data-grupo="${e(g)}" aria-label="Ver ${e(g)}">${trecho(xs[0], postDe(xs[0].chave).videos[xs[0].video].url)}<span class="num">${xs.length}</span></button>
    <div class="pc-c"><b>${e(g)}</b><div class="m">${xs.slice(0, 2).map(x => e(x.nome)).join(', ')}</div></div></article>`).join('')}</div>` : '<div class="card vazio">Nenhum efeito ainda.</div>'}`;
  },
  ligar(t) { t.querySelectorAll('[data-grupo]').forEach(b => b.onclick = () => { est.q = $('busca').value = ''; ir({ tela: 'efeitos', grupo: b.dataset.grupo, tipo: 'todos', quais: 'todos', efMin: 0 }); }); ligarEfeitos(t); },
};

/* Aba Efeitos do post aberto: os que já têm número e o "marcar um novo". */
function abaEfeitos(p) {
  const l = efDoPost(p), m = est.marca || {};
  const escondido = est.ef && D.efeitos.find(x => x.id === est.ef && x.fora && x.chave === p.chave);
  if (escondido) l.unshift(escondido);
  return `${l.map(x => `<div class="bloco ${est.ef === x.id ? 'on' : ''}"><div class="linha"><span class="num" style="position:static">E${x.id}</span><b>${e(x.nome)}</b><button class="l" data-renomear="${x.id}">Renomear</button></div>
    ${x.o_que_acontece ? `<div>${e(x.o_que_acontece)}</div>` : ''}${x.como_fazer ? `<div><span class="m">Como fazer:</span> ${e(x.como_fazer)}</div>` : ''}
    <div class="linha">${estrelas(x.estrelas, `data-ee="${x.id}"`, 'E' + x.id)}<span class="m">${faixa(x)}</span></div>
    <div class="linha"><button class="l" data-trecho="${x.id}">${est.ef === x.id ? 'Ver o vídeo inteiro' : 'Ver o trecho'}</button><button class="l" data-usar="E${x.id}">Usar num vídeo</button><button class="l" data-pedido="${x.id}">Copiar pedido</button><button class="l" data-fora="${x.id}">${x.fora ? 'Voltar para a lista' : 'Esconder'}</button></div>
    <label class="m">Tipo <select class="in" data-grupoef="${x.id}">${opcoes(D.grupos.map(g => [g, g]), x.grupo)}</select></label>${usadoTxt({ ef: x.id })}</div>`).join('')}
  <div class="bloco"><b>Marcar um efeito que faltou</b><p>Pause o vídeo no começo do efeito e toque em "Começa aqui". Depois, no fim, em "Acaba aqui".</p>
    <div class="linha"><button class="b" data-marca="de">${m.de != null ? `Começa em ${seg(m.de)} s` : 'Começa aqui'}</button><button class="b" data-marca="ate">${m.ate != null ? `Acaba em ${seg(m.ate)} s` : 'Acaba aqui'}</button></div>
    <p><input class="in" id="ef-nome" maxlength="80" placeholder="Nome, por exemplo: Nome girando na tela" aria-label="Nome do efeito" value="${e(m.nome || '')}"></p>
    <p><select class="in" id="ef-grupo" aria-label="Tipo de efeito">${opcoes(D.grupos.map(g => [g, g]), m.grupo || 'Outros')}</select></p>
    <button class="b pri largo" id="ef-salvar">Salvar efeito</button></div>`;
}
/* Prende um vídeo ao trecho: começa no "de" e volta para ele quando chega no "ate". */
function prende(v, de, ate) {
  v._de = de; v._ate = ate;
  const poe = () => { try { v.currentTime = de; } catch (z) { /* ainda sem dados */ } };
  if (v.readyState) poe(); else v.addEventListener('loadedmetadata', poe, { once: true });
  if (v._preso) return;
  v._preso = 1;
  v.addEventListener('timeupdate', () => { if (v._ate != null && (v.currentTime >= v._ate || v.currentTime < v._de - .3)) v.currentTime = v._de; });
  v.addEventListener('ended', () => { if (v._ate != null) { v.currentTime = v._de; v.play().catch(() => {}); } });
}
/* Só toca o que está na tela; o que saiu é descarregado, senão muitos vídeos abertos travam a página. */
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const vigia = new IntersectionObserver(l => l.forEach(({ target: v, isIntersecting }) => {
  if (isIntersecting) { if (!v.getAttribute('src')) { v.src = v.dataset.src; v.preload = 'auto'; prende(v, +v.dataset.de, +v.dataset.ate); } if (!calmo && !est.aberto) v.play().catch(() => {}); }
  else if (v.getAttribute('src')) { v.pause(); v.removeAttribute('src'); v.load(); }
}), { rootMargin: '150px' });

const gravaEf = corpo => api('/api/efeito', corpo).then(d => { const i = D.efeitos.findIndex(x => x.id === d.efeito.id); if (i >= 0) D.efeitos[i] = d.efeito; else D.efeitos.push(d.efeito); return d.efeito; });
const mudaEf = (id, m) => gravaEf({ id, ...m }).then(x => { desenha(); return x; }).catch(falhou);

function ligarEfeitos(raiz) {
  const q = (s, f) => raiz.querySelectorAll(s).forEach(f), g = $('gaveta'), v = () => g.querySelector('.m-tela video');
  q('video[data-src]', x => { vigia.observe(x); if (calmo) x.parentElement.onmouseenter = () => x.play().catch(() => {}); });
  q('[data-abreef]', b => b.onclick = () => abrirPost(efeito(b.dataset.abreef).chave, 'efeitos', +b.dataset.abreef));
  q('[data-ee]', b => b.onclick = () => { const x = efeito(b.dataset.ee), n = +b.dataset.n; mudaEf(x.id, { estrelas: x.estrelas === n ? 0 : n }); });
  q('[data-pedido]', b => b.onclick = () => { const x = efeito(b.dataset.pedido); copiar(pedidoEf(x), `Pedido do E${x.id} copiado. Cole no Claude e complete.`); });
  q('[data-fora]', b => b.onclick = () => { const x = efeito(b.dataset.fora), fora = !x.fora; mudaEf(x.id, { fora }).then(y => y && fora && avisar(`E${x.id} saiu da lista.`, 'Desfazer', () => mudaEf(x.id, { fora: false }))); });
  q('[data-grupoef]', s => s.onchange = () => mudaEf(+s.dataset.grupoef, { grupo: s.value }));
  q('[data-renomear]', b => b.onclick = () => {
    const x = efeito(b.dataset.renomear), j = janela(`<h2>Nome do E${x.id}</h2><p><input class="in" id="novo-nome" maxlength="80" value="${e(x.nome)}" aria-label="Nome"></p><button class="b pri largo" id="salva-nome">Salvar</button><button class="b largo" data-fecha>Cancelar</button>`);
    const i = j.querySelector('#novo-nome'), salva = () => { const nome = i.value.trim(); if (!nome) return avisar('Falta o nome.'); fechaJanela(); mudaEf(x.id, { nome }); };
    i.select(); j.querySelector('#salva-nome').onclick = salva; i.onkeydown = ev => { if (ev.key === 'Enter') salva(); };
  });
  q('[data-trecho]', b => b.onclick = () => {
    const x = efeito(b.dataset.trecho), solta = est.ef === x.id;
    est.ef = solta ? null : x.id; est.midia = x.video; T.gaveta();
    const w = v(); if (!w) return;
    if (solta) w._ate = null; else { prende(w, x.de, x.ate); w.play().catch(() => {}); }
  });
  if (raiz === g && est.ef && v()) { const x = efeito(est.ef); if (x && x.video === est.midia && v()._de !== x.de) prende(v(), x.de, x.ate); }
  const lembra = () => { est.marca = { ...est.marca, nome: g.querySelector('#ef-nome').value, grupo: g.querySelector('#ef-grupo').value }; };
  q('[data-marca]', b => b.onclick = () => {
    if (!v()) return avisar('Escolha um vídeo do post.');
    lembra(); const k = b.dataset.marca; est.marca[k] = v().currentTime; est.marca.video = est.midia;
    if (k === 'de') { est.ef = null; v()._ate = null; delete est.marca.ate; }
    T.gaveta();
  });
  q('#ef-nome', i => i.oninput = lembra); q('#ef-grupo', i => i.onchange = lembra);
  q('#ef-salvar', b => b.onclick = () => {
    lembra(); const m = est.marca;
    if (m.de == null || m.ate == null) return avisar('Falta marcar o começo e o fim no vídeo.');
    if (m.ate <= m.de) return avisar('O fim ficou antes do começo. Marque de novo.');
    if (!m.nome.trim()) return avisar('Falta o nome.');
    b.disabled = true;
    gravaEf({ novo: true, chave: est.aberto, video: m.video || 0, de: m.de, ate: m.ate, nome: m.nome, grupo: m.grupo })
      .then(x => { est.marca = null; est.ef = x.id; desenha(); avisar(`Salvo como E${x.id}. Agora dê as estrelas.`); }).catch(x => { b.disabled = false; falhou(x); });
  });
}
