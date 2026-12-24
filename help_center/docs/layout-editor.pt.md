# Editor de Layouts

O **Editor de Layouts** fornece uma interface de tela cheia dedicada para personalizar, organizar e projetar layouts visuais de tela para o Race Coordinator 2. Ele compartilha a mesma barra de ferramentas unificada, seleção de objetos, proteção somente leitura e ciclo de vida do modo de edição usados nos editores de Pilotos, Pistas e Corridas.

---

## Visão Geral e Navegação

O Editor de Layouts pode ser acessado de vários locais no aplicativo:

- **Barra de Ferramentas de Configuração do Dia de Corrida**: Selecione **Personalização > Editor de layouts** (`/layout-editor` ou `/layout-manager`).
- **Menu Personalização do Dia de Corrida**: Selecione **Personalização > Editor de layouts** (`/layout-editor`). A navegação durante uma corrida ativa preserva a conexão e o estado da corrida.
- **Editor de UI**: Clique em **Abrir Editor de Layouts** na seção de Layouts de UI no Editor de UI (`/ui-editor`).

### Ciclo de Vida do Modo Somente Leitura e Edição

- **Modo Somente Leitura (Padrão)**: Propriedades do layout, widgets da tela, dimensões e campos do inspetor são protegidos contra alterações acidentais.
- **Modo de Edição**: Clicar no ícone de lápis (**Editar**) na barra de ferramentas desbloqueia a tela de layout, controles de zoom, reposicionamento/redimensionamento de widgets e edição no inspetor.
- **Salvamento Automático e Validação**: Ao sair do modo de edição, as alterações são validadas (por exemplo, garantindo um nome de layout exclusivo e não vazio) e salvas. Configurações inválidas exibem um alerta e mantêm o editor no Modo de Edição.
- **Descartar Alterações**: Sair ou navegar para outra tela com edições não salvas exibe o modal padrão de confirmação de descarte, prevenindo perda de dados.
- **Desfazer / Refazer**: Totalmente integrado com os atalhos de teclado padrão (<kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Cmd</kbd>+<kbd>Z</kbd> e <kbd>Ctrl</kbd>+<kbd>Y</kbd> / <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd>).

Todas as janelas secundárias integradas (**Resultados da Manga**, **Resultados da Corrida**, **Resultados da Temporada**, **Resultados de Previsão**, **Classificação ELO** e **Resultados do Piloto**) são esquemas editáveis compostos por widgets elementares (grelhas, gráficos de linhas/barras, seletor de manga, filtros ELO, faixas de estado, rótulos e botões de ação). Configure as entradas do menu Exibir e os respetivos layouts personalizados diretamente no widget **Barra de Menus**.

---

## Ações da Barra de Ferramentas

A barra de ferramentas superior oferece ações de gerenciamento padronizadas:

- **Seletor de Layout**: Menu suspenso para selecionar qualquer layout do sistema ou personalizado, ordenado naturalmente com nomes padrão traduzidos (*IU Padrão Dia de Corrida*, *IU Padrão Treino*, *IU Padrão Posto do Piloto*).
- **Editar / Concluir Edição**: Alterna entre o Modo Somente Leitura e o Modo de Edição.
- **Biblioteca de Widgets (<span class="material-icons">widgets</span>)**: Alterna a visibilidade da caixa de ferramentas flutuante.
- **Configuração de Widgets (<span class="material-icons">tune</span>)**: Alterna a visibilidade do painel lateral Configuração de Widgets.
- **Pré-visualização da Contagem Regressiva (<span class="material-icons">visibility</span>)**: Alterna uma prévia ao vivo das luzes de largada na tela sem iniciar uma corrida real.
- **Adicionar Layout (<span class="material-icons">add</span>)**: Abre uma caixa de diálogo de seleção de modelo que permite criar um novo layout a partir de qualquer layout padrão do Race Coordinator 2 (*Dia de Corrida (RC2)*, *Treino (RC2)*, *Combustível (RC2)*, *Posto de Piloto (RC2)*) ou começar com um layout totalmente vazio.
- **Copiar Layout (<span class="material-icons">content_copy</span>)**: Duplica o layout atualmente selecionado com um nome exclusivo (por exemplo, *Nome do Layout (Cópia)*).
- **Excluir Layout (<span class="material-icons">delete</span>)**: Exclui o layout personalizado atual após confirmação. Layouts padrão do sistema são protegidos e não podem ser excluídos.
- **Tour Guiado (<span class="material-icons">help_outline</span>)**: Inicia um tour guiado interativo destacando o seletor de layout, ações do cabeçalho, a tela, a biblioteca de widgets e o inspetor de widgets.

