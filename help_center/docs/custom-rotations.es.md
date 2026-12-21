# Conjuntos de Rotaciones Personalizadas

## Descripción General {: #overview }

El **Editor de Conjuntos de Rotaciones Personalizadas** le permite diseñar, editar y organizar esquemas de rotación de heats a medida para su pista. Mientras que Race Coordinator AI proporciona rotaciones algorítmicas estándar como **Round Robin**, **Round Robin Europeo**, **Heat Individual** y **Carreras Step Up**, los conjuntos de rotaciones personalizadas ofrecen a los directores de carrera un control manual total, carril por carril, sobre la programación de pilotos, el orden de los heats y las asignaciones de carriles.

Un **Activo de Conjunto de Rotaciones Personalizadas** representa una colección (o conjunto) de configuraciones de rotación individuales adaptadas específicamente al número de carriles físicos de una pista (como 2, 4, 6 u 8 carriles). Dentro de un único activo de conjunto de rotaciones personalizadas, puede definir múltiples patrones de rotación optimizados para diferentes cantidades de participantes.

Los conjuntos de rotaciones personalizadas son ideales para:

- **Configuraciones de Pistas Irregulares:** Pistas con características de carril específicas, configuraciones con hándicap o requisitos de calle de boxes.
- **Formatos de Club y Reglas Internas:** Cronogramas de rotación tradicionales de clubes donde deben mantenerse estrictamente emparejamientos de pilotos o secuencias de carriles específicas.
- **Secuencias de Etapas y Turnos Fijos:** Carreras de exhibición especiales, derbis o formatos por equipos donde las secuencias algorítmicas de Round Robin no se ajustan a las reglas del evento.

---

## Cómo Funcionan los Conjuntos de Rotaciones Personalizadas {: #how-custom-rotations-work }

### Capacidad Máxima de Pilotos por Rotación {: #maximum-driver-capacity }

Un activo de conjunto de rotaciones personalizadas no define solo un cronograma estático individual; contiene un **conjunto de rotaciones**, donde **cada rotación especifica una rotación para un número máximo de pilotos** (`numDrivers`).

Dentro de cada rotación:

- **Cabezas de Serie de Pilotos Virtuales:** Los pilotos se identifican mediante números de cabeza de serie: `Piloto 1`, `Piloto 2`, ... hasta `Piloto N` (donde `N` es la capacidad máxima de pilotos de la rotación).
- **Asignaciones de Carril:** Para cada heat, a cada carril físico se le asigna un piloto virtual específico (p. ej. Carril 1: Piloto 1, Carril 2: Piloto 2), o se deja vacío/sin asignar.
- **Siembra de Participantes:** Cuando comienza una carrera, los pilotos registrados se asignan a las cabezas de serie 1 a $M$ según su orden de siembra en la carrera (o un orden de clasificación aleatorio).

Por ejemplo, un activo "Sprint de Club de 4 Carriles" puede contener:

- Una **Rotación de 4 Pilotos:** Un cronograma de 4 heats donde 4 pilotos corren una vez en cada uno de los 4 carriles.
- Una **Rotación de 5 Pilotos:** Un cronograma de 5 heats donde 5 pilotos rotan a través de los 4 carriles, descansando un piloto en cada heat.
- Una **Rotación de 6 Pilotos:** Un cronograma de 6 heats que garantiza un tiempo de pista equilibrado.
- Una **Rotación de 8 Pilotos:** Un cronograma de 8 heats para una mayor concurrencia.

---

### Algoritmo de Selección de Rotación {: #rotation-selection-algorithm }

Cuando comienza una carrera configurada con un formato de rotación personalizada (o cuando el editor de carreras genera la vista previa en vivo de los heats), Race Coordinator AI determina automáticamente qué rotación del conjunto del activo debe utilizarse.

El sistema cuenta el número de pilotos activos participantes (`driverCount`) y selecciona la rotación óptima mediante una estricta **estrategia de priorización de tres niveles**:

#### 1. Nivel 1: Coincidencia Exacta {: #selection-tier-1 }
El sistema busca primero una rotación cuyo número máximo de pilotos configurado (`numDrivers`) **coincida exactamente** con el número de pilotos activos (`numDrivers == driverCount`).

