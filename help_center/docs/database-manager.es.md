# Gestor de Bases de Datos

El **Gestor de Bases de Datos** permite organizar, respaldar, restaurar y alternar entre bases de datos SQLite independientes en Race Coordinator 2. Cada base de datos mantiene una colección aislada de pilotos, equipos, pistas, carreras, eventos, temporadas, diseños de interfaz y recursos multimedia.

---

## Resumen {: #overview }

La pantalla del Gestor de Bases de Datos se organiza como los editores:

1. **Columna izquierda**: El nombre de la base de datos seleccionada, la lista **Bases de datos guardadas** y un menú de secciones. La lista muestra todos los archivos de bases de datos almacenados en su directorio local, con la activa marcada como **Activa**. Haga clic en una base de datos para ver sus detalles a la derecha. Con más de seis bases de datos aparece un cuadro de filtro, y la lista se pliega en una línea como el menú de secciones.
2. **Tarjetas (lado derecho)**: La base de datos seleccionada en tarjetas del grupo **Base de datos**: **Estado** (si está en uso y el control para cambiar a ella), **Contenido** (número de pilotos, equipos y más) y **Almacenamiento** (registros de carreras, carreras guardadas y tamaño del archivo). Cada tarjeta muestra un resumen de una línea en su encabezado; haga clic en el encabezado para abrirla o cerrarla.
3. **Barra de Herramientas del Gestor (Encabezado superior)**: Proporciona acciones para crear, importar, exportar, duplicar, restablecer o eliminar bases de datos.

Use el botón **«** de la parte superior de la columna izquierda para plegarla en un carril estrecho; **»** la vuelve a mostrar.

---

## Estadísticas de la Base de Datos {: #database-statistics }

Cuando se selecciona una base de datos de la lista, las tarjetas **Contenido** y **Almacenamiento** muestran estadísticas en tiempo real y el uso del espacio en disco:

| Métrica | Descripción |
| :--- | :--- |
| **Pilotos** | Número total de perfiles de piloto configurados. |
| **Equipos** | Número total de equipos de carreras. |
| **Coches de slot** | Número total de coches de slot. |
| **Pistas** | Número total de configuraciones de pistas e interfaces de hardware. |
| **Carreras** | Número total de formatos de carreras y rotaciones de tandas. |
| **Eventos** | Número total de eventos multironda. |
| **Temporadas** | Número total de campeonatos de temporada y configuraciones de puntuación. |
| **Recursos** | Número total de imágenes, audios, conjuntos de imágenes, conjuntos de audio y rotaciones. |
| **Registros de Carreras** | Número de registros de resultados de carreras completadas y su tamaño en disco (en MB). |
| **Carreras Guardadas** | Número de sesiones de carrera guardadas en curso o en pausa y su tamaño en disco (en MB). |
| **Tamaño Total** | El tamaño físico del archivo de la base de datos SQLite en disco (en MB). |

---

## Cambio de Bases de Datos {: #switching-databases }

Race Coordinator 2 opera con una base de datos activa a la vez. El estado de la base de datos seleccionada se muestra en la tarjeta **Estado**:

- <span class="material-icons" style="color: #4ade80; vertical-align: middle;">check_circle</span> **Activa**: La base de datos actualmente en uso por el sistema para cronometraje en vivo, operaciones de carrera y almacenamiento.
- <span class="material-icons" style="color: #94a3b8; vertical-align: middle;">check_circle_outline</span> **Usar base de datos**: Se muestra para una base de datos que no está activa en este momento.

### Cómo cambiar de base de datos

1. Haga clic en cualquier base de datos inactiva en la lista **Bases de datos guardadas**.
2. En la tarjeta **Estado**, haga clic en **Usar base de datos**.
3. Confirme el cambio en el cuadro de diálogo.

> [!WARNING]
> Cambiar de base de datos restablece inmediatamente el estado de la sesión de carrera activa y recarga todos los recursos, pilotos y configuraciones desde la base de datos recién activada.