---

## Controles de Tela e Resolução {: #layout-controls }

Localizados na barra de controles abaixo da barra de ferramentas:

### Predefinições de Proporção e Resolução
Selecione uma predefinição de proporção de tela (**16:9**, **16:10**, **4:3**, **21:9**, **Personalizado** ou **Altura Dinâmica (1920px rolável)**) para configurar automaticamente as dimensões base da tela (por exemplo, 1920×1080, 1920×1200, 1440×1080). Ao escolher **Altura Dinâmica**, a largura base permanece em 1920 px, a escala muda para **Ajustar à Largura** e a altura da página ajusta-se automaticamente a todos os widgets e secções expansíveis.

### Modos de Dimensionamento
- **Ajuste Automático (Escala Uniforme)**: Preserva a proporção dos widgets enquanto se ajusta à tela de destino.
- **Esticar para Ajustar**: Estica os widgets de forma independente em largura e altura.
- **Fixo / Mapeamento 1:1 Pixel**: Mantém as dimensões exatas de coordenadas sem escala.
- **Ajustar à Largura (Tela Deslizável)**: Dimensiona a largura proporcionalmente à janela e permite rolagem vertical para páginas completas de análises e resultados.

### Controles de Zoom
- Ajuste o zoom suavemente de **25%** a **400%** usando os botões **-** e **+** ou digitando uma porcentagem diretamente.
- Clique em **Redefinir Zoom** para restaurar para 100%.
- As configurações de zoom são salvas localmente no navegador para cada layout.

### Biblioteca de widgets e controles de configuração {: #widget-panels }

No widget **Lista de baterias**, abra **Conteúdo** e escolha **Tabela** em **Disposição** para mostrar uma linha por bateria. Pode mostrar o estado, os grupos e as atribuições de faixa. As atribuições usam os nomes atuais dos pilotos e das equipas. As cores das faixas podem ser desativadas separadamente. Escolha **Cartões** para usar os cartões e os resumos das baterias. Ative **Detalhes expansíveis da manga** e selecione um número para ver a distribuição por pistas, a cronometragem em direto ou os resultados.

Para montar um painel de recordes, adicione rótulos e escolha um detentor ou valor em **Fonte do conteúdo**. As fontes disponíveis são a melhor volta de sempre, a melhor pontuação de sempre, a melhor volta da corrida atual e a melhor volta da bateria atual. Os números aceitam de zero a três casas decimais. Quando faltarem dados, escolha traços, um campo vazio ou um texto próprio. Use etiquetas de texto para os títulos e posicione cada widget na área de trabalho.

Para posicionar o relógio separadamente, escolha **Cronómetro de corrida** em **Fonte do conteúdo**. O rótulo segue o cronómetro integrado, incluindo as contagens decrescentes automáticas. O editor mostra um tempo de exemplo para facilitar o posicionamento. Adicione um rótulo de texto separado para o título.

Localizados na barra de ferramentas principal à esquerda do ícone de pré-visualização da contagem regressiva:
- **Biblioteca de widgets (<span class="material-icons">widgets</span>)**: Alterna a visibilidade da caixa de ferramentas flutuante. Um clique também a restaura se estiver minimizada ou fora da tela visível.
- **Configuração de Widgets (<span class="material-icons">tune</span>)**: Alterna a visibilidade do painel lateral Configuração de Widgets. Quando oculto, a tela pode se estender por toda a largura da página se a proporção da tela permitir (assim como no modo somente leitura).
- **Painel escuro / amarelo (<span class="material-icons">dark_mode</span> / <span class="material-icons">light_mode</span>)**: Localizado no cabeçalho da caixa de ferramentas para alternar a Biblioteca de widgets entre o tema amarelo clássico e o modo escuro (salvo no seu navegador).
- **Redefinir posição (<span class="material-icons">restart_alt</span>)**: Localizado no cabeçalho da caixa de ferramentas para retorná-la instantaneamente à origem padrão `(0, 0)` no canto superior esquerdo.
- **Minimizar (<span class="material-icons">keyboard_arrow_up</span> / <span class="material-icons">keyboard_arrow_down</span>)**: Recolhe a caixa de ferramentas para uma barra de título compacta para liberar espaço na tela.

