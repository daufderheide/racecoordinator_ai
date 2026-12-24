# Conjuntos de Rotações Personalizadas

## Visão Geral {: #overview }

O **Editor de Conjuntos de Rotações Personalizadas** permite conceber, editar e organizar esquemas de rotação de baterias sob medida para a sua pista. Enquanto o Race Coordinator AI fornece rotações algorítmicas padrão como **Round Robin**, **Round Robin Europeu**, **Bateria Única** e **Corridas Step Up**, os conjuntos de rotações personalizadas oferecem aos diretores de prova controlo manual total, pista por pista, sobre o escalonamento dos pilotos, a ordem das baterias e as atribuições de pistas.

Um **Ativo de Conjunto de Rotações Personalizadas** representa uma coleção (ou conjunto) de configurações de rotação individuais especificamente adaptadas ao número de pistas físicas de um traçado (como 2, 4, 6 ou 8 pistas). Dentro de um único ativo de conjunto de rotações personalizadas, pode definir múltiplos padrões de rotação otimizados para diferentes quantidades de participantes.

Os conjuntos de rotações personalizadas são ideais para:

- **Configurações de Pistas Irregulares:** Pistas com características de calha específicas, configurações com handicap ou exigências de via das boxes.
- **Formatos de Clube e Regras Internas:** Cronogramas tradicionais de clubes em que determinados emparelhamentos de pilotos ou sequências de pistas devem ser rigorosamente mantidos.
- **Sequências de Etapas e Turnos Fixos:** Corridas de exibição especiais, derbies ou formatos de equipas em que as sequências algorítmicas Round Robin não se ajustam ao regulamento do evento.

---

## Como Funcionam os Conjuntos de Rotações Personalizadas {: #how-custom-rotations-work }

### Capacidade Máxima de Pilotos por Rotação {: #maximum-driver-capacity }

Um ativo de conjunto de rotações personalizadas não define apenas um cronograma estático individual; contém um **conjunto de rotações**, onde **cada rotação especifica uma rotação para um número máximo de pilotos** (`numDrivers`).

Dentro de cada rotação:

- **Cabeças de Série de Pilotos Virtuais:** Os pilotos são identificados por números de cabeça de série: `Piloto 1`, `Piloto 2`, ... até `Piloto N` (em que `N` é a capacidade máxima de pilotos da rotação).
- **Atribuições de Pista:** Para cada bateria, a cada pista física é atribuída uma cabeça de série virtual específica (por ex. Pista 1: Piloto 1, Pista 2: Piloto 2), ou deixada vazia/não atribuída.
- **Alocação de Participantes:** Quando uma corrida tem início, os pilotos inscritos são alocados às cabeças de série 1 a $M$ de acordo com a sua ordem de qualificação (ou sorteio).

Por exemplo, um ativo "Sprint de Clube de 4 Pistas" pode conter:

- Uma **Rotação para 4 Pilotos:** Um cronograma de 4 baterias em que 4 pilotos competem uma vez em cada uma das 4 pistas.
- Uma **Rotação para 5 Pilotos:** Um cronograma de 5 baterias em que 5 pilotos alternam nas 4 pistas, descansando um piloto em cada bateria.
- Uma **Rotação para 6 Pilotos:** Um cronograma de 6 baterias garantindo tempo de pista equilibrado.
- Uma **Rotação para 8 Pilotos:** Um cronograma de 8 baterias adequado a grelhas de partida mais extensas.

---

### Algoritmo de Seleção de Rotação {: #rotation-selection-algorithm }

Quando começa uma corrida configurada com um formato de rotação personalizada (ou durante a geração da pré-visualização ao vivo das baterias no editor de corridas), o Race Coordinator AI determina automaticamente qual rotação do conjunto do ativo deve ser utilizada.

O sistema conta o número de pilotos ativos participantes (`driverCount`) e seleciona a rotação ideal através de uma rigorosa **estratégia de priorização de três níveis**:

