# Hu Gao Extension — Plataforma de Temas Visuais

**Hu Gao** (Hu Gao Extension) é uma loja gratuita + app visual (simulador de navegador com PWA) + extensão MV3 para estilos CSS por site + app desktop `.exe`, baseada na ideia do Stylus/Stylish, mas com loja embutida, variáveis visuais, cursor packs, backup, simulador e configurações de tema (Background, Overlay, Blur, Brilho, Cores, Ícone, Hide Top Bar e Fonte).

> Tudo é gratuito: sem login, sem assinatura, sem paywall.

## O que tem neste repositório

| Pasta | O que é |
|---|---|
| `extension/` | Extensão MV3 (Chrome/Edge/Brave). Gerencia estilos UserCSS/Stilus por domínio, injeta o CSS certo em cada aba, tem editor com variáveis visuais (`@var`/`@advanced`), loja embutida, importação por URL, backup e cursor packs. Inclui o **app visual completo** em `extension/app/` (aberto na aba **App** ou em `options.html#app`), então não existe mais app separado. |
| `extension/app/` | App visual do **Hu Gao Extension** (agora dentro da extensão): navegador simulado com abas, busca de sites/temas, 12 sites mock originais, loja lateral, favoritos e Ajustes em layouts separados (Tema, Background, Cores, Ícone, Interface, Fonte, Simulação), com wallpapers dos temas funcionando via assets locais de `extension/Backgrounds/`. |
| `desktop/` | Casca desktop WinForms + WebView2 (`LunysThemes.csproj` → `Lunys.exe`): janela borderless Hu Tao, barra de título escura customizada, host interno `lunys.local` e assets embutidos. |
| `catalog/` | Catálogo unificado da loja (`store.json`) + `sources/curated.txt` (links importados do VThemes) + `vthemes/` (CSS original preservado e item migrado de cada link) + `themes/` com os 16 Temas do repositório (UserCSS, `manifest.json` + `.user.css`), incluindo o CSS padrão **Hu Tao × Discord**. |
| `scripts/` | `build-catalog.mjs` (gera o catálogo), `validate.mjs` (valida tudo), `make-icons.mjs` (gera os PNGs), `serve.mjs` (servidor local). |
| `tests/` | Testes do parser/compilador UserCSS (`node --test`). |
| `Themes-websites/` | Arquivos originais enviados (15 temas). Servem de base para `catalog/themes/*.user.css` (UserCSS global) — 9 foram reescritos/melhorados com variáveis e o CSS padrão **Hu Tao × Discord** foi criado como `discord-xibata.user.css`; todos entram no catálogo como Temas, válidos para todos os sites. |
| `extension/Backgrounds/`, `Images/` | Assets e previews originais usados pelo app visual (migrados para dentro da extensão) e README antigo. |

## Rodando publicado (fora do localhost)

O app é um site estático com caminhos relativos — funciona em qualquer hospedagem (GitHub Pages, Netlify, Vercel, Cloudflare Pages, servidor próprio).

**Produção (GitHub Pages):** `https://leeszo.github.io/Stylus-Themes-Websites/extension/app/`

O workflow `.github/workflows/pages.yml` já está no repo: a cada push em `main` ele roda catálogo + testes + validação e publica `extension/app/`, `extension/Backgrounds/`, `catalog/` e `extension/lib/usercss.js`. Basta ativar em **Settings → Pages → Build and deployment → Source: GitHub Actions**.

- A pasta `extension/app/` é autocontida: leva `store.json` e `lib/usercss.js` junto. Os wallpapers usam `../Backgrounds/` (ou seja, `extension/Backgrounds/`).
- O link **Abrir app visual** na loja da extensão aponta para a URL do Pages acima.
- No app desktop (`Lunys.exe`), a interface é servida internamente em `lunys.local` (sem localhost) a partir dos recursos embutidos no executável.
- Nada no app ou na extensão depende de localhost (o `validate` falha se aparecer `localhost`/`127.0.0.1`).

## Rodando localmente (desenvolvimento)

Requisitos: Node 20+.

```bash
npm run catalog     # gera catalog/store.json, extension/data/catalog.json, extension/app/store.json e extension/app/lib/usercss.js
npm test            # testes do parser/compilador
npm run validate    # valida estrutura, catálogo, manifest, links e sintaxe
npm run serve       # opcional: servidor de desenvolvimento em http://localhost:4173/extension/app/
```

### Instalar a extensão (modo desenvolvedor)

1. Rode `npm run catalog` (já vem gerado no repo).
2. Abra `chrome://extensions` → ative **Modo do desenvolvedor** → **Carregar sem compactação** → selecione a pasta `extension/`.
3. Abra qualquer site `https://`. No popup você ativa/desliga os estilos que casam com a URL atual, ou cria um estilo novo já com o domínio preenchido.
4. Em **Loja** veja os Temas do repositório e os packs importados do VThemes (Discord, Telegram e Cursores), com banner de cada um; na aba **Temas públicos** eles aparecem como posts da comunidade (autor, descrição, tags, curtidas, instalar/baixar `.user.css`); em **CSS** edite as variáveis ao lado da prévia; em **Editor** escreva/edite UserCSS; em **Backup** exporte/importe JSON e `.user.css`. A extensão já vem com o **Hu Tao × Discord** instalado e ativo (seed v6, escopado para `discord.com`).

