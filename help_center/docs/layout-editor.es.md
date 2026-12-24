# Editor de Diseños

El **Editor de Diseños** proporciona una interfaz de lienzo dedicada a pantalla completa para personalizar, organizar y diseñar diseños visuales de pantalla para Race Coordinator 2. Comparte la misma barra de herramientas unificada, selección de objetos, protección de solo lectura y ciclo de vida del modo de edición utilizados en los editores de Pilotos, Pistas y Carreras.

---

## Descripción General y Navegación

Se puede acceder al Editor de Diseños desde varias ubicaciones de la aplicación:

- **Barra de herramientas de Configuración de Día de Carrera**: Seleccione **Personalización > Editor de diseños** (`/layout-editor` o `/layout-manager`).
- **Menú Personalización de jornada**: Seleccione **Personalización > Editor de diseños** (`/layout-editor`). Navegar durante una carrera activa preserva la conexión y el estado.
- **Editor de Interfaz**: Haga clic en **Abrir Editor de Diseños** desde la sección de Diseños de UI en el Editor de Interfaz (`/ui-editor`).

### Ciclo de Vida del Modo de Solo Lectura y Edición

- **Modo de Solo Lectura (Predeterminado)**: Las propiedades del diseño, los widgets del lienzo, las dimensiones y los campos del inspector están protegidos contra modificaciones accidentales.
- **Modo de Edición**: Al hacer clic en el icono **Editar** (lápiz) en la barra de herramientas, se desbloquea el lienzo de diseño, los controles de zoom, el reposicionamiento/redimensionamiento de widgets y la edición en el inspector.
- **Guardado Automático y Validación**: Al salir del modo de edición, los cambios se validan (por ejemplo, asegurando un nombre de diseño único y no vacío) y se guardan. Las configuraciones inválidas muestran una alerta y mantienen el editor en Modo de Edición.
- **Descartar Cambios**: Al salir o navegar hacia otra página con cambios no guardados, se muestra el modal estándar de confirmación de descarte, protegiendo contra la pérdida de datos.
- **Deshacer / Rehacer**: Totalmente integrado con los controles estándar (<kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Cmd</kbd>+<kbd>Z</kbd> y <kbd>Ctrl</kbd>+<kbd>Y</kbd> / <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd>).

Todas las ventanas secundarias integradas (**Resultados de Manga**, **Resultados de Carrera**, **Resultados de Temporada**, **Resultados de Predicción**, **Clasificación ELO** y **Resultados del Piloto**) son diseños editables creados con widgets elementales (tablas, gráficos de líneas/barras, selector de manga, filtros ELO, banners de estado, etiquetas y botones de acción). Configure las entradas del menú Ver y sus diseños personalizados directamente en el widget **Barra de Menú**.

---

## Acciones de la Barra de Herramientas

La barra de herramientas superior proporciona acciones de gestión estandarizadas:

- **Selector de Diseño**: Menú desplegable para seleccionar cualquier diseño del sistema o personalizado, ordenado naturalmente con nombres predeterminados localizados (*IU Predeterminada Día de Carrera*, *IU Predeterminada Práctica*, *IU Predeterminada Puesto de Piloto*).
- **Editar / Terminar Edición**: Alterna entre el Modo de Solo Lectura y el Modo de Edición.
- **Biblioteca de Widgets (<span class="material-icons">widgets</span>)**: Alterna la visibilidad de la caja de herramientas flotante de widgets.
- **Configuración de Widgets (<span class="material-icons">tune</span>)**: Alterna la visibilidad del panel lateral de Configuración de Widgets.
- **Vista Previa de Cuenta Regresiva (<span class="material-icons">visibility</span>)**: Alterna una vista previa en vivo de las luces de salida en el lienzo sin iniciar una carrera real.
- **Añadir Diseño (<span class="material-icons">add</span>)**: Abre un cuadro de diálogo de selección de plantilla que le permite crear un nuevo diseño a partir de cualquier diseño predeterminado de Race Coordinator 2 (*Día de Carrera (RC2)*, *Práctica (RC2)*, *Combustible (RC2)*, *Puesto de Piloto (RC2)*) o comenzar desde un diseño completamente vacío.
- **Copiar Diseño (<span class="material-icons">content_copy</span>)**: Duplica el diseño seleccionado actualmente con un nombre único (por ejemplo, *Nombre del Diseño (Copia)*).
- **Eliminar Diseño (<span class="material-icons">delete</span>)**: Elimina el diseño personalizado actual tras confirmación. Los diseños predeterminados del sistema están protegidos y no se pueden eliminar.
- **Visita Guiada (<span class="material-icons">help_outline</span>)**: Inicia una visita interactiva guiada que resalta el selector de diseños, las acciones del encabezado, el lienzo de día de carrera, la biblioteca de widgets y el inspector de widgets.

