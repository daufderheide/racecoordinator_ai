# Explorador de Clasificación ELO

El **Explorador ELO** permite consultar, auditar, simular y reiniciar clasificaciones ELO **fuera de una carrera activa**. Ábrelo desde **Configuración → Archivo → Explorador ELO**, desde el botón en **Clasificación ELO** o directamente desde **Editor de Temporada**, **Resultados de Temporada**, **Editor de Pilotos** y **Editor de Carreras**.

---

## Ámbitos y Filtros

El ámbito y los filtros están en la columna izquierda, bajo **Filtros**. Debajo, la lista **Pilotos clasificados** muestra cada piloto y equipo clasificado; haz clic en uno para abrir su **Detalle por Piloto**. Las cuatro vistas son pestañas a la derecha, y cada una muestra sus resultados en tarjetas que se abren y se cierran. Usa el botón **«** de la parte superior de la columna izquierda para plegarla en un carril estrecho; **»** la vuelve a mostrar.

- **General**: Clasificación global histórica en todas las carreras válidas.
- **Por Carrera**: Serie ELO independiente calculada solo con ejecuciones de una carrera concreta.
- **Temporada**: ELO calculado exclusivamente con las carreras de una temporada guardada.
- **Real / Demo y Filtros**: Separa datos reales y demo, y filtra por Pilotos/Equipos, ventana de actividad (`3`, `6`, `12` meses) o búsqueda.

---

## Cuatro Vistas de Análisis

1. **Clasificación y Gráfica**: Tabla ordenable con ELO máximo, cambio neto, exportación CSV y gráfica temporal interactiva (clic en piloto abre **Detalle por Piloto**; clic en evento abre **Carrera a Carrera**).
2. **Detalle por Piloto**: Máximos/mínimos, mayor ganancia/pérdida, victorias reales frente a esperadas, gráfica comparativa, registro cronológico de carreras y **Historial Cara a Cara**.
3. **Carrera a Carrera**: Auditoría completa de todas las carreras (Contadas, Práctica, Excluida, Pre-Reinicio, <2 Pilotos, Duplicada) con opción de incluir/excluir y desglose por duelo.
4. **Simulador de Duelos**: Simula parrillas hipotéticas para conocer probabilidades y puntos ELO en juego antes de correr.

---

## Reinicio ELO No Destructivo y Reglas

- **Reiniciar ELO** *(Director)*: Fija una fecha de corte desde ahora o desde una fecha personalizada para General, Carrera, Temporada o Demo sin borrar carreras ni récords. Puede restaurarse en cualquier momento con **Restaurar**.
- **Reglas ELO**: Prueba en vivo o guarda valores predeterminados de Factor K, Rating inicial, multiplicador provisional y manejo de equipos o grupos.

---

## Sincronización ELO del Club (USB y Nube) {: #community-rankings }

Por defecto, el Explorador funciona en **modo PC único**. Los directores pueden activar opcionalmente **Sync Club** desde el icono en la cabecera para compartir clasificaciones entre varios PCs o publicarlas en línea:

- **Identidad del club**: Introduce el **Nombre del club** (obligatorio) y una **Ubicación** opcional.
- **Pilotos identificados por ID**: Cada piloto tiene un ID global que viaja con la sincronización, así que un piloto renombrado conserva una sola puntuación y dos pilotos distintos con el mismo nombre nunca se unen por error. Los pilotos nunca se unen solo por su nombre: un director responde a la pregunta «¿La misma persona?» o los vincula pegando el **ID de Club Sync** del piloto en el [Editor de Pilotos](driver-editor.es.md#club-sync-id).
- **Preguntas «¿La misma persona?»**: Cuando el Nombre, el Apodo o ambos coinciden con un piloto de otro PC, el diálogo de sincronización pregunta si son la misma persona. Pulsa **Misma persona** o **Personas distintas**; la respuesta llega a todos los PC del club con la próxima sincronización o archivo USB. El botón de sincronización muestra cuántas esperan («2 por revisar») y la lista **Pilotos vinculados** permite **Desvincular** una pareja.
- **Datos de carrera para la web**: Cada carrera sincronizada lleva también cómo se corrió (por tiempo o vueltas, mangas), la pista y la longitud de sus carriles, los totales de cada piloto (vueltas, mejor vuelta, media y mediana, regularidad, vueltas lideradas, vueltas y mejor vuelta por carril, puntos, salidas falsas, tiempo de reacción) y el coche usado (nombre, marca, clase, escala, motor; sin fotos ni notas). Marca **Compartir también cada tiempo de vuelta en la web del club** para enviar también cada vuelta; está desactivado por defecto. Los tiempos de vuelta son solo para la web: los otros PC nunca los descargan.
- **Paquete USB sin conexión (`.rcelo.json`)**: Exporta carreras pendientes a USB, importa paquetes de otros PCs o usa un PC con internet para enviar archivos USB al Cloud Hub.
- **Hub en la Nube / GitHub automático**: Activa **Cloud Hub** para enviar carreras completadas, recibir actualizaciones de otras pistas del club y publicar la clasificación en línea (mostrada por apodo, tal como la calcula ELO Explorer):
  - **Hub oficial de RC AI**: Deja en blanco la **URL de Cloud Hub** y la **Clave de acceso** en el primer PC para registrarte automáticamente y obtener una clave (compártela con otros PCs del club o pulsa **Abrir sitio web** para ver tu página).
  - **Hub personalizado**: Introduce tu propia URL de Cloudflare Worker (`cloud/elo-sync-hub/`) y tu **Clave de acceso** para usar tu propio repositorio de GitHub.

Consulta [Sitio web de clasificaciones](elo-website.md) para ver qué muestra el sitio, qué comparte tu club y cómo tener tu propio hub.