### App visual

O app agora faz parte da extensão: carregue `extension/` em `chrome://extensions` e abra `chrome-extension://<id>/options.html#app` (ou a aba **App**). Para desenvolvimento, `npm run serve` e abra `http://localhost:4173/extension/app/`.

- Abas de verdade: `+` cria aba, `×` fecha, clicar troca de aba, cada aba tem histórico próprio com Voltar/Avançar; `⌂` volta para a página inicial.
- Página inicial (nova guia): barra de busca grande, atalhos para as 12 páginas simuladas originais (Orbit, StreamTube, GitForge, Chat, Pinboard, Insta, DeepSeek, Zap, TikTak, Tele, Portal do Aluno, Portal — nada de clones dos sites reais) e temas em destaque.
- Barra de busca/URL (omnibox): digita e recebe sugestões ao vivo de sites simulados e de itens da loja (nome, tag, seção, domínio); aceita URL direta, nome de site ("github", "orbit") ou termo de tema ("anime", "cursor", "neon") e abre o detalhe do melhor resultado. Funciona com mouse ou teclado (↑ ↓ Enter Esc).
- Loja lateral: filtros por tipo (Temas, Discord, Telegram, Cursores, Precisa finalizar), seção e busca. Clicar no card abre o modal de detalhe com ações (simular, salvar nos favoritos e abrir no VThemes). Os cursor packs aparecem com o pack inteiro no banner, no modal (com teste ao passar o mouse) e na aba **Ajustes → Cursores**.
- **Temas públicos**: feed de posts da comunidade com o **Hu Tao × Discord** (publicado como **xibata do ander**) — avatar, autor/@handle, data, selo, tags, curtidas e instalações. Dá para curtir (persistido em `localStorage`), aplicar em todos os sites no simulador, abrir o detalhe e baixar o `.user.css`. Os outros 15 Temas continuam na Loja.
- **CSS**: editor lateral de todas as variáveis do CSS instalado (background, overlay, blur, brilho, pop-up, tema, ícone, top bar, fonte…), CSS extra global e ferramenta de migração: cole o CSS original do VThemes e gere um estilo novo para o site escolhido, com a base do Discord opcional. O original fica intacto em `originalCode`.
- **Aparência**: visual único Hu Tao (vermelho, dourado e vidro quente) no Studio e no app.
- **Favoritos**: site atual com estrela ☆ (barra ou painel), sites favoritos para abrir com 1 clique e temas salvos com ações rápidas (aplicar/remover).
- Wallpapers usam os assets locais de `extension/Backgrounds/` com modos estático, parallax com o mouse, zoom lento (rotativo) e respiração.
- Os itens da loja geram uma prévia no simulador (wallpapers/skins abstratos com assets locais do repo; cursores com pack de 13 estados por item definidos em `scripts/cursor-visuals.mjs`); o arquivo original fica no VThemes.
- **Ajustes**: layouts separados (Tema, Background, Cores, Ícone, Interface, Fonte, Cursores, Simulação) com aparência do app (5 cores de destaque e reduzir animações/zoom), página simulada, wallpaper, overlay, blur, **cursor packs** (grade com os 16 packs importados + 6 base, filtros Todos/Loja/Base, preview real e link VThemes) e resumo do que está ativo. No tema **Hu Tao (Padrão)** os Ajustes alimentam as variáveis do CSS **Hu Tao × Discord**: background (Hu Tao ou custom), overlay, blur, brilho, Pop-up Color, Theme Color, ícone do home, Hide Top Bar e fonte.
- Tudo é salvo em `localStorage` e o app é PWA instalável (service worker network-first com fallback offline).

## Loja (gratuita)

`catalog/store.json` é gerado a partir de duas fontes:

- **Temas do repositório** (`catalog/themes/*.user.css` + `manifest.json`): 16 Temas em UserCSS (sem `@-moz-document`, com tokens `/*[[nome]]*/`/`@advanced` resolvidos). São `kind: "site-theme"`, `source: "repo"`, `global: true`, seção `temas`, `kindLabel: "Temas públicos"` e trazem metadados de post (`postedBy`, `handle`, `postedAt`, `likes`, `installs`, `postId`, `badge`, `tags`, `author`). O **Hu Tao × Discord** (`discord-xibata.user.css`) é o CSS padrão, com 11 `@advanced`: `bg`, `bg-custom`, `bg-overlay`, `bg-blur`, `bg-bright`, `popupcolor`, `themecolor`, `icon`, `icon-custom`, `top-bar` e `font`.
- **VThemes** (`catalog/sources/curated.txt` → `catalog/vthemes/*.json`): 53 itens migrados (36 skins Discord, 2 skins Telegram e 16 cursor packs). Cada item guarda o CSS original em `catalog/vthemes/original/` e a versão migrada mantém apenas cores/backgrounds (o layout do site é descartado), com o banner real do VThemes baixado para `extension/Backgrounds/VThemes/`.

