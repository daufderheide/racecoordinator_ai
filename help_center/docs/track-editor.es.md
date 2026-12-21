# Editor de Pistas

El **Editor de Pistas** es la interfaz central de configuración para modelar su circuito físico de slot cars, personalizar las dimensiones y colores de los carriles y establecer la comunicación con su hardware de cronometraje, relés de alimentación, sensores y sistemas de iluminación visual.

Race Coordinator AI incorpora una avanzada arquitectura multi-interfaz que permite ejecutar simultáneamente múltiples controladores de cronometraje y control (**Arduino**, **Trackmate**, **Phidget** y **DS**) en una sola pista.

---

## Descripción General y Guardado Automático

El Editor de Pistas proporciona una interfaz unificada para seleccionar, visualizar, configurar y probar sus pistas de slot car:

- **Selector de Pistas**: Ubicado en el encabezado superior junto al título de la página, este menú desplegable lista todas las pistas configuradas y le permite alternar rápidamente entre ellas.
- **Modo Solo Lectura**: De forma predeterminada, al abrir el editor se muestran las propiedades de la pista, la disposición de carriles y las interfaces de hardware en modo solo lectura. Los campos de formulario, la gestión de carriles y las acciones de interfaz están bloqueados para evitar modificaciones accidentales.
- **Modo Edición**: Al hacer clic en el icono de **Editar** (lápiz) de la barra de herramientas, se desbloquean los controles de configuración, la reordenación de carriles y las interfaces de hardware. En el modo de edición, el desplegable de pistas permanece bloqueado para evitar salir accidentalmente de los cambios sin guardar.
- **Guardado Automático Continuo**: A medida que realiza modificaciones (renombrar, cambiar dimensiones de carriles, reordenar carriles o ajustar pines), sus cambios se guardan automáticamente en segundo plano en el servidor sin salir del modo de edición.
- **Finalizar Edición**: Al hacer clic en el icono **Finalizar Edición** (marca de verificación), se validan los cambios, se asegura su persistencia en el servidor y se regresa al modo solo lectura.
- **Descartar Cambios**: Si intenta salir del editor con cambios no guardados o no válidos, un cuadro de diálogo solicitará confirmación. Al descartar, se revierten todas las modificaciones a la última versión guardada y se restaura el modo solo lectura.

### Cómo orientarse {: #section-menu }

El Editor de Pistas funciona como el [Editor de Carreras](race-editor.es.md): el nombre de la pista, las pistas guardadas y un menú de secciones están en la columna izquierda, y los ajustes son tarjetas a la derecha, en dos grupos:

- **Pista:** General (secciones y escala) y Carriles.
- **Hardware:** Añadir interfaz y, después, una tarjeta por cada interfaz de la pista, como **Arduino 1**. Aquí asigna pines y canales a las funciones de la pista, configura tiras LED RGB direccionables y prueba sensores y relés en tiempo real.

Cada tarjeta muestra un resumen de una línea en su encabezado; haga clic en el encabezado para abrir o cerrar la tarjeta. Haga clic en una sección del menú para abrirla e ir a ella; cada interfaz tiene su propia entrada en el menú.

La lista **Pistas guardadas** bajo el nombre de la pista muestra todas sus pistas. Haga clic en una pista para abrirla; si tiene cambios sin guardar, se le pregunta primero. Con más de seis pistas aparece un cuadro de filtro, y la lista se pliega en una línea como el menú de secciones.

Use el botón **«** de la parte superior de la columna izquierda para plegarla en un carril estrecho y dar todo el ancho a las tarjetas; **»** la vuelve a mostrar. Cada editor con menú de secciones recuerda esta elección.

Todas las modificaciones realizadas en el Editor de Pistas se **validan y guardan automáticamente en tiempo real**. Si se detecta una configuración no válida (como un nombre en blanco o duplicado, o un pin requerido sin asignar), el guardado se detiene temporalmente y avisos visuales destacan los campos que requieren corrección.

---

## Configuración General de la Pista {: #track-settings }

El nombre de la pista, en la parte superior de la columna izquierda, y la tarjeta **General** definen las propiedades fundamentales de su circuito:

### Nombre de la Pista (Track Name)
Identificador único para su circuito en la base de datos de Race Coordinator AI. Cada pista debe tener un nombre distintivo.

### Número de Secciones de Pista (Number of Track Sections)
Define el número de segmentos en los que se divide su pista. Cumple dos funciones clave:

