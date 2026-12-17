# Auger 5 para TVs Samsung com Tizen 5.0

Adaptação independente e experimental de 17/12/2026. Aplicativo para acessar um servidor de mídia Silo pela API v2. O modelo de referência é a Samsung UN65RU7100GXZD, da linha RU7100. Esta instalação mantém o sistema da TV como está.

| Item | Identificação |
| --- | --- |
| Fonte original | [threadalus/Auger-Tizen](https://github.com/threadalus/Auger-Tizen/tree/87f6bb1143ae88b653b5f38bfea16733c0794eb6) |
| Revisão de origem | 87f6bb1143ae88b653b5f38bfea16733c0794eb6 |
| Variante local | Auger 5 • 0.1.0 • AugerTv050.Auger |
| Plataforma | tv-samsung • required_version 5.0 • Chromium 63 |
| Licença | AGPL-3.0-or-later com a permissão adicional de PLATFORM-EXCEPTION.md |
| SHA-256 do WGT antes da assinatura | e1b359f73e4a7f157750bca01bd82c3602b2e1ade7a4f15384827b5e662e3895 |

O [README original](README-UPSTREAM.md) descreve a versão oficial para Tizen 8 ou superior. As instruções abaixo valem para esta adaptação, que tem identificação própria para evitar conflito com o app original. O catálogo de aplicativos oferece a versão oficial. Use a opção de arquivo local para instalar esta variante.

## Como usar este repositório

Para gerar o aplicativo, siga [Recompilação](#recompilação) e depois instale o arquivo gerado pela rede. Os scripts para Tizen 5 ficam em [scripts/tizen5](scripts/tizen5). A configuração de automações do projeto original foi preservada em [upstream/github-config](upstream/github-config), sem ativá-la nesta cópia.

## Instalação por rede

1. Conecte o computador ou o telefone à mesma rede da TV. Instale o [Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung/releases/latest) no dispositivo que fará a instalação.
2. Abra **Apps** na TV. Digite **12345** pelo controle ou teclado numérico na tela. Ative **Developer Mode** e informe em **Host PC IP** o IP local do aparelho em que o Apps2Samsung está aberto. Confirme e reinicie a TV.
3. No Apps2Samsung, selecione a TV e escolha o arquivo local **Auger-Tizen-5.0.wgt**. Mantenha o arquivo intacto. O programa faz a assinatura com um certificado que autoriza a TV. Siga a tela de login da Samsung se ela aparecer.
4. Abra **Auger 5**, informe o endereço do seu servidor Silo e autorize a conexão. Prefira HTTPS com certificado válido. Se estiver usando um endereço local, indique o IP e a porta acessíveis a partir da TV.
5. Comece com um vídeo MP4 em H.264 e AAC. Confira a imagem, o som, a pausa, o retorno e as legendas antes de testar arquivos 4K ou com várias faixas.

O instalador assina o arquivo antes do envio para a TV, o que altera o SHA-256. O pacote entregue não contém certificados pessoais, senhas ou endereços de servidores configurados. Se o instalador acusar versão incompatível, confira se escolheu o arquivo local. Se ocorrer erro de assinatura, confirme que o certificado inclui o identificador da TV. Se o app abrir e falhar durante o vídeo, anote o formato, o codec, a mensagem de erro e se o servidor escolheu reprodução direta ou transcodificação. Oculte senhas e tokens antes de compartilhar registros.

## Recompilação

Com Node.js 26, npm e Python 3 instalados, abra o terminal nesta pasta. A compilação de referência usou Node.js 26.15.0. O comando abaixo usa o Python pelo nome python3.

```sh
npm ci --ignore-scripts
npm run build:tizen5
node scripts/tizen5/verify.mjs
```

Se o Windows reconhecer o Python pelo iniciador py, use a sequência a seguir.

```powershell
npm ci --ignore-scripts
npm run typecheck
node scripts/build.mjs --tizen5
py -3 scripts/tizen5/package.py
node scripts/tizen5/verify.mjs
```

A pasta dist/wgt5 contém os arquivos prontos para assinatura e dist/Auger-Tizen-5.0.wgt contém o pacote. O comando npm run build continua gerando o alvo original em dist/wgt. Para verificar a suíte nativa original, execute npm run build e depois npm run test:native. O arquivo de configuração da variante é gerado durante a compilação e validado separadamente.

## O que mudou

Os arquivos package.json, package-lock.json, scripts/build.mjs e scripts/tizen5 passam a oferecer um segundo alvo. O processo transpila o JavaScript e os 21 catálogos adicionais, converte expressões regulares Unicode e ajusta seletores, posição e espaçamento em CSS. O módulo de compatibilidade complementa recursos de JavaScript, internacionalização, imagens, DOM e cancelamento de requisições. As três permissões do aplicativo original e sua política de segurança foram preservadas.

As alterações de 17/12/2026 em src/i18n/format.ts, src/player/subtitleView.ts e nos arquivos episodeDate.ts, profilePicker.ts, screen.ts, settings.ts e watchPartySeats.ts de src/ui cobrem o formato de datas e números, o posicionamento de legendas, o carregamento das capas e avatares e o cálculo de cores sem BigInt. Os avisos originais e os das bibliotecas adicionais acompanham a distribuição.

## Limites da validação

A verificação de tipos e os testes nativos do projeto são separados do teste de execução do WGT. O conteúdo extraído do pacote foi aberto em Chromium 63.0.3205.0 de computador, em 1920 × 1080, com idioma pt-BR, um servidor local de teste baseado nas respostas simuladas do projeto e uma implementação simulada de AVPlay. O roteiro passou pela entrada com código, escolha do perfil, navegação pelo catálogo, detalhes do filme e comandos do reprodutor. As respostas simuladas não implementam todas as operações opcionais do servidor.

A instalação, o armazenamento de credenciais, o teclado da TV, os codecs, as faixas de áudio, as legendas, a reprodução efetiva de vídeo e o desempenho na RU7100 dependem de teste físico. Alguns rótulos do app original aparecem em inglês. Espaçamento, efeitos e fontes podem variar no motor antigo. A adaptação do cancelamento de rede pode descartar a resposta sem interromper a transferência subjacente.

## Documentação

- [Versões do motor Web da Samsung](https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html)
- [Modo de desenvolvedor da Samsung](https://developer.samsung.com/tizen/blog/en/2019/07/16/connecting-smart-tv-and-visual-studio)
- [Certificados de desenvolvimento](https://developer.samsung.com/smarttv/develop/tools/additional-tools/vscode/creating-certificates.html)
- [Instalador Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung)
