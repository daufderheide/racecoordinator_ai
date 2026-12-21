# Gestor de Recursos

## Descripción general {: #overview }

El **Gestor de Recursos** le permite cargar, organizar y administrar todos sus recursos digitales de carrera, incluidos archivos de audio, imágenes personalizadas, series de imágenes y esquemas de rotación en Race Coordinator AI.

Los recursos son elementos personalizables que enriquecen la experiencia de carrera:

- **Archivos de sonido:** Avisos de audio, pitidos de salida, bocinas de meta y comentarios.
- **Conjuntos de audio:** Recursos de audio unificados cuyas entradas (clips o frases TTS) se parametrizan mediante variables de activación como segundos restantes/transcurridos, vueltas o porcentaje de combustible (`%`).
- **Imágenes:** Gráficos de coches, avatares de pilotos, banderas personalizadas, logotipos y fondos. RC AI incluye banderas que ondean y tres juegos adicionales de luces de salida (**Neon**, **Panel**, **Dial**). Se eligen por carrera en el editor de carreras, en la sección de imágenes.
- **Conjuntos de imágenes:** Recursos visuales multifotograma unificados (como indicadores progresivos de combustible) parametrizados de `0%` a `100%`.
- **Conjuntos de rotaciones personalizadas:** Esquemas de rotación parametrizados por número de pilotos y secuencias de mangas/fases.

---

## ¿Qué es un conjunto de recursos (Asset Set)? {: #asset-sets }

Un **conjunto de recursos (Asset Set)** agrupa elementos relacionados (clips de audio, avisos TTS, imágenes o tablas de rotación) en **un único recurso**. Cada entrada está **parametrizada** mediante variables de ejecución (segundos, vueltas, `%` de combustible, modo o número de pilotos). Usted asigna ese único conjunto en los ajustes de carrera, piloto o diseño, y RC AI selecciona automáticamente el audio, fotograma o tabla exactos durante la carrera:

*   **Temporizador (`Conjunto de audio`):**
    *   **Cuenta regresiva (`Default Countdown`):** Parametriza 6 clips (`5`–`0`s, `Restante`) y reproduce cada aviso en secuencia.
    *   **Segundos restantes (`Default Seconds Left`):** Parametriza marcas (`300`–`5`s) en modo `Restante` o `Transcurrido` al cruzar cada umbral del cronómetro.
*   **Combustible (`Conjunto de imágenes` y `Conjunto de audio`):**
    *   **Medidor (`Default Fuel Gauge`):** Parametriza 11 imágenes (`100%`–`0%`). Calcula `combustible / capacidad × 100` y muestra `0%` o el fotograma más cercano al consumir o repostar.
    *   **Alertas (`Default Fuel Level`):** Parametriza avisos a `100%` (Lleno), `10%` (Bajo) y `0%` (Vacío) desde un solo campo del piloto.
*   **Rotaciones personalizadas:** Parametrizadas por **número de pilotos** para elegir automáticamente la tabla adecuada.

### Cómo orientarse {: #section-menu }

La columna izquierda contiene, de arriba abajo:

- La lista **Biblioteca**: **Todos**, **Imágenes**, **Conjuntos de imágenes**, **Sonidos**, **Conjuntos de audio** y **Conjuntos de rotaciones personalizadas**, cada uno con su número de recursos. Haga clic en uno para mostrar solo ese tipo. Como las listas de elementos guardados de los editores, se pliega en una línea.
- El espacio que ocupa cada tipo de recurso en la base de datos activa.
- La zona de carga y los botones **Nuevo conjunto de imágenes**, **Nuevo set de audio** y **Nuevo conjunto de rotaciones personalizadas**.

Los recursos del tipo elegido se muestran a la derecha, bajo una banda con el nombre del tipo y cuántos recursos contiene.

---

## Agregar recursos {: #adding-assets }

La parte inferior de la columna izquierda proporciona cuatro controles para agregar recursos a su biblioteca de forma individual o por lotes:

1. **Zona de carga (Drop Zone):** Arrastre y suelte archivos directamente en el área punteada o haga clic para abrir el explorador de archivos. Puede subir varios archivos a la vez.
   - Formatos de imagen compatibles: `.png`, `.jpg`, `.jpeg`, `.svg`, `.gif`, `.webp`.
   - Formatos de audio compatibles: `.wav`, `.mp3`, `.ogg`.
2. **Nuevo conjunto de imágenes:** Abre el Editor de series de imágenes para agrupar fotogramas en animaciones e indicadores de estado.
3. **Nuevo conjunto de audio:** Abre el Editor de conjuntos de audio para crear secuencias sonoras activadas por temporizadores, vueltas restantes o niveles de combustible.
4. **Nuevo conjunto de rotaciones personalizadas:** Abre el Editor de rotaciones personalizadas para diseñar esquemas avanzados de alternancia de carriles.