---

## Controles de Lienzo y Resolución {: #layout-controls }

Ubicados en la barra de controles debajo de la barra de herramientas:

### Ajustes Preestablecidos de Relación de Aspecto y Resolución
Seleccione un preajuste de relación de aspecto (**16:9**, **16:10**, **4:3**, **21:9**, **Personalizado** o **Altura Dinámica (1920px desplazable)**) para configurar automáticamente las dimensiones base del lienzo (por ejemplo, 1920×1080, 1920×1200, 1440×1080). Al elegir **Altura Dinámica**, el ancho base permanece en 1920 px, el escalado cambia a **Ajustar al Ancho** y la altura de la página se adapta automáticamente a todos los widgets y secciones desplegables.

### Modos de Escalado
- **Ajuste Automático (Escala Uniforme)**: Conserva la relación de aspecto de los widgets mientras se adapta a la pantalla de destino.
- **Estirar para Ajustar**: Estira los widgets independientemente en ancho y alto.
- **Fijo / Mapeo de Píxeles 1:1**: Mantiene las dimensiones exactas de coordenadas sin escalar.
- **Ajustar al Ancho (Lienzo Desplazable)**: Escala el ancho proporcionalmente a la ventana y permite el desplazamiento vertical para páginas altas de análisis y resultados.

### Controles de Zoom
- Ajuste el zoom suavemente de **25%** a **400%** usando los botones **-** y **+** o escribiendo un porcentaje directamente.
- Haga clic en **Restablecer Zoom** para restaurar el zoom al 100%.
- La configuración de zoom se almacena en el navegador por cada diseño.

### Biblioteca de widgets y controles de configuración {: #widget-panels }

En el widget **Lista de mangas**, abra **Contenido** y elija **Tabla** en **Diseño** para mostrar una fila por manga. Puede mostrar el estado, los grupos y las asignaciones de carril. Las asignaciones usan los nombres actuales de pilotos y equipos. Los colores de carril se pueden desactivar de forma independiente. Elija **Tarjetas** para ver las tarjetas y los resúmenes de las mangas. Active **Detalles desplegables de la manga** y seleccione un número de manga para ver las asignaciones, el cronometraje en directo o los resultados.

Para crear un panel de récords, añada etiquetas y elija un titular o un valor en **Origen del contenido**. Puede usar la mejor vuelta histórica, la mejor puntuación histórica, la mejor vuelta de la carrera actual y la mejor vuelta de la tanda actual. Los números admiten de cero a tres decimales. Para datos ausentes elija guiones, un espacio en blanco o su propio texto. Usa etiquetas de texto para los encabezados y coloca cada widget en el lienzo.

Para colocar el reloj por separado, elija **Cronómetro de carrera** en **Origen del contenido**. La etiqueta sigue el cronómetro integrado, incluidas las cuentas atrás automáticas. El editor muestra un tiempo de ejemplo para facilitar la colocación. Añada otra etiqueta de texto para el encabezado.

