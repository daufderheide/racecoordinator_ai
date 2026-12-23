# Editor de Corridas

O **Editor de corridas** permite criar, personalizar e gerenciar configurações de corrida. Aqui você pode configurar regras de pontuação, rotações de baterias, simulações de combustível e opções de corrida.

---

## Visão Geral e Salvamento Automático

O Editor de Corridas oferece uma interface unificada para selecionar, visualizar, configurar e testar seus formatos de corrida:

- **Seletor de Corrida**: Localizado no cabeçalho superior ao lado do título da página, este menu suspenso lista todas as corridas configuradas e permite alternar rapidamente entre elas.
- **Modo Somente Leitura**: Por padrão, ao abrir o editor são exibidas as propriedades da corrida, regras de pontuação e opções em modo somente leitura. Os campos do formulário ficam bloqueados para evitar alterações acidentais, enquanto os acordeões e pré-visualizações de baterias permanecem interativos.
- **Modo de Edição**: Clicar no ícone **Editar** (lápis) na barra de ferramentas desbloqueia todos os controles. Durante a edição, o seletor de corrida fica bloqueado.
- **Salvamento Automático Contínuo**: Todas as alterações são salvas automaticamente em segundo plano no servidor sem sair do modo de edição.
- **Sair do Modo de Edição**: Clicar no ícone **Concluído** (marca de seleção) valida as alterações e retorna ao modo somente leitura.
- **Descartar Alterações**: Clicar em Descartar restaura todas as alterações para a última versão salva e sai do modo de edição.

O espaço de trabalho é dividido em dois painéis sincronizados:

- **Painel Esquerdo (Configuração da Corrida)**: Propriedades gerais, formato da corrida, métodos de pontuação, tipo de rotação, opções de grupo e simulação de combustível analógico/digital.
- **Painel Direito (Pré-visualização de Baterias ao Vivo)**: Gera dinamicamente a lista completa de baterias com base na rotação ativa e no número de pilotos.

---

---

## Configuração da corrida {: #race-setup }

O painel esquerdo configura o formato principal e a pista associada para sua corrida:

- **Nome da corrida**: Nome exclusivo para identificar o formato no dia da corrida e em estatísticas.
- **Pista**: A pista física vinculada a esta corrida. Determina se a simulação analógica ou digital de combustível estará disponível.
- **Layout**: O layout de interface exibido durante esta corrida.
- **Formato de rotação de baterias**: Escolha entre rotações padrão (**Round Robin**, **Escada**, **Torneio**) ou sequências personalizadas.
- **Passagens por bateria**: Especifica quantas vezes cada piloto completa a rotação inteira de baterias.
- **Baterias invertidas**: Inverte a ordem das baterias para que os pilotos corram em sequência contrária.
- **Prévia da contagem de pilotos**: Exibe uma prévia dinâmica da lista de baterias gerada com base no número de pilotos.

O painel direito exibe a **Prévia ao vivo de baterias**, gerando a lista completa de baterias, rotações de pilotos e pistas em tempo real conforme você altera as configurações.

---

## Menu de secções {: #navigation-tabs }

O menu na coluna da esquerda, sob o nome da corrida, mostra as definições da corrida em grupos: **Corrida** (Geral, Mangas, Grupos, Equipas, Crash and Learn), **Partida e pontuação** (Método de partida, Pontuação), **Pontos** (Pontuação por pontos, Pontos da temporada), **Combustível** (Combustível analógico, Combustível digital) e **Extras** (Inspeção técnica). As definições seguem a mesma ordem, com os mesmos nomes de grupo.

- Clique numa secção para a abrir e ir até ela. A secção que está a ver fica realçada, e a caixa **Encontrar uma opção** pesquisa todas as opções de configuração em todas as secções para saltar diretamente para qualquer definição correspondente.
- **Sim** ou **Não** junto a Grupos, Crash and Learn, às secções de combustível e à Inspeção técnica mostra se essa função está ligada.
- O menu recolhe-se numa única barra **Secções** com a seta à direita. A barra continua a indicar a secção que está a ver.
- O botão **«** no topo da coluna da esquerda recolhe toda a coluna numa barra estreita, para que os cartões ocupem toda a largura; **»** volta a mostrá-la. A escolha é memorizada para todos os editores com menu de secções.

## Cartões de secção {: #section-cards }

Cada secção é um cartão. O seu cabeçalho resume as definições principais numa linha, como a rotação, o número de mangas e o tempo de início automático, para ver o que está definido sem o abrir. Dentro, as definições estão agrupadas sob pequenos títulos, os interruptores ficam à direita com uma breve explicação, e voltas e segundos mostram a sua unidade.

Grupos, Crash and Learn, Combustível analógico, Combustível digital e Inspeção técnica têm um interruptor no cabeçalho do cartão. Enquanto uma função está desligada, o cartão fica fechado; ao ligá-la, abre-se. Um interruptor de combustível só pode ser usado se a pista tiver o hardware de combustível correspondente.

## Pré-visualização das mangas {: #heat-preview }

A **Pré-visualização das mangas** no fundo do cartão **Mangas** mostra as mangas da corrida: uma linha por manga e uma coluna por pista, nas cores das pistas. Defina o número de pilotos com **−** e **+**. São pilotos de exemplo: os reais escolhem-se na Configuração do dia de corrida.

---

## Configurações gerais {: #general-settings }

O acordeão de Configurações gerais controla a apresentação, filtros de tempo e o comportamento do diretor de prova:

- **Seleção de layout**: Selecione o layout de exibição usado na corrida.
- **Alertas de voz**: Avisos sonoros automatizados para mudanças de liderança, voltas mais rápidas, pit stops e chegadas.
- **Tempo mínimo de volta (s)**: Tempo mínimo permitido para filtrar falhas elétricas ou acionamentos falsos de sensores.
- **Amarela automática em volta mínima**: Desativado por padrão. Quando ativado, uma passagem abaixo do tempo mínimo de volta age como um botão de chamada nessa pista — entrando em Racing Yellow (se habilitado) ou pausando a bateria.
- **Tempo de derrapagem (s)**: Janela de detecção para gerenciar carros derrapando sobre a linha de chegada.
- **Excluir voltas com drift dos recordes**: Quando ativado, as voltas concluídas com drift são excluídas dos recordes de corrida, bateria e piloto.
- **Usar para o ranking de pilotos**: ligado por predefinição. Desligue para corridas que não devem alterar o ranking de pilotos, como qualificações ou corridas por diversão. Marcar **Practice** desliga a opção, então as corridas de treino só contam se você a ligar de novo. Alterá-lo mais tarde também altera as corridas já disputadas com esta corrida. Consulte [Classificação ELO de Pilotos](elo-rankings.pt.md) para saber como os pontos são calculados.
- **Regras de bandeira amarela**: Pausas automáticas ou manuais sob bandeira amarela com corte de energia na pista.
- **Opções de interface personalizada**: Tabelas de classificação e widgets de telemetria dedicados.

### Mecânica de Deriva e Cronometragem de Drift {: #drifting-and-drift-timing }

No automobilismo de fenda (autorama / slot car racing), os carros são propulsionados pela voltagem elétrica fornecida através de calhas metálicas na pista. Quando a energia da pista é cortada – como durante uma pausa por bandeira amarela, no encerramento de uma bateria (**Heat Over**) ou ao final da corrida (**Race Over**) –, os carros não param instantaneamente com velocidade zero. Devido à inércia física, massa, atração magnética do motor e atrito, os carros continuam rolando para a frente por inércia residual após a interrupção da corrente.

No Race Coordinator AI e no jargão do slot car, esse movimento por inércia sem tração elétrica é denominado **"drift"** ou **"deriva"**.

