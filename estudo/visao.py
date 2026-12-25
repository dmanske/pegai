"""Monta o que a página mostra, lendo as pastas na hora (arrastou um post de pasta, a próxima abertura já vê)."""
import os
import shutil
from urllib.parse import quote

import analisar
import armazem
import catalogo
import config
import efeitos
import numeros
import processar
import tarefas
import usos


def url_midia(raiz, base, arquivo):
    return f"/midia/{raiz}/" + quote(arquivo.relative_to(base).as_posix())


def dados():
    posts = catalogo.posts()
    num = tarefas.numerar_tudo(posts)
    efeitos.colher()
    base = config.C.pasta_midia
    saida = []
    for p in posts:
        pasta = catalogo.pasta_do_post(p["chave"])
        m = armazem.ler_json(pasta / "meta.json", {})
        duracoes = {v["nome"]: v["duracao"] for v in m.get("videos", [])}
        saida.append({
            **{k: p[k] for k in ("chave", "perfil", "codigo", "url", "postado", "rede", "assunto", "legenda", "titulo")},
            "num": num[p["chave"]],
            "videos": [{"url": url_midia("p", base, f), "duracao": duracoes.get(f.name)} for f in p["videos"]],
            "imagens": [{"url": url_midia("p", base, f)} for f in p["imagens"]],
            "foto": url_midia("p", base, p["foto"]) if p["foto"] else "",
            "a": armazem.ler_json(pasta / "analise.json", {}),
            "transcricoes": m.get("transcricoes", [])})
    telas = usos.para_tela()
    for v in telas["lista"]:
        arq = v.pop("arquivo")
        v["url"] = "/midia/v/" + quote(arq) if arq else ""
    pv = config.C.pasta_videos
    return {"posts": saida, "efeitos": efeitos.ler()["lista"], "tipos": efeitos.TIPOS, "grupos": list(efeitos.GRUPOS),
            "estrelas": numeros.estrelas(), "usos": telas,
            "ajustes": {"pasta_midia": str(config.C.pasta_midia), "midia_existe": config.C.pasta_midia.is_dir(),
                        "pasta_videos": str(pv) if pv else "", "videos_existe": bool(pv and pv.is_dir()),
                        "config": str(config.C.arquivo), "programa": str(config.AQUI),
                        "python": "python" if os.name == "nt" else "python3"}}


def estado():
    posts = catalogo.posts()
    novos = sum(1 for p in posts if not (catalogo.pasta_do_post(p["chave"]) / "analise.json").exists())
    return {**tarefas.estado, "novos": novos, "total_posts": len(posts), "chegando": sum(1 for p in posts if not p["assunto"]),
            "modelo": config.C.modelo, "caprichado": config.C.modelo_caprichado,
            "claude": bool(analisar.achar_claude()), "whisper": bool(processar.transcritor()), "ffmpeg": bool(shutil.which("ffmpeg"))}
