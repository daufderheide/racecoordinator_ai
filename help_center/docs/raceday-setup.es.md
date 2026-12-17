# Configuración del Día de Carrera

La pantalla de **Configuración del Día de Carrera** es el punto de partida de todas las competencias en Race Coordinator AI. Desde aquí se arma la alineación de pilotos, se eligen carreras individuales o eventos multietapa y temporadas, se cargan o recuperan carreras guardadas, se gestionan actualizaciones o conexiones al servidor y se lanzan carreras oficiales o demo.

## Resumen {: #overview }

La pantalla está organizada en tres áreas:

- **Panel de Pilotos (Izquierda)**: Dividido en **Pilotos Disponibles** (el plantel en la base de datos listo para competir) y **Pilotos en Carrera** (participantes activos con su orden de salida).
- **Configuración y Controles (Derecha)**: Muestra dos tarjetas de **Inicio Rápido**, selectores buscables de **Carrera/Evento** y **Temporada**, resúmenes en tiempo real de reglas, calendario del evento, tabla de temporada o clasificación ELO, y los botones de inicio (**Iniciar Carrera**, **Carrera Demo**, **Duplicar para ejecutar**, **Unirse / Finalizar**).
- **Barra de Menú Superior y Titular**: Acceso a **Archivo**, **Administrar**, **Opciones** y **Ayuda**, junto a los botones superiores del **Recorrido guiado**, **Asistente IA**, **Centro de Ayuda** y **Reportar problema**.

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

- **Selector de Carrera y Evento**: Abra el menú desplegable buscable para elegir una **Carrera** o un **Evento** multietapa. Escriba para filtrar por nombre, navegue con **Arriba/Abajo** + **Enter**, o cierre con **Esc**.
- **Resumen de Eventos Multietapa**: Al elegir un **Evento**, se muestra el tiempo de **Auto-Advance** y una tabla con cada carrera (**#**, **Nombre**, **Método**, **Valor**, **Máx. Pilotos** / **Ilimitado**), además de un banner de advertencia si su alineación supera el límite.
- **Resumen de Carrera y Edición**: Muestra **Clasificación de Manga**, **Clasificación General**, **Método**, **Valor**, **Rotación**, **Combustible**, **Manos Libres** (auto-inicio), **Calentamiento**, **Diseño** y **Circuito**. Pulse el lápiz (`edit`) para abrir el Editor de Carreras.
- **Insignias de Compatibilidad y Duplicar para Ejecutar**:
    - Las insignias **Solo Lectura (`lock`)** o **Ajustes Ignorados (`warning_amber`)** advierten incompatibilidades con la pista o base de datos actual.
    - Si una carrera no puede ejecutarse directamente, aparece **Duplicar para ejecutar (`content_copy`)** en el encabezado y pie inferior para crear una copia editable.
- **Resumen de Temporada y ELO**: Vincule una **Temporada** activa (con tabla en vivo y botón Editar) o elija **Ninguna** para mostrar la [clasificación ELO](elo-rankings.md) de carreras reales (`PROV` indica provisional) con botón brújula hacia **ELO Explorer**.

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

- **Archivo**: **Cargar Carrera**, **Historial de Carreras**, **ELO Explorer**, **Exportar/Importar Ajustes** y **Salir** (`Cmd+Q` / `Alt+F4`).
- **Administrar**: Gestores de **Pilotos**, **Equipos**, **Slotcars** (Vista previa), **Carreras**, **Eventos**, **Temporadas**, **Pistas** (avisa si hay una carrera en curso), **Diseños**, **Recursos** y **Bases de datos**.
- **Opciones**: **Interfaz personalizada**, **Servidor**, **Idioma** (`en`, `de`, `es`, `fr`, `it`, `nl`, `pt`), **Actualizaciones / Canal** y **Configuración Demo**.
- **Ayuda**: **Niveles de registro** (**Cliente**: `DEBUG`/`INFO`/`WARN`/`ERROR`; **Servidor**: `TRACE`/`DEBUG`/`INFO`/`WARN`/`ERROR`), **Asistente IA**, **Centro de Ayuda**, **Reportar problema** y **Acerca de**.
