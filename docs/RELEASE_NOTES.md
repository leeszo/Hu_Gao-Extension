# Hu Gao 2.6.0 - Release Notes

## Tag......: v2.6.0
## Commit...: 9d3f5a5 Hu Gao: aviso e confirmacao antes de instalar pelo .bat
## Published: agora
## Immutable: somente titulo e notas podem ser modificados

---

## O que mudou:

- **Aviso antes de instalar**: O script `.bat` pede confirmacao antes de copiar a extensao para a pasta do perfil do usuario.
- **Instalador `.bat`**: Copia a extensao para `%LOCALAPPDATA%\Hu Gao\extension` e abre o navegador em `brave://extensions` (modo desenvolvedor).
- **Nova aba opcional**: Fica desligada por padrao (`settings.newtabHuGao = false`). O `background.js` ouve `chrome.tabs.onCreated` e redireciona apenas se ativado.
- **Ícone fantasma limpo**: Removido `setBadgeText`/`setBadgeBackgroundColor`. Fantasma sem fundo laranja e sem contador sobre o icone.

---

## Assets desta release:

| Arquivo | Tamanho | Descricao |
|---------|---------|-----------|
| `Hu-Gao-Extension-2.6.0.zip` | 53.94 MB | Pacote da extensao Hu Gao versao 2.6.0 |
| — | — | — |
| — | — | — |
| — | — | — |
| — | — | — |

### Checksum:

```
sha256: 7178BE1BCF20B73551DF63CF7CCB4B25228365AAE6656D92A7036AC53E538680
```

---

## Links:

- Repositorio: https://github.com/leeszo/Hu_Gao-Extension
- Release: https://github.com/leeszo/Hu_Gao-Extension/releases/tag/v2.6.0

---

## Compatibilidade:

- Navegadores: Chrome, Brave, Edge (MV3)
- Modo: Desenvolvedor (lado do usuario) ou Publicacao na loja
- Permissoes: file:///* (suporte a nova aba customizada)

---

## Changelog resumido ( ultimos 5 commits ):

- 9d3f5a5 Hu Gao: aviso e confirmacao antes de instalar pelo .bat
- bddcba4 Hu Gao: instalador .bat que copia a extensao para o perfil do usuario
- 198b0ae Hu Gao: nova aba vira opcao (desligada por padrao) em vez de substituir a do navegador
- 05f2c73 docs: guia para publicar na Chrome Web Store (Brave/Chrome)
- 5e486a9 Hu Gao: remove o selo/contador do icone da extensao