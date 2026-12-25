"""Roda ffmpeg, whisper e claude guardando quem está ligado, para o Ctrl+C fechar tudo."""
import subprocess
import threading

_ativos, _trava = set(), threading.Lock()
parando = threading.Event()


def rodar(cmd, entrada=None, cwd=None, tempo=None):
    if parando.is_set():
        return subprocess.CompletedProcess(cmd, 1, "", "o programa está fechando")
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE if entrada is not None else subprocess.DEVNULL, stdout=subprocess.PIPE,
                         stderr=subprocess.PIPE, cwd=cwd, encoding="utf-8", errors="replace")
    with _trava:
        _ativos.add(p)
    try:
        saida, erro = p.communicate(entrada, timeout=tempo)
    except subprocess.TimeoutExpired:
        p.kill()
        p.communicate()
        raise
    finally:
        with _trava:
            _ativos.discard(p)
    return subprocess.CompletedProcess(cmd, p.returncode, saida, erro)


def parar_tudo():
    parando.set()
    with _trava:
        for p in list(_ativos):
            p.kill()
