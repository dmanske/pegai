"""Leitura das pastas, números, efeitos, vídeos e separação."""
import json
import os
import unittest

from base import RAIZ, Caso, config, molde, post

import catalogo
import efeitos
import numeros
import processar
import separar
import tarefas
import usos


class Pastas(Caso):
    def test_le_os_posts_e_o_assunto(self):
        post(self.midia, "Instagram", "0 - Chegando", "padaria.exemplo", "AAAAA11111")
        post(self.midia, "Pinterest", "Comida", "cozinha.exemplo", "123456789", video=False,
             info={"autor": "cozinha.exemplo", "codigo": "123456789", "url": "javascript:alert(1)"})
        p = {x["perfil"]: x for x in catalogo.posts()}
        self.assertEqual(p["padaria.exemplo"]["assunto"], "")
        self.assertEqual(p["cozinha.exemplo"]["assunto"], "Comida")
        self.assertEqual(p["cozinha.exemplo"]["url"], "https://www.pinterest.com/pin/123456789/")

    def test_codigo_do_post_nao_vira_caminho(self):
        post(self.midia, "Instagram", "0 - Chegando", "x", "BBBBB22222", info={"autor": "../../fora", "codigo": "../../../etc"})
        chave = catalogo.posts()[0]["chave"]
        self.assertNotIn("/", chave)
        self.assertEqual(catalogo.pasta_do_post(chave).parent, config.C.dados / "posts")

    def test_atalho_para_fora_nao_entra(self):
        post(self.tmp / "fora", "Instagram", "0 - Chegando", "outro.exemplo", "CCCCC33333")
        (self.midia / "Instagram/0 - Chegando").mkdir(parents=True)
        os.symlink(next((self.tmp / "fora/Instagram/0 - Chegando").iterdir()), self.midia / "Instagram/0 - Chegando/atalho")
        self.assertEqual(catalogo.posts(), [])

    def test_config_ruim_usa_o_padrao_e_avisa(self):
        self.ajustar(modelo="haiku --perigoso", porta="abc")
        self.assertEqual((config.C.modelo, config.C.porta), ("haiku", 8791))
        self.assertEqual(len(config.C.avisos), 2)


class Numeros(Caso):
    def setUp(self):
        super().setUp()
        self.pasta = post(self.midia, "Instagram", "0 - Chegando", "padaria.exemplo", "AAAAA11111")
        self.posts = catalogo.posts()
        tarefas.numerar_tudo(self.posts)
        self.chave = self.posts[0]["chave"]

    def test_numero_fica_mesmo_depois_de_mover_e_apagar(self):
        movidos, erros = separar.mover([{"chave": self.chave, "pasta": "Comida", "titulo": "Bolo"}])
        self.assertEqual((len(movidos), erros), (1, []))
        self.assertEqual(catalogo.posts()[0]["assunto"], "Comida")
        post(self.midia, "Instagram", "0 - Chegando", "nova.exemplo", "DDDDD44444")
        self.assertEqual(sorted(tarefas.numerar_tudo(catalogo.posts()).values()), [1, 2])
        self.assertEqual(numeros.ler()[self.chave], 1)

    def test_estrelas(self):
        self.assertEqual(numeros.estrelar(self.chave, 4), {self.chave: 4})
        self.assertEqual(numeros.estrelar(self.chave, 0), {})
        for chave, n in ((self.chave, 6), ("inventado__x", 3)):
            with self.assertRaises(ValueError):
                numeros.estrelar(chave, n)

    def test_efeito_numero_nao_volta_e_trecho_e_conferido(self):
        processar.processar_post(self.posts[0])
        a = efeitos.novo({"chave": self.chave, "de": 1, "ate": 4, "nome": "Vermelho"})
        b = efeitos.novo({"chave": self.chave, "de": 2, "ate": 99, "nome": "Até o fim"})
        self.assertEqual((a["id"], b["id"]), (1, 2))
        self.assertLessEqual(b["ate"], 6.1)
        efeitos.mudar(2, {"fora": True, "estrelas": 5, "nome": "Outro nome"})
        self.assertEqual(efeitos.novo({"chave": self.chave, "de": 0, "ate": 1, "nome": "Três"})["id"], 3)
        for ruim in ({"de": 4, "ate": 1}, {"de": "nan", "ate": 2}, {"video": 7, "de": 0, "ate": 1}, {"chave": "../x", "de": 0, "ate": 1}):
            with self.assertRaises(ValueError):
                efeitos.novo({"chave": self.chave, "nome": "x", **ruim})

    def test_colher_efeitos_da_analise_uma_vez_so(self):
        processar.processar_post(self.posts[0])
        (catalogo.pasta_do_post(self.chave) / "analise.json").write_text(json.dumps({"trechos": [
            {"video": 0, "de": 1, "ate": 3, "nome": "Cor que muda", "grupo": "Cor que muda"}, {"video": 0, "de": 5, "ate": 1, "nome": "ruim"}]}), encoding="utf-8")
        self.assertEqual(efeitos.colher()[0], 1)
        self.assertEqual(efeitos.colher()[0], 0)
        self.assertEqual(efeitos.ler()["lista"][0]["tipo"], "Cor e luz")

    def test_usar_num_video_e_ja_usamos(self):
        processar.processar_post(self.posts[0])
        efeitos.novo({"chave": self.chave, "de": 1, "ate": 3, "nome": "Cor"})
        usos.anotar("Bolo de cenoura", {"ef": 1}, "Abertura")
        usos.anotar("bolo de cenoura - Final", {"post": self.chave}, "Fim")
        v = usos.para_tela()["lista"]
        self.assertEqual((len(v), len(v[0]["refs"]), v[0]["arquivo"]), (1, 2, ""))
        (self.videos / "Bolo de cenoura - Final.mp4").write_bytes(b"x")
        self.assertEqual(usos.para_tela()["lista"][0]["arquivo"], "Bolo de cenoura - Final.mp4")
        usos.tirar("Bolo de cenoura", {"ef": 1})
        usos.tirar("Bolo de cenoura", {"post": self.chave})
        self.assertEqual(usos.ler()["lista"], [])

    def test_mover_nao_sobrescreve_nem_sai_da_pasta(self):
        post(self.midia, "Instagram", "Comida", "padaria.exemplo", "AAAAA11111", titulo="Bolo")
        post(self.midia, "Instagram", "0 - Chegando", "padaria.exemplo", "EEEEE55555")
        chave = next(p["chave"] for p in separar.chegando() if p["codigo"] == "EEEEE55555")
        movidos, _ = separar.mover([{"chave": chave, "pasta": "../../Fora", "titulo": "../x"}])
        alvo = next(a for a in (self.midia / "Instagram").rglob("*") if a.name == movidos[0])
        self.assertIn(self.midia / "Instagram", alvo.parents)
        self.assertFalse((self.tmp / "Fora").exists())
        self.assertEqual(separar.mover([{"chave": "nao__existe", "pasta": "A"}])[0], [])
        self.assertTrue(self.pasta.exists())   # o que não foi confirmado continua na caixa


