# Editor de coches de slot

El **editor de coches de slot** lleva una lista de tus coches de slot: qué son, la clase en la que corren, su escala y su configuración. Ábrelo desde Race Day Setup con **Administrar → Coches de slot**.

!!! note
    Elige un coche para cada piloto en Race Day Setup y cambia coches entre mangas. Cada manga guarda el coche tal como estaba en la pista, así que los resultados conservan el coche correcto aunque lo edites después.

    La insignia **Vista previa** junto al título indica que esta función aún está tomando forma. Puede cambiar mucho, o incluso desaparecer, mientras recogemos opiniones. Dinos lo que piensas en GitHub o SlotForum.

## Resumen

El editor de coches de slot funciona como el editor de equipos:

- **Selector de coche**: la lista junto al título de la página muestra todos tus coches, ordenados por nombre.
- **Modo solo lectura**: al abrirlo, el coche elegido se muestra con todos los campos bloqueados.
- **Modo edición**: haz clic en el icono **Editar** (lápiz) para desbloquear los campos. Mientras editas, el selector queda bloqueado.
- **Guardado automático**: los cambios se guardan en segundo plano a medida que los haces.
- **Descartar cambios**: si sales con cambios sin guardar o no válidos, se te pide confirmación. Descartar devuelve el coche a su última versión guardada.

### Cómo orientarse {: #section-menu }

El nombre del coche, los coches guardados y un menú de secciones están en la columna izquierda, y los datos son tarjetas a la derecha, en el grupo **Coche**: **Perfil**, **Configuración**, **Tus campos** y **Notas**.

Cada tarjeta muestra un resumen de una línea en su encabezado; haz clic en el encabezado para abrir o cerrar la tarjeta. Haz clic en una sección del menú para abrirla e ir a ella.

La lista **Coches guardados** bajo el nombre muestra todos tus coches. Haz clic en un coche para abrirlo; si tienes cambios sin guardar, se te pregunta primero. Con más de seis coches aparece un cuadro de filtro, y la lista se pliega en una línea como el menú de secciones.

Usa el botón **«** de la parte superior de la columna izquierda para plegarla en un carril estrecho y dar todo el ancho a las tarjetas; **»** la vuelve a mostrar. Cada editor con menú de secciones recuerda esta elección.

## Acciones de la barra de herramientas

