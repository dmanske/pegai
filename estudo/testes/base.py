"""Base dos testes: pastas temporárias e mídia inventada, gerada pelo ffmpeg. Nada de post de verdade."""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))
_TMP = tempfile.mkdtemp(prefix="estudo-teste-")
os.environ["PEGAI_ESTUDO_DADOS"] = str(Path(_TMP) / "dados")
os.environ["PEGAI_ESTUDO_CACHE"] = str(Path(_TMP) / "cache")

import config  # noqa: E402

MOLDE = Path(_TMP) / "molde"


def molde():
    """Um vídeo de 6 s com um corte no meio e uma imagem, gerados uma vez."""
    if MOLDE.exists():
        return MOLDE
    MOLDE.mkdir(parents=True)
    ff = ["ffmpeg", "-loglevel", "error", "-y"]
    subprocess.run([*ff, "-f", "lavfi", "-i", "color=red:s=270x480:d=3:r=25", "-f", "lavfi", "-i", "testsrc=s=270x480:d=3:r=25",
                    "-f", "lavfi", "-i", "sine=d=6", "-filter_complex", "[0][1]concat=n=2:v=1[v]", "-map", "[v]", "-map", "2:a",
                    "-pix_fmt", "yuv420p", "-shortest", str(MOLDE / "v.mp4")], check=True)
    subprocess.run([*ff, "-f", "lavfi", "-i", "testsrc=s=400x600", "-frames:v", "1", str(MOLDE / "i.jpg")], check=True)
    return MOLDE


def post(midia, rede, assunto, perfil, codigo, titulo="Post inventado", video=True, info=None, legenda="Bolo de cenoura inventado"):
    pasta = midia / rede / assunto / f"@{perfil} - {titulo} [{codigo}]"
    pasta.mkdir(parents=True)
    shutil.copy(molde() / ("v.mp4" if video else "i.jpg"), pasta / (f"{titulo} [{codigo}]" + (".mp4" if video else ".jpg")))
    (pasta / f"{titulo} [{codigo}].txt").write_text(legenda, encoding="utf-8")
    (pasta / "info.json").write_text(json.dumps(info if info is not None else {
        "autor": perfil, "codigo": codigo, "url": f"https://www.instagram.com/p/{codigo}/", "postadoEm": "2026-01-10T12:00:00Z"}), encoding="utf-8")
    return pasta


class Caso(unittest.TestCase):
    """Cada teste começa com dados, cache e mídia vazios."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(dir=_TMP))
        os.environ["PEGAI_ESTUDO_DADOS"] = str(self.tmp / "dados")
        os.environ["PEGAI_ESTUDO_CACHE"] = str(self.tmp / "cache")
        (self.tmp / "dados").mkdir()
        self.midia, self.videos = self.tmp / "midia", self.tmp / "videos"
        self.videos.mkdir()
        self.ajustar()

    def ajustar(self, **mais):
        (self.tmp / "dados/config.json").write_text(json.dumps({"pasta_midia": str(self.midia), "pasta_videos": str(self.videos), **mais}), encoding="utf-8")
        config.recarregar()


def limpar():
    shutil.rmtree(_TMP, ignore_errors=True)


import atexit  # noqa: E402
atexit.register(limpar)
