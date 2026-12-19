# Configuração do Dia de Corrida

A tela de **Configuração do Dia de Corrida** é o ponto de partida de todas as provas no Race Coordinator AI. A partir dela, você configura os pilotos participantes, seleciona formatos de corrida e temporadas, verifica as rotações de baterias e inicia corridas oficiais ou de demonstração.

## Visão Geral {: #overview }

A tela é organizada em dois espaços principais:

- **Painel de Pilotos (Esquerda)**: Dividido em **Pilotos Disponíveis** (todos os pilotos disponíveis para correr) e **Pilotos na Corrida** (os participantes ativos e sua ordem de largada).
- **Configuração e Controles (Direita)**: Cartões de Início Rápido para corridas recentes, seletores de corrida e temporada, resumos de configuração em tempo real e botões de largada.
- **Barra de Menus Superior**: Cinco menus (Início, Preparação da corrida, Personalização, Configurações e Ajuda) dão acesso rápido às corridas salvas, a todos os editores e às configurações do aplicativo.

## Pilotos Disponíveis {: #available-drivers }

A seção **Pilotos Disponíveis** lista todos os pilotos e equipes elegíveis no seu banco de dados:

- **Adicionar Pilotos**: Arraste e solte um piloto para a lista da corrida ou dê um clique duplo para adicioná-lo ao final da lista.
- **Busca & Filtros**: Filtre em tempo real por nome ou apelido. Navegue com as setas e pressione Enter para adicionar.
- **Filtros por Etiquetas**: Filtre participantes através de etiquetas coloridas.
- **Gerenciamento de Pilotos e Equipes**: Clique nos botões **Equipes** ou **Pilotos** para abrir os gerenciadores correspondentes. Você também pode usar **Cmd/Ctrl+Clique** em qualquer piloto ou equipe (ou pressionar **Cmd/Ctrl+E** com um item selecionado) para abri-lo diretamente no modo de edição.
- **Validação de Escalação**: Pilotos selecionados não podem ser adicionados duas vezes. Se uma equipe participa, seus membros individuais são ocultados da lista de disponíveis.

## Pilotos na Corrida {: #racing-drivers }

A seção **Pilotos na Corrida** reúne os competidores da prova atual:

- **Ordem de Largada (Seeding)**: A ordem nesta lista define as posições de largada nas baterias. Arraste os pilotos para ajustar as posições.
- **Remover Pilotos**: Dê um clique duplo em um piloto ou arraste-o para fora da lista para removê-lo da corrida.
- **Barra de Ações**:
    - **Ver Lista Completa**: Abre a listagem com todos os pilotos e equipes.
    - **Adicionar Todos (+)**: Adiciona todos os pilotos disponíveis com um clique.
    - **Remover Todos (-)**: Limpa toda a lista da corrida.
    - **Embaralhar (Shuffle)**: Sorteia aleatoriamente as posições de largada.
    - **Ordenar por classificação**: ordena os pilotos pela pontuação ELO, a mais alta primeiro, para que o piloto mais bem classificado largue primeiro. Pilotos e equipes sem pontuação ficam por último, na ordem atual. Só contam corridas reais, nunca corridas de demonstração. O botão fica desativado enquanto não houver pontuações e pelo menos dois participantes.
- **Buscar Pilotos na Corrida**: Pesquise na lista de participantes, pressione **Enter** para removê-los ou use **Cmd/Ctrl+Clique** (ou **Cmd/Ctrl+E** no item selecionado) para editá-los diretamente.
- **Slotcars**: quando a [base de dados de slotcars](car-editor.md) tem carros, cada participante mostra um ícone de carro: clique nele para escolher o carro com que corre (uma equipe pode ter um carro, ou um por piloto). A escolha é lembrada para a próxima vez. Com **Os carros ficam na sua pista** ligado, você escolhe um carro por pista. Veja [Carros slot numa corrida](car-editor.md#car-in-race) e [Os carros ficam na sua pista](car-editor.md#cars-in-lanes).

## Seleção de Corrida e Temporada {: #race-and-season-selection }

Permite escolher o formato da prova a ser disputada:

- **Seletor de Corrida**: Escolha entre corridas individuais ou eventos de várias etapas. Clique para abrir a lista e comece a digitar imediatamente para filtrar corridas e eventos pelo nome, use as setas Cima/Baixo e Enter para selecionar, ou pressione Esc para fechar. Cada formato define regras de rotação, pontuação e condições de término.
- **Seletor de Temporada**: Associe a corrida a um campeonato ou escolha **Nenhuma** para corrida avulsa.
- **Resumo de Configurações e Classificação**: Mostra detalhes (regras, combustível, modo mãos livres, pista, tema) ou a classificação atual da temporada.
- **Classificação ELO**: sem temporada selecionada, o cartão mostra a [classificação ELO](elo-rankings.md) de todas as corridas reais: posição, pontuação, corridas e vitórias, com **PROV** junto a uma pontuação provisória. As corridas de demonstração nunca contam. O botão de bússola abre o ELO Explorer.
- **Projeções**: nos layouts Passos, Grelha e Cartões, mude para o separador **Projeções** para pré-visualizar as previsões pré-corrida de Monte Carlo (posição projetada, probabilidade de vitória, probabilidade de pódio e voltas ou tempo esperados) para a corrida e grelha selecionadas com base no ritmo histórico em pista. Quando ainda não existe histórico real na pista, as projeções utilizam automaticamente corridas demo concluídas (assinaladas com o emblema **DEMO**), podendo alternar entre dados reais e demo sempre que ambos estiverem disponíveis.
- **Editar Corrida Selecionada**: Clique no ícone de lápis para ajustar parâmetros no Editor de Corrida.

## Corridas de Início Rápido {: #quick-start-races }

Acima do seletor de corridas, dois cartões de **Início Rápido** mostram as configurações utilizadas mais recentemente para seleção imediata.

## Iniciar uma Corrida {: #starting-a-race }

Quando a escalação e a configuração estiverem prontas, use os botões no canto inferior direito:

- **Iniciar Corrida**: Começa a prova oficial com o hardware de sensores ativo (ex: Arduino, Phidget, Trakmate).
- **Corrida Demo**: Simula uma corrida sem sensores físicos para testar telas e áudio.
- **Retornar / Encerrar Corrida**: Durante uma corrida ativa, retorne à transmissão ou encerre a prova.

## Barra de Menus {: #menu-bar }

A barra de menus superior agrupa tudo pelo que você quer fazer. A tela de corrida usa os mesmos nomes, então o que você aprende aqui também vale lá.

- **Início**: Retomar uma corrida salva, abrir o Histórico de corridas ou o Explorador ELO, ou sair do aplicativo.
- **Preparação da corrida**: Tudo o que faz parte de uma corrida: Pilotos, Equipas, Carros slot, Pistas, Formatos de corrida, Eventos e Temporadas, além de Configurar corrida demo.
- **Personalização**: A aparência do Race Coordinator: o Editor de layouts, o Editor de temas, Personalizar UI e a biblioteca de Ativos.
- **Configurações**: Idioma, Servidor, Bancos de dados, atualizações de software, Exportar configurações e Importar configurações (um backup das suas configurações em JSON), e os Níveis de log do cliente e do servidor.
- **Ajuda**: Abrir a Central de ajuda ou a janela Sobre.
