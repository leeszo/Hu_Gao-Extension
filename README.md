# Stylus Themes — Plataforma de Temas Visuais

Loja gratuita + app visual (simulador de navegador com PWA) + extensão MV3 para estilos CSS por site, baseada na ideia do Stylus/Stylish, mas com loja embutida, variáveis visuais, cursor packs, backup e simulador.

> Tudo é gratuito: sem login, sem assinatura, sem paywall.

## O que tem neste repositório

| Pasta | O que é |
|---|---|
| `extension/` | Extensão MV3 (Chrome/Edge/Brave). Gerencia estilos UserCSS/Stilus por domínio, injeta o CSS certo em cada aba, tem editor com variáveis visuais (`@var`/`@advanced`), loja embutida, importação por URL, backup e cursor packs. |
| `app/` | App visual instalável (PWA): navegador simulado com abas, barra de busca de sites/temas com sugestões, páginas mock originais (Orbit, StreamTube, GitForge, Chat, Pinboard, Insta, Zap, TikTak, Tele, Portal do Aluno, Portal), loja lateral, favoritos, ajustes de aparência, wallpapers animados/interativos e cursores. |
| `catalog/` | Catálogo unificado da loja (`store.json`) + fonte editável em `sources/vsthemes.txt`. |
| `scripts/` | `build-catalog.mjs` (gera o catálogo), `validate.mjs` (valida tudo), `make-icons.mjs` (gera os PNGs), `serve.mjs` (servidor local). |
| `tests/` | Testes do parser/compilador UserCSS (`node --test`). |
| `Themes-websites/` | Temas originais do repositório (fonte dos site-themes instaláveis). |
| `Backgrounds/`, `Images/` | Assets e previews originais usados pelo app visual e README antigo. |

## Rodando publicado (fora do localhost)

O app é um site estático com caminhos relativos — funciona em qualquer hospedagem (GitHub Pages, Netlify, Vercel, Cloudflare Pages, servidor próprio).

**Produção (GitHub Pages):** `https://leeszo.github.io/Stylus-Themes-Websites/app/`

O workflow `.github/workflows/pages.yml` já está no repo: a cada push em `main` ele roda catálogo + testes + validação e publica `app/`, `Backgrounds/`, `catalog/` e `extension/lib/usercss.js`. Basta ativar em **Settings → Pages → Build and deployment → Source: GitHub Actions**.

- A pasta `app/` é autocontida: leva `store.json` e `lib/usercss.js` junto. Os wallpapers usam `../Backgrounds/` (o workflow publica essa pasta ao lado de `app/`).
- O link **Abrir app visual** na loja da extensão aponta para a URL do Pages acima.
- Nada no app ou na extensão depende de localhost (o `validate` falha se aparecer `localhost`/`127.0.0.1`).

## Rodando localmente (desenvolvimento)

Requisitos: Node 20+.

```bash
npm run catalog     # gera catalog/store.json, extension/data/catalog.json, app/store.json e app/lib/usercss.js
npm test            # testes do parser/compilador
npm run validate    # valida estrutura, catálogo, manifest, links e sintaxe
npm run serve       # opcional: http://localhost:4173/app/
```

### Instalar a extensão (modo desenvolvedor)

1. Rode `npm run catalog` (já vem gerado no repo).
2. Abra `chrome://extensions` → ative **Modo do desenvolvedor** → **Carregar sem compactação** → selecione a pasta `extension/`.
3. Abra qualquer site `https://`. No popup você ativa/desliga os estilos que casam com a URL atual, ou cria um estilo novo já com o domínio preenchido.
4. Em **Loja** instale temas de site com 1 clique; em **Editor** escreva/edite UserCSS com variáveis; em **Backup** exporte/importe JSON e `.user.css`.

### App visual

Com `npm run serve`, abra `http://localhost:4173/app/` — ou use a versão publicada no GitHub Pages. Ele pode ser instalado como app (PWA) pelo botão **Instalar app** ou pelo menu do navegador.

