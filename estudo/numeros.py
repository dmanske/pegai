"""Número fixo de cada Reels e pin (R45) e as estrelas que a pessoa dá.

A "nota" da análise é a opinião do Claude; as estrelas são a preferência de quem usa.
"""
import armazem
import catalogo
import config
import processar


def _arq():
    return config.C.dados / "numeros.json"


def _arq_estrelas():
    return config.C.dados / "estrelas.json"


def ler():
    return armazem.ler_json(_arq(), {})


def numerar(chaves):
    """Dá número a quem ainda não tem, na ordem recebida. Post apagado continua dono do número dele."""
    d = ler()
    if all(c in d for c in chaves):
        return d
    with armazem.trancado(_arq(), {}) as d:
        for c in chaves:
            if c not in d:
                d[c] = max(d.values(), default=0) + 1
        return dict(d)


def estrelas():
    return armazem.ler_json(_arq_estrelas(), {})


def uma_nota(n):
    n = int(n)
    if not 0 <= n <= 5:
        raise ValueError("as estrelas vão de 0 a 5")
    return n


def estrelar(chave, n):
    """0 tira. Só vale para post que existe."""
    n = uma_nota(n)
    if chave not in ler():
        raise ValueError("não achei esse post")
    with armazem.trancado(_arq_estrelas(), {}) as d:
        if n:
            d[chave] = n
        else:
            d.pop(chave, None)
        return dict(d)


def chave(numero):
    c = next((c for c, n in ler().items() if n == int(numero)), None)
    if not c:
        raise ValueError(f"não existe R{numero}")
    return c


def mostrar(numero):
    """O que o Claude precisa para saber qual é: título, onde estão os arquivos e a análise."""
    c = chave(numero)
    pasta = catalogo.pasta_do_post(c)
    a = armazem.ler_json(pasta / "analise.json", {})
    p = catalogo.por_chave().get(c)
    m = p or processar.meta(c)
    print(f"R{numero} · {a.get('titulo_curto', '(ainda não analisado)')}\n@{m.get('perfil', '?')} · {m.get('url', '')}\n"
          f"Resumo: {a.get('resumo', '')}\nEstrelas: {estrelas().get(c, 'sem estrelas')} · nota do Claude: {a.get('nota', '-')}")
    if not p:
        return print("Os arquivos deste post não estão mais na pasta da mídia.")
    for rotulo, lista in (("Imagem", p["imagens"]), ("Vídeo", p["videos"])):
        for i, f in enumerate(lista, 1):
            print(f"{rotulo} {i}: {f}")
    for q in sorted(processar.trabalho(c).glob("*-quadros.jpg")):
        print(f"Folha de quadros: {q}")
    import efeitos
    meus = [f"E{e['id']} ({e['nome']})" for e in efeitos.ler()["lista"] if e["chave"] == c and not e["fora"]]
    if meus:
        print("Efeitos deste vídeo:", ", ".join(meus))
    print(f"Análise completa: {pasta / 'analise.json'}\nOlhe a imagem ou a folha de quadros com Read antes de usar.")