Ubicados en la barra de herramientas principal a la izquierda del icono de vista previa de cuenta regresiva:
- **Biblioteca de widgets (<span class="material-icons">widgets</span>)**: Alterna la visibilidad del cuadro flotante de herramientas de widgets. Al hacer clic, también se desminimiza y se asegura de que quede dentro de la pantalla visible si se movió fuera de los límites.
- **Configuración de Widgets (<span class="material-icons">tune</span>)**: Alterna la visibilidad del panel lateral de Configuración de Widgets. Cuando está oculto, el lienzo puede extenderse a lo largo de toda la página si la relación de aspecto del diseño lo permite (igual que en modo de solo lectura).
- **Panel oscuro / amarillo (<span class="material-icons">dark_mode</span> / <span class="material-icons">light_mode</span>)**: Ubicado en el encabezado del cuadro flotante para cambiar la Biblioteca de widgets entre el tema amarillo clásico y el modo oscuro (guardado en su navegador).
- **Restablecer posición (<span class="material-icons">restart_alt</span>)**: Ubicado en el encabezado del cuadro flotante para devolverlo instantáneamente a su origen predeterminado `(0, 0)` arriba a la izquierda.
- **Minimizar (<span class="material-icons">keyboard_arrow_up</span> / <span class="material-icons">keyboard_arrow_down</span>)**: Contrae el cuadro de herramientas a una barra de título compacta para liberar espacio en el lienzo.

---

## Lienzo de Widgets e Inspector {: #canvas-and-widgets }

El lienzo actúa como una vista previa auténtica y en vivo de su diseño, exactamente como lo verán los pilotos y espectadores durante una carrera. En el **Modo de Edición**, puede añadir, eliminar, reposicionar, redimensionar y configurar los widgets que componen el diseño.

### Interacciones en el Lienzo
- **Colocación y Selección**: Haga clic en cualquier widget del lienzo o selecciónelo en el menú desplegable de widgets de la barra de controles superior.
- **Reposicionamiento y Dimensionamiento**: Arrastre widgets libremente dentro de los límites del lienzo. Utilice el Inspector para introducir valores numéricos exactos de **X**, **Y**, **Ancho** y **Alto**.
- **Desplazamiento con el Teclado**:
  - <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd>: Desplaza el widget seleccionado 1px.
  - <kbd>Shift</kbd> + Teclas de flecha: Desplaza el widget seleccionado 10px.
  - <kbd>Supr</kbd> o <kbd>Retroceso</kbd>: Elimina el widget seleccionado.
- **Replicar Carriles**: Replica una tarjeta de columna de carril seleccionada en todos los carriles activos, posiciones, clasificaciones generales o cabezas de serie de pilotos.
- **Detección y Reparación de Columnas Apiladas**: El editor detecta automáticamente columnas duplicadas o superpuestas en las cuadrículas de carriles. Un banner de alerta ofrece **Corrección Rápida** con un solo clic o **Revisar Problemas** en un diálogo interactivo.

### Widgets Disponibles y Opciones de Configuración

Race Coordinator 2 incluye una completa gama de widgets integrados:

1. **Tabla de Clasificación / Cuadrícula (Leaderboard / Grid)**:
   - **Propósito**: Muestra una tabla de clasificación en vivo con pilotos, posiciones, vueltas, telemetría y diferencias.
   - **Opciones de Configuración**: Fuente de datos (**Datos de Manga** vs. **Datos Generales de Carrera**), **Expandir para coincidir con el número de carriles** (para cuadrículas de Datos de Manga, adapta automáticamente la cuadrícula en tiempo de carrera al número de carriles de la pista para usar un mismo diseño en 2, 4, 6 o más carriles), orden y visibilidad de columnas, altura de filas, reglas de ordenación, paginación automática y tipografía personalizada.
2. **Columna de Carril (Lane Column - Tarjetas Modulares)**:
   - **Propósito**: Muestra telemetría para un carril, posición, clasificación general o (como tarjeta independiente para **Llamadas de Pista de Manga** o **Pausas de Pista Generales**) el total de pausas y llamadas de pista de la manga o carrera.
   - **Opciones de Configuración**: Vinculación de objetivo (**Carril 1–8**, **Posición en Manga**, **Clasificación General** o **Cabeza de Serie**; omitida cuando **Ámbito** es **Total** en los widgets independientes de llamadas de pista), hasta 8 **Ranuras de Inserción (Insets)** para avatares o métricas secundarias, barra de título, colores de texto/fondo, bordes, alineación y escala de texto.
