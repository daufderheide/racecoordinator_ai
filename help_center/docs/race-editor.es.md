# Editor de Carreras

El **Editor de carreras** le permite crear, personalizar y administrar configuraciones de carrera. Aquí puede configurar reglas de puntuación, rotaciones de tandas, simulaciones de combustible y opciones de carrera.

---

## Descripción General y Autoguardado

El Editor de Carreras ofrece una interfaz unificada para seleccionar, visualizar, configurar y probar sus formatos de carrera:

- **Selector de Carrera**: Ubicado en el encabezado superior junto al título de la página, este menú desplegable enumera todas las carreras configuradas y le permite cambiar rápidamente entre ellas.
- **Modo de Solo Lectura**: De forma predeterminada, al abrir el editor se muestran las propiedades de la carrera, reglas de puntuación y opciones de configuración en modo de solo lectura. Los campos de formulario están bloqueados para evitar cambios accidentales, mientras que los acordeones y vistas previas de mangas permanecen interactivos.
- **Modo de Edición**: Al hacer clic en el icono **Editar** (lápiz) de la barra de herramientas se desbloquean todos los controles. Durante la edición, el selector de carrera está bloqueado.
- **Autoguardado Continuo**: Todas las modificaciones se guardan automáticamente en segundo plano en el servidor sin salir del modo de edición.
- **Salir del Modo de Edición**: Al hacer clic en el icono **Listo** (marca de verificación) se validan los cambios y se regresa al modo de solo lectura.
- **Descartar Cambios**: Al hacer clic en Descartar se revierten todos los cambios a la última versión guardada y se sale del modo de edición.

El espacio de trabajo se divide en dos paneles sincronizados:

- **Panel Izquierdo (Configuración de Carrera)**: Propiedades generales, formato de carrera, métodos de puntuación, tipo de rotación, opciones de grupo y simulación de combustible analógico/digital.
- **Panel Derecho (Vista Previa de Mangas en Vivo)**: Genera dinámicamente la lista completa de mangas según la rotación activa y el número de pilotos.

---

---

## Configuración de carrera {: #race-setup }

El panel izquierdo configura el formato básico y la pista asociada para su carrera:

- **Nombre de carrera**: Nombre único para identificar el formato de carrera el día de la carrera y en estadísticas.
- **Pista**: La pista física asignada a esta carrera. Determina la disponibilidad de simulación de combustible analógico o digital.
- **Diseño**: El diseño de interfaz mostrado durante esta carrera.
- **Formato de rotación de tandas**: Elija entre rotaciones estándar (**Round Robin**, **Escalera**, **Torneo**) o secuencias personalizadas.
- **Pasadas por tanda**: Especifica cuántas veces cada piloto completa la rotación entera de tandas.
- **Tandas invertidas**: Invierte el orden de las tandas para que los pilotos compitan en sentido inverso.
- **Vista previa de número de pilotos**: Previsualiza dinámicamente la lista de tandas según el número de pilotos configurado.

El panel derecho muestra la **Vista previa de tandas en vivo**, generando dinámicamente la lista completa de tandas, rotaciones de pilotos y carriles en tiempo real a medida que ajusta la configuración.

---

## Menú de secciones {: #navigation-tabs }

El menú de la columna izquierda, bajo el nombre de la carrera, muestra los ajustes de la carrera en grupos: **Carrera** (General, Mangas, Grupos, Equipos, Crash and Learn), **Salida y puntuación** (Método de salida, Puntuación), **Puntos** (Puntuación por puntos, Puntos de temporada), **Combustible** (Combustible analógico, Combustible digital) y **Extras** (Inspección técnica). Los ajustes siguen el mismo orden, con los mismos nombres de grupo.

- Haz clic en una sección para abrirla e ir a ella. La sección que estás viendo se resalta, y el cuadro **Buscar una opción** busca todas las opciones de configuración en todas las secciones para saltar directamente a cualquier ajuste coincidente.
- **Sí** o **No** junto a Grupos, Crash and Learn, las secciones de combustible y la Inspección técnica indica si esa función está activada.
- El menú se pliega en una sola barra **Secciones** con la flecha de la derecha. La barra sigue mostrando la sección que estás viendo.
- El botón **«** de la parte superior de la columna izquierda pliega toda la columna en un carril estrecho, para que las tarjetas ocupen todo el ancho; **»** la vuelve a mostrar. La elección se recuerda para cada editor con menú de secciones.

## Tarjetas de sección {: #section-cards }

Cada sección es una tarjeta. Su cabecera resume los ajustes principales en una línea, como la rotación, el número de mangas y el tiempo de inicio automático, para ver lo que está configurado sin abrirla. Dentro, los ajustes se agrupan bajo pequeños títulos, los interruptores están a la derecha con una breve explicación, y las vueltas y los segundos muestran su unidad.

Grupos, Crash and Learn, Combustible analógico, Combustible digital e Inspección técnica tienen un interruptor en la cabecera de su tarjeta. Mientras una función está desactivada, su tarjeta queda cerrada; al activarla se abre. Un interruptor de combustible solo se puede usar si la pista tiene el hardware de combustible correspondiente.

## Vista previa de mangas {: #heat-preview }

La **Vista previa de mangas** al final de la tarjeta **Mangas** muestra las mangas de la carrera: una fila por manga y una columna por carril, con los colores de los carriles. Ajusta el número de pilotos con **−** y **+**. Son pilotos de ejemplo: los reales se eligen en la Configuración del día de carrera.

---

## Ajustes generales {: #general-settings }

El expansor de Ajustes generales controla la presentación, los filtros de tiempo y el comportamiento del director de carrera:

- **Selección de diseño**: Seleccione el diseño de interfaz usado en carrera.
- **Locuciones de voz**: Habilite avisos de voz automáticos para cambios de líder, vueltas rápidas, paradas en boxes y finales.
- **Tiempo mínimo de vuelta (s)**: Tiempo mínimo permitido para filtrar fallos eléctricos o falsos sensores.
- **Bandera amarilla automática en vuelta mínima**: Desactivado por defecto. Cuando está activado, un paso por debajo del tiempo mínimo de vuelta actúa como una llamada de pista en ese carril, activando Racing Yellow (si está habilitado) o pausando la manga.
- **Tiempo de deslizamiento (s)**: Ventana de detección para gestionar coches derrapando sobre la línea de meta.
- **Excluir vueltas con derrape de los récords**: Cuando está activado, las vueltas completadas con derrape se excluyen de los récords de carrera, manga y piloto.
- **Usar para el ranking de pilotos**: Activado por defecto. Desactívelo para carreras que no deban cambiar el ranking de pilotos, como clasificaciones o carreras de diversión. Al marcar **Practice** se desactiva, así que las carreras de práctica solo cuentan si lo vuelve a activar. Cambiarlo después también cambia las carreras ya corridas con esta carrera. Consulte [Clasificación ELO de Pilotos](elo-rankings.es.md) para ver cómo se calculan las puntuaciones.
- **Reglas de bandera amarilla**: Pausas automáticas o manuales de bandera amarilla con corte de energía en pista.
- **Opciones de interfaz personalizada**: Tablas de clasificación y widgets de telemetría especializados.

### Mecánica de Deriva y Cronometraje de Drift {: #drifting-and-drift-timing }

En el slot racing, los coches son impulsados por voltaje eléctrico suministrado a través de rieles metálicos en la pista. Cuando la alimentación eléctrica se interrumpe (como durante una pausa por bandera amarilla, al concluir una manga o al finalizar la carrera), los coches no se detienen de forma instantánea a velocidad cero. Debido a la inercia física, la masa, los imanes del motor y la fricción de la pista, los coches continúan rodando hacia adelante por inercia residual tras cortarse la corriente.

En Race Coordinator AI y en la jerga de slot cars, este desplazamiento por inercia sin corriente se denomina **"deriva"** o **"drift"**.

!!! note "Definición de Drift en Slot Cars"
    En las carreras de slot cars, "drift" o "deriva" **no** se refiere a derrapar de lado, trompos o maniobras acrobáticas. Se refiere estrictamente al rodar por inercia hacia adelante de un coche impulsado por su movimiento residual tras haberse apagado la corriente de la pista.

