# Configuração do Dia de Corrida

A tela **Configuração do Dia de Corrida** é o ponto de partida de todas as provas no Race Coordinator AI. Nela você monta o grid de pilotos, escolhe corridas individuais ou eventos multi-etapas e temporadas, carrega ou recupera corridas salvas, gerencia atualizações ou conexão com o servidor e inicia provas oficiais ou demo.

## Visão Geral {: #overview }

A tela é organizada em três regiões:

- **Painel de Pilotos (Esquerda)**: Dividido em **Pilotos Disponíveis** (todo o banco pronto para correr) e **Pilotos na Corrida** (participantes ativos na ordem de largada).
- **Configuração e Controles (Direita)**: Traz dois cartões de **Início Rápido**, seletores pesquisáveis de **Corrida/Evento** e **Temporada**, resumos em tempo real de regras, cronograma de evento, tabela de temporada ou ELO, além dos botões **Iniciar Corrida**, **Corrida Demo**, **Duplicar para executar** e **Retornar / Encerrar**.
- **Barra de Menus e Título**: Menus **Arquivo**, **Gerenciar**, **Opções**, **Ajuda**, e botões superiores para **Tour guiado**, **Assistente IA**, **Central de Ajuda** e **Relatar problema**.

## Pilotos Disponíveis {: #available-drivers }

- **Adicionar Pilotos**: Arraste um piloto ou equipe para **Pilotos na Corrida**, ou dê duplo clique para adicioná-lo ao fim da lista.
- **Busca e Atalhos de Teclado**: Filtre em tempo real por nome ou apelido. Use **Cima/Baixo** para navegar, **Enter** para adicionar o destacado, **Shift+Enter** (ou **Ctrl+Enter**) para adicionar **todos** os filtrados, ou **Esc** para limpar a busca.
- **Filtros por Etiqueta**: Filtre por etiquetas coloridas em seleção múltipla. Com mais de uma selecionada, clique em **Todas / Qualquer** para alternar a regra (ou limpe o filtro).
- **Gerenciamento de Pilotos e Equipes**: Os botões **Equipes** e **Pilotos** exibem os totais no banco e abrem os gerenciadores. Use **Cmd/Ctrl+Clique** (ou **Cmd/Ctrl+E** no item selecionado) para editar direto.
- **Validação de Escalação**: Pilotos não podem ser duplicados. Ao adicionar uma **equipe**, seus integrantes ficam ocultos em disponíveis (e vice-versa).

## Pilotos na Corrida {: #racing-drivers }

- **Ordem de Largada (Seeding)**: A ordem de cima para baixo define o grid nas baterias. Arraste para reordenar.
- **Remover Pilotos**: Dê duplo clique no participante ou arraste-o de volta para **Pilotos Disponíveis**.
- **Barra de Ações**:
    - **Ver Lista Completa (`visibility`)**: Exibe um resumo completo do grid selecionado.
    - **Adicionar Todos (`+`)**: Move todos os pilotos/equipes elegíveis disponíveis para a corrida.
    - **Remover Todos (`-`)**: Limpa a escalação atual.
    - **Embaralhar (`shuffle`)**: Sorteia a ordem de largada.
    - **Ordenar por Classificação (`leaderboard`)**: Ordena pelo **ranking ELO** (maior primeiro; sem pontuação ao final). Só contam corridas reais, nunca demo; ativo com pelo menos dois competidores avaliados.
