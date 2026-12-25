/* "Usar num vídeo", Meus vídeos (o seu de um lado, as referências do outro) e Já usamos. */
'use strict';
const ONDE = ['Abertura', 'Meio', 'Transição', 'Texto na tela', 'Legenda', 'Fim', 'Estilo do vídeo inteiro'];
const refDe = t => t[0] === 'E' ? { ef: +t.slice(1) } : { post: t.slice(1) };
const refTxt = r => r.ef != null ? 'E' + r.ef : 'P' + r.post;
const mesma = (a, b) => refTxt(a) === refTxt(b);
function usadoTxt(r) {
  const l = D.usos.lista.filter(v => v.refs.some(x => mesma(x, r))), nomes = a => a.map(v => e(v.nome)).join(', ');
  const ja = l.filter(v => v.url), vai = l.filter(v => !v.url);
  return (ja.length ? `<span class="usado">Já usamos em: ${nomes(ja)}</span>` : '') + (vai.length ? `<span class="usado">Vai entrar em: ${nomes(vai)}</span>` : '');
}
/* A referência: o efeito, o post e o vídeo dele. Null se o post saiu da pasta. */
function achaRef(r) {
  const x = r.ef != null ? efeito(r.ef) : null, p = postDe(x ? x.chave : r.post);
  if (!p) return null;
  const m = x ? p.videos[x.video] : p.videos[0];
  const cena = x && m ? trecho(x, m.url) : m ? trecho({ de: 0, ate: Math.min(8, m.duracao || 8) }, m.url) : p.imagens[0] ? `<img loading="lazy" src="${e(p.imagens[0].url)}" alt="">` : '';
  return { x, p, cena, rotulo: x ? 'E' + x.id : 'R' + p.num, nome: x ? x.nome : 'Post inteiro: ' + tituloPost(p) };
}
const capaRef = (r, a) => `<button class="capa" data-ref="${e(refTxt(r))}" aria-label="Abrir ${a.rotulo}">${a.cena}<span class="num">${a.rotulo}</span></button>`;
const pedidoVideo = v => `Faça o vídeo "${v.nome}" com as referências que marquei no meu Estudo dos Reels. Para ver cada uma, rode: ${D.ajustes.python} "${D.ajustes.programa}/usos.py" "${v.nome.replace(/"/g, '')}"\n${v.refs.map(r => { const a = achaRef(r); return `- ${r.onde || 'Onde combinar melhor'}: ${a ? `${a.rotulo} ("${a.nome}")` : refTxt(r)}`; }).join('\n')}\n`;
const gravaUso = corpo => api('/api/uso', corpo).then(() => api('/api/dados')).then(d => { D = d; desenha(); });

function meuVideo(v, em) {
  if (v.url) return `<video class="meu" controls playsinline preload="metadata" src="${e(v.url)}#t=${em || .5}"></video>`;
  return `<div class="card vazio">${D.ajustes.videos_existe ? '<b>Ainda não está na pasta</b><br>Salve o vídeo pronto com este nome e ele aparece aqui.' : '<b>Sem a pasta dos vídeos</b><br>Veja no alto como apontar.'}</div>`;
}
const comoApontar = () => D.ajustes.videos_existe ? '' : `<div class="card"><p><b>Para ver os seus vídeos aqui, diga onde eles ficam.</b></p><p>Crie ou edite o arquivo <code>${e(D.ajustes.config)}</code> com:</p><pre>{ "pasta_videos": "~/Videos/Prontos" }</pre><p class="m">Troque pelo caminho da sua pasta, feche o programa (Ctrl+C) e abra de novo.${D.ajustes.pasta_videos ? ` Hoje está apontando para <code>${e(D.ajustes.pasta_videos)}</code>, que não existe.` : ''}</p></div><br>`;

