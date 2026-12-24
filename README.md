<p align="center">
  <img src="docs/banner.png" alt="Hu Gao" width="100%">
</h1>

<h1 align="center">Hu Gao</h1>

<p align="center">
  <b>Hu Tao themes</b> for Chrome, Discord, Telegram and cursors.<br>
  Uma extensão MV3 com Studio, loja embutida, editor de CSS por variáveis e o app visual completo dentro dela.
  Gratuita, sem login e sem telemetria.
</p>

<p align="center">
  <a href="https://github.com/leeszo/Hu_Gao-Extension/releases/tag/v2.6.0">
    <img alt="Release v2.6.0" src="https://img.shields.io/github/v/release/leeszo/Hu_Gao-Extension?label=release&color=eeb740">
  </a>
  <img alt="Chrome MV3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-b51930?style=for-the-badge&logo=googlechrome&logoColor=white">
  <img alt="Versão" src="https://img.shields.io/badge/vers%C3%A3o-2.6.0-eeb740?style=for-the-badge">
  <img alt="Sem telemetria" src="https://img.shields.io/badge/telemetria-zero-2a1b22?style=for-the-badge">
  <img alt="Por leeszo" src="https://img.shields.io/badge/por-leeszo-e2533f?style=for-the-badge&logo=github&logoColor=white">
</p>

<p align="center">
  <a href="#instalar"><b>Instalar</b></a> ·
  <a href="#prints">Prints</a> ·
  <a href="#recursos">Recursos</a> ·
  <a href="#loja">Loja</a> ·
  <a href="#desenvolver">Desenvolver</a>
</p>

---


## 📦 Release v2.6.0

Disponível em: <https://github.com/leeszo/Hu_Gao-Extension/releases/tag/v2.6.0>

**Novidades:**
- Aviso antes de instalar (script `Instalar Hu Gao.bat` pede confirmação)
- Instalador `.bat` para pasta `%LOCALAPPDATA%\Hu Gao\extension`
- Nova aba opcional (desligada por padrão)
- Ícone fantasma limpo (sem fundo laranja, sem contador)
- Removido selo/contador de badge

Checksum SHA256: `7178BE1BCF20B73551DF63CF7CCB4B25228365AAE6656D92A7036AC53E538680`

---

## Prints

<p align="center">
  <img src="docs/studio.png" alt="Studio" width="860"><br>
  <sub><b>Studio</b> · gerencie estilos por site, variáveis e backup</sub>
</p>

<table>
  <tr>
    <td width="50%"><img src="docs/store.png" alt="Loja"><br><sub><b>Loja</b> · temas, skins e cursor packs com banner real</sub></td>
    <td width="50%"><img src="docs/newtab.png" alt="Nova aba"><br><sub><b>Nova aba</b> · sua página Hu Gao</sub></td>
  </tr>
  <tr>
    <td><img src="docs/app.png" alt="App"><br><sub><b>App</b> · simulador, loja e Ajustes dentro da extensão</sub></td>
    <td><img src="docs/popup.png" alt="Popup"><br><sub><b>Popup</b> · estilos do site atual em um clique</sub></td>
  </tr>
</table>

## O que é

**Hu Gao** é uma extensão de temas visuais para o navegador e para o Discord. Ela junta:

- um **Studio** para criar, ativar e editar UserCSS por site;
- uma **loja embutida** com temas do repositório e packs importados do VThemes;
- um **editor de variáveis** ao lado de uma prévia ao vivo;
- **cursor packs** completos, aplicáveis em todos os sites ou só em um domínio;
- uma **nova aba** Hu Gao;
- o **app visual completo** (simulador de navegador, loja, favoritos e Ajustes) dentro da própria extensão.

O visual é inspirado na Hu Tao: vermelho, dourado, vidro quente e o fantasma Boo Tao como marca.

## Recursos