#### 1. Nível 1: Correspondência Exata {: #selection-tier-1 }
O sistema procura primeiro uma rotação cuja capacidade máxima de pilotos configurada (`numDrivers`) **corresponda exatamente** ao número de pilotos ativos (`numDrivers == driverCount`).

- **Resultado:** A rotação com correspondência exata é selecionada.
- **Mapeamento de Pistas:** Cada piloto participante corresponde 1:1 à sua cabeça de série virtual (o Piloto 1 corre como Cabeça de série 1, o Piloto 2 como Cabeça de série 2, etc.). Não existem pistas vazias, a menos que a própria rotação tenha sido desenhada com pistas desocupadas.

#### 2. Nível 2: Mais Próxima Superior (Menor Rotação Maior que o Número de Pilotos) {: #selection-tier-2 }
Caso nenhuma rotação corresponda ao número exato de pilotos, o sistema procura todas as rotações do conjunto cuja capacidade máxima de pilotos seja **maior** do que o número de pilotos ativos (`numDrivers > driverCount`). De entre estas, seleciona a rotação com a **menor diferença**:

$$\min(\text{numDrivers} - \text{driverCount})$$

- **Resultado:** A rotação superior mais próxima é selecionada para garantir que todos os pilotos presentes possam correr.
- **Tratamento de Pistas Vazias:** Uma vez que existem menos pilotos presentes do que aqueles para os quais a rotação foi concebida, qualquer posição de pista atribuída a uma cabeça de série virtual superior ao número de pilotos ativos (`Cabeça de série > driverCount`) é automaticamente preenchida com uma **posição de piloto vazio** (`Driver.EMPTY_DRIVER`). Essa pista ficará desocupada nessa bateria, enquanto todos os participantes competem nas suas posições programadas.

#### 3. Nível 3: Mais Próxima Inferior (Maior Rotação Menor que o Número de Pilotos) {: #selection-tier-3 }
Se o número de pilotos ativos exceder a capacidade máxima de **todas** as rotações definidas no conjunto (por exemplo, se participarem 9 pilotos, mas a maior rotação do ativo suportar apenas 8), o sistema recorre à rotação com a **maior capacidade inferior ao número de pilotos ativos**:

$$\min(\text{driverCount} - \text{numDrivers})$$

- **Resultado:** A rotação inferior mais próxima é selecionada.
- **Limitação de Capacidade:** Apenas os pilotos cuja cabeça de série se situe dentro da capacidade da rotação selecionada (Pilotos 1 a `numDrivers`) serão agendados para as baterias. Os pilotos com índices superiores a `numDrivers` não receberão alocação de bateria.

!!! tip "Dica de Criação: Cubra Todas as Dimensões da Grelha"
    Para garantir que todos os pilotos competem sem participantes excluídos nem pistas vazias imprevistas, crie uma rotação para cada dimensão esperada da grelha (por ex., 4, 5, 6, 7 e 8 pilotos) dentro do mesmo ativo de conjunto de rotações personalizadas.

---

### Exemplos Práticos de Seleção {: #selection-examples }

Suponha um ativo de conjunto de rotações personalizadas com três rotações definidas: **4 Pilotos**, **6 Pilotos** e **8 Pilotos**. A tabela abaixo ilustra qual rotação é selecionada pelo Race Coordinator AI consoante o número de participantes:

| Pilotos Registados | Disponíveis no Conjunto | Rotação Selecionada | Regra de Seleção | Comportamento na Pista e Pistas Vazias |
| :---: | :---: | :---: | :---: | :--- |
| **4 Pilotos** | 4, 6, 8 | **Rotação para 4 Pilotos** | **Nível 1 (Correspondência Exata)** | Ajuste perfeito. Todas as pistas ocupadas; competem os 4 pilotos. |
| **5 Pilotos** | 4, 6, 8 | **Rotação para 6 Pilotos** | **Nível 2 (Mais Próxima Superior)** | As posições de cabeça de série 6 correm vazias. Competem os pilotos 1–5. |
| **6 Pilotos** | 4, 6, 8 | **Rotação para 6 Pilotos** | **Nível 1 (Correspondência Exata)** | Ajuste perfeito. Todas as pistas ocupadas; competem os 6 pilotos. |
| **7 Pilotos** | 4, 6, 8 | **Rotação para 8 Pilotos** | **Nível 2 (Mais Próxima Superior)** | As posições de cabeça de série 8 correm vazias. Competem os pilotos 1–7. |
| **8 Pilotos** | 4, 6, 8 | **Rotação para 8 Pilotos** | **Nível 1 (Correspondência Exata)** | Ajuste perfeito. Todas as pistas ocupadas; competem os 8 pilotos. |
| **9 Pilotos** | 4, 6, 8 | **Rotação para 8 Pilotos** | **Nível 3 (Mais Próxima Inferior)** | Competem os pilotos 1–8. O piloto 9 não é agendado. |

