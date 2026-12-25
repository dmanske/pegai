# Estudo dos Reels

Um programa que roda no seu computador, lê o que a extensão Pegaí baixou, analisa com o **Claude Code que você já
tem** e mostra uma página para achar, classificar e reaproveitar referências.

*An English summary is at the end.*

## O que faz

- **Reels e pins:** cada post ganha um número fixo (R45), uma nota do Claude, as suas estrelas e um resumo do que ensina.
- **Efeitos:** cada efeito de um vídeo vira um cartão com número (E12) que toca só o trecho, em repetição. Dá para
  filtrar por tipo, dar estrelas, renomear, esconder, marcar um efeito à mão e usar um recorte feito pelo programa.
- **Busca:** por palavra ("fogo", "cozinha") ou por número ("R45", "E12").
- **Usar num vídeo, Meus vídeos e Já usamos:** anote em qual vídeo seu cada referência entra e veja os dois lado a lado.
- **Separar:** o Claude sugere uma pasta de assunto para cada post novo. Nada se move antes de você conferir.
- **Copiar pedido:** um texto pronto para colar no Claude, já com o número da referência.

## Instalar

Precisa de:

| O quê | Para quê | Mac | Windows | Linux |
|---|---|---|---|---|
| Python 3.9 ou mais novo | rodar o programa | já vem com as ferramentas de linha de comando | instalador do Python | já vem na maioria |
| ffmpeg (com ffprobe) | tirar quadros dos vídeos | `brew install ffmpeg` | `winget install ffmpeg` | `sudo apt install ffmpeg` |
| Claude Code, com login feito | analisar e separar | veja a página oficial do Claude Code | idem | idem |
| whisper.cpp (opcional) | escrever a fala dos vídeos | `brew install whisper-cpp` | projeto whisper.cpp | projeto whisper.cpp |

Não há nada para instalar com `pip` e nenhuma chave de API.

**Sobre o whisper:** além do programa `whisper-cli`, ele precisa de um arquivo de modelo (`ggml-....bin`, do projeto
whisper.cpp). Coloque o arquivo em `Pegai Estudo/modelos/` na sua pasta pessoal, ou aponte para ele em `modelo_whisper`.
Sem o whisper tudo funciona; só não há a fala escrita.

## Usar

Dentro desta pasta:

```bash
python3 abrir.py
```

No Windows: `python abrir.py`. O programa diz o que está faltando, liga e abre a página no navegador. Para fechar,
**Ctrl+C**. Nada fica ligado depois e nada inicia junto com o computador.

1. Baixe alguns posts com a extensão.
2. Na página, clique em **Atualizar**. Antes de começar, ela mostra quantos posts serão analisados e avisa que isso usa
   a cota do Claude. Também dá para "Só preparar os quadros, sem IA".
3. Em **Separar**, peça a sugestão de assunto, corrija o que quiser e clique em **Mover**.

Se o Claude Code não for achado sozinho, escreva o caminho dele no ajuste `claude`.

### Pela linha de comando

```bash
python3 efeitos.py R45              # um Reels ou pin inteiro
python3 efeitos.py E12              # um efeito: corta o trecho e faz a folha de quadros
python3 efeitos.py --buscar fogo
python3 usos.py "Bolo de cenoura"   # o que você marcou para esse vídeo
```

É isso que o "Copiar pedido" manda o Claude rodar. O texto copiado leva o caminho desta pasta no seu computador.

## Onde ficam os dados

| O quê | Onde |
|---|---|
| Vídeos e imagens baixados | `Downloads/Pegai Downloads/Instagram` e `Pinterest` (quem salva é a extensão) |
| Análises, números, estrelas, efeitos, usos | `Pegai Estudo/` na sua pasta pessoal (arquivos JSON) |
| Quadros, cópias e trechos (pode apagar, são refeitos) | Mac `~/Library/Caches/pegai-estudo`, Windows `%LOCALAPPDATA%\pegai-estudo\cache`, Linux `~/.cache/pegai-estudo` |

Cada post fica assim:

```
Pegai Downloads/Instagram/0 - Chegando/@perfil - título [código]/     acabou de baixar
Pegai Downloads/Instagram/<Assunto>/@perfil - título [código]/        depois de separado
```

