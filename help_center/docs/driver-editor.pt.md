# Editor de Pilotos

O **Editor de Pilotos** permite criar, visualizar e personalizar perfis de pilotos, apelidos, avatares e avisos de áudio personalizados.

## Visão Geral

O Editor de Pilotos unifica a seleção e a edição de pilotos numa interface consolidada:

- **Seletor de Piloto**: Localizado no cabeçalho superior junto ao título, este menu suspenso lista todos os pilotos existentes e permite alternar rapidamente entre eles.
- **Modo Somente Leitura**: Por padrão, o editor exibe os detalhes em modo somente leitura. Os campos estão bloqueados para evitar alterações acidentais, enquanto as prévias de áudio continuam disponíveis.
- **Modo de Edição**: Clicar no ícone **Editar** (lápis) na barra de ferramentas desbloqueia os campos para edição. Enquanto estiver no modo de edição, o seletor de piloto fica bloqueado para evitar perda de dados.
- **Salvar Alterações**: Clicar no ícone **Concluir Edição** (marca de verificação) valida as alterações, salva-as no servidor e retorna o editor ao modo somente leitura.
- **Descartar Alterações**: Se tentar sair com alterações não salvas, a caixa de diálogo de confirmação solicitará sua decisão. Ao descartar, todas as alterações retornarão à versão salva anteriormente.

### Orientação {: #section-menu }

O Editor de Pilotos funciona como o [Editor de Corridas](race-editor.md): o nome do piloto, os pilotos salvos e um menu de secções ficam na coluna da esquerda, e as definições são cartões à direita, em dois grupos:

- **Piloto:** Perfil, Etiquetas e Sincronização do clube.
- **Sons:** Sons de Volta Pessoal, Sons de volta da corrida, Sons de Melhor Volta Geral / Pista e Sons de Eventos.

Cada cartão mostra um resumo de uma linha no cabeçalho, como quantos dos seus sons estão ligados ("3 de 5 ativados"). Clique no cabeçalho de um cartão para o abrir ou fechar. Clique numa secção do menu para a abrir e ir até ela; a caixa **Encontrar uma secção** filtra o menu.

A lista **Pilotos salvos** sob o nome mostra todos os seus pilotos. Clique num piloto para o abrir; se tiver alterações por salvar, é-lhe perguntado primeiro. Com mais de seis pilotos aparece uma caixa de filtro, e a lista recolhe-se numa linha tal como o menu de secções.

Use o botão **«** no topo da coluna da esquerda para a recolher numa barra estreita e dar toda a largura aos cartões; **»** volta a mostrá-la. Cada editor com menu de secções memoriza esta escolha.

## Ações da Barra de Ferramentas

A barra de ferramentas superior oferece as seguintes ações:

- **Voltar**: Retorna à tela anterior ou à Configuração do Dia de Corrida.
- **Adicionar Piloto (+)**: Cria um novo modelo de piloto e entra no modo de edição.
- **Copiar Piloto**: Duplica o perfil do piloto selecionado.
- **Editar / Concluir**: Alterna entre modo somente leitura e modo de edição (atalho de teclado: Cmd/Ctrl+E).
- **Importar Pilotos**: Abre o diálogo para importar perfis de pilotos, avatares e configurações de áudio de arquivos externos.
- **Exportar Pilotos**: Abre o diálogo para exportar pilotos e seus arquivos de áudio e avatar associados em um pacote ZIP baixável no formato CSV, Excel ou JSON.
- **Expandir / Recolher tudo**: Abre ou fecha todos os cartões de uma vez.
- **Excluir Piloto**: Remove o perfil do piloto selecionado após confirmação.
- **Ajuda (?)**: Inicia o tour guiado interativo sobre as seções do editor.

## Perfil do Piloto {: #driver-profile }

O nome do piloto fica no topo da coluna da esquerda; o cartão **Perfil** contém o avatar e o apelido, e o cartão **Etiquetas** as etiquetas do piloto:

- **Avatar**: Escolha uma imagem ou ícone para o piloto. No Modo de Edição, clique para carregar uma nova imagem ou escolher uma existente.
- **Nome**: O nome completo oficial do piloto exibido nas classificações.
- **Apelido**: Nome abreviado ou falado usado para anúncios de voz (TTS).
- **Vincular Nome e Apelido**: Quando ativado, o texto digitado no nome é copiado automaticamente para o apelido.
- **Etiquetas de piloto**: Atribua etiquetas com código de cores (semelhantes às etiquetas de problemas do GitHub) para organizar os pilotos em conjuntos personalizados (como "Pro", "Rookie" ou "Classe A"). Os pilotos podem pertencer a qualquer número de conjuntos. No Modo de Edição, clique em **Gerenciar etiquetas** para criar, editar, alterar a cor, excluir ou atribuir etiquetas. Na tela de Configuração do Dia de Corrida, você pode filtrar os participantes disponíveis por etiqueta para montar rapidamente as listas de corrida.

