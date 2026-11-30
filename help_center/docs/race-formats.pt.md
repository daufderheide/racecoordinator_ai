# Formatos de Corrida

## Sistemas de pontuação

O Race Coordinator AI oferece regras de pontuação flexíveis para corridas sprint, baterias por tempo e corridas por segmentos:

- **Métodos de classificação da bateria**: Classifique os pilotos por **Mais voltas**, **Volta mais rápida** ou **Tempo total mais rápido** com critérios de desempate personalizáveis.
- **Métodos de término**: Encerramento por **Contagem de voltas** (distância fixa) ou **Tempo de contagem regressiva** (duração fixa).
- **Modos de permitir chegada e segmentos automáticos**: Definem como os carros concluem a bateria. Oferece suporte a corte imediato de energia (`None`), conclusão da distância total (`Allow`), volta única de chegada (`SingleLap`) e o avançado **cálculo automático de segmentos** (`NoneAutoSegments` e `SingleLapAutoSegments`), que computa frações de volta a partir da telemetria sem inspeção física na pista. Consulte [Editor de corrida: Modos de permitir chegada e cálculo automático de segmentos](race-editor.pt.md#allow-finish-options).
- **Classificação geral da corrida**: Agregação dos desempenhos dos pilotos ao longo de todas as baterias disputadas.
