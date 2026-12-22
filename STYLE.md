# VOLT NOIR — sistema visual do Hu Gao Extension

Estilo próprio do produto. Não é um "tema escuro genérico": é um sistema com
regras fixas, aplicado no app visual, na extensão e no shell desktop.

## Definição

**VOLT NOIR** é um terminal editorial noturno: preto AMOLED absoluto, tipografia
técnica, geometria de fita magnética e um único sinal elétrico ácido. A interface
deve parecer um deck de controle — não um painel SaaS.

### Princípios

1. **Preto é o palco, não o fundo.** Superfícies quase pretas (`#050506` a
   `#0e0e10`) com linhas de 1px; nada de cartões claros.
2. **Um sinal por tela.** O ácido (`#d4ff3f`) marca ação, foco e estado ativo.
   Ciano (`#39f0ff`) é telemetria/secundário. Nenhuma terceira cor decorativa.
3. **Cantos cortados, não arredondados.** Cards, botões, modais e chips usam
   chanfro de 8–14px no canto superior direito e inferior esquerdo (`clip-path`).
   Raio máximo: 3px.
4. **Régua e índice.** Todo bloco tem rótulo mono em caixa alta com prefixo
   `//`, e números de índice vazados (`01`, `02`, `03`).
5. **Textura discreta.** Grade técnica de 24–28px a 2% de opacidade no painel;
   scanlines apenas no palco da página simulada.
6. **Movimento seco.** Transições de 120–160ms com
   `cubic-bezier(.2,.9,.25,1)`. Sem bounce, sem zoom elástico.
7. **Borda como informação.** Hover acende a borda; foco acende o contorno;
   ativo preenche com ácido e texto preto.

## Tokens

| Token | Valor | Uso |
| --- | --- | --- |
| `--bg` | `#050506` | fundo do app |
| `--panel` | `#08080a` | painel lateral, cards |
| `--panel-2` | `#0e0e10` | campos e superfícies elevadas |
| `--line` | `#1b1b1d` | réguas e bordas |
| `--text` | `#f4f2e9` | texto principal (papel) |
| `--muted` | `#9a9a8f` | texto secundário |
| `--accent` | `#d4ff3f` | sinal volt (ação/ativo) |
| `--accent-2` | `#39f0ff` | ciano de telemetria |
| `--danger` | `#ff4d6d` | erro/destrutivo |
| `--cut` | `8px` | chanfro padrão |
| `--cut-lg` | `14px` | chanfro de modal/hero |

Acentos alternativos (`data-accent`): `mint`, `magenta`, `ice`, `amber`.
O padrão é `acid` (volt).

## Tipografia

- **Display:** Bahnschrift / Segoe UI Variable Display, caixa alta, tracking
  `-.2px` a `.5px`, peso 600.
- **Interface e dados:** Cascadia Code / JetBrains Mono / Consolas.
- **Micro-rótulos:** 8–9px, caixa alta, tracking 1.2–1.6px, prefixo `//`.
- **Números:** sempre tabulares, com índice vazado (`-webkit-text-stroke`).

## Assinaturas visuais

- Marca `HG//` (Hu Gao) em bloco chanfrado com barra ácida.
- Etiqueta de sistema `VOLT NOIR · AMOLED` no topo.
- Trilho esquerdo com relógio, equalizador e código de versão (`v.04`).
- Cards da loja com índice, miniatura chanfrada e barra ácida à esquerda no
  estado ativo/focado.
- Faixa listrada diagonal (`repeating-linear-gradient`) em cabeçalhos de seção.
- Botão primário: preenchimento ácido, texto preto, sem gradiente.
- Foco visível: contorno ácido de 2px com offset de 2px.

## Aplicação

- `extension/app/app.css` — camada final `VOLT NOIR` sobre os tokens AMOLED (o app vive dentro da extensão).
- `extension/options.css` e `extension/popup.css` — mesma paleta, chanfros e
  tipografia; nenhum roxo genérico.
- `desktop/Program.cs` — janela borderless, fundo `#050506`, barra de título escura customizada com `HG// LOONI EXTENSION // VOLT NOIR` e controles minimizar/maximizar/fechar; arrastar e redimensionar por `WndProc`, DWM dark mode e F11 fullscreen.
- `extension/app/index.html` e `extension/app/manifest.webmanifest` — identidade e cor de tema.
- Ajustes em layouts separados: Tema, Background, Cores, Ícone, Interface, Fonte e Simulação.

## Não fazer

- Não usar gradientes roxos/azuis de template.
- Não usar `border-radius` acima de 4px (exceto ícones de site e switch).
- Não introduzir cores fora dos tokens.
- Não animar mais de um elemento por vez; respeitar `reduce-motion`.