## ID do Club Sync {: #club-sync-id }

O cartão **Sincronização do clube** mostra o **ID do Club Sync** do piloto. Cada piloto guardado tem um: um ID global que viaja com as suas corridas quando o seu clube sincroniza as classificações ELO. Cada PC dá aos seus pilotos um ID próprio, por isso a mesma pessoa em dois PCs tem dois IDs, e o Club Sync nunca os une só pelo nome.

- **Copiar**: copia o ID para colar noutro PC do seu clube.
- **Vincular um piloto de outro PC** (diretores, com o Club Sync ligado): cole o ID do mesmo piloto do outro PC e clique em **Verificar**. O RC AI mostra a quem pertence esse ID; clique em **Vincular** para que sejam um só piloto. O vínculo vai para todos os PCs do clube na próxima sincronização ou arquivo USB.
- **Desvincular**: volta a separar um piloto vinculado.

O ID não é uma palavra-passe: também está nos arquivos de corridas sincronizados. Só um diretor pode vincular pilotos, e só no seu próprio clube.

## Avisos de Áudio e Sons {: #audio-callouts-sounds }

Configure efeitos sonoros ou anúncios de voz (TTS) para este piloto. O grupo **Sons** tem quatro cartões; cada cabeçalho conta quantos dos seus sons estão ligados. No modo de edição, selecione **Definir tudo como Nenhum** para silenciar todos os slots de áudio do piloto de uma só vez e use **Desfazer** para restaurar as configurações anteriores em uma única etapa:

### O que é um som predefinido (Preset Sound)? {: #preset-sound }

**Som Predefinido (Preset Sound)** reproduz **qualquer ficheiro de áudio individual armazenado no Gestor de Recursos** — incluindo tanto os sons predefinidos de fábrica (como `Beep`, `Driveby` ou `Cheer`) **como** quaisquer ficheiros `.wav`, `.mp3` ou `.ogg` personalizados carregados para o Gestor de Recursos ou arrastados diretamente para o seletor de áudio.

### Sons de Volta Pessoal {: #personal-lap-sounds }

- **Áudio de Volta**: Tocado ao completar uma volta padrão quando não há recorde prioritário.
- **Melhor Volta Pessoal**: Tocado quando o piloto faz sua melhor volta da sessão atual.

### Sons de volta da corrida {: #race-lap-sounds }

- **Melhor Volta da Corrida**: Tocado quando o piloto estabelece a volta mais rápida da corrida ativa.
- **Melhor Volta da Pista na Corrida**: Tocado quando o piloto marca a volta mais rápida em sua pista atribuída.
- **Melhor Volta da Bateria**: Tocado na melhor volta da bateria atual.
- **Novo Líder da Corrida**: Tocado quando este piloto assume a liderança geral da corrida.
- **Novo Líder da Bateria**: Tocado quando este piloto assume a liderança da bateria.

### Sons de Melhor Volta Geral / Pista {: #overall-best-lap-sounds }

- **Melhor Volta Geral**: Tocado quando o piloto quebra o recorde histórico absoluto da pista.
- **Melhor Volta Geral por Pista**: Tocado quando o piloto quebra o recorde histórico de uma pista específica.

### Sons de Eventos {: #event-sounds }

- **Entrada nos Boxes**: Tocado quando o piloto entra nos boxes para reabastecer.
- **Níveis de Combustível**: Alertas verbais ou sons correspondentes aos níveis de combustível (Alerta, Baixo, Vazio, Cheio).
- **Queima de Largada / Penalidade**: Tocado em caso de queima de largada ou penalidade.
- **Volta em Drift**: Tocado quando um carro cruza a linha de chegada por inércia sem energia dentro do tempo de deriva.

## Importar Pilotos

O Race Coordinator AI suporta a importação em lote de pilotos a partir de arquivos externos, incluindo criação em massa, resolução de conflitos, recursos de mídia personalizados e padrões para slots de áudio vazios.

### Formatos de Arquivo Suportados

