# Looni Extension — Plataforma de Temas Visuais

**Looni** (Looni Extension) é uma loja gratuita + app visual (simulador de navegador com PWA) + extensão MV3 para estilos CSS por site + app desktop `.exe`, baseada na ideia do Stylus/Stylish, mas com loja embutida, variáveis visuais, cursor packs, backup, simulador e configurações de tema (Background, Overlay, Blur, Brilho, Cores, Ícone, Hide Top Bar e Fonte).

> Tudo é gratuito: sem login, sem assinatura, sem paywall.

## O que tem neste repositório

| Pasta | O que é |
|---|---|
| `extension/` | Extensão MV3 (Chrome/Edge/Brave). Gerencia estilos UserCSS/Stilus por domínio, injeta o CSS certo em cada aba, tem editor com variáveis visuais (`@var`/`@advanced`), loja embutida, importação por URL, backup e cursor packs. Inclui o **app visual completo** em `extension/app/` (aberto na aba **App** ou em `options.html#app`), então não existe mais app separado. |
| `extension/app/` | App visual do **Looni Extension** (agora dentro da extensão): navegador simulado com abas, busca de sites/temas, 12 sites mock originais, loja lateral, favoritos e Ajustes em layouts separados (Tema, Background, Cores, Ícone, Interface, Fonte, Simulação), com wallpapers dos temas funcionando via assets locais de `extension/Backgrounds/`. |
| `desktop/` | Casca desktop WinForms + WebView2 (`LunysThemes.csproj` → `Lunys.exe`): janela borderless VOLT NOIR, barra de título escura customizada, host interno `lunys.local` e assets embutidos. |
| `catalog/` | Catálogo unificado da loja (`store.json`) + fonte editável em `sources/vsthemes.txt` + `themes/` com os 16 Temas públicos (UserCSS global, `manifest.json` + `.user.css`), incluindo o CSS padrão **Discord do xibata**. |
| `scripts/` | `build-catalog.mjs` (gera o catálogo), `validate.mjs` (valida tudo), `make-icons.mjs` (gera os PNGs), `serve.mjs` (servidor local). |
| `tests/` | Testes do parser/compilador UserCSS (`node --test`). |
| `Themes-websites/` | Arquivos originais enviados (15 temas). Servem de base para `catalog/themes/*.user.css` (UserCSS global) — 9 foram reescritos/melhorados com variáveis e o CSS padrão **Discord do xibata** foi criado como `discord-xibata.user.css`; todos entram no catálogo como **Temas públicos**, válidos para todos os sites. |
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
4. Em **Loja** veja **Temas públicos** (os 16 Temas em UserCSS global, instaláveis) e o catálogo VThemes (links externos para a página original); na aba **Temas públicos** eles aparecem como posts da comunidade (autor, descrição, tags, curtidas, instalar/baixar `.user.css`); em **Editor** escreva/edite UserCSS com variáveis; em **Backup** exporte/importe JSON e `.user.css`. A extensão já vem com o **Discord do xibata** instalado e ativo (seed v4, escopado para `discord.com`).

### App visual

O app agora faz parte da extensão: carregue `extension/` em `chrome://extensions` e abra `chrome-extension://<id>/options.html#app` (ou a aba **App**). Para desenvolvimento, `npm run serve` e abra `http://localhost:4173/extension/app/`.

