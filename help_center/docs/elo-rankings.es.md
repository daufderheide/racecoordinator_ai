# Clasificación ELO de Pilotos

Race Coordinator AI calcula una puntuación de habilidad en vivo para cada piloto y equipo mediante un **sistema de clasificación ELO**. Abra la ventana **Clasificación ELO** desde Día de carrera en **Ventanas → Clasificación ELO** (o mediante un botón de acción personalizado) para consultar el ranking global, ver qué hay en juego en la carrera actual y seguir los cambios en tiempo real conforme terminan los pilotos.

Las carreras de demostración y las reales tienen cada una su propia clasificación. Durante una carrera de demostración ves la **clasificación de demostración**, bajo un aviso rayado **Datos de demostración**, para probar ELO sin tocar tu clasificación real. **Ordenar por clasificación** en la configuración del día de carrera, Club Sync y el sitio de clasificaciones solo usan la clasificación real. Durante una carrera con **Usar para el ranking de pilotos** desactivado, un aviso arriba indica que esa carrera no cambia ninguna puntuación: ves sus posibles cambios como vista previa.

---

## Tarjetas de resumen

En la parte superior de la ventana se muestran cuatro tarjetas:

- **Líder ELO**: Muestra el piloto o equipo con la puntuación ELO más alta del ranking (incluyendo la proyección en vivo durante una carrera).
- **Progreso de carrera**: Indica cuántos participantes de la carrera actual han completado todas sus mangas programadas (p. ej. `2 / 6 Finalizados`).
- **Mayor subida**: Destaca al participante que más puntos ELO está ganando según la clasificación en vivo.
- **Sistema ELO**: Resume los parámetros activos (`K=32 · Inicio 1500`).

---

## Filtros y controles de duelos

- **Pestañas de ELO general y por carrera**: Con una carrera activa dispone de cuatro pestañas:
  - **General: Todos los pilotos**: ELO global calculado sobre todas las carreras puntuables para todos los pilotos y equipos.
  - **General: Carrera actual**: ELO global filtrado a los participantes de la carrera en curso (conservando sus posiciones globales).
  - **Esta carrera: Todos los pilotos**: ELO específico de esta carrera calculado solo a partir de ejecuciones anteriores de la misma (desde `1500`) más los datos en vivo.
  - **Esta carrera: Carrera actual**: ELO específico de esta carrera filtrado únicamente a los participantes inscritos hoy.
- **Expandir todos los duelos**: Despliega o contrae los duelos directos de todos los participantes de la carrera actual. También puede hacer clic en cualquier fila participante.
- **Aviso de carrera sin puntuación**: Si **Usar para el ranking de pilotos** está desactivado (predeterminado en Práctica), se muestra un aviso. **Ganancia / Pérdida** y **Prob. victoria** siguen visibles como vista previa, pero **Cambio en carrera** permanece en `0.0`.

---

## Columnas de la tabla

Haga clic en cualquier cabecera para ordenar ascendente o descendentemente:

| Columna | Valor principal | Subtexto / Insignias |
| :--- | :--- | :--- |
| **Pos.** | Posición ELO global (`#1`, `#2`, …) | **`▲N` / `▼N`** indica las posiciones globales ganadas o perdidas respecto al inicio de la carrera. |
| **Piloto** | Nombre del piloto o equipo | **`EQUIPO`** para equipos; **`PROV`** si es provisional (`< 5` carreras puntuables); estado **`En carrera`**, **`Corriendo (mangas/total)`** o **`Finalizado`**. |
| **Puntuación ELO** | ELO en vivo (`1512.3`) | **`Previo → En vivo`** (`1521.8 → 1512.3`) durante una carrera puntuable. |
| **Cambio en carrera** | Variación ELO en vivo (`+3.3`, `-9.5`) | **`Carrera #N`** muestra la posición general actual en la carrera. |
| **Ganancia / Pérdida** | Máximo posible si gana o queda último (`+14.8 / -17.2`) | **`Esp. #N`** es la posición esperada según las probabilidades ELO previas. |
| **Historial** | Carreras puntuables y victorias previas | **`Ant.: +/-X.X`** muestra el cambio ELO de su última carrera completada. |

---

## Duelos directos

Al expandir un participante de la carrera actual se muestran sus tarjetas de duelo contra cada rival:

- **Rival y posición**: Nombre del rival, ELO previo y puesto actual en carrera (`#N`).
- **Prob. victoria**: Probabilidad de victoria calculada con el ELO previo a la carrera.
- **Gana / Pierde**: Puntos ELO exactos que se ganan al superar a ese rival o se pierden si termina delante.
- **Impacto y estado**: Aporte en vivo de ese duelo (`Pendiente`, `Delante`, `Detrás`, `Empatado`, o `Ganó`, `Perdió`, `Empate` cuando ambos finalizan). La suma de todos los impactos equivale al **Cambio en carrera**.

---

## Gráfico de ELO en el tiempo

Debajo de la tabla, el gráfico **Evolución del ELO en el tiempo** muestra la progresión de cada piloto a lo largo de las carreras de la pestaña seleccionada:

- **Ejes**: El eje Y representa la puntuación **ELO** (con línea de referencia inicial) y el eje X muestra el **nombre de la carrera** y la **fecha / hora** de cada evento (incluida la carrera en vivo).
- **Leyenda interactiva**: Mismos controles que en los gráficos de Resultados de carrera y mangas:
  - **Pasar el cursor**: Resalta (o previsualiza) la línea del piloto y atenúa las demás.
  - **Clic**: Muestra u oculta la línea del piloto.
  - **Doble clic**: Aísla un único piloto (otro doble clic restaura todos).
- **Información flotante**: Muestre detalles exactos de carrera, fecha/hora, ELO y delta al pasar el cursor sobre el gráfico.

---

## Cómo se calcula el ELO

Todas las puntuaciones se calculan en el servidor a partir del historial de carreras (véase [Usar para el ranking de pilotos](race-editor.md#general-settings)):

1. **Inicio y factor K**: Nuevos pilotos y equipos comienzan en **`1500.0`**. El peso base por carrera es **`K = 32`**, dividido entre los `(N - 1)` rivales ($k = \frac{32}{N - 1}$).
2. **Probabilidad esperada**: $E_{A,B} = \frac{1}{1 + 10^{(R_B - R_A) / 400}}$.
3. **Actualización**: $S_{A,B} \in \{1.0, 0.5, 0.0\}$ según el resultado frente a cada rival; $\Delta_A = \sum_{B \neq A} k \cdot (S_{A,B} - E_{A,B})$.
4. **Multiplicador provisional (`PROV`)**: Durante las primeras **5** carreras puntuables, los cambios se multiplican por **`2×`**.
5. **Grupos, equipos y modo Demo**: Cada grupo se evalúa por separado; los equipos tienen su propia puntuación; las carreras Demo y reales nunca se mezclan.
