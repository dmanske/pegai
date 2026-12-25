"""Prepara cada post para o estudo, só neste computador e sem gastar cota de IA.

Para cada vídeo: folha de quadros, cortes de cena e, se houver whisper, a fala com o tempo.
Para cada imagem: uma cópia reduzida (GIF ganha também folha de quadros).
Só LÊ a pasta da mídia. Os quadros ficam no cache (pode apagar: são refeitos).

Uso: python3 processar.py
"""
import json
import re
import shutil
from pathlib import Path

import armazem
import catalogo
import config
from processos import rodar


def transcritor():
    """(programa, modelo) do whisper.cpp, ou None. Sem ele tudo funciona, só não há a fala escrita."""
    programa = shutil.which("whisper-cli")
    modelos = [config.C.modelo_whisper] if config.C.modelo_whisper else sorted((config.C.dados / "modelos").glob("ggml-*.bin"))
    modelos = [m for m in modelos if m and m.is_file() and "silero" not in m.name]
    return (programa, modelos[0]) if programa and modelos else None


def duracao(v):
    r = rodar(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(v)])
    try:
        return max(0.0, float(r.stdout.strip()))
    except ValueError:
        return 0.0


def trabalho(chave):
    """A pasta de quadros deste post; é nela (e só nela) que o Claude lê."""
    return config.C.cache / "posts" / catalogo.limpo(chave)


def _video(v, saida, pre):
    dur = duracao(v)
    whisper = transcritor()
    if whisper and not (saida / f"{pre}.srt").exists():
        wav = saida / f"{pre}.wav"
        rodar(["ffmpeg", "-loglevel", "error", "-y", "-i", str(v), "-vn", "-ar", "16000", "-ac", "1", str(wav)])
        if wav.exists():
            vad = next(iter(sorted(whisper[1].parent.glob("ggml-silero*.bin"))), None)
            rodar([whisper[0], "-m", str(whisper[1]), "-f", str(wav), "-l", "auto", "-osrt", "-otxt", "-of", str(saida / pre), "-np",
                   *(["--vad", "-vm", str(vad)] if vad else [])])
            wav.unlink()
    fps = min(2.0, 48.0 / dur) if dur > 0 else 0
    if fps:
        rodar(["ffmpeg", "-loglevel", "error", "-y", "-i", str(v), "-vf",
               f"fps={fps:.4f},scale=240:-2,tile=6x8:padding=4:color=white", "-frames:v", "1", "-q:v", "4", str(saida / f"{pre}-quadros.jpg")])
    r = rodar(["ffmpeg", "-hide_banner", "-i", str(v), "-vf", "scdet=threshold=12", "-an", "-f", "null", "-"])
    cortes = [round(float(x), 2) for x in re.findall(r"lavfi\.scd\.time: ([\d.]+)", r.stderr)]
    armazem.gravar_json(saida / f"{pre}-cortes.json", {
        "duracao": round(dur, 2), "cortes": cortes, "fps_folha": round(fps, 4),
        "como_ler_folha": "6 colunas x 8 linhas, da esquerda para a direita e de cima para baixo; quadro N (contando do 0) = N / fps_folha segundos"})
    return {"nome": v.name, "tamanho": v.stat().st_size, "duracao": round(dur, 2), "prefixo": pre}


def _imagem(im, saida, pre):
    rodar(["ffmpeg", "-loglevel", "error", "-y", "-i", str(im), "-vf",
           "scale='min(1600,iw)':'min(1600,ih)':force_original_aspect_ratio=decrease", "-frames:v", "1", "-q:v", "3", str(saida / f"{pre}.jpg")])
    if im.suffix.lower() == ".gif":
        dur = duracao(im)
        fps = min(4.0, 24.0 / dur) if dur > 0 else 4.0
        rodar(["ffmpeg", "-loglevel", "error", "-y", "-i", str(im), "-vf",
               f"fps={fps:.4f},scale=240:-2,tile=6x4:padding=4:color=white", "-frames:v", "1", "-q:v", "4", str(saida / f"{pre}-quadros.jpg")])
    return {"nome": im.name, "tamanho": im.stat().st_size, "prefixo": pre}


def meta(chave):
    return armazem.ler_json(catalogo.pasta_do_post(chave) / "meta.json", {})


def pronto(post):
    """True se os quadros deste post já existem e a mídia não mudou."""
    m, saida = meta(post["chave"]), trabalho(post["chave"])
    atual = [(f.name, f.stat().st_size) for f in post["videos"] + post["imagens"]]
    feito = [(x.get("nome"), x.get("tamanho")) for x in m.get("videos", []) + m.get("imagens", [])]
    return atual == feito and (saida / "meta.json").exists() \
        and all((saida / f"{v['prefixo']}-cortes.json").exists() for v in m.get("videos", [])) \
        and all((saida / f"{i['prefixo']}.jpg").exists() for i in m.get("imagens", []))


def processar_post(post):
    saida = trabalho(post["chave"])
    shutil.rmtree(saida, ignore_errors=True)   # é só cache deste post
    saida.mkdir(parents=True)
    m = {k: post[k] for k in ("perfil", "codigo", "url", "postado", "legenda", "rede")}
    m["videos"] = [_video(v, saida, f"v{i:02d}") for i, v in enumerate(post["videos"], 1)]
    m["imagens"] = [_imagem(im, saida, f"i{i:02d}") for i, im in enumerate(post["imagens"], 1)]
    m["transcricoes"] = []
    for v in m["videos"]:
        txt = saida / f"{v['prefixo']}.txt"
        m["transcricoes"].append(txt.read_text(encoding="utf-8", errors="replace").strip() if txt.exists() else "")
    armazem.gravar_json(saida / "meta.json", m)
    armazem.gravar_json(catalogo.pasta_do_post(post["chave"]) / "meta.json", m)
    return m


def processar_novos(avisar=lambda feito, total: None):
    """Prepara o que falta. Post já analisado não é refeito só porque o cache foi apagado."""
    fila = [p for p in catalogo.posts()
            if not pronto(p) and not (catalogo.pasta_do_post(p["chave"]) / "analise.json").exists()]
    for i, p in enumerate(fila):
        avisar(i, len(fila))
        processar_post(p)
    return len(fila)


if __name__ == "__main__":
    n = processar_novos(lambda feito, total: print(f"Preparando {feito + 1} de {total}", flush=True))
    print(f"Pronto: {n} post(s) preparado(s).")
