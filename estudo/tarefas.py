"""O que demora (preparar, analisar, sugerir assuntos) roda por trás, uma coisa de cada vez."""
import queue
import threading
import time

import analisar
import catalogo
import config
import efeitos
import numeros
import processar
import processos
import separar

estado = {"rodando": False, "etapa": "", "feito": 0, "total": 0, "ultimo": None, "proposta": None}
_trava = threading.Lock()


def numerar_tudo(posts):
    """Os mais antigos ganham os primeiros números."""
    return numeros.numerar([p["chave"] for p in sorted(posts, key=lambda p: (p["postado"], p["chave"]))])


def _em_paralelo(itens, funcao):
    """Threads que não seguram o Ctrl+C."""
    fila, saida = queue.Queue(), queue.Queue()
    for x in itens:
        fila.put(x)

    def trabalhar():
        while not processos.parando.is_set():
            try:
                x = fila.get_nowait()
            except queue.Empty:
                return
            try:
                saida.put((x, funcao(x)))
            except Exception as e:
                saida.put((x, (0.0, str(e)[:200])))
    for _ in range(config.EM_PARALELO):
        threading.Thread(target=trabalhar, daemon=True).start()
    for _ in itens:
        yield saida.get()


def _atualizar(modo):
    inicio, falhas, feitos, custo = time.time(), [], 0, 0.0
    modelo = None if modo == "sem" else (config.C.modelo_caprichado if modo == "caprichado" else config.C.modelo)
    claude = analisar.achar_claude() if modelo else None
    if modelo and not claude:
        raise RuntimeError("não achei o Claude Code neste computador")
    estado.update(etapa="Preparando os quadros (no seu computador, sem IA)", feito=0, total=0)
    processar.processar_novos(lambda feito, total: estado.update(feito=feito, total=total))
    numerar_tudo(catalogo.posts())
    fila = analisar.sem_analise() if modelo else []
    if fila:
        estado.update(etapa=f"Analisando com o Claude ({modelo})", feito=0, total=len(fila))
        for post, (c, erro) in _em_paralelo(fila, lambda p: analisar.analisar_post(p, claude, modelo)):
            custo += c
            estado["feito"] += 1
            if erro:
                falhas.append({"post": post["perfil"], "erro": erro})
            else:
                feitos += 1
    entrou, _ = efeitos.colher()
    estado["ultimo"] = {"ok": True, "analisados": feitos, "falhas": falhas, "efeitos": entrou,
                        "custo_usd": round(custo, 4), "segundos": round(time.time() - inicio)}


def _propor(_):
    claude = analisar.achar_claude()
    if not claude:
        raise RuntimeError("não achei o Claude Code neste computador")
    lista, custo = separar.propor(claude, config.C.modelo, lambda feito, total: estado.update(feito=feito, total=total))
    estado["proposta"] = {"lista": lista, "custo_usd": round(custo, 4),
                          "assuntos": sorted(set(catalogo.assuntos()) | {x["pasta"] for x in lista if x["pasta"]})}


def _rodar(funcao, arg):
    try:
        funcao(arg)
    except Exception as e:
        estado["ultimo"] = {"ok": False, "erro": str(e)[:400], "falhas": []}
    finally:
        estado.update(rodando=False, etapa="")


def comecar(qual, modo=None):
    """qual: "atualizar" ou "propor". Devolve False se já tem algo rodando."""
    with _trava:
        if estado["rodando"]:
            return False
        estado.update(rodando=True, etapa="Começando", feito=0, total=0, ultimo=None)
    if qual == "propor":
        estado.update(etapa="Descobrindo o assunto de cada post", proposta=None)
    threading.Thread(target=_rodar, args=(_propor if qual == "propor" else _atualizar, modo), daemon=True).start()
    return True
