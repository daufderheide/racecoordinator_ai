# Configuración del Día de Carrera

La pantalla de **Configuración del Día de Carrera** es el punto de partida de todas las competencias en Race Coordinator 2. Desde aquí se arma la alineación de pilotos, se eligen carreras individuales o eventos multietapa y temporadas, se cargan o recuperan carreras guardadas, se gestionan actualizaciones o conexiones al servidor y se lanzan carreras oficiales o demo.

## Resumen {: #overview }

La pantalla está organizada en tres áreas:

- **Panel de Pilotos (Izquierda)**: Dividido en **Pilotos Disponibles** (el plantel listo para correr) y **Pilotos en Carrera** (los participantes activos y su orden de salida).
- **Configuración de Carrera y Controles (Derecha)**: Incluye tarjetas de Inicio Rápido de carreras recientes, selectores de carrera y temporada, resúmenes en tiempo real y botones para iniciar la carrera.
- **Barra de Menú Superior**: Cinco menús (Inicio, Preparación de carrera, Personalización, Configuración y Ayuda) dan acceso rápido a las carreras guardadas, a todos los editores y a la configuración de la aplicación.

## Pilotos Disponibles {: #available-drivers }

La sección **Pilotos Disponibles** lista todos los pilotos y equipos elegibles de su base de datos:

- **Agregar Pilotos**: Arrastre un piloto o equipo a **Pilotos en Carrera**, o haga doble clic para agregarlo al final de la lista.
- **Búsqueda y Atajos de Teclado**: Filtre en tiempo real por nombre o apodo. Use las flechas **Arriba/Abajo** para navegar, **Enter** para agregar el elemento resaltado, **Shift+Enter** (o **Ctrl+Enter**) para agregar **todos** los resultados filtrados, o **Esc** para limpiar la búsqueda.
- **Filtros por Etiqueta**: Filtre participantes mediante etiquetas de colores con selección múltiple. Si elige más de una, use el botón **Todas / Cualquiera** (y **Limpiar** para restablecer).
- **Gestión de Pilotos y Equipos**: Los botones **Equipos** y **Pilotos** muestran el total registrado en la base de datos y abren sus gestores. También puede usar **Cmd/Ctrl+Clic** (o **Cmd/Ctrl+E** sobre un elemento seleccionado) para editarlo directamente.
- **Validación de Roster**: Un piloto ya incluido no puede añadirse dos veces. Si participa un **equipo**, sus integrantes individuales se ocultan de la lista disponible (y viceversa).

## Pilotos en Carrera {: #racing-drivers }

La sección **Pilotos en Carrera** muestra a los participantes elegidos y su orden de salida:

- **Orden de Salida (Seeding)**: El orden vertical define la siembra en las rotaciones de mangas. Arrastre los elementos para reordenarlos.
- **Quitar Pilotos**: Haga doble clic en un participante o arrástrelo de vuelta a **Pilotos Disponibles**.
- **Barra de Acciones**:
    - **Ver Roster Completo (`visibility`)**: Abre el resumen completo del plantel seleccionado.
    - **Agregar Todos (`+`)**: Añade todos los pilotos y equipos elegibles a la carrera.
    - **Quitar Todos (`-`)**: Vacía la lista de participantes.
    - **Aleatorio (`shuffle`)**: Mezcla al azar el orden de salida.
    - **Ordenar por clasificación (`leaderboard`)**: Ordena por puntuación **ELO** (mayor calificación primero; sin puntuación al final). Solo cuentan carreras reales, nunca demo; activo con al menos dos participantes con puntaje.