1. **Puntuación de Vuelta Parcial al Final de la Manga**:
   - El valor predeterminado **100** representa una división porcentual, permitiendo a los directores de carrera otorgar vueltas parciales con dos decimales de precisión (ej. $14{,}65$ vueltas) según la posición donde se detiene el coche al sonar la campana de fin de manga.
   - Si utiliza postes o marcas físicas a lo largo del circuito, ajuste este número a la cantidad de marcas (ej. 20 marcas en una pista de 18 metros). Al terminar la manga, los comisarios registran el número de marca más cercano superado por cada coche.
2. **Cronometraje de Sectores / Tiempos Parciales**:
   - Cuando se configuran sensores de sector, este valor define la división lógica de los tramos de la pista.

### Escala de la Pista (Track Scale)
Seleccione la escala física de su trazado en el menú desplegable:

- **1:1 (Escala Real)**
- **Escala 1:24** (Slot cars comerciales grandes / carrocerías rígidas)
- **Escala 1:32** (Estándar de clubes y circuitos domésticos, Carrera, Scalextric, Policar)
- **Escala 1:43** (Circuitos compactos analógicos y digitales)
- **Escala 1:64 (HO)** (Slot cars escala HO, AFX, Auto World, Tyco)

!!! info "Telemetría de Velocidad a Escala"
    Race Coordinator AI utiliza la **Escala de la Pista** en combinación con la **Longitud de cada Carril** para calcular velocidades a escala auténticas (en km/h o mph) visualizadas en tablas de clasificación, pantallas de puesto de piloto y exportaciones XLS.

---

## Configuración de Carriles (Lane Configuration) {: #lane-configuration }

La tarjeta **Carriles** permite personalizar la geometría, el orden de salida en parrilla y el aspecto visual de cada carril. Los carriles están uno al lado del otro; cada carril muestra su número y su longitud sobre sus propios colores, con los dos selectores de color debajo.

### Añadir y Eliminar Carriles
- **Añadir Carril (`+`)**: Haga clic en el botón **`+`** del encabezado de la tarjeta **Carriles** para agregar uno nuevo. Race Coordinator AI asigna automáticamente colores de contraste predeterminados.
- **Eliminar Carril**: Haga clic en el botón rojo de eliminar (<span class="material-icons">delete</span>) de cualquier carril para eliminarlo. Todas las interfaces de hardware reajustan automáticamente sus asignaciones.

### Reordenación mediante Arrastrar y Soltar
En el modo de edición, tome el tirador (<span class="material-icons">drag_indicator</span>) de cualquier carril y arrástrelo a un nuevo lugar en el orden. Reordenar los carriles actualiza de inmediato las rotaciones de mangas, los puestos de piloto y los marcadores.

### Longitud del Carril (Pies / Metros)
Introduzca la longitud física por la línea central de cada carril en **pies (ft)**.

En circuitos sin puentes de compensación, los carriles interiores son más cortos que los exteriores. Asignar longitudes exactas asegura que:
- Los cálculos de velocidad a escala sean rigurosos para cada carril.
- Los datos de distancia y consumo de combustible reflejen la distancia física real recorrida.

!!! tip "Referencia de Conversión de Metros a Pies"
    Si midió su pista en metros, convierta a pies usando:
    
    $$\text{Longitud (pies)} = \text{Longitud (metros)} \times 3{,}28084$$
    
    $$(1\text{ pie} = 0{,}3048\text{ metros})$$

### Colores del Carril (Fondo y Texto)
Cada carril cuenta con dos selectores de color:

- **Color de Fondo**: Color principal identificativo del carril (ej. Rojo, Blanco, Azul, Amarillo, Naranja, Verde, Púrpura, Negro).
- **Color de Texto**: Color de contraste para números y texto sobre el carril.

!!! note "Sincronización con Tiras LED"
    Cambiar el color de fondo de un carril se sincroniza automáticamente con las tiras LED RGB FastLED configuradas en Arduino, adaptando los indicadores de estado y repostaje a los colores físicos de su pista.

---

## Arquitectura de Interfaces de Hardware {: #hardware-interfaces }

Race Coordinator AI permite conectar varios sistemas de control y cronometraje en paralelo.

### Compatibilidad Multi-Interfaz
Puede combinar distintos controladores en el mismo circuito:
- Utilizar una placa **Trackmate** para detección óptica de vueltas y corte general de corriente.
- Conectar simultáneamente un **Arduino** con el sketch de Race Coordinator AI para semáforos de salida FastLED RGB, gráficos de nivel de repostaje y luces de bandera amarilla.
- Añadir un módulo digital **Phidget** para pulsadores de pausa de pilotos o sensores de sector.