- **Atrás**: vuelve a Race Day Setup.
- **Añadir coche (+)**: crea un coche nuevo y lo abre para editar.
- **Duplicar**: copia el coche elegido con un nombre nuevo y único. Útil para un segundo coche del mismo tipo.
- **Editar / Listo**: cambia entre solo lectura y edición.
- **Eliminar**: elimina el coche elegido tras confirmarlo.
- **Exportar**: guarda tus coches de slot en un archivo ZIP. Consulta [Exportar coches de slot](#car-export).
- **Importar**: añade coches de slot desde un archivo. Consulta [Importar coches de slot](#car-import).
- **Deshacer / Rehacer**: retrocede o avanza por tus cambios recientes.
- **Ayuda (?)**: inicia la visita guiada.

## El coche {: #car-profile }

El nombre está en la parte superior de la columna izquierda; la tarjeta **Perfil** recoge qué es el coche:

- **Nombre**: obligatorio y único entre tus coches (por ejemplo «Porsche 911 RSR #92»).
- **Foto**: elige una imagen o sube una foto del coche.
- **Marca / fabricante**: por ejemplo Scalextric, Carrera, Slot.it o NSR.
- **Clase**: la clase en la que corre el coche, como GT3 o Classic. Mientras escribes se sugieren las clases de tus otros coches, para que la misma clase se escriba siempre igual.
- **Escala**: 1/24, 1/32, 1/43, 1/64 (HO), Otra o Sin definir.

## Configuración {: #car-setup }

La tarjeta **Configuración** recoge cómo está preparado el coche. Cada campo es texto libre, para describirlo como lo hace tu club:

- **Motor**: por ejemplo «Slot.it V12/4 21.5k», o pancake / inline en HO.
- **Imán**: tipo y fuerza, o «ninguno» para carreras sin imán.
- **Chasis**, **Relación** (por ejemplo 9/27) y **Neumáticos**.
- **Modificado**: márcalo si el coche se ha cambiado respecto a la versión de fábrica; déjalo vacío para un coche de serie.

La tarjeta **Notas** recoge cualquier otra cosa sobre el coche.

## Tus campos {: #car-custom-fields }

En la tarjeta **Tus campos** puedes añadir tus propios campos, para todo lo que lleve tu club (por ejemplo el peso, el piñón o la guía). En el modo edición, pulsa **Gestionar campos**:

- **Nuevo campo**: ponle un nombre y elige un tipo: **Texto**, **Número**, **Sí / no** o **Elección de una lista** (una opción por línea).
- **Editar**: renombra un campo o cambia sus opciones. El tipo no se puede cambiar una vez añadido el campo.
- **Subir / bajar**: cambia el orden de los campos.
- **Eliminar**: quita el campo, y su valor de todos los coches, tras confirmarlo.

Todos los coches tienen los mismos campos y guardan sus propios valores. Un campo que dejas vacío se queda vacío.

## Coches de slot en una carrera {: #car-in-race }

- **Race Day Setup**: en la lista de pilotos que corren, haz clic en el icono del coche de una fila para elegir un coche de slot. Un equipo elige **Un coche para el equipo** o **Un coche por piloto**. Un coche corre para un solo piloto: un coche que ya tiene otro piloto aparece en gris, y una fila muestra un aviso si una elección recordada choca. RC AI recuerda tu elección para la próxima carrera.
- **Cambiar entre mangas**: el día de carrera, abre **Director de Carrera → Coches de slot…**. Muestra la próxima manga carril por carril; elige otro coche y cambia al instante. Mientras una manga está en curso, las listas están bloqueadas.
- **Modificar mangas**: el icono del coche de un piloto cambia su coche para todas las mangas que aún no se han corrido.
- **Resultados**: cada manga guarda una copia del coche tal como corrió, así que editar o borrar un coche después no cambia los resultados anteriores.

El icono del coche y la opción Coches de slot… solo aparecen cuando hay coches de slot en la base de datos.

## Los coches se quedan en su carril (IROC) {: #cars-in-lanes }

En una carrera IROC los coches se quedan en su carril toda la carrera y los pilotos rotan por los carriles, así cada piloto corre con cada coche.

- **Editor de carreras**: marca **Los coches se quedan en su carril (IROC)** en la sección **Mangas**.
- **Configuración del Día de Carrera**: bajo la lista **Pilotos en Carrera** aparece un cuadro **Coches por carril**. Haz clic para elegir el coche de cada carril. RC AI recuerda los coches por pista. Los iconos de coche de los pilotos se ocultan, porque el coche va con el carril.
- **Cambiar entre mangas**: **Director de Carrera → Coches de slot…** muestra cada carril con su coche. Un coche nuevo cuenta desde la siguiente manga que no se ha corrido.
- **Resultados**: cada manga guarda el coche de cada carril, así ves qué piloto corrió con qué coche.

## Coches de slot en los resultados {: #cars-in-results }

Los resultados muestran el coche con el que corrió cada piloto, tal como era en esa manga. Si editas un coche después, los resultados anteriores no cambian.

- **Resultados de manga** y la página de resultados de un piloto: cada tarjeta de manga muestra el coche junto al carril. Pasa el ratón por encima para ver la clase, la escala y la puesta a punto.
- **Resultados de carrera**: cada piloto muestra su coche bajo su nombre. Si corrió con más de un coche (una carrera IROC o un cambio), indica cuántos; pasa el ratón por encima para ver la lista.

## Estadísticas de coches {: #car-stats }

**Estadísticas de coches** muestra cómo les fue a tus coches de slot en tus carreras guardadas. Ábrelo con el botón del gráfico arriba en el Editor de coches de slot; empieza con el coche que tienes en pantalla. Los filtros están en la columna izquierda (el botón **«** la pliega), y los resultados son una tarjeta a la derecha, con una fila por grupo.

- **Agrupar por**: una fila por coche, clase, campo de puesta a punto (marca, escala, motor, imán, chasis, desarrollo, neumáticos), uno de tus propios campos, pista o piloto. Elige un coche y agrupa por pista o piloto para ver dónde y con quién fue más rápido.
- **Filtros**: limita los resultados a un coche, clase, pista o piloto.
- **Carreras demo**: márcalo para ver los resultados de las carreras demo.
- Los números usan el coche de cada manga tal como corrió, así que editar un coche después no los cambia. No cuentan las vueltas por debajo del tiempo mínimo de vuelta de la carrera ni las vueltas excluidas de los récords.

## Exportar coches de slot {: #car-export }

Haz clic en **Exportar** en la barra de herramientas para guardar todos tus coches de slot en un archivo ZIP, como copia de seguridad o para compartirlos con otro club.

- **Formato**: elige **CSV** o **Excel** para una hoja de cálculo, o **JSON** para un archivo estructurado.
- **Contenido**: una fila por coche con todos sus datos: nombre, foto, marca, clase, escala, reglaje, Modificado (Yes/No) y notas.
- **Tus campos**: cada uno de tus propios campos tiene una columna con el nombre del campo.
- **Fotos**: las fotos de los coches van a una carpeta `images` dentro del ZIP, cada foto una sola vez. La columna Picture indica el archivo.
- **Sin identificadores**: los coches y los campos se reconocen por su nombre, así que el archivo funciona en cualquier base de datos.

## Importar coches de slot {: #car-import }

Haz clic en **Importar** en la barra de herramientas para añadir coches de slot desde un archivo CSV, Excel o JSON, o desde un ZIP hecho con **Exportar**. Descarga una plantilla en la ventana para empezar con las columnas correctas.

- **Fotos**: usa un ZIP de Exportar, o añade los archivos de las fotos junto al CSV. La columna Picture indica el archivo.
- **Primero una vista previa**: ves cada coche antes de guardar nada. Un coche con un nombre que ya tienes es un conflicto: **Omitir**, **Sobrescribir** tu coche, o **Renombrar automáticamente** para importarlo como copia, por ejemplo "Audi R8 (1)".
- **Sobrescribir** solo cambia lo que trae el archivo. Las columnas que el archivo no tiene conservan su valor.
- **Escala**: escríbela como la muestra el editor (1/24, 1/32, 1/43, 1/64 (HO) u Otra), o como 1:32, HO o 32. Una escala que no está en la lista se importa como Otra, y la vista previa lo indica.
- **Tus campos**: una columna que no es un dato del coche pasa a ser uno de tus propios campos, buscado por su nombre. Un campo que aún no tienes se añade (desde una exportación JSON con su tipo, si no como texto), y una opción nueva se añade al campo. La vista previa indica qué se añadirá.