---

## Tela de Widgets e Inspetor {: #canvas-and-widgets }

A tela serve como uma prévia autêntica em tempo real do seu layout, exatamente como pilotos e espectadores o verão durante uma corrida. No **Modo de Edição**, você pode adicionar, remover, reposicionar, redimensionar e configurar os widgets que compõem o layout.

### Interações na Tela
- **Posicionamento e Seleção**: Clique em qualquer widget diretamente na tela ou selecione-o no menu suspenso **Selecionar Widget** na barra de ferramentas superior.
- **Reposicionamento e Dimensionamento**: Arraste os widgets livremente dentro dos limites da tela. Use o painel Inspetor de Configuração para inserir valores numéricos exatos de **X**, **Y**, **Largura** e **Altura**.
- **Deslocamento pelo Teclado**:
  - <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd>: Move o widget selecionado em 1px.
  - <kbd>Shift</kbd> + <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd>: Move o widget selecionado em 10px.
  - <kbd>Delete</kbd> ou <kbd>Backspace</kbd>: Remove o widget selecionado.
- **Replicar Pistas**: Replica um cartão de coluna de pista selecionado em todas as pistas ativas, posições da bateria, classificação geral ou cabeças de chave de pilotos.
- **Detecção e Correção de Colunas Sobrepostas**: O editor detecta automaticamente colunas duplicadas ou sobrepostas em grades de pistas. Um banner de alerta oferece **Correção Rápida** em um clique ou **Revisar Problemas** em uma caixa de diálogo interativa.

### Widgets Disponíveis e Opções de Configuração

O Race Coordinator 2 inclui uma coleção abrangente de widgets integrados:

1. **Classificação / Grade (Leaderboard)**:
   - **Objetivo**: Exibe uma tabela de classificação ao vivo de pilotos, posições, voltas, métricas telemétricas e intervalos.
   - **Opções de Configuração**: Fonte de dados (**Dados da Bateria** vs. **Dados Gerais da Corrida**), **Expandir para corresponder ao número de pistas** (para grades de Dados da Bateria, adapta automaticamente a grade durante a corrida ao número de pistas do circuito para que o mesmo layout funcione com 2, 4, 6 ou mais pistas), ordem e visibilidade de colunas personalizadas, altura das linhas, regras de ordenação, paginação automática e tipografia.
2. **Coluna de Pista (Cartões Modulares)**:
   - **Objetivo**: Renderiza dados telemétricos de uma única pista, posição final, classificação geral ou (quando usado de forma independente para **Chamadas de Pista da Bateria** ou **Interrupções Gerais**) o total de pausas e chamadas de pista da bateria ou corrida.
   - **Opções de Configuração**: Vinculação de destino (**Pista 1–8**, **Posição da Bateria**, **Classificação Geral** ou **Cabeça de Chave do Piloto**; omitida quando o **Escopo** está em **Total** nos widgets independentes de chamadas de pista), até 8 **Slots Internos** perimetrais (para avatares, métricas secundárias ou emblemas), barra de título, cores de texto/fundo, bordas, alinhamento de texto e dimensionamento de fontes.