class Preparar(Caso):
    def test_quadros_cortes_e_copia_da_imagem(self):
        post(self.midia, "Instagram", "0 - Chegando", "v.exemplo", "AAAAA11111")
        post(self.midia, "Pinterest", "0 - Chegando", "i.exemplo", "999999999", video=False)
        self.assertEqual(processar.processar_novos(), 2)
        self.assertEqual(processar.processar_novos(), 0)
        v = next(p for p in catalogo.posts() if p["videos"])
        saida = processar.trabalho(v["chave"])
        self.assertTrue((saida / "v01-quadros.jpg").stat().st_size > 1000)
        cortes = json.loads((saida / "v01-cortes.json").read_text(encoding="utf-8"))
        self.assertAlmostEqual(cortes["duracao"], 6, delta=0.2)
        self.assertTrue(any(abs(t - 3) < 0.2 for t in cortes["cortes"]))
        self.assertNotIn(str(self.midia), (saida / "meta.json").read_text(encoding="utf-8"))


class Arquivos(unittest.TestCase):
    def test_grupos_iguais_no_pedido(self):
        pedido = (RAIZ / "PEDIDO-ANALISE.md").read_text(encoding="utf-8")
        lista = pedido.split("`grupo` é exatamente um destes: ")[1].split(". Use Outros")[0].split("; ")
        self.assertEqual(lista, list(efeitos.GRUPOS))

    def test_nenhum_arquivo_passa_de_600_linhas_nem_corta_texto(self):
        for f in [*RAIZ.rglob("*.py"), *(RAIZ / "pagina").iterdir()]:
            texto = f.read_text(encoding="utf-8")
            self.assertLessEqual(len(texto.splitlines()), 600, f.name)
            if f.parent.name == "pagina":
                for proibido in ("text-overflow", "line-clamp", "truncate"):
                    self.assertNotIn(proibido, texto, f.name)

    def test_pagina_nao_busca_nada_na_internet(self):
        for f in (RAIZ / "pagina").iterdir():
            texto = f.read_text(encoding="utf-8")
            for proibido in ('src="http', 'href="http', "@import", "url(http", "fonts.googleapis"):
                self.assertNotIn(proibido, texto, f.name)


if __name__ == "__main__":
    unittest.main()