| | |
|---|---|
| **Temas por site** | UserCSS/Stilus com `domain()`, `url-prefix()`, `url()`, `regexp()` e estilos globais. |
| **Variáveis visuais** | `@var` e `@advanced` viram cor, texto, número, checkbox, select ou dropdown na interface, salvos por estilo. |
| **Loja gratuita** | 69 itens: 16 temas do repositório, 35 skins Discord, 2 skins Telegram e 16 cursor packs do VThemes. Cada um com banner real. |
| **Editor ao lado** | Escolha as variáveis no painel e veja a prévia compilada em tempo real, com CSS extra global. |
| **Cursor packs** | 13 estados por pack (normal, link, texto, ocupado, precisão, mover, redimensionar, proibido, ajuda), aplicados juntos. Escopo global ou por site. |
| **App completo** | Simulador com 12 sites, abas de verdade, histórico, loja lateral, favoritos e Ajustes, aberto em `options.html#app`. |
| **Nova aba (opcional)** | A página inicial Hu Gao (busca + atalhos) pode substituir a nova aba quando você ativa em Backup & dados. |
| **Backup** | Exportação/importação em JSON e `.user.css`. |
| **Privacidade** | Sem conta, sem servidor, sem telemetria. Tudo fica em `chrome.storage.local`. |

## Instalar

1. Baixe ou clone este repositório.
2. Abra `chrome://extensions` (ou `edge://extensions`) e ative o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e selecione a pasta `extension/`.
4. Pronto: o Hu Tao × Discord já vem instalado e a nova aba passa a ser Hu Gao.

Para usar em arquivos locais (`file://`), ative **Permitir acesso a URLs de arquivo** nas opções da extensão.

> Páginas internas do navegador (`chrome://`, `edge://`, `about:`) não aceitam CSS de extensões por segurança do próprio navegador. A extensão contorna isso onde é permitido: a **nova aba** é substituída pela página Hu Gao, e o popup explica quando a página atual não recebe estilos.

## Loja

O catálogo é gerado a partir de duas fontes:

- **Temas do repositório** em `catalog/themes/*.user.css` + `manifest.json` (16 temas, incluindo o Hu Tao × Discord, que é o padrão).
- **Links curados do VThemes** em `catalog/sources/curated.txt`, importados por `scripts/vsthemes-import.mjs` para `catalog/vthemes/*.json`, com o CSS original preservado em `catalog/vthemes/original/`.

Cada item importado guarda o CSS original intacto e a versão migrada mantém apenas cores, backgrounds, sombras e tipografia (o layout do site é descartado). Itens sem arquivo acessível ficam marcados como **Precisa finalizar**.

## Desenvolver

```bash
npm run catalog       # gera catalog/store.json + cópias em extension/data e extension/app
npm run import:vsthemes  # reimporta os links curados do VThemes (usa catálogo em cache)
npm test              # 15 testes do parser/compilador e do catálogo
npm run validate      # valida estrutura, manifest, links e sintaxe de tudo
npm run serve         # servidor local em http://localhost:4173/extension/app/
```

## Estrutura

```
extension/            extensão MV3 pronta para carregar
  app/                app visual completo (também aberto pela aba App)
  Backgrounds/        wallpapers e banners dos temas
  assets/hugao/       mídias Hu Tao (fantasma, banner, coração, widget, flores, marca d'água)
  data/catalog.json   catálogo embutido
  lib/usercss.js      parser/compilador compartilhado
catalog/
  themes/             16 temas do repositório (UserCSS)
  vthemes/            itens importados + CSS original preservado
  sources/            lista curada de links
scripts/              build, import, validate, serve, cursores
tests/                testes em Node
desktop/              casca desktop WinForms + WebView2
docs/                 banner e prints do README
```

## Créditos

- **Hu Tao CSS**: maykotto e TereruNaYo, via [vsthemes.org](https://vsthemes.org).
- **Frosted Glass**: Gibbu ([DiscordStyles](https://github.com/DiscordStyles/FrostedGlass)).
- **Arte da Hu Tao**: usada como fundo e na loja; autoria original no VThemes.
- **Projeto e código**: [leeszo](https://github.com/leeszo).

## Licença

Uso pessoal e no repositório. Os CSS importados seguem a licença de cada autor no VThemes.