Você pode renomear ou arrastar as pastas à mão: o programa reconhece o post pelo código. Para levar tudo a outro
computador, copie a pasta `Pegai Estudo` e a pasta da mídia. Não há sincronização entre computadores.

### Ajustes (opcional)

Crie o arquivo `Pegai Estudo/config.json` na sua pasta pessoal. Só ponha o que quiser mudar:

```json
{
  "pasta_midia": "~/Downloads/Pegai Downloads",
  "pasta_videos": "~/Videos/Prontos",
  "modelo": "haiku",
  "modelo_caprichado": "sonnet",
  "modelo_whisper": "",
  "claude": "",
  "porta": 8791
}
```

- `pasta_midia`: troque se você mudou a pasta no ícone da extensão, ou se a sua pasta Downloads tem outro nome.
- `pasta_videos`: onde ficam os **seus** vídeos prontos (tela Meus vídeos). Vale vídeo solto (o nome do arquivo é o nome
  do vídeo) ou uma pasta por vídeo.
- No Windows, escreva os caminhos com `/` (ou com `\\`).

Feche e abra o programa depois de mudar.

## Custo

O programa é de graça. A análise e a separação usam o **Claude Code da sua conta**: gastam a cota do seu plano ou, se
você usa o Claude Code cobrado por uso, dinheiro. Num teste com um vídeo de 8 segundos, o modelo `haiku` levou 27 s e o
Claude Code informou US$ 0,0046. Vídeos longos e o modelo `sonnet` gastam mais. Nada é analisado sem você clicar.

## Privacidade

- O servidor escuta só neste computador (`127.0.0.1`), exige um código que muda a cada vez que liga e recusa pedidos de
  outras páginas. A página não carrega nada da internet.
- Não há telemetria, conta nem envio para o autor do programa.
- **O que sai do computador:** ao analisar, o Claude recebe a legenda, a fala, os quadros, o nome do perfil e o endereço
  do post. Ao separar, recebe a legenda, a fala, o resumo, o título, a coleção e os nomes das suas pastas de assunto. Isso
  segue as regras da Anthropic para a sua conta.
- O conteúdo de um post pode tentar dar ordens à IA. O programa avisa o Claude de que aquilo é só conteúdo, libera
  apenas a leitura de arquivos na pasta daquele post (sem comandos, sem internet, sem gravar) e confere o formato da
  resposta. Nenhuma proteção desse tipo é perfeita: não siga um endereço ou comando citado num post sem conferir.
- Os posts são de quem os fez. Use como referência; não publique cópia.

## Problemas comuns

| Sintoma | O que fazer |
|---|---|
| "ffmpeg: FALTA" | Instale, feche o terminal, abra outro e rode de novo. |
| "Claude Code: não achei" | Instale e faça o login, ou escreva o caminho no ajuste `claude`. |
| A análise falha com erro de login | Abra o `claude` num terminal, faça o login e tente de novo. |
| "A porta 8791 está ocupada" | O Estudo já está aberto, ou outro programa usa a porta: mude `porta`. |
| A página está vazia | Confira em `pasta_midia` se é a mesma pasta onde a extensão salva. |
| Baixei com uma versão antiga da extensão e o post não aparece | O Estudo só lê a forma `Instagram` ou `Pinterest` / `0 - Chegando` ou assunto / pasta do post. Mova a pasta do post para lá ou baixe de novo. |
| "recarregue a página" | O programa foi fechado e aberto de novo: aperte F5. |
| Vídeo não toca | O navegador não conhece o formato do arquivo (alguns `.mov`). |

## Testes

```bash
python3 -m unittest discover -s testes
```

Os testes geram a própria mídia com o ffmpeg. Testado no macOS; **Windows e Linux ainda não foram testados.**

---

## English

**Reels Study** is a local app (Python 3.9+, ffmpeg, optional whisper.cpp) that reads what the Pegaí browser extension
downloaded, analyses it with the **Claude Code you are already logged into**, and serves a page to search, rate and reuse
references: posts (R45), effects that loop only their clip (E12), "use in a video" notes and topic folders (nothing moves
without your confirmation). Run `python3 abrir.py`, stop with Ctrl+C. It listens on `127.0.0.1` only, has no telemetry and
asks for no API key. Analysing uses your Claude quota and sends the post text and frames to Anthropic. The interface is in
Brazilian Portuguese. Tested on macOS only.