3. **Cronômetro e Tempo Total**:
   - **Objetivo**: Exibe o tempo restante da bateria, tempo decorrido ou a duração total do evento.
   - **Opções de Configuração**: Predefinições de exibição (**Dinâmico**, **Minutos e Segundos**, **Relógio Completo**, **Segundos Totais**), limites de precisão para frações de segundo, pré-visualização de formato, configurações de **Texto de estado** (chave geral **Mostrar texto de estado**, formatação em **Maiúsculas** e controles individuais de **Mostrar**, texto personalizado, posição **Acima** / **Abaixo**, **Brilho externo** [cor, tamanho, intensidade] e **Pulso** [ciclo, opacidade mín., escala] para **Início automático**, **Avanço automático**, **Aquecimento**, **Resfriamento** e **Permitir terminar**) e controles individuais de tipografia e tamanho da fonte na pasta **Texto**.
4. **Widget de Contagem Regressiva (Luzes de Largada)**:
   - **Objetivo**: Sequência visual de luzes de largada com áudio sincronizado.
   - **Opções de Configuração**: Quantidade de lâmpadas (1 a 10), orientação horizontal ou vertical, animação de fade-in, desfoque de fundo e efeitos de brilho da lâmpada.
5. **Botões de Ação**:
   - **Objetivo**: Botões interativos de toque e clique para controle da corrida.
   - **Opções de Configuração**: Ações acionadas (**Iniciar/Pausar**, **Bandeira Amarela / Chamada de Pista**, **Chamada de Áudio**, **Redefinir**, **Alternar Layout**), texto personalizado do botão, ícones vetoriais Material Icons e estilos de cor.
6. **Widget de Recordes**:
   - **Objetivo**: Exibe recordes da pista e da sessão (volta mais rápida histórica, volta mais rápida na pista, recorde de voltas totais) e conquistas dos pilotos.
   - **Opções de Configuração**: Tipos de métricas de recorde, formatação de títulos, tipografia e estilo de fundo.
7. **Widget de Imagem**:
   - **Objetivo**: Renderiza mapas de circuitos, banners de patrocinadores, logotipos de clubes e recursos gráficos.
   - **Opções de Configuração**: URL ou caminho da imagem do gerenciador de mídia, modo de escala (**Ajustar**, **Preencher**, **Esticar**), opacidade e raio da borda.
8. **Widgets de Texto Informativo (Info da Bateria, Nome da Corrida, Evento, Temporada, Pista)**:
   - **Objetivo**: Exibe metadados dinâmicos da corrida (Nome da Corrida, Bateria Atual, Nome da Pista, Evento e Temporada).
   - **Opções de Configuração**: **Info da Bateria** e **Nome da Corrida** permitem exibir/ocultar (**Mostrar rótulo**) e personalizar (**Texto do rótulo**) o rótulo em **Conteúdo**, além de fonte, tamanho, estilo, alinhamento e cores.
9. **Widget de Barra de Menus**:
   - **Objetivo**: Barra de menus superior do dia de corrida: **Início** (voltar à preparação, salvar, exportar, histórico), **Controle da corrida** (controles da bateria, energia da pista, correções), **Exibir** (janelas secundárias), **Personalização** (editores), **Configurações** (idioma) e **Ajuda**. Um selo à direita mostra quem está conectado (Espectador, Diretor de Prova ou Admin); clique nele para entrar ou sair.
   - **Opções de Configuração**: Alternar a visibilidade de **Início**, **Controle da corrida**, **Exibir**, **Personalização** e **Configurações** em **Conteúdo** (todos ativados por padrão; **Ajuda** é sempre exibida e não pode ser removida), além de tipografia do texto do menu, cores, fundo, borda (incluindo **Brilho da borda**) e opções de layout.
10. **Próximas Baterias (Próxima Bateria e On Deck)**:
    - **Objetivo**: Informa os pilotos sobre a escalação da próxima bateria e as rotações de pistas.
    - **Opções de Configuração**: **Próxima Bateria** permite exibir/ocultar (**Mostrar título**) e personalizar (**Texto do título**) o cabeçalho em **Conteúdo**, além de brilho do título, sombreamento das linhas, contraste de linhas alternadas e tipografia. Tanto **Próxima Bateria** quanto **On Deck** oferecem **Espaçamento de linhas** configurável em **Layout** (**Auto**, **Compacto** ou **Personalizado** com **Intervalo entre linhas** e **Preenchimento da linha** em pixels).
