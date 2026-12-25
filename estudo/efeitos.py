"""Efeitos dos vídeos de referência, cada um com um número que nunca muda (E12).

Uso:  python3 efeitos.py R45             mostra um Reels ou pin inteiro pelo número dele
      python3 efeitos.py E12 E30         mostra o efeito e corta o trecho e a folha de quadros para olhar
      python3 efeitos.py --buscar fogo   acha pelo nome, pela descrição ou pelo perfil
      python3 efeitos.py --preferidos    os que têm estrela, da maior para a menor
"""
import contextlib
import datetime
import math
import re
import sys
import unicodedata

import armazem
import catalogo
import config
import numeros
import processar
from processos import rodar

TIPOS = ["Abertura", "Texto", "Transição", "Efeito visual", "Câmera", "Tela e cartões", "Cor e luz"]
# O que se vê na tela, bem específico, e a que tipo geral pertence. (A mesma lista está no PEDIDO-ANALISE.md; um teste confere.)
GRUPOS = {
    "Texto atrás da pessoa": "Texto", "Coisas atrás da pessoa": "Efeito visual", "Palavras gigantes": "Texto",
    "Letra que se monta ou se desfaz": "Texto", "Texto sendo digitado": "Texto", "Legenda com destaque": "Texto",
    "Tarjas e etiquetas": "Texto", "Número contando": "Texto", "Gráfico e ranking": "Tela e cartões",
    "Lista sendo marcada": "Tela e cartões", "Carimbo, risco e X": "Efeito visual", "Cartões em pilha, leque ou fila": "Tela e cartões",
    "Telas e celulares flutuando": "Tela e cartões", "Tela dividida com a pessoa": "Tela e cartões", "Vários vídeos ao mesmo tempo": "Tela e cartões",
    "Câmera que se afasta ou passeia": "Câmera", "Zoom, borrão ou luz que troca a cena": "Transição", "Objeto que puxa a próxima cena": "Transição",
    "Uma coisa vira outra": "Transição", "Antes e depois": "Efeito visual", "Algo se montando por partes": "Efeito visual",
    "Edição de vídeo na tela": "Tela e cartões", "Setas e linhas ligando coisas": "Tela e cartões", "Mapas": "Câmera",
    "Cliques, curtidas e seguir": "Tela e cartões", "Luz, brilho e rastro": "Cor e luz", "Cor que muda": "Cor e luz",
    "Mascote e videogame": "Efeito visual", "Pessoa com efeito": "Efeito visual", "Corpo e anatomia": "Efeito visual", "Outros": "Efeito visual",
}
MINIMO_S, MAXIMO_S = 0.3, 30


def _arq():
    return config.C.dados / "efeitos.json"


def _vazio():
    return {"ultimo": 0, "colhidos": [], "lista": []}


def ler():
    return armazem.ler_json(_arq(), _vazio())


@contextlib.contextmanager
def aberto():
    with armazem.trancado(_arq(), _vazio()) as d:
        yield d


def _tempo(chave, video, de, ate):
    """Confere o trecho contra o vídeo de verdade. A chave vem de fora, então só vale post que já tem número."""
    if chave not in numeros.ler():
        raise ValueError("não achei esse post")
    videos = processar.meta(chave).get("videos")
    video, de, ate = int(video), float(de), float(ate)
    if not (math.isfinite(de) and math.isfinite(ate)):   # max(0.0, nan) viraria 0.0 e passaria
        raise ValueError("o começo e o fim precisam ser números")
    if videos:
        total = len(videos)
    else:   # post ainda não preparado: olha a pasta
        post = catalogo.por_chave().get(chave)
        total = len(post["videos"]) if post else 0
    if not 0 <= video < total:
        raise ValueError("não achei esse vídeo no post")
    dura = float(videos[video]["duracao"]) if videos else processar.duracao(post["videos"][video])
    de, ate = max(0.0, de), min(ate, dura)
    if not MINIMO_S <= ate - de <= MAXIMO_S:
        raise ValueError("o fim precisa vir depois do começo, com até 30 segundos entre os dois")
    return video, round(de, 2), round(ate, 2)