!!! note "Definição de Drift no Slot Car"
    No slot car racing, o termo "drift" ou "deriva" **não** se refere a derrapagens laterais de traseira, curvas de lado ou manobras acrobáticas. Refere-se estritamente ao rolamento por inércia para a frente do carro impulsionado pelo seu movimento residual após o desligamento da energia da pista.

Quando um carro se aproxima da linha de chegada ou do sensor de cronometragem no exato instante em que a energia cai, o seu embalo pode fazê-lo cruzar o sensor antes de parar completamente. O Race Coordinator AI oferece cronometragem por hardware de alta precisão e configurações dedicadas para gerenciar essas situações com total justiça e rigor esportivo.

#### A Distinção Fundamental: "Volta de Drift" vs. "Volta com Drift Envolvido"

Existe uma distinção essencial no Race Coordinator AI entre uma **Volta de Drift** (`isDrift = true`) e uma **Volta com Drift Envolvido** (`driftInvolved = true`):

##### 1. Uma "Volta de Drift" (`isDrift = true`)
Uma **Volta de Drift** é uma volta fisicamente registrada e contabilizada quando um carro cruza a linha de chegada ou o sensor **ENQUANTO a energia da pista está DESLIGADA** (especificamente durante os estados `Paused` / bandeira amarela, `HeatOver` ou `RaceOver`), dentro da janela de **Tempo de deriva** configurada.

- **Evento Físico**: O carro cruza a linha de chegada rolando por inércia sem energia na pista.
- **Indicador Visual**: A coluna da calha na tela principal da corrida e o diálogo de inspeção de voltas exibem um badge destacado **`DRIFT`** ao lado do tempo da volta.
- **Anúncio de Voz**: Dispara o **Som de volta de drift** (`driftLapAudio`) configurado para o piloto como anúncio de voz de prioridade urgente (`urgent`) (ex.: *"Drift lap for {driver.nickname}"*).
- **Crédito da Volta**: A volta é creditada integralmente ao total de voltas do piloto para a bateria e classificação geral. O tempo de volta registrado combina o tempo parcial acumulado antes da interrupção com a fração de segundo rolando sobre o sensor.
- **Estatísticas**: Incrementa o contador de voltas de drift nas estatísticas da corrida (`driftLapCount`). Segmentos parciais calculados automaticamente são zerados.

##### 2. Uma "Volta com Drift Envolvido" (`driftInvolved = true`, mas `isDrift = false`)
Uma **Volta com Drift Envolvido** é uma volta completada e registrada sob **condições normais de BANDEIRA VERDE com energia ligada**, mas cuja duração total decorrida contém um período de interrupção ou tempo herdado decorrente de uma pausa na pista ou transição de bateria.

- **Evento Físico**: O carro cruza a linha de chegada com a energia **LIGADA** em ritmo de corrida sob bandeira verde. Contudo, no decorrer dessa mesma volta, a energia foi interrompida e posteriormente restabelecida.
- **Cenários Típicos**:
    - **Pausa e Retomada por Bandeira Amarela Durante a Volta**: Um piloto cumpre 3,2 segundos de uma volta de 5,0 segundos quando uma bandeira amarela é acionada. A energia cai e o carro para por inércia na reta oposta (não cruza o sensor, portanto não é uma volta de drift). O cronômetro de hardware congela e esses 3,2 segundos são armazenados no tempo pendente do piloto, com marcação interna de tempo de drift (`markDriftTime()`). Na retomada sob bandeira verde, os cronômetros reiniciam do zero. O carro percorre os 1,8 segundos restantes com tração e cruza a linha de chegada. O tempo total registrado é de 5,0 segundos ($3{,}2\,\text{s} + 1{,}8\,\text{s}$). Como a linha foi cruzada sob bandeira verde, **não é uma Volta de Drift** (não há badge `DRIFT` e toca o áudio habitual de volta), mas é uma **Volta com Drift Envolvido** porque sua duração foi dividida por uma paralisação.
    - **Largada na Posição Atual (`Start at Current`)**: Em modalidades contínuas em que os carros param onde estão no término da bateria e recomeçam dessa mesma posição física na bateria seguinte (`start_at_current = true`), o tempo parcial incompleto da bateria anterior é transferido. Quando o piloto conclui a sua primeira volta na nova bateria sob bandeira verde, essa volta incorpora o tempo herdado da bateria anterior: trata-se de uma **Volta com Drift Envolvido**.

---

#### As Duas Opções de Configuração da Corrida

No acordeão **Configurações gerais**, o Race Coordinator AI fornece duas opções dedicadas para controlar o drift e a validação de recordes:

```
+---------------------------------------------------------------------------------+
| Tempo mínimo de volta (s): [ 2.0 ]   Tempo de deriva (s): [ 0.5 ]               |
|                                                                                 |
| [ ] Modo de treino    [X] Excluir voltas com drift dos recordes                 |
+---------------------------------------------------------------------------------+
```

##### Opção 1: Tempo de deriva (`drift_time`)
- **Tipo de Configuração**: Número decimal em segundos (ex.: `0.0`, `0.5`, `1.0`, `2.0`).
- **Valor Padrão**: `0.5` segundos.
- **Descrição**: Define a janela máxima de tempo imediatamente posterior a um corte de energia (bandeira amarela, fim de bateria ou fim de corrida) durante a qual a passagem pelo sensor será aceita como uma volta válida por inércia.

!!! warning "Pistas sem Relés de Controlo de Corrente"
    Se a sua pista não possuir relés de hardware para cortar a corrente, a pista permanece energizada durante pausas, finais de bateria e encerramento da corrida. Nestas pistas, **o Tempo de deriva deve ser definido como `0` (nenhuma volta de drift)**. Caso contrário, os pilotos que continuem acelerando durante uma pausa poderiam receber indevidamente voltas de drift sob tração.

No momento do corte de energia, o sistema grava o registro exato em milissegundos. Se um sensor for acionado com a pista parada:

$$\Delta t = \text{Momento do Disparo} - \text{Momento da Parada}$$

$$\begin{aligned}
\text{Se } \Delta t \le \text{Tempo de deriva} &\implies \textbf{Aceita como Volta de Drift } (\text{isDrift} = \text{true}) \\
\text{Se } \Delta t > \text{Tempo de deriva} &\implies \textbf{Rejeitada e ignorada}
\end{aligned}$$

- **Por que um Limite de Tempo de Deriva é Essencial**:
    - **Justiça com Carros em Embalo**: Um carro que estava a poucos centímetros da linha de chegada ao soar a bandeira merece a volta se o seu embalo o levar a cruzar o sensor instantes depois.
    - **Prevenção de Voltas Falsas por Fiscais de Pista**: Sem um limite rígido, um fiscal recolocando um carro capotado na fenda poderia acidentalmente empurrá-lo sobre o sensor segundos ou minutos depois, concedendo uma volta indevida.
- **Recomendações Práticas**:
    - **Pistas sem Relés de Corrente**: Se a sua pista não possuir relés para cortar a corrente, **o Tempo de deriva deve ser definido como `0` (0.0s)** (nenhuma volta de drift). Como a energia nunca cai, os carros podem continuar andando sob tração; qualquer janela de deriva diferente de zero contaria erroneamente essas voltas tracionadas como voltas de drift.
    - **Carros com Ímã (HO, 1/32 com ímã de tração)**: O forte efeito magnético contra os trilhos de aço freia os carros muito rápido. Recomendado: `0.3` a `0.8` segundos.
    - **Carros sem Ímã / Categorias Pesadas (1/24, pistas de madeira)**: Elevada inércia e rolamento livre sem freio magnético permitem longos deslizamentos. Recomendado: `1.0` a `2.5` segundos.
    - **Desativado (`0.0s`)**: Desativa totalmente as voltas de drift; qualquer passagem sem energia é descartada.