- **Resultado:** Se selecciona la rotación con coincidencia exacta.
- **Mapeo de Carriles:** Cada piloto participante se asigna 1:1 a su cabeza de serie virtual correspondiente (el Piloto 1 corre como Cabeza de serie 1, el Piloto 2 como Cabeza de serie 2, etc.). No hay carriles vacíos a menos que la rotación se haya diseñado explícitamente con carriles desocupados.

#### 2. Nivel 2: Más Cercana por Encima (Rotación Menor Mayor que el Número de Pilotos) {: #selection-tier-2 }
Si ninguna rotación coincide con el recuento exacto, el sistema busca todas las rotaciones del conjunto cuya capacidad máxima de pilotos sea **mayor que** el recuento de pilotos activos (`numDrivers > driverCount`). Entre estas, selecciona la rotación con la **menor diferencia**:

$$\min(\text{numDrivers} - \text{driverCount})$$

- **Resultado:** Se selecciona la rotación más cercana por encima para garantizar que todos los pilotos participantes puedan competir.
- **Gestión de Carriles Vacíos:** Como hay menos pilotos presentes que para los que se diseñó la rotación, cualquier espacio de carril asignado a una cabeza de serie virtual que supere el número de pilotos activos (`Cabeza de serie > driverCount`) se llena automáticamente con un **espacio de piloto vacío** (`Driver.EMPTY_DRIVER`). Ese carril correrá desocupado en ese heat, mientras que todos los pilotos participantes competirán en sus posiciones programadas.

#### 3. Nivel 3: Más Cercana por Debajo (Rotación Mayor Menor que el Número de Pilotos) {: #selection-tier-3 }
Si el número de pilotos activos supera la capacidad máxima de **todas** las rotaciones definidas en el conjunto (por ejemplo, si participan 9 pilotos, pero la rotación más grande del conjunto solo admite 8 pilotos), el sistema recurre a la rotación con la **mayor capacidad inferior al número de pilotos activos**:

$$\min(\text{driverCount} - \text{numDrivers})$$

- **Resultado:** Se selecciona la rotación más cercana por debajo.
- **Limitación de Capacidad:** Solo los pilotos cuya cabeza de serie esté dentro de la capacidad de la rotación seleccionada (Pilotos 1 a `numDrivers`) serán programados para competir en esos heats. Los pilotos con índices de cabeza de serie superiores a `numDrivers` no recibirán asignaciones de heat.

!!! tip "Consejo de Diseño: Cubra Todos los Tamaños de Parrilla"
    Para garantizar que todos los pilotos compitan sin participantes no programados ni carriles vacíos imprevistos, cree una rotación para cada tamaño de parrilla esperado (p. ej., 4, 5, 6, 7 y 8 pilotos) dentro del mismo activo de conjunto de rotaciones personalizadas.

---

### Ejemplos Prácticos de Selección {: #selection-examples }

Suponga que tiene un activo de conjunto de rotaciones personalizadas con tres rotaciones definidas: **4 Pilotos**, **6 Pilotos** y **8 Pilotos**. La tabla siguiente muestra qué rotación selecciona Race Coordinator AI según la cantidad de participantes:

| Pilotos Registrados | Disponibles en Conjunto | Rotación Seleccionada | Regla de Selección | Comportamiento en Pista y Carriles Vacíos |
| :---: | :---: | :---: | :---: | :--- |
| **4 Pilotos** | 4, 6, 8 | **Rotación de 4 Pilotos** | **Nivel 1 (Coincidencia Exacta)** | Ajuste perfecto. Todos los carriles llenos; compiten los 4 pilotos. |
| **5 Pilotos** | 4, 6, 8 | **Rotación de 6 Pilotos** | **Nivel 2 (Más Cercana por Encima)** | Los puestos de cabeza de serie 6 corren vacíos. Compiten los pilotos 1–5. |
| **6 Pilotos** | 4, 6, 8 | **Rotación de 6 Pilotos** | **Nivel 1 (Coincidencia Exacta)** | Ajuste perfecto. Todos los carriles llenos; compiten los 6 pilotos. |
| **7 Pilotos** | 4, 6, 8 | **Rotación de 8 Pilotos** | **Nivel 2 (Más Cercana por Encima)** | Los puestos de cabeza de serie 8 corren vacíos. Compiten los pilotos 1–7. |
| **8 Pilotos** | 4, 6, 8 | **Rotación de 8 Pilotos** | **Nivel 1 (Coincidencia Exacta)** | Ajuste perfecto. Todos los carriles llenos; compiten los 8 pilotos. |
| **9 Pilotos** | 4, 6, 8 | **Rotación de 8 Pilotos** | **Nivel 3 (Más Cercana por Debajo)** | Compiten los pilotos 1–8. El piloto 9 queda sin programar. |

