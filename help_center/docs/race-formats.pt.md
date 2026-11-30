# Formatos de Corrida

!!! note "Tradução pendente"
    Esta página ainda não foi traduzida para o português. O conteúdo estará disponível em breve.

## Sistemas de pontuação

O Race Coordinator AI oferece regras de pontuação flexíveis para corridas sprint, baterias por tempo e corridas por segmentos:

- **Métodos de classificação da bateria**: Classifique os pilotos por **Mais voltas**, **Volta mais rápida** ou **Tempo total mais rápido** com critérios de desempate personalizáveis.
- **Métodos de término**: Encerramento por **Contagem de voltas** (distância fixa) ou **Tempo de contagem regressiva** (duração fixa).
- **Modos de permitir chegada e segmentos automáticos**: Definem como os carros concluem a bateria. Oferece suporte a corte imediato de energia (`None`), conclusão da distância total (`Allow`), volta única de chegada (`SingleLap`) e o avançado **cálculo automático de segmentos** (`NoneAutoSegments` e `SingleLapAutoSegments`), que computa frações de volta a partir da telemetria sem inspeção física na pista. Consulte [Editor de corrida: Modos de permitir chegada e cálculo automático de segmentos](race-editor.pt.md#allow-finish-options).
- **Classificação geral da corrida**: Agregação dos desempenhos dos pilotos ao longo de todas as baterias disputadas.

---

## Crash and Learn (CNL) {: #crash-and-learn }

**Crash and Learn (CNL)** é um modificador de formato de prova que penaliza saídas de pista (batidas) e incentiva a pilotagem disciplinada. Pode ser aplicado sobre qualquer formato padrão (como Round Robin, Step Up, por tempo ou por voltas).

Quando ativado:
- **Limites de Batidas & Desqualificação**: Os pilotos têm um número máximo permitido de batidas antes de serem desqualificados (DQ) da bateria. Pilotos desqualificados têm a energia cortada, recebem a bandeira preta e ficam classificados abaixo dos concorrentes não desqualificados.
- **Detecção Automática**: O sistema detecta batidas automaticamente por meio de um limite de tempo de volta ou através de botões de chamada por fita.
- **Penalidades Configuráveis**: Organizadores podem definir penalidades de voltas, de tempo ou ajuste percentual da pontuação após a desqualificação.
- **Opções de Reinício por Bateria**: É possível configurar se os contadores de batidas e estados de desqualificação reiniciam no início de cada bateria ou persistem por toda a corrida.

Para opções detalhadas, consulte [Editor de Corridas: Crash and Learn](race-editor.pt.md#crash-and-learn). Para operações durante a corrida, consulte [Operações no Dia de Corrida: Operações de Crash and Learn](raceday-operation.pt.md#crash-and-learn-operations).