def _nome(texto):
    nome = re.sub(r"\s+", " ", str(texto or "")).strip()[:80]
    if not nome:
        raise ValueError("falta o nome")
    return nome


def _recorte(r):
    """Efeito que aparece numa telinha dentro do vídeo: [x, y, largura, altura], cada um de 0 a 1."""
    r = [round(float(n), 3) for n in r]
    if len(r) != 4 or min(r) < 0 or r[2] < 0.1 or r[3] < 0.1 or r[0] + r[2] > 1 or r[1] + r[3] > 1:
        raise ValueError("recorte fora do vídeo")
    return r


def _novo(d, x, origem):
    video, de, ate = _tempo(x["chave"], x.get("video", 0), x["de"], x["ate"])
    numero = max([d.get("ultimo", 0), *(e["id"] for e in d["lista"])]) + 1
    grupo = x.get("grupo") if x.get("grupo") in GRUPOS else "Outros"
    try:
        nota = max(1, min(5, int(x.get("nota") or 3)))
    except (TypeError, ValueError):
        nota = 3
    efeito = {"id": numero, "nome": _nome(x.get("nome")), "tipo": x.get("tipo") if x.get("tipo") in TIPOS else GRUPOS[grupo],
              "grupo": grupo, "chave": x["chave"], "video": video, "de": de, "ate": ate,
              "o_que_acontece": str(x.get("o_que_acontece") or "")[:600], "como_fazer": str(x.get("como_fazer") or "")[:600],
              "nota": nota, "estrelas": numeros.uma_nota(x.get("estrelas") or 0), "fora": False,
              "origem": origem, "criado": datetime.date.today().isoformat()}
    if x.get("recorte"):
        efeito["recorte"] = _recorte(x["recorte"])
    d["lista"].append(efeito)
    d["ultimo"] = numero
    return efeito


def novo(x, origem="pessoa"):
    with aberto() as d:
        return _novo(d, x, origem)


def mudar(numero, x):
    """Troca só nome, tipo, grupo, estrelas, trecho ou "fora" (escondido). O número e o post nunca mudam."""
    with aberto() as d:
        e = next((e for e in d["lista"] if e["id"] == int(numero)), None)
        if not e:
            raise ValueError("não achei esse número")
        if "nome" in x:
            e["nome"] = _nome(x["nome"])
        if x.get("tipo") in TIPOS:
            e["tipo"] = x["tipo"]
        if x.get("grupo") in GRUPOS:
            e["grupo"] = x["grupo"]
        if "estrelas" in x:
            e["estrelas"] = numeros.uma_nota(x["estrelas"])
        if "fora" in x:
            e["fora"] = bool(x["fora"])
        if "de" in x or "ate" in x:
            _, e["de"], e["ate"] = _tempo(e["chave"], e["video"], x.get("de", e["de"]), x.get("ate", e["ate"]))
        return dict(e)


def colher():
    """Lê o campo "trechos" das análises novas e dá número a cada efeito, uma vez só por post."""
    feitos, entrou, recusados = set(ler()["colhidos"]), 0, []
    novos = []
    for a in sorted((config.C.dados / "posts").glob("*/analise.json")):
        chave = a.parent.name
        trechos = armazem.ler_json(a, {}).get("trechos")
        if chave not in feitos and isinstance(trechos, list) and chave in numeros.ler():
            novos.append((chave, trechos))
    if not novos:
        return 0, []
    with aberto() as d:
        for chave, trechos in novos:
            if chave in d["colhidos"]:
                continue
            for t in trechos:
                try:
                    _novo(d, {**t, "chave": chave, "estrelas": 0, "recorte": None}, "analise")
                    entrou += 1
                except (ValueError, KeyError, TypeError) as erro:
                    recusados.append(f"{chave} {t.get('nome')}: {erro}")
            d["colhidos"].append(chave)
    return entrou, recusados


