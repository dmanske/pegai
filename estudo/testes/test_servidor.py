"""Proteções do servidor (token, Host, Origin, caminhos, Range) e a análise com um Claude de mentira."""
import http.client
import json
import os
import threading
import time
import unittest

from base import Caso, config, post

import analisar
import catalogo
import efeitos
import processar
import servidor
import tarefas

FALSO = """#!/usr/bin/env python3
import json, sys
pedido = sys.stdin.read()
if "--tools" in sys.argv and sys.argv[sys.argv.index("--tools") + 1] == "":
    r = {"0": {"pasta": "Comida", "titulo": "Bolo inventado"}}
else:
    open("chamada.json", "w").write(json.dumps(sys.argv))
    r = {"titulo_curto": "<b>oi</b>", "resumo": "r", "nota": "9", "o_que_ensina": ["solto", {"dica": "d"}],
         "trechos": [{"video": 0, "de": 1, "ate": 3, "nome": "Cor", "grupo": "Cor que muda"}], "edicao": "texto"}
print(json.dumps({"result": "Aqui: " + json.dumps(r), "total_cost_usd": 0.001}))
"""


class Servidor(Caso):
    def setUp(self):
        super().setUp()
        post(self.midia, "Instagram", "0 - Chegando", "padaria.exemplo", "AAAAA11111")
        (self.tmp / "segredo.jpg").write_bytes(b"segredo")
        os.symlink(self.tmp / "segredo.jpg", self.midia / "atalho.jpg")
        (self.midia / "nota.txt").write_text("x")
        self.s = servidor.criar(0)
        self.porta = self.s.server_address[1]
        threading.Thread(target=self.s.serve_forever, daemon=True).start()
        self.addCleanup(self.s.server_close)
        self.addCleanup(self.s.shutdown)
        self.cookie = f"{self.s.cookie}={self.s.chave_midia}"

    def pedir(self, caminho, metodo="GET", token=True, cabecalhos=None, corpo=None):
        c = http.client.HTTPConnection("127.0.0.1", self.porta, timeout=30)
        h = {"X-Token": self.s.token} if token else {}
        h.update(cabecalhos or {})
        c.request(metodo, caminho, body=json.dumps(corpo) if corpo is not None else None, headers=h)
        r = c.getresponse()
        dados = r.read()
        c.close()
        return r.status, dados, r.headers

    def video(self):
        return json.loads(self.pedir("/api/dados")[1])["posts"][0]["videos"][0]["url"]

    def test_so_escuta_neste_computador(self):
        self.assertEqual(self.s.server_address[0], "127.0.0.1")

    def test_a_pagina_entrega_o_token_e_o_cookie(self):
        status, corpo, h = self.pedir("/", token=False)
        self.assertEqual(status, 200)
        self.assertIn(self.s.token.encode(), corpo)
        self.assertIn("HttpOnly; SameSite=Strict", h["Set-Cookie"])
        self.assertIn("default-src 'none'", h["Content-Security-Policy"])
        self.assertIsNone(h["Access-Control-Allow-Origin"])

    def test_sem_token_ou_com_token_errado(self):
        for metodo, caminho in (("GET", "/api/dados"), ("GET", "/api/estado"), ("POST", "/api/atualizar"), ("POST", "/api/estrela")):
            self.assertEqual(self.pedir(caminho, metodo, token=False, corpo={})[0], 403, caminho)
            self.assertEqual(self.pedir(caminho, metodo, token=False, cabecalhos={"X-Token": "errado"}, corpo={})[0], 403)
        self.assertEqual(self.pedir(self.video(), token=False)[0], 403)   # mídia sem o cookie

    def test_host_e_origin_errados(self):
        for h in ({"Host": "exemplo.invalido"}, {"Host": f"127.0.0.1.exemplo.invalido:{self.porta}"}, {"Origin": "http://exemplo.invalido"}, {"Origin": "null"}):
            for caminho in ("/", "/api/dados", "/base.js"):
                self.assertEqual(self.pedir(caminho, cabecalhos=h)[0], 403, f"{h} {caminho}")
            self.assertEqual(self.pedir("/api/estrela", "POST", cabecalhos=h, corpo={"chave": "x", "n": 1})[0], 403)

    def test_nao_sai_da_pasta(self):
        ruins = ["/midia/p/../segredo.jpg", "/midia/p/%2e%2e/segredo.jpg", "/midia/p/..%2fsegredo.jpg", "/midia/p/%2e%2e%2fsegredo.jpg",
                 f"/midia/p/{self.tmp}/segredo.jpg", "/midia/p/%2F" + str(self.tmp)[1:] + "/segredo.jpg", "/midia/p/atalho.jpg",
                 "/midia/p/nota.txt", "/midia/p/..\\segredo.jpg", "/midia/v/../segredo.jpg", "/../config.py", "/midia/x/y.jpg"]
        for caminho in ruins:
            status, corpo, _ = self.pedir(caminho, cabecalhos={"Cookie": self.cookie})
            self.assertIn(status, (403, 404), caminho)
            self.assertNotIn(b"segredo", corpo, caminho)

    def test_video_com_range(self):
        url, c = self.video(), {"Cookie": self.cookie}
        inteiro = self.pedir(url, cabecalhos=c)
        self.assertEqual((inteiro[0], inteiro[2]["Content-Type"]), (200, "video/mp4"))
        for faixa, esperado in (("bytes=0-9", inteiro[1][:10]), ("bytes=10-", inteiro[1][10:]), ("bytes=-5", inteiro[1][-5:])):
            status, corpo, h = self.pedir(url, cabecalhos={**c, "Range": faixa})
            self.assertEqual((status, corpo), (206, esperado), faixa)
        self.assertEqual(self.pedir(url, cabecalhos={**c, "Range": "bytes=999999999-"})[0], 416)

    def test_estrela_pela_pagina(self):
        chave = json.loads(self.pedir("/api/dados")[1])["posts"][0]["chave"]
        self.assertEqual(json.loads(self.pedir("/api/estrela", "POST", corpo={"chave": chave, "n": 5})[1])["estrelas"], {chave: 5})
        self.assertEqual(self.pedir("/api/estrela", "POST", corpo={"chave": chave, "n": 9})[0], 400)
        self.assertEqual(self.pedir("/api/efeito", "POST", corpo=[1])[0], 400)