- **Búsqueda y Etiquetas en Carrera**: Filtre participantes en tiempo real por nombre o etiquetas (**Todas / Cualquiera**). Presione **Enter** para quitar el resaltado, **Shift+Enter** (o **Ctrl+Enter**) para quitar todos los filtrados, **Esc** para limpiar, o **Cmd/Ctrl+Clic** / **Cmd/Ctrl+E** para editarlo.
- **Slotcars y Coches por Carril**: Si la [base de datos de slotcars](car-editor.md) tiene autos, cada participante muestra el botón de auto (`directions_car`) para elegir su coche (o uno por miembro del equipo). Con **Los coches se quedan en su carril** activo, aparece una barra inferior para elegir un auto por carril. Véase [Coches de slot en una carrera](car-editor.md#car-in-race) y [Los coches se quedan en su carril](car-editor.md#cars-in-lanes).

## Selección de Carrera y Temporada {: #race-and-season-selection }

Permite seleccionar el formato de competencia a disputar:

- **Selector de Carrera**: Elija entre carreras individuales o eventos multietapa. Haga clic para abrir la lista y comience a escribir de inmediato para filtrar carreras y eventos por nombre, use las teclas de flecha Arriba/Abajo y Enter para seleccionar, o presione Esc para cerrar. Cada carrera define rotaciones, método de finalización y puntuación.
- **Selector de Temporada**: Asocie la carrera a una temporada para computar puntos, o elija **Ninguna** para carreras independientes.
- **Resumen de Configuración y Puntos**: Muestra reglas, combustible, modo manos libres, circuito, tema o la tabla de posiciones en vivo.
- **Clasificación ELO**: Sin temporada seleccionada, la tarjeta muestra la [clasificación ELO](elo-rankings.md) de todas las carreras reales: posición, puntuación, carreras y victorias, con **PROV** junto a una puntuación provisional. Las carreras de demostración nunca cuentan. El botón de brújula abre ELO Explorer.
- **Proyecciones**: En los diseños Pasos, Parrilla y Tarjetas, cambia a la pestaña **Proyecciones** para previsualizar las predicciones previas de Monte Carlo (posición proyectada, probabilidad de victoria, probabilidad de podio y vueltas o tiempo esperados) para la carrera y alineación seleccionadas. Al igual que la clasificación ELO en la configuración de carrera, las proyecciones utilizan únicamente el historial de carreras reales y excluyen las carreras demo.
- **Editar Carrera Seleccionada**: Pulse el icono de lápiz para modificar los parámetros en el Editor de Carrera.

## Carreras de Inicio Rápido {: #quick-start-races }

Encima del selector de carreras, dos tarjetas de **Inicio Rápido** muestran los dos formatos usados más recientemente para selección inmediata.

## Iniciar una Carrera {: #starting-a-race }

- **Iniciar Carrera**: Comienza la competencia oficial con su hardware activo (Arduino, Trackmate, Phidget o DS).
- **Carrera Demo**: Simula una carrera sin sensores físicos (configurable en **Opciones → Configuración Demo**).
- **Unirse / Finalizar Carrera**: Si ya hay una carrera activa en el servidor, estos botones reemplazan a Iniciar y Demo (con confirmación al finalizar).

## Carreras Guardadas, Auto-Guardado e Historial {: #saved-races }

- **Recuperación Automática**: Si una sesión se cierra inesperadamente en plena carrera, Race Day Setup ofrece cargar el **auto-guardado** al iniciar (se elimina al completar una carrera normalmente).
- **Cargar Carrera (`Archivo → Cargar Carrera`)**: Muestra archivos guardados con etiquetas **Demo** y **Corrupto**; permite **Renombrar** (`edit`), **Eliminar** (`delete`) y **Cargar**.
- **Historial de Carreras (`Archivo → Historial`)**: Muestra resultados guardados de carreras terminadas.
- **Exportar / Importar Ajustes (`Archivo`)**: Guarda o restaura preferencias del cliente en `racecoordinator_settings.json`.

## Actualizaciones, Conexión al Servidor y Acceso {: #updates-and-connection }

- **Pantalla de Carga y Conexión Perdida**: Al iniciar o si se pierde conexión, muestra versiones y un botón **Servidor** para ajustar el destino.
- **Servidor y Contraseña de Director (`Opciones → Servidor`)**: Configure IP/Puerto o introduzca la **Contraseña de Director** para habilitar permisos de edición y dirección cuando la autenticación esté activa.
- **Actualizaciones y Canales (`Opciones → Buscar actualizaciones`)**: Cambie entre **Alpha**, **Beta** y **Oficial** o verifique manualmente. El banner superior permite **Instalar ahora**, **Más tarde**, **Omitir versión**, **Reintentar/Cancelar** y confirma degradaciones de canal.

## Barra de Menú {: #menu-bar }

La barra de menú superior agrupa todo según lo que quiera hacer. La pantalla de carrera usa los mismos nombres, así que lo que aprenda aquí también sirve allí.

- **Inicio**: Reanudar una carrera guardada, abrir el Historial de carreras o el Explorador ELO, o salir de la aplicación.
- **Preparación de carrera**: Todo lo que forma parte de una carrera: Pilotos, Equipos, Coches de slot, Pistas, Carrera, Eventos y Temporadas, además de Configurar carrera demo.
- **Personalización**: El aspecto de Race Coordinator 2: el Editor de diseños, el Editor de temas, Personalizar UI y la biblioteca de Recursos.
- **Configuración**: Idioma, Servidor, Bases de datos, actualizaciones de software, Exportar ajustes e Importar ajustes (una copia de seguridad de su configuración en JSON), y los Niveles de log del cliente y del servidor.
- **Ayuda**: Abrir el Centro de ayuda o el diálogo Acerca de.