3. **Temporizador y Tiempo Total (Timer & Total Time)**:
   - **Propósito**: Muestra el tiempo restante o transcurrido de la manga o la duración total del evento.
   - **Opciones de Configuración**: Preajustes de visualización (**Dinámico**, **Minutos y Segundos**, **Reloj Completo**, **Segundos Totales**), umbrales de precisión por debajo del segundo, vista previa del formato, ajustes de **Texto de estado** (interruptor general **Mostrar texto de estado**, formato en **Mayúsculas** y controles individuales de **Mostrar**, texto personalizado, posición **Arriba** / **Abajo**, **Brillo exterior** [color, tamaño, intensidad] y **Pulso** [ciclo, opacidad mín., escala] para **Inicio automático**, **Avance automático**, **Calentamiento**, **Enfriamiento** y **Permitir terminar**) y controles individuales de tipografía y tamaño de fuente en la carpeta **Texto**.
4. **Widget de Cuenta Regresiva (Luces de Salida)**:
   - **Propósito**: Luces visuales de la secuencia de salida con sonido sincronizado.
   - **Opciones de Configuración**: Número de luces (1 a 10), orientación horizontal o vertical, animación de desvanecimiento, desenfoque de fondo y resplandor.
5. **Botones de Acción (Action Buttons)**:
   - **Propósito**: Botones táctiles e interactivos para el control de carrera.
   - **Opciones de Configuración**: Acciones (**Iniciar/Pausar**, **Bandera Amarilla**, **Llamada de Audio**, **Restablecer**, **Cambiar Diseño**), etiquetas personalizadas, iconos Material Icons y estilo de color.
6. **Widget de Récords (Records)**:
   - **Propósito**: Muestra récords de la pista y de la sesión (vuelta rápida histórica, récord por carril, récord de vueltas) y logros de pilotos.
   - **Opciones de Configuración**: Tipos de métricas de récord, formato de título, tipografía y estilos de fondo.
7. **Widget de Imagen (Image)**:
   - **Propósito**: Muestra diagramas de circuito, pancartas de patrocinadores, logotipos de clubes y gráficos.
   - **Opciones de Configuración**: Ruta de imagen, modo de escala (**Ajustar**, **Rellenar**, **Estirar**), opacidad y esquinas redondeadas.
8. **Widgets de Información de Texto (Info de Manga, Nombre de Carrera, Evento, Temporada, Pista)**:
   - **Propósito**: Muestra metadatos dinámicos de la carrera (Nombre de Carrera, Manga Actual, Nombre de Pista, Evento y Temporada).
   - **Opciones de Configuración**: **Info de Manga** y **Nombre de Carrera** permiten mostrar u ocultar (**Mostrar etiqueta**) y personalizar (**Texto de la etiqueta**) el prefijo en **Contenido**, además de fuente, tamaño, estilo, alineación y colores.
9. **Widget de Barra de Menú**:
   - **Propósito**: Barra de menú superior del día de carrera: **Inicio** (volver a la preparación, guardar, exportar, historial), **Control de carrera** (controles de manga, alimentación de pista, correcciones), **Ver** (ventanas secundarias), **Personalización** (editores), **Configuración** (idioma) y **Ayuda**. Una insignia a la derecha muestra quién ha iniciado sesión (Espectador, Director de Carrera o Admin); haga clic en ella para iniciar o cerrar sesión.
   - **Opciones de Configuración**: Activar o desactivar la visibilidad de **Inicio**, **Control de carrera**, **Ver**, **Personalización** y **Configuración** en **Contenido** (todas activadas por defecto; **Ayuda** siempre se muestra y no se puede eliminar), además de tipografía del texto del menú, colores, fondo, borde (incluido **Brillo del borde**) y opciones de diseño.
10. **Próximas Mangas (Siguiente Manga y En Espera)**:
    - **Propósito**: Informa a los pilotos sobre la alineación de la próxima manga y rotaciones de carriles.
    - **Opciones de Configuración**: **Siguiente Manga** permite mostrar u ocultar (**Mostrar título**) y personalizar (**Texto del título**) el encabezado en **Contenido**, además de brillo del título, sombreado de filas, contraste de filas alternas y tipografía. Tanto **Siguiente Manga** como **En Espera** admiten **Espaciado de filas** configurable en **Diseño** (**Auto**, **Compacto** o **Personalizado** con **Separación de filas** y **Relleno de fila** en píxeles).
11. **Widgets Personalizados (Custom Widgets)**:
    - **Propósito**: Carga componentes web externos e indicadores de telemetría desde su carpeta de widgets personalizados.
    - **Opciones de Configuración**: Campos de propiedades personalizadas (colores, umbrales, interruptores, textos) definidos en el manifiesto.
