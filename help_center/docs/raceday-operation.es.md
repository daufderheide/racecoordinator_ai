# Operación en el Día de Carrera

## Inicio y Pausa de Carreras

Durante el día de carrera, las operaciones en pista transitan por estados automatizados gestionados por el director de carrera mediante teclas de acceso rápido, la barra de herramientas o pulsadores de pista:

### Inicio de Mangas
- **Parrilla y Cuenta Regresiva**: Al iniciar una manga, Race Coordinator AI activa una cuenta atrás automatizada (configurada en las opciones de Auto Inicio o Retardo de Inicio del editor). Tonos acústicos y semáforos visuales preparan a los pilotos.
- **Bandera Verde**: Al llegar a cero, se enciende la corriente en la pista y la carrera entra en estado `Racing`.
- **Tiempo de Reacción**: Si "Iniciar detrás del sensor" está activado, el primer paso por el sensor registra el tiempo de reacción en la salida en vez de una vuelta completa.

### Pausas y Banderas Amarillas
- **Activación de Pausa**: Pulsando la barra espaciadora, haciendo clic en el icono de **Pausa** o accionando un pulsador externo de parada, se declara inmediatamente bandera amarilla (`Paused`).
- **Corte Inmediato de Energía**: Los relés de corriente abren al instante para detener los coches.
- **Captura de Tiempos Parciales**: En ese mismo milisegundo, la interfaz de hardware captura el tiempo parcial transcurrido de cada coche y lo guarda en su tiempo pendiente. En carreras configuradas con **Segmentos automáticos**, el sistema calcula y muestra segmentos de pausa temporales para que la clasificación en vivo refleje con exactitud la posición en pista durante la bandera amarilla.
- **Coches que Cruzan la Meta por Inercia (Vueltas de Deriva)**: Si un coche se aproximaba a la meta al cortarse la corriente, su impulso puede llevarlo a cruzar el sensor.
    - Si el sensor se activa dentro del **Tiempo de deriva** configurado, el paso se valida como **Vuelta de Deriva** (`isDrift: true`). Aparece la insignia **`DRIFT`** en el carril, suena el aviso urgente de audio y se acredita la vuelta al piloto.
    - Si se activa tras expirar el margen, se descarta para evitar registros accidentales de los comisarios.
    - Para más detalles, consulte [Editor de Carreras: Mecánica de Deriva y Cronometraje de Drift](race-editor.es.md#drifting-and-drift-timing).

### Reanudación de la Carrera
- **Reinicio con Bandera Verde**: Al desactivar la pausa, recomienza la cuenta atrás. Con la bandera verde, la corriente vuelve, los segmentos temporales de pausa se limpian y los cronómetros de hardware inician desde cero.
- **Completar la Vuelta (Vueltas con Deriva Involucrada)**: Cuando un coche detenido en pista reanuda la marcha y cruza la meta bajo bandera verde, su tiempo de vuelta suma el parcial previo y el tiempo posterior. Es una **Vuelta con Deriva Involucrada**. Si "Excluir vueltas con derrape de los récords" está activo, la vuelta se suma a la manga pero no cuenta para récords.

## Control de tandas y mecánica de finalización {: #finishing-heats }

Cuando una tanda llega a su conclusión programada (el tiempo llega a cero o el líder completa las vueltas fijadas), la pantalla y el hardware de pista actúan según el modo de **Permitir llegada**:

- **Corte instantáneo de corriente (`None` o `NoneAutoSegments`)**: La corriente de pista cae al instante. En el modo `NoneAutoSegments`, el servidor calcula de inmediato el crédito fraccionario ($\text{tiempoParcial} / \text{vueltaMediana}$, máx. 0,99) para todos los coches rezagados y actualiza la clasificación.
- **Vueltas de llegada (`Allow` o `SingleLap`)**: La corriente sigue activa en los carriles en carrera. Los pilotos completan sus vueltas fijadas o su vuelta final en curso. Al cruzar la meta, su carril se apaga y muestra la bandera de **Piloto en meta** (Roja).
- **Vuelta de llegada con segmentos automáticos (`SingleLapAutoSegments`)**: La corriente permanece encendida mientras el servidor congela los tiempos parciales. Los pilotos completan una vuelta de enfriamiento. Al cruzar el sensor, se aplica su crédito de segmentos, se apaga su carril y el coche se detiene con seguridad. Al cruzar todos, la corriente general cae.

Para fórmulas completas y detalles de configuración, consulte [Editor de carreras: Modos de permitir llegada y cálculo automático de segmentos](race-editor.es.md#allow-finish-options).

## Ajustes de Vueltas y Tiempo

Los directores de carrera pueden ajustar manualmente el recuento de vueltas y los tiempos de manga de los pilotos directamente desde la pantalla de carrera para resolver incidentes en pista, fallos de detección de sensores o penalizaciones:

### Cómo abrir el diálogo de ajuste
- **Clic en celda**: Haga clic izquierdo en cualquier celda o tarjeta de **Vueltas** (`lapCount`, `physicalLapCount`) o **Tiempo Total** (`totalTime`, `overallTotalTime`) para ese carril.
- **Menú del Director de Carrera**: Abra el **Menú del Director de Carrera** y seleccione **Ajustar secciones de vuelta/tiempo** para modificar cualquier piloto en cualquier manga actual, previa o no iniciada en lote.
- **Pantallas de Resultados**: También accesible desde las pantallas de **Resultados de Manga** y **Resultados de Carrera** para editar mangas ya disputadas.

### Atajos rápidos (Vueltas)
Al hacer clic sobre una celda interactiva de vueltas:
- **`Shift + Clic Izquierdo`**: Añade +0.25 vueltas (+1/4 de vuelta) inmediatamente sin abrir el diálogo.
- **`Alt + Clic Izquierdo`**: Quita -0.25 vueltas (-1/4 de vuelta) inmediatamente sin abrir el diálogo.

### Controles del Diálogo
1. **Secciones de Vuelta**: Ingrese secciones de pista (por ejemplo, sobre 100 secciones por vuelta) para ajustar el número de vueltas. Una vista previa en vivo indica la fracción equivalente (ej. 25 secciones = 0.25 vueltas).
2. **Ajuste de Tiempo**: Ingrese segundos positivos (penalización, ej. `+5.000`) o negativos (compensación de tiempo, ej. `-2.500`) con precisión de milisegundos (`0.001s`).
3. **Vista previa de Tiempo Total**: El diálogo calcula y muestra el tiempo total ajustado del piloto en tiempo real antes de aplicar los cambios.

### Efecto en Clasificaciones y Métricas
- **Vueltas Ajustadas**: Modifica directamente la posición en clasificaciones por **Mayor Número de Vueltas** y actualiza las diferencias de vuelta (`gapLeader`, `gapPosition`). No modifica las vueltas físicas reales, la mejor vuelta, la vuelta mediana ni el ritmo promedio de vueltas físicas.
- **Tiempo Total Ajustado**: Modifica la posición en clasificaciones por **Tiempo Total Más Rápido**, actúa como desempate principal entre pilotos con las mismas vueltas, y actualiza el **Tiempo Promedio de Vuelta** ($\text{Tiempo Total Ajustado} / \text{Vueltas Físicas}$) y los márgenes de tiempo.
- **Métricas Protegidas**: La **Mejor Vuelta** y la **Vuelta Mediana** se preservan estrictamente en función de las vueltas físicas reales y nunca son modificadas por ajustes de tiempo.
