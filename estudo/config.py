"""Todos os ajustes num lugar só. Nada aqui é obrigatório: sem arquivo de configuração, vale o padrão.

Configuração da pessoa (opcional): ~/Pegai Estudo/config.json, por exemplo
    {"pasta_midia": "~/Downloads/Pegai Downloads", "pasta_videos": "~/Videos/Prontos", "modelo": "haiku", "porta": 8791}

Variáveis de ambiente (para testes ou para ter dois estudos separados):
    PEGAI_ESTUDO_DADOS   pasta dos dados (padrão: ~/Pegai Estudo)
    PEGAI_ESTUDO_CACHE   pasta do que pode ser apagado e refeito
"""
import json
import os
import re
import sys
from pathlib import Path
from types import SimpleNamespace

AQUI = Path(__file__).resolve().parent

PADRAO = {
    "pasta_midia": "~/Downloads/Pegai Downloads",   # onde a extensão salva
    "pasta_videos": "",                             # seus vídeos prontos (tela Meus vídeos)
    "modelo": "haiku",                              # análise rápida (o mais barato)
    "modelo_caprichado": "sonnet",                  # análise caprichada
    "modelo_whisper": "",                           # arquivo ggml-*.bin do whisper.cpp (opcional)
    "claude": "",                                   # caminho do Claude Code, se não for achado sozinho
    "porta": 8791,
}
EM_PARALELO = 3          # quantos posts o Claude analisa ao mesmo tempo
TEMPO_MAXIMO_S = 300     # por post
POR_VEZ = 30             # posts por pedido na hora de separar por assunto


def _cache_do_sistema():
    if sys.platform == "darwin":
        return Path.home() / "Library/Caches/pegai-estudo"
    if os.name == "nt":
        return Path(os.environ.get("LOCALAPPDATA") or Path.home() / "AppData/Local") / "pegai-estudo/cache"
    return Path(os.environ.get("XDG_CACHE_HOME") or Path.home() / ".cache") / "pegai-estudo"


def _pasta(texto):
    return Path(os.path.expandvars(str(texto))).expanduser()


def carregar():
    dados = _pasta(os.environ.get("PEGAI_ESTUDO_DADOS") or "~/Pegai Estudo")
    valores, avisos = dict(PADRAO), []
    arquivo = dados / "config.json"
    if arquivo.exists():
        try:
            meus = json.loads(arquivo.read_text(encoding="utf-8-sig"))
            valores.update({k: v for k, v in meus.items() if k in PADRAO and v not in (None, "")})
            avisos += [f"Ajuste desconhecido em config.json: {k}" for k in meus if k not in PADRAO]
        except (ValueError, AttributeError) as erro:
            avisos.append(f"Não consegui ler {arquivo} ({erro}). Usei o padrão. No Windows, escreva as pastas com / no lugar de \\.")
    for k in ("modelo", "modelo_caprichado"):   # vai na linha de comando: só nome de modelo
        if not re.fullmatch(r"[A-Za-z0-9][\w.:-]*", str(valores[k])):
            avisos.append(f"Nome de modelo inválido em {k}; usei {PADRAO[k]}.")
            valores[k] = PADRAO[k]
    try:
        valores["porta"] = int(valores["porta"])
    except (TypeError, ValueError):
        avisos.append("Porta inválida; usei a padrão.")
        valores["porta"] = PADRAO["porta"]
    return SimpleNamespace(
        dados=dados,
        cache=_pasta(os.environ.get("PEGAI_ESTUDO_CACHE") or _cache_do_sistema()),
        pasta_midia=_pasta(valores["pasta_midia"]),
        pasta_videos=_pasta(valores["pasta_videos"]) if valores["pasta_videos"] else None,
        modelo=valores["modelo"], modelo_caprichado=valores["modelo_caprichado"],
        modelo_whisper=_pasta(valores["modelo_whisper"]) if valores["modelo_whisper"] else None,
        claude=str(valores["claude"]), porta=valores["porta"], avisos=avisos, arquivo=arquivo)


C = carregar()


def recarregar():
    global C
    C = carregar()
    return C