Cuando un coche se aproxima a la línea de meta o al sensor justo en el instante en que se corta la corriente, su inercia hacia adelante puede llevarlo a cruzar el sensor antes de detenerse por completo. Race Coordinator AI ofrece un control de cronometraje por hardware y opciones de carrera precisas para gestionar estas situaciones con total justicia deportiva.

#### La Distinción Crucial: "Vuelta de Deriva" vs. "Vuelta con Deriva Involucrada"

Existe una distinción fundamental en Race Coordinator AI entre una **Vuelta de Deriva** (`isDrift = true`) y una **Vuelta con Deriva Involucrada** (`driftInvolved = true`):

##### 1. Una "Vuelta de Deriva" (`isDrift = true`)
Una **Vuelta de Deriva** es una vuelta que se registra y contabiliza físicamente cuando un coche cruza la línea de meta o sensor **MIENTRAS la corriente de la pista está APAGADA** (específicamente durante los estados `Paused` / bandera amarilla, `HeatOver` o `RaceOver`), dentro de la ventana de **Tiempo de deriva** configurada.

- **Evento Físico**: El coche cruza la línea por pura inercia sin corriente en la pista.
- **Indicador Visual**: La columna del carril en la pantalla principal de carrera y el diálogo de inspección de vueltas muestran una destacada insignia **`DRIFT`** junto al tiempo de vuelta.
- **Locución de Audio**: Activa el **Sonido de Vuelta de Deriva** (`driftLapAudio`) configurado para el piloto como anuncio urgente (`urgent`) de voz (ej., *"Drift lap for {driver.nickname}"*).
- **Acreditación de Vuelta**: La vuelta se suma al total de vueltas del piloto para la manga y la clasificación general. El tiempo registrado combina el tiempo parcial previo al corte de corriente con la fracción de segundo rodando sobre el sensor.
- **Estadísticas**: Incrementa el contador de vueltas de deriva en las estadísticas de la carrera (`driftLapCount`). Los segmentos parciales automáticos se restablecen.

##### 2. Una "Vuelta con Deriva Involucrada" (`driftInvolved = true`, pero `isDrift = false`)
Una **Vuelta con Deriva Involucrada** es una vuelta completada y registrada en **condiciones normales de BANDERA VERDE con corriente**, pero cuya duración total contiene un período de interrupción o tiempo arrastrado debido a una pausa en la pista o una rotación de mangas.

- **Evento Físico**: El coche cruza la línea de meta con la corriente **ENCENDIDA** en plena competición. Sin embargo, durante el transcurso de esa vuelta, la corriente fue interrumpida y posteriormente restablecida.
- **Escenarios Típicos**:
    - **Pausa y Reanudación por Bandera Amarilla en Plena Vuelta**: Un piloto lleva 3,2 segundos de una vuelta de 5,0 segundos cuando se declara bandera amarilla. Se corta la corriente y el coche se detiene por inercia en la recta opuesta (no cruza el sensor, por lo que no es una vuelta de deriva). El temporizador por hardware se congela y esos 3,2 segundos se guardan en el tiempo pendiente del piloto, marcándose internamente tiempo de deriva (`markDriftTime()`). Al reanudarse la carrera bajo bandera verde, los temporizadores se inician desde cero. El coche recorre los 1,8 segundos restantes bajo corriente y cruza la meta. El tiempo registrado es de 5,0 segundos ($3{,}2\,\text{s} + 1{,}8\,\text{s}$). Como cruzó la meta bajo bandera verde, **no es una Vuelta de Deriva** (no hay insignia `DRIFT` y suena el audio normal), pero es una **Vuelta con Deriva Involucrada** porque su transcurso fue dividido por una pausa.
    - **Salida en Posición Actual (`Start at Current`)**: En modalidades continuas donde los coches se detienen donde quedan al expirar el tiempo de la manga y reanudan en la siguiente manga desde esa misma posición física (`start_at_current = true`), el tiempo parcial incompleto de la manga anterior se traslada a la nueva manga. Cuando el piloto completa su primera vuelta bajo bandera verde, esa vuelta incorpora el tiempo de la manga previa. Es una **Vuelta con Deriva Involucrada**.

---

#### Las Dos Opciones de Configuración de Carrera

En el expansor de **Ajustes generales**, Race Coordinator AI proporciona dos opciones específicas para controlar la deriva y la validez de los récords:

```
+---------------------------------------------------------------------------------+
| Tiempo mínimo de vuelta (s): [ 2.0 ]   Tiempo de deriva (s): [ 0.5 ]            |
|                                                                                 |
| [ ] Modo de práctica   [X] Excluir vueltas con derrape de los récords           |
+---------------------------------------------------------------------------------+
```

##### Opción 1: Tiempo de deriva (`drift_time`)
- **Tipo de Ajuste**: Número decimal en segundos (ej., `0.0`, `0.5`, `1.0`, `2.0`).
- **Valor Predeterminado**: `0.5` segundos.
- **Descripción**: Define el margen de tiempo máximo inmediatamente posterior a un corte de corriente (bandera amarilla, fin de manga o fin de carrera) durante el cual el sistema aceptará el paso por el sensor como una vuelta válida por inercia.

!!! warning "Pistas sin Relés de Control de Corriente"
    Si su pista no tiene relés de hardware instalados para controlar la corriente, la pista permanece energizada durante pausas, finales de manga y fin de carrera. En estas pistas, **el Tiempo de deriva debe ajustarse a `0` (0.0s)** (sin vueltas de deriva). De lo contrario, los pilotos que continúen acelerando durante una pausa recibirían indebidamente vueltas de deriva mientras corren bajo corriente.

Al cortarse la corriente, el sistema guarda la marca de tiempo exacta. Si se detecta un sensor con la pista parada:

$$\Delta t = \text{Tiempo de Disparo} - \text{Tiempo de Parada}$$

$$\begin{aligned}
\text{Si } \Delta t \le \text{Tiempo de deriva} &\implies \textbf{Aceptada como Vuelta de Deriva } (\text{isDrift} = \text{true}) \\
\text{Si } \Delta t > \text{Tiempo de deriva} &\implies \textbf{Rechazada e ignorada}
\end{aligned}$$

- **Por qué es Esencial un Límite de Tiempo de Deriva**:
    - **Justicia Deportiva**: Un coche que estaba a centímetros de la línea de meta al llamarse la bandera merece la vuelta si su impulso lo hace cruzar instantes después.
    - **Prevención de Vueltas Falsas por Comisarios**: Sin un límite estricto, un comisario que coloque un coche salido podría empujarlo accidentalmente sobre el sensor segundos o minutos más tarde, otorgándole una vuelta indebida.
- **Recomendaciones de Ajuste**:
    - **Pistas sin Relés de Corriente**: Si su pista carece de relés para cortar la corriente, **el Tiempo de deriva debe ajustarse a `0` (0.0s)** (sin vueltas de deriva). Como la corriente nunca se interrumpe, los pilotos pueden seguir acelerando; cualquier margen de deriva mayor que cero contaría erróneamente estas vueltas como deriva.
    - **Coches con Imán (HO, 1/32 con imán)**: El frenado magnético contra los rieles de acero es muy fuerte y detiene los coches con rapidez. Recomendado: `0.3` a `0.8` segundos.
    - **Coches sin Imán / Categorías Pesadas (1/24, Pistas de Madera)**: Ruedan libres con gran inercia y avanzan distancias considerables. Recomendado: `1.0` a `2.5` segundos.
    - **Desactivado (`0.0s`)**: Desactiva totalmente las vueltas de deriva; cualquier detección con la pista parada se descarta.

##### Opción 2: Excluir vueltas con derrape de los récords (`adjust_drift_laps`)
- **Tipo de Ajuste**: Casilla de verificación (`true` / `false`).
- **Valor Predeterminado**: Desactivado (`false`).
- **Descripción**: Determina si las vueltas que hayan involucrado cualquier forma de deriva pueden optar a récords personales, de manga, de carrera o de pista.