- Abas de verdade: `+` cria aba, `×` fecha, clicar troca de aba, cada aba tem histórico próprio com Voltar/Avançar; `⌂` volta para a página inicial.
- Página inicial (nova guia): barra de busca grande, atalhos para as 12 páginas simuladas originais (Orbit, StreamTube, GitForge, Chat, Pinboard, Insta, DeepSeek, Zap, TikTak, Tele, Portal do Aluno, Portal — nada de clones dos sites reais) e temas em destaque.
- Barra de busca/URL (omnibox): digita e recebe sugestões ao vivo de sites simulados e de itens da loja (nome, tag, seção, domínio); aceita URL direta, nome de site ("github", "orbit") ou termo de tema ("anime", "cursor", "neon") e abre o detalhe do melhor resultado. Funciona com mouse ou teclado (↑ ↓ Enter Esc).
- Loja lateral: filtros por tipo (temas de site, wallpapers, rotativos, skins Discord, cursores), seção e busca. Clicar no card abre o modal de detalhe com ações (aplicar/simular, salvar nos favoritos, baixar `.user.css`, abrir origem/VThemes e prévia do código).
- **Favoritos**: site atual com estrela ☆ (barra ou painel), sites favoritos para abrir com 1 clique e temas salvos com ações rápidas (aplicar/remover).
- Wallpapers usam os assets locais de `Backgrounds/` com modos estático, parallax com o mouse, zoom lento (rotativo) e respiração.
- Temas de site do repo rodam de verdade dentro do iframe simulado (`@-moz-document` é compilado para o domínio atual; `@var`/`@advanced` são resolvidos).
- **Ajustes**: aparência do app (5 cores de destaque e opção de reduzir animações/zoom), página simulada, tema de site (ou automático), wallpaper, overlay, blur, cursor e resumo do que está ativo.
- Tudo é salvo em `localStorage` e o app é PWA instalável (service worker network-first com fallback offline).

## Loja (gratuita)

`catalog/store.json` é gerado a partir de duas fontes:

1. **Temas de site do repo** (`Themes-websites/*.txt`): instaláveis na extensão com 1 clique ou download `.user.css`; os marcados como URL (`.user.css` externo) são baixados no momento da instalação. O `Discord [ Customizable ].txt` tem variáveis `@advanced` (inclusive dropdown em bloco) detectadas pelo editor.
2. **VThemes** (`catalog/sources/vsthemes.txt`): 58 itens entre wallpapers, rotativos com interação, skins Discord e cursores — seções `principais`, `loja`, `rotativos`, `cursors-principais`, `cursors-loja`.

Os itens VThemes são **catálogo com link direto para a página original**: os assets (wallpapers, cursores, skins) pertencem ao VThemes e não são copiados para o repositório. No app visual eles geram uma **prévia abstrata** (gradiente/asset local do repo/cursor SVG equivalente) e o botão **VThemes** abre a página original. Para adicionar/remover itens, edite `catalog/sources/vsthemes.txt` e rode `npm run catalog`.

## O que a extensão tem a mais que o Stylus/Stylish

- Loja embutida e gratuita (site-themes do repo + catálogo VThemes) com instalação em 1 clique.
- Variáveis `@var` / `@advanced` renderizadas como controles visuais (cor, checkbox, texto, número, select/dropdown) e salvas por estilo.
- Editor com detecção automática de variáveis e escopo (`domain`, `url-prefix`, `url`, `regexp`, fallback global).
- Cursor packs aplicáveis a todos os sites.
- Backup/restauração em JSON e importação de `.user.css`/`.css` por arquivo ou URL.
- Badge por aba com quantidade de estilos ativos e popup com correspondência exata da URL atual.
- Sem telemetria, sem conta, sem servidor.

## Formato de estilo suportado

```css
/* ==UserStyle==
@name         Meu tema
@namespace    stylus-themes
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

## Validação

```bash
npm run catalog && npm test && npm run validate
```

- `npm test`: 9 testes do parser/compilador (metadados, dropdown em bloco, domínio/url-prefix, variáveis, fallback global, cursor CSS) + verificação de que todo site-theme compila no menos em um domínio.
- `npm run validate`: arquivos obrigatórios, manifest MV3, ícones PNG, sintaxe de todos os JS, referências locais dos HTMLs e consistência catálogo ↔ fonte (58 URLs VThemes, 15 site-themes, total 73 itens).

## Créditos

- Temas originais de sites: autorias indicadas nos próprios arquivos (`Themes-websites/`).
- Modelo de formato: UserCSS / Stylus / Stilus.
- Itens externos: [vsthemes.org](https://vsthemes.org) — cada card aponta para a página original.