12. **Widget Indicador de Drift**:
    - **Propósito**: Muestra un indicador cuando un piloto registra una vuelta de drift durante la manga. Cuando está presente en el diseño (como widget independiente, columna de tabla o ranura de recuadro/inset), reemplaza automáticamente la marca "DRIFT" predeterminada debajo del tiempo de vuelta.
    - **Opciones de Configuración**: Modo de visualización (**Texto estático** con texto personalizable, tipografía y color de texto, o **Imagen de recurso** seleccionada de su biblioteca de imágenes), asignación de carril, color de fondo (con herencia opcional del color del carril), bordes y ubicación en recuadros (insets).
13. **Widget Indicador de Vuelta Mínima**:
    - **Propósito**: Muestra un indicador cuando un piloto activa un evento de tiempo mínimo de vuelta durante la manga, permaneciendo visible hasta que complete su siguiente vuelta válida. Compatible con widgets independientes, columnas de tabla y recuadros (insets).
    - **Opciones de Configuración**: Modo de visualización (**Texto estático** con texto personalizable, tipografía y color de texto, o **Imagen de recurso** seleccionada de su biblioteca de imágenes), asignación de carril, color de fondo (con herencia opcional del color del carril), bordes y ubicación en recuadros (insets).
14. **Widget Indicador de Salida en Falso**:
    - **Propósito**: Muestra un indicador cuando un piloto provoca una salida en falso, permaneciendo visible hasta que complete su siguiente vuelta válida o comience una nueva manga. Compatible con widgets independientes, columnas de tabla y recuadros (insets).
    - **Opciones de Configuración**: Modo de visualización (**Texto estático** con texto personalizable, tipografía y color de texto, o **Imagen de recurso** seleccionada de su biblioteca de imágenes), asignación de carril, color de fondo (con herencia opcional del color del carril), bordes y ubicación en recuadros (insets).
15. **Widget de Reloj (Clock)**:
    - **Propósito**: Muestra la hora local del PC (o cualquier zona horaria IANA) en modo digital, analógico o combinado.
    - **Opciones de Configuración**: Estilo (**Digital**, **Analógico** o **Ambos** apilado, lado a lado o dentro de la esfera), formato de 12/24 horas o automático, segundos, cero inicial, AM/PM, separador parpadeante o personalizado, dígitos de ancho fijo, brillo de dígitos, visualización opcional de fecha (arriba, abajo o en línea con formatos predefinidos o patrón personalizado), etiqueta de zona horaria, estilos de esfera analógica (*Clásico*, *Moderno*, *Ferroviario suizo*, *Cronógrafo de automovilismo*, *Retro vintage*), forma de esfera, números, marcas, estilos de manecillas, movimiento de salto o barrido continuo, y tipografía y colores independientes para cada parte.

16. **Gráficos, Analítica y Widgets Elementales de Ventana**:
    - **Gráfico de Líneas de Carrera (`race-line-graph`)**, **Gráfico de Barras por Vuelta (`lap-bar-chart`)**, **Historial ELO (`elo-history-graph`)**, **Récords de Pista (`track-records`)**, **Detalles de Carril (`heat-expanders`)**, **Resultados del Piloto (`driver-profile`, `driver-stats`, `driver-overall-standing`, `driver-heat-participations`)**, **Selector de Manga (`heat-selector`)**, **Filtros ELO (`elo-filter-bar`)**, **Banner de Estado (`status-banner`)**, **Desglose de Carreras (`season-race-breakdown`)**, **Enfrentamientos ELO (`elo-matchups`)**, **Tabla ELO (`elo-table`)** y **Tabla de Predicciones (`prediction-table`)** (incluyendo récords globales y por carril).
    - Las cuadrículas admiten **Nombre del Coche (`car.name`)**, **Origen de Manga**, **Acción al Clicar Fila** (*Abrir Resultados del Piloto*) y **Expandir con el contenido (empujar página)** en cuadrículas verticales y tablas de resultados (activado en Resultados, Temporada, Predicciones y ELO para desplazar toda la página con una sola barra); la **Barra de Menú** permite configurar **Entradas del menú Ver** personalizadas.