11. **Widgets Personalizados**:
    - **Objetivo**: Carrega dinamicamente componentes web externos e medidores telemétricos de sua pasta de widgets personalizados.
    - **Opções de Configuração**: Campos de propriedades personalizadas (cores, limites, seletores, rótulos de texto) definidos no manifesto do widget.
12. **Widget Indicador de Drift**:
    - **Objetivo**: Exibe um indicador quando um piloto registra uma volta de drift durante a bateria. Quando presente no layout (como widget independente, coluna de tabela ou slot de inserção/inset), substitui automaticamente o distintivo padrão "DRIFT" exibido sob o tempo da volta.
    - **Opções de Configuração**: Modo de exibição (**Texto estático** com texto personalizável, tipografia e cor do texto, ou **Imagem de recurso** selecionada de sua biblioteca de imagens), vinculação de pista, cor de fundo (com herança opcional da cor da pista), bordas e posicionamento em inserções (insets).
13. **Widget Indicador de Volta Mínima**:
    - **Objetivo**: Exibe um indicador quando um piloto aciona um evento de tempo mínimo de volta durante a bateria, permanecendo visível até concluir a próxima volta válida. Suporta widgets independentes, colunas de tabela e inserções (insets).
    - **Opções de Configuração**: Modo de exibição (**Texto estático** com texto personalizável, tipografia e cor do texto, ou **Imagem de recurso** selecionada de sua biblioteca de imagens), vinculação de pista, cor de fundo (com herança opcional da cor da pista), bordas e posicionamento em inserções (insets).
14. **Widget Indicador de Falsa Partida**:
    - **Objetivo**: Exibe um indicador quando um piloto comete uma queima de largada, permanecendo visível até concluir a próxima volta válida ou iniciar uma nova bateria. Suporta widgets independentes, colunas de tabela e inserções (insets).
    - **Opções de Configuração**: Modo de exibição (**Texto estático** com texto personalizável, tipografia e cor do texto, ou **Imagem de recurso** selecionada de sua biblioteca de imagens), vinculação de pista, cor de fundo (com herança opcional da cor da pista), bordas e posicionamento em inserções (insets).
15. **Widget Relógio (Clock)**:
    - **Objetivo**: Exibe a hora local do PC (ou qualquer fuso horário IANA) nos modos digital, analógico ou combinado.
    - **Opções de Configuração**: Estilo (**Digital**, **Analógico** ou **Ambos** empilhado, lado a lado ou dentro do mostrador), formato de 12/24 horas ou automático, segundos, zero à esquerda, AM/PM, separador piscante ou personalizado, dígitos de largura fixa, brilho digital, exibição opcional de data (acima, abaixo ou na mesma linha com formatos prontos ou padrão personalizado), rótulo de fuso horário, estilos de mostrador (*Clássico*, *Moderno*, *Ferroviário suíço*, *Cronógrafo de automobilismo*, *Retrô vintage*), formato do mostrador, números, marcações, estilos de ponteiros, movimento de pulso ou varredura contínua, e tipografia e cores independentes para cada elemento.

16. **Gráficos, Análises e Widgets Elementares de Janela**:
    - **Gráfico de Linhas (`race-line-graph`)**, **Gráfico de Barras por Volta (`lap-bar-chart`)**, **Histórico ELO (`elo-history-graph`)**, **Recordes da Pista (`track-records`)**, **Detalhes de Pista da Manga (`heat-expanders`)**, **Resultados do Piloto (`driver-profile`, `driver-stats`, `driver-overall-standing`, `driver-heat-participations`)**, **Seletor de Manga (`heat-selector`)**, **Barra de Filtros ELO (`elo-filter-bar`)**, **Faixa de Estado (`status-banner`)**, **Detalhes da Temporada (`season-race-breakdown`)**, **Confrontos ELO (`elo-matchups`)**, **Tabela ELO (`elo-table`)** e **Tabela de Previsões (`prediction-table`)** (incluindo recordes globais e por pista).
    - As grelhas suportam **Nome do Carro (`car.name`)**, **Origem da Manga**, **Ação ao Clicar** (*Abrir Resultados do Piloto*) e **Expandir com o conteúdo (empurrar página)** em grelhas verticais e tabelas de resultados (ativo nas páginas de Resultados, Temporada, Previsões e ELO para manter uma única barra de rolagem); a **Barra de Menus** permite editar os **Itens do menu Exibir**.