---

## Creación de una Base de Datos {: #creating-a-database }

Para crear una nueva base de datos:

1. Haga clic en el botón **Añadir** (<span class="material-icons" style="vertical-align: middle;">add</span>) en la barra de herramientas superior.
2. Introduzca un nombre único para la nueva base de datos en el diálogo modal.
3. Haga clic en **Aceptar**. Race Coordinator 2 creará una nueva base de datos SQLite con el esquema estándar y recursos predeterminados.

---

## Copia de una Base de Datos {: #copying-a-database }

Para duplicar una base de datos existente:

1. Seleccione la base de datos que desea copiar en la lista **Bases de datos guardadas**.
2. Haga clic en el botón **Copiar** (<span class="material-icons" style="vertical-align: middle;">content_copy</span>) en la barra de herramientas.
3. Introduzca un nombre único para la copia.
4. Haga clic en **Aceptar**. Todos los pilotos, pistas, carreras, temporadas, recursos e historiales se clonarán en el nuevo archivo.

---

## Eliminación de una Base de Datos {: #deleting-a-database }

Para eliminar permanentemente una base de datos:

1. Seleccione la base de datos que desea eliminar en la lista **Bases de datos guardadas**.
2. Haga clic en el botón **Eliminar** (<span class="material-icons" style="color: #ef4444; vertical-align: middle;">delete</span>) en la barra de herramientas.
3. Confirme la eliminación en el diálogo modal.

> [!NOTE]
> La base de datos actualmente activa no se puede eliminar. Para eliminarla, primero cambie a otra base de datos.

---

## Restablecimiento de Fábrica y Recuperación de Carreras Predeterminadas {: #factory-reset }

Si eliminó por error las carreras predeterminadas de fábrica (*Lap Based*, *Fuel Race*, *Practice*), pistas o pilotos iniciales, puede recuperarlos desde el **Gestor de Bases de Datos** (`Administrar → Bases de datos`):

1. **Restablecer la base activa**: Seleccione la base activa, haga clic en el botón **Restablecer** (<span class="material-icons" style="color: #ef4444; vertical-align: middle;">restart_alt</span>) en la barra de herramientas y confirme el aviso. Todos los pilotos, pistas, carreras y recursos personalizados se sustituirán por los valores de fábrica (exporte antes una copia `.zip` si desea conservarlos).
2. **Crear una base nueva sin borrar la actual**: Haga clic en **Añadir** (`+`) en la barra de herramientas del Gestor de Bases de Datos para crear una base aparte inicializada con todas las carreras, pistas y pilotos predeterminados.

> [!TIP]
> Si solo eliminó un **diseño de pantalla** predeterminado (en lugar de una carrera), abra el **Editor de Diseños** (`Administrar → Diseños`) y haga clic en **Añadir Diseño** (`+` / Crear nuevo diseño) para recrearlo desde una plantilla sin reiniciar su base de datos.

---

## Copia de Seguridad y Restauración / Importación y Exportación {: #import-and-export }

### Exportación (Copia de seguridad)

Para crear un archivo de respaldo portátil de una base de datos:

1. Seleccione la base de datos que desea exportar.
2. Haga clic en el botón **Exportar** (<span class="material-icons" style="vertical-align: middle;">file_download</span>) en la barra de herramientas.
3. Race Coordinator 2 generará un archivo `.zip` con marca de tiempo que contiene el archivo de base de datos SQLite y todos los recursos binarios almacenados.

### Importación (Restauración)

Para importar un archivo de base de datos exportado previamente:

1. Haga clic en el botón **Importar** (<span class="material-icons" style="vertical-align: middle;">file_upload</span>) en la barra de herramientas.
2. Seleccione un archivo `.zip` de su equipo.
3. Introduzca un nombre único para la base de datos importada.
4. Race Coordinator 2 extraerá y registrará la base de datos en su instalación local.