##### Opção 2: Excluir voltas com drift dos recordes (`adjust_drift_laps`)
- **Tipo de Configuração**: Caixa de seleção (`true` / `false`).
- **Valor Padrão**: Desativado (`false`).
- **Descrição**: Determina se voltas que envolveram qualquer modalidade de drift têm permissão para concorrer a recordes pessoais, de bateria, de corrida ou de pista.

Ao término de uma volta, o sistema avalia:

$$\text{driftInvolved} = \text{isDrift} \lor \text{hasDriftTime}$$

$$\text{countTowardsRecords} = \neg(\text{adjust\_drift\_laps} \land \text{driftInvolved})$$

- **Quando ativado (`true`)**:
    - Qualquer volta com drift envolvido – seja uma **Volta de Drift** (`isDrift = true`) OU uma **Volta com Drift Envolvido** (por interrupção ou transição entre baterias) – é desqualificada para recordes (`countTowardsRecords = false`).
    - A volta é excluída de:
        1. **Melhor Volta Pessoal do Piloto (`bestLapTime`)**: A marca pessoal não é atualizada.
        2. **Melhor Volta da Bateria**: Não é computada como a volta mais rápida da bateria atual.
        3. **Melhor Volta da Corrida**: Não é computada como a volta mais rápida da corrida.
        4. **Recordes de Pista e de Calha**: Fica de fora das tabelas históricas de recordes.
        5. **Anúncios de Áudio de Recorde**: Locuções comemorativas de recorde e voltas rápidas são suprimidas.
    - **Princípio Fundamental**: A volta **continua contando a 100% para a contagem de voltas do piloto, a posição na bateria e a classificação final da corrida**. Apenas o status de recorde é negado.
- **Quando desativado (`false`)**:
    - Qualquer volta que atenda ao filtro de tempo mínimo pode registrar recordes, mesmo que tenha atravessado uma bandeira amarela ou tenha sido completada por inércia sem energia.
- **Por que Campeonatos Oficiais Ativam Esta Opção**:
    - Voltas interrompidas alteram as temperaturas de motores e pneus; reacelerar a partir da inércia zero diverge de uma volta lançada a plena potência sob bandeira verde.
    - Cruzar a linha por inércia também reflete uma dinâmica anômala de desaceleração.
    - Esta opção garante que os recordes da pista representem unicamente voltas limpas, contínuas e em velocidade máxima de competição.

---

#### Tabela Comparativa de Resumo

| Característica / Comportamento | Volta Normal sob Bandeira Verde | Volta de Drift (`isDrift = true`) | Volta com Drift Envolvido (`hasDriftTime = true`, `isDrift = false`) |
| :--- | :--- | :--- | :--- |
| **Energia na Pista ao Cruzar o Sensor** | **LIGADA** (Bandeira Verde) | **DESLIGADA** (Amarela, Fim Bateria/Corrida) | **LIGADA** (Bandeira Verde) |
| **Condição de Disparo do Sensor** | Sob tração em ritmo de corrida | Por inércia dentro do `drift_time` | Sob tração após pausa ou transição de bateria |
| **Flag de Dados `isDrift`** | `false` | `true` | `false` |
| **Estado Interno `driftInvolved`** | `false` | `true` | `true` |
| **Badge na Tela de Corrida** | Nenhum | Badge **`DRIFT`** na coluna da calha | Nenhum |
| **Notificação Sonora** | Som normal de volta / recorde | **Som de volta de drift** (`urgent`) | Som normal (sem anúncio de drift) |
| **Conta para Total de Voltas & Classificação** | **Sim** (crédito total) | **Sim** (crédito total) | **Sim** (crédito total) |
| **Válida para Recordes (`adjust_drift_laps` = DESATIVADO)** | **Sim** | **Sim** (se mais rápida) | **Sim** (se mais rápida) |
| **Válida para Recordes (`adjust_drift_laps` = ATIVADO)** | **Sim** | **Excluída / Desqualificada** | **Excluída / Desqualificada** |

---

## Formato do treino {: #practice-format }

Ligue **Practice** no seletor do cabeçalho da seção e escolha como o treino funciona:

- **Treino livre**: Uma sessão. Não precisa de pilotos: qualquer um pode usar qualquer pista.
    - **Continuar até eu parar**: Desligue para encerrar a sessão após um tempo fixo.
- **Sessões por pilotos**: Várias sessões com uma pausa entre elas. Os pilotos escolhidos se revezam.
    - **Continuar até eu parar**: após cada pausa começa uma nova sessão, até você encerrar a corrida. Caso contrário, você define o número de sessões.
    - **Quem corre e quando**: Os pilotos ocupam as pistas na ordem da preparação do dia de corrida.
    - **Os pilotos mudam de pista**: Ligado: todos correm em cada pista. Desligado: os pilotos ficam na sua pista e quem espera reveza.
    - **Pausa entre sessões**: Tempo auto-avanço (s), Tempo auto-início (s). Com 0, espera pelo seu clique.

São as mesmas configurações de Baterias e Pontuação: uma mudança aqui aparece lá também. Num treino, 0 repetições significa ilimitado.

Um treino pode começar sem pilotos. Pistas sem piloto se chamam Lane 1, Lane 2 etc. e contam voltas. Clique no número de uma pista na tela de corrida para pôr um piloto; durante uma pausa, vale para a próxima sessão.

Todas as pistas emitem sons, mesmo sem piloto. Escolha os sons em Substituições de áudio do piloto.

---

## Opções de bateria {: #heat-options }

O acordeão de Opções de bateria configura os tempos automatizados, ciclos de corrida e sequência de rotação:

- **Tempo de avanço automático (s)**: Segundos de espera após o término de uma bateria antes de avançar automaticamente para a próxima.
- **Tempo de resfriamento para avanço (s)** (`auto_advance_warmup_time`): Duração com energia na pista no **final do avanço automático**, logo antes de passar para a próxima bateria.
- **Tempo de largada automática (s)**: Atraso de contagem regressiva antes de iniciar automaticamente a próxima bateria.
- **Tempo de aquecimento para largada (s)** (`auto_start_warmup_time`): Duração com energia na pista no **início da largada automática**, antes da energia ser desligada para a contagem de largada.
- **Contar voltas no aquecimento/resfriamento** (`allow_warmup_lap_counting`): Controla se voltas são registradas (ativado por padrão). Elas atualizam apenas a tela da bateria e nunca contam para a pontuação da bateria, classificação geral ou recordes.

### Tempos de aquecimento e resfriamento {: #warmup-cooldown-timing }

Durante o **aquecimento (Warmup)** e o **resfriamento (Cooldown)**, a **energia da pista permanece ligada** para que os pilotos possam treinar sem que as voltas contem para a pontuação da bateria, classificação geral ou recordes:

- O **tempo de resfriamento** ocorre no **final do avanço automático** (logo antes de avançar para a bateria seguinte).
- O **tempo de aquecimento** ocorre no **início da largada automática** (logo após avançar, antes da contagem de largada).
- **Período contínuo de treino:** Usados em conjunto, criam um **período contínuo com energia na pista** entre baterias para os pilotos praticarem sem afetar a pontuação.
- **Passagens por bateria**: Especifica quantas vezes cada piloto completa o ciclo inteiro de baterias.
- **Baterias invertidas**: Inverte a sequência programada das baterias para correr em ordem contrária.
- **Os carros ficam na sua pista (IROC)**: desligado por padrão. Cada carro fica na sua pista a corrida toda e os pilotos rodam pelas pistas. Você escolhe o carro de cada pista na preparação do dia de corrida, e os resultados mostram que piloto correu com que carro. Só é útil quando a [base de dados de slotcars](car-editor.md) tem carros. Veja [Os carros ficam na sua pista](car-editor.md#cars-in-lanes).
- **Seleção de pista do piloto**: Controla se a tela Modificar Baterias (Modify Heats) abre automaticamente no modo Escolha de Pista para os pilotos escolherem suas pistas:
    - **Ativado**: Abre automaticamente a tela de modificação no modo Escolha de Pista sempre que escolhas de pista forem necessárias (no início da corrida para corridas padrão e corridas apenas por grupos, e no início de cada etapa ou grupo em corridas escalonadas). Em corridas apenas por grupos sem etapas, todos os grupos concluem suas escolhas de pista no início da corrida usando as abas de grupo (que mostram quais grupos estão concluídos ou ainda precisam escolher), evitando reabrir a tela na primeira bateria dos grupos seguintes. Os pilotos selecionam sua pista de largada (ou posição de espera) na ordem de qualificação/chaveamento, e todas as baterias daquele conjunto são geradas a partir de suas escolhas.
    - **Desativado** (Padrão): As baterias ocorrem na rotação padrão sem abrir a tela de Escolha de Pista.
    - **Interação com temporizador de início automático**: Quando a seleção de pista está ativa, o temporizador de início automático continua a contagem regressiva normalmente com a tela aberta. Se o temporizador expirar enquanto a tela estiver aberta, o início automático não dispara; após fechar a tela, o usuário inicia a bateria manualmente.
---

## Regras de pontuação {: #scoring-rules }

#### Ajustes de Voltas e Tempo (Impacto nas Classificações e Métricas)

- **Método de classificação da bateria**: Classifique os pilotos em cada bateria por **Mais voltas**, **Volta mais rápida** ou **Tempo total mais rápido**, com desempates configuráveis.
- **Método de término**: Define como o final de uma bateria é determinado (por **Contagem de voltas** ou **Tempo** decorrido em segundos).
- **Permitir chegada**: Escolha como os carros concluem suas voltas quando o líder termina ou o tempo se esgota (por exemplo, término imediato, permitir que todos terminem, volta única ou crédito de segmentos automáticos). Consulte [Modos de permitir chegada e cálculo automático de segmentos](#allow-finish-options) abaixo para detalhes completos.
- **Método de classificação geral**: Classifique a classificação geral da corrida em todas as baterias por **Contagem de voltas**, **Volta mais rápida**, **Tempo total**, **Média de voltas** ou **Pontos**, com desempates personalizáveis (incluindo **Contagem de voltas**) e baterias descartadas.
- **Avanço por degraus (Step-Up)**: Configura uma corrida progressiva em escada. O padrão é `0` (desativado). Com valores $S > 0$, as baterias são divididas em degraus progressivos onde pilotos dos degraus superiores aguardam os classificados promovidos dos degraus inferiores.

### Corridas em Escada (Step-Up)

Quando o **Avanço por degraus (Step-Up)** é configurado com um valor inteiro positivo ($S > 0$), o Race Coordinator AI reorganiza as baterias e classificações em uma escada progressiva:

- **Degraus da escada**: Os pilotos são distribuídos em degraus de acordo com sua colocação inicial. Os pilotos de menor colocação competem no Degrau 1 (o degrau inferior).
- **Distribuição dos pilotos**:
  - O degrau inferior contém entre 2 e o número de pistas do circuito ($2 \le N_{bottom} \le L$) pilotos.
  - Cada degrau superior subsequente contém $L - S$ pilotos designados e $S$ vagas de avanço reservadas para os classificados do degrau anterior.
  - O degrau superior representa a Final, onde os melhores classificados aguardam os qualificados promovidos.
- **Rotações completas por degrau**: Cada degrau executa a rotação completa de baterias conforme configurada para a corrida (por exemplo, Round Robin ou rotação personalizada).
- **Avanço e reinício de pontuação**: Ao término de um degrau (marcado pela bateria limite do degrau), os $S$ melhores pilotos avançam para o próximo degrau. As estatísticas gerais dos promovidos são zeradas: apenas as baterias do degrau mais alto alcançado contam para a classificação geral final.
- **Classificação geral em níveis**: Pilotos de degraus inferiores nunca podem ficar à frente de pilotos de degraus superiores na classificação geral final, independentemente de voltas ou tempos individuais. O vencedor do degrau final é o vencedor da corrida.
- **Corridas por grupos**: Em corridas por grupos com avanço habilitado, cada grupo sobe sua própria escada de forma independente.
- **Suporte em Modificar baterias**: Na tela Modificar baterias, os pilotos promovidos e as atribuições de grupo podem ser isolados usando **guias de filtro de Grupo e Etapa**, os limites de degrau podem ser inspecionados e alternados, e as baterias podem ser reatribuídas entre grupos por meio de listas suspensas de seleção personalizada.

### Modos de permitir chegada e cálculo automático de segmentos {: #allow-finish-options }

A opção **Permitir chegada** define o comportamento dos carros quando uma bateria atinge a sua condição primária de encerramento: quando o piloto líder atinge o número de voltas estipulado (em corridas **por voltas**) ou quando o temporizador regressivo atinge zero (em corridas **por tempo**).

Nas diversas modalidades de slot car, os regulamentos e clubes tratam o final de bateria de maneiras diferentes. Alguns cortam a energia da pista instantaneamente, deixando os carros onde pararem. Outros permitem que os retardatários completem sua volta atual, ou atribuem frações de volta com base em segmentos físicos demarcados na pista (como em corridas comerciais por segmentos). O Race Coordinator AI oferece suporte a cinco modos distintos de **Permitir chegada**, incluindo dois modos avançados que **calculam segmentos fracionários automaticamente sem exigir inspeções manuais na pista**:

```
+---------------------------------------------------------------------------------+
| Permitir chegada: [ Permitir chegada (volta única) (segm. automáticos)        v]|
|   - Não permitir chegada                                                        |
|   - Permitir chegada                                                            |
|   - Permitir chegada (volta única)                                              |
|   - Não permitir chegada (segmentos automáticos)                                |
|   - Permitir chegada (volta única) (segmentos automáticos)                      |
+---------------------------------------------------------------------------------+
```

#### Os cinco modos de permitir chegada

##### 1. Não permitir chegada (`None`)
- **Conceito principal**: A bateria se encerra instantaneamente para todos os pilotos no exato milissegundo em que a condição de chegada é atingida.
- **Baterias por voltas**: Assim que o primeiro piloto cruza a linha completando a quantidade de voltas prevista (`finish_value`), a energia principal da pista é cortada imediatamente para todas as fendas. Os pilotos que vêm atrás mantêm apenas as voltas completas cruzadas antes do corte de energia.
- **Baterias por tempo**: Quando o cronômetro atinge zero (`raceTime <= 0`), a energia é cortada de imediato. Apenas as voltas completas concluídas antes do tempo expirar (ou voltas por inércia aceitas dentro da janela `drift_time`) são computadas.
- **Energia da pista**: O relé geral desliga todas as fendas simultaneamente.
- **Segmentos automáticos**: Nenhum (`0.0`). Sem crédito por frações de volta.

##### 2. Permitir chegada (`Allow`)
- **Conceito principal**: Todos os pilotos ativos têm permissão para completar a distância ou volta programada integralmente.
- **Baterias por voltas**: Quando o líder completa as voltas programadas, a energia da sua fenda individual é desligada (**OFF**), a fenda exibe a bandeira vermelha de **Piloto na chegada** e um aviso de voz alerta o piloto. A energia permanece ligada (**ON**) para as demais fendas ativas. Os retardatários continuam correndo até atingirem também a meta total de voltas. Conforme cada um completa a distância, sua fenda é desligada. Quando todos cruzarem a linha de chegada, a energia geral é desligada e a bateria se encerra.
- **Baterias por tempo**: Ao expirar o tempo, a energia permanece ligada em todas as fendas. Os pilotos continuam até cruzarem a linha de chegada para fechar a volta em curso. Ao cruzar, a volta é computada como volta completa, a fenda se desliga e o piloto é marcado como concluído.
- **Energia da pista**: Requer relés individuais por fenda para desligar cada pista de forma independente.
- **Segmentos automáticos**: Nenhum (`0.0`). Todas as voltas computadas são voltas físicas inteiras.

##### 3. Permitir chegada (volta única) (`SingleLap`)
- **Conceito principal**: Ao ocorrer a condição de chegada, todos os pilotos ativos restantes podem completar **apenas a volta que já iniciaram** (mais uma passagem pelo sensor) e devem parar em seguida.
- **Baterias por voltas**: O líder completa a distância e encerra (sua fenda desliga). Os demais pilotos podem completar sua volta *atual*. Ao cruzarem a linha de chegada na próxima oportunidade, essa volta é computada como **volta completa**, a fenda desliga e o piloto é registrado na chegada.
- **Baterias por tempo**: Ao esgotar o tempo, a energia permanece ligada. Cada piloto segue até cruzar a linha de chegada mais uma vez para fechar a volta atual, computada integralmente.
- **Energia da pista**: Desligamento individual por fenda na passagem pela linha de chegada.
- **Segmentos automáticos**: Nenhum (`0.0`). A volta de chegada conta como 1.0 volta completa.

##### 4. Não permitir chegada (segmentos automáticos) (`NoneAutoSegments`)
- **Conceito principal**: A energia da pista é cortada imediatamente, mas os pilotos retardatários recebem **automaticamente créditos de voltas fracionárias (segmentos automáticos)** proporcionais ao quanto haviam percorrido em sua volta inacabada!
- **Baterias por voltas**: No instante em que o líder vence, a energia cai de imediato. O servidor calcula os segmentos automáticos de cada retardatário com base no tempo decorrido na sua última volta.
- **Baterias por tempo**: No momento em que o relógio bate zero, a energia cai de imediato. O servidor calcula os segmentos automáticos de cada piloto com base no tempo decorrido antes de o cronômetro zerar.
- **Energia da pista**: O relé geral corta a energia de todas as fendas imediatamente.
- **Segmentos sob bandeira amarela / pausa**: Durante uma pausa de bandeira amarela em corrida, o servidor calcula e transmite segmentos temporários para atualizar o placar em tempo real, refletindo a posição física onde os carros pararam na pista. Ao reiniciar sob bandeira verde, esses segmentos temporários são removidos. Se a bateria for pulada durante a pausa, os segmentos são preservados para o resultado final.

##### 5. Permitir chegada (volta única) (segmentos automáticos) (`SingleLapAutoSegments`)
- **Conceito principal**: A combinação perfeita! Elimina a necessidade de caminhar pela pista para conferir posições e permite que os carros voltem em segurança com tração até a linha de chegada:
  1. No instante exato em que a condição de chegada ocorre (tempo esgotado ou vitória do líder), o Race Coordinator AI **congela e captura o tempo parcial exato** de cada piloto ativo na pista.
  2. A energia principal da pista **permanece LIGADA (ON)**.
  3. Os pilotos continuam correndo sob tração por **uma volta final de desaceleração e chegada** de volta à linha de chegada.
  4. Quando cada piloto passa pelo sensor de chegada:
     - A passagem **NÃO** é computada como uma volta completa (`lapCount` não aumenta).
     - O servidor utiliza o tempo parcial congelado para calcular e creditar os **segmentos fracionários automáticos** ($\text{Auto-Calculated Laps}$).
     - A energia daquela fenda específica é desligada (**OFF**), a bandeira passa para **Piloto na chegada** (Vermelha) e o carro para em segurança após a linha.
     - Os retardatários continuam correndo até cruzarem também a linha e receberem seus créditos de segmentos.
  5. Quando todos os pilotos ativos tiverem cruzado a linha, a energia geral é desligada e a bateria se conclui.
- **Benefícios para os clubes**:
  - Os carros nunca ficam parados em trechos inacessíveis, túneis ou pontes.
  - Ninguém precisa percorrer a pista com prancheta lendo adesivos de marcação.
  - A classificação incorpora frações de volta exatas sem atrasos ou erros humanos de anotação.
- **Bandeira amarela durante a volta de chegada**: Se houver uma pausa durante a volta de chegada, o tempo de corrida permanece congelado em `0.0s`, a bandeira quadriculada é mantida e as fendas já finalizadas permanecem desligadas. No reinício, a energia retorna apenas para as fendas que ainda estão em pista.

---

#### Mecânica do cálculo automático de segmentos {: #auto-segments }

Nas competições com pontuação por segmentos, a pontuação final de um piloto consiste em suas voltas completas somadas à fração de pista percorrida na sua última volta (ex.: $142{,}65\text{ voltas}$).

##### Fórmula matemática

O Race Coordinator AI calcula a pontuação fracionária no servidor:

$$\text{Auto-Calculated Laps} = \frac{\text{Tempo Parcial}}{\text{Tempo da Volta Mediana}}$$

Onde:
- **$\text{Tempo Parcial}$**:
  - Em `NoneAutoSegments`: O tempo em que o carro esteve rodando na volta incompleta até a queda de energia ($\text{timeSinceLastLap}$, ajustado por qualquer excesso de tempo: $\max(0, \text{timeSinceLastLap} - \text{overshoot})$).
  - Em `SingleLapAutoSegments`: O tempo exato congelado no milissegundo em que a condição de chegada foi acionada ($\text{capturedPartialLapTime}$).
- **$\text{Tempo da Volta Mediana}$**: A mediana matemática de todos os tempos de volta físicos válidos registrados por aquele piloto naquela fenda durante a bateria atual.

##### Por que a volta mediana? (Proteção contra anomalias)

O Race Coordinator AI adota a **mediana** em vez da média ou da volta mais rápida:
- **Imune a batidas e interrupções**: Uma saída de pista de 15 segundos aumentaria artificialmente a média, subestimando a distância percorrida.
- **Imune a voltas excepcionais isoladas**: A volta *mais rápida* representa um pico momentâneo que não reflete o ritmo de corrida sustentado.
- **Ritmo de referência genuíno**: A mediana expressa com exatidão o ritmo habitual do piloto naquela fenda, fornecendo uma estimativa precisa da posição real do carro no traçado.

##### Regras de delimitação e segurança

1. **Limite superior em `0.99`**:
   $$\text{Auto-Calculated Laps} \le 0{,}99$$
   Mesmo se um carro demorar mais que o seu tempo mediano (por rodar pouco antes do fim), o valor é limitado a **`0,99`**. Uma volta inteira ($1{,}00$) nunca pode ser concedida sem passagem física pelo sensor.
2. **Limite inferior em `0.0`**:
   $$\text{Auto-Calculated Laps} \ge 0{,}0$$
   Valores negativos são impedidos.
3. **Sem voltas anteriores / Mediana $\le 0$**:
   Se não houver voltas válidas registradas ($\text{Mediana} \le 0$), o valor é seguro em `0,0`.
4. **Pilotos já finalizados**:
   Pilotos que completaram a distância total da prova recebem `0,0` segmentos.

##### Conversão para seções de pista

No **Editor de pistas**, é possível configurar o **Número de seções de pista** (`numTrackSections`, padrão `100`), correspondendo às marcações de segmentos na superfície da pista:

$$\text{Auto Segments} = \text{round}(\text{Auto-Calculated Laps} \times \text{numTrackSections})$$

Em uma pista com $100$ seções, o valor de $0{,}452$ voltas equivale a **$45\text{ segmentos}$** (exibido como `45 (0,45 voltas)`).

##### Total de voltas ajustadas

$$\text{Voltas ajustadas} = \text{Voltas físicas} + \text{Voltas de penalidade} + \text{Voltas do usuário} + \text{Segmentos automáticos}$$

---

#### Tabela comparativa dos modos de permitir chegada

| Opção | Enum / Valor | Energia no acionamento da chegada | Ação na volta final | Crédito no contador de voltas | Segmentos automáticos | Uso típico |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Não permitir chegada** | `None` | **Corte imediato** (Geral) | Carros param por inércia | Nenhum (apenas voltas completas) | Nenhum (`0.0`) | Corridas sprint, baterias por tempo de morte súbita |
| **Permitir chegada** | `Allow` | **Corte por fenda** ao completar meta | Continuar até completar distância/tempo | Volta completa (+1 volta) | Nenhum (`0.0`) | Baterias de mesma distância, tomadas de tempo |
| **Permitir chegada (volta única)** | `SingleLap` | **Corte por fenda** ao cruzar meta | Completar apenas a volta atual | Volta completa (+1 volta) | Nenhum (`0.0`) | Volta final no estilo NASCAR |
| **Não permitir (seg. automáticos)** | `NoneAutoSegments` | **Corte imediato** (Geral) | Carros param por inércia | Nenhum (apenas voltas completas) | **Sim** ($\text{Tempo parcial} / \text{Mediana}$) | Corridas por segmentos com corte de energia imediato |
| **Permitir (volta única) (seg. autom.)** | `SingleLapAutoSegments` | **Permanece ON**; corte por fenda | 1 volta de chegada até a meta | **Não** (`lapCount` inalterado) | **Sim** ($\text{Tempo congelado} / \text{Mediana}$) | Slot car moderno por segmentos (sem conferência a pé) |

---

### Configurações de Temporizador
- **Atraso de Início / Reinício**: Segundos de contagem regressiva prévia.
- **Tempo Mínimo de Volta**: Tempo mínimo permitido para filtrar acionamentos falsos de sensores.
- **Tempo de Drift**: Janela de detecção para deslizamento de carros sobre a linha de chegada.
- **Iniciar Atrás do Sensor**: Exige que os carros comecem atrás do sensor na volta zero.

---

## Pontuação por pontos {: #points-scoring }

O expansor de Pontuação por pontos configura a pontuação geral da corrida baseada em pontos. Quando o método de classificação geral está definido como **Pontos**, os pilotos acumulam pontos em cada bateria conforme sua posição de chegada e critérios de bônus, e a classificação geral é definida pelo total de pontos.

> [!NOTE]
> Este expansor só fica habilitado quando o **Método de classificação geral** está definido como **Pontos**. Quando qualquer outro método de classificação estiver selecionado, o expansor fica desabilitado com o aviso "Não é uma corrida por pontos".

- **Pontos por posição na bateria**: Defina os pontos atribuídos para as posições de chegada (ou por fresta/pista) em cada bateria individual (ex.: 3 pontos para 1º, 2 para 2º, 1 para 3º, 0 para 4º).
- **Bônus gerais**:
    - *Volta mais rápida*: Pontos de bônus concedidos ao piloto com a volta mais rápida individual em toda a corrida.
    - *Volta mais rápida por fresta*: Pontos de bônus concedidos ao piloto mais rápido em cada fresta/pista individual.
    - *Liderou uma volta*: Pontos de bônus concedidos por liderar ao menos uma volta durante a corrida.
    - *Mais voltas lideradas*: Pontos de bônus concedidos ao piloto que liderou o maior número de voltas no total.
    - *Limite de um bônus*: Restringe cada piloto a no máximo um bônus geral (o de maior valor).
- **Bônus por bateria**:
    - *% de transferência*: Porcentagem das voltas da bateria adicionada à pontuação da bateria.
    - *Volta mais rápida*: Pontos de bônus concedidos pela volta mais rápida em uma bateria.
    - *Liderou uma volta*: Pontos de bônus concedidos por liderar uma volta na bateria.
    - *Mais voltas lideradas*: Pontos de bônus concedidos por liderar a maioria das voltas na bateria.
    - *Limite de um bônus*: Restringe cada piloto a no máximo um bônus por bateria.
- **Desempates**: Quando pilotos terminam empatados em pontos totais, o desempate é realizado por critérios configuráveis, incluindo **Contagem de voltas**, **Tempo de volta mais rápida**, **Tempo médio de volta**, **Tempo mediano de volta** e **Tempo total**.

---

## Grupos {: #groups-and-stages }

A secção **Grupos** divide os pilotos em grupos de corrida independentes (por exemplo, classes ou séries A/B). Os pilotos de cada grupo disputam as suas próprias baterias segundo a rotação configurada, sem competir diretamente na pista contra pilotos de outros grupos:

- **Ativar grupos**: Ativa ou desativa a divisão em grupos para a corrida.
- **Máximo de grupos**: Define o número máximo de grupos permitidos para a corrida.
- **Mín. Avanço**: Coloca automaticamente os melhores pilotos de cada grupo no topo da classificação geral.
- **Equilibrar Sementes**: Distribui automaticamente os pilotos classificados de forma equilibrada entre todos os grupos.
- **Permitir frestas vazias**: Permite baterias com frestas/pistas desocupadas quando os grupos não preenchem todas as frestas da pista.
- **Forçar múltiplo do máximo**: Garante que o total de baterias seja disputado em múltiplos da capacidade máxima do grupo.
- **Intercalar Mangas de Grupo**: Alterna as baterias entre diferentes grupos em vez de concluir um grupo inteiro antes de iniciar o próximo.
- **Nomes dos grupos**: Atribui nomes personalizados a cada grupo (ex.: Pro, Semi-Pro, Grupo A/B/C).

---

## Métodos de largada {: #start-methods }

Ative **Bandeira amarela em movimento** para iniciar uma neutralização com o botão principal, qualquer botão de pista, o widget Track Call ou a barra de espaço. O cronômetro e a contagem de voltas continuam. Use o botão principal, o widget ou a barra de espaço para voltar à bandeira verde. Use **Pausar** no menu Controle da corrida para cortar a alimentação. A pista continua energizada durante a neutralização e os pilotos reduzem a velocidade por conta própria.

Ao encerrar a bandeira amarela, o RC AI faz primeiro uma contagem regressiva até o verde. O banner mostra os segundos restantes, as bandeiras amarelas continuam e a bateria segue. Ajuste a duração em **Contagem regressiva até o verde (s)**; com `0` volta direto ao verde. Uma chamada de pista durante a contagem mantém a amarela.

O acordeão de Métodos de largada configura o início das baterias, posicionamento dos carros na pista e penalidades:

- **Tempo de largada / reinício (s)**: Duração da contagem regressiva antes de iniciar ou reiniciar uma bateria.
- **Atraso aleatório (s)**: Atraso aleatório adicionado à contagem para evitar antecipação ao sinal verde.
- **Largada atrás do sensor**: Exige que os carros fiquem posicionados atrás do sensor de chegada na volta zero.
- **Largada na posição atual**: Permite retomar a corrida a partir da posição física atual na pista após uma pausa.
- **Largadas lançadas**: Mantém a energia ligada na pista para acelerar imediatamente ao término da contagem.
- **Reiniciar em queima de largada**: Interrompe e reinicia automaticamente a contagem ao detectar queima de largada.
- **Penalidades por queima de largada**: Deduções de volta ou penalidades de tempo para quem queimar a largada.
---

## Opções de corrida em equipe {: #team-racing }

O acordeão de Opções de corrida em equipe habilita formatos de endurance com múltiplos pilotos por equipe:

- **Modo corrida em equipe**: Ativa pontuação por equipe na qual os pilotos compartilham as baterias.
- **Estratégia de revezamento de pilotos**: Alterna automaticamente os pilotos em round-robin ao longo das baterias.
- **Trocas de piloto durante a bateria**: Permite a troca de pilotos durante paradas nos boxes ou em voltas pré-definidas.
- **Limites de turno (stints)**: Tempos mínimos e máximos de condução por piloto para garantir participação equilibrada.
- **Trocas obrigatórias**: Exige um número mínimo de pit stops e trocas de piloto por bateria ou corrida.

---

## Editor de corridas - Simulação de combustível analógico {: #analog-fuel-simulation }

O combustível analógico simula o consumo **por volta**. Como as pistas analógicas detetam os carros na passagem pelos sensores de cronometragem da linha de meta, o combustível é calculado e deduzido sempre que uma volta é concluída.

#### Opções de configuração

- **Ativar combustível analógico**: Interruptor principal da monitorização analógica. Quando desmarcado, a simulação de combustível é desativada para a corrida e os carros correm sem restrições.
- **Tipo de consumo de combustível**: Determina a curva matemática utilizada para calcular o consumo com base no ritmo por volta:
    - **Linear**: O consumo varia linearmente com o tempo de volta. Voltas mais rápidas queimam mais combustível, enquanto voltas duas vezes mais lentas consomem metade do combustível base.
    - **Quadrático**: O consumo varia com o inverso do quadrado do tempo de volta, penalizando fortemente voltas muito rápidas.
    - **Cúbico**: O consumo sobe abruptamente em voltas rápidas, penalizando severamente os pilotos que arriscam à procura de voltas recorde.
    - **Curva personalizada**: Permite modelar interativamente a curva ponto a ponto diretamente no gráfico SVG.
- **Tempo mais rápido (s)**: O tempo de volta mais rápido esperado para a pista e categoria de carros (em segundos).
- **Tempo mais lento (s)**: O tempo de volta mais lento (em segundos) para o consumo mínimo de combustível.
- **Consumo máx. de combustível por volta mais rápida**: Unidades de combustível consumidas por volta ao conduzir no **Tempo mais rápido** ou mais rápido.
- **Consumo mín. de combustível por volta mais lenta**: Unidades de combustível consumidas por volta ao conduzir no **Tempo mais lento** ou mais lento.
    - Para tempos de volta entre o tempo mais rápido e o tempo mais lento, o consumo varia de forma suave de acordo com o **Tipo de consumo** selecionado (Linear, Quadrático, Cúbico ou Curva personalizada).
- **Capacidade**: O volume total do depósito de combustível em unidades arbitrárias (por exemplo, 100).
- **Nível inicial (%)**: Percentagem de capacidade disponível no depósito no início de uma manga (por exemplo, 100% para depósito cheio, ou menos para mangas de sprint ou handicap).
- **Taxa de reabastecimento (%/s)**: Velocidade a que o combustível é reposto durante uma paragem nas boxes, expressa em percentagem da capacidade total do depósito reposta por segundo.
- **Atraso de paragem nas boxes (s)**: Tempo de paragem obrigatório em segundos antes de começar o reabastecimento após a entrada na linha de boxes.
- **Repor combustível no início da manga**:
    - **Ativado**: O nível de combustível de cada piloto é reposto para o **Nível inicial** configurado no arranque de cada manga.
    - **Desativado**: O combustível remanescente é transitado entre mangas ao longo das rotações, exigindo uma gestão estratégica durante toda a corrida.
- **Ação por falta de combustível**: Penalidade aplicada quando o combustível de um piloto chega a 0:
    - **Não contar voltas**: O carro continua em pista com corrente, mas as voltas efetuadas com o depósito vazio não são contabilizadas até que vá às boxes reabastecer.
    - **Terminar manga**: A manga termina de imediato para esse carro, a alimentação da calha é cortada e o piloto é classificado.
    - **Engasgamento de potência (Power Stutter)**: Simula o motor a falhar por falta de combustível através da interrupção e retoma rápida da alimentação da calha.
        - *Requer relés por calha*: Esta opção só está disponível se a interface da pista tiver relés de controlo de alimentação dedicados por calha.
        - **Tempo ligado (s)**: Duração durante a qual a alimentação da calha permanece ligada em cada impulso.
        - **Tempo desligado (s)**: Duração durante a qual a alimentação da calha permanece desligada em cada impulso.

#### Paragens nas boxes e tempo de corrida no combustível analógico

Para evitar que o tempo parado nas boxes seja interpretado como uma volta anormalmente lenta (o que reduziria erradamente o consumo calculado), o Race Coordinator AI contabiliza o **tempo acumulado de reabastecimento**. O tempo passado parado na linha de boxes é subtraído da duração total da volta antes de calcular o consumo:

$$\text{Tempo de corrida} = \text{Tempo de volta} - \text{Tempo acumulado de reabastecimento}$$

#### Pré-visualizações gráficas (Analógico)

- **Comparação simultânea multimodelo**: Todos os 3 modelos matemáticos predefinidos (**Linear**, **Quadrático** e **Cúbico**) são traçados simultaneamente em ambos os gráficos. O tipo selecionado é destacado a negrito com um brilho vibrante, enquanto os modelos restantes servem de linhas de referência atenuadas (~40% de opacidade).
- **Consumo de combustível por volta**: Exibe as unidades exatas consumidas ao longo do espetro de tempos de volta (do Tempo mais rápido ao Tempo mais lento). No modo Curva personalizada, os pontos de controlo e botões de reposição permitem remodelar a curva instantaneamente enquanto os 3 modelos base continuam visíveis para referência.
- **Tempo até paragem nas boxes**: Estima o tempo total de corrida (ou número de voltas) até esgotar o depósito a um ritmo constante em todos os modelos.
- **Legenda interativa e visibilidade**: Clique com o botão esquerdo em qualquer curva da legenda para a ativar ou desativar. Ocultar uma curva redimensiona dinamicamente as escalas dos eixos, permitindo inspecionar as restantes em maior detalhe.
- **Cartões flutuantes comparativos**: Passar o cursor pelos gráficos apresenta a telemetria comparativa de todas as curvas visíveis no ponto analisado, com amostras de cor, valores e o indicador `(Ativo)` no modelo selecionado.

---

---

## Editor de corridas - Simulação de combustível digital {: #digital-fuel-simulation }

O combustível digital simula o consumo **continuamente em tempo real** com base na telemetria de aceleração transmitida por comandos e descodificadores digitais.

#### Consumo contínuo baseado na aceleração

Ao contrário do analógico (que calcula o combustível apenas na linha de meta), o digital recalcula o consumo a cada pacote de telemetria recebido:

$$\text{Combustível consumido} = \text{Consumo por segundo} \times \Delta t$$

Pilotos com condução suave que desaceleram nas curvas consomem consideravelmente menos combustível do que aqueles que mantêm aceleração máxima nas retas.

#### Opções de configuração

- **Ativar combustível digital**: Interruptor principal da monitori

---

## Pontuação da temporada {: #season-scoring }

O acordeão de Pontuação da temporada define a distribuição de pontos para campeonatos:

- **Tabela de pontos por posição**: Atribua pontos para cada posição final (por exemplo, 25 para 1º, 18 para 2º, etc.).
- **Pontos por bateria**: Conceda opcionalmente pontos para resultados de baterias individuais além da classificação geral.
- **Pontos de bônus**:
    - *Volta mais rápida*: Pontos adicionais concedidos ao piloto com a melhor volta da corrida.
    - *Pole position*: Pontos de bônus pela melhor posição na qualificação.
    - *Mais voltas na liderança*: Pontos de bônus por liderar o maior número de voltas.
- **Totalização do campeonato**: Totalização automática de pontos da temporada com suporte ao descarte de piores resultados.

---

## Crash and Learn {: #crash-and-learn }

O painel **Crash and Learn (CNL)** configura regras e penalidades para saídas de pista (batidas) durante uma corrida:

- **Ativar Crash and Learn**: Ativa ou desativa o rastreamento. Quando desativado, todas as opções subordinadas ficam inativas.
- **Tempo de batida automático (segundos)**: Limiar de tempo de volta em segundos que aciona a detecção automática de batida. Defina como `0` para desativar.
- **Máximo de batidas**: Número de batidas permitidas antes da desqualificação (DQ). Por exemplo, se definido como `3`, o piloto é desqualificado na 4ª batida.
- **Pausar bateria ao bater**: Aciona automaticamente bandeira amarela (pausa) ao detectar batida automática ou acionar o botão de chamada de pista.
- **Permitir várias batidas por volta**: Permite registrar várias batidas na mesma volta se o tempo limite expirar novamente.
- **Redefinir batidas a cada bateria**: Redefine o contador de batidas para `0` no início de cada bateria.
- **Redefinir desqualificação a cada bateria**: Limpa o status de DQ na bateria seguinte e zera as batidas.
- **Penalidade de voltas por batida**: Voltas deduzidas da pontuação da bateria por cada batida.
- **Penalidade de tempo por batida (segundos)**: Tempo em segundos adicionado ao tempo total da bateria por cada batida.
- **Porcentagem de pontuação na desqualificação**: Porcentagem da pontuação creditada ao piloto desqualificado (padrão `100%`). Pilotos desqualificados ficam atrás dos não desqualificados na classificação.

---

## Inspeção técnica {: #tech-inspection-flags }

A secção **Inspeção técnica** marca nos resultados os pilotos que talvez mereçam uma inspeção técnica, para clubes que verificam carros em classes restritas. Um piloto marcado recebe uma **bandeira técnica** na última coluna dos resultados: uma bandeira preta com um disco laranja, como a que no automobilismo chama um carro às boxes; passe o rato por cima para ver qual regra disparou e por quanto. Está desativada por padrão, porque numa pista caseira muitas vezes um piloto está uma volta à frente.

- **Marcar pilotos para uma inspeção técnica nos resultados**: ativa as marcações. Desativada, as regras abaixo ficam inativas.
- **Mostrar as marcações também após cada bateria**: desligado por padrão: as marcações só aparecem quando a corrida termina, para que um piloto não veja uma marcação chegar e alivie na última bateria. Ligue para mostrá-las também após cada bateria, com a classificação até ali.
- **O líder muito à frente do 2.º**: marca o líder quando a vantagem sobre o 2.º é pelo menos esta parte da corrida (padrão `4`%). Numa corrida de 60 voltas, 3 voltas são 5%, por isso corridas de 40 e 60 voltas usam a mesma definição. Na mesma volta, a diferença de tempo é dividida pela volta média do 2.º. As diferenças mais atrás ficam para a regra de grande diferença.
- **Melhor volta muito mais rápida que as outras**: marca o piloto da melhor volta quando ela supera a segunda melhor volta por pelo menos a margem. Escolha um **Nível**: **Suave** (2,0% mais rápida), **Médio** (1,5%, padrão) ou **Rigoroso** (0,75%). Uma percentagem menor é mais rigorosa. Uma percentagem funciona igual em pistas curtas e longas. Com **% personalizada** e **Segundos personalizados** pode indicar a sua própria margem. Uma volta mais rápida abaixo de 60% da volta mediana do próprio piloto é ignorada: uma deteção falhada ou dupla encurtou essa volta.
- **Grupo da frente destacado do pelotão**: marca os primeiros pilotos como grupo (de 2 até ao **Maior grupo**, padrão `3`) quando o último deles está pelo menos esta parte da corrida à frente do piloto seguinte (padrão `4`%).
- **Grande diferença nos primeiros lugares**: marca um piloto nos primeiros lugares (até ao **Maior grupo**) que está pelo menos esta parte da corrida à frente do piloto seguinte (padrão `6`%), medida na volta média dos dois pilotos. Mais atrás, um carro rápido à frente de um lento não é motivo para o inspecionar.
- **Pilotos necessários para grupo da frente e grande diferença**: as regras do grupo da frente e da grande diferença só se aplicam com pelo menos este número de pilotos (padrão `6`). Num grupo pequeno, as diferenças devem-se sobretudo à habilidade dos pilotos.
- **Muito mais rápido do que nas suas corridas anteriores**: marca um piloto cuja volta mediana é pelo menos esta percentagem mais rápida do que o seu ritmo habitual (padrão `8`%). O seu ritmo habitual é a mediana das suas últimas 10 participações nesta corrida, e a verificação começa quando tiver **Corridas anteriores necessárias** (padrão `3`). Assim distingue-se um carro ou motor novo de um piloto que é simplesmente rápido. Se todo o grupo for mais rápido (pista limpa, mais aderência), a melhoria habitual dos outros é retirada primeiro. As equipas não são verificadas.

A página de resultados do piloto (clique no nome nos resultados) também mostra a bandeira técnica. Quando a regra da melhor volta dispara, essa volta recebe a bandeira técnica na lista de voltas, na página do piloto e nos resultados da bateria.

O ecrã de corrida não mostra a bandeira técnica por predefinição. Para a adicionar, coloque o elemento **Bandeira de inspeção técnica** numa coluna de pista com o Editor de UI, por exemplo num canto do contador de voltas. Aparece então quando a corrida termina, para que um comissário possa retirar o carro para inspeção. Com **Mostrar as marcações também após cada bateria** ligado, também aparece no fim de cada bateria e fica visível até a próxima começar. Durante uma bateria nunca é mostrada, porque as distâncias saltam enquanto os pilotos cruzam a linha.

As marcações só apontam números que merecem um olhar; não mudam os resultados.

---

## Exportação e importação de configuração de corrida {: #race-config-export-import }

A barra de ferramentas do Editor de corridas oferece recursos para exportar e importar configurações:

- **Exportar configuração**: Exporta o modelo de configuração atual (regras de pontuação, rotações, simulações de combustível, opções de largada e tabelas de pontos de temporada) para um arquivo `.rccfg.zip`.
- **Importar configuração**: Permite selecionar um arquivo `.rccfg.zip`. Se já existir uma corrida com o mesmo nome, um diálogo permite **Substituir** o modelo existente ou importá-lo com um sufixo renomeado automaticamente (`<nome>_1`). Observe que os pacotes de corrida concluídos (`.rcpack`) importados pelo Editor de temporadas ou pela janela Histórico de corridas também importam e reconciliam automaticamente sua configuração de corrida com as mesmas opções de resolução de conflitos (**Renomear automaticamente**, **Substituir** ou **Usar existente**).
---

## Imagens {: #media-images }

A seção **Imagens** configura todas as imagens da corrida (bandeiras, luzes de largada e medidor de combustível), herdadas automaticamente por quaisquer janelas abertas na tela de corrida:

- **Copiar e colar imagens e áudio**: Copie configurações de imagens e áudio entre corridas diretamente desta seção.

---

## Áudio {: #media-audio }

A seção **Áudio** configura os efeitos sonoros globais, avisos de voz (TTS) e conjuntos de áudio desta corrida. No modo de edição, selecione **Definir tudo como Nenhum** para silenciar todos os slots de áudio da corrida de uma só vez.

---

## Substituições de áudio do piloto {: #media-driver-audio }

A seção **Substituições de áudio do piloto** oferece as mesmas opções de substituição de áudio do piloto (voltas, recordes, trocas de liderança, penalidades, combustível, drift) disponíveis no [Editor de layouts](layout-editor.pt.md#driver-audio), definidas para esta corrida:

- **Herança padrão**: Espaços vazios herdam o perfil configurado no [Editor de pilotos](driver-editor.pt.md).
- **Precedência (`Piloto < Corrida < Layout`)**: As substituições da corrida se aplicam ao layout aberto e às janelas secundárias, a menos que o layout defina o mesmo espaço, caso em que a substituição do layout tem prioridade por espaço.
- **Ações em massa**: No modo de edição, selecione **Definir tudo como Nenhum** para silenciar todos os slots de áudio do piloto na corrida ou **Redefinir tudo** para restaurar a herança dos perfis individuais.