- **Busca e Etiquetas na Corrida**: Filtre participantes em tempo real por nome ou etiquetas (**Todas / Qualquer**). **Enter** remove o item ativo, **Shift+Enter** remove todos os filtrados, **Esc** limpa, e **Cmd/Ctrl+Clique** / **Cmd/Ctrl+E** edita.
- **Slotcars e Carros por Fenda**: Se a [base de dados de slotcars](car-editor.md) tiver carros, cada participante mostra o ícone de carro (`directions_car`) para escolher o veículo (ou um por membro da equipe). Com **Os carros ficam na sua pista** ativado, uma barra inferior permite escolher um carro por fenda. Veja [Carros slot numa corrida](car-editor.md#car-in-race) e [Os carros ficam na sua pista](car-editor.md#cars-in-lanes).

## Seleção de Corrida e Temporada {: #race-and-season-selection }

- **Seletor de Corrida e Evento**: Menu pesquisável com corridas únicas e **Eventos** de várias etapas. Digite para filtrar por nome, navegue com **Cima/Baixo** + **Enter**, ou feche com **Esc**.
- **Resumo de Eventos**: Mostra o tempo de **Auto-Advance** e a tabela de provas (**#**, **Nome**, **Método**, **Valor**, **Máx. Pilotos** / **Ilimitado**), além de aviso caso seu grid exceda algum limite.
- **Resumo da Corrida e Edição**: Exibe **Classificação da Bateria**, **Classificação Geral**, **Método**, **Valor**, **Rotação**, **Combustível**, **Mãos Livres**, **Aquecimento**, **Layout** e **Pista**. O lápis (`edit`) abre o Editor de Corridas.
- **Selos de Compatibilidade e Duplicar para Executar**:
    - Os selos **Somente Leitura (`lock`)** ou **Configurações Ignoradas (`warning_amber`)** indicam restrições na pista ou banco atual.
    - Quando a corrida não pode ser iniciada diretamente, **Duplicar para executar (`content_copy`)** cria uma cópia editável compatível.
- **Temporada e ELO**: Vincule uma **Temporada** (com tabela ao vivo e botão Editar) ou selecione **Nenhuma** para ver a [classificação ELO](elo-rankings.md) real (`PROV` = provisório) e abrir o **ELO Explorer**.

## Corridas de Início Rápido {: #quick-start-races }

Acima do seletor de corridas, dois cartões de **Início Rápido** exibem as duas configurações rodadas por último para seleção imediata.

## Iniciar uma Corrida {: #starting-a-race }

- **Iniciar Corrida**: Começa a prova oficial com o hardware ativo (Arduino, Trackmate, Phidget ou DS).
- **Corrida Demo**: Simula uma prova sem sensores físicos (configure em **Opções → Configuração Demo**).
- **Retornar / Encerrar Corrida**: Se já houver corrida em andamento no servidor, substituem Iniciar e Demo (com confirmação ao encerrar).

## Corridas Salvas, Salvamento Automático e Histórico {: #saved-races }

- **Recuperação Automática**: Após encerramento inesperado com corrida ativa, a tela pergunta ao iniciar se deseja retomar o **auto-salvamento** (removido ao concluir normalmente).
- **Carregar Corrida (`Arquivo → Carregar Corrida`)**: Lista arquivos salvos com selos **Demo** e **Corrompido**; permite **Renomear** (`edit`), **Excluir** (`delete`) e **Carregar**.
- **Histórico de Corridas (`Arquivo → Histórico`)**: Exibe resultados salvos de corridas finalizadas.
- **Exportar / Importar Ajustes (`Arquivo`)**: Salva ou restaura preferências do cliente em `racecoordinator_settings.json`.

## Atualizações, Servidor e Acesso {: #updates-and-connection }

- **Tela Inicial e Perda de Conexão**: Exibe versões cliente/servidor, endereço e botão **Servidor** ao conectar ou perder conexão.
- **Servidor e Senha do Diretor (`Opções → Servidor`)**: Altere IP/Porta ou informe a **Senha do Diretor** para liberar edição e controle quando a autenticação estiver ativa.
- **Atualizações e Canais (`Opções → Verificar Atualizações`)**: Alterne entre **Alpha**, **Beta** e **Oficial** ou verifique manualmente. O banner permite **Instalar agora**, **Mais tarde**, **Pular versão**, progresso com **Tentar novamente/Cancelar** e confirmação de downgrade.

## Barra de Menus {: #menu-bar }

- **Arquivo**: **Carregar Corrida**, **Histórico**, **ELO Explorer**, **Exportar/Importar Ajustes**, **Sair** (`Cmd+Q` / `Alt+F4`).
- **Gerenciar**: Gerenciadores de **Pilotos**, **Equipes**, **Slotcars** (Prévia), **Corridas**, **Eventos**, **Temporadas**, **Pistas** (avisa se houver corrida ativa), **Layouts**, **Recursos**, **Bancos de Dados**.
- **Opções**: **Interface Personalizada**, **Servidor**, **Idioma** (`en`, `de`, `es`, `fr`, `it`, `nl`, `pt`), **Atualizações / Canal**, **Configuração Demo**.
- **Ajuda**: **Níveis de Log** (**Cliente**: `DEBUG`/`INFO`/`WARN`/`ERROR`; **Servidor**: `TRACE`/`DEBUG`/`INFO`/`WARN`/`ERROR`), **Assistente IA**, **Central de Ajuda**, **Relatar Problema**, **Sobre**.
