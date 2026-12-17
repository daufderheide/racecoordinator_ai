# Asistente de IA

El **Asistente de IA** integrado te ayuda a comprender las funciones de Race Coordinator AI, localizar ajustes en la interfaz y revisar configuraciones propuestas antes de aplicarlas.

## Abrir el asistente {: #opening }

Haz clic en el icono **Asistente de IA** (`smart_toy`) en el lado derecho de la barra de herramientas en cualquier página de configuración. El asistente detecta automáticamente la página actual (como **Editor de Carreras** o **Editor de Pistas**), tu idioma y tu versión instalada.

## Hacer preguntas y encontrar controles {: #asking }

- Haz preguntas en lenguaje natural (por ejemplo, *«¿Cómo funciona el tiempo de deriva?»*).
- Las respuestas utilizan el **Centro de Ayuda** en línea, guías curadas y resúmenes de foros (con respaldo sin conexión incluido).
- Haz clic en **Muéstrame dónde** para resaltar el control correspondiente en la interfaz o **Abrir página recomendada** si pertenece a otro editor.

## Modo de revisión solo diferencias (Editores de Carrera y Pista) {: #diff-review }

Cuando pides configurar ajustes en el **Editor de Carreras** o **Editor de Pistas**, puedes pulsar **Revisar cambios**:

1. Oculta las secciones sin cambios y muestra únicamente los campos modificados con su valor actual y propuesto.
2. Pulsa **Aceptar** (`check`) o **Rechazar** (`close`) en cada campo, o usa **Aceptar todo** / **Rechazar todo**.
3. Pulsa **Finalizar revisión** para volver al editor completo con los cambios aceptados aplicados en el historial de Deshacer/Rehacer.

## Proveedores, cuota diaria y opciones gratuitas {: #providers }

Abre **Ajustes del asistente** (`tune`) para buscar actualizaciones de la base de conocimientos o elegir cómo responde el asistente:

### Relay comunitario gratuito y cuota diaria {: #quota }

- **Predeterminado sin configuración (`HYBRID`):** Usa el relay comunitario gratuito en Cloudflare Workers AI (`@cf/meta/llama-3.1-8b-instruct-fast`) con respaldo local automático.
- **Límite diario:** Para mantener disponible el servicio compartido sin coste, cada instalación tiene una asignación diaria (por defecto **25 consultas de IA al día**, contadas de forma anónima por ID de instalación y reiniciadas a las **00:00 UTC**).
- **Respaldo local automático:** Al alcanzar el límite diario (o sin conexión), el asistente pasa automáticamente al modo **LOCAL**, manteniendo la búsqueda en el Centro de Ayuda, **Muéstrame dónde**, enlaces y ajustes predefinidos sin límite diario.

## Valorar respuestas y reportar problemas {: #feedback }

Cada respuesta del asistente incluye botones discretos de **Útil** (`thumb_up`) y **No útil** (`thumb_down`) en la esquina superior derecha del mensaje:

- Pulsar **Útil** registra una valoración anónima de calidad.
- Pulsar **No útil** abre el diálogo **Reportar un problema** ya prellenado con tu pregunta exacta, la respuesta devuelta, la versión de la base de conocimientos y una instantánea depurada de la página, permitiéndote enviar una incidencia reproducible en GitHub con un solo clic.

### Solo ayuda local y preajustes (Offline) {: #local-only }

- **100 % sin conexión (`LOCAL_ONLY`):** Utiliza únicamente tu base local del Centro de Ayuda, preajustes y **Muéstrame dónde** sin enviar solicitudes de IA por red.

### Google Gemini (Clave API gratuita) {: #gemini-setup }

Usa una clave gratuita de Gemini para obtener respuestas de IA fuera de la cuota comunitaria y sin cargos:

1. Entra en [Google AI Studio](https://aistudio.google.com) con una cuenta normal de Google.
2. Haz clic en **Get API key** → **Create API key** en un proyecto **sin** tarjeta ni cuenta de facturación vinculada. *(Sin facturación activa, las peticiones se detienen en el límite gratuito y nunca generan cobros.)*
3. En Race Coordinator AI, abre **Ajustes del asistente** (`tune`), elige **Google Gemini**, pega la clave y pulsa **Guardar ajustes**.
4. **Selección de modelo:** Deja **Modelo** vacío para usar `gemini-3.5-flash-lite` por defecto, o escribe otro modelo gratuito compatible (por ejemplo, `gemini-2.5-flash-lite`).

### Groq (Clave API gratuita) {: #groq-setup }

Usa una clave gratuita de Groq para modelos Llama de respuesta rápida:

1. Inicia sesión en [GroqCloud Console](https://console.groq.com) y abre **API Keys** → **Create API Key** (el nivel gratuito no requiere tarjeta para uso básico).
2. En **Ajustes del asistente** (`tune`), selecciona **Groq**, pega tu clave y guarda los ajustes.
3. **Selección de modelo:** Déjalo vacío para `llama-3.1-8b-instant` o indica otro modelo de Groq como `llama-3.3-70b-versatile`.

### Servidor local Ollama {: #ollama-setup }

Ejecuta modelos localmente en tu propio ordenador sin cuotas en la nube ni claves API:

1. Instala [Ollama](https://ollama.com) y descarga un modelo (por ejemplo `ollama pull llama3.2`).
2. Asegúrate de que Ollama esté ejecutándose (URL por defecto: `http://localhost:11434`).
3. En **Ajustes del asistente** (`tune`), selecciona **Ollama**, confirma `http://localhost:11434`, deja **Modelo** vacío para `llama3.2` (o escribe tu modelo) y guarda.