### Añadir Interfaces y Navegación Rápida
En el modo de edición, la tarjeta **Añadir interfaz**, al principio del grupo **Hardware**, tiene un botón por cada tipo de interfaz: **+ Arduino**, **+ DS**, **+ Phidget** y **+ Trackmate**. Cada interfaz que añade obtiene su propia tarjeta debajo, como **Arduino 1**, con un botón de eliminar en su encabezado. Cada interfaz tiene además su propia entrada en el menú de secciones; haga clic en ella para ir directamente a la tarjeta de ese controlador.

### Indicadores de Estado de Conexión en Vivo
Cada interfaz muestra un distintivo en tiempo real:

| Indicador | Significado | Acción |
| :--- | :--- | :--- |
| **Conectado** (Verde) | Comunicación activa bidireccional establecida. | Listo para carreras y pruebas interactivas. |
| **Sin Datos** (Ámbar) | Dispositivo detectado pero sin flujo de datos ni latido. | Verificar velocidad en baudios, cable USB o sketch. |
| **Desconectado** (Gris / Rojo) | Hardware no encontrado, puerto cerrado o sin alimentación. | Revisar puerto COM, cable USB y alimentación eléctrica. |

---

## Interfaces de Hardware Compatibles

En **Editor de Pistas → Interfaces**, Race Coordinator AI es compatible con cuatro interfaces principales de hardware de pista (de forma individual o combinadas en un mismo circuito):