- Abas de verdade: `+` cria aba, `×` fecha, clicar troca de aba, cada aba tem histórico próprio com Voltar/Avançar; `⌂` volta para a página inicial.
- Página inicial (nova guia): barra de busca grande, atalhos para as 12 páginas simuladas originais (Orbit, StreamTube, GitForge, Chat, Pinboard, Insta, DeepSeek, Zap, TikTak, Tele, Portal do Aluno, Portal — nada de clones dos sites reais) e temas em destaque.
- Barra de busca/URL (omnibox): digita e recebe sugestões ao vivo de sites simulados e de itens da loja (nome, tag, seção, domínio); aceita URL direta, nome de site ("github", "orbit") ou termo de tema ("anime", "cursor", "neon") e abre o detalhe do melhor resultado. Funciona com mouse ou teclado (↑ ↓ Enter Esc).
- Loja lateral: filtros por tipo (Temas públicos, wallpapers, rotativos, skins Discord, cursores), seção e busca. Clicar no card abre o modal de detalhe com ações (simular, salvar nos favoritos e abrir no VThemes). Os 24 cursores VThemes aparecem com preview SVG próprio no card, no modal (com teste ao passar o mouse) e na aba **Ajustes → Cursores**.
- **Temas públicos**: feed de posts da comunidade com o **Discord do xibata** (publicado como **xibata do ander**) — avatar, autor/@handle, data, selo, tags, curtidas e instalações. Dá para curtir (persistido em `localStorage`), aplicar em todos os sites no simulador, abrir o detalhe e baixar o `.user.css`. Os outros 15 Temas continuam na Loja.
- **CSS**: editor lateral de todas as variáveis do CSS instalado (background, overlay, blur, brilho, pop-up, tema, ícone, top bar, fonte…), CSS extra global e ferramenta de migração: cole o CSS original do VThemes e gere um estilo novo para o site escolhido, com a base do Discord opcional. O original fica intacto em `originalCode`.
- **Aparência**: alternância entre VOLT NOIR e AMOLED limpo com tensão Hu Tao.
- **Favoritos**: site atual com estrela ☆ (barra ou painel), sites favoritos para abrir com 1 clique e temas salvos com ações rápidas (aplicar/remover).
- Wallpapers usam os assets locais de `extension/Backgrounds/` com modos estático, parallax com o mouse, zoom lento (rotativo) e respiração.
- Os itens da loja geram uma prévia no simulador (wallpapers/skins abstratos com assets locais do repo; cursores com SVG próprio por item — 24 visuais distintos definidos em `scripts/cursor-visuals.mjs`); o arquivo original fica no VThemes.
- **Ajustes**: layouts separados (Tema, Background, Cores, Ícone, Interface, Fonte, Cursores, Simulação) com aparência do app (5 cores de destaque e reduzir animações/zoom), página simulada, wallpaper, overlay, blur, **pack de cursores** (grade com os 24 VThemes + 6 base, filtros Todos/Principais/Loja/Base, preview real e link VThemes) e resumo do que está ativo. No tema **Sailing Dreams (Padrão)** os Ajustes alimentam as variáveis do CSS **Discord do xibata**: background (Sailing Dreams ou custom), overlay, blur, brilho, Pop-up Color, Theme Color, ícone do home, Hide Top Bar e fonte.
- Tudo é salvo em `localStorage` e o app é PWA instalável (service worker network-first com fallback offline).

## Loja (gratuita)

`catalog/store.json` é gerado a partir de duas fontes:

- **Temas públicos** (`catalog/themes/*.user.css` + `manifest.json`): 16 Temas em UserCSS global (sem `@-moz-document`, com tokens `/*[[nome]]*/`/`@advanced` resolvidos) — valem em **todos os sites**. São `kind: "site-theme"`, `source: "repo"`, `global: true`, seção `temas`, `kindLabel: "Temas públicos"` e trazem metadados de post (`postedBy`, `handle`, `postedAt`, `likes`, `installs`, `postId`, `badge`, `tags`, `author`). Os 9 Temas simples de `Themes-websites/` foram reescritos/melhorados com variáveis de background, overlay, destaque e fonte + UI em vidro (mantendo a identidade de cada um); os 6 importados mantêm o código original e ganharam descrição/metadados; o **Discord do xibata** (`discord-xibata.user.css`) é o CSS padrão, com 11 `@advanced`: `bg`, `bg-custom`, `bg-overlay`, `bg-blur`, `bg-bright`, `popupcolor`, `themecolor`, `icon`, `icon-custom`, `top-bar` e `font`.
- **VThemes** (`catalog/sources/vsthemes.txt`): 58 itens entre wallpapers, rotativos com interação, skins Discord e cursores — seções `principais`, `loja`, `rotativos`, `cursors-principais`, `cursors-loja`.

