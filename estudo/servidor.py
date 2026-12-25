"""O servidor do estudo: só em 127.0.0.1, com token e conferência de Host e Origin.

Entrega a página, os dados e a mídia (com Range, para o vídeo pular), só de dentro da pasta da mídia e da pasta dos
seus vídeos. Outra página da internet aberta no mesmo navegador não consegue ler nem gravar nada aqui.
"""
import hmac
import json
import os
import re
import secrets
from http.cookies import CookieError, SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

import config
import efeitos
import numeros
import separar
import tarefas
import usos
import visao

PAGINA = config.AQUI / "pagina"
TIPOS_DE_ARQUIVO = {".mp4": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
                    ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif"}
ESTATICOS = {f"/{n}": t for n, t in [("estilo.css", "text/css"), ("base.js", "text/javascript"), ("reels.js", "text/javascript"),
                                     ("efeitos.js", "text/javascript"), ("videos.js", "text/javascript"), ("separar.js", "text/javascript")]}
CSP = ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; "
       "connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")


def arquivo_dentro(base, caminho):
    """O arquivo pedido, só se for mídia e estiver mesmo dentro de `base`. Recusa "..", "\\" e atalho que leva para fora."""
    partes = caminho.split("/")
    if not base or any(p in ("", ".", "..") or "\\" in p or "\0" in p or ":" in p[:2] for p in partes):
        return None
    try:
        raiz = os.path.realpath(base)
        alvo = os.path.realpath(os.path.join(raiz, *partes))
        if os.path.commonpath([raiz, alvo]) != raiz or not os.path.isfile(alvo):
            return None
    except (OSError, ValueError):
        return None
    return Path(alvo) if Path(alvo).suffix.lower() in TIPOS_DE_ARQUIVO else None


def faixa(cabecalho, tamanho):
    """Cabeçalho Range → (começo, fim). None = arquivo inteiro; False = pedido impossível."""
    m = re.fullmatch(r"bytes=(\d*)-(\d*)", (cabecalho or "").strip())
    if not m or not (m[1] or m[2]):
        return None
    if m[1]:
        de, ate = int(m[1]), min(int(m[2]), tamanho - 1) if m[2] else tamanho - 1
    else:
        de, ate = max(0, tamanho - int(m[2])), tamanho - 1
    return (de, ate) if de <= ate and de < tamanho else False