---

## Criação de um Conjunto de Rotações Personalizadas {: #creating-custom-rotations }

Para criar um novo ativo de conjunto de rotações personalizadas:

1. Abra o **Gestor de Ativos** a partir do menu principal ou do ecrã de configuração.
2. Na coluna da esquerda, clique no botão **Novo conjunto de rotações personalizadas** (ou escolha **Conjuntos de rotações personalizadas** na lista **Biblioteca** e selecione um cartão existente para editar).
3. O **Editor de rotação** é aberto:
   - Um conjunto novo começa vazio, com uma breve mensagem de ajuda e uma hiperligação **Saiba mais sobre conjuntos de rotações personalizadas** para esta página.
   - Introduza um **Nome do conjunto** exclusivo no topo da coluna da esquerda.
   - Escolha logo abaixo a sua **Pista**. A pista define o número de pistas de todas as rotações do conjunto.
4. Clique em **+ Rotação** para adicionar a primeira rotação (ver [Adição de Rotações ao Conjunto](#adding-rotations)).

### Orientação {: #section-menu }

O Editor de rotação tem três colunas:

- **Esquerda:** o **Nome do conjunto**, a **Pista**, a lista **Conjuntos de rotações salvos** e a paleta **Pilotos** da rotação aberta.
- **Centro:** um separador por rotação, a barra da rotação aberta e a sua **grelha de baterias**.
- **Direita:** verificações em tempo real da rotação aberta: **Equilíbrio das pistas**, **Descanso entre baterias** e **Tamanhos de grelha**.

A lista **Conjuntos de rotações salvos** mostra todos os seus conjuntos. Clique num conjunto para o abrir; se tiver alterações por guardar, é-lhe perguntado primeiro. Com mais de seis conjuntos aparece uma caixa de filtro, e a lista pode ser recolhida numa só linha.

O botão **«** no topo da coluna da esquerda recolhe-a numa barra estreita para dar mais espaço à grelha; **»** volta a mostrá-la.

---

## Desenho de Baterias e Pistas {: #designing-heats }

### Adição de Rotações ao Conjunto {: #adding-rotations }

Cada rotação tem o seu próprio separador por cima da grelha, com o nome do seu número de pilotos (por exemplo **6 pilotos**). Clique num separador para abrir essa rotação.

1. Clique em **+ Rotação** depois do último separador (ou em `+` na barra de título). A nova rotação recebe o menor número de pilotos, a partir do número de pistas, que ainda não exista no conjunto, e uma bateria vazia.
2. Defina **Pilotos** na barra por baixo dos separadores. É a capacidade máxima de pilotos da rotação; a paleta **Pilotos** acompanha este valor.
3. Opcionalmente, introduza uma **Descrição** para identificar a rotação (por ex., `EURO D18 G3-666 X>1`, `Formato Sprint` ou `Exibição`). Uma rotação nova começa em branco; uma rotação importada recebe o nome do ficheiro.
4. Clique em **Preencher como round robin** para substituir as baterias por um round robin: uma bateria por piloto, e cada piloto avança uma pista em cada bateria. Com pelo menos tantos pilotos como pistas, cada piloto corre uma vez em cada pista.

A barra mostra também o número de baterias e tem os botões **+ Bateria**, **Exportar**, **Igualdade de raias** e **Eliminar rotação**.

### Adição e Reordenação de Baterias {: #adding-heats }

A **grelha de baterias** tem uma linha por bateria e uma coluna por pista na cor da pista. Quando algum piloto não corre uma bateria, é mostrado numa linha **Descansa** diretamente por baixo das pistas dessa bateria e pode ser clicado para destacar ou arrastado para qualquer pista.

- **Adicionar bateria:** clique em **+ Bateria** na barra da rotação.
- **Etiqueta da bateria:** cada linha mostra **Bateria k**, o seu grupo (e o seu degrau, se a rotação usar degraus) e `#n`, o número original da bateria. O `#n` acompanha a bateria quando a move; as baterias novas mostram `#--`.
- **Reordenar baterias:** arraste uma linha pela pega (`drag_indicator`) à direita.
- **Eliminar bateria:** clique no caixote do lixo no fim da linha.

### Atribuição de Pilotos às Pistas {: #assigning-drivers }

A paleta **Pilotos** na coluna da esquerda tem uma ficha para cada piloto da rotação aberta (1 a N). O pequeno **×k** numa ficha é o número de baterias que esse piloto corre. Por baixo das fichas, a linha **Avanço** contém as fichas de avanço (ver [Grupo de Pilotos de Avanço](#step-up-driver-pool)).

- **Arrastar e largar:** arraste uma ficha para uma pista.
- **Teclado:** clique numa pista e escreva 1–9 para colocar esse piloto, ou `s` e depois um número para um piloto de avanço. Depois de um número, a seleção passa para a pista seguinte. Delete ou Backspace esvazia a pista, as setas movem a seleção e Esc anula-a. Números acima do número de pilotos da rotação são ignorados.
- **Trocar:** se escrever ou largar um piloto que já está nessa bateria, os dois trocam de pista. Arraste um piloto de uma pista para outra para os trocar, também entre baterias.
- **Esvaziar pista:** faça duplo clique numa pista para a esvaziar.
- **Destacar pilotos:** clique numa ficha (ou num nome de piloto nas verificações à direita) para destacar esse piloto em todas as baterias. As baterias sem esse piloto ficam esbatidas, e as baterias com um piloto destacado mostram um ponto colorido. Pode destacar vários pilotos, cada um com a sua cor; clique de novo num piloto para retirar o destaque.

### Atribuição de Grupos {: #group-assignments }

Cada linha de bateria tem, ao lado da pega, uma caixa numérica para o **Grupo**:

- Atribua baterias a diferentes números de grupo (por ex., Grupo 1, Grupo 2) quando organizar corridas por grupos.
- Os pilotos de grupos diferentes correm independentemente, e as classificações podem ser separadas por grupo na configuração da corrida.
- Se a rotação usar grupos ou degraus, uma barra de filtro por cima da grelha permite mostrar um grupo ou degrau de cada vez.

### Validação da Igualdade de Pistas {: #lane-equality-validation }

A equidade é fundamental no slot car racing. O Race Coordinator AI verifica a distribuição de pistas de cada rotação enquanto a edita:

- **Ícone do separador:** cada separador de rotação mostra um visto verde quando todos os pilotos correm cada pista o mesmo número de vezes, e um aviso laranja caso contrário.
- **Equilíbrio das pistas:** o painel no canto superior direito mostra quantas vezes cada piloto corre em cada pista. Verde é uma parte igual, laranja é pouco (muitas vezes 0), vermelho é demasiado (2 ou mais). Por cima da tabela indica-se se todos os pilotos correm cada pista por igual, ou quantos não.
- **Relatório de igualdade:** clique em **Igualdade de raias** na barra da rotação para abrir o **Relatório de igualdade de raias**, que indica pista a pista quais os pilotos que a correm mais ou menos vezes do que os outros.

### Descanso entre baterias {: #rest-between-heats }

O painel **Descanso entre baterias** tem uma faixa por piloto com um bloco por bateria; os blocos preenchidos são as baterias que esse piloto corre. Os espaços mostram quanto tempo um piloto espera, e ao passar o rato por uma faixa vê a espera mais longa. Assim deteta pilotos que correm baterias seguidas ou esperam demasiado.

### Tamanhos de grelha {: #field-sizes }

O painel **Tamanhos de grelha** mostra, para cada número de pilotos, que rotação do conjunto uma corrida usaria:

- **exata:** o conjunto tem uma rotação para exatamente esse número de pilotos.
- **k vazia(s):** é usada a rotação maior mais próxima, e os seus k lugares de piloto a mais correm como pistas vazias.
- **k não correm:** só existem rotações menores; é usada a mais próxima e k pilotos não correm.

É a mesma regra do [Algoritmo de Seleção de Rotação](#rotation-selection-algorithm). As linhas que usam a rotação aberta aparecem destacadas.

### Ordenação e Organização de Rotações {: #sorting-rotations }

- **Ordenar rotações:** clique no botão **Ordenar rotações por número de pilotos** (`swap_vert`) na barra de título para ordenar os separadores de rotação por número crescente de pilotos (por ex., 4 pilotos, depois 5, depois 6).

---

## Corridas Step Up e Degraus de Progressão {: #step-up-races }

O Race Coordinator AI suporta integralmente as **corridas Step Up** (também denominadas corridas em escada, progressão por finais principais ou bump-up) nos conjuntos de rotações personalizadas. Num formato step up, a competição é estruturada em degraus ou fases ascendentes—tais como **Final D $\rightarrow$ Final C $\rightarrow$ Final B $\rightarrow$ Final A**. Os pilotos com cabeças de série inferiores correm nos primeiros degraus e os primeiros classificados avançam ("Step Up") para as fases seguintes a fim de enfrentar os pilotos diretamente qualificados nessas categorias superiores.

### Grupo de Pilotos de Avanço {: #step-up-driver-pool }

A paleta **Pilotos** tem, por baixo das fichas dos pilotos, uma linha **Avanço**:

- **Número de pilotos de avanço:** a caixa numérica da linha **Avanço** define quantas fichas de avanço existem. Toma por predefinição o número de avanço mais alto presente no conjunto de rotações, ou `2` caso não exista nenhum, e pode ir de 1 a 99.
- **Fichas de avanço:** os pilotos de avanço mostram uma seta para cima (`arrow_upward`) e um número (`Avanço 1`, `Avanço 2`, etc.).
- **Atribuição às pistas:** arraste uma ficha de avanço para uma pista do Degrau 2 ou superior, ou clique na pista e escreva `s` e depois o número. Durante a corrida, estes lugares são ocupados pelos pilotos que avançam do degrau anterior.

### Limites de Avanço e Degraus {: #step-up-boundaries }

A transição entre degraus é coordenada através de **Limites de Avanço**:

- **Terminar um degrau:** passe o rato entre duas baterias e clique em **+ terminar o degrau aqui**. Aparece uma linha roxa, por exemplo *"O degrau 1 termina aqui · os melhores sobem para o degrau 2"*. A bateria por cima é a última desse degrau.
- **Remover um limite:** clique em **Remover** na linha roxa.
- **Cálculo automático de degraus:** cada bateria a seguir a um limite nesse grupo passa para o degrau seguinte (Degrau 1, depois **Degrau 2**, **Degrau 3**, etc.). O degrau aparece na etiqueta de cada bateria (`Degrau N`), e a barra de filtro permite mostrar um degrau de cada vez.
- **Avanço Dinâmico no Dia da Corrida:** Assim que a bateria limite se conclui durante a prova, o motor calcula a classificação acumulada do degrau e promove de imediato os pilotos mais bem classificados para os lugares `Avanço 1`, `Avanço 2`, etc. do degrau seguinte.

### Avanços Variáveis por Degrau {: #variable-step-ups }

Ao contrário das corridas step up algorítmicas padrão que impõem um número fixo e uniforme de avanços em todas as rondas (por ex., avançam sempre exatamente 2 pilotos), os conjuntos de rotações personalizadas permitem **avanços variáveis por degrau**:

- **Esquemas Personalizados de Avanço:** Pode definir números distintos de pilotos promovidos em cada nível. Por exemplo:
  - **Degrau 1 (Final D):** Os 2 melhores pilotos avançam para o Degrau 2 (`Avanço 1` e `Avanço 2`).
  - **Degrau 2 (Final C):** Os 3 melhores pilotos avançam para o Degrau 3 (`Avanço 1`, `Avanço 2` e `Avanço 3`).
  - **Degrau 3 (Final B):** Apenas o melhor 1 piloto avança para a Final A (`Avanço 1`).
- O motor de corrida verifica as fichas de avanço atribuídas em cada degrau e promove com precisão o número estipulado de participantes.

### Regras e Validação de Avanço {: #step-up-validation }

O editor assegura regras estritas para garantir o rigor desportivo:

- **Sem Pilotos de Avanço no Degrau 1:** O Degrau 1 é a ronda de abertura onde todos os concorrentes têm de ser pilotos inscritos regularmente. Inserir um piloto de avanço no Degrau 1 é inválido dado que não existe qualquer fase anterior para apurar concorrentes. O editor exibe um ícone de aviso (`warning`) com a mensagem *"O degrau 1 não pode conter pilotos de avanço."*, e o servidor recusará guardar configurações inválidas no degrau 1.
- **Grupos Independentes:** Na presença de vários grupos (por ex., Grupo 1 e Grupo 2), as progressões e as transições de limites são calculadas de forma totalmente autónoma em cada grupo.
- **Segurança da Ordem Cronológica:** As corridas step up exigem uma realização rigorosamente sequencial das baterias para apurar os qualificados antes de iniciar o degrau seguinte. Deste modo, opções como **Ciclos Completos de Baterias** ($> 1$) e **Inverter Baterias** são desativadas automaticamente em corridas com avanços para não corromper a tabela de qualificação.

---

## Importação e Exportação de Rotações {: #importing-exporting }

Pode partilhar rotações entre computadores ou arquivá-las:

- **Exportar Ativo Completo:** Clique no botão **Exportar** na barra de ferramentas superior para descarregar todo o ativo de conjunto de rotações personalizadas em formato `.json`.
- **Exportar Rotação Individual:** clique em **Exportar** na barra da rotação para exportar apenas a rotação aberta.
- **Importar Rotações:** Clique em **Importar** para carregar ficheiros `.json` ou ficheiros legados do Race Coordinator (`.txt` em formato RC1) no seu ativo. A descrição da rotação assume automaticamente o nome do ficheiro importado como padrão.

---

## Utilização de Conjuntos de Rotações Personalizadas em Corridas {: #using-in-races }

Após guardar o seu ativo de conjunto de rotações personalizadas:

1. Abra o [Editor de Corridas](race-editor.md).
2. Na secção **Configuração da Corrida** do painel esquerdo, defina o **Formato de Rotação de Baterias** para **Conjunto de rotações personalizadas**.
3. Selecione o seu ativo de conjunto de rotações personalizadas no menu pendente **Conjunto de rotações personalizadas**.
4. Ajuste as opções da corrida:
   - **Ciclos Completos de Baterias:** Repete a sequência completa de rotação personalizada $N$ vezes (desativado se houver avanços).
   - **Inverter Baterias:** Inverte a ordem das baterias para realizar a sequência ao contrário (desativado se houver avanços).
5. **Integração Step Up:** Se o seu conjunto de rotações personalizadas contiver limites de avanço e pilotos de avanço, o Race Coordinator AI coordena as promoções de concorrentes ao longo da prova de modo automático. Na **Pré-visualização de Baterias ao Vivo**, os degraus iniciais indicam os pilotos atribuídos enquanto os degraus seguintes apresentam vagas transitórias que se preencherão no dia da corrida.
6. Utilize a barra de deslocamento de **Pré-visualização do Número de Pilotos** e analise a **Pré-visualização de Baterias ao Vivo** no painel direito para conferir as atribuições antes do dia da corrida.
