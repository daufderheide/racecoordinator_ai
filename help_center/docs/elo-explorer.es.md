# Explorador de Clasificación ELO

El **Explorador ELO** permite consultar, auditar, simular y reiniciar clasificaciones ELO **fuera de una carrera activa**. Ábrelo desde **Configuración → Archivo → Explorador ELO**, desde el botón en **Clasificación ELO** o directamente desde **Editor de Temporada**, **Resultados de Temporada**, **Editor de Pilotos** y **Editor de Carreras**.

---

## Ámbitos y Filtros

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

## Sincronización ELO del Club (USB y Nube)

Por defecto, el Explorador funciona en **modo PC único**. Los directores pueden activar opcionalmente **Sync Club** desde el icono en la cabecera:

- **Vinculación automática por `(Nombre, Apodo)`**: Las coincidencias exactas vinculan pilotos entre pistas automáticamente y el diálogo avisa sobre colisiones parciales.
- **Paquete USB sin conexión (`.rcelo.json`)**: Exporta carreras pendientes a USB, importa paquetes de otros PCs o usa un PC con internet para enviar archivos USB al Cloud Hub.
- **Hub en la Nube / GitHub automático**: Configura ID del club, pista, clave y URL del Worker para sincronizar carreras automáticamente y ponerlas en cola sin conexión.

---

## Clasificación de la comunidad {: #community-rankings }

Muestra la clasificación de tu club en la web **Race Coordinator AI Driver Rankings**, junto a otros clubes. Abre el diálogo de sincronización con **Club Sync** y usa la tarjeta **Clasificación de la comunidad RC AI** de arriba:

- Activa **Compartir nuestra clasificación con la comunidad**, escribe el **Nombre del club** (y una ubicación si quieres) y pulsa **Guardar**. El club se registra solo; no hace falta cuenta ni configuración.
- La web muestra las puntuaciones **tal como las muestra el ELO Explorer**: allí no se recalcula nada. Los pilotos aparecen por su apodo.
- La app envía la clasificación al iniciarse y tras cada carrera. **Enviar ahora** la envía al momento y **Abrir la web** abre la página de tu club.
- Desactívalo para dejar de enviar. Mientras la web no esté disponible, la tarjeta muestra **Próximamente**.