class Pedido(BaseHTTPRequestHandler):
    server_version = "Estudo"
    sys_version = ""
    timeout = 60

    def log_message(self, *a):
        pass

    # ---------- proteção
    def _local(self):
        """Só este computador, só a nossa própria página."""
        porta = self.server.server_address[1]
        nomes = (f"127.0.0.1:{porta}", f"localhost:{porta}")
        origem = self.headers.get("Origin")
        return self.headers.get("Host") in nomes and origem in (None, *(f"http://{n}" for n in nomes))

    def _com_token(self):
        return hmac.compare_digest(self.headers.get("X-Token", "").encode("utf-8", "replace"), self.server.token.encode())

    def _com_cookie(self):
        """O <video> não manda cabeçalho: a mídia é liberada por um cookie que só a nossa página recebe."""
        try:
            c = SimpleCookie(self.headers.get("Cookie", "")).get(self.server.cookie)
        except CookieError:
            return False
        return bool(c) and hmac.compare_digest(c.value.encode("utf-8", "replace"), self.server.chave_midia.encode())

    # ---------- respostas
    def _cabecalhos(self, codigo, tipo, tamanho, extra=()):
        self.send_response(codigo)
        for k, v in (("Content-Type", tipo), ("Content-Length", str(tamanho)), ("X-Content-Type-Options", "nosniff"),
                     ("Referrer-Policy", "no-referrer"), ("Cross-Origin-Resource-Policy", "same-origin"), *extra):
            self.send_header(k, v)
        self.end_headers()

    def _enviar(self, codigo, corpo, tipo, extra=()):
        self._cabecalhos(codigo, tipo, len(corpo), (("Cache-Control", "no-store"), *extra))
        if self.command != "HEAD":
            self.wfile.write(corpo)

    def _json(self, codigo, dados):
        self._enviar(codigo, json.dumps(dados, ensure_ascii=False).encode("utf-8", "replace"), "application/json; charset=utf-8")

    def _midia(self, caminho):
        if not self._com_cookie():
            return self._json(403, {"erro": "não autorizado"})
        m = re.fullmatch(r"/midia/(p|v)/(.+)", caminho)
        alvo = m and arquivo_dentro(config.C.pasta_midia if m[1] == "p" else config.C.pasta_videos, unquote(m[2]))
        if not alvo:
            return self._json(404, {"erro": "não existe"})
        tamanho = alvo.stat().st_size
        pedaco = faixa(self.headers.get("Range"), tamanho)
        if pedaco is False:
            return self._enviar(416, b"", "text/plain", (("Content-Range", f"bytes */{tamanho}"),))
        de, ate = pedaco or (0, tamanho - 1)
        extra = [("Accept-Ranges", "bytes"), ("Cache-Control", "private, max-age=3600")]
        if pedaco:
            extra.append(("Content-Range", f"bytes {de}-{ate}/{tamanho}"))
        self._cabecalhos(206 if pedaco else 200, TIPOS_DE_ARQUIVO[alvo.suffix.lower()], ate - de + 1, extra)
        if self.command == "HEAD":
            return
        with open(alvo, "rb") as f:
            f.seek(de)
            resta = ate - de + 1
            while resta > 0:
                bloco = f.read(min(262144, resta))
                if not bloco:
                    break
                self.wfile.write(bloco)
                resta -= len(bloco)

    # ---------- pedidos
    def do_GET(self):
        try:
            self._get()
        except (BrokenPipeError, ConnectionError, TimeoutError):
            pass   # o navegador desistiu do vídeo: normal
        except Exception as e:
            self._json(500, {"erro": str(e)[:300]})

    do_HEAD = do_GET

    def _get(self):
        if not self._local():
            return self._json(403, {"erro": "não autorizado"})
        caminho = urlsplit(self.path).path
        if caminho == "/":
            html = (PAGINA / "index.html").read_text(encoding="utf-8").replace("__TOKEN__", self.server.token)
            return self._enviar(200, html.encode("utf-8"), "text/html; charset=utf-8", (
                ("Content-Security-Policy", CSP), ("X-Frame-Options", "DENY"),
                ("Set-Cookie", f"{self.server.cookie}={self.server.chave_midia}; Path=/midia; HttpOnly; SameSite=Strict")))
        if caminho in ESTATICOS:
            return self._enviar(200, (PAGINA / caminho[1:]).read_bytes(), ESTATICOS[caminho] + "; charset=utf-8")
        if caminho.startswith("/midia/"):
            return self._midia(caminho)
        if not self._com_token():
            return self._json(403, {"erro": "não autorizado"})
        if caminho == "/api/dados":
            return self._json(200, visao.dados())
        if caminho == "/api/estado":
            return self._json(200, visao.estado())
        self._json(404, {"erro": "não existe"})

    def do_POST(self):
        try:
            self._post()
        except (BrokenPipeError, ConnectionError, TimeoutError):
            pass
        except (ValueError, KeyError, TypeError, AttributeError) as e:
            self._json(400, {"erro": str(e) if type(e) is ValueError else "pedido inválido"})
        except Exception as e:
            self._json(500, {"erro": str(e)[:300]})

    def _post(self):
        if not self._local() or not self._com_token():
            return self._json(403, {"erro": "não autorizado"})
        n = int(self.headers.get("Content-Length") or 0)
        if not 0 <= n <= 2_000_000:
            return self._json(413, {"erro": "pedido grande demais"})
        x = json.loads(self.rfile.read(n) or b"{}")
        caminho = urlsplit(self.path).path
        if caminho == "/api/atualizar":
            modo = x.get("modo") if x.get("modo") in ("rapido", "caprichado", "sem") else "sem"
            return self._json(202, {"ok": True}) if tarefas.comecar("atualizar", modo) else self._json(409, {"erro": "já está atualizando"})
        if caminho == "/api/propor":
            return self._json(202, {"ok": True}) if tarefas.comecar("propor") else self._json(409, {"erro": "já está atualizando"})
        if caminho == "/api/mover":
            if tarefas.estado["rodando"]:
                return self._json(409, {"erro": "espere a atualização terminar"})
            movidos, erros = separar.mover([i for i in x["itens"] if isinstance(i, dict)])
            tarefas.estado["proposta"] = None
            return self._json(200, {"movidos": len(movidos), "erros": erros})
        if caminho == "/api/estrela":
            return self._json(200, {"estrelas": numeros.estrelar(x["chave"], x["n"])})
        if caminho == "/api/efeito":
            return self._json(200, {"efeito": efeitos.novo(x) if x.get("novo") else efeitos.mudar(x["id"], x)})
        if caminho == "/api/uso":
            if x.get("tirar"):
                usos.tirar(x["video"], x["ref"])
            else:
                usos.anotar(x["video"], x["ref"], x.get("onde"), x.get("em"))
            return self._json(200, {"ok": True})
        self._json(404, {"erro": "não existe"})


class Servidor(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = os.name != "nt"   # no Windows, isso deixaria dois programas na mesma porta


def criar(porta):
    s = Servidor(("127.0.0.1", porta), Pedido)
    s.token, s.chave_midia = secrets.token_urlsafe(32), secrets.token_urlsafe(32)   # novos a cada vez que liga
    s.cookie = f"estudo_midia_{s.server_address[1]}"
    return s
