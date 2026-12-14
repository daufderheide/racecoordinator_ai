# Editor de Temporada

O **Editor de Temporada** permite criar, gerenciar e revisar temporadas de campeonato. Uma temporada acompanha a pontuação ao longo de várias corridas e eventos, acumula pontos para os pilotos, aplica regras de descarte e calcula classificações em tempo real.

## Visão Geral

O Editor de Temporada conta com uma interface completa para gerenciar o campeonato:

- **Seletor de Temporadas**: Localizado no cabeçalho superior ao lado do título da página, este menu suspenso lista todas as temporadas salvas e permite alternar rapidamente entre elas com os botões anterior e próximo.
- **Modo Somente Leitura**: Por padrão, o editor abre em modo somente leitura para evitar alterações acidentais nas classificações e corridas registradas.
- **Modo de Edição**: Clicar no ícone de **Editar** (lápis) na barra de ferramentas desbloqueia os campos e os controles para adicionar ou remover corridas.
- **Salvamento Automático Contínuo**: As alterações de nome, descartes e inclusão de corridas são salvas automaticamente em segundo plano.
- **Sair do Modo de Edição**: Clicar no ícone **Edição Concluída** (marca de seleção) valida a temporada, salva os dados e retorna ao modo somente leitura.

### Orientação {: #section-menu }

O Editor de Temporada funciona como o [Editor de Corridas](race-editor.md): o nome da temporada, as temporadas salvas e um menu de secções ficam na coluna da esquerda, e a temporada é mostrada em cartões à direita, no grupo **Temporada**: **Configurações**, **Classificação** e **Corridas**.

Cada cartão mostra um resumo de uma linha no cabeçalho; clique no cabeçalho para abrir ou fechar o cartão. Clique numa secção do menu para a abrir e ir até ela.

A lista **Temporadas salvas** sob o nome da temporada mostra todas as suas temporadas. Clique numa temporada para a abrir; se tiver alterações por salvar, é-lhe perguntado primeiro. Com mais de seis temporadas aparece uma caixa de filtro, e a lista recolhe-se numa linha tal como o menu de secções.

Use o botão **«** no topo da coluna da esquerda para a recolher numa barra estreita e dar toda a largura aos cartões; **»** volta a mostrá-la. Cada editor com menu de secções memoriza esta escolha.

---

## Ações da Barra de Ferramentas

A barra de ferramentas superior oferece ações fundamentais para gerenciar o campeonato:

- **Voltar**: Retorna à tela anterior ou à Configuração do Dia de Corrida.
- **Adicionar Temporada (+)**: Cria um novo modelo de temporada com configurações padrão e entra em Modo de Edição.
- **Duplicar Temporada**: Clona a temporada atual com um novo nome exclusivo.
- **Editar / Edição Concluída**: Alterna entre Modo Somente Leitura e Modo de Edição (atalho de teclado: `Cmd/Ctrl+E`).
- **Excluir Temporada**: Exclui permanentemente a temporada de campeonato selecionada após confirmação.
- **Desfazer / Refazer**: Reverte ou reaplica alterações recentes feitas durante a sessão.
- **Ajuda (?)**: Inicia o tour guiado interativo destacando cada seção do editor.

---

## Configuração da Temporada {: #season-configuration }

O nome da temporada fica no topo da coluna da esquerda; o cartão **Configurações** contém as regras de pontuação:

- **Nome da Temporada**: Um nome exclusivo para o campeonato exibido em tabelas, relatórios e no Dia de Corrida.
- **Corridas Descartadas (Drops)**: O número de piores resultados descartados do total de pontos de cada piloto.

---

## Informações da Temporada e Gestão de Corridas {: #season-info-bar }

O topo do cartão **Classificação** mostra o estado da temporada e o comando para adicionar corridas:

- **Corridas Realizadas**: Exibe o total de corridas e eventos concluídos incluídos na temporada.
- **Selo de Corridas Demo**: Indica se corridas de treino ou demonstração foram registradas no histórico da temporada.
- **Adicionar Corrida**: No Modo de Edição, clique no botão **+ Adicionar Corrida** para escolher corridas finalizadas do histórico e adicioná-las à temporada.

---

## Classificação da Temporada {: #season-standings }

O cartão **Classificação** calcula e exibe as posições do campeonato em tempo real:

- **Posição e Pódio**: Pilotos são ordenados por pontuação total; medalhas de ouro, prata e bronze destacam os três primeiros colocados.
- **Nome do Piloto**: Nome completo de cada piloto participante.
- **Pontos Líquidos**: Pontuação oficial usada para a classificação (pontos brutos menos deduções de descartes).
- **Pontos Descartados**: Soma dos pontos descartados conforme a regra de descartes.
- **Pontos Brutos**: Total de pontos acumulados em todas as corridas disputadas.
- **Corridas Realizadas**: Número de corridas em que o piloto participou.
- **Pos. ELO**: A posição do piloto com base exclusivamente nas pontuações ELO calculadas a partir das corridas incluídas nesta temporada.
- **ELO Temporada**: A pontuação ELO do piloto calculada exclusivamente a partir das corridas ranqueadas disputadas nesta temporada (a partir de `1500.0`).

---

## Detalhamento das Corridas {: #race-breakdowns }

O cartão **Corridas** lista cada corrida incluída na temporada:

- **Cartões de Corrida Expansíveis**: Clique em qualquer cartão para ver a tabela de resultados por piloto com pontos de posição e bônus.
- **Remover Corridas**: No Modo de Edição, clique no ícone da lixeira (<span class="material-icons">delete</span>) para remover uma corrida da temporada.

---

## Importação de pacotes de corrida entre computadores (`.rcpack`) {: #race-package-ingestion }

Para consolidar resultados de corridas realizadas em outros computadores na sua temporada de campeonato:

- **Exportar corridas concluídas**: No computador de origem, abra o **Histórico de corridas** (**Início → Histórico de corridas** na Configuração do Dia de Corrida, ou **Arquivo → Histórico de corridas** na tela da corrida), escolha a corrida concluída e a sua execução, e clique em **Exportar pacote** (<span class="material-icons">file_download</span>) no cartão **Partilhar**. Isso cria um arquivo `.rcpack` contendo histórico, configuração de corrida, tempos de volta, pontos de temporada calculados e perfis de pilotos.
- **Importação direta na temporada**: No computador de destino, abra o Editor de temporadas, entre no Modo de Edição e clique em **+ Adicionar corrida**. Na janela, clique em **Importar pacote de corrida...** (<span class="material-icons">file_upload</span>) e selecione o arquivo `.rcpack`.
- **Configuração de corrida e resolução de pilotos**: Um diálogo interativo associa os pilotos e soluciona conflitos de configuração de corrida (**Renomear automaticamente**, **Substituir** ou **Usar existente**).
- **Integração automática**: A configuração de corrida, os resultados e pontos são gravados no banco de dados local e inseridos na temporada, recalculando a classificação, descartes e desempates em tempo real.

