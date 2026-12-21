# Editor de Temporadas

El **Editor de Temporadas** le permite crear, gestionar y revisar temporadas de campeonatos. Una temporada realiza un seguimiento de las posiciones a lo largo de múltiples carreras y eventos, acumula puntos de campeonato para los pilotos, aplica reglas de carreras descartadas y calcula clasificaciones en tiempo real.

## Resumen

El Editor de Temporadas proporciona una interfaz completa para la gestión del campeonato:

- **Selector de Temporadas**: Ubicado en el encabezado superior junto al título de la página, este menú desplegable enumera todas las temporadas guardadas y permite alternar rápidamente entre ellas con los botones de anterior y siguiente.
- **Modo de Solo Lectura**: De forma predeterminada, el editor se abre en modo de solo lectura para evitar cambios accidentales en las clasificaciones y carreras registradas.
- **Modo de Edición**: Al hacer clic en el icono de **Editar** (lápiz) de la barra de herramientas, se desbloquean los campos y las opciones para agregar o eliminar carreras.
- **Guardado Automático Continuo**: Los cambios en nombres, descartes y asignación de carreras se guardan automáticamente en segundo plano.
- **Salir del Modo de Edición**: Al hacer clic en el icono de **Edición Completada** (marca de verificación), se valida la temporada, se persisten los cambios y se restaura el modo de solo lectura.

### Cómo orientarse {: #section-menu }

El Editor de Temporadas funciona como el [Editor de Carreras](race-editor.es.md): el nombre de la temporada, las temporadas guardadas y un menú de secciones están en la columna izquierda, y la temporada se muestra en tarjetas a la derecha, en el grupo **Temporada**: **Ajustes**, **Clasificación** y **Carreras**.

Cada tarjeta muestra un resumen de una línea en su encabezado; haga clic en el encabezado para abrir o cerrar la tarjeta. Haga clic en una sección del menú para abrirla e ir a ella.

La lista **Temporadas guardadas** bajo el nombre de la temporada muestra todas sus temporadas. Haga clic en una temporada para abrirla; si tiene cambios sin guardar, se le pregunta primero. Con más de seis temporadas aparece un cuadro de filtro, y la lista se pliega en una línea como el menú de secciones.

Use el botón **«** de la parte superior de la columna izquierda para plegarla en un carril estrecho y dar todo el ancho a las tarjetas; **»** la vuelve a mostrar. Cada editor con menú de secciones recuerda esta elección.

---

## Acciones de la Barra de Herramientas

La barra de herramientas superior proporciona acciones esenciales de gestión y edición:

- **Atrás**: Regresa a la pantalla anterior o a la Configuración del Día de Carrera.
- **Agregar Temporada (+)**: Crea una nueva plantilla de temporada con la configuración predeterminada y entra en Modo de Edición.
- **Duplicar Temporada**: Clona la temporada actual con un nuevo nombre único.
- **Editar / Edición Completada**: Alterna entre el Modo de Solo Lectura y el Modo de Edición (atajo de teclado: `Cmd/Ctrl+E`).
- **Eliminar Temporada**: Elimina de forma permanente la temporada de campeonato seleccionada tras una confirmación.
- **Deshacer / Rehacer**: Revierte o vuelve a aplicar los cambios recientes realizados durante la sesión.
- **Ayuda (?)**: Inicia el recorrido guiado interactivo que resalta cada sección del editor.

---

## Configuración de la Temporada {: #season-configuration }

El nombre de la temporada está en la parte superior de la columna izquierda; la tarjeta **Ajustes** contiene las reglas de puntuación:

- **Nombre de la Temporada**: Un nombre único para el campeonato que se muestra en clasificaciones, informes y en el Día de Carrera.
- **Carreras Descartadas (Drops)**: El número de carreras con menor puntuación que se descartan del total de puntos de campeonato de cada piloto.

---

## Información de Temporada y Gestión de Carreras {: #season-info-bar }

La parte superior de la tarjeta **Clasificación** muestra el estado de la temporada y el control para agregar carreras:

- **Carreras Disputadas**: Muestra el total de carreras y eventos finalizados incluidos en la temporada.
- **Insignia de Carreras Demo**: Indica si se han incluido carreras de entrenamiento o demostración en el historial.
- **Agregar Carrera**: En Modo de Edición, haga clic en el botón **+ Agregar Carrera** para abrir el cuadro de diálogo y añadir carreras finalizadas del historial a la temporada.

---

## Clasificación de la Temporada {: #season-standings }

La tarjeta **Clasificación** calcula y muestra las posiciones del campeonato en tiempo real:

- **Posición y Podio**: Los pilotos se ordenan por puntos totales; las medallas de oro, plata y bronce destacan a los tres primeros competidores.
- **Nombre del Piloto**: Nombre completo de cada competidor participante.
- **Puntos Netos**: La puntuación oficial utilizada para la clasificación (puntos brutos menos deducciones por descartes).
- **Puntos Descartados**: La suma de puntos descartados según la configuración de carreras descartadas.
- **Puntos Brutos**: El total de puntos obtenidos en todas las carreras disputadas.
- **Carreras Disputadas**: Número de carreras individuales en las que participó el piloto.
- **Puesto ELO**: Posición del piloto según su clasificación ELO calculada únicamente con las carreras incluidas en esta temporada.
- **ELO Temporada**: Puntuación ELO del piloto calculada exclusivamente a partir de las carreras puntuables de esta temporada (comenzando en `1500.0`).

---

## Desgloses de Carreras {: #race-breakdowns }

La tarjeta **Carreras** enumera cada carrera incluida en la temporada:

- **Tarjetas de Carreras Desplegables**: Haga clic en cualquier tarjeta para ver la tabla de resultados de los pilotos con puntos de posición y bonificaciones.
- **Eliminar Carreras**: En Modo de Edición, haga clic en el icono de papelera (<span class="material-icons">delete</span>) para quitar una carrera de la temporada.

---

## Ingesta de paquetes de carrera entre equipos (`.rcpack`) {: #race-package-ingestion }

Para agregar resultados de carreras de otras computadoras a su temporada:

- **Exportar carreras finalizadas**: En la PC de origen, abra el **Historial de carreras** (**Inicio → Historial de carreras** en la Configuración del Día de Carrera, o **Archivo → Historial de carreras** en la pantalla de carrera), elija la carrera finalizada y su ejecución, y haga clic en **Exportar paquete** (<span class="material-icons">file_download</span>) en la tarjeta **Compartir**. Esto empaqueta el historial, configuración de la carrera, tiempos de vuelta, puntos calculados de la temporada y perfiles de pilotos en un archivo `.rcpack`.
- **Ingesta en un solo paso**: En la computadora de destino, abra el Editor de temporadas, entre en Modo de Edición y haga clic en **+ Agregar carrera**. En el diálogo, haga clic en **Importar paquete de carrera...** (<span class="material-icons">file_upload</span>) y seleccione el archivo `.rcpack`.
- **Configuración de carrera y resolución de pilotos**: Un diálogo interactivo asigna pilotos y resuelve conflictos de configuración de carrera (**Renombrar automáticamente**, **Sobrescribir** o **Usar existente**).
- **Integración automática**: La configuración de la carrera, los resultados y puntos de la temporada se guardan en la base de datos local y se agregan a la temporada, recalculando la clasificación, descartes y desempates en tiempo real.