T.videos = {
  html() {
    const l = D.usos.lista.filter(v => !est.q || casa(v.nome + ' | ' + v.refs.map(r => r.onde + ' ' + (achaRef(r)?.rotulo || '')).join(' | ')));
    return `<h1>Meus vídeos</h1><p class="m">O seu vídeo de um lado, as referências dele do outro. Para juntar uma, toque em "Usar num vídeo" num efeito ou num Reels.</p>${comoApontar()}
    ${l.map(v => { const i = D.usos.lista.indexOf(v); return `<section class="card us"><div>${meuVideo(v)}</div><div><h2>${e(v.nome)}</h2><div class="m">${v.refs.length} ${v.refs.length === 1 ? 'referência' : 'referências'}</div>
      <div class="us-g">${v.refs.map(r => { const a = achaRef(r); return `<div>${a ? capaRef(r, a) : ''}<b>${e(r.onde || 'Sem lugar marcado')}</b><div class="m">${a ? e(a.nome) + ' · @' + e(a.p.perfil) : 'O post saiu da pasta.'}</div><button class="l" data-tira="${i}" data-qual="${e(refTxt(r))}">Tirar</button></div>`; }).join('')}</div>
      <button class="b" data-pedevideo="${i}">Copiar pedido do vídeo</button></div></section>`; }).join('') || `<div class="card vazio">${est.q ? 'Nenhum vídeo com essa busca.' : 'Nenhum vídeo com referência ainda.'}</div>`}`;
  },
  ligar(t) { ligarEfeitos(t); ligarUsos(t); },
};
function usados() {
  const m = new Map();
  D.usos.lista.filter(v => v.url).forEach(v => v.refs.forEach(r => { const k = refTxt(r); if (!m.has(k)) m.set(k, { r, vs: [] }); m.get(k).vs.push([v, r]); }));
  return [...m.values()].sort((a, b) => b.vs.length - a.vs.length);
}
T.quantosUsados = () => usados().filter(({ r }) => achaRef(r)).length;
T.usados = {
  html() {
    const l = usados().map(u => ({ ...u, a: achaRef(u.r) })).filter(u => u.a && (!est.q || casa([u.a.rotulo, u.a.nome, u.a.p.perfil, ...u.vs.map(([v]) => v.nome)].join(' | '))));
    return `<h1>Já usamos</h1><p class="m">Referências que já entraram num vídeo seu que está na pasta.</p>${comoApontar()}
    ${l.map(({ r, vs, a }) => `<section class="card us"><div>${capaRef(r, a)}<b>${e(a.nome)}</b><div class="m">@${e(a.p.perfil)}</div></div><div><h2>${vs.length === 1 ? 'Entrou neste vídeo' : `Entrou em ${vs.length} vídeos`}</h2>
      <div class="us-g">${vs.map(([v, z]) => `<div>${meuVideo(v, z.em)}<b>${e(v.nome)}</b><div class="m">${z.onde ? 'Onde: ' + e(z.onde) : ''}</div></div>`).join('')}</div></div></section>`).join('') || `<div class="card vazio">${est.q ? 'Nada com essa busca.' : 'Nenhuma referência usada ainda.'}</div>`}`;
  },
  ligar(t) { ligarEfeitos(t); ligarUsos(t); },
};

/* Janela "Usar num vídeo": vale para um efeito (E12) ou para o post inteiro. */
function abreUso(r) {
  const a = achaRef(r);
  let ultimo = '';
  try { ultimo = localStorage.getItem('estudo.video') || ''; } catch (z) { /* sem armazenamento */ }
  const nomes = [...new Set([...D.usos.lista.map(v => v.nome), ...D.usos.nomes])];
  const j = janela(`<h2>Usar num vídeo</h2><p>${a.rotulo}: ${e(a.nome)}</p>
    <label>Qual vídeo<input class="in" id="us-v" list="us-vs" value="${e(ultimo)}" placeholder="Escolha um ou escreva o nome de um novo" autocomplete="off"></label><datalist id="us-vs">${nomes.map(n => `<option value="${e(n)}">`).join('')}</datalist>
    <label>Onde entra<input class="in" id="us-o" list="us-os" placeholder="Abertura, transição, fim" autocomplete="off"></label><datalist id="us-os">${ONDE.map(n => `<option value="${n}">`).join('')}</datalist>
    <button class="b pri largo" id="us-s">Salvar</button><button class="b largo" data-fecha>Cancelar</button>`);
  const q = s => j.querySelector(s);
  (ultimo ? q('#us-o') : q('#us-v')).focus();
  q('#us-s').onclick = () => {
    const video = q('#us-v').value.trim();
    if (!video) return avisar('Falta dizer qual vídeo.');
    const onde = q('#us-o').value;
    try { localStorage.setItem('estudo.video', video); } catch (z) { /* sem armazenamento */ }
    fechaJanela();
    gravaUso({ video, ref: r, onde }).then(() => avisar(`Anotado em ${video}.`, 'Ver em Meus vídeos', () => ir({ tela: 'videos', pasta: null }))).catch(falhou);
  };
}
function ligarUsos(raiz) {
  const q = (s, f) => raiz.querySelectorAll(s).forEach(f);
  q('[data-usar]', b => b.onclick = () => abreUso(refDe(b.dataset.usar)));
  q('[data-ref]', b => b.onclick = () => { const r = refDe(b.dataset.ref), a = achaRef(r); abrirPost(a.p.chave, a.x ? 'efeitos' : 'post', a.x ? a.x.id : null); });
  q('[data-pedevideo]', b => b.onclick = () => copiar(pedidoVideo(D.usos.lista[b.dataset.pedevideo]), 'Pedido copiado. Cole no Claude.'));
  q('[data-tira]', b => b.onclick = () => {
    const v = D.usos.lista[b.dataset.tira], r = v.refs.find(y => mesma(y, refDe(b.dataset.qual)));
    gravaUso({ tirar: true, video: v.nome, ref: r }).then(() => avisar(`Tirei de ${v.nome}.`, 'Desfazer', () => gravaUso({ video: v.nome, ref: r, onde: r.onde, em: r.em }).catch(falhou))).catch(falhou);
  });
}
