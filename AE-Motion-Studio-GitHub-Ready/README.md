# AE Motion Studio — protótipo original

Versão histórica, separada do Motion Studio atual. Interface e efeitos preservados.

## GitHub Codespaces
1. Crie um repositório separado e envie os arquivos desta pasta, incluindo `.devcontainer`.
2. Em Code → Codespaces, crie um Codespace e aguarde a instalação automática.
3. No terminal, execute `npm start`.
4. Na aba Ports, abra a porta 3000 pelo ícone de globo. Mantenha a porta privada.

O servidor recebe HTML para renderização em Chromium. Não exponha a porta publicamente: o endpoint original não tem autenticação nem isolamento suficiente para entradas não confiáveis.

## Alterações de compatibilidade
- Node 22, Chromium e FFmpeg Linux no Codespaces.
- Porta configurável e escuta em 0.0.0.0.
- URL interna do Anime.js ajustada durante a renderização.
- Dependências reinstaladas via lockfile, sem node_modules de Windows.
- Codec ProRes 4444 original preservado.

GitHub Pages não executa o servidor Node/FFmpeg. Use Codespaces para demonstrar a aplicação completa.
