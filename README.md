# Hu Gao

**Extensão MV3 Hu Tao × Discord** — temas, loja embutida, editor de CSS e app visual completo dentro dela. Gratuita, sem login e sem telemetria.

## 📦 Release v2.6.0

Disponível em: <https://github.com/leeszo/Hu_Gao-Extension/releases/tag/v2.6.0>

### Novidades:

- **Aviso antes de instalar**: Script `.bat` pede confirmação antes de copiar a extensão para a pasta do perfil do usuário.
- **Instalador `.bat`**: Copia a extensão para `%LOCALAPPDATA%\Hu Gao\extension` e abre o navegador em `brave://extensions` (modo desenvolvedor).
- **Nova aba opcional**: Fica desligada por padrão (`settings.newtabHuGao = false`). O `background.js` ouve `chrome.tabs.onCreated` e redireciona apenas se ativado.
- **Ícone fantasma limpo**: Removido `setBadgeText`/`setBadgeBackgroundColor`. Fantasma sem fundo laranja e sem contador sobre o ícone.

### Checksum SHA256:

```
7178BE1BCF20B73551DF63CF7CCB4B25228365AAE6656D92A7036AC53E538680
```

---

## 📋 Prints / Imagens

<img src="docs/banner.png" alt="Banner Hu Gao" width="100%">

<div align="center">

<img src="docs/store.png" alt="Loja Hu Gao" height="300">
<img src="docs/app.png" alt="App Hu Gao" height="300">

</div>

<small>
- **banner.png** — Banner visual Hu Tao × Discord<br>
- **store.png** — Print da loja de temas (69 itens: 16 temas do repositório, 35 skins Discord, 2 skins Telegram e 16 cursor packs do VThemes)<br>
- **app.png** — Print do app visual (simulador de navegador, loja lateral, favoritos e Ajustes)
</small>

---

## � O que é

Hu Gao é uma extensão de temas visuais para o navegador e para o Discord. Ela junta:

- um **Studio** para criar, ativar e editar UserCSS por site;
- uma **loja embutida** com temas do repositório e packs importados do VThemes;
- um **editor de variáveis** ao lado de uma prévia ao vivo;
- **cursor packs** completos, aplicáveis em todos os sites ou só em um domínio;
- uma **nova aba** Hu Gao;
- o **app visual completo** (simulador de navegador, loja, favoritos e Ajustes) dentro da própria extensão.

O visual é inspirado na Hu Tao: vermelho, dourado, vidro quente e o fantasma Boo Tao como marca.

---

## � Recursos

| Recurso | Descrição |
|---------|-----------|
| **Temas por site** | UserCSS/Stilus com `domain()`, `url-prefix()`, `url()`, `regexp()` e estilos globais. |
| **Variáveis visuais** | `@var` e `@advanced` viram cor, texto, número, checkbox, select ou dropdown na interface, salvos por estilo. |
| **Loja gratuita** | 69 itens: 16 temas do repositório, 35 skins Discord, 2 skins Telegram e 16 cursor packs do VThemes. Cada um com banner real. |
| **Editor ao lado** | Escolha as variáveis no painel e veja a prévia compilada em tempo real, com CSS extra global. |
| **Cursor packs** | 13 estados por pack (normal, link, texto, ocupado, precisão, mover, redimensionar, proibido, ajuda), aplicados juntos. Escopo global ou por site. |
| **App completo** | Simulador com 12 sites, abas de verdade, histórico, loja lateral, favoritos e Ajustes, aberto em `options.html#app`. |
| **Nova aba (opcional)** | A página inicial Hu Gao (busca + atalhos) pode substituir a nova aba quando você ativa em Backup & dados. |
| **Backup** | Exportação/importação em JSON e `.user.css`. |
| **Privacidade** | Sem conta, sem servidor, sem telemetria. Tudo fica em `chrome.storage.local`. |

---

## � Instalar

1. Baixe ou clone este repositório.
2. Abra `chrome://extensions` (ou `edge://extensions`) e ative o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e selecione a pasta `extension/`.
4. Pronto: o Hu Tao × Discord já vem instalado e a nova aba passa a ser Hu Gao.

Para usar em arquivos locais (`file://`), ative **Permitir acesso a URLs de arquivo** nas opções da extensão.

> Páginas internas do navegador (`chrome://`, `edge://`, `about:`) não aceitam CSS de extensões por segurança do próprio navegador. A extensão contorna isso onde é permitido: a **nova aba** é substituída pela página Hu Gao, e o popup explica quando a página atual não recebe estilos.

---

## � Loja

O catálogo é gerado a partir de duas fontes:

- **Temas do repositório** em `catalog/themes/*.user.css` + `manifest.json` (16 temas, incluindo o Hu Tao × Discord, que é o padrão).
- **Links curados do VThemes** em `catalog/sources/curated.txt`, importados por `scripts/vsthemes-import.mjs` para `catalog/vthemes/*.json`, com o CSS original preservado em `catalog/vthemes/original/`.

Cada item importado guarda o CSS original intacto e a versão migrada mantém apenas cores, backgrounds, sombras e tipografia (o layout do site é descartado). Itens sem arquivo acessível ficam marcados como **Precisa finalizar**.

---

## � Desenvolver

```bash
npm run catalog       # gera catalog/store.json + cópias em extension/data e extension/app
npm run import:vsthemes  # reimporta os links curados do VThemes (usa catálogo em cache)
npm test              # 15 testes do parser/compilador e do catálogo
npm run validate      # valida estrutura, manifest, links e sintaxe de tudo
npm run serve         # servidor local em http://localhost:4173/extension/app/
```

---

## � Estrutura

```
extension/            extensao MV3 pronta para carregar
  app/                app visual completo (tambem aberto pela aba App)
  Backgrounds/        wallpapers e banners dos temas
  assets/hugao/       midias Hu Tao (fantasma, banner, coracao, widget, flores, marca d'agua)
  data/catalog.json   catálogo embutido
  lib/usercss.js      parser/compilador compartilhado
catalog/
  themes/             16 temas do repositorio (UserCSS)
  vthemes/            itens importados + CSS original preservado
  sources/            lista curada de links
scripts/              build, import, validate, serve, cursores
tests/                testes em Node
desktop/              casca desktop WinForms + WebView2
docs/                 banner e prints do README
```

---

## Créditos

- **Hu Tao CSS**: maykotto e TereruNaYo, via [vsthemes.org](https://vsthemes.org).
- **Frosted Glass**: Gibbu (DiscordStyles).
- **Arte da Hu Tao**: usada como fundo e na loja; autoria original no VThemes.
- **Projeto e código**: leeszo.

## Licença

Uso pessoal e no repositorio. Os CSS importados seguem a licenca de cada autor no VThemes.