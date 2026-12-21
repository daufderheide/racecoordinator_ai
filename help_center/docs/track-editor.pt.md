# Editor de Pistas

O **Editor de Pistas** é a interface central de configuração para modelar a sua pista de slot car física, personalizar as dimensões e cores das calhas e estabelecer a comunicação com o hardware de cronometragem, relés de corte de corrente, sensores e sistemas de iluminação visual.

O Race Coordinator AI integra uma avançada arquitetura multi-interface que permite a execução simultânea de múltiplos controladores de cronometragem e gestão (**Arduino**, **Trackmate**, **Phidget** e **DS**) numa única pista.

---

## Visão Geral & Gravação Automática

O Editor de Pistas disponibiliza uma interface unificada para selecionar, visualizar, configurar e testar as suas pistas de slot car:

- **Seletor de Pista**: Localizado no cabeçalho superior junto ao título da página, este menu suspenso lista todas as pistas configuradas e permite alternar rapidamente entre elas.
- **Modo Somente Leitura**: Por padrão, ao abrir o editor, as propriedades da pista, a disposição das calhas e as interfaces de hardware são exibidas no modo somente leitura. Os campos de formulário, a gestão de calhas e as ações de interface estão bloqueados para evitar alterações acidentais.
- **Modo de Edição**: Clicar no ícone **Editar** (lápis) na barra de ferramentas desbloqueia todos os controlos de configuração, reordenação de calhas e configuração de hardware. No modo de edição, o seletor de pistas permanece bloqueado para evitar sair acidentalmente de alterações não gravadas.
- **Gravação Automática Contínua**: À medida que faz alterações (renomear, ajustar dimensões de calhas, reordenar calhas ou alterar atribuições de pinos), as edições são automaticamente gravadas em segundo plano no servidor sem sair do modo de edição.
- **Concluir Edição**: Clicar no ícone **Concluir Edição** (marca de verificação) valida as alterações, assegura a sua persistência no servidor e regressa ao modo somente leitura.
- **Descartar Alterações**: Se tentar sair do editor com alterações não gravadas ou inválidas, uma caixa de diálogo solicita confirmação. O descarte reverte todas as modificações para a última versão gravada e restaura o modo somente leitura.

### Orientação {: #section-menu }

O Editor de Pistas funciona como o [Editor de Corridas](race-editor.md): o nome da pista, as pistas guardadas e um menu de secções ficam na coluna da esquerda, e as definições são cartões à direita, em dois grupos:

- **Pista:** Geral (setores e escala) e Pistas (as calhas).
- **Hardware:** Adicionar interface e, a seguir, um cartão para cada interface da pista, como **Arduino 1**. Aqui mapeia pinos e canais às funções da pista, configura tiras LED RGB endereçáveis e testa sensores e relés em tempo real.

Cada cartão mostra um resumo de uma linha no cabeçalho; clique no cabeçalho para abrir ou fechar o cartão. Clique numa secção do menu para a abrir e ir até ela; cada interface tem a sua própria entrada no menu.

A lista **Pistas guardadas** sob o nome da pista mostra todas as suas pistas. Clique numa pista para a abrir; se tiver alterações por guardar, é-lhe perguntado primeiro. Com mais de seis pistas aparece uma caixa de filtro, e a lista recolhe-se numa linha tal como o menu de secções.

Use o botão **«** no topo da coluna da esquerda para a recolher numa barra estreita e dar toda a largura aos cartões; **»** volta a mostrá-la. Cada editor com menu de secções memoriza esta escolha.

Todas as alterações efetuadas no Editor de Pistas são **automaticamente validadas e gravadas em tempo real**. Se for detetada uma configuração inválida (como um nome em branco ou duplicado, ou um pino obrigatório por atribuir), a gravação é temporariamente suspensa e avisos visuais destacam os campos que necessitam de correção.

---

## Configuração Geral da Pista {: #track-settings }

O nome da pista no topo da coluna da esquerda e o cartão **Geral** definem as propriedades fundamentais do seu circuito:

### Nome da Pista (Track Name)
O identificador exclusivo da sua pista na base de dados do Race Coordinator AI. Cada pista deve ter um nome distinto.

### Número de Seções de Pista (Number of Track Sections)
Define o número de segmentos em que a pista é dividida. Desempenha duas funções essenciais:

1. **Pontuação de Volta Parcial no Final da Manga**:
   - O valor padrão **100** representa uma divisão percentual, permitindo aos diretores de prova atribuir voltas parciais com duas casas decimais de precisão (ex.: $14{,}65$ voltas) com base na posição onde o carro imobiliza ao sinal de fim de manga.
   - Caso utilize marcos ou marcas físicas ao longo da pista, defina este número para a quantidade exata de marcas (ex.: 20 marcas numa pista de 18 metros). No final da manga, os comissários registam o número da marca mais próxima ultrapassada por cada carro.
2. **Cronometragem de Setores / Tempos Intermédios**:
   - Quando são configurados sensores de setor, este valor define a repartição lógica dos setores do circuito.

### Escala da Pista (Track Scale)
Selecione a escala física da pista no menu pendente:

- **1:1 (Escala Real)**
- **Escala 1:24** (Grandes slot cars comerciais / carroçarias rígidas)
- **Escala 1:32** (Padrão de clubes e pistas caseiras, Carrera, Scalextric, Policar)
- **Escala 1:43** (Pistas compactas analógicas e digitais)
- **Escala 1:64 (HO)** (Slot cars escala HO, AFX, Auto World, Tyco)

!!! info "Telemetria de Velocidade à Escala"
    O Race Coordinator AI utiliza a **Escala da Pista** em conjunto com o **Comprimento de cada Calha** para calcular velocidades à escala autênticas (em km/h ou mph) apresentadas nas tabelas de classificação, ecrãs de posto de piloto e exportações XLS.

---

## Configuração de Calhas (Lane Configuration) {: #lane-configuration }

O cartão **Pistas** permite personalizar a geometria, a ordem de partida na grelha e o aspeto visual de cada calha. As calhas ficam lado a lado; cada calha mostra o seu número e comprimento nas suas próprias cores, com os dois seletores de cor por baixo.

### Adicionar e Eliminar Calhas
- **Adicionar Calha (`+`)**: Clique no botão **`+`** no cabeçalho do cartão **Pistas** para acrescentar uma calha. O sistema atribui automaticamente cores de contraste recomendadas.
- **Eliminar Calha**: Clique no botão vermelho de eliminar (<span class="material-icons">delete</span>) de uma calha para a remover. Todas as interfaces de hardware reajustam automaticamente as suas atribuições.

### Reordenação por Arrastar e Largar (Drag-and-Drop)
No modo de edição, segure na pega de arrasto (<span class="material-icons">drag_indicator</span>) de uma calha e arraste-a para um novo lugar na ordem. A reordenação atualiza de imediato as rotações de mangas, os postos de piloto e os ecrãs de tempos.

### Comprimento da Calha (Pés / Metros)
Introduza o comprimento físico pela linha central de cada calha em **pés (ft)**.

Em pistas sem pontes de compensação, as calhas interiores são mais curtas do que as exteriores. Indicar comprimentos exatos assegura que:
- Os cálculos de velocidade à escala (km/h) são rigorosos para cada calha.
- Os registos de distância e consumo de combustível refletem a distância real percorrida.

!!! tip "Conversão de Metros para Pés"
    Se mediu a sua pista em metros, converta para pés multiplicando:
    
    $$\text{Comprimento (pés)} = \text{Comprimento (metros)} \times 3{,}28084$$
    
    $$(1\text{ pé} = 0{,}3048\text{ metros})$$

### Cores da Calha (Fundo e Texto)
Cada calha possui dois seletores de cor:

- **Cor de Fundo**: Cor principal de identificação da calha (ex.: Vermelho, Branco, Azul, Amarelo, Laranja, Verde, Roxo, Preto).
- **Cor do Texto / Primeiro Plano**: Cor de contraste para números e inscrições na calha.

!!! note "Sincronização de Cores com o Hardware"
    A alteração da cor de fundo de uma calha sincroniza-se automaticamente com as tiras LED RGB FastLED no Arduino, atualizando os indicadores de estado e abastecimento de acordo com a sua pista real.

---

## Arquitetura de Interfaces de Hardware {: #hardware-interfaces }

O Race Coordinator AI permite ligar vários equipamentos de cronometragem em simultâneo.

### Suporte Multi-Interface
Pode combinar diferentes controladores na mesma pista:
- Usar uma placa **Trackmate** para deteção ótica de voltas e corte geral de corrente.
- Ligar em simultâneo um **Arduino** com o sketch do Race Coordinator AI para semáforos de partida FastLED RGB, gráficos de abastecimento nas boxes e avisos de bandeira amarela.
- Adicionar um módulo digital **Phidget** para botões de pausa dos pilotos ou sensores de tempo intermédio.

### Adicionar Interfaces & Navegação Rápida
No modo de edição, o cartão **Adicionar interface** no topo do grupo **Hardware** tem um botão para cada tipo de interface: **+ Arduino**, **+ DS**, **+ Phidget** e **+ Trackmate**. Cada interface adicionada recebe o seu próprio cartão abaixo, como **Arduino 1**, com um botão de eliminar no cabeçalho. Cada interface tem também a sua entrada no menu de secções; clique nela para saltar diretamente para o cartão desse controlador.

### Indicadores de Ligação em Tempo Real
Cada interface apresenta um distintivo visual de estado:

| Indicador | Significado | Ação |
| :--- | :--- | :--- |
| **Ligado** (Verde) | Comunicação ativa estabelecida; fluxo de dados bidirecional. | Pronto para corridas e testes interativos. |
| **Sem Dados** (Âmbar) | Dispositivo detetado mas sem fluxo de dados nem batimento. | Verificar velocidade em bauds, cabo USB ou sketch. |
| **Desligado** (Cinzento / Vermelho) | Hardware não encontrado, porta fechada ou sem alimentação. | Verificar porta COM, cabo USB e alimentação elétrica. |

---

## Interfaces de Hardware Suportadas

Em **Editor de Pistas → Interfaces**, o Race Coordinator AI suporta quatro interfaces principais de hardware de pista (de forma isolada ou combinadas na mesma pista):

- **Arduino** (placas DIY Uno/Mega e soluções comerciais como a [Viasue](https://viasue.com/))
- **Trackmate** (placas de cronometragem série RS-232 ou USB)
- **Phidget** (módulos USB/VINT digitais/analógicos e placas de relés Phidgets)
- **DS** (consolas de cronometragem `DS-030`, `DS-200`, `DS-200B`, `DS-300` e `DS-300RC`)

Os periféricos e sensores suportados incluem sensores óticos/IV, interruptores reed, pistas mortas (dead strips), botões de chamada geral e por calha, relés de energia principal e por calha, LEDs analógicos e tiras LED RGB endereçáveis FastLED.

### 1. Interface Arduino {: #arduino-interface }

A interface **Arduino** é a solução mais flexível e extensível do Race Coordinator AI (`115200` bauds). Com um Arduino Uno, Mega ou compatível controla voltas, relés, botões de chamada, setores, telemetria de acelerador e iluminação LED RGB FastLED.

- **Compatibilidade com Sketches**: O **Sketch Race Coordinator AI (`v2.1.0.x`)** ativa FastLED RGB, divisores de tensão e telemetria em tempo real; o **Sketch 1.0 (`v1.0.0.x`)** mantém voltas, relés e botões (opções RGB desativadas).

### Arduino — Configuração Principal (Main Configuration) {: #arduino-main-config }

A secção **Configuração Principal** do Arduino agrupa placa, porta série, antirressalto, comportamento das boxes e polaridades elétricas:

- **Tipo de Placa (Board Type)**: **Arduino Uno** (14 pinos digitais 2–13, 6 analógicos A0–A5; 2–4 calhas) ou **Arduino Mega** (54 digitais 2–53, 16 analógicos A0–A15; 6–8 calhas ou montagens avançadas).
- **Porta COM**: Seleciona a porta série USB atribuída ao Arduino com o indicador de estado ao vivo (verde quando ligado).
- **Tempo Antirressalto / Debounce ($\mu\text{s}$)**: Filtragem em microssegundos ($1\text{ ms} = 1000\,\mu\text{s}$): **100–500 $\mu\text{s}$** para sensores óticos/IR e **1000–5000 $\mu\text{s}$** para interruptores mecânicos ou dead strips.
- **Comportamento das Boxes no Pino de Volta**: Permite que os sensores de meta controlem o reabastecimento (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).
- **Sensores Normalmente Fechados**: Ativar se os sensores óticos/IR ficam em nível ALTO em repouso e baixam na passagem; desativar em dead strips ou reed switches.
- **Relés Normalmente Fechados**: Ativar se o relé atua para cortar a corrente e repousa alimentando a pista.
- **LEDs Analógicos Ativos Baixos**: Ativar se os LEDs analógicos (ânodo comum) acendem em nível BAIXO (`0V`) em vez de ALTO (`5V`).

### Arduino — Pinos Digitais e Analógicos

- **Atribuição de Pinos**: Configure cada pino físico (`Lap Sensor`, `Master Relay`, `Lane Relay`, `Track Call Button`, `Lane Call Button`, `Sector / Split`, `Pit In / Pit Out`, `RGB LED String` ou `Unused`) com indicadores ao vivo e teste manual dos relés ao clicar.

### Arduino — Divisores de Tensão e LEDs FastLED RGB

- **Divisores de Tensão**: Leitura ao vivo ($0\text{--}1023$) da voltagem, **Max Voltage**, **Definir Máximo no Indicador**, **Repor Máximo** e **Ligar Calhas**.
- **LEDs RGB (FastLED)**: Configure número de LEDs, brilho ($0\text{--}255$), frequência, tipo (`WS2812B`, `WS2811`, `SK6812`), ordem de cores (`GRB`, `RGB`, `BGR`) e funções (**Semáforo**, **Bandeira**, **Calha**, **Boxes**, **Líder**, **Piscar de Volta**).

---

### 2. Interface Trackmate {: #trackmate-interface }

Suporte nativo para placas comerciais Trackmate ligadas por porta série COM (USB ou RS-232).

### Trackmate — Configuração Principal (Main Configuration) {: #trackmate-main-config }

- **Porta COM**: Porta série atribuída ao controlador Trackmate com indicador de estado ao vivo.
- **Filtro Antirressalto (Níveis 1–4)**: Filtragem por hardware contra voltas falsas (nível `2` ou `3` recomendado para 1:32 e 1:24).
- **Comportamento das Boxes no Pino de Volta**: Configura reabastecimento através do sensor de meta (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).
- **Sensores Normalmente Fechados**: Inverte polaridade de sensores óticos/IR face a dead strips.
- **Relés Normalmente Fechados**: Inverte a lógica de ativação dos relés de corte.
- **Relés por Calha (Per-Lane Relays)**: Ativar quando utilizar placa externa de 4 ou 8 relés por calha em vez de um único relé geral.

### Trackmate — Configuração de Leitura / Escrita (Read / Write)

- **8 Canais, Relés e Chamada**: Atribua os 8 canais sensores a calhas ou boxes, teste relés manualmente no ecrã e associe o botão de chamada.

---

### 3. Interface Phidget {: #phidget-interface }

Integração de módulos USB e VINT Phidgets (InterfaceKit 0/16/16, 8/8/8, relés 1014). Requer controladores **Phidget22**.

### Phidget — Configuração Principal (Main Configuration) {: #phidget-main-config }

- **Dispositivo (Device)**: Seleciona a placa Phidget detetada por nome, número de série e porta de hub VINT (com indicador de ligação).
- **Comportamento das Boxes no Pino de Volta**: Reabastecimento pelo sensor de volta (`None`, `Pit In`, `Pit Out`, `Pit In/Out`) quando há entradas digitais.
- **Sensores Normalmente Fechados**: Inverte a lógica das entradas digitais óticas/IR.
- **Relés Normalmente Fechados**: Inverte a polaridade das saídas digitais e relés.
- **LEDs Analógicos Ativos Baixos**: Aciona LEDs analógicos de ânodo comum em nível BAIXO (`0V`).

### Phidget — Entradas, Saídas Digitais e Sensores Analógicos

- **Canais Digitais e Analógicos**: Mapeamento de entradas optoisoladas (voltas, chamada, setores), relés/sirenes e sensores analógicos de acelerador.

---

### 4. Interface BART (Cronómetro Bluetooth Policar) {: #bart-interface }

Ligação sem fios Bluetooth Low Energy (BLE) a pontes de cronometragem Policar BART.

### BART — Configuração Principal (Main Configuration) {: #bart-main-config }

- **Nome do Dispositivo (Device Name)**: Seleciona a unidade BART BLE detetada automaticamente sem portas COM (com indicador ao vivo).
- **Tempo Mínimo de Volta (Min Lap Time ms)**: Limite de hardware reportado pela unidade para filtrar pulsos falsos.
- **Comportamento das Boxes no Pino de Volta**: Define se o sensor BART controla reabastecimento (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).

### BART — Canais de Sensores

- **Até 32 Canais**: Mapeia cada canal detetado do pórtico BART para calhas ou boxes com confirmação luminosa verde ao vivo.

---

### 5. Interface DS {: #ds-interface }

Integração nativa para caixas de cronometragem comerciais DS (`DS-030`, `DS-200`, `DS-200B`, `DS-300` e `DS-300RC`) por porta série COM.

### DS — Configuração Principal (Main Configuration) {: #ds-main-config }

- **Porta COM**: Porta série ligada à consola DS com indicador de estado.
- **Tipo de Modelo DS**: Escolha `DS-030` (`4800` baud), `DS-200` (`4800` baud), `DS-200B` (`57600` baud), `DS-300` (predefinido, `57600` baud) ou `DS-300RC` (`57600` baud) com reconexão automática.
- **Controlo por Hardware**: As unidades DS controlam início, pausa, reinício e fim de bateria nos seus botões físicos, bloqueando os controlos manuais de software.

### DS — Estado das Calhas e Configuração Recomendada

- **Grelha de 8 Calhas**: Acende a verde por 1 segundo sempre que um carro passa no sensor.
- **Tempo Infinito**: Configure baterias **Por Tempo** com duração `0` (**Infinito**) para que o sinal `END_HEAT` do DS encerre a bateria e utilize **START**, **STOP** e **RESET** na consola DS.

---

### 6. Interface Demonstração / Simulação

Permite testar formatos de prova, rotações, temas visuais, mensagens de voz e classificações sem necessidade de ligar hardware.

- **Simulação Realista**: Gera tempos por volta, diferenças e paragens nas boxes simuladas com base nas calhas e escala configuradas.
- **Pronta a Usar**: Funciona de imediato em qualquer circuito.

---

## Operações do Editor & Barra de Ferramentas

A barra de ferramentas superior do Editor de Pistas disponibiliza ferramentas essenciais de gestão:

- **Voltar**: Regressa à vista anterior ou à Configuração do Dia de Corrida.
- **Adicionar Pista (+)**: Cria um novo modelo de pista e entra no modo de edição.
- **Duplicar Pista**: Cria uma cópia exata com outro nome único, ideal para testar configurações sem alterar a original.
- **Editar / Concluir Edição (`Cmd/Ctrl+E`)**: Alterna entre o modo somente leitura e o modo de edição. Ao sair do modo de edição, as alterações são validadas e gravadas.
- **Expandir / Recolher tudo**: Abre ou fecha todos os cartões, incluindo os cartões das interfaces de hardware, de uma vez.
- **Eliminar Pista**: Elimina a pista selecionada após confirmação.
- **Anular (`Ctrl+Z`) / Refazer (`Ctrl+Y`)**: Reversão imediata de qualquer alteração nas calhas, cores ou pinos.
- **Ajuda (`?`)**: Inicia uma visita guiada interativa no ecrã demonstrando todos os comandos.

---

## Resolução de Problemas Comuns de Hardware

### Corrente Invertida na Pista (Relé Invertido)
- **Sintoma**: A pista tem corrente sob bandeira amarela e desliga-se sob bandeira verde.
- **Solução**: Altere a opção **Relés Normalmente Fechados (Normally Closed Relays)**.

### Abastecimento Contínuo em Provas com Combustível
- **Symptom**: Os carros começam a abastecer ininterruptamente assim que são colocados na calha.
- **Solução**: Altere a opção **Sensores de Calha Normalmente Fechados (Normally Closed Lane Sensors)**.

### LEDs Analógicos Invertidos (Acesos quando deveriam estar apagados)
- **Sintoma**: Os LEDs do semáforo, bandeiras ou indicadores de líder estão acesos em repouso e apagam-se durante as fases ativas.
- **Solução**: Ative a opção **LEDs analógicos ativos baixos (Active Low Analog LEDs)** na configuração da interface (Arduino ou Phidget).

### Voltas Duplas ou Não Detetadas
- **Solução**: Aumente o antirressalto (Debounce) caso surjam contagens duplas; reduza-o caso carros muito velozes não sejam lidos e verifique o alinhamento das fotocélulas.

### Tiras LED FastLED Não Acendem
- **Solução**: Certifique-se de que o Arduino está a correr o **sketch oficial `v2.1.0.x`**, que o tipo de LED e a ordem de cores estão corretos e que a massa (GND) da fonte de alimentação de 5V está ligada à massa do Arduino.

### Desconexão da Interface Entre Baterias (Suspensão USB / Economia de Energia)
- **Sintoma**: A interface (Arduino, Phidget ou Trackmate) desliga-se durante pausas entre baterias ou em períodos de inatividade, e volta a ligar-se no início da corrida com a mensagem *"A conexão com a interface foi restaurada."*
- **Solução**: O Windows, Linux e macOS desligam portas USB e dispositivos HID inativos mesmo com o PC ligado. Consulte a seção [Suspensão da Interface USB e Desconexões](troubleshooting.pt.md#usb-sleep-prevention) na Solução de Problemas para desativar a economia de energia no Gerenciador de Dispositivos.

