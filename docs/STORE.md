# Publicar na Chrome Web Store (vale para Brave e Edge Chromium)

A pasta de uma extensão carregada em modo desenvolvedor precisa continuar existindo.
Só instalações feitas pela loja são copiadas para o perfil do navegador, e aí a pasta
original pode ser apagada. No Windows, Chrome/Brave não aceitam `.crx` fora da loja.

## Custo e quem publica

- **US$ 5, uma vez só**, taxa de cadastro de desenvolvedor da Chrome Web Store (não é grátis).
- A publicação é feita pela conta Google do dono do projeto. Eu não tenho conta, não pago a
  taxa e não aceito o contrato de desenvolvedor no seu nome.
- Brave usa a própria Chrome Web Store, então uma publicação lá cobre Brave, Chrome e Edge Chromium.
- Edge Add-ons é grátis, mas só instala no Edge.

## Ficha pronta

- **Nome:** Hu Gao
- **Descrição curta (até 132):** Temas Hu Tao para Chrome, Discord, Telegram e cursores, com loja, editor e app integrados.
- **Categoria:** Aparência
- **Idioma:** Português (Brasil)
- **Descrição completa:**

  Hu Gao é uma extensão de temas visuais inspirada na Hu Tao: vermelho, dourado e vidro quente.

  - Studio para criar, ativar e editar UserCSS por site.
  - Loja embutida com temas do repositório e packs do VThemes (Discord, Telegram e cursores), cada um com banner.
  - Editor de variáveis ao lado da prévia, com aba de mídia/background, CSS extra e migração.
  - Cursor packs completos com 13 estados, aplicáveis em todos os sites ou em um domínio.
  - Nova aba Hu Gao (opcional, ativada em Backup & dados).
  - App visual completo dentro da extensão (simulador, loja, favoritos e Ajustes).

  Gratuita, sem login, sem conta e sem telemetria.

## Justificativa das permissões

- `storage`: guarda estilos, variáveis e preferências no próprio navegador.
- `tabs` + `scripting`: injeta/remove o CSS da aba atual e recarrega ao mudar configurações.
- `host_permissions: <all_urls>`: o CSS é escolhido pelo usuário por site; a extensão só o aplica onde ele manda.
- `file:///*`: opcional, só funciona se o usuário ligar "Permitir acesso a URLs de arquivo".

## Privacidade

Nada sai do computador. Não há analytics, servidor, conta ou coleta de dados.
Estilos e preferências ficam em `chrome.storage.local`; o app visual usa `localStorage`.
Política de privacidade sugerida: "Hu Gao não coleta, transmite nem vende dados. Todo o
conteúdo fica no navegador do usuário."

## Checklist de envio

1. Conta de desenvolvedor em <https://chrome.google.com/webstore/devconsole> (US$ 5).
2. Zip da pasta `extension/` (o `dist/Hu-Gao-Extension-2.6.0.zip` serve).
3. Ícone 128×128 (`extension/icons/icon128.png`).
4. Prints 1280×800 (ou 640×400) e um tile promocional 440×280.
5. Ficha acima, justificativa de permissões e privacidade.
6. Enviar para revisão. Depois de aprovado, a pasta local pode ser apagada.
