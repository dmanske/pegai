#!/usr/bin/env python3
"""Abre o Estudo dos Reels: confere o que falta, liga o servidor neste computador e abre a página.

Uso:  python3 abrir.py                 (Ctrl+C para fechar)
      python3 abrir.py --conferir      só confere o que falta
      python3 abrir.py --sem-navegador não abre o navegador sozinho

Nada fica ligado depois de fechar e nada inicia junto com o computador.
"""
import sys

if sys.version_info < (3, 9):
    sys.exit("Este programa precisa do Python 3.9 ou mais novo. O seu é o " + sys.version.split()[0] + ".")

import shutil  # noqa: E402
import webbrowser  # noqa: E402

import analisar  # noqa: E402
import config  # noqa: E402
import processar  # noqa: E402
import processos  # noqa: E402
import servidor  # noqa: E402


def instalar_ffmpeg():
    return {"darwin": "brew install ffmpeg", "win32": "winget install ffmpeg"}.get(sys.platform, "sudo apt install ffmpeg")


def conferir():
    """Imprime o que foi achado. Devolve False se falta algo sem o qual não dá para abrir."""
    ffmpeg = shutil.which("ffmpeg") and shutil.which("ffprobe")
    claude = analisar.achar_claude()
    whisper = processar.transcritor()
    print(f"Python {sys.version.split()[0]}: ok")
    print("ffmpeg: ok" if ffmpeg else f"ffmpeg: FALTA. Instale com: {instalar_ffmpeg()}")
    print(f"Claude Code: ok ({claude})" if claude else
          "Claude Code: não achei. Dá para ver os posts, mas não analisar. Instale o Claude Code e faça o login.")
    print("Whisper: ok (as falas serão escritas)" if whisper else
          "Whisper: não configurado (opcional: precisa do whisper-cli e de um modelo ggml-*.bin). "
          "Tudo funciona, só não há a fala dos vídeos escrita. Veja o README.")
    midia = config.C.pasta_midia
    print(f"Pasta da mídia: {midia}" + ("" if midia.is_dir() else "  (ainda não existe: baixe um post com a extensão)"))
    print(f"Seus dados: {config.C.dados}")
    for a in config.C.avisos:
        print("Atenção:", a)
    return bool(ffmpeg)


def main(args):
    for s in (sys.stdout, sys.stderr):
        s.reconfigure(errors="replace")
    ok = conferir()
    if "--conferir" in args:
        return 0 if ok else 1
    if not ok:
        print("Instale o ffmpeg, feche e abra este terminal e rode de novo.")
        return 1
    config.C.dados.mkdir(parents=True, exist_ok=True)
    try:
        s = servidor.criar(config.C.porta)
    except OSError:
        print(f"A porta {config.C.porta} está ocupada. O Estudo já está aberto em outra janela? "
              f"Se não, escolha outra porta em {config.C.arquivo}.")
        return 1
    endereco = f"http://127.0.0.1:{s.server_address[1]}/"
    print(f"\nEstudo aberto em {endereco}\nPara fechar: Ctrl+C", flush=True)
    if "--sem-navegador" not in args:
        webbrowser.open(endereco)
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        print("\nFechado.")
    finally:
        processos.parar_tudo()
        s.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