- **Arduino** (placas DIY Uno/Mega y soluciones comerciales como [Viasue](https://viasue.com/))
- **Trackmate** (placas de cronometraje USB y serie RS-232)
- **Phidget** (módulos USB/VINT digitales, analógicos y de relés de Phidgets)
- **DS** (consolas de cronometraje `DS-030`, `DS-200`, `DS-200B`, `DS-300` y `DS-300RC`)

Los periféricos y sensores compatibles incluyen sensores ópticos/IR, interruptores magnéticos (reed), pistas muertas (dead strips), pulsadores de pausa general y por carril, relés de potencia generales y por carril, LEDs analógicos y tiras LED RGB direccionables FastLED.

### 1. Interfaz Arduino {: #arduino-interface }

La interfaz **Arduino** es la más versátil en Race Coordinator AI. Con un Arduino Uno, Mega o compatible a `115200` baudios puede controlar vueltas, relés, pulsadores, sectores, telemetría de acelerador y tiras LED RGB FastLED.

- **Compatibilidad con Sketches**: **Sketch Race Coordinator AI (`v2.1.0.x`)** habilita FastLED RGB, divisores de tensión y telemetría; el **Sketch 1.0 (`v1.0.0.x`)** mantiene vueltas, relés y pulsadores con LED RGB desactivado.

### Arduino — Configuración Principal (Main Configuration) {: #arduino-main-config }

El desplegable **Configuración Principal** de Arduino agrupa la placa, puerto serie, antirrebote, repostaje en meta y polaridades eléctricas:

- **Tipo de Placa (Board Type)**: **Arduino Uno** (14 pines digitales 2–13, 6 analógicos A0–A5; ideal para 2–4 carriles) o **Arduino Mega** (54 digitales 2–53, 16 analógicos A0–A15; recomendado para 6–8 carriles o múltiples sectores/LEDs).
- **Puerto COM**: Selecciona el puerto USB serie asignado al Arduino junto con su indicador de estado en vivo (verde si está conectado).
- **Tiempo Antirrebote / Debounce ($\mu\text{s}$)**: Tiempo de filtrado en microsegundos ($1\text{ ms} = 1000\,\mu\text{s}$): **100–500 $\mu\text{s}$** para sensores ópticos/IR y **1000–5000 $\mu\text{s}$** para interruptores mecánicos o dead strips.
- **Comportamiento de Repostaje en Pin de Vuelta**: Permite usar el sensor de vuelta para repostar sin sensores de pit dedicados (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).
- **Sensores Normalmente Cerrados**: Activar si los sensores ópticos/IR entregan nivel alto en reposo y bajan al pasar el coche; desactivar para reed switches o dead strips.
- **Relés Normalmente Cerrados**: Activar si el relé se energiza para cortar corriente y reposa dando paso a la pista.
- **LEDs Analógicos Activos Bajos**: Activar si los LEDs analógicos (ánodo común) se encienden con LOW (`0V`) en lugar de HIGH (`5V`).

### Arduino — Pines Digitales y Analógicos

- **Asignación de Pines**: Configura cada pin físico como `Lap Sensor (Lane 1..N)`, `Master Relay`, `Lane Relay`, `Track Call Button`, `Lane Call Button`, `Sector / Split`, `Pit In / Pit Out`, `RGB LED String` o `Unused`, con insignias en vivo de detección y conmutación manual de relés.

### Arduino — Divisores de Tensión y LEDs FastLED RGB

- **Divisores de Tensión**: Lectura en vivo ($0\text{--}1023$) de voltaje de mando ($0\text{--}5\text{V}$), **Max Voltage**, **Fijar Máximo al Indicador**, **Reiniciar Máximo** y **Enlazar Carriles**.
- **Configuración LED RGB (FastLED)**: Configura número de LEDs, brillo ($0\text{--}255$), parpadeo, tipo (`WS2812B`, `WS2811`, `SK6812`), orden de color (`GRB`, `RGB`, `BGR`) y funciones (**Semáforo**, **Bandera**, **Energía de Carril**, **Repostaje**, **Líder** y **Destello de Vuelta**).

---

### 2. Interfaz Trackmate {: #trackmate-interface }

Soporte nativo para placas comerciales Trackmate conectadas mediante puerto serie COM (USB o RS-232).

### Trackmate — Configuración Principal (Main Configuration) {: #trackmate-main-config }

- **Puerto COM**: Puerto serie asignado a la controladora Trackmate e indicador en vivo de conexión.
- **Filtro Antirrebote (Niveles 1–4)**: Filtrado por hardware contra dobles vueltas (nivel `2` o `3` recomendado en 1:32 y 1:24).
- **Comportamiento de Repostaje en Pin de Vuelta**: Usa sensores de meta para activar/finalizar repostaje (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).
- **Sensores Normalmente Cerrados**: Invierte la polaridad de sensores para barreras IR frente a dead strips.
- **Relés Normalmente Cerrados**: Invierte la lógica de corte de los relés.
- **Relés por Carril (Per-Lane Relays)**: Activar si cuenta con placa de relés independientes de 4 u 8 canales en lugar de un único relé general.

### Trackmate — Configuración de Lectura / Escritura (Read / Write)

- **8 Canales, Relés y Pausa**: Asigna los 8 canales de entrada a carriles o pits, prueba relés generales/por carril desde pantalla y configura el pulsador de pausa.

---

### 3. Interfaz Phidget {: #phidget-interface }

Integración de módulos USB y VINT Phidgets (InterfaceKit 0/16/16, 8/8/8, relés 1014). Requiere drivers **Phidget22** instalados.

### Phidget — Configuración Principal (Main Configuration) {: #phidget-main-config }

- **Dispositivo (Device)**: Selecciona el módulo Phidget detectado por nombre, número de serie y puerto de hub VINT (con indicador de estado).
- **Comportamiento de Repostaje en Pin de Vuelta**: Configura repostaje por sensor de meta (`None`, `Pit In`, `Pit Out`, `Pit In/Out`) cuando hay entradas digitales.
- **Sensores Normalmente Cerrados**: Invierte las entradas digitales ópticas/IR.
- **Relés Normalmente Cerrados**: Invierte las salidas digitales o relés de corte.
- **LEDs Analógicos Activos Bajos**: Activa salidas LED analógicas en nivel LOW (`0V`) para ánodo común.

### Phidget — Entradas, Salidas Digitales y Sensores Analógicos

- **Canales Digitales y Analógicos**: Mapea entradas optoaisladas de vuelta/pausa/boxes, salidas de relé o sirena y entradas analógicas de gatillo.

---

### 4. Interfaz BART (Policar Bluetooth Timer) {: #bart-interface }

Conexión inalámbrica Bluetooth Low Energy (BLE) con cronómetros y transpondedores Policar BART.

### BART — Configuración Principal (Main Configuration) {: #bart-main-config }

- **Nombre de Dispositivo (Device Name)**: Selecciona tu unidad BART BLE detectada automáticamente sin puertos COM (con insignia de conexión).
- **Tiempo Mínimo de Vuelta (Min Lap Time ms)**: Umbral por hardware reportado por el dispositivo para evitar rebotes tras el paso.
- **Comportamiento de Repostaje en Pin de Vuelta**: Configura el sensor BART para repostaje (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).

### BART — Canales de Sensores

- **Hasta 32 Canales**: Mapea cada canal detectado del puente BART a carriles o boxes con confirmación luminosa en vivo.

---

### 5. Interfaz DS {: #ds-interface }

Integración nativa para cronómetros comerciales DS (`DS-030`, `DS-200`, `DS-200B`, `DS-300` y `DS-300RC`) por puerto serie COM.

### DS — Configuración Principal (Main Configuration) {: #ds-main-config }

- **Puerto COM**: Puerto serie conectado a la consola DS con indicador en vivo.
- **Tipo de Modelo DS**: Elige `DS-030` (`4800` baudios), `DS-200` (`4800` baudios), `DS-200B` (`57600` baudios), `DS-300` (predeterminado, `57600` baudios) o `DS-300RC` (`57600` baudios) con reconexión automática de baudios.
- **Aviso de Control por Hardware**: Las cajas DS gestionan inicio, pausa, reinicio y fin de manga desde sus botones físicos, bloqueando los controles manuales en pantalla.

### DS — Estado de Carriles y Carrera Recomendada

- **Cuadrícula de 8 Carriles**: Ilumina en verde durante 1 segundo cada paso detectado.
- **Tiempo Infinito**: Configura mangas **Por Tiempo** con duración `0` (**Infinito**) para que el hardware DS (`END_HEAT`) cierre la manga y avance con **START**, pause con **STOP** y reinicie con **RESET**.

---

### 6. Interfaz Demo / Simulación

Permite probar formatos de carrera, rotaciones, temas, anuncios de audio y marcadores sin hardware físico conectado.

- **Simulación Realista**: Genera tiempos de vuelta, paradas en boxes y telemetría calculada en función de los carriles y escala de la pista.
- **Sin Configuración Previa**: Funciona de forma instantánea en cualquier circuito.

---

## Operaciones del Editor y Barra de Herramientas

La barra de herramientas superior del Editor de Pistas proporciona herramientas esenciales de gestión:

- **Volver**: Regresa a la vista anterior o a la Configuración del Día de Carrera.
- **Añadir Pista (+)**: Crea una nueva plantilla de pista y activa el modo de edición.
- **Duplicar Pista**: Crea una copia exacta bajo otro nombre único, ideal para probar configuraciones distintas sin rehacer el trazado.
- **Editar / Finalizar Edición (`Cmd/Ctrl+E`)**: Alterna entre el modo solo lectura y el modo de edición. Al salir del modo de edición, los cambios se validan y se guardan.
- **Expandir / Contraer todo**: Abre o cierra todas las tarjetas a la vez, incluidas las de las interfaces de hardware.
- **Eliminar Pista**: Elimina la pista seleccionada tras confirmar la acción.
- **Deshacer (`Ctrl+Z`) / Rehacer (`Ctrl+Y`)**: Reversión instantánea de cambios en dimensiones, colores o pines.
- **Ayuda (`?`)**: Inicia un recorrido visual guiado paso a paso por todos los controles de la pantalla.

---

## Solución de Problemas Frecuentes de Hardware

### Corriente Invertida en Pista
- **Síntoma**: La pista tiene corriente bajo bandera amarilla pero se corta con bandera verde.
- **Solución**: Conmute la casilla **Relés Normalmente Cerrados (Normally Closed Relays)**.

### Repostaje Continuo en Carreras con Combustible
- **Síntoma**: Los coches comienzan a repostar sin detenerse en cuanto tocan la pista.
- **Solución**: Conmute la casilla **Sensores de Carril Normalmente Cerrados (Normally Closed Lane Sensors)**.

### LEDs Analógicos Invertidos (Luces encendidas cuando deberían estar apagadas)
- **Síntoma**: Los LEDs de salida, banderas o indicadores de líder están iluminados en reposo y se apagan durante las fases activas.
- **Solución**: Active la casilla **LEDs analógicos activos bajos (Active Low Analog LEDs)** en la configuración de su interfaz (Arduino o Phidget).

### Vueltas Dobles o No Detectadas
- **Solución**: Aumente el antirrebote (Debounce) si se marcan vueltas dobles, o redúzcalo si coches muy veloces no son leídos. Verifique la alineación de las fotocélulas.

### Tiras LED FastLED No Encienden
- **Solución**: Verifique que el Arduino ejecute el **sketch oficial `v2.1.0.x`**, que el tipo de LED y orden de color sean correctos, y que la masa (GND) de la fuente de 5V esté unida a la masa del Arduino.

### Desconexión de la Interfaz Entre Mangas (Suspensión USB / Ahorro de Energía)
- **Síntoma**: La interfaz (Arduino, Phidget o Trackmate) se desconecta durante las pausas entre mangas o tras periodos de inactividad, y vuelve a conectarse al iniciar la carrera con el mensaje *"Se ha restablecido la conexión con la interfaz."*
- **Solución**: Windows, Linux y macOS suspenden puertos USB y dispositivos HID inactivos aunque el ordenador esté encendido. Consulte la sección [Suspensión de la Interfaz USB y Desconexiones](troubleshooting.es.md#usb-sleep-prevention) en Solución de Problemas para desactivar el ahorro de energía en el Administrador de dispositivos.