def _quantas(e):
    return f" · estrelas: {e['estrelas']} de 5" if e["estrelas"] else ""


def mostrar(numero):
    e = next((e for e in ler()["lista"] if e["id"] == numero), None)
    if not e:
        return print(f"E{numero}: não existe.")
    post = catalogo.por_chave().get(e["chave"])
    m = post or processar.meta(e["chave"])
    print(f"E{e['id']} · {e['nome']} · {e['grupo']}{_quantas(e)}{' · escondido' if e['fora'] else ''}\n"
          f"De {e['de']} s a {e['ate']} s do vídeo de @{m.get('perfil')} ({m.get('url')})\n"
          f"O que acontece: {e['o_que_acontece'] or '(marcado à mão: olhar o trecho)'}\nComo fazer: {e['como_fazer'] or '(ver nos quadros)'}\n"
          f"Análise completa: {catalogo.pasta_do_post(e['chave']) / 'analise.json'}")
    if not post or e["video"] >= len(post["videos"]):
        return print("O vídeo não está mais na pasta da mídia: valem a descrição e a análise.")
    v = post["videos"][e["video"]]
    print(f"Vídeo: {v}")
    saida = config.C.cache / "trechos"
    saida.mkdir(parents=True, exist_ok=True)
    dura = e["ate"] - e["de"]
    trecho, folha = saida / f"E{e['id']}.mp4", saida / f"E{e['id']}-quadros.jpg"
    r = e.get("recorte")
    corta = f"crop=iw*{r[2]}:ih*{r[3]}:iw*{r[0]}:ih*{r[1]}," if r else ""   # só a telinha onde o efeito aparece
    ff = ["ffmpeg", "-v", "error", "-y", "-ss", str(e["de"]), "-t", str(dura), "-i", str(v)]
    feito = rodar([*ff, "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", str(trecho)])
    feito2 = rodar([*ff, "-vf", f"{corta}fps={24 / dura:.4f},scale=300:-2,tile=6x4", "-frames:v", "1", str(folha)])
    if feito.returncode or feito2.returncode:
        return print("O ffmpeg não conseguiu cortar o trecho:", (feito.stderr or feito2.stderr)[-300:])
    print(f"Trecho cortado: {trecho}\nFolha de 24 quadros (olhar com Read, um a cada {dura / 24:.2f} s): {folha}")


def _limpo(s):
    return "".join(c for c in unicodedata.normalize("NFD", str(s).lower()) if not unicodedata.combining(c))


def buscar(texto="", so_preferidos=False):
    palavras = _limpo(texto).split()
    return [e for e in sorted(ler()["lista"], key=lambda e: (-e["estrelas"], -e["nota"], e["id"]))
            if not e["fora"] and (e["estrelas"] or not so_preferidos)
            and all(p in _limpo(" ".join([e["nome"], e["tipo"], e["grupo"], e["o_que_acontece"], e["como_fazer"], e["chave"]])) for p in palavras)]


def main(args):
    pedidos = re.findall(r"\b([RrEe]?)(\d+)\b", " ".join(args))
    if "--buscar" in args or "--preferidos" in args:
        for e in buscar(" ".join(a for a in args if not a.startswith("--")), "--preferidos" in args):
            print(f"E{e['id']} · {e['nome']} · {e['grupo']} · @{e['chave'].split('__')[0]} · {e['de']} a {e['ate']} s{_quantas(e)}")
    elif pedidos:
        for letra, n in pedidos:
            try:
                (numeros.mostrar if letra in ("R", "r") else mostrar)(int(n))
            except ValueError as erro:
                print(erro)
            print()
    else:
        print(__doc__)


if __name__ == "__main__":
    for s in (sys.stdout, sys.stderr):
        s.reconfigure(errors="replace")
    main(sys.argv[1:])
