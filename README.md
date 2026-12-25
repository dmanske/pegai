# Pegaí

**Português** · [English](#english) · [Español](#español)

Extensão do Chrome para baixar do Instagram e do Pinterest com um clique: post, reel, story, carrossel, coleções
salvas inteiras e pins. Grátis, código aberto, sem cadastro e sem servidor: tudo acontece no seu navegador.

<!-- Coloque aqui o GIF de demonstração: ![Pegaí baixando um reel](docs/demo.gif) -->

## O que faz

**Instagram**

- Um botão de baixar aparece no canto de cada post, reel e story.
- Nos carrosséis aparece também um botão azul, que baixa todas as fotos.
- Na página de uma coleção salva aparece o botão **Baixar coleção**, que baixa a coleção inteira.

**Pinterest**

- Um botão na borda esquerda de cada pin baixa a foto original, o vídeo em MP4 ou todas as páginas do pin.
- Na grade (perfil, pasta, busca, início) aparece o botão **Baixar todos os pins**, no pé da página. Ele vai
  rolando e baixando, até 200 por vez. Clique de novo para parar.
- Entre na sua conta do Pinterest: sem login, o Pinterest esconde o número de muitos pins (na busca, por exemplo),
  e neles o botão não aparece.

**Nos dois**

- Cada post vira uma pasta com nome que dá para ler, com a mídia, a legenda (`.txt`), os dados (`info.json`) e a
  foto do perfil.
- O que você já baixou fica marcado, e **Baixar coleção** e **Baixar todos os pins** pulam o que já foi.
  No ícone da extensão, **Esquecer o que já baixei** zera essa memória (os arquivos continuam onde estão).

## Instalar

1. Baixe o arquivo `Pegai-x.y.z.zip` em [Releases](../../releases/latest) e descompacte.
2. No Chrome, abra `chrome://extensions`.
3. Ligue o **Modo do desenvolvedor** (canto superior direito).
4. Clique em **Carregar sem compactação** e escolha a pasta `Pegai-extensao` que saiu do zip.

Funciona também no Edge e no Brave, que usam a mesma base do Chrome.

Deixe a pasta `Pegai-extensao` num lugar fixo (por exemplo, Documentos): o Chrome lê a extensão de lá. Se ela for
apagada ou movida, a extensão para de funcionar.

**Para atualizar:** baixe o zip novo, substitua a pasta `Pegai-extensao` e abra o ícone do Pegaí: ele percebe a
versão nova e se recarrega sozinho (também faz isso quando o Chrome abre). Depois recarregue (F5) as abas do
Instagram e do Pinterest que estavam abertas.

### Vindo da 1.x

- A atualização para a 2.0 é a única que precisa de um passo a mais: depois de trocar a pasta, clique em
  **Recarregar (↻)** no cartão do Pegaí em `chrome://extensions`. A 1.x ainda não se recarregava sozinha.
- O histórico continua valendo: o que você já baixou não é baixado de novo pela coleção.
- Os arquivos antigos ficam onde estão. Só os novos vão para a árvore nova.
- Se você apagou arquivos e quer baixar a coleção outra vez, use **Esquecer o que já baixei**.
- **Ainda na 1.0.0?** Lá a extensão e os downloads usavam a mesma pasta, `Downloads/Pegai`. Mova o que você baixou
  para `Downloads/Pegai Downloads`, carregue a `Pegai-extensao` e apague a pasta `Pegai` antiga.

## Onde os arquivos ficam

Dentro da pasta Downloads:

```
Pegai Downloads/
├─ Instagram/
│  └─ 0 - Chegando/
│     └─ @padaria.exemplo - Bolo de cenoura fofinho [CxYz123AbcD]/
│        ├─ 2026-01-15 Bolo de cenoura fofinho [CxYz123AbcD].mp4
│        ├─ 2026-01-15 Bolo de cenoura fofinho [CxYz123AbcD].txt   ← legenda
│        ├─ info.json
│        └─ perfil.jpg
└─ Pinterest/
   └─ 0 - Chegando/
      └─ @oficina.exemplo - Mesa de madeira [100000000000000001]/ …
```

- Tudo cai em `0 - Chegando`, a caixa de entrada de cada rede. Depois você organiza como quiser.
- Os posts de uma coleção salva vão para o mesmo lugar, com o nome da coleção anotado no `info.json`.
- Os carrosséis ganham `01`, `02`… no fim do nome.
- A pasta `Pegai Downloads` pode ser trocada no ícone da extensão (aceita subpasta, como `Referencias/Pegai`).

Se o Chrome perguntar onde salvar cada arquivo, desligue a opção "Perguntar onde salvar cada arquivo" em
`chrome://settings/downloads`. O ícone da extensão tem um atalho para essa tela.

## Estudo dos Reels (opcional)

A pasta [`estudo/`](estudo/README.md) traz um programa que lê o que você baixou, analisa com o **Claude Code que você já usa** e abre uma
página no seu navegador. Cada post ganha um número (R45) e cada efeito também (E12), com o trecho tocando em repetição. Dá para buscar, dar
estrelas, separar por assunto e anotar em qual vídeo seu a referência entrou.

Roda só no seu computador. A análise gasta a cota da sua conta do Claude, e a página avisa quanto antes de começar. Baixe o código deste
repositório, entre em `estudo/` e rode `python3 abrir.py`.

## Gerar a partir do código

```
npm install
npm test          # testes automáticos
npm run build     # resultado em dist/ (é essa pasta que você carrega em chrome://extensions)
npm run pacote    # gera Pegai-<versão>.zip para o Release
```

## Aviso

O Pegaí é para uso pessoal. Ele usa a sua sessão do Instagram e do Pinterest no próprio navegador e não envia nada
para nenhum servidor. Respeite os direitos de quem criou o conteúdo e os termos de uso dos dois sites. Este projeto
não tem relação com o Instagram, a Meta nem o Pinterest. Licença MIT.

Gostou? Deixe uma ⭐ no repositório: ajuda outras pessoas a encontrarem o Pegaí.

---

## English

Chrome extension to download from Instagram and Pinterest in one click: posts, reels, stories, carousels, entire
saved collections and pins. Free, open source, no sign-up and no server: everything runs in your browser.

### Features

- **Instagram:** a download button on every post, reel and story; a blue button that downloads a whole carousel; and
  **Baixar coleção** (download collection) on a saved collection page.
- **Pinterest:** a button on the left edge of each pin (original photo, MP4 video or all pages of the pin) and
  **Baixar todos os pins** (download all pins) on profile, board, search and home grids, up to 200 at a time; click
  again to stop. Sign in to Pinterest: when signed out it hides the number of many pins, and those get no button.
- Each post gets its own readable folder with the media, the caption (`.txt`), `info.json` and the profile picture.
- Downloaded posts are marked and skipped by the bulk buttons. **Esquecer o que já baixei** (forget what I
  downloaded) in the extension popup clears that memory; your files stay.

The interface is in Portuguese for now.

### Install

1. Download `Pegai-x.y.z.zip` from [Releases](../../releases/latest) and unzip it.
2. In Chrome, open `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the `Pegai-extensao` folder from the zip.

Also works on Edge and Brave (same base as Chrome). Keep the `Pegai-extensao` folder somewhere permanent (for example,
Documents): Chrome loads the extension from it.

**To update:** download the new zip, replace the `Pegai-extensao` folder and open the Pegaí icon: it notices the new
version and reloads itself (it also does so when Chrome starts). Then refresh (F5) open Instagram and Pinterest tabs.

**Coming from 1.x:** this one time, click **Reload (↻)** on the Pegaí card in `chrome://extensions` after replacing the
folder. Your history still counts (collections won't download
again what you already have) and old files stay where they are. If you are still on 1.0.0, move your files from
`Downloads/Pegai` to `Downloads/Pegai Downloads` and delete the old `Pegai` folder.

### Where files go

Inside your Downloads folder:

```
Pegai Downloads/Instagram/0 - Chegando/@profile - title [code]/
Pegai Downloads/Pinterest/0 - Chegando/@profile - title [pin number]/
```

`0 - Chegando` ("arriving") is the inbox of each network. Posts from saved collections go there too, with the
collection name in `info.json`. The top folder can be changed from the extension icon. If Chrome asks where to save
each file, turn off "Ask where to save each file" in `chrome://settings/downloads`.

### Reels Study (optional)

[`estudo/`](estudo/README.md) reads what you downloaded, analyses it with the **Claude Code you already use** and opens a page in your browser:
numbered posts and effects, looping clips, search, ratings and which of your videos used each reference. It runs only on your computer; the
analysis uses your own Claude quota. The interface is in Brazilian Portuguese. Run `python3 abrir.py` inside `estudo/`.

### Build from source

```
npm install
npm test          # automated tests
npm run build     # output in dist/ (load this folder in chrome://extensions)
npm run pacote    # creates Pegai-<version>.zip for the Release
```

### Disclaimer

Pegaí is for personal use. It uses your own Instagram and Pinterest sessions in your browser and sends nothing to any
server. Respect the rights of content creators and the terms of use of both sites. This project is not affiliated with
Instagram, Meta or Pinterest. MIT License.

If you like it, a ⭐ helps other people find Pegaí.

---

## Español

Extensión de Chrome para descargar de Instagram y Pinterest con un clic: publicaciones, reels, historias, carruseles,
colecciones guardadas completas y pines. Gratis, de código abierto, sin registro y sin servidor: todo ocurre en tu
navegador.

### Qué hace

- **Instagram:** un botón de descarga en cada publicación, reel e historia; un botón azul que descarga el carrusel
  entero; y **Baixar coleção** (descargar colección) en la página de una colección guardada.
- **Pinterest:** un botón en el borde izquierdo de cada pin (foto original, video MP4 o todas las páginas del pin) y
  **Baixar todos os pins** (descargar todos) en las cuadrículas de perfil, tablero, búsqueda e inicio, hasta 200 por
  vez; haz clic de nuevo para parar. Inicia sesión en Pinterest: sin sesión, oculta el número de muchos pines, y en
  ellos no aparece el botón.
- Cada publicación queda en su propia carpeta con nombre legible: el archivo, el texto (`.txt`), `info.json` y la
  foto del perfil.
- Lo ya descargado queda marcado y los botones de descarga múltiple lo omiten. **Esquecer o que já baixei** (olvidar
  lo descargado), en el ícono de la extensión, borra esa memoria; los archivos se quedan.

Por ahora la interfaz está en portugués.

### Instalar

1. Descarga `Pegai-x.y.z.zip` en [Releases](../../releases/latest) y descomprímelo.
2. En Chrome, abre `chrome://extensions`.
3. Activa el **Modo de desarrollador** (arriba a la derecha).
4. Haz clic en **Cargar descomprimida** y elige la carpeta `Pegai-extensao` del zip.

También funciona en Edge y Brave (misma base que Chrome). Guarda la carpeta `Pegai-extensao` en un lugar fijo (por
ejemplo, Documentos): Chrome carga la extensión desde ahí.

**Para actualizar:** descarga el zip nuevo, reemplaza la carpeta `Pegai-extensao` y abre el ícono de Pegaí: detecta la
versión nueva y se recarga solo (también lo hace al abrir Chrome). Después recarga (F5) las pestañas de Instagram y
Pinterest que estaban abiertas.

**Si vienes de la 1.x:** solo esta vez, haz clic en **Recargar (↻)** en la tarjeta de Pegaí en `chrome://extensions`
después de reemplazar la carpeta. Tu historial sigue valiendo (las colecciones no vuelven a descargar lo que ya tienes) y los archivos antiguos se quedan donde están. Si
todavía usas la 1.0.0, mueve tus archivos de `Downloads/Pegai` a `Downloads/Pegai Downloads` y borra la carpeta `Pegai`
antigua.

### Dónde quedan los archivos

Dentro de Descargas:

```
Pegai Downloads/Instagram/0 - Chegando/@perfil - título [código]/
Pegai Downloads/Pinterest/0 - Chegando/@perfil - título [número del pin]/
```

`0 - Chegando` ("llegando") es la bandeja de entrada de cada red. Las publicaciones de colecciones guardadas también
van allí, con el nombre de la colección en `info.json`. La carpeta principal se puede cambiar desde el ícono de la
extensión. Si Chrome pregunta dónde guardar cada archivo, desactiva "Preguntar dónde guardar cada archivo" en
`chrome://settings/downloads`.

### Estudio de Reels (opcional)

[`estudo/`](estudo/README.md) lee lo que descargaste, lo analiza con el **Claude Code que ya usas** y abre una página en tu navegador, con
publicaciones y efectos numerados, búsqueda y valoraciones. Funciona solo en tu computadora y gasta la cuota de tu cuenta de Claude. La
interfaz está en portugués. Ejecuta `python3 abrir.py` dentro de `estudo/`.

### Compilar desde el código

```
npm install
npm test          # pruebas automáticas
npm run build     # resultado en dist/ (carga esta carpeta en chrome://extensions)
npm run pacote    # genera Pegai-<versión>.zip para el Release
```

### Aviso

Pegaí es para uso personal. Usa tus sesiones de Instagram y Pinterest en tu navegador y no envía nada a ningún
servidor. Respeta los derechos de quienes crean el contenido y los términos de uso de ambos sitios. Este proyecto no
tiene relación con Instagram, Meta ni Pinterest. Licencia MIT.

Si te gusta, una ⭐ ayuda a que más personas encuentren Pegaí.