17. **Widget Indicador de Última Volta (Dados de Bateria & Gerais)**:
    - **Objetivo**: Exibe uma seta direcional verde ou vermelha comparando o tempo da última volta de um piloto com uma métrica configurável (média pessoal, mediana, volta anterior, melhor volta pessoal, tempos do líder da bateria ou geral, recordes de pista/raia ou um tempo alvo personalizado). Disponível em **Dados da Bateria** (`lastLapTimeIndicator`) e **Dados Gerais da Corrida** (`overallLastLapTimeIndicator`), com suporte a cartões independentes, colunas de grade, `lane-view` e inserções (insets).
    - **Opções de Configuração**: **Métrica de Comparação**, **Tempo Alvo (s)** (para referência personalizada), **Direção da Seta** (**Verde Cima / Vermelho Baixo** ou **Verde Baixo / Vermelho Cima**), vinculação, alinhamento e bordas.

Para obter detalhes completos sobre estilos de widgets, fórmulas e desenvolvimento de widgets personalizados, consulte o [Guia do Editor de UI](ui-editor.pt.md) e o [Guia de Widgets Personalizados](custom-widgets.pt.md).

---

## Importação, Exportação e Migração

- **Importar Layout**: Importe um arquivo JSON de layout existente via seleção de arquivos.
- **Exportar Layout**: Baixe o layout ativo como um arquivo JSON independente.
- **Backups Pré-Migração**: Para layouts atualizados de versões anteriores, restaure snapshots de backup pré-migração ou exporte diagnósticos de migração para solução de problemas.
---

## Fundo da tela {: #canvas-background }

Cada layout armazena seu próprio fundo de forma independente. No **Modo de edição**, clique em uma área vazia da tela ou no botão **Fundo do layout** (<span class="material-icons">wallpaper</span>):

- **Predefinições**: Escolha estilos prontos (*Azul RC*, *Box Carbono*, *Cyber Neon*, *Ápice Carmesim*, *Pista Esmeralda*, *Quadriculado*, *Meia-noite*, *Transparente*). Por padrão, os layouts de corrida usam o gradiente azul clássico e os layouts de resultados mantêm a imagem padrão de resultados.
- **Preenchimento e imagem**: Cor sólida (`0–100%` ou **Transparente**), gradientes **Linear/Radial/Cônico** ou imagens da biblioteca com ajuste, opacidade, tonalidade e mesclagem.
- **Efeitos visuais**: **Padrão sobreposto**, **Brilhos**, **Vinheta** e filtros de **Desfoque, Brilho, Contraste e Saturação**.
- **Escopo**: Para layouts com *letterbox*, escolha entre **Tela cheia** ou apenas **Quadro layout**.
---

## Substituições de Áudio do Piloto {: #driver-audio }

Por padrão, cada piloto usa os sons configurados no [Editor de pilotos](driver-editor.pt.md). Cada layout possui o botão **Substituições de áudio do piloto** (<span class="material-icons">graphic_eq</span>) na barra de controles para substituir eventos de áudio quando esse layout está ativo (por exemplo, narração por voz na **Estação do Piloto**).

- **Herança padrão**: Todos os espaços desmarcados herdam eventuais substituições definidas no [Editor de corridas](race-editor.pt.md#media-driver-audio) ou, caso contrário, o perfil de cada piloto. Quando definidas no layout, elas têm prioridade por espaço sobre as substituições da corrida.
- **Substituição por espaço**: No modo de edição, ative qualquer espaço para escolher um som predefinido, arquivo de áudio, texto para fala (TTS) ou **Nenhum** (silenciar).
- **Definir tudo como Nenhum**: No modo de edição, clique em **Definir tudo como Nenhum** para substituir e silenciar todos os slots de áudio do piloto para este layout em uma única etapa. Use **Desfazer** para restaurar as substituições anteriores.
- **Redefinir tudo**: Limpe todas as substituições para voltar aos perfis dos pilotos.