Total: **69 itens** (16 Temas + 53 importados). A extensão instala automaticamente uma única vez o **Hu Tao × Discord** (seed v6), com o corpo do UserCSS envolvido em `@-moz-document domain("discord.com")` para aplicar só no Discord; os demais itens, quando instalados, respeitam o domínio do próprio CSS.

Os itens importados guardam o CSS original preservado e a versão migrada instalável; o botão **VThemes** abre a página original. Cada cursor é um pack com 13 estados (normal, link, texto, ocupado, precisão, mover, redimensionar, proibido, ajuda) aplicados juntos. Para adicionar/remover links, edite `catalog/sources/curated.txt` e rode `npm run import:vsthemes && npm run catalog`.

## Build do app desktop (.exe)

```bash
dotnet publish desktop/LunysThemes.csproj -c Release -r win-x64 --self-contained true -o dist/win-x64 -v:m
```

Gera `dist/win-x64/Lunys.exe` — executável único autocontido com app, catálogo e wallpapers locais embutidos. A janela usa barra de título própria escura (sem a barra clara do Windows), arrastar/redimensionar nativos, F11 para fullscreen e F5 para recarregar.

## O que a extensão tem a mais que o Stylus/Stylish

- Loja embutida e gratuita com os Temas do repositório (incluindo o padrão Hu Tao × Discord), o feed de posts com curtidas/instalações e os packs importados do VThemes (Discord, Telegram, Cursores) com banner real.
- Variáveis `@var` / `@advanced` renderizadas como controles visuais (cor, checkbox, texto, número, select/dropdown) e salvas por estilo.
- Editor com detecção automática de variáveis e escopo (`domain`, `url-prefix`, `url`, `regexp`, fallback global).
- Cursor packs aplicáveis a todos os sites (em todos os frames da aba) ou só no site escolhido (Ajustes → Cursor); a barra de abas/endereço do navegador não pode ser estilizada por extensões.
- App visual completo embutido na extensão (aba **App**): simulador, loja, favoritos, Ajustes, Temas públicos e cursores.
- Backup/restauração em JSON e importação de `.user.css`/`.css` por arquivo ou URL.
- Badge por aba com quantidade de estilos ativos e popup com correspondência exata da URL atual.
- Sem telemetria, sem conta, sem servidor.

## Formato de estilo suportado

```css
/* ==UserStyle==
@name         Meu tema
@namespace    hugao-extension
@version      1.0.0
@var color    accent "Cor de destaque" #8b5cf6
==/UserStyle== */

@-moz-document domain("exemplo.com") {
  body { background: #0b0b12 !important; color: /*[[accent]]*/ !important; }
}
```

- Condições: `domain()`, `url-prefix()`, `url()`, `regexp()` e domínio puro; múltiplos blocos e múltiplas condições por bloco.
- Metadados: `@name`, `@namespace`, `@version`, `@description`, `@author`, `@license`.
- `@var` / `@advanced`: `color`, `text`, `number`, `checkbox`, `select`, `dropdown` (bloco `<<<EOT ... EOT;`).
- Estilos sem `@-moz-document` são aplicados globalmente (útil para cursor packs e overrides).
- **Fonte global:** em Ajustes → Fonte da extensão (`chrome.storage.local`, chave `settings.font`) a fonte escolhida é injetada em todos os sites junto com os estilos ativos; `Default*` mantém a fonte original. A mesma lista de fontes aparece em Ajustes → Fonte no app visual.

## Validação

```bash
npm run catalog && npm test && npm run validate
```

- `npm test`: 15 testes — parser/compilador (metadados, dropdown em bloco, tokens escapados `/*[[nome]]*\/` e `@advanced` com hífen, domínio/url-prefix, variáveis, fallback global, cursor CSS e pack por estado), catálogo com os 53 itens do VThemes + 16 Temas de `catalog/themes` (compilam, têm banner e metadados), Hu Tao × Discord (11 variáveis e compilação com defaults/custom) e cursor packs (16 packs, estados e hotspot).
- `npm run validate`: arquivos obrigatórios, manifest MV3, ícones PNG, sintaxe de todos os JS, referências locais dos HTMLs, consistência catálogo ↔ fontes (53 links curados + 16 Temas do manifest, total 69 itens), todo item importado com banner, metadados públicos, compilação do Hu Tao × Discord, aba/view **Temas públicos** no app e na extensão, seed v6 escopado para `discord.com` e cursor packs com SVG próprio, hotspot e estados.

## Créditos

- Arquivos de `Themes-websites/`: autorias indicadas nos próprios arquivos; a base foi convertida/melhorada em `catalog/themes/*.user.css` (UserCSS) e disponibilizada como Temas para todos os sites. O CSS padrão **Hu Tao × Discord** está em `catalog/themes/discord-xibata.user.css`, adaptado do CSS Hu Tao do VThemes por **maykotto** (com ideias do Frosted Glass, de Gibbu).
- Itens importados: [vsthemes.org](https://vsthemes.org) — cada card aponta para a página original e guarda o CSS original preservado.
- Modelo de formato: UserCSS / Stylus / Stilus.
