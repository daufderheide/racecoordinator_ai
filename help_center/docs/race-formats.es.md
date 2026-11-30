# Formatos de Carrera

!!! note "Traducción pendiente"
    Esta página aún no ha sido traducida al español. El contenido estará disponible próximamente.

## Sistemas de puntuación

Race Coordinator AI ofrece reglas de puntuación flexibles para carreras al sprint, tandas por tiempo y carreras por segmentos:

- **Métodos de clasificación de tanda**: Clasifique a los pilotos por **Más vueltas**, **Vuelta rápida** o **Tiempo total más rápido** con criterios de desempate configurables.
- **Métodos de finalización**: Final de tanda por **Número de vueltas** (distancia fija) o **Tiempo de cuenta atrás** (duración fija).
- **Modos de permitir llegada y segmentos automáticos**: Defina cómo completan las tandas los coches. Admite corte instantáneo de corriente (`None`), completar la distancia fijada (`Allow`), vuelta única de llegada (`SingleLap`) y el avanzado **cálculo automático de segmentos** (`NoneAutoSegments` y `SingleLapAutoSegments`), que otorga fracciones de vuelta sin necesidad de inspecciones a pie de pista. Consulte [Editor de carreras: Modos de permitir llegada y cálculo automático de segmentos](race-editor.es.md#allow-finish-options).
- **Clasificación general de carrera**: Agregue el rendimiento de los pilotos a lo largo de todas las tandas programadas.

---

## Crash and Learn (CNL) {: #crash-and-learn }

**Crash and Learn (CNL)** es un modificador de formato de carrera que penaliza las salidas de pista (accidentes) y fomenta una conducción disciplinada. Se puede aplicar sobre cualquier formato estándar (como Round Robin, Step Up, por tiempo o por vueltas).

Al activarse:
- **Límites de Accidentes y Descalificación**: Los pilotos disponen de un número máximo permitido de accidentes antes de ser descalificados (DQ) de la manga. A los descalificados se les corta la corriente, muestran bandera negra y quedan clasificados por detrás de los competidores no descalificados.
- **Detección Automática**: El sistema detecta accidentes automáticamente según un umbral de tiempo de vuelta o mediante botones de llamada por carril.
- **Penalizaciones Configurables**: Se pueden aplicar penalizaciones de vueltas, penalizaciones de tiempo o ajustes porcentuales de puntuación tras una descalificación.
- **Reinicio por Manga**: Se puede configurar si el contador de accidentes y el estado de descalificación se reinician al comienzo de cada manga o persisten durante toda la carrera.

Para más opciones de configuración, consulte [Editor de Carreras: Crash and Learn](race-editor.es.md#crash-and-learn). Para detalles durante la carrera, consulte [Operación del Día de Carrera: Operaciones de Crash and Learn](raceday-operation.es.md#crash-and-learn-operations).