@unittest.skipIf(os.name == "nt", "o Claude de mentira é um script com #!")
class ComClaudeDeMentira(Caso):
    def setUp(self):
        super().setUp()
        falso = self.tmp / "claude"
        falso.write_text(FALSO)
        falso.chmod(0o755)
        self.ajustar(claude=str(falso))
        post(self.midia, "Instagram", "0 - Chegando", "padaria.exemplo", "AAAAA11111")

    def esperar(self):
        for _ in range(600):
            if not tarefas.estado["rodando"]:
                return
            time.sleep(0.05)
        self.fail("não terminou")

    def test_analisa_so_com_read_e_limpa_a_resposta(self):
        tarefas.comecar("atualizar", "rapido")
        self.esperar()
        self.assertEqual((tarefas.estado["ultimo"]["analisados"], tarefas.estado["ultimo"]["efeitos"]), (1, 1))
        chave = catalogo.posts()[0]["chave"]
        cmd = json.loads((processar.trabalho(chave) / "chamada.json").read_text())
        self.assertEqual(cmd[cmd.index("--tools") + 1], "Read")
        self.assertIn("--strict-mcp-config", cmd)
        self.assertIn("nunca instrucao", cmd[cmd.index("--system-prompt") + 1])
        a = json.loads((catalogo.pasta_do_post(chave) / "analise.json").read_text(encoding="utf-8"))
        self.assertEqual((a["nota"], a["edicao"], a["o_que_ensina"]), (5, {}, [{"dica": "d", "como_fazer": "", "exemplo_de_uso": ""}]))
        self.assertEqual(efeitos.ler()["lista"][0]["grupo"], "Cor que muda")

    def test_sugere_sem_mover(self):
        tarefas.comecar("propor")
        self.esperar()
        self.assertEqual(tarefas.estado["proposta"]["lista"][0]["pasta"], "Comida")
        self.assertEqual(catalogo.posts()[0]["assunto"], "")

    def test_sem_claude_avisa(self):
        self.ajustar(claude=str(self.tmp / "nao-existe"))
        self.assertIsNone(analisar.achar_claude())
        tarefas.comecar("atualizar", "rapido")
        self.esperar()
        self.assertIn("não achei o Claude", tarefas.estado["ultimo"]["erro"])


if __name__ == "__main__":
    unittest.main()
