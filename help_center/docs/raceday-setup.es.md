# Configuración del Día de Carrera

La pantalla de **Configuración del Día de Carrera** es el punto de partida de todas las competencias en Race Coordinator AI. Desde aquí se configuran los pilotos participantes, se seleccionan los formatos de carrera y temporadas, se revisan las rotaciones y se inician las carreras oficiales o de demostración.

## Resumen {: #overview }

La pantalla se organiza en dos paneles principales:

- **Panel de Pilotos (Izquierda)**: Dividido en **Pilotos Disponibles** (el plantel listo para correr) y **Pilotos en Carrera** (los participantes activos y su orden de salida).
- **Configuración de Carrera y Controles (Derecha)**: Incluye tarjetas de Inicio Rápido de carreras recientes, selectores de carrera y temporada, resúmenes en tiempo real y botones para iniciar la carrera.
- **Barra de Menú Superior**: Cinco menús (Inicio, Preparación de carrera, Personalización, Configuración y Ayuda) dan acceso rápido a las carreras guardadas, a todos los editores y a la configuración de la aplicación.

## Pilotos Disponibles {: #available-drivers }

La sección **Pilotos Disponibles** muestra todos los pilotos y equipos de la base de datos disponibles para competir:

- **Agregar Pilotos**: Arrastre y suelte pilotos a la lista de carrera, o haga doble clic para agregarlos al final de la lista.
- **Búsqueda y Filtros**: Filtre en tiempo real por nombre o apodo. Navegue con las flechas y presione Enter para agregar.
- **Filtros por Etiqueta**: Filtre participantes mediante etiquetas de colores personalizadas.
- **Gestión de Pilotos y Equipos**: Haga clic en **Equipos** o **Pilotos** para abrir los respectivos gestores. También puede hacer **Cmd/Ctrl+Clic** sobre cualquier piloto o equipo (o presionar **Cmd/Ctrl+E** con uno seleccionado) para abrirlo directamente en modo de edición.
- **Validación de Roster**: Los pilotos ya seleccionados no se pueden duplicar. Si se selecciona un equipo, sus miembros individuales se ocultan de la lista disponible.

## Pilotos en Carrera {: #racing-drivers }

La sección **Pilotos en Carrera** muestra los participantes seleccionados y define su orden de salida:

- **Orden de Salida (Seeding)**: El orden en esta lista determina los puestos en las rotaciones. Arrastre los pilotos para reordenar las posiciones.
- **Quitar Pilotos**: Haga doble clic sobre un piloto o arrástrelo fuera de la lista para quitarlo de la carrera.
- **Barra de Acciones**:
    - **Ver Roster Completo**: Abre la ventana con todos los pilotos y equipos.
    - **Agregar Todos (+)**: Agrega todos los pilotos disponibles a la carrera con un solo clic.
    - **Quitar Todos (-)**: Vacía la lista de carrera.
    - **Aleatorio (Shuffle)**: Mezcla aleatoriamente las posiciones de salida.
    - **Ordenar por clasificación**: Ordena a los pilotos por su puntuación ELO, la más alta primero, para que el piloto mejor clasificado salga primero. Los pilotos y equipos sin puntuación van al final, en su orden actual. Solo cuentan las carreras reales, nunca las de demostración. El botón está desactivado hasta que haya puntuaciones y al menos dos participantes.
- **Buscar Pilotos en Carrera**: Busque participantes en la carrera, presione **Enter** para quitarlos, o use **Cmd/Ctrl+Clic** (o **Cmd/Ctrl+E** sobre un participante seleccionado) para editarlos directamente.
- **Slotcars**: Cuando la [base de datos de slotcars](car-editor.md) tiene coches, cada participante muestra un icono de coche: haz clic para elegir su coche (un equipo puede tener un coche o uno por piloto). La elección se recuerda para la próxima vez. Con **Los coches se quedan en su carril** activado, eliges un coche por carril. Consulta [Coches de slot en una carrera](car-editor.md#car-in-race) y [Los coches se quedan en su carril](car-editor.md#cars-in-lanes).

## Selección de Carrera y Temporada {: #race-and-season-selection }

Permite seleccionar el formato de competencia a disputar:

- **Selector de Carrera**: Elija entre carreras individuales o eventos multietapa. Haga clic para abrir la lista y comience a escribir de inmediato para filtrar carreras y eventos por nombre, use las teclas de flecha Arriba/Abajo y Enter para seleccionar, o presione Esc para cerrar. Cada carrera define rotaciones, método de finalización y puntuación.
- **Selector de Temporada**: Asocie la carrera a una temporada para computar puntos, o elija **Ninguna** para carreras independientes.
- **Resumen de Configuración y Puntos**: Muestra reglas, combustible, modo manos libres, circuito, tema o la tabla de posiciones en vivo.
- **Clasificación ELO**: Sin temporada seleccionada, la tarjeta muestra la [clasificación ELO](elo-rankings.md) de todas las carreras reales: posición, puntuación, carreras y victorias, con **PROV** junto a una puntuación provisional. Las carreras de demostración nunca cuentan. El botón de brújula abre ELO Explorer.
- **Proyecciones**: En los diseños Pasos, Parrilla y Tarjetas, cambia a la pestaña **Proyecciones** para previsualizar las predicciones previas de Monte Carlo (posición proyectada, probabilidad de victoria, probabilidad de podio y vueltas o tiempo esperados) para la carrera y alineación seleccionadas según el ritmo histórico en pista. Cuando aún no existe historial real en la pista, las proyecciones usan automáticamente carreras demo completadas (marcadas con la insignia **DEMO**), y puedes alternar entre datos reales y demo cuando ambos están disponibles.
- **Editar Carrera Seleccionada**: Pulse el icono de lápiz para modificar los parámetros en el Editor de Carrera.

## Carreras de Inicio Rápido {: #quick-start-races }

Sobre el selector de carreras, dos tarjetas de **Inicio Rápido** muestran las dos configuraciones usadas más recientemente. Un clic selecciona la carrera de inmediato.

## Iniciar una Carrera {: #starting-a-race }

Cuando la alineación y el formato estén listos, use los botones inferiores:

- **Iniciar Carrera**: Comienza la carrera oficial con la interfaz de hardware de pista activa.
- **Carrera Demo**: Simula una carrera sin sensores para probar gráficos y sonidos.
- **Unirse / Terminar Carrera**: Durante una carrera en curso, permite regresar a la sesión o darla por finalizada.

## Barra de Menú {: #menu-bar }

La barra de menú superior agrupa todo según lo que quiera hacer. La pantalla de carrera usa los mismos nombres, así que lo que aprenda aquí también sirve allí.

- **Inicio**: Reanudar una carrera guardada, abrir el Historial de carreras o el Explorador ELO, o salir de la aplicación.
- **Preparación de carrera**: Todo lo que forma parte de una carrera: Pilotos, Equipos, Coches de slot, Pistas, Formatos de carrera, Eventos y Temporadas, además de Configurar carrera demo.
- **Personalización**: El aspecto de Race Coordinator: el Editor de diseños, el Editor de temas, Personalizar UI y la biblioteca de Recursos.
- **Configuración**: Idioma, Servidor, Bases de datos, actualizaciones de software, Exportar ajustes e Importar ajustes (una copia de seguridad de su configuración en JSON), y los Niveles de log del cliente y del servidor.
- **Ayuda**: Abrir el Centro de ayuda o el diálogo Acerca de.
