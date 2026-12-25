"""Lê e grava os JSON da pessoa: um de cada vez e sem deixar arquivo pela metade. Funciona em Mac, Windows e Linux."""
import contextlib
import json
import os
import threading
import time

import config

_local = threading.Lock()


def ler_json(arq, vazio):
    try:
        return json.loads(arq.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return vazio


def gravar_json(arq, dados):
    arq.parent.mkdir(parents=True, exist_ok=True)
    novo = arq.with_name(f"{arq.name}.{os.getpid()}-{threading.get_ident()}.novo")
    novo.write_text(json.dumps(dados, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    for tentativa in range(5):   # no Windows, a troca falha se alguém estiver lendo naquele instante
        try:
            return os.replace(novo, arq)
        except PermissionError:
            if tentativa == 4:
                raise
            time.sleep(0.1)


@contextlib.contextmanager
def _entre_programas(nome):
    """Trava para o servidor e a linha de comando não gravarem juntos."""
    config.C.cache.mkdir(parents=True, exist_ok=True)
    with open(config.C.cache / f"{nome}.trava", "a+b") as f:
        if os.name == "nt":
            import msvcrt
            f.seek(0)
            msvcrt.locking(f.fileno(), msvcrt.LK_LOCK, 1)
            try:
                yield
            finally:
                f.seek(0)
                msvcrt.locking(f.fileno(), msvcrt.LK_UNLCK, 1)
        else:
            import fcntl
            fcntl.flock(f, fcntl.LOCK_EX)   # solta quando o arquivo fecha
            yield


@contextlib.contextmanager
def trancado(arq, vazio):
    """Lê, deixa mudar e grava. Deu erro no meio: nada é gravado. Arquivo estragado não é sobrescrito."""
    with _local, _entre_programas(arq.stem):
        if arq.exists():
            try:
                d = json.loads(arq.read_text(encoding="utf-8"))
            except ValueError:
                raise ValueError(f"o arquivo {arq.name} está estragado; corrija ou renomeie antes de gravar")
        else:
            d = vazio
        yield d
        gravar_json(arq, d)
