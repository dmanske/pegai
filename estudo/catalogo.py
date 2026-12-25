"""Lê o que a extensão baixou. A árvore:

  <pasta da mídia>/<Instagram|Pinterest>/0 - Chegando/@perfil - título [código]/    a extensão salva aqui
  <pasta da mídia>/<Instagram|Pinterest>/<Assunto>/@perfil - título [código]/       depois de separado

Quem manda são as pastas: o assunto é o nome da pasta onde o post está. Cada post é reconhecido pelo código do
info.json, então renomear ou arrastar a pasta não perde número, estrela nem efeito.
"""
import datetime
import json
import re
import unicodedata
from pathlib import Path

import config

REDES = {"instagram": "Instagram", "pinterest": "Pinterest"}
CHEGANDO = "0 - Chegando"
VIDEO = {".mp4", ".mov", ".webm"}
IMAGEM = {".jpg", ".jpeg", ".png", ".webp", ".gif"}


def nfc(s):
    return unicodedata.normalize("NFC", str(s))


def bases():
    return {rede: config.C.pasta_midia / nome for rede, nome in REDES.items()}


def limpo(s):
    """Serve de nome de arquivo nos três sistemas. O texto vem do post: nunca pode virar caminho."""
    return re.sub(r"[^\w.-]+", "_", nfc(s)).strip("._")[:80] or "x"


def midias(pasta):
    videos, imagens = [], []
    for f in sorted(pasta.iterdir()):
        if f.name.startswith(".") or f.is_symlink() or not f.is_file() or f.stem == "perfil":
            continue
        if f.suffix.lower() in VIDEO:
            videos.append(f)
        elif f.suffix.lower() in IMAGEM:
            imagens.append(f)
    return videos, imagens


def _endereco(url, rede, codigo):
    """Só abre link do próprio Instagram ou Pinterest; o resto é montado pelo código."""
    if re.match(r"https://([\w-]+\.)?(instagram\.com|pinterest\.[a-z.]{2,6})/", str(url or "")):
        return str(url)
    if rede == "pinterest":
        return f"https://www.pinterest.com/pin/{limpo(codigo)}/"
    return f"https://www.instagram.com/p/{limpo(codigo)}/"


def dados(pasta, rede):
    """info.json da extensão (ou do yt-dlp) e, na falta, o que está escrito no nome da pasta."""
    d = {}
    for j in [pasta / "info.json", *sorted(pasta.glob("*.info.json"))]:
        try:
            d = json.loads(j.read_text(encoding="utf-8-sig"))
            if isinstance(d, dict):
                break
        except (OSError, ValueError):
            pass
        d = {}
    m = re.match(r"@(\S+) - (.*)$", nfc(pasta.name))
    c = re.search(r"\[([A-Za-z0-9_-]{5,})\]", pasta.name)
    perfil = str(d.get("autor") or d.get("channel") or (m[1] if m else "") or pasta.name)
    codigo = str(d.get("codigo") or d.get("id") or (c[1] if c else "") or pasta.name)
    postado = str(d.get("postadoEm") or "")
    if not postado and isinstance(d.get("timestamp"), (int, float)):
        postado = datetime.datetime.fromtimestamp(d["timestamp"], datetime.timezone.utc).isoformat()
    legenda = ""
    for t in sorted(pasta.glob("*.txt")):
        if t.name != "transcricao.txt" and not t.is_symlink():
            legenda = t.read_text(encoding="utf-8", errors="replace").strip()
            if legenda:
                break
    return {"perfil": perfil, "codigo": codigo, "url": _endereco(d.get("url") or d.get("webpage_url"), rede, codigo),
            "postado": postado, "colecao": d.get("colecao"), "legenda": legenda or str(d.get("description") or ""),
            "titulo": re.sub(r"\s*\[[\w-]+\]$", "", m[2] if m else pasta.name)}


def posts():
    """Todos os posts das pastas. assunto "" = ainda na caixa de entrada. Não segue atalho (link)."""
    vistos = {}
    for rede, base in bases().items():
        if not base.is_dir():
            continue
        for assunto in sorted(base.iterdir()):
            if not assunto.is_dir() or assunto.is_symlink() or assunto.name.startswith("."):
                continue
            for pasta in sorted(assunto.iterdir()):
                if not pasta.is_dir() or pasta.is_symlink() or pasta.name.startswith("."):
                    continue
                videos, imagens = midias(pasta)
                if not videos and not imagens:
                    continue
                d = dados(pasta, rede)
                chave = f"{limpo(d['perfil'])}__{limpo(d['codigo'])}"
                foto = next((f for f in sorted(pasta.glob("perfil.*")) if f.suffix.lower() in IMAGEM and not f.is_symlink()), None)
                novo = {**d, "chave": chave, "rede": rede, "assunto": "" if assunto.name == CHEGANDO else nfc(assunto.name),
                        "pasta": pasta, "videos": videos, "imagens": imagens, "foto": foto}
                if chave not in vistos or (not vistos[chave]["assunto"] and novo["assunto"]):   # baixado duas vezes
                    vistos[chave] = novo
    return list(vistos.values())


def por_chave():
    return {p["chave"]: p for p in posts()}


def assuntos():
    """As pastas de assunto que existem hoje, nas duas redes."""
    return sorted({nfc(a.name) for b in bases().values() if b.is_dir() for a in b.iterdir()
                   if a.is_dir() and not a.is_symlink() and a.name != CHEGANDO and not a.name.startswith(".")})


def pasta_do_post(chave):
    """Onde ficam os dados da pessoa sobre um post (análise, transcrição)."""
    return config.C.dados / "posts" / Path(limpo(chave)).name