---

## Creación de un Conjunto de Rotaciones Personalizadas {: #creating-custom-rotations }

Para crear un nuevo activo de conjunto de rotaciones personalizadas:

1. Abra el **Gestor de Activos** desde el menú principal o la pantalla de configuración.
2. En la columna izquierda, haga clic en el botón **Nuevo conjunto de rotaciones personalizadas** (o elija **Conjuntos de rotaciones personalizadas** en la lista **Biblioteca** y haga clic en una tarjeta existente para editarla).
3. Se abrirá el **Editor de rotaciones**:
   - Un conjunto nuevo empieza vacío, con un breve mensaje de ayuda y un enlace **Más información sobre conjuntos de rotaciones personalizadas** a esta página.
   - Introduzca un **Nombre del conjunto** único en la parte superior de la columna izquierda.
   - Elija justo debajo su **Pista**. La pista fija el número de carriles de todas las rotaciones del conjunto.
4. Haga clic en **+ Rotación** para añadir su primera rotación (consulte [Adición de Rotaciones al Conjunto](#adding-rotations)).

### Cómo orientarse {: #section-menu }

El Editor de rotaciones tiene tres columnas:

- **Izquierda:** el **Nombre del conjunto**, la **Pista**, la lista **Conjuntos de rotaciones guardados** y la paleta **Pilotos** de la rotación abierta.
- **Centro:** una pestaña por rotación, la barra de la rotación abierta y su **cuadrícula de mangas**.
- **Derecha:** comprobaciones en vivo de la rotación abierta: **Equilibrio de carriles**, **Descanso entre mangas** y **Tamaños de parrilla**.

La lista **Conjuntos de rotaciones guardados** muestra todos sus conjuntos. Haga clic en un conjunto para abrirlo; si tiene cambios sin guardar, se le pregunta antes. Con más de seis conjuntos aparece un cuadro de filtro, y la lista se puede plegar a una sola línea.

El botón **«** en la parte superior de la columna izquierda la pliega en una franja estrecha para dar más espacio a la cuadrícula; **»** la recupera.

---

## Diseño de Heats y Carriles {: #designing-heats }

### Adición de Rotaciones al Conjunto {: #adding-rotations }

Cada rotación tiene su propia pestaña encima de la cuadrícula, con el nombre de su número de pilotos (por ejemplo **6 pilotos**). Haga clic en una pestaña para abrir esa rotación.

1. Haga clic en **+ Rotación** tras la última pestaña (o en `+` en la barra de título). La nueva rotación recibe el menor número de pilotos, a partir del número de carriles, que aún no exista en el conjunto, y una manga vacía.
2. Ajuste **Pilotos** en la barra bajo las pestañas. Es la capacidad máxima de pilotos de la rotación; la paleta **Pilotos** sigue este valor.
3. Opcionalmente, introduzca una **Descripción** para identificar la rotación (p. ej., `EURO D18 G3-666 X>1`, `Formato Sprint` o `Exhibición`). Una rotación nueva empieza en blanco; una rotación importada recibe el nombre del archivo.
4. Haga clic en **Rellenar como round robin** para sustituir las mangas por un round robin: una manga por piloto, y cada piloto avanza un carril en cada manga. Con al menos tantos pilotos como carriles, cada piloto corre una vez en cada carril.

La barra también muestra el número de mangas y tiene los botones **+ Manga**, **Exportar**, **Igualdad de carriles** y **Eliminar rotación**.

### Adición y Reordenación de Heats {: #adding-heats }

La **cuadrícula de mangas** tiene una fila por manga y una columna por carril en el color del carril. Cuando algún piloto no corre una manga, aparece en una fila **Descansa** justo debajo de los carriles de esa manga y puede hacerse clic en él para resaltarlo o arrastrarlo a cualquier carril.

- **Añadir manga:** haga clic en **+ Manga** en la barra de la rotación.
- **Etiqueta de la manga:** cada fila muestra **Manga k**, su grupo (y su escalón, si la rotación usa escalones) y `#n`, el número de manga original. El `#n` sigue a la manga cuando la mueve; las mangas nuevas muestran `#--`.
- **Reordenar mangas:** arrastre una fila por su asa (`drag_indicator`) a la derecha.
- **Eliminar manga:** haga clic en la papelera al final de la fila.

### Asignación de Pilotos a Carriles {: #assigning-drivers }

La paleta **Pilotos** de la columna izquierda tiene una ficha por cada piloto de la rotación abierta (1 a N). El pequeño **×k** de una ficha es el número de mangas que corre ese piloto. Debajo, la fila **Ascenso** contiene las fichas de ascenso (consulte [Grupo de Pilotos de Ascenso](#step-up-driver-pool)).

- **Arrastrar y soltar:** arrastre una ficha a un carril.
- **Teclado:** haga clic en un carril y escriba 1–9 para colocar ese piloto, o `s` y luego un número para un piloto de ascenso. Tras un número, la selección pasa al siguiente carril. Supr o Retroceso vacía el carril, las flechas mueven la selección y Esc la quita. Los números mayores que el número de pilotos de la rotación se ignoran.
- **Intercambiar:** si escribe o suelta un piloto que ya está en esa manga, los dos intercambian carril. Arrastre un piloto de un carril a otro para intercambiarlos, también entre mangas.
- **Vaciar carril:** haga doble clic en un carril para vaciarlo.
- **Resaltar pilotos:** haga clic en una ficha (o en un nombre de piloto en las comprobaciones de la derecha) para resaltar ese piloto en todas las mangas. Las mangas sin ese piloto se atenúan, y las mangas con un piloto resaltado muestran un punto de color. Puede resaltar varios pilotos, cada uno con su color; vuelva a hacer clic en un piloto para quitar el resaltado.

### Asignaciones de Grupo {: #group-assignments }

Cada fila de manga tiene, junto al asa, una casilla numérica para el **Grupo**:

- Asigne mangas a diferentes números de grupo (p. ej., Grupo 1, Grupo 2) al organizar carreras por grupos.
- Los pilotos de diferentes grupos compiten de forma independiente, y las clasificaciones pueden separarse por grupo en la configuración de la carrera.
- Si la rotación usa grupos o escalones, una barra de filtro sobre la cuadrícula permite mostrar un grupo o escalón cada vez.

### Validación de la Igualdad de Carriles {: #lane-equality-validation }

La equidad es fundamental en el slot car racing. Race Coordinator AI comprueba el reparto de carriles de cada rotación mientras la edita:

- **Icono de pestaña:** cada pestaña de rotación muestra una marca verde cuando todos los pilotos corren cada carril las mismas veces, y una advertencia naranja si no.
- **Equilibrio de carriles:** el panel de arriba a la derecha muestra cuántas veces corre cada piloto en cada carril. Verde es un reparto igual, naranja demasiado poco (a menudo 0), rojo demasiado (2 o más). Encima de la tabla se indica si todos los pilotos corren cada carril por igual o cuántos no.
- **Informe de igualdad:** haga clic en **Igualdad de carriles** en la barra de la rotación para abrir el **Informe de igualdad de carriles**, que indica carril por carril qué pilotos lo corren más o menos veces que los demás.

### Descanso entre mangas {: #rest-between-heats }

El panel **Descanso entre mangas** tiene una franja por piloto con un bloque por manga; los bloques llenos son las mangas que corre ese piloto. Los huecos muestran cuánto espera un piloto, y al pasar el ratón por una franja se ve la espera más larga. Así detecta pilotos que corren mangas seguidas o esperan demasiado.

### Tamaños de parrilla {: #field-sizes }

El panel **Tamaños de parrilla** muestra, para cada número de pilotos, qué rotación del conjunto usaría una carrera:

- **exacta:** el conjunto tiene una rotación para exactamente ese número de pilotos.
- **k vacío(s):** se usa la rotación mayor más cercana, y sus k plazas de piloto sobrantes corren como carriles vacíos.
- **k no corren:** solo hay rotaciones menores; se usa la más cercana y k pilotos no corren.

Es la misma regla que el [Algoritmo de Selección de Rotación](#rotation-selection-algorithm). Las filas que usan la rotación abierta aparecen resaltadas.

### Ordenación y Organización de Rotaciones {: #sorting-rotations }

- **Ordenar rotaciones:** haga clic en el botón **Ordenar rotaciones por cantidad de pilotos** (`swap_vert`) de la barra de título para ordenar las pestañas de rotación de menor a mayor número de pilotos (p. ej., 4 pilotos, luego 5, luego 6).

---

## Carreras Step Up y Escalones de Progresión {: #step-up-races }

Race Coordinator AI es totalmente compatible con **carreras Step Up** (también conocidas como carreras de escalera, progresión por mangas principales o bump-up) dentro de conjuntos de rotaciones personalizadas. En un formato step up, la competición se organiza en niveles o rondas ascendentes—como **Final D $\rightarrow$ Final C $\rightarrow$ Final B $\rightarrow$ Final A**. Los participantes con posiciones más bajas compiten en las fases iniciales, y los mejores clasificados ascienden ("step up") a las rondas siguientes para medirse con los pilotos cabezas de serie situados en niveles superiores.

### Grupo de Pilotos de Ascenso {: #step-up-driver-pool }

La paleta **Pilotos** tiene, bajo las fichas de pilotos, una fila **Ascenso**:

- **Número de pilotos de ascenso:** la casilla numérica de la fila **Ascenso** fija cuántas fichas de ascenso hay. Su valor predeterminado es el número de ascenso más alto presente en el conjunto de rotaciones, o `2` si no se usa ninguno, y puede ajustarse de 1 a 99.
- **Fichas de ascenso:** los pilotos de ascenso muestran una flecha hacia arriba (`arrow_upward`) y un número (`Ascenso 1`, `Ascenso 2`, etc.).
- **Asignación a carriles:** arrastre una ficha de ascenso a un carril del Escalón 2 o superior, o haga clic en el carril y escriba `s` y luego el número. Durante la carrera, estas plazas las ocupan los pilotos que ascienden del escalón anterior.

### Límites de Ascenso y Escalones {: #step-up-boundaries }

La transición entre fases se gestiona mediante **Límites de Ascenso**:

- **Terminar un escalón:** pase el ratón entre dos mangas y haga clic en **+ terminar el escalón aquí**. Aparece una fila morada, por ejemplo *«El escalón 1 termina aquí · los mejores suben al escalón 2»*. La manga de encima es la última de ese escalón.
- **Quitar un límite:** haga clic en **Quitar** en la fila morada.
- **Cálculo automático de escalones:** cada manga tras un límite en ese grupo pasa al escalón siguiente (Escalón 1, luego **Escalón 2**, **Escalón 3**, etc.). El escalón aparece en la etiqueta de cada manga (`Escalón N`), y la barra de filtro permite mostrar un escalón cada vez.
- **Ascenso Dinámico el Día de la Carrera:** Cuando finaliza el heat límite programado durante la jornada de carreras, el motor calcula la clasificación acumulada del escalón y promueve de inmediato a los mejores clasificados a las posiciones de `Ascenso 1`, `Ascenso 2`, etc. del siguiente escalón.

### Ascensos Variables por Escalón {: #variable-step-ups }

A diferencia de las carreras step up algorítmicas estándar que imponen un número uniforme de ascensos en todas las rondas (p. ej., exactamente 2 pilotos suben en cada fase), los conjuntos de rotaciones personalizadas admiten **ascensos variables por escalón**:

- **Esquemas Personalizados de Ascenso:** Puede configurar diferentes cantidades de pilotos que suben en cada nivel. Por ejemplo:
  - **Escalón 1 (Final D):** Los 2 mejores pilotos ascienden al Escalón 2 (`Ascenso 1` y `Ascenso 2`).
  - **Escalón 2 (Final C):** Los 3 mejores pilotos ascienden al Escalón 3 (`Ascenso 1`, `Ascenso 2` y `Ascenso 3`).
  - **Escalón 3 (Final B):** Solo el 1 mejor piloto asciende a la Final A (`Ascenso 1`).
- El motor de carreras analiza las fichas de ascenso asignadas en cada escalón y promueve exactamente el número requerido de pilotos.

### Reglas y Validación de Ascensos {: #step-up-validation }

El editor aplica reglas esenciales para garantizar un desarrollo correcto:

- **Sin Pilotos de Ascenso en el Escalón 1:** El Escalón 1 es la ronda inicial donde todos los participantes deben ser pilotos registrados. Colocar un piloto de ascenso en el Escalón 1 no es válido porque no existe una ronda anterior de la cual clasificar. El editor muestra un icono de advertencia (`warning`) con el mensaje *"El escalón 1 no puede contener pilotos de ascenso."*, y el servidor denegará guardar configuraciones inválidas en el escalón 1.
- **Grupos Independientes:** Si se usan varios grupos (p. ej., Grupo 1 y Grupo 2), las escaleras de progresión y los límites de ascenso se calculan de manera independiente dentro de cada grupo.
- **Protección del Orden de Ejecución:** Las carreras step up requieren una finalización secuencial estricta para resolver los clasificados antes de iniciar el siguiente escalón. Por este motivo, opciones como **Veces a Través de Heats** ($> 1$) e **Invertir Heats** se desactivan automáticamente en carreras con ascensos para preservar la jerarquía clasificatoria.

---

## Importación y Exportación de Rotaciones {: #importing-exporting }

Puede compartir rotaciones entre equipos o archivarlas:

- **Exportar Activo Completo:** Haga clic en el botón **Exportar** de la barra de herramientas superior para descargar todo el activo de conjunto de rotaciones personalizadas como archivo `.json`.
- **Exportar Rotación Individual:** haga clic en **Exportar** en la barra de la rotación para exportar solo la rotación abierta.
- **Importar Rotaciones:** Haga clic en **Importar** para cargar archivos `.json` o archivos heredados de Race Coordinator (`.txt` en formato RC1) en su activo. La descripción de la rotación adoptará automáticamente por defecto el nombre del archivo importado.

---

## Uso de Conjuntos de Rotaciones Personalizadas en Carreras {: #using-in-races }

Una vez guardado su activo de conjunto de rotaciones personalizadas:

1. Abra el [Editor de Carreras](race-editor.md).
2. En la sección **Configuración de Carrera** del panel izquierdo, establezca el **Formato de Rotación de Heats** en **Conjunto de rotaciones personalizadas**.
3. Seleccione su activo de conjunto de rotaciones personalizadas en el menú desplegable **Conjunto de rotaciones personalizadas**.
4. Ajuste la configuración según lo deseado:
   - **Veces a Través de Heats:** Repite la secuencia completa de rotación personalizada $N$ veces (desactivado si hay ascensos).
   - **Invertir Heats:** Invierte el orden de los heats para correr la secuencia al revés (desactivado si hay ascensos).
5. **Integración con Step Up:** Si su rotación personalizada contiene límites de ascenso y pilotos de ascenso, Race Coordinator AI gestionará la promoción de pilotos entre fases de manera totalmente automática. En la **Vista Previa de Heats en Vivo**, los escalones iniciales muestran los pilotos asignados mientras que los escalones superiores muestran insignias provisionales de ascenso que se completarán el día de la carrera.
6. Utilice el control deslizante de **Vista Previa de Pilotos** y examine la **Vista Previa de Heats en Vivo** en el panel derecho para comprobar las asignaciones antes del día de la carrera.