Al completarse una vuelta, el sistema evalúa:

$$\text{driftInvolved} = \text{isDrift} \lor \text{hasDriftTime}$$

$$\text{countTowardsRecords} = \neg(\text{adjust\_drift\_laps} \land \text{driftInvolved})$$

- **Cuando está activado (`true`)**:
    - Cualquier vuelta con deriva involucrada (sea una **Vuelta de Deriva** `isDrift = true` O una **Vuelta con Deriva Involucrada** por pausa o rotación) queda descalificada para récords (`countTowardsRecords = false`).
    - Queda excluida de:
        1. **Mejor Vuelta Personal del Piloto (`bestLapTime`)**: No actualizará su mejor registro personal.
        2. **Mejor Vuelta de la Manga**: No se considerará la vuelta más rápida de la manga.
        3. **Mejor Vuelta de la Carrera**: No se considerará la vuelta más rápida de la carrera.
        4. **Récords de Pista y Carril**: No entrará en las tablas de récords históricos.
        5. **Locuciones de Récord**: Se silencian las celebraciones de vueltas rápidas o récords.
    - **Punto Crucial**: La vuelta **sigue contando al 100 % para el conteo de vueltas, la posición en la manga y la clasificación de la carrera**. Solo se le deniega el estatus de récord.
- **Cuando está desactivado (`false`)**:
    - Cualquier vuelta que cumpla con el filtro de tiempo mínimo puede registrar récords, incluso si transcurrió durante una pausa o se completó sin corriente rodando por inercia.
- **Por qué las Competiciones Activan Esta Opción**:
    - Las vueltas interrumpidas alteran las condiciones térmicas y mecánicas de motores y neumáticos. Arrancar desde parado tras una pausa no refleja el ritmo de una vuelta lanzada a fondo bajo bandera verde.
    - Cruzar la meta en deriva tampoco refleja velocidad real de carrera.
    - Esta opción garantiza que los récords históricos representen únicamente vueltas limpias, ininterrumpidas y a plena potencia.

---

#### Cuadro Comparativo de Resumen

| Característica / Comportamiento | Vuelta Normal con Bandera Verde | Vuelta de Deriva (`isDrift = true`) | Vuelta con Deriva Involucrada (`hasDriftTime = true`, `isDrift = false`) |
| :--- | :--- | :--- | :--- |
| **Corriente en Pista al Cruzar la Meta** | **ENCENDIDA** (Bandera Verde) | **APAGADA** (Amarilla, Fin de Manga/Carrera) | **ENCENDIDA** (Bandera Verde) |
| **Condición de Disparo del Sensor** | A plena potencia de competición | Por inercia dentro del `drift_time` | A potencia tras pausa o arrastre de manga |
| **Indicador de Datos `isDrift`** | `false` | `true` | `false` |
| **Estado Interno `driftInvolved`** | `false` | `true` | `true` |
| **Insignia en Pantalla de Carrera** | Ninguna | Insignia **`DRIFT`** en columna de carril | Ninguna |
| **Notificación de Audio** | Sonido estándar de vuelta/récord | **Sonido de Vuelta de Deriva** (`urgent`) | Sonido estándar (sin locución de deriva) |
| **Cuenta para Vueltas y Clasificación** | **Sí** (crédito total) | **Sí** (crédito total) | **Sí** (crédito total) |
| **Válida para Récords (`adjust_drift_laps` = Desactivado)** | **Sí** | **Sí** (si supera el mejor previo) | **Sí** (si supera el mejor previo) |
| **Válida para Récords (`adjust_drift_laps` = Activado)** | **Sí** | **Excluida / Descalificada** | **Excluida / Descalificada** |

---

## Formato de práctica {: #practice-format }

Activa **Practice** con el interruptor en la cabecera de la sección y elige cómo funciona:

- **Práctica libre**: Una sesión. No hacen falta pilotos: cualquiera puede usar cualquier carril.
    - **Seguir hasta que yo pare**: Desactívalo para que la sesión termine tras un tiempo fijo.
- **Sesiones por pilotos**: Varias sesiones con un descanso entre ellas. Los pilotos elegidos se turnan.
    - **Seguir hasta que yo pare**: tras cada descanso empieza una nueva sesión, hasta que termines la carrera. Si no, fijas el número de sesiones.
    - **Quién corre y cuándo**: Los pilotos ocupan los carriles en el orden de la preparación del día de carrera.
    - **Los pilotos cambian de carril**: Activado: todos corren en cada carril. Desactivado: los pilotos siguen en su carril y los que esperan se turnan.
    - **Descanso entre sesiones**: Tiempo de auto-avance (s), Tiempo de auto-inicio (s). Con 0 espera a tu clic.

Son los mismos ajustes que en Mangas y Puntuación: un cambio aquí se ve también allí. En una práctica, 0 repeticiones significa ilimitado.

Una práctica puede empezar sin pilotos. Los carriles sin piloto se llaman Lane 1, Lane 2, etc. y cuentan vueltas. Haz clic en un número de carril en la pantalla de carrera para poner un piloto; en un descanso, el cambio vale para la siguiente sesión.

Todos los carriles suenan, también sin piloto. Elige los sonidos en Anulaciones de audio del piloto.

---

## Opciones de tanda {: #heat-options }

El expansor de Opciones de tanda configura los tiempos automatizados, los ciclos de carrera y la secuencia de rotación:

- **Tiempo de avance automático (s)**: Segundos de espera tras finalizar una tanda antes de avanzar automáticamente a la siguiente.
- **Tiempo de enfriamiento para avance (s)** (`auto_advance_warmup_time`): Duración con corriente en pista al **final del avance automático**, justo antes de pasar a la siguiente tanda.
- **Tiempo de inicio automático (s)**: Retardo de cuenta atrás antes de iniciar automáticamente la siguiente tanda.
- **Tiempo de calentamiento para inicio (s)** (`auto_start_warmup_time`): Duración con corriente en pista al **principio del inicio automático**, antes de que corte la corriente para la cuenta atrás de salida.
- **Contar vueltas en calentamiento/enfriamiento** (`allow_warmup_lap_counting`): Controla si se registran vueltas durante el calentamiento/enfriamiento (activado por defecto). Las vueltas solo actualizan la pantalla de la manga y nunca cuentan para la puntuación de la tanda, clasificación general o récords.

### Tiempos de calentamiento y enfriamiento {: #warmup-cooldown-timing }

Durante el **calentamiento (Warmup)** y el **enfriamiento (Cooldown)**, la **corriente de la pista permanece encendida** para que los pilotos puedan rodar y practicar sin que cuente para la puntuación de la tanda, clasificación general o récords:

- El **tiempo de enfriamiento** ocurre al **final del avance automático** (justo antes de avanzar a la siguiente tanda).
- El **tiempo de calentamiento** ocurre al **principio del inicio automático** (justo después de avanzar, antes de cortar la corriente para la salida).
- **Práctica continua con corriente:** Al combinarlos, proporcionan un **período continuo con corriente en pista** entre tandas para practicar sin afectar la puntuación oficial.
- **Pasadas por tanda**: Especifica cuántas veces cada piloto completa la rotación total de tandas.
- **Tandas invertidas**: Invierte el orden programado de las tandas para correr en sentido inverso.
- **Los coches se quedan en su carril (IROC)**: Desactivado por defecto. Cada coche se queda en su carril toda la carrera y los pilotos rotan por los carriles. Eliges el coche de cada carril en la configuración del día de carrera, y los resultados muestran qué piloto corrió con qué coche. Solo es útil cuando la [base de datos de slotcars](car-editor.md) tiene coches. Consulta [Los coches se quedan en su carril](car-editor.md#cars-in-lanes).
- **Selección de carril del piloto**: Controla si la pantalla de Modificar Mangas (Modify Heats) se abre automáticamente en modo Elección de Carril para que los pilotos elijan sus carriles:
    - **Activado**: Abre automáticamente la pantalla de Modificar Mangas en modo Elección de Carril cuando sea necesario elegir carril (al inicio de la carrera en carreras estándar y carreras solo por grupos, y al inicio de cada fase o grupo en carreras escalonadas). En carreras solo por grupos sin fases escalonadas, todos los grupos realizan su asignación de carriles al inicio de la carrera mediante las pestañas de grupo (que muestran qué grupos están listos o faltan por elegir), por lo que la pantalla no vuelve a abrirse antes de la primera manga de los grupos siguientes. Los pilotos seleccionan su carril inicial (o posición de descanso) por orden de clasificación/siembra, y todas las mangas del grupo se generan a partir de sus elecciones.
    - **Desactivado** (Por defecto): Las mangas se disputan en rotación estándar sin abrir la pantalla de Elección de Carril.
    - **Interacción con el temporizador de inicio automático**: Con la selección de carril activa, cualquier temporizador de inicio automático sigue contando con normalidad mientras la pantalla está abierta. Si el temporizador expira con la pantalla abierta, el inicio automático no se dispara; una vez cerrada, el usuario inicia la manga manualmente.
---

## Reglas de puntuación {: #scoring-rules }

#### Ajustes de Vueltas y Tiempo (Impacto en Clasificaciones y Métricas)

- **Método de clasificación de tanda**: Clasifique a los pilotos en cada tanda por **Más vueltas**, **Vuelta rápida** o **Tiempo total más rápido**, con criterios de desempate configurables.
- **Método de finalización**: Establece cómo se determina el final de una tanda (por **Número de vueltas** o **Tiempo** transcurrido en segundos).
- **Permitir llegada**: Elija cómo completan las vueltas los coches al terminar el líder o expirar el tiempo (por ejemplo, final inmediato, permitir terminar a todos, vuelta única o crédito de segmentos automáticos). Consulte [Modos de permitir llegada y cálculo automático de segmentos](#allow-finish-options) más abajo para detalles exhaustivos.
- **Método de clasificación general**: Clasifique la tabla general de la carrera tras todas las tandas por **Número de vueltas**, **Vuelta rápida**, **Tiempo total**, **Promedio de vuelta** o **Puntos**, con desempates personalizables (incluyendo **Número de vueltas**) y descartes.
- **Ascenso (Step-Up)**: Configura la carrera en escalera progresiva. Por defecto es `0` (desactivado). Con valores $S > 0$, las tandas se dividen en escalones progresivos donde los pilotos de escalones superiores esperan a los clasificados que ascienden desde los inferiores.

### Carreras en Escalera (Step-Up)

Cuando **Ascenso (Step-Up)** se configura con un entero positivo ($S > 0$), Race Coordinator AI reorganiza las tandas y clasificaciones en una escalera progresiva:

- **Escalones de la escalera**: Los pilotos se asignan a escalones según su posición inicial. Los pilotos de menor posición compiten en el Escalón 1 (el inferior).
- **Distribución de pilotos**:
  - El escalón inferior contiene entre 2 y el número de carriles de la pista ($2 \le N_{bottom} \le L$) pilotos.
  - Cada escalón superior subsiguiente contiene $L - S$ pilotos asignados y $S$ plazas de ascenso reservadas para los clasificados del escalón anterior.
  - El escalón superior representa la Final, donde los mejores clasificados esperan a los clasificados ascendidos.
- **Rotaciones completas por escalón**: Cada escalón ejecuta la rotación de tandas completa según la configuración de la carrera (p. ej., Round Robin o rotación personalizada).
- **Ascenso y reinicio de puntuación**: Al concluir un escalón (marcado por la tanda límite de escalón), los mejores $S$ pilotos ascienden al siguiente escalón. Su puntuación acumulada se reinicia: solo las tandas del escalón más alto alcanzado cuentan para la clasificación general.
- **Clasificación general escalonada**: Los pilotos de escalones inferiores nunca pueden quedar por encima de los pilotos de escalones superiores en la clasificación general final, sin importar sus vueltas o tiempos individuales. El ganador del escalón final es el ganador de la carrera.
- **Carreras por grupos**: En carreras por grupos con ascenso activado, cada grupo progresa por su propia escalera de forma independiente.
- **Soporte en Modificar tandas**: En la pantalla de Modificar tandas, los pilotos de ascenso y las asignaciones de grupo se pueden aislar usando **pestañas de filtro de Grupo y Paso**, los límites de escalón pueden revisarse y conmutarse, y las mangas se pueden reasignar entre grupos mediante listas desplegables de selección personalizada.

### Modos de permitir llegada y cálculo automático de segmentos {: #allow-finish-options }

La opción **Permitir llegada** define cómo concluyen los coches una tanda cuando se alcanza la condición principal de finalización: ya sea cuando el líder completa el número de vueltas programado (en carreras **por vueltas**) o cuando el temporizador llega a cero (en carreras **por tiempo**).

En el slot racing, los distintos reglamentos y clubes gestionan el final de tanda de maneras diversas. Algunos cortan la corriente de pista de inmediato, dejando los coches donde se detienen. Otros permiten a los coches rezagados completar su vuelta actual, o asignan fracciones de vuelta según segmentos físicos marcados en la pista (como en las carreras comerciales por segmentos). Race Coordinator AI admite cinco modos distintos de **Permitir llegada**, incluidos dos modos avanzados que **calculan segmentos fraccionarios automáticamente sin necesidad de inspeccionar la pista a pie**:

```
+---------------------------------------------------------------------------------+
| Permitir llegada: [ Permitir llegada (vuelta única) (segmentos automáticos)   v]|
|   - No permitir llegada                                                         |
|   - Permitir llegada                                                            |
|   - Permitir llegada (vuelta única)                                             |
|   - No permitir llegada (segmentos automáticos)                                 |
|   - Permitir llegada (vuelta única) (segmentos automáticos)                     |
+---------------------------------------------------------------------------------+
```

#### Los cinco modos de permitir llegada

##### 1. No permitir llegada (`None`)
- **Concepto clave**: La tanda concluye de inmediato para todos los pilotos en el milisegundo exacto en que se cumple la condición de finalización.
- **Tandas por vueltas**: En cuanto el primer piloto cruza la meta completando la distancia fijada (`finish_value`), la corriente principal de la pista se corta de inmediato para todos los carriles. Los pilotos rezagados conservan únicamente las vueltas completas registradas antes del corte.
- **Tandas por tiempo**: Al llegar el reloj a cero (`raceTime <= 0`), la corriente se corta de inmediato. Solo se acreditan las vueltas completas cruzadas antes del corte (o vueltas por inercia aceptadas dentro de `drift_time`).
- **Corriente de pista**: El relé principal desactiva todos los carriles simultáneamente.
- **Segmentos automáticos**: Ninguno (`0.0`). Sin crédito por fracciones de vuelta.

##### 2. Permitir llegada (`Allow`)
- **Concepto clave**: Cada piloto activo tiene permiso para completar la distancia o vuelta programada en su totalidad.
- **Tandas por vueltas**: Cuando el líder completa la distancia fijada, la corriente de su carril individual se apaga (**OFF**), se muestra la bandera roja de **Piloto en meta** y un aviso de voz alerta al piloto. La corriente permanece activa (**ON**) para los demás carriles. Los pilotos rezagados continúan compitiendo hasta alcanzar también la distancia fijada. A medida que cada uno finaliza, su carril se apaga. Cuando todos cruzan la meta, la corriente general cae y la tanda termina.
- **Tandas por tiempo**: Al llegar a cero el reloj, la corriente permanece encendida en todos los carriles. Los pilotos continúan compitiendo hasta cruzar la línea de meta para completar su vuelta actual. Al cruzar, la vuelta se acredita como vuelta completa, el carril se apaga y el piloto se marca como finalizado.
- **Corriente de pista**: Requiere relés de carril individuales para apagar los carriles de forma independiente.
- **Segmentos automáticos**: Ninguno (`0.0`). Todas las vueltas acreditadas son vueltas físicas completas.

##### 3. Permitir llegada (vuelta única) (`SingleLap`)
- **Concepto clave**: Al activarse la condición de finalización, todos los pilotos activos restantes pueden completar **únicamente su vuelta en curso** (un paso adicional por el sensor) y luego deben detenerse.
- **Tandas por vueltas**: El líder completa la distancia y finaliza (su carril se apaga). Los demás pilotos pueden completar su vuelta *actual*. Al cruzar la línea de meta por siguiente vez, esa vuelta se acredita como **vuelta completa**, el carril se apaga y el piloto finaliza.
- **Tandas por tiempo**: Al expirar el tiempo, la corriente sigue activa. Cada piloto continúa hasta cruzar la meta una vez más para completar su vuelta actual, acreditándose como vuelta completa.
- **Corriente de pista**: Corte individual por carril cuando cada coche cruza la línea de meta.
- **Segmentos automáticos**: Ninguno (`0.0`). La vuelta de finalización cuenta como 1.0 vuelta completa.

##### 4. No permitir llegada (segmentos automáticos) (`NoneAutoSegments`)
- **Concepto clave**: La corriente de pista se corta de inmediato, pero a los pilotos rezagados se les otorga **crédito automático por fracciones de vuelta (segmentos automáticos)** según cuánto habían avanzado en su vuelta inconclusa.
- **Tandas por vueltas**: Al ganar el líder, la corriente cae de inmediato. El servidor calcula los segmentos automáticos de cada rezagado en función del tiempo transcurrido en su última vuelta.
- **Tandas por tiempo**: Al llegar el reloj a cero, la corriente cae de inmediato. El servidor calcula los segmentos automáticos de cada piloto en función del tiempo transcurrido antes de que el reloj llegara a cero.
- **Corriente de pista**: El relé principal corta la corriente a todos los carriles inmediatamente.
- **Segmentos en pausas / bandera amarilla**: Durante una pausa con bandera amarilla en plena carrera, el servidor calcula y difunde segmentos temporales para actualizar la tabla en vivo, reflejando las posiciones físicas donde los coches se detuvieron. Al reanudarse en bandera verde, estos segmentos temporales se eliminan. Si la tanda se omite durante la pausa, los segmentos se conservan para el resultado final.

##### 5. Permitir llegada (vuelta única) (segmentos automáticos) (`SingleLapAutoSegments`)
- **Concepto clave**: ¡La combinación óptima! Elimina las inspecciones manuales a pie de pista y permite que los coches lleguen ordenadamente a la meta con tracción eléctrica:
  1. En el instante exacto en que se cumple la condición de finalización (expiración del tiempo o victoria del líder), Race Coordinator AI **congela y captura el tiempo parcial transcurrido** de cada piloto activo en pista.
  2. La corriente principal de la pista **permanece encendida (ON)**.
  3. Los pilotos continúan rodando con corriente durante **una vuelta final de enfriamiento y llegada** de regreso a la línea de meta.
  4. Cuando cada piloto cruza el sensor de meta:
     - El cruce **NO** se cuenta como vuelta completa (`lapCount` no se incrementa).
     - En su lugar, el servidor utiliza el tiempo parcial congelado para calcular y acreditar sus **segmentos fraccionarios automáticos** ($\text{Auto-Calculated Laps}$).
     - La corriente de ese carril específico se apaga (**OFF**), su bandera pasa a **Piloto en meta** (Roja) y el coche se detiene de forma segura tras la línea.
     - Los pilotos rezagados continúan rodando hasta cruzar también la meta y recibir su crédito de segmentos.
  5. Cuando todos los pilotos activos han cruzado la línea, la corriente principal se apaga y la tanda concluye.
- **Ventajas para clubes**:
  - Los coches nunca se quedan parados en curvas ciegas, túneles o puentes de difícil acceso.
  - Nadie tiene que caminar por la pista con una tablilla leyendo pegatinas de segmentos.
  - Las posiciones reflejan fracciones de vuelta exactas sin demoras ni errores humanos.
- **Bandera amarilla durante la vuelta de llegada**: Si ocurre una pausa durante la vuelta de llegada, el tiempo de carrera permanece congelado en `0.0s`, la bandera a cuadros se conserva y los carriles ya finalizados permanecen apagados. Al reanudar, la corriente se restablece únicamente para los carriles aún activos.

---

#### Mecánica del cálculo automático de segmentos {: #auto-segments }

En competiciones con puntuación por segmentos, la marca final de un piloto se compone de sus vueltas completas más la fracción de pista recorrida en la última vuelta (por ejemplo, $142{,}65\text{ vueltas}$).

##### Fórmula matemática

Race Coordinator AI calcula el crédito de segmentos en el servidor:

$$\text{Auto-Calculated Laps} = \frac{\text{Tiempo parcial}}{\text{Tiempo de vuelta mediana}}$$

Donde:
- **$\text{Tiempo parcial}$**:
  - En `NoneAutoSegments`: El tiempo que el coche llevaba rodando en la vuelta incompleta hasta el corte de corriente ($\text{timeSinceLastLap}$, ajustado por cualquier exceso de reloj: $\max(0, \text{timeSinceLastLap} - \text{overshoot})$).
  - En `SingleLapAutoSegments`: El tiempo exacto congelado en el milisegundo en que se activó la condición de finalización ($\text{capturedPartialLapTime}$).
- **$\text{Tiempo de vuelta mediana}$**: La mediana matemática de todos los tiempos de vuelta físicos válidos registrados por ese piloto en ese carril durante la tanda actual.

##### ¿Por qué la vuelta mediana? (Inmunidad ante anomalías)

Race Coordinator AI utiliza la **mediana** en lugar del promedio o la mejor vuelta:
- **Inmune a salidas de pista e interrupciones**: Una salida de 15 segundos inflaría artificialmente el promedio, subestimando la distancia recorrida.
- **Inmune a vueltas pico**: La vuelta *rápida* representa un récord momentáneo que no refleja el ritmo constante.
- **Ritmo de crucero real**: La mediana refleja con fidelidad el ritmo real del piloto en ese carril, ofreciendo una estimación precisa de su posición física en la pista.

##### Reglas de limitación y límites de seguridad

1. **Límite superior en `0.99`**:
   $$\text{Auto-Calculated Laps} \le 0{,}99$$
   Incluso si un coche tardó más que su vuelta mediana (por un trompo o titubeo justo antes del final), el valor se trunca en **`0,99`**. Nunca se otorga una vuelta completa ($1{,}00$) sin cruzar físicamente el sensor de meta.
2. **Límite inferior en `0.0`**:
   $$\text{Auto-Calculated Laps} \ge 0{,}0$$
   Los valores negativos quedan descartados.
3. **Sin vueltas previas / Mediana $\le 0$**:
   Si el piloto no completó vueltas válidas ($\text{Mediana} \le 0$), el valor asignado es `0,0`.
4. **Pilotos ya finalizados**:
   Los pilotos que completaron la distancia programada reciben `0,0` segmentos.

##### Conversión a secciones de pista

En el **Editor de pistas**, se puede configurar el **Número de secciones de pista** (`numTrackSections`, por defecto `100`), que representan las marcas o segmentos físicos sobre la pista:

$$\text{Auto Segments} = \text{round}(\text{Auto-Calculated Laps} \times \text{numTrackSections})$$

En una pista con $100$ secciones, un valor de $0{,}452$ vueltas equivale a **$45\text{ segmentos}$** (mostrado como `45 (0,45 vueltas)`).

##### Total de vueltas ajustadas

$$\text{Vueltas ajustadas} = \text{Vueltas físicas} + \text{Vueltas de penalización} + \text{Vueltas de usuario} + \text{Segmentos automáticos}$$

---

#### Tabla comparativa de modos de permitir llegada

| Opción | Enum / Valor | Corriente al activar final | Acción en vuelta final | Crédito en contador de vueltas | Segmentos automáticos | Uso habitual |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **No permitir llegada** | `None` | **Corte instantáneo** (General) | Los coches se detienen por inercia | Ninguno (solo vueltas completas) | Ninguno (`0.0`) | Carreras al sprint, tandas por tiempo de muerte súbita |
| **Permitir llegada** | `Allow` | **Corte por carril** al completar meta | Continuar hasta completar distancia/tiempo | Vuelta completa (+1 vuelta) | Ninguno (`0.0`) | Tandas a distancia igualada, clasificación de resistencia |
| **Permitir llegada (vuelta única)** | `SingleLap` | **Corte por carril** al cruzar meta | Completar solo la vuelta actual | Vuelta completa (+1 vuelta) | Ninguno (`0.0`) | Vuelta final de llegada estilo NASCAR |
| **No permitir llegada (seg. automáticos)** | `NoneAutoSegments` | **Corte instantáneo** (General) | Los coches se detienen por inercia | Ninguno (solo vueltas completas) | **Sí** ($\text{Parcial} / \text{Mediana}$) | Carreras por segmentos con corte de corriente inmediato |
| **Permitir llegada (vuelta única) (seg. automáticos)** | `SingleLapAutoSegments` | **Sigue ON**; corte por carril en meta | 1 vuelta de enfriamiento hasta la meta | **No** (`lapCount` sin cambios) | **Sí** ($\text{Congelado} / \text{Mediana}$) | Slot racing moderno por segmentos (sin caminar por la pista) |

---

### Ajustes de Temporizador
- **Retardo de Inicio / Reinicio**: Segundos de cuenta regresiva previa.
- **Tiempo Mínimo de Vuelta**: Tiempo mínimo permitido para filtrar falsos disparos de sensores.
- **Tiempo de Drift**: Ventana de detección para deslizamientos sobre la línea de meta.
- **Iniciar Detrás del Sensor**: Exige que los coches comiencen detrás del sensor en la vuelta cero.

---

## Puntuación por puntos {: #points-scoring }

El expansor de Puntuación por puntos configura la clasificación general basada en puntos. Cuando el método de clasificación general está establecido en **Puntos**, los pilotos obtienen puntos en cada manga según sus posiciones finales y criterios de bonificación, y la clasificación general se ordena por el total de puntos.

> [!NOTE]
> Este expansor solo está habilitado cuando el **Método de clasificación general** está configurado en **Puntos**. Cuando se selecciona cualquier otro método, el expansor se deshabilita con el indicador "No es una carrera por puntos".

- **Puntos por posición en manga**: Asigne los puntos otorgados por posiciones finales (o por carril) en cada manga individual (por ejemplo, 3 puntos al 1.º, 2 al 2.º, 1 al 3.º, 0 al 4.º).
- **Bonificaciones generales**:
    - *Vuelta rápida*: Puntos de bonificación otorgados al piloto con la vuelta más rápida de toda la carrera.
    - *Vuelta rápida por carril*: Puntos de bonificación otorgados al piloto más rápido en cada carril individual.
    - *Vuelta liderada*: Puntos de bonificación por liderar al menos una vuelta a lo largo de la carrera.
    - *Más vueltas lideradas*: Puntos de bonificación para el piloto que lideró más vueltas en total.
    - *Límite de una bonificación*: Restringe a cada piloto a un máximo de una bonificación general (la de mayor valor).
- **Bonificaciones de manga**:
    - *% de arrastre*: Porcentaje de vueltas de la manga que se suma a la puntuación de la manga.
    - *Vuelta rápida*: Puntos de bonificación por registrar la vuelta más rápida en una manga.
    - *Vuelta liderada*: Puntos de bonificación por liderar una vuelta en una manga.
    - *Más vueltas lideradas*: Puntos de bonificación por liderar la mayor cantidad de vueltas en una manga.
    - *Límite de una bonificación*: Restringe a cada piloto a un máximo de una bonificación por manga.
- **Criterios de desempate**: En caso de empate en puntos totales, las posiciones se resuelven mediante criterios configurables, incluidos **Número de vueltas**, **Tiempo de vuelta rápida**, **Tiempo de vuelta mediana**, **Tiempo promedio de vuelta** y **Tiempo total**.

---

## Grupos {: #groups-and-stages }

La sección **Grupos** divide a los pilotos en grupos de carrera independientes (por ejemplo, categorías o grupos A/B). Cada grupo disputa sus propias tandas según la rotación configurada sin competir directamente en pista contra pilotos de otros grupos:

- **Activar grupos**: Activa o desactiva la división por grupos en la carrera.
- **Máximo de grupos**: Establece el número máximo de grupos permitidos para la carrera.
- **Mín. Avanzando**: Sitúa automáticamente a los mejores pilotos de cada grupo en la parte superior de la clasificación general.
- **Equilibrar Semillas**: Distribuye automáticamente los pilotos clasificados de manera uniforme entre todos los grupos.
- **Permitir carriles vacíos**: Permite disputar tandas con carriles desocupados cuando los grupos no dividen uniformemente las pistas.
- **Forzar múltiplo del máximo**: Garantiza que el total de tandas se dispute en múltiplos de la capacidad máxima de grupo.
- **Intercalar Mangas de Grupo**: Alterna las tandas entre distintos grupos en lugar de completar un grupo antes de comenzar el siguiente.
- **Nombres de grupo**: Asigna nombres personalizados a cada grupo (por ejemplo, Pro, Semipro, Grupo A/B/C).

---

## Métodos de salida {: #start-methods }

Active **Bandera amarilla en marcha** para iniciar una neutralización con el botón principal, cualquier botón de carril, el widget Track Call o la barra espaciadora. El reloj y el recuento de vueltas continúan. Use el botón principal, el widget o la barra espaciadora para volver a verde. Use **Pausar** en el menú Control de carrera para cortar la alimentación. La pista sigue con alimentación durante la neutralización y los pilotos reducen la velocidad por sí mismos.

Al terminar la bandera amarilla, RC AI hace primero una cuenta atrás hasta el verde. El banner muestra los segundos restantes, las banderas amarillas siguen y la tanda continúa. Ajuste la duración en **Cuenta atrás hasta verde (s)**; con `0` se pasa directamente a verde. Una llamada de pista durante la cuenta atrás mantiene la amarilla.

El expansor de Métodos de salida configura el inicio de las tandas, la posición de los coches en la pista y las penalizaciones:

- **Tiempo de salida / reinicio (s)**: Duración de la cuenta atrás antes de iniciar o reiniciar una tanda.
- **Retardo aleatorio (s)**: Retardo aleatorio añadido a la cuenta atrás para evitar anticipaciones a la señal de salida.
- **Salida detrás del sensor**: Obliga a posicionar los coches detrás del sensor de meta en la vuelta cero.
- **Salida en posición actual**: Permite reanudar la carrera desde la posición física actual en pista tras una pausa.
- **Salidas lanzadas**: Mantiene la corriente activa en la salida para acelerar inmediatamente al terminar la cuenta atrás.
- **Reiniciar en salida falsa**: Detiene y reinicia automáticamente la cuenta atrás si se detecta una salida falsa.
- **Penalizaciones por salida falsa**: Configura deducciones de vueltas o penalizaciones de tiempo para salidas anticipadas.
---

## Opciones de carrera en equipo {: #team-racing }

El expansor de Opciones de carrera en equipo habilita formatos de resistencia con varios pilotos por equipo:

- **Modo de carrera en equipo**: Activa la puntuación por equipos donde los pilotos comparten las tandas.
- **Estrategia de rotación de pilotos**: Alterna automáticamente a los pilotos en orden rotativo a lo largo de las tandas.
- **Relevos durante la tanda**: Permite a los pilotos relevarse durante las paradas en boxes o en hitos de vueltas.
- **Límites de turnos (stints)**: Turnos de conducción mínimos y máximos por piloto para garantizar una participación equilibrada.
- **Relevos obligatorios**: Exige un número mínimo de paradas y cambios de piloto por tanda o carrera.

---

## Editor de carreras - Simulación de combustible analógico {: #analog-fuel-simulation }

El combustible analógico simula el consumo **por vuelta**. Dado que las pistas analógicas detectan los coches al cruzar los sensores de cronometraje de meta, el combustible se calcula y descuenta cada vez que se completa una vuelta.

#### Opciones de configuración

- **Habilitar combustible analógico**: Interruptor principal del seguimiento analógico. Si está desmarcado, la simulación se deshabilita para la carrera y los coches compiten sin restricciones de combustible.
- **Tipo de consumo de combustible**: Determina la curva matemática empleada para calcular el consumo según el ritmo de vuelta:
    - **Lineal**: El consumo escala linealmente con el tiempo de vuelta. Las vueltas más rápidas queman más combustible, mientras que las vueltas el doble de lentas consumen la mitad del combustible base.
    - **Cuadrático**: El consumo escala con el inverso del cuadrado del tiempo de vuelta, penalizando intensamente las vueltas muy rápidas.
    - **Cúbico**: El consumo aumenta vertiginosamente en vueltas rápidas, castigando drásticamente a los pilotos que arriesgan en busca de vueltas récord.
    - **Curva personalizada**: Permite moldear de forma interactiva y punto a punto la curva de consumo directamente en el gráfico SVG.
- **Tiempo más rápido (s)**: El tiempo de vuelta más rápido esperado para la pista y categoría del coche (en segundos).
- **Tiempo más lento (s)**: El tiempo de vuelta más lento (en segundos) para el consumo mínimo de combustible.
- **Consumo máx. de combustible por vuelta más rápida**: Unidades de combustible consumidas por vuelta al rodar al **Tiempo más rápido** o más veloz.
- **Consumo mín. de combustible por vuelta más lenta**: Unidades de combustible consumidas por vuelta al rodar al **Tiempo más lento** o más lento.
    - Para tiempos de vuelta entre el tiempo más rápido y el más lento, el consumo transiciona suavemente según el **Tipo de consumo** seleccionado (Lineal, Cuadrático, Cúbico o Curva personalizada).
- **Capacidad**: El volumen total del depósito de combustible en unidades arbitrarias (por ejemplo, 100).
- **Nivel inicial (%)**: Porcentaje de capacidad disponible en el depósito al comenzar una tanda (por ejemplo, 100 % para depósito lleno, o menos en tandas de sprint o hándicap).
- **Tasa de repostaje (%/s)**: Velocidad de repostaje durante una parada en boxes, expresada como el porcentaje de la capacidad total del depósito repuesto por segundo.
- **Demora en parada en boxes (s)**: Tiempo obligatorio de espera estacionaria en segundos antes de que comience el repostaje una vez que el coche entra en boxes.
- **Restablecer combustible al inicio de la tanda**:
    - **Marcado**: El nivel de combustible de cada piloto se restablece al **Nivel inicial** configurado al comenzar cada tanda.
    - **Desmarcado**: El combustible restante se transfiere entre tandas a lo largo de las rotaciones, exigiendo una gestión estratégica a lo largo de toda la carrera.
- **Acción al quedarse sin combustible**: Penalización impuesta cuando el nivel de combustible llega a 0:
    - **No contar vueltas**: El coche continúa rodando con corriente, pero las vueltas completadas con el depósito vacío no se contabilizan hasta que entre en boxes y reposte.
    - **Finalizar tanda**: La tanda termina de inmediato para ese coche, se corta la corriente del carril y el piloto se marca como finalizado.
    - **Tartamudeo de potencia (Power Stutter)**: Simula fallos del motor sin combustible encendiendo y apagando rápidamente la corriente del carril.
        - *Requiere relés por carril*: Solo se puede seleccionar si la interfaz de pista dispone de relés individuales de control de corriente por carril.
        - **Tiempo encendido (s)**: Duración durante la cual se mantiene la corriente en cada pulso.
        - **Tiempo apagado (s)**: Duración durante la cual se interrumpe la corriente en cada pulso.

#### Paradas en boxes y tiempo de carrera en combustible analógico

Para evitar que el tiempo detenido en boxes se interprete como una vuelta anormalmente lenta (lo que reduciría erróneamente el consumo calculado), Race Coordinator AI contabiliza el **tiempo acumulado de repostaje**. Todo el tiempo estacionado en el carril de boxes se descuenta de la duración de la vuelta antes de calcular el combustible:

$$\text{Tiempo de carrera} = \text{Tiempo de vuelta} - \text{Tiempo acumulado de repostaje}$$

#### Vistas previas gráficas (Analógico)

- **Comparación simultánea multimodelo**: Los 3 modelos matemáticos predefinidos (**Lineal**, **Cuadrático** y **Cúbico**) se representan simultáneamente en ambos gráficos. El tipo seleccionado se resalta en negrita con un brillo distintivo, mientras que los otros modelos permanecen visibles como líneas de referencia atenuadas (~40 % de opacidad).
- **Consumo de combustible por vuelta**: Muestra las unidades exactas consumidas en el espectro de tiempos de vuelta (desde Tiempo más rápido hasta Tiempo más lento). En modo Curva personalizada, los nodos interactivos y botones de restablecimiento permiten moldear la curva al instante mientras los 3 modelos base continúan visibles para referencia.
- **Tiempo hasta parada en boxes**: Estima el tiempo total de carrera (o vueltas) antes de vaciar el depósito a un ritmo de vuelta constante en todos los modelos.
- **Leyenda interactiva y visibilidad**: Haga clic izquierdo en cualquier curva de la leyenda para activarla o desactivarla. Al ocultar una curva se reajustan dinámicamente las escalas de los ejes para examinar con mayor detalle las curvas restantes.
- **Tarjetas flotantes comparativas**: Al pasar el ratón por los gráficos se muestra la telemetría comparativa de todas las curvas visibles en el punto examinado, con muestras de color, valores y el indicador `(Activo)` en el modelo seleccionado.

---

---

## Editor de carreras - Simulación de combustible digital {: #digital-fuel-simulation }

El combustible digital simula el consumo **continuamente en tiempo real** en función de la telemetría de aceleración transmitida por mandos y decodificadores digitales.

#### Consumo continuo impulsado por acelerador

A diferencia del analógico (que calcula el combustible en la línea de meta), el digital recalcula el consumo en cada paquete de telemetría recibido:

$$\text{Combustible consumido} = \text{Uso por segundo} \times \Delta t$$

Los pilotos que conducen con suavidad o levantan el gatillo en curvas consumen mucho menos combustible que quienes aceleran a fondo en las rectas.

#### Opciones de configuración

- **Habilitar combustible digital**: Interruptor principal del seguimiento digital.
- **Tipo de consumo de combustible**: Modelo matemático aplicado a la aceleración ($0\,\%$ a $100\,\%$):
    - **Lineal**: El consumo escala en proporción directa a la posición del acelerador.
    - **Cuadrático**: El consumo crece con moderación a medio gas y se acelera hacia el acelerador a fondo.
    - **Cúbico**: Las aceleraciones máximas consumen exponencialmente más combustible que la conducción a medio gas.
    - **Curva personali

---

## Puntuación de temporada {: #season-scoring }

El expansor de Puntuación de temporada define la distribución de puntos para campeonatos y series:

- **Tabla de puntos por posición**: Asigne puntos para cada posición final (por ejemplo, 25 al 1º, 18 al 2º, etc.).
- **Puntos por tanda**: Otorgue opcionalmente puntos por resultados de tandas individuales además del resultado general.
- **Puntos de bonificación**:
    - *Vuelta rápida*: Puntos adicionales para el piloto con la vuelta más rápida de la carrera.
    - *Pole position*: Puntos de bonificación por la mejor posición de clasificación.
    - *Más vueltas lideradas*: Puntos por liderar la mayor cantidad de vueltas.
- **Agregación del campeonato**: Suma automática de puntos de temporada con soporte para descartar los peores resultados.

---

## Crash and Learn {: #crash-and-learn }

El desplegable **Crash and Learn (CNL)** configura reglas y penalizaciones para salidas de pista (accidentes) durante una carrera:

- **Habilitar Crash and Learn**: Activa o desactiva el seguimiento. Cuando está desactivado, todos los ajustes subordinados permanecen inactivos.
- **Tiempo de descalce automático (segundos)**: Umbral de tiempo por vuelta en segundos que activa la detección automática de accidente. Establezca en `0` para desactivar.
- **Accidentes máximos**: Número de accidentes permitidos antes de la descalificación (DQ). Por ejemplo, si se establece en `3`, el piloto queda descalificado en el 4.º accidente.
- **Pausar manga en accidente**: Activa automáticamente una bandera amarilla (pausa) al detectar un accidente o pulsar un botón de llamada por carril.
- **Permitir múltiples accidentes por vuelta**: Permite acumular más de un accidente en la misma vuelta si transcurre nuevamente el tiempo automático.
- **Restablecer accidentes cada manga**: Restablece el contador de accidentes de cada piloto a `0` al inicio de cada manga.
- **Restablecer descalificación cada manga**: Restablece el estado de descalificación al inicio de la siguiente manga y reinicia sus accidentes a `0`.
- **Penalización de vueltas por accidente**: Vueltas deducidas de la puntuación de la manga por cada accidente.
- **Penalización de tiempo por accidente (segundos)**: Tiempo añadido al tiempo total de la manga por cada accidente.
- **Porcentaje de puntuación en descalificación**: Porcentaje de vueltas acreditadas al piloto descalificado (predeterminado `100%`). Los pilotos descalificados se clasifican por debajo de los no descalificados.

---

## Inspección técnica {: #tech-inspection-flags }

La sección **Inspección técnica** marca en los resultados a los pilotos que quizá merezcan una inspección técnica, para clubes que revisan coches en clases restringidas. Un piloto marcado recibe una **bandera técnica** en la última columna de los resultados: una bandera negra con un disco naranja, como la que en el automovilismo llama a un coche a boxes; pase el ratón por encima para ver qué regla se activó y por cuánto. Está desactivada por defecto, porque en una pista casera a menudo un piloto va una vuelta por delante.

- **Marcar pilotos para una inspección técnica en los resultados**: Activa las marcas. Desactivada, las reglas de abajo no se aplican.
- **Mostrar las marcas también después de cada manga**: Desactivado por defecto: las marcas solo aparecen cuando termina la carrera, para que un piloto no vea venir una marca y levante el pie en la última manga. Actívelo para mostrarlas también después de cada manga, según la clasificación hasta ese momento.
- **El líder muy por delante del 2.º**: marca al líder cuando su ventaja sobre el 2.º es al menos esta parte de la carrera (por defecto `4` %). En una carrera de 60 vueltas, 3 vueltas son el 5 %, así que las carreras de 40 y 60 vueltas usan el mismo ajuste. En la misma vuelta, la diferencia de tiempo se divide por la vuelta media del 2.º. Las diferencias más atrás quedan para la regla de gran diferencia.
- **Mejor vuelta mucho más rápida que el resto**: Marca al piloto de la mejor vuelta cuando supera a la segunda mejor vuelta por al menos el margen. Elija un **Nivel**: **Suave** (2,0 % más rápida), **Medio** (1,5 %, por defecto) o **Estricto** (0,75 %). Un porcentaje menor es más estricto. Un porcentaje funciona igual en pistas cortas y largas. Con **% personalizado** y **Segundos personalizados** puede indicar su propio margen. Una vuelta más rápida por debajo del 60 % de la vuelta mediana del propio piloto no cuenta: una detección perdida o doble acortó esa vuelta.
- **Grupo de cabeza escapado**: marca a los primeros pilotos como grupo (de 2 hasta el **Grupo más grande**, por defecto `3`) cuando el último de ellos va al menos esta parte de la carrera por delante del siguiente piloto (por defecto `4` %).
- **Gran diferencia en los primeros puestos**: marca a un piloto de los primeros puestos (hasta el **Grupo más grande**) que va al menos esta parte de la carrera por delante del siguiente piloto (por defecto `6` %), medida con la vuelta media de ambos. Más atrás, un coche rápido delante de uno lento no es motivo para inspeccionarlo.
- **Pilotos necesarios para grupo de cabeza y gran diferencia**: las reglas de grupo de cabeza y gran diferencia solo se aplican con al menos este número de pilotos (por defecto `6`). En un grupo pequeño, las diferencias se deben sobre todo a la habilidad de los pilotos.
- **Mucho más rápido que en sus carreras anteriores**: marca a un piloto cuya vuelta mediana es al menos este porcentaje más rápida que su ritmo habitual (por defecto `8` %). Su ritmo habitual es la mediana de sus últimas 10 participaciones en esta carrera, y la comprobación empieza cuando tiene **Carreras anteriores necesarias** (por defecto `3`). Así se distingue un coche o motor nuevo de un piloto que simplemente es rápido. Si todo el grupo es más rápido (pista limpia, más agarre), primero se descuenta la mejora habitual de los demás. Los equipos no se comprueban.

La página de resultados del piloto (haga clic en su nombre en los resultados) también muestra la bandera técnica. Cuando salta la regla de la mejor vuelta, esa vuelta recibe la bandera técnica en la lista de vueltas, en la página del piloto y en los resultados de la manga.

La pantalla de carrera no muestra la bandera técnica por defecto. Para añadirla, coloque el elemento **Bandera de inspección técnica** en una columna de carril con el Editor de UI, por ejemplo en una esquina del contador de vueltas. Aparece entonces cuando termina la carrera, para que un comisario pueda retirar el coche para inspección. Con **Mostrar las marcas también después de cada manga** activado, también aparece al terminar cada manga y se mantiene hasta que empieza la siguiente. Durante una manga nunca se muestra, porque las distancias saltan mientras los pilotos cruzan la línea.

Las marcas solo señalan cifras que merecen una mirada; no cambian los resultados.

---

## Exportación e importación de configuración de carrera {: #race-config-export-import }

La barra de herramientas del Editor de carreras permite exportar e importar configuraciones:

- **Exportar configuración**: Exporta la plantilla de configuración actual (reglas de puntuación, formatos de rotación, simulaciones de combustible, opciones de salida y esquemas de puntos de temporada) a un archivo `.rccfg.zip`.
- **Importar configuración**: Permite seleccionar un archivo `.rccfg.zip`. Si ya existe una carrera con el mismo nombre, un diálogo le permite **Sobrescribir** la plantilla existente o importarla con un sufijo de cambio de nombre automático (`<nombre>_1`). Tenga en cuenta que los paquetes de carrera completos (`.rcpack`) importados desde el Editor de temporadas o la ventana de Historial de carreras también importan y reconcilian automáticamente su configuración de carrera con las mismas opciones de resolución de conflictos (**Renombrar automáticamente**, **Sobrescribir** o **Usar existente**).
---

## Imágenes {: #media-images }

La sección **Imágenes** configura los gráficos de carrera (banderas, luces de salida y medidor de combustible), heredados automáticamente por las ventanas secundarias abiertas durante la carrera:

- **Copiar y pegar imágenes y audio**: Copie imágenes y ajustes de audio entre configuraciones de carrera directamente desde esta sección.

---

## Audio {: #media-audio }

La sección **Audio** configura los sonidos de sistema, avisos por voz (TTS) y conjuntos de audio de la carrera. En el modo de edición, seleccione **Establecer todo en Ninguno** para silenciar todas las ranuras de audio de la carrera a la vez.

---

## Anulaciones de audio del piloto {: #media-driver-audio }

La sección **Anulaciones de audio del piloto** ofrece las mismas anulaciones por evento del piloto (vueltas, récords, cambios de líder, penalizaciones, combustible, derrape) que el [Editor de diseños](layout-editor.es.md#driver-audio), aplicadas a esta carrera:

- **Herencia por defecto**: Las ranuras vacías heredan el perfil configurado en el [Editor de pilotos](driver-editor.es.md).
- **Prioridad (`Piloto < Carrera < Diseño`)**: Las anulaciones de carrera se aplican al diseño abierto y ventanas secundarias salvo que ese diseño configure explícitamente la misma ranura, en cuyo caso prevalece el diseño por ranura.
- **Acciones masivas**: En el modo de edición, seleccione **Establecer todo en Ninguno** para silenciar todas las ranuras del piloto o **Restablecer todo** para volver a los perfiles individuales.