Total: **74 itens** (16 Temas públicos + 58 VThemes). Somente esses 16 Temas entram como `site-theme`; nenhum outro tema do repositório é adicionado. A extensão instala automaticamente uma única vez o **Discord do xibata** (seed v4), com o corpo do UserCSS envolvido em `@-moz-document domain("discord.com")` para aplicar só no Discord; os demais Temas, na Loja/Temas públicos, instalam como CSS global (o Discord do xibata também fica escopado quando instalado pela extensão).

Os itens VThemes são **catálogo com link direto para a página original**: os assets (wallpapers, cursores, skins) pertencem ao VThemes e não são copiados para o repositório. No app visual eles geram uma **prévia** (gradiente/asset local do repo para wallpapers e skins; SVG próprio por cursor, um visual distinto para cada um dos 24 links de `cursors-principais` e `cursors-loja`) e o botão **VThemes** abre a página original. Na extensão, os 24 cursores têm botão **Usar cursor** (aplica o CSS globalmente em todos os sites, um cursor ativo por vez) e **Remover cursor**. Para adicionar/remover itens, edite `catalog/sources/vsthemes.txt` e rode `npm run catalog`.

## Build do app desktop (.exe)

```bash
dotnet publish desktop/LunysThemes.csproj -c Release -r win-x64 --self-contained true -o dist/win-x64 -v:m
```

Gera `dist/win-x64/Lunys.exe` — executável único autocontido com app, catálogo e wallpapers locais embutidos. A janela usa barra de título própria escura (sem a barra clara do Windows), arrastar/redimensionar nativos, F11 para fullscreen e F5 para recarregar.

## O que a extensão tem a mais que o Stylus/Stylish

- Loja embutida e gratuita com **Temas públicos** (16 Temas globais em UserCSS, incluindo o padrão Discord do xibata), o feed de posts com curtidas/instalações e o catálogo VThemes (links diretos para a página original).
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
@namespace    looni-extension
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

- `npm test`: 13 testes — parser/compilador (metadados, dropdown em bloco, tokens escapados `/*[[nome]]*\/` e `@advanced` com hífen, domínio/url-prefix, variáveis, fallback global, cursor CSS), catálogo com os 58 itens VThemes + 16 Temas públicos de `catalog/themes` (compilam, valem para qualquer site e têm metadados de post), Discord do xibata (11 variáveis e compilação com defaults/custom) e pack de cursores (24 SVGs únicos: 7 principais + 17 loja, hotspot e `cursorCss`).
- `npm run validate`: arquivos obrigatórios, manifest MV3 (`2.3.0`), ícones PNG, sintaxe de todos os JS, referências locais dos HTMLs, consistência catálogo ↔ fontes (58 URLs VThemes + 16 Temas do manifest, total 74 itens), metadados públicos, compilação do Discord do xibata, aba/view **Temas públicos** no app e na extensão, seed v4 escopado para `discord.com` e 24 cursores com SVG próprio e hotspot.

## Créditos

- Arquivos de `Themes-websites/`: autorias indicadas nos próprios arquivos; a base foi convertida/melhorada em `catalog/themes/*.user.css` (UserCSS global com variáveis) e disponibilizada como **Temas públicos** para todos os sites. O CSS padrão **Discord do xibata** (adaptado de “Discord do xibata”) está em `catalog/themes/discord-xibata.user.css`.
- Modelo de formato: UserCSS / Stylus / Stilus.
- Itens externos: [vsthemes.org](https://vsthemes.org) — cada card aponta para a página original.