17. **Widget Indicador de Última Vuelta (Datos de Serie y Generales)**:
    - **Propósito**: Muestra una flecha direccional verde o roja que compara el tiempo de la última vuelta de un piloto con una métrica de referencia configurable (promedio personal, mediana, vuelta anterior, mejor vuelta personal, tiempos del líder de serie o general, récords de carril/pista o un tiempo objetivo personalizado). Disponible en **Datos de Serie** (`lastLapTimeIndicator`) y **Datos Generales de Carrera** (`overallLastLapTimeIndicator`), compatible con tarjetas independientes, columnas de cuadrícula, `lane-view` y recuadros (insets).
    - **Opciones de Configuración**: **Métrica de Comparación**, **Tiempo Objetivo (s)** (para referencia personalizada), **Dirección de Flecha** (**Verde Arriba / Rojo Abajo** o **Verde Abajo / Rojo Arriba**), vinculación, alineación y bordes.

Para obtener detalles completos sobre estilo de widgets y desarrollo de widgets personalizados, consulte la [Guía del Editor de Interfaz](ui-editor.es.md) y la [Guía de Widgets Personalizados](custom-widgets.es.md).

---

## Importación, Exportación y Migración

- **Importar Diseño**: Importe un archivo JSON de diseño existente mediante la selección de archivos.
- **Exportar Diseño**: Descargue el diseño activo como un archivo JSON independiente.
- **Copias de Seguridad Previas a la Migración**: Para diseños actualizados desde versiones heredadas, restaure copias de seguridad de instantáneas previas a la migración o exporte diagnósticos de migración para resolución de problemas.
---

## Fondo del diseño {: #canvas-background }

Cada diseño guarda su propio fondo de forma independiente. En el **Modo de edición**, haz clic en un área vacía del lienzo o en el botón **Fondo del diseño** (<span class="material-icons">wallpaper</span>):

- **Preajustes**: Elige entre estilos listos (*Azul RC*, *Box Carbono*, *Neón Ciber*, *Ápice Carmesí*, *Circuito Esmeralda*, *A cuadros*, *Medianoche*, *Transparente*). Los diseños de carrera usan por defecto el degradado azul clásico y los de resultados conservan la imagen predeterminada de resultados si no se personalizan.
- **Relleno e imagen**: Color sólido (opacidad `0–100%` o **Transparente**), degradados **Lineal/Radial/Cónico** o imágenes de la biblioteca de recursos con modo de ajuste, opacidad y tinte/fusión.
- **Efectos visuales**: Superposición de **Patrón** (Cuadrícula, Fibra de carbono, Franjas, Bandera a cuadros, Puntos, Scanlines), **Brillos ambientales**, **Viñeta** y filtros de **Desenfoque, Brillo, Contraste y Saturación**.
- **Alcance**: En diseños con *letterbox*, decide si el fondo cubre **Pantalla completa** o solo el **Marco diseño**.
---

## Anulaciones de Audio del Piloto {: #driver-audio }

Por defecto, cada piloto usa los sonidos configurados en el [Editor de pilotos](driver-editor.es.md). Cada diseño incluye el botón **Anulaciones de audio del piloto** (<span class="material-icons">graphic_eq</span>) en su barra de controles para anular eventos de audio cuando se muestra ese diseño (por ejemplo, anunciar tiempos por voz en una ventana de **Estación de Piloto**).

- **Herencia por defecto**: Todas las ranuras están desmarcadas de inicio y heredan cualquier anulación configurada en el [Editor de carreras](race-editor.es.md#media-driver-audio) o, en su defecto, el perfil de cada piloto. Cuando se configuran en un diseño, estas tienen prioridad sobre las de la carrera por ranura.
- **Anulación por ranura**: En modo de edición, active cualquier ranura para asignar un sonido predefinido, recurso subido, texto a voz (TTS) o **Ninguno** (silenciar).
- **Establecer todo en Ninguno**: En el modo de edición, haga clic en **Establecer todo en Ninguno** para anular y silenciar todas las ranuras de audio del piloto de este diseño en un solo paso. Use **Deshacer** para restaurar las anulaciones anteriores.
- **Restablecer**: Use **Restablecer todo** para volver a heredar los perfiles de los pilotos.