---

## Biblioteca de recursos y acciones {: #asset-library }

La biblioteca de la derecha muestra los recursos visuales y de audio almacenados en la base de datos.

Al pasar el cursor sobre cualquier tarjeta de recurso se revelan acciones rápidas:
- **Reproducción de audio:** Haga clic en el botón de reproducción en tarjetas de sonido para previsualizar el audio directamente sin abrir ningún editor.
- **Vista previa de imagen:** Muestra imágenes a resolución completa y la secuencia de fotogramas de series de imágenes.
- **Renombrar en línea:** Haga clic sobre el nombre del recurso para renombrarlo al instante directamente en la cuadrícula.
- **Eliminar recurso:** Haga clic en el icono de papelera para eliminar recursos innecesarios de la base de datos.

También puede hacer clic sobre los recursos para seleccionarlos. Con elementos seleccionados, la barra de herramientas superior permite realizar ediciones y eliminaciones por lotes.

---

## Filtrado y opciones de visualización {: #filter-tabs }

El Gestor de Recursos incluye estos controles para localizar y organizar recursos fácilmente:

- **Lista Biblioteca (columna izquierda):** Filtre rápidamente la biblioteca por tipo de recurso (su elección se guarda y se restaura automáticamente al volver al Gestor de recursos). Cada entrada muestra cuántos recursos de ese tipo tiene:
  - **Todos:** Muestra cada uno de los recursos almacenados.
  - **Imágenes:** Archivos estáticos individuales (`.png`, `.jpg`, `.svg`, etc.).
  - **Conjuntos de imágenes:** Secuencias agrupadas de imágenes y medidores de combustible.
  - **Sonidos:** Clips de audio individuales (`.wav`, `.mp3`, `.ogg`).
  - **Conjuntos de audio:** Colecciones sonoras vinculadas a umbrales numéricos.
  - **Conjuntos de rotaciones personalizadas:** Esquemas de rotación de pistas de mangas.
- **Selector de diseño (parte superior de la biblioteca):** Alterne entre **Vista de lista**, **Miniaturas pequeñas**, **Miniaturas medianas** y **Miniaturas grandes**.
- **Filtrar por nombre (parte superior de la biblioteca):** Campo de búsqueda en tiempo real que filtra la lista al instante mientras escribe.

---

## Conjuntos de imágenes y porcentajes {: #image-sets }

Un **Conjunto de imágenes** agrupa múltiples fotogramas en un solo recurso donde cada imagen se parametriza con un **Porcentaje (`0%`–`100%`)**:

*   **Selección dinámica de indicador:** Al asignarlo a un control como la **Imagen de medidor de combustible**, Race Coordinator AI convierte el estado de carrera a porcentaje (`combustible / capacidad × 100`) y muestra la imagen de `0%` o la coincidencia más cercana.
*   **Recalcular porcentajes (`sync`):** Arrastre varias imágenes al Editor de conjuntos de imágenes y use el botón de recalcular para ordenar nombres numerados y calcular porcentajes `0%`–`100%` automáticamente.

---

## Conjuntos de audio y valores de activación {: #audio-sets }

Un **Conjunto de audio** le permite programar una serie de sonidos o locuciones activadas en umbrales numéricos concretos:

*   **Tiempo en segundos:** Utilizado en temas para avisos de **Cuenta regresiva**, **Segundos restantes**, **Inicio automático** y **Paso automático**.
*   **Conteo de vueltas:** Utilizado en temas para avisos de **Vueltas restantes** del líder.
*   **Porcentaje de combustible (%):** Utilizado en perfiles de pilotos para **Sonidos de nivel de combustible** (ej. `20%`, `10%`, `0%` o `100%`).

### Modos duales: Restante vs. Transcurrido

Cada entrada de un conjunto de audio puede configurarse con un **Modo de activación**:
*   **Restante (Cuenta atrás):** Se activa cuando la carrera se aproxima a cero o al final de la manga.
*   **Transcurrido (Cuenta progresiva):** Se activa a medida que la carrera avanza desde el inicio.

---

## Uso de recursos en temas y diseños de interfaz

Una vez subidos o creados, sus recursos quedan disponibles al instante en toda la aplicación:

- Seleccione efectos de sonido en el [Editor de carreras](race-editor.es.md#media-audio) para vueltas rápidas, cambios de líder y fanfarrias finales.
- Asigne gráficos en el [Editor de pilotos](driver-editor.es.md) para fotos de coches y avatares.
- Configure indicadores visuales en el [Editor de diseño](layout-editor.es.md).
- Vincule conjuntos de rotaciones personalizadas en el [Editor de carreras](race-editor.es.md).
