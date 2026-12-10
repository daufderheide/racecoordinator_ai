# Sitio web de clasificaciones

El **sitio web de clasificaciones** muestra las clasificaciones ELO de todos los clubes que las comparten, con gráficos, récords y resultados de carreras: [daufderheide.github.io/racecoordinator_elo_data](https://daufderheide.github.io/racecoordinator_elo_data/). Cada club tiene su propia página, y **All drivers** reúne en una lista los pilotos de todos los clubes.

## Poner tu club en el sitio web {: #join }

Tu club aparece en el sitio web en cuanto comparte sus clasificaciones con **Sync Club**:

1. Abre el **Explorador ELO** y pulsa el icono de sincronización en la barra de herramientas.
2. Activa **Activar sincronización ELO del club** y **Activar Hub en Nube**.
3. Introduce el **Nombre del club** y, si quieres, una **Ubicación**. Deja vacíos **URL del Cloud Hub** y **Clave de acceso**.
4. Pulsa **Guardar Sincronización**. La app registra tu club en el hub oficial y muestra la **Clave de acceso** de tu club. Pulsa **Abrir sitio web** para ver la página de tu club.

Para añadir otro PC del mismo club, introduce en él esa **Clave de acceso** (con **URL del Cloud Hub** vacía). Después, cada PC envía sus carreras tras cada carrera, al arrancar y con **Sincronizar Ahora**. El sitio web se actualiza unos minutos después.

Consulta [Sincronización ELO del Club](elo-explorer.md#community-rankings) para ver todos los ajustes, incluido el archivo USB para un PC sin internet.

## Qué hay en el sitio web {: #whats-on-it }

- **Clubes**: una tarjeta por club con su número de pilotos y carreras, y su vuelta más rápida.
- **La página de un club**: la clasificación con la puntuación, la forma y la tendencia de cada piloto, gráficos de cómo cambiaron las puntuaciones, los que más suben y bajan, los días de carrera, los récords de pista por carril, los coches más usados, los pilotos más regulares, las vueltas, las vueltas lideradas y los tiempos de reacción, y los últimos resultados.
- **La página de un piloto**: su puntuación a lo largo del tiempo, sus carreras, sus mejores vueltas y los coches que usó.
- **La página de una carrera**: los resultados, y un gráfico de vueltas cuando el club comparte los tiempos de vuelta. El gráfico de vueltas deja fuera la salida parada y las vueltas con choque, así que muestra el ritmo real.
- **All drivers**: los pilotos de todos los clubes en una sola lista.

Las puntuaciones son **exactamente las que muestra el Explorador ELO** en tu PC: el sitio web nunca las vuelve a calcular.

## Qué comparte tu club {: #what-is-shared }

- **Pilotos por apodo**, con su puntuación, carreras, victorias, podios e historial de puntuación. Solo cuentan las carreras reales; las carreras de demostración nunca se envían.
- **Datos de carrera** de cada carrera: cómo se corrió, la pista y sus carriles, las vueltas de cada piloto, la mejor vuelta y la media, la regularidad, las vueltas lideradas, los puntos, las salidas falsas y el tiempo de reacción, y el coche usado (nombre, marca, clase, escala y motor; sin fotos ni notas).
- **Tiempos de vuelta** solo si marcas **Compartir también cada tiempo de vuelta en la web del club** en Sync Club. Está desactivado por defecto.

## El mismo piloto en más de un PC {: #same-driver }

Cada PC da a sus pilotos su propio **ID de Club Sync**, así que la misma persona introducida en dos PC empieza como dos pilotos. Club Sync nunca los une por el nombre. Cuando los nombres coinciden, Club Sync pregunta «¿La misma persona?»; también puedes vincularlos tú pegando el ID del otro PC en el [Editor de Pilotos](driver-editor.md#club-sync-id). Una vez vinculados, el sitio web los muestra como un solo piloto.

## Quitar un club del sitio web {: #remove }

El hub oficial lo gestiona el equipo de Race Coordinator AI. Para quitar tu club del sitio web, desactiva **Activar Hub en Nube** y pídelo en la [página de GitHub de Race Coordinator AI](https://github.com/daufderheide/racecoordinator_ai/issues).

## Tu propio hub {: #own-hub }

Un club o un grupo de clubes también puede tener su propio hub, gratis, con un repositorio de **GitHub** y un **Cloudflare Worker**. Una persona lo configura una vez; los PC de pista solo necesitan la dirección del hub y una clave.

1. **Repositorio de datos**: crea un repositorio de GitHub y copia en él el contenido de la carpeta `cloud/elo-sync-hub/github-repo-template/`. Hazlo **público** y pon **Settings → Pages → Source** en **GitHub Actions** si quieres tu propio sitio web de clasificaciones.
2. **Token de acceso**: crea un token fine-grained de GitHub con **Contents: Read and write** solo en ese repositorio.
3. **Worker**: en el panel de Cloudflare, crea un Worker, pega `cloud/elo-sync-hub/worker/index.js` y despliégalo. Añade las variables `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_TOKEN` (secreta) y `CLUB_KEYS_JSON` (secreta: los clubes y sus claves de acceso).
4. **PC de pista**: en Sync Club, introduce la dirección del Worker como **URL del Cloud Hub** y la clave de tu club de `CLUB_KEYS_JSON` como **Clave de acceso**.

Todos los pasos están en el [README del hub en GitHub](https://github.com/daufderheide/racecoordinator_ai/tree/develop/cloud/elo-sync-hub#readme).