- **CSV (`.csv`)**: Arquivos de texto delimitados por vírgulas, ponto e vírgulas ou tabulações. Os cabeçalhos de coluna são mapeados de forma flexível (sem distinção entre maiúsculas/minúsculas, espaços e sublinhados).
- **Excel (`.xlsx`, `.xls`)**: Planilhas do Microsoft Excel. A primeira planilha é processada usando os nomes das colunas.
- **JSON (`.json`)**: Uma lista de objetos de piloto ou um objeto contendo uma propriedade `"drivers"`.
- **Pacote ZIP (`.zip`)**: Um arquivo compactado ZIP contendo um arquivo de dados (`drivers.csv`, `drivers.xlsx` ou `drivers.json`) juntamente com arquivos de áudio (`.wav`, `.mp3`, `.ogg`) e imagens de avatar (`.png`, `.jpg`, `.jpeg`) referenciados.

### Mapeamento de Colunas e Campos

As seguintes colunas e campos JSON são reconhecidos:

| Campo | Sinônimos de Coluna Reconhecidos | Descrição | Padrão / Alternativa |
| :--- | :--- | :--- | :--- |
| **Nome** | `Name`, `Driver`, `Driver Name`, `Full Name` | Nome completo do piloto (obrigatório). | Nenhum (erro de linha se vazio) |
| **Apelido** | `Nickname`, `Nick`, `Callout`, `Display Name` | Nome abreviado ou falado para anúncios. | Usa o **Nome** se vazio. Validado contra duplicatas. |
| **Avatar** | `Avatar`, `Image`, `Avatar URL`, `Photo` | Nome relativo do arquivo (ex: `john.png`), nome do recurso ou URL. | Nenhum |
| **Áudio Padrão** | `Default Audio`, `Blank Audio`, `Audio Default` | Diretiva para slots de áudio vazios: `none` / `muted` ou `system` / `default`. | Da diretiva do arquivo ou seletor do modal |
| **Áudio de Volta** | `Lap Audio`, `Lap Sound`, `Lap`, `Lap Callout` | Som tocado ao completar uma volta padrão. | Padrão conforme modo de áudio |
| **Melhor Volta Pessoal** | `Personal Best Audio`, `PB Audio`, `Personal Best`, `PB` | Som ao registrar a melhor volta pessoal. | Padrão conforme modo de áudio |
| **Recorde da Pista** | `Track Record Audio`, `Track Record`, `Record Audio` | Som ao quebrar o recorde da pista. | Padrão conforme modo de áudio |
| **Líder da Corrida** | `Race Lead Audio`, `Race Leader`, `Leader Audio` | Som ao assumir a liderança da corrida. | Padrão conforme modo de áudio |
| **Tempo Mínimo de Volta** | `Min Lap Time Audio`, `Min Lap`, `Under Min Lap` | Som ao virar abaixo do tempo mínimo de volta. | Padrão conforme modo de áudio |
| **Volta de Drift** | `Drift Lap Audio`, `Drift Audio`, `Drift Sound` | Som durante volta de drift. | Padrão conforme modo de áudio |
| **Queima de Largada** | `False Start Audio`, `False Start`, `Penalty Audio` | Som de largada falsa ou penalidade. | Padrão conforme modo de áudio |
| **Entrada nos Boxes** | `Pit In Audio`, `Pit In`, `Pit Stop` | Som ao entrar no pit lane. | Padrão conforme modo de áudio |
| **Aviso de Combustível** | `Fuel Warning Audio`, `Fuel Warning`, `Low Fuel` | Som de aviso de pouco combustível. | Padrão conforme modo de áudio |
| **Sem Combustível** | `Fuel Out Audio`, `Fuel Out`, `Out of Fuel` | Som ao acabar o combustível do veículo. | Padrão conforme modo de áudio |

### Sintaxe de Slots de Áudio

Os valores de áudio podem usar os seguintes formatos:
- **`none`** ou **`off`** / **`mute`**: O slot fica mudo (sem áudio).
- **`tts:<texto>`** ou **`${nickname} assume a ponta`**: Anúncio Text-to-Speech (TTS). Chaves simples `{nickname}` e `${driver}` são suportadas.
- **`preset:<som>`**: Seleciona qualquer ficheiro de áudio armazenado no Gestor de Recursos — sons predefinidos ou ficheiros personalizados carregados (ex: `preset:beep`, `preset:driveby`, `preset:cheer`).
- **Nome de arquivo (ex: `cheer.wav`, `v8_rev.mp3`)**: Arquivo de mídia complementar enviado no upload ou dentro de um pacote ZIP.

### Diretivas de Arquivo para Áudio Vazio

Você pode declarar como slots vazios devem ser tratados diretamente no arquivo:
- Em CSV: `# default-audio: none` ou `# default-audio: system` nas linhas de comentário do cabeçalho.
- Em JSON: `"default_audio": "none"` no objeto raiz.
- Em Excel/CSV: Coluna `Default Audio` por linha de piloto.
- Na interface: Menu suspenso **Slots de áudio vazios** no modal de importação.

