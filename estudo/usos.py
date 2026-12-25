"""Qual referência entrou em qual vídeo seu. A tela Meus vídeos mostra o seu vídeo de um lado e as referências do outro.

A pasta dos seus vídeos é a do ajuste "pasta_videos". Vale vídeo solto (o nome do arquivo é o nome do vídeo)
ou uma pasta por vídeo (o que tem "final" no nome ganha; senão, o mais novo).

Uso:  python3 usos.py "Bolo de cenoura"                       mostra o que você escolheu para esse vídeo
      python3 usos.py --anotar "Bolo de cenoura" E12 abertura  anota um efeito (ou o post inteiro: R45)
      python3 usos.py --lista                                  todos os vídeos com referência
"""
import contextlib
import datetime
import re
import sys

import armazem
import catalogo
import config
import efeitos
import numeros


def _arq():
    return config.C.dados / "meus-videos.json"


def ler():
    return armazem.ler_json(_arq(), {"lista": []})


@contextlib.contextmanager
def aberto():
    with armazem.trancado(_arq(), {"lista": []}) as d:
        yield d


def chave_nome(s):
    """"Bolo de cenoura - Final" e "bolo de cenoura" são o mesmo vídeo."""
    s = re.sub(r"[^a-z0-9]+", " ", efeitos._limpo(s)).strip()
    return re.sub(r" final$", "", s)


def _videos(pasta):
    return [p for p in pasta.iterdir() if p.is_file() and not p.is_symlink() and p.suffix.lower() in catalogo.VIDEO and not p.name.startswith(".")]


def prontos():
    """{nome para comparar: (nome, arquivo)} dos vídeos da pasta escolhida."""
    base = config.C.pasta_videos
    achou = {}
    if not base or not base.is_dir():
        return achou
    for p in sorted(base.iterdir()):
        if p.name.startswith(".") or p.is_symlink():
            continue
        if p.is_dir():
            dentro = _videos(p)
            if dentro:
                achou[chave_nome(p.name)] = (p.name, max(dentro, key=lambda f: ("final" in f.stem.lower(), f.stat().st_mtime)))
        elif p.suffix.lower() in catalogo.VIDEO:
            achou[chave_nome(p.stem)] = (p.stem, p)
    return achou


def para_tela():
    achados = prontos()
    lista = []
    for v in ler()["lista"]:
        arq = achados.get(chave_nome(v["nome"]), (None, None))[1]
        lista.append({**v, "arquivo": arq.relative_to(config.C.pasta_videos).as_posix() if arq else ""})
    return {"lista": lista, "nomes": sorted({n for n, _ in achados.values()})}


def _mesma(r, x):
    return (r.get("ef"), r.get("post")) == (x.get("ef"), x.get("post"))


def anotar(nome, ref, onde="", em=None):
    """ref: {"ef": 12} ou {"post": "perfil__codigo"}. A mesma referência no mesmo vídeo só atualiza o onde."""
    if ref.get("ef") is not None:
        ref = {"ef": int(ref["ef"])}
        if ref["ef"] not in {e["id"] for e in efeitos.ler()["lista"]}:
            raise ValueError("não achei esse efeito")
    else:
        ref = {"post": str(ref.get("post") or "")}
        if ref["post"] not in numeros.ler():
            raise ValueError("não achei esse post")
    nome = efeitos._nome(nome)
    with aberto() as d:
        v = next((v for v in d["lista"] if chave_nome(v["nome"]) == chave_nome(nome)), None)
        if not v:
            v = {"nome": nome, "criado": datetime.date.today().isoformat(), "refs": []}
            d["lista"].append(v)
        r = next((r for r in v["refs"] if _mesma(r, ref)), None)
        if not r:
            r = ref
            v["refs"].append(r)
        r["onde"] = re.sub(r"\s+", " ", str(onde or r.get("onde") or "")).strip()[:80]
        if em is not None:
            r["em"] = round(max(0.0, float(em)), 1)
        return dict(v)


def tirar(nome, ref):
    """Tira a referência do vídeo; vídeo que ficou sem nenhuma sai da tela."""
    with aberto() as d:
        v = next((v for v in d["lista"] if v["nome"] == nome), None)
        if not v:
            raise ValueError("não achei esse vídeo")
        v["refs"] = [r for r in v["refs"] if not _mesma(r, ref)]
        d["lista"] = [x for x in d["lista"] if x["refs"]]


def main(a):
    if a[:1] == ["--anotar"] and len(a) >= 4:
        n, r = re.fullmatch(r"[Ee]?(\d+)", a[2]), re.fullmatch(r"[Rr](\d+)", a[2])
        v = anotar(a[1], {"ef": n[1]} if n else {"post": numeros.chave(r[1]) if r else a[2]}, a[3], a[4] if len(a) > 4 else None)
        print(f"Anotado em {v['nome']}: {len(v['refs'])} referência(s).")
    elif a == ["--lista"]:
        for v in ler()["lista"]:
            print(f"{v['nome']} · {len(v['refs'])} referência(s)")
    elif a and not a[0].startswith("-"):
        achou = [v for v in ler()["lista"] if chave_nome(a[0]) in chave_nome(v["nome"])]
        if not achou:
            print("Nada escolhido para esse vídeo. Para ver os nomes: python3 usos.py --lista")
        for v in achou:
            print(f"## {v['nome']}\n")
            for r in v["refs"]:
                print(f"Onde entra: {r['onde'] or '(não informado)'}")
                if "ef" in r:
                    efeitos.mostrar(r["ef"])
                else:
                    numeros.mostrar(numeros.ler()[r["post"]])
                print()
    else:
        print(__doc__)


if __name__ == "__main__":
    for s in (sys.stdout, sys.stderr):
        s.reconfigure(errors="replace")
    main(sys.argv[1:])
