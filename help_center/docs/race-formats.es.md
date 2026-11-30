# Formatos de Carrera

## Sistemas de puntuación

Race Coordinator AI ofrece reglas de puntuación flexibles para carreras al sprint, tandas por tiempo y carreras por segmentos:

- **Métodos de clasificación de tanda**: Clasifique a los pilotos por **Más vueltas**, **Vuelta rápida** o **Tiempo total más rápido** con criterios de desempate configurables.
- **Métodos de finalización**: Final de tanda por **Número de vueltas** (distancia fija) o **Tiempo de cuenta atrás** (duración fija).
- **Modos de permitir llegada y segmentos automáticos**: Defina cómo completan las tandas los coches. Admite corte instantáneo de corriente (`None`), completar la distancia fijada (`Allow`), vuelta única de llegada (`SingleLap`) y el avanzado **cálculo automático de segmentos** (`NoneAutoSegments` y `SingleLapAutoSegments`), que otorga fracciones de vuelta sin necesidad de inspecciones a pie de pista. Consulte [Editor de carreras: Modos de permitir llegada y cálculo automático de segmentos](race-editor.es.md#allow-finish-options).
- **Clasificación general de carrera**: Agregue el rendimiento de los pilotos a lo largo de todas las tandas programadas.