### Importação Automática de Mídia e Recursos

Ao importar pilotos com avatares ou efeitos sonoros personalizados:
1. **Arrastar e soltar múltiplo**: Arraste seu arquivo `.csv` ou `.xlsx` junto com os arquivos `.wav`, `.mp3`, `.png` ou `.jpg` complementares simultaneamente na área de upload.
2. **Pacote ZIP**: Reúna seu arquivo de dados e arquivos de mídia em um arquivo `.zip` e faça o upload.
3. **Registro automático**: O servidor processa os arquivos no Gerenciador de Recursos, calcula os hashes SHA-256 e vincula automaticamente os recursos criados aos respectivos avatares e slots de áudio.

### Resolução de Conflitos

Quando um piloto no arquivo coincidir com um nome ou apelido existente no banco de dados, a tabela de visualização interativa detecta o conflito e oferece três opções:
- **Renomear automaticamente**: Renomeia o novo piloto (ex: `Alice Walker (1)`), preservando o perfil existente intacto.
- **Substituir existente**: Atualiza o perfil existente com os novos atributos, avatares e configurações de áudio importados.
- **Ignorar**: Desconsidera a linha em conflito durante a importação.

As resoluções podem ser definidas individualmente por linha, aplicadas a todos os conflitos de uma vez ou resolvidas editando nome e apelido diretamente na tabela.

## Exportar Pilotos

O Race Coordinator AI permite exportar seus pilotos em um pacote ZIP portátil que pode ser importado em qualquer outro computador executando o Race Coordinator AI ou usado para edição em massa em planilhas.

### Seleção do Formato de Exportação

Ao clicar em **Exportar Pilotos** na barra de ferramentas, você pode escolher entre três formatos de dados:
- **CSV (`.csv`)**: Formato separado por vírgulas, ideal para aplicativos de planilha ou editores de texto.
- **Excel (`.xlsx`)**: Formato de pasta de trabalho do Microsoft Excel com cabeçalhos com estilo e linhas de dados formatadas.
- **JSON (`.json`)**: Array JSON estruturado contendo objetos completos de perfil de piloto e configuração de áudio.

### Ordenação lógica e exportação de etiquetas

- **Ordenação lógica**: Em todos os formatos de exportação (CSV, Excel e JSON), os pilotos são ordenados logicamente por nome para que as sequências numéricas sigam uma ordem natural (por exemplo, `Piloto 9` antes de `Piloto 10`).
- **Colunas dedicadas para etiquetas**: Cada etiqueta de piloto existente no sistema é exportada na sua própria coluna (`Label 1`, `Label 2`, `Label 3`, etc.), ordenada logicamente pelo nome da etiqueta. Se um piloto tiver essa etiqueta atribuída, a célula conterá o nome; caso contrário, ficará vazia.
- **Etiquetas em JSON**: Nas exportações JSON, cada piloto inclui um array `labels` com os nomes das etiquetas atribuídas, além de propriedades individuais `label1`, `label2`, etc.
- **Criação automática de etiquetas na importação**: Ao importar pilotos de qualquer formato, colunas identificadas como `Label 1..N`, `labels` (lista separada por vírgulas) ou com nomes de etiquetas existentes são reconhecidas automaticamente. Quaisquer etiquetas que ainda não existam na base de dados são criadas e associadas automaticamente ao confirmar a importação, recebendo cores aleatórias para distingui-las das etiquetas existentes e de outras novas etiquetas importadas.

### Empacotamento de Arquivos de Áudio e Mídia

- Todos os arquivos de áudio e imagens de avatar (tanto mídias personalizadas quanto sons e capacetes padrão do sistema) referenciados pelos pilotos exportados são automaticamente coletados e empacotados no arquivo ZIP junto com o arquivo de dados (`drivers.csv`, `drivers.xlsx` ou `drivers.json`). Os recursos padrão são incluídos para tornar o arquivo totalmente independente, garantindo uma importação perfeita mesmo se os recursos padrão tiverem sido excluídos ou alterados no sistema de destino.
- **Desduplicação**: Se dois ou mais pilotos compartilharem o mesmo efeito sonoro ou imagem de avatar, o arquivo será empacotado **apenas uma vez** no arquivo ZIP. Referências relativas no arquivo de dados apontam para o nome do recurso compartilhado.
- **Presets e TTS preservados**: Slots silenciados e anúncios de texto para fala (TTS) personalizados são preservados no arquivo exportado.
- **Pronto para reimportação**: O pacote ZIP resultante está imediatamente pronto para ser arrastado e solto no diálogo **Importar Pilotos** em qualquer computador.
