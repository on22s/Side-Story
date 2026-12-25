<img src="icon.png" alt="Logotipo de Side Story: Small Stories, Big Worlds" width="320" />

# Side Story

*Antes Alexandria Audiobook Nya.*

Convierte un libro en un audiolibro con múltiples voces. Alexandria combina anotación de guiones con IA, Qwen3-TTS local y un editor en el navegador para que asignes personajes, escuches, corrijas líneas individuales y exportes el libro terminado.

**[Instalar](#instalación) · [Crea tu primer audiolibro](#inicio-rápido) · [Herramientas de voz opcionales](#dependencias-opcionales-de-voice-lab--preparer) · [Solución de problemas](#solución-de-problemas) · [Guía completa del usuario (en inglés)](https://github.com/on22s/Side-Story/wiki)**

[English](README.md) | [中文](README_CN.md) | Español | [日本語](README_JA.md)

## En resumen

- **Trae tu libro:** sube un archivo TXT, Markdown o EPUB y genera un guion editable con hablantes e indicaciones de interpretación.
- **Arma el reparto:** usa voces preestablecidas, clona una voz de referencia, diseña una voz o carga un adaptador LoRA. Reutiliza voces y repartos de serie entre varios libros.
- **Revisa antes de exportar:** escucha fragmentos, edita texto y hablantes, vuelve a generar líneas seleccionadas y ejecuta comprobaciones de integridad del texto y de consistencia vocal.
- **Exporta tu audiolibro:** MP3 combinado, M4B con capítulos, líneas o capítulos individuales, o pistas por hablante para Audacity.
- **Elige tu configuración:** ejecuta TTS en local o conecta un servidor externo Gradio de Qwen3-TTS. La anotación automática usa un LLM local o remoto compatible con OpenAI; también hay un modo manual de copiar y pegar.

Empieza con las cinco pestañas numeradas: **Setup -> Script -> Voices -> Editor -> Result**. Designer, Dataset, Training, Preparer, Voice Lab y Reports están ahí cuando los necesites. Esta guía mantiene en inglés los nombres de los botones y controles de la interfaz para que puedas encontrarlos sin dificultad.

## Instalación

### Pinokio (recomendado)

1. Instala [Pinokio](https://pinokio.computer/).
2. Elige **Download** y pega `https://github.com/on22s/Side-Story`.
3. Haz clic en **Install**, luego en **Start** y en **Open Web UI**.
4. Sigue el [Inicio rápido](#inicio-rápido) para conectar tu LLM y hacer un audiolibro corto de prueba.

La instalación normal incluye la aplicación de audiolibros y el entorno de ejecución de Qwen3-TTS. Los pesos de TTS se descargan la primera vez que se usan; los pesos del LLM van aparte. **Install Voice Tools (Optional)** hace falta para las fases nativas de Preparer y Voice Lab y para los lanzadores locales de LLM incluidos, no para el flujo básico de audiolibros.

Las instalaciones de Pinokio usan Python 3.14, o 3.12 en un Mac con chip Intel. Python 3.10 y 3.11 ya no se prueban ni reciben soporte. La aplicación sigue arrancando con esas versiones y muestra un aviso. La versión que tienes ahora seguirá arrancando. Solo una versión publicada después del 28 de febrero de 2027 puede requerir Python 3.12 o posterior. Si tu instalación usa una versión anterior de Python, la próxima ejecución de **Update** la migrará:

- El instalador crea un entorno nuevo junto al anterior, lo comprueba y luego intercambia ambos. La comprobación inicia la aplicación y realiza un cálculo en tu GPU. Si la actualización se detiene o la comprobación falla, la aplicación conserva el entorno anterior. Inicia la aplicación como siempre o vuelve a ejecutar **Update**.
- Si instalaste antes **Install Voice Tools (Optional)**, **Update** conserva `llama_cpp` en `app/env` y migra `preparer_env` del mismo modo después de la aplicación. El entorno anterior de Preparer permanece en `.preparer_env-previous` hasta la siguiente actualización. Antes de instalar una versión más antigua de la aplicación, restaura también `.preparer_env-previous` a `preparer_env`.
- La migración descarga hasta 5 GB, o hasta 8 GB en Linux con una tarjeta AMD. Necesita un 20% más de espacio libre en disco del que ocupan juntos `app/env` y `preparer_env`. Sin ese espacio, la actualización conserva tu Python actual e indica cuánto espacio hace falta.
- Tus libros, voces y ajustes no forman parte del entorno, así que la migración no los toca.
- El entorno anterior permanece en `app/.env-previous` hasta la próxima actualización. Para volver a él, detén la aplicación, elimina `app/env` y renombra `app/.env-previous` a `app/env`. Vuelve a él antes de instalar una versión anterior de la aplicación, porque las versiones antiguas no pueden instalarse en Python 3.14. La siguiente ejecución de **Update** vuelve a migrar la aplicación a la versión más nueva de Python. Para quedarte en el Python anterior durante 30 días, crea primero un archivo vacío llamado `app/.env-wait`.
- Si el entorno nuevo no puede usar tu GPU o `llama_cpp` y el anterior sí podía, la aplicación conserva el anterior y espera 30 días antes de intentarlo de nuevo. Si el entorno anterior usa Python 3.10 o 3.11, la misma actualización intenta una vez más con Python 3.12 y un PyTorch anterior. Esto puede volver a descargar PyTorch. Una instalación nueva que falla también intenta una vez más con Python 3.12.
- Los paquetes que instalaste en `app/env` por tu cuenta no pasan al entorno nuevo. Vuelve a instalarlos después de la migración.
- La nueva versión de Python se guarda en la carpeta `.python` de la aplicación. No elimines esa carpeta.

Consulta la [guía de hardware y primer uso](#requisitos) antes de empezar un libro largo. Para una instalación manual sin Pinokio, consulta [Windows sin Pinokio: pasar a Python 3.14](#windows-sin-pinokio-pasar-a-python-314).

## Inicio rápido

**Primer objetivo: una narración corta en inglés, un preajuste Ryan y un MP3 verificado.** Usa esta [muestra original de tres frases](docs/samples/first-audiobook.txt) antes de subir un libro entero. Abre el archivo y usa **Download raw file**, o copia su texto en un archivo UTF-8 llamado `first-audiobook.txt`.

> The rain stopped just before dawn. A small bird landed on the garden gate. By the time the kettle sang, the sky was bright.

Esta muestra es texto original incluido en esta documentación bajo la licencia MIT del repositorio. No contiene diálogos, así que puedes aprender el flujo solo con un narrador.

1. **Setup:** conecta un LLM que ya esté en ejecución siguiendo [LLM Setup](https://github.com/on22s/Side-Story/wiki/LLM-Setup). Usa **Test Connection** y luego **Save Configuration**; probar la conexión por sí solo no guarda los cambios. Selecciona **TTS Mode -> Local Model (built in)**, **Device -> Auto (best available)** y **TTS Language -> English**. Configura con precisión **Runs on this machine's GPU?** y guarda otra vez tras editar. Punto de control: la prueba de conexión tiene éxito y se confirma el guardado de la configuración.
2. **Script:** elige la muestra en **Select Book/Novel (Text, Markdown, or EPUB)**; se sube automáticamente. Deja vacío el campo opcional de narrador. Haz clic en **Generate Annotated Script**. Punto de control: la generación termina, se conservan las tres frases y las entradas resultantes son narración. El número de fragmentos puede variar.
3. **Voices:** en la tarjeta del narrador, elige **Custom voice -> Ryan**. Deja vacío el estilo del personaje. Espera hasta ver **saved**. Punto de control: Ryan sigue seleccionado y no hay advertencia de cambios sin guardar.
4. **Editor:** usa **Gen** en la primera fila y escucha. Si suena bien, haz clic en **Render Pending**. Punto de control: cada fila de la muestra tiene audio reproducible y ninguna fila está fallida o pendiente. **Text integrity** compara el texto guardado con el texto original, no el audio pronunciado, así que escucha también para detectar palabras omitidas o repetidas.
5. **Editor -> Result:** haz clic en **Merge All**. Lee la confirmación del texto fuente; cancela y corrige cualquier diferencia inesperada. En **Result**, reproduce el resultado y haz clic en **Download MP3**. Punto de control: el archivo descargado se abre y contiene las tres frases en orden. Una combinación puede crear un archivo aunque omita fragmentos faltantes o dañados: revisa sus registros.

![Mapa del flujo en cinco pasos, no es una captura de pantalla de la aplicación](docs/images/first-audiobook-en.svg)

*El mapa muestra la secuencia y los puntos de control; no es prueba de una generación completada.*

**Si un paso falla, detente ahí.** Si falla la conexión, vuelve a [LLM Setup](https://github.com/on22s/Side-Story/wiki/LLM-Setup). Para descargas iniciales o errores de TTS, revisa la **Terminal** de Pinokio y [Troubleshooting](https://github.com/on22s/Side-Story/wiki/Troubleshooting). La primera síntesis de voz descarga los pesos si aún no están presentes y puede tardar más que las posteriores.

Los LLM remotos reciben el texto de anotación; los servidores TTS externos reciben los datos de síntesis. Usa libros y voces que tengas permiso para procesar. **Save Current no es una copia de seguridad completa:** no conserva ediciones de fragmentos hechas solo en Editor, audios ni exportaciones. Haz una [copia de seguridad del trabajo activo](https://github.com/on22s/Side-Story/wiki/Updates-and-Backups) antes de cambiar de libro.

### Después de tu primer MP3

- [Recorrido ilustrado y recuperación](https://github.com/on22s/Side-Story/wiki/First-Audiobook)
- [Transporte manual de LLM y otros proveedores](https://github.com/on22s/Side-Story/wiki/LLM-Setup)
- [Más voces, alias, personas, clonación y LoRA](https://github.com/on22s/Side-Story/wiki/Voices)
- [Revisión, puntos de control y libros largos](https://github.com/on22s/Side-Story/wiki/Scripts-and-Review)
- [Exportación a M4B, capítulos y Audacity](https://github.com/on22s/Side-Story/wiki/Rendering-and-Export)
- [Designer, Dataset, Training, Preparer, Voice Lab y Reports](https://github.com/on22s/Side-Story/wiki/Optional-Voice-Tools)

## Novedades

Estos cambios visibles para el usuario se añadieron en esta actualización:

- **Entornos Python 3.14 y aviso para Python 3.10/3.11.** Las instalaciones y actualizaciones de Pinokio crean un entorno Python 3.14 (3.12 en Mac Intel) junto al anterior, lo comprueban y lo intercambian sin perder libros, voces ni ajustes. Quienes ya instalaron Voice Tools conservan `llama_cpp` y migran `preparer_env` automáticamente. Python 3.12 es ahora la versión mínima con soporte, y las instalaciones con Python 3.10 o 3.11 siguen arrancando con un aviso que nombra el 28 de febrero de 2027 como el último día antes de que una futura versión pueda exigir Python 3.12 o posterior. Los lanzadores también se recuperan de forma limpia tras un Stop o fallo y comprueban la disponibilidad de la aplicación antes de mostrar **Start**.
- **Transformers 5, actualizaciones de seguridad integradas y Docker sin root.** Los entornos con Python 3.11 y posteriores (salvo los Mac con Intel, que se mantienen en Transformers 4.57.3) pasan a Transformers 5.27.1 (con capa de compatibilidad para `qwen-tts`), Pillow 13.0.0, DOMPurify 3.5.2, Marked 18.4.4 y `llama-cpp-python` 0.3.38. Se eliminan `gradio` y `orjson` sin usar (`qwen-tts==0.1.1` se instala con `--no-deps`). La imagen de Docker ahora ejecuta la aplicación como usuario no root `alexandria`, añade una comprobación de salud y preparación inicial de caché de librosa, y acepta el argumento de compilación `ALEXANDRIA_PYTORCH`.
- **Renovación de la interfaz Craft.** Añade mascotas pixel art animadas y escenas pixel art para tareas largas adaptadas a cada tema, siete barras de progreso Hybrid Craft en los ocho temas, microinteracciones táctiles y mejoras de seguridad en el sondeo del navegador y en las traducciones.
- **Capítulos EPUB HTML5 y mejores reglas de comillas y locución.** Lee capítulos EPUB `text/html` mal estructurados mediante un asistente HTML5 aislado con `selectolax`, lee cada libro con su propio estilo de comillas, admite diálogos largos de estilo británico, comillas rectas de cierre en CJK y coreano y la opción CJK Skip en la generación de guiones, y mejora la lectura de carteles, cortes de escena, decimales, cursivas y rayas intercaladas.
- **Mejoras en Voice Lab, Preparer, reparto y recuperación.** Ajusta el entrenamiento, las pruebas y las vistas previas de Voice Lab al idioma de cada conjunto de datos, conserva el audio terminado cuando la revisión del guion combina distintas grafías de un personaje, formula preguntas respaldadas por pasajes al construir repartos por partes, se recupera alrededor de una entrada de reparto o libro guardado dañado, añade guías de recuperación de cambio de libro en `docs/guides/`, y refuerza las instantáneas de libros, las URL de TTS externo, el acceso a archivos en Windows y las compilaciones en Linux AMD.

<details>
<summary>Funciones detalladas</summary>

## Funciones

### Flujo impulsado por IA
- **Compatibilidad con LLM locales y en la nube:** conecta una API compatible con OpenAI (LM Studio, Ollama, OpenAI, entre otros).
- **Anotación de guion en tres pasos:** separa segmentación, atribución de hablantes e indicaciones de interpretación, con preajustes de prompts editables y contexto circundante.
- **Generación reanudable:** pausa, guarda instantáneas, reanuda ejecuciones fallidas y procesa lotes de libros.
- **Perfiles de proveedor:** ajustes locales y remotos separados, tiempos de espera y reintentos, opciones personalizadas del proveedor y conmutación por error opcional.
- **Revisión de guion con LLM:** revisión opcional de asignaciones de hablantes, límites entre narración y diálogo e indicaciones de interpretación, con comprobaciones de preservación del texto original.
- **Generación de personas:** el LLM analiza el guion para crear descripciones vocales de cada personaje, luego genera audio de referencia con VoiceDesign y asigna voces clonadas automáticamente para pasar del guion a un reparto completo con un clic.
- **Voces reutilizables y repartos de serie:** guarda voces en una biblioteca, aplica un reparto entre varios libros y cambia el estilo de un personaje a lo largo de una línea temporal.
- **Alias de hablantes:** vincula varios nombres de hablante a la misma voz (por ejemplo, "YOUNG ELENA" -> "ELENA") para que las variantes compartan la misma configuración vocal.
- **Edición de fragmentos:** revisa y ajusta fragmentos del guion antes de renderizar.
- **Preservación de contexto:** usa la lista de hablantes y el texto circundante durante la anotación.

### Generación de voz
- **Motor TTS integrado:** Qwen3-TTS se ejecuta en local sin necesidad de un servidor externo.
- **Modo de servidor externo:** conéctate opcionalmente a un servidor Gradio remoto de Qwen3-TTS.
- **Soporte multilingüe:** inglés, chino, francés, alemán, italiano, japonés, coreano, portugués, ruso, español o detección automática.
- **Voces preestablecidas (Custom Voices):** 9 voces preentrenadas con control de emoción y tono mediante `instruct`.
- **Clonación de voz:** crea una voz clonada a partir de una muestra de referencia limpia y su transcripción exacta; las referencias subidas deben superar la validación.
- **Diseñador de voces (Voice Designer):** crea voces nuevas a partir de descripciones de texto (por ejemplo, "A warm, deep male voice with a calm and steady tone").
- **Entrenamiento de voz LoRA:** ajusta el modelo Base con conjuntos de datos de voz propios para crear identidades vocales persistentes que siguen indicaciones de interpretación.
- **Preajustes LoRA integrados:** catálogo incluido; los pesos de los adaptadores se descargan desde Hugging Face cuando se solicitan.
- **Constructor de conjuntos de datos (Dataset Builder):** herramienta interactiva para crear conjuntos de entrenamiento LoRA con texto, emoción y vista previa de audio por muestra.
- **Procesamiento por lotes:** renderiza varios fragmentos con tamaños de lote configurables.
- **Compilación del códec:** optimización opcional con `torch.compile`; el beneficio y el calentamiento dependen del hardware.
- **Fidelidad al texto original:** conserva las vocalizaciones escritas y añade las indicaciones de interpretación por separado.
- **Pausas naturales:** silencio configurable entre hablantes distintos (500 ms por defecto) y entre segmentos del mismo hablante (250 ms por defecto).

### Editor en la interfaz web
- **Interfaz clara:** flujo principal en 5 pasos (Setup, Script, Voices, Editor, Result) más herramientas avanzadas.
- **Salud del sistema e informes de ejecución:** estado de GPU y disco, diagnósticos de tareas e historial de ejecuciones.
- **Controles de calidad:** comprobaciones de integridad de texto y deriva vocal antes de exportar.
- **Editor de fragmentos:** edita hablante, texto e `instruct` de cualquier línea.
- **Regeneración selectiva:** vuelve a renderizar fragmentos concretos sin regenerar todo el libro.
- **Procesamiento por lotes:** renderizado por lotes optimizado con sublotes para aprovechar mejor la GPU.
- **Progreso en vivo:** registros en tiempo real y seguimiento de estado para todas las operaciones.
- **Vista previa de audio:** reproduce fragmentos individuales o en secuencia a lo largo de todo el audiolibro.
- **Biblioteca de guiones:** guarda y carga guiones anotados junto con sus configuraciones vocales.

### Opciones de exportación
- **Audiolibro combinado:** un solo MP3 con todas las voces y pausas naturales.
- **Líneas de voz individuales:** un MP3 por línea para edición en DAW (Audacity y similares).
- **Exportación a Audacity:** ZIP en un clic con pistas WAV por hablante, archivo de proyecto LOF y etiquetas para importación multipista automática en Audacity.
- **Audiolibro M4B:** M4B con capítulos (AAC) que incluye metadatos de título, autor y narrador, portada y marcadores de capítulo.
- **Exportación por capítulos:** exporta capítulos sueltos con plantillas de nombre de archivo y comprobaciones de preparación.

</details>

## Requisitos

- Se recomienda una GPU local para generar TTS a una velocidad práctica. El modo CPU está disponible, pero es más lento. El uso de memoria depende del modelo, del tamaño de lote y de si un LLM comparte la GPU; no existe un tamaño de lote seguro universal.
- Reserva varios GB por cada variante de modelo TTS, además de los entornos Python y PyTorch, pesos opcionales de LLM, libros originales y audio generado. Las descargas y los datos de trabajo pueden crecer bastante.
- La generación automática de guiones necesita un punto final LLM accesible compatible con OpenAI. El modo TTS local no requiere ningún servidor externo.

### Compatibilidad de GPU

Estas son las rutas del instalador y no una garantía para todas las GPU ni controladores:

| Plataforma | Ruta de TTS local | Qué comprobar |
| --- | --- | --- |
| NVIDIA en Windows/Linux | PyTorch 2.14.1 / CUDA 12.6 (CUDA 13.0 en RTX 50) | GPU y controlador CUDA compatibles; si hace falta, retrocede a Python 3.12 / PyTorch 2.7.0 / CUDA 12.8 |
| AMD en Linux | PyTorch 2.14.1 / ROCm 7.2 | Compatibilidad de tu GPU y del ROCm/controlador del sistema; el instalador indica RX 9070 XT / RDNA4 como objetivo probado, no todas las tarjetas AMD |
| AMD en Windows | CPU | Este instalador no proporciona aceleración GPU para AMD en Windows |
| macOS (Apple Silicon) | CPU, o Apple MLX opcional | `auto` usa CPU. MPS puede elegirse explícitamente, pero en un M4 fue más lento y menos preciso. La instalación también prepara un entorno MLX opcional (Python 3.11); elígelo en **TTS Mode** dentro de Setup |
| macOS (Intel) | Respaldo en CPU (Python 3.12 / PyTorch 2.2.2) | El instalador usa Python 3.12 y PyTorch 2.2.2; valida tu entorno con una muestra corta |
| Otros equipos solo CPU | CPU | Espera generación más lenta; empieza con una muestra corta |

Las versiones exactas están en [python_environment.js](python_environment.js) y la selección en tiempo de ejecución en [app/device_utils.py](app/device_utils.py). La configuración de Docker Compose incluida está pensada para GPU NVIDIA; no es una receta de despliegue para AMD.

## Otras instalaciones y herramientas opcionales

### Dependencias opcionales de Voice Lab / Preparer

Para preparar conjuntos de datos a partir de audiolibros o ejecutar las fases nativas de perfilado de Voice Lab, detén la aplicación y elige **Install Voice Tools (Optional)** en Pinokio. Este instalador separado:

- compila `llama-cpp-python` para CUDA, HIP, Metal o CPU según corresponda;
- crea un entorno aislado `preparer_env` en todas las plataformas, con sus propias restricciones de PyTorch;
- obtiene la versión fijada del código fuente y modelo de whisper.cpp, los verifica y compila el backend correspondiente;
- instala la diarización de hablantes solo en Linux AMD, cuya versión fijada de PyTorch cumple el requisito `torch>=2.8` de pyannote 4. Otras plataformas no lo cumplen, así que no añadas pyannote a `app/env`.

Las compilaciones nativas requieren CMake y una cadena de herramientas C/C++ funcional, además del SDK de CUDA o ROCm correspondiente para GPU. Esto añade tiempo de descarga y uso de disco. Configura las rutas de modelos e intérpretes en las herramientas antes de usarlas. La diarización también requiere un token de Hugging Face y aceptar los [términos del modelo Community-1](https://huggingface.co/pyannote/speaker-diarization-community-1). El flujo principal de audiolibros no necesita esta instalación opcional.

#### Preparación y revisión desde la línea de comandos

Las herramientas de línea de comandos de producción también están incluidas. Ejecuta estos comandos desde la raíz del proyecto después de **Install Voice Tools (Optional)**. En Windows, reemplaza `preparer_env/bin/python` por `preparer_env\Scripts\python.exe`.

- Preparar una carpeta de audiolibros con sus fuentes EPUB/TXT correspondientes:
  `preparer_env/bin/python alexandria_batch_processor.py --folder /ruta/a/audio --source-folder /ruta/a/libros --model /ruta/a/modelo.gguf`
- Revisar y aprobar correcciones de un conjunto de datos extraído frente a su texto fuente:
  `preparer_env/bin/python alexandria_compare.py --help`
- Comprobar el entorno principal de la aplicación: `python env_doctor.py`. Añade `--voice-tools` para revisar los entornos opcionales, o `--json` para salida legible por máquina.
- Descargar un paquete independiente heredado de Whisper-base para Transformers de uso sin conexión:
  `preparer_env/bin/python download_model.py`. Esto descarga pesos de Whisper en `models/whisper-base`; no descarga un LLM GGUF ni reemplaza la instalación actual de whisper.cpp.

En Linux, `bash run_with_restart.sh --audio /ruta/a/libro.wav --source /ruta/a/libro.epub --model /ruta/a/modelo.gguf --output /ruta/a/dataset.zip` añade reintentos acotados y reanudación desde puntos de control manteniendo el bloqueo compartido de GPU. Prefiere `preparer_env/bin/python`; define `ALEXANDRIA_PREPARER_PYTHON` para usar otro intérprete preparado. `MAX_RETRIES` y `BACKOFF_SECONDS` controlan el límite de reintentos y la espera.

Para varios libros emparejados explícitamente, `corpus_alignment_prescan.py` valida la alineación inicial y `corpus_run_report.py` ejecuta la preparación e informa recibos de salida verificados. Ambos aceptan `--repo`, `--pairs` y `--output-dir` (consulta `--help`); las ejecuciones nuevas de informes requieren `--model`, con `--fallback` opcional. El archivo de pares es una matriz JSON de objetos `{ "audio": "/ruta/libro.wav", "source": "/ruta/libro.epub", "output_name": "libro.zip" }`. Estas herramientas inician el script de reinicio de Linux, por lo que necesitan el mismo entorno opcional.

La imagen de Docker incluye los scripts pero no instala Voice Tools nativos. Usa un intérprete preparado aparte mediante `ALEXANDRIA_PREPARER_PYTHON` para la preparación; la generación normal de audiolibros no se ve afectada.

#### Lanzadores locales de LLM y diagnósticos de ejecución

Después de **Install Voice Tools (Optional)**, las acciones **Start LLM** de Pinokio sirven el archivo GGUF seleccionado desde la raíz del proyecto y actualizan el perfil local de LLM. Los pesos de modelos no se descargan automáticamente. Reset y Update detienen este servidor antes de modificar archivos.

Para un `llama-server` nativo instalado de forma independiente en Linux, `start_llama_server.sh` y `ensure_llama_server.sh` conservan la identidad verificada del modelo/adaptador y el bloqueo de ciclo de vida. Configura explícitamente `LLAMA_BIN`, `LLAMA_MODEL` y opcionalmente `LLAMA_PORT`/`LLAMA_LOG` para tu instalación; estos scripts no instalan el binario nativo ni los modelos.

CLI adicionales de soporte en producción, usando el entorno de la aplicación:

- `app/env/bin/python app/analyze_generation_attempts.py --json` resume los manifiestos guardados de calidad de generación.
- `app/env/bin/python app/repair_source_llm.py --help` explica las propuestas de reparación de texto fuente. Por defecto solo informa (aunque sigue consultando a tu LLM configurado); escribir la salida reparada requiere `--apply`.
- `app/env/bin/python app/tts_vram_benchmark.py --help` explica el ajuste de lotes GPU y códec para voces preestablecidas y clonadas. Ejecutar un barrido carga modelos reales y consume tiempo de GPU.
- `app/env/bin/python tools/backfill_adapter_digests.py --root /ruta/a/adaptadores` audita resúmenes de procedencia faltantes. Funciona en modo simulación salvo que indiques `--apply`; nunca sustituye resúmenes existentes que no coincidan ni afirma haber verificado un entrenamiento histórico.

En Windows usa `app\env\Scripts\python.exe`; en Docker usa `python` para estas cuatro CLI de Python. Los lanzadores de shell para el servidor nativo están pensados para una copia preparada en Linux, no para la imagen base de Docker.

### Google Colab

El cuaderno incluido instala y ejecuta la aplicación en un entorno de Colab. La disponibilidad de GPU y los límites de sesión dependen de Colab:

[![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/on22s/Side-Story/blob/main/alexandria_colab.ipynb)

El cuaderno usa persistencia en Google Drive y el reenvío de puertos integrado de Colab; no hace falta cuenta de ngrok. Consulta el cuaderno para ver las instrucciones completas.

### Docker (GPU NVIDIA)

Para integración en flujos automatizados o despliegues en servidor:

```bash
git clone https://github.com/on22s/Side-Story.git
cd Side-Story
docker compose up --build
```

Requiere [Docker](https://docs.docker.com/get-docker/) con [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/install-guide.html). Para una tarjeta GTX 900 o GTX 10, escribe `ALEXANDRIA_PYTORCH=2.14.1-cuda12.6` en un archivo `.env` junto a `docker-compose.yml` antes de compilar. No uses ese ajuste para una RTX 50, porque esa imagen no la admite. El contenedor ejecuta la aplicación como usuario no root `alexandria` (UID/GID 1000) con comprobación de salud y preparación inicial de caché de librosa. La interfaz web queda disponible en `http://localhost:4200`. Los modelos TTS se descargan la primera vez y se guardan en caché en un volumen de Docker montado en `/alexandria/cache/huggingface`. Los datos de usuario persisten mediante montajes locales en el directorio del proyecto. La imagen predeterminada instala el entorno de ejecución de audiolibros; no compila Voice Tools nativos ni crea `preparer_env`.

#### Datos y actualizaciones en Docker

- Haz copia de seguridad de `data/` antes de actualizar. Conserva el mismo directorio del proyecto y el volumen existente de caché de modelos de Docker.
- El estado mutable nuevo usa `ALEXANDRIA_DATA_DIR=/alexandria/runtime`, montado desde `./data/runtime`.
- Las carpetas existentes del equipo anfitrión (`data/uploads`, `data/scripts`, `data/designed_voices`, `data/clone_voices`, `data/lora_models`, `data/lora_datasets`, `data/dataset_builder` y `data/output`) siguen montadas en los subdirectorios correspondientes de `runtime`. No hace falta mover datos en el anfitrión.
- El contenedor arranca como root solo para asignar la propiedad de `data/` y del volumen de caché de modelos al usuario `alexandria` (UID/GID 1000). Después ejecuta la aplicación con ese usuario. El primer arranque tras una actualización puede tardar más si `data/` es grande. En Linux, si tu propio ID de usuario no es 1000, necesitas `sudo` para modificar estos archivos desde el equipo anfitrión.
- Las rutas heredadas dentro del contenedor como `/alexandria/scripts`, `/alexandria/voicelines` y `/alexandria/app/uploads` son enlaces simbólicos a esas ubicaciones.
- La configuración de la interfaz web usa `ALEXANDRIA_CONFIG_PATH=/alexandria/config/config.json`, respaldada por `./data/config`. Mantén ese montaje cuando personalices Compose.
- Si usas `docker run` en su lugar, persiste tú mismo tanto el directorio de datos (`runtime`) como el directorio de configuración (`config`).

#### Seguridad de red

Compose publica solo `127.0.0.1:4200`; el contenedor escucha en `0.0.0.0` para el reenvío de Docker. La autenticación está desactivada por defecto. Antes de exponer el puerto del anfitrión, usar un túnel o añadir un proxy inverso, establece `ALEXANDRIA_AUTH_PASSWORD` en el entorno del contenedor (y opcionalmente `ALEXANDRIA_AUTH_USERNAME`, por defecto `alexandria`). Usa HTTPS para acceder más allá de una red local de confianza.

Para un dominio, asigna el nombre de host a `ALEXANDRIA_ALLOWED_HOSTS`. Para acceso a la API desde el navegador en otro origen web, incluye ese origen exacto en `CORS_ORIGINS` (separado por comas). Esta lista alimenta tanto CORS como el filtro de origen de solicitudes; `ALEXANDRIA_ALLOWED_ORIGINS` solo amplía el filtro y por sí sola no habilita llamadas API entre orígenes desde el navegador. Las comprobaciones de host y origen no sustituyen la autenticación. Nunca integres credenciales en la imagen ni las confirmes en Compose.

### Windows sin Pinokio: pasar a Python 3.14

Esta sección es para una instalación que creaste manualmente con `python -m venv`. Nada la migrará por ti. Python 3.10 y 3.11 siguen arrancando la aplicación después de `git pull`, pero ya no se prueban ni reciben soporte. Una versión publicada después del 28 de febrero de 2027 puede exigir Python 3.12 o posterior. En Linux o Mac, crea el nuevo entorno del mismo modo. La tabla de `python_environment.js` contiene las versiones de PyTorch para cada tipo de equipo.

1. Instala Python 3.14 desde [python.org](https://www.python.org/downloads/windows/). No uses 3.14.1, porque torchvision no la admite.
2. Detén la aplicación.
3. Abre un Símbolo del sistema en la carpeta `app` y crea el nuevo entorno. El anterior permanece en `.env-previous`.

   ```bat
   ren env .env-previous
   py -3.14 -m venv env
   env\Scripts\python -m pip install torch==2.14.1 torchvision==0.29.1 torchaudio==2.11.0 --index-url https://download.pytorch.org/whl/cu126
   env\Scripts\python -m pip install -r requirements.txt
   env\Scripts\python -m pip install --no-deps qwen-tts==0.1.1
   env\Scripts\python ..\tools\prepare_librosa_cache.py
   ```

   `cu126` es para tarjetas NVIDIA desde la GTX 900 hasta la RTX 40. Para una RTX 50, usa `cu130`.
4. Comprueba que PyTorch puede calcular en tu tarjeta. Este comando debe imprimir el nombre de la tarjeta y `8.0`:

   ```bat
   env\Scripts\python -c "import torch; print(torch.cuda.get_device_name(0), torch.ones(8, device='cuda').sum().item())"
   ```

5. Inicia la aplicación con `env\Scripts\python app.py`. Si funciona, puedes borrar `.env-previous`.

Para volver atrás en cualquier momento, detén la aplicación y ejecuta estos comandos en la carpeta `app`:

```bat
rmdir /s /q env
ren .env-previous env
```

Para actualizar los paquetes después de un `git pull` posterior, detén la aplicación y ejecuta estos comandos en la carpeta `app`. Funcionan con cualquier versión de Python capaz de iniciar la aplicación:

```bat
env\Scripts\python -m pip uninstall -y gradio orjson
env\Scripts\python -m pip install --force-reinstall selectolax==1.0.2
env\Scripts\python -m pip install -r requirements.txt
env\Scripts\python -m pip install --no-deps qwen-tts==0.1.1
```

Instala siempre `qwen-tts` con `--no-deps`. Sin esa opción, `pip` también instala `gradio`, que la aplicación no usa, y una versión anterior de Pillow con problemas de seguridad conocidos. `pip` puede avisar de que `qwen-tts` requiere `gradio`, que no está instalado; puedes ignorar ese mensaje.

## Primer arranque

- **Configura primero el LLM** para la anotación automática. Comprueba que el servidor esté activo, que el nombre del modelo coincida en Setup y que su URL sea accesible desde la aplicación. Dentro de Docker, `localhost` se refiere al contenedor, no a un servidor en tu equipo anfitrión.
- **Cuenta con descargas de modelos.** Las variantes de Qwen3-TTS se descargan desde Hugging Face la primera vez que se necesitan y quedan en caché local. Observa la terminal para ver el progreso de descarga o carga antes de suponer que la aplicación se bloqueó.
- **Empieza en pequeño.** Prueba un pasaje corto y un lote pequeño. La primera generación puede tardar más mientras se cargan modelos y se preparan los núcleos de GPU. Sube el tamaño de lote solo tras revisar el uso de memoria.
- **Protege tus textos y voces.** Los proveedores LLM remotos reciben el texto enviado para anotación y revisión. El modo TTS externo envía datos de generación, incluidos audio de referencia y transcripciones de voces clonadas, al servidor configurado. Usa libros y voces de referencia que tengas permiso para procesar.

## Actualizaciones y tus datos

Guarda tu guion y haz copia de seguridad antes de pulsar **Update**. El lanzador detiene los procesos de escritura activos, descarga el código nuevo y vuelve a ejecutar el instalador principal; no garantiza recuperar una tarea interrumpida. Si cambian las dependencias opcionales, detén la aplicación y vuelve a ejecutar **Install Voice Tools (Optional)**.

En una instalación local o de Pinokio normal, conserva `app/config.json`, los archivos JSON del proyecto activo, `app/uploads/`, `voicelines/`, los guiones guardados y tus bibliotecas de voces, conjuntos de datos y modelos. Estos archivos generados no los respalda Git. `ALEXANDRIA_DATA_DIR` puede reubicar los datos mutables; `ALEXANDRIA_CONFIG_PATH` cambia la ruta del archivo de configuración de forma independiente. Haz copia de seguridad de las ubicaciones realmente configuradas.

**Reset borra el proyecto activo.** Elimina el guion activo, asignaciones de voz, archivos de fragmentos y estado, puntos de control de generación y revisión, señales de sonido, archivos de deshacer, líneas de voz generadas, **todas las exportaciones terminadas** (MP3, M4B, ZIP de Audacity, audiolibros mezclados, archivos de lectura sincronizada y `chapter_exports/`) y el archivo de configuración, sin pedir confirmación. Conserva guiones guardados, archivos subidos, bibliotecas de voces, conjuntos de datos y modelos, la lista de pronunciación y el historial de tomas. Solo elimina esos archivos, y deja en su lugar cualquier archivo que no parezca seguro borrar. Reset actúa sobre la carpeta del repositorio salvo que `ALEXANDRIA_DATA_DIR` esté en el entorno con el que se inició el propio Pinokio; en ese caso actúa sobre ese directorio. Un valor escrito solo en el archivo `ENVIRONMENT` de Pinokio llega a la aplicación pero no a Reset, así que Reset eliminaría los archivos de la copia del repositorio. Haz copia de seguridad de ambas ubicaciones y copia primero cualquier exportación que quieras conservar. Reset necesita el entorno instalado por **Install**. Consulta [reset.js](reset.js), [app/reset_artifact_roots.py](app/reset_artifact_roots.py) y [Datos y actualizaciones en Docker](#datos-y-actualizaciones-en-docker). Si un cambio o guardado de libro se interrumpe y el libro no abre, consulta [docs/guides/BOOK_SWITCH_RECOVERY_ES.md](docs/guides/BOOK_SWITCH_RECOVERY_ES.md).

<details>
<summary>Guía de la interfaz pestaña por pestaña</summary>

## Interfaz web

### Pestaña Setup
Configura las conexiones a tu LLM y motor TTS.

**Ajustes de TTS:**
- **Mode:** `local` (motor integrado) o `external` (conexión a un servidor Gradio).
- **Device:** empieza con `auto`; la interfaz también ofrece dispositivos CUDA y CPU. El backend acepta MPS cuando está disponible.
- **Language:** idioma de síntesis TTS: inglés (por defecto), chino, francés, alemán, italiano, japonés, coreano, portugués, ruso, español o Auto (detección del modelo).
- **Parallel Workers:** tamaño del lote local externo o solicitudes externas simultáneas por servidor; valores más altos consumen más recursos. **Auto-configure** establece 4 en tarjetas de 12 a 20 GB (medido en una RX 9070 XT: cerca de un 23% más rápido que 2, misma precisión de Whisper y prueba auditiva superada).
- **Batch Seed:** semilla para generación local por lotes de Custom, Clone y LoRA; no sobrescribe todas las rutas de voz.
- **Compile Codec:** actualmente no tiene efecto: la biblioteca TTS fijada (`qwen-tts` 0.1.1) decodifica fuera del código compilado, así que la velocidad de renderizado no cambia. Déjalo desactivado.
- **Sub-batching:** divide lotes por longitud de texto para reducir el cómputo GPU desperdiciado en relleno (activado por defecto).
- **Max Items/Batch:** límite máximo de elementos por sublote local; 0 usa la estimación de VRAM. Los límites manuales y de memoria siguen aplicándose aunque se desactive la división por longitud.
- **Min Sub-batch Size:** mínimo de fragmentos por sublote antes de permitir una división (por defecto: 4).
- **Length Ratio:** relación máxima entre el texto más largo y el más corto antes de forzar una división de sublote (por defecto: 5).
- **Speaker Change Pause:** silencio en milisegundos entre hablantes distintos al combinar (por defecto: 500).
- **Same Speaker Pause:** silencio en milisegundos cuando continúa el mismo hablante al combinar (por defecto: 250).

**Prompt Settings (Advanced):**
- **Generation Settings:** tamaño de fragmento y máximo de tokens para las respuestas del LLM.
- **LLM Sampling Parameters:** Temperature, Top P, Top K, Min P y Presence Penalty.
- **Banned Tokens:** lista separada por comas de tokens prohibidos en la salida del LLM; no es un interruptor universal del modo de razonamiento.
- **Step 1: model output format:** *Full text* (por defecto) o *Compact labels* (experimental). Compact labels envía frases numeradas y solo pide una etiqueta por frase; cualquier bloque cuya respuesta compacta no sirva retrocede a texto completo. Solo afecta a los bloques que no resuelven las comillas.
- **Step 3: extra text around each request:** texto circundante de solo lectura añadido a las peticiones de indicaciones de interpretación, en caracteres por lado (0 a 1,000,000; por defecto 0). El paso 3 ya no repite líneas que ya figuran en la misma petición. No se midió mejora de calidad con 4,000 caracteres, así que déjalo en 0 salvo que estés haciendo pruebas; valores superiores a 20,000 requieren conocer el contexto del modelo.
- **Prompt Customization:** preajustes separados por paso de generación más prompts de revisión y personas. Consulta [Personalización de prompts](#personalización-de-prompts); guarda el formulario para conservar los cambios.

### Pestaña Script
Sube un archivo de texto (`.txt`, `.md` o `.epub`) y genera el guion anotado. Los archivos EPUB se convierten automáticamente a texto plano al subirlos. El LLM convierte tu libro en una estructura JSON con:
- Identificación de hablantes (`NARRATOR` frente a nombres de personajes)
- Texto original conservado en la segmentación, incluidas las vocalizaciones escritas
- Indicaciones de estilo para la locución TTS

**Review Script** revisa asignaciones de hablantes, límites entre narración y diálogo e indicaciones de interpretación conservando el texto original. Unir líneas consecutivas del narrador es opcional y viene desactivado por defecto. Revisa el resultado en lugar de asumir que se corrigió cada anotación.

El **Attribution prompt** de Setup decide cómo se piden los hablantes. `michel2_full` es el valor predeterminado; `michel2_spoken` pregunta solo por las líneas habladas y, en Qwen3-14B sin adaptador, puntuó 6.5 puntos más alto con cerca de 3 veces menos tiempo en el paso 2. Otros modelos aún no están medidos, y un adaptador de atribución debe conservar el prompt con el que se entrenó. Una revisión opcional solo de etiquetas (`prompts.review_labels_only`) devuelve únicamente hablantes y notas de interpretación y nunca reescribe el texto. Cada respuesta del modelo se guarda en `logs/llm_responses.log`, con su solicitud exacta al lado en `logs/llm_responses.requests.log`. Pasa el cursor sobre el icono ⓘ junto a cualquier ajuste para ver qué hace. Más detalles en [Scripts and review](https://github.com/on22s/Side-Story/wiki/Scripts-and-Review) y [Troubleshooting](https://github.com/on22s/Side-Story/wiki/Troubleshooting).

**Speaker-label suggestions** compara una instantánea de una ejecución detenida con una referencia provisional guardada y te permite revisar juicios acotados del modelo y aplicar explícitamente un alias cada vez. Consulta [Speaker-label review](docs/speaker-label-review.md).

Los prompts de revisión pueden editarse en Setup o mediante sus archivos predeterminados en `review_prompts.txt`; la validación en tiempo de ejecución que protege el texto original sigue aplicándose. Si la GPU ya está llena cuando empieza la revisión, esta se detiene de inmediato con un mensaje en lugar de reintentar; libera memoria (por ejemplo, descarga el modelo que la ocupa) y vuelve a iniciarla.

**Preserve source words** (casilla antes de generar) mantiene todas las palabras originales en orden durante la anotación y la revisión, y rechaza publicar un guion o renderizar un fragmento cuyas palabras hayan cambiado. La preparación de locución puede seguir expandiendo números y símbolos después. Viene desactivada por defecto; consulta [Literal source policy](docs/literal_source_policy.md).

### Pestaña Voices
Tras generar el guion, las voces se cargan automáticamente desde el guion anotado. Para cada hablante:

**Generación de personas:**
Haz clic en **Generate Personas** para asignar voces automáticamente a todos los personajes. El LLM analiza los diálogos del guion y produce una descripción vocal y un texto de ejemplo para cada hablante. Estos pasan al modelo VoiceDesign para generar audio de referencia, que se guarda y asigna como voz clonada. Revisa las referencias y ajustes asignados antes de renderizar.

- **Standard mode:** procesa los hablantes seleccionados de forma secuencial.
- **Advanced mode:** controla lotes de descubrimiento sobre las entradas del guion (40 entradas por defecto), usando muestras de diálogo para deducir rasgos vocales. Usa **Apply to** para elegir solo hablantes sin asignar o regenerar todos; verifica el alcance antes de iniciar.

**Alias de hablantes:**
Cada tarjeta de voz incluye un desplegable "Alias of". Marcar un hablante como alias de otro hace que use la configuración vocal del destino durante la generación de audio. Resulta útil para:
- Variantes de nombre de personaje (por ejemplo, "DR. SMITH" -> "SMITH")
- Variantes de edad (por ejemplo, "YOUNG ELENA" -> "ELENA")
- Reducir el número de voces a configurar

Los alias se resuelven de forma transitiva (A -> B -> C usa la configuración de C) con detección de ciclos.

**Modo Custom Voice:**
- Elige entre 9 voces preentrenadas: Aiden, Dylan, Eric, Ono_anna, Ryan, Serena, Sohee, Uncle_fu, Vivian
- Define un estilo de personaje que combine rasgos persistentes con la indicación de cada línea (por ejemplo, "Heavy Scottish accent", "Refined aristocratic tone")
- Opcionalmente establece una semilla para resultados reproducibles

**Modo Clone Voice:**
- Selecciona una voz diseñada o introduce la ruta de un audio de referencia personalizado
- Proporciona la transcripción exacta de la referencia
- Nota: las indicaciones `instruct` se ignoran para voces clonadas

**Modo LoRA Voice:**
- Selecciona un adaptador LoRA entrenado desde la pestaña Training
- Define un estilo de personaje para combinarlo con la indicación de cada línea
- Combina la identidad vocal entrenada con el seguimiento de instrucciones del modelo Base

**Modo Voice Design:**
- Define una descripción base de la voz (por ejemplo, "Young strong soldier")
- La indicación `instruct` de cada línea se añade como dirección de interpretación y emoción
- Genera la voz sobre la marcha usando el modelo VoiceDesign, práctico para personajes secundarios

### Pestaña Designer
Crea nuevas voces a partir de descripciones de texto sin necesitar audio de referencia.

- **Describe una voz** en lenguaje natural (por ejemplo, "A warm elderly woman with a gentle, raspy voice and a slight Southern drawl")
- **Escucha una vista previa** con texto de muestra antes de guardar
- **Guarda en la biblioteca** para usarla como referencia de voz clonada en la pestaña Voices
- Usa el modelo VoiceDesign de Qwen3-TTS para sintetizar rasgos vocales desde descripciones

### Pestaña Training
Entrena adaptadores LoRA sobre el modelo Base para crear identidades vocales personalizadas. El catálogo integrado de preajustes aparece junto a tus adaptadores entrenados; sus pesos se descargan aparte desde Hugging Face.

**Conjunto de datos:**
- **Upload ZIP:** archivos WAV (24 kHz mono) + `metadata.jsonl` con los campos `audio_filepath` y `text`
- **Build New Dataset:** abre la pestaña Dataset para crear muestras de entrenamiento
- **Dataset Builder:** herramienta interactiva en su propia pestaña (ver abajo) para armar conjuntos muestra por muestra con vista previa

**Configuración de entrenamiento:**
Ajusta nombre del adaptador, épocas, tasa de aprendizaje, rango/alfa, idioma, tamaño de lote y acumulación de gradiente según tu conjunto de datos y hardware. Usa los valores predeterminados actuales de la interfaz como punto de partida y prueba un adaptador con líneas no vistas antes de renderizar un libro entero. La calidad del entrenamiento y el control expresivo dependen de los datos y ajustes; más rango o más épocas no mejoran el resultado automáticamente.

### Pestaña Dataset
Construye conjuntos de datos para entrenamiento LoRA de forma interactiva, una muestra cada vez.

- **Crea un proyecto** con una descripción de voz y una semilla global opcional
- **Define muestras:** establece texto y emoción/estilo por fila
- **Escucha el audio:** genera y escucha muestras individuales o genera el lote completo de una vez
- **Cancel batch:** detiene una generación por lotes en curso sin perder las muestras ya completadas
- **Save as dataset:** exporta el proyecto como conjunto listo para entrenar que aparece en la pestaña Training
- Las voces diseñadas y descripciones de Voice Designer impulsan la generación de audio mediante el modelo VoiceDesign de Qwen3-TTS

### Pestaña Editor
Ajusta tu audiolibro antes de exportarlo:
- **Ver todos los fragmentos** en una tabla con indicadores de estado
- **Edición en línea:** haz clic para modificar hablante, texto o `instruct`
- **Generación individual:** vuelve a renderizar un solo fragmento tras editarlo
- **Renderizado por lotes:** procesa todos los fragmentos pendientes (ver Renderizado abajo)
- **Play sequence:** reproduce la secuencia de audio en orden
- **Merge all:** combina los fragmentos en el audiolibro final

### Renderizado

**Render Pending** elige automáticamente la ruta adecuada: el modo TTS local usa generación por lotes, mientras que el modo externo usa peticiones paralelas. La interfaz principal no tiene botones separados de Standard y Batch (Fast). Custom, Clone y LoRA admiten lotes locales; Voice Design y Ensemble se renderizan secuencialmente. Ajusta **Parallel Workers** y **Max Items/Batch** a la memoria disponible y prueba con una muestra corta antes de subirlos.

### Pestaña Result
Descarga tu audiolibro terminado como MP3, expórtalo como **M4B** con marcadores de capítulo para reproductores de audiolibros, o haz clic en **Export to Audacity** para obtener pistas WAV por hablante.

- **Download MP3:** audiolibro combinado estándar
- **Export M4B:** audiolibro AAC con marcadores de capítulo. Por defecto los capítulos se detectan desde los encabezados del guion (por ejemplo, "Chapter 1", "Prologue"). Activa **Per-chunk chapters** para navegación fina donde cada línea es un capítulo.
- **Export to Audacity:** ZIP con pistas WAV por hablante. Descomprime y abre `project.lof` en Audacity para cargar todas las pistas, luego importa `labels.txt` mediante File > Import > Labels para las anotaciones de fragmentos.

> **Nota:** Algunos reproductores de audiolibros en Linux (por ejemplo, Cozy) tienen soporte limitado de M4B y pueden no detectar el archivo. La salida M4B se ha probado con VLC, Haruna y Audiobookshelf.

</details>

## Rendimiento y ajuste de GPU

Empieza con lotes pequeños y mide en tu propio hardware. El renderizado local por lotes mejora el rendimiento; **Auto-configure** elige un tamaño de lote para tu tarjeta. **Compile Codec** actualmente no tiene efecto, así que déjalo desactivado. Reduce **Parallel Workers** o **Max Items/Batch** tras un error de memoria insuficiente. Deja margen si el LLM y TTS comparten GPU.

En AMD/Linux, comprueba la combinación real de GPU y ROCm antes de cambiar paquetes. No copies a ciegas comandos de perfiles energéticos ni sustituyas las versiones fijadas de PyTorch del instalador. Para una medición local controlada, consulta `app/tts_vram_benchmark.py --help`; un barrido carga modelos reales y consume tiempo de GPU. Ninguna cifra de rendimiento aquí es una promesa para tu equipo.

<details>
<summary>Formato de guion, archivos de salida y ejemplos de API</summary>

## Formato de guion

El guion generado es una matriz JSON con los campos `speaker`, `text` e `instruct`:

```json
[
  {"speaker": "NARRATOR", "text": "The door creaked open slowly.", "instruct": "Calm, even narration."},
  {"speaker": "ELENA", "text": "Ah! Who's there?", "instruct": "Startled and fearful, sharp whispered question, voice cracking with panic."},
  {"speaker": "MARCUS", "text": "Haha... did you miss me?", "instruct": "Menacing confidence, low smug drawl with a dark chuckle, savoring the moment."}
]
```

- **`instruct`:** breve indicación vocal de tono e interpretación; el paso de interpretación predeterminado pide 1 o 2 frases de unas 8 a 15 palabras. Ejemplo: "Devastated by grief, Sniffing between words and pausing to collect herself, end with a wracking sob."

### Texto fuente e interpretación

El flujo actual en tres pasos busca conservar las palabras del texto original durante la segmentación y añadir indicaciones vocales breves por separado. Las vocalizaciones escritas permanecen en el texto fuente. Revisa el guion generado y el informe de integridad antes de renderizar o combinar; la anotación no garantiza fidelidad perfecta.

## Archivos de salida

`ALEXANDRIA_DATA_DIR` puede mover el estado mutable de la aplicación a otro directorio. Docker lo fija en `/alexandria/runtime`; los montajes indicados arriba preservan los datos existentes del equipo anfitrión. `ALEXANDRIA_CONFIG_PATH` controla el archivo de configuración de forma independiente.

**Audiolibro final:**
- `cloned_audiobook.mp3`: audiolibro combinado con pausas naturales

**Líneas de voz individuales (para edición en DAW):**
Los archivos se guardan en `voicelines/` y usan un identificador único de fragmento más el nombre del hablante, como `voiceline_<uid>_narrator.mp3`. Se usa WAV si falla la codificación MP3. Consulta el Editor o los metadatos de fragmentos para el orden temporal; los nombres de archivo no son números secuenciales de la línea temporal.

**Exportación a Audacity (pistas por hablante):**
```
audacity_export.zip
├── project.lof       # Ábrelo en Audacity para importar todas las pistas
├── labels.txt        # Impórtalo vía File > Import > Labels para anotaciones
├── narrator.wav      # Pista de duración completa solo con el audio de NARRATOR
├── elena.wav         # Pista de duración completa solo con el audio de ELENA
├── marcus.wav        # Pista de duración completa solo con el audio de MARCUS
└── ...
```

Cada pista WAV se rellena con silencio hasta la misma duración total mientras hablan otros personajes. Reproducir todas las pistas a la vez reconstruye la línea temporal alineada del audiolibro.

**Audiolibro M4B (con capítulos):**
- `audiobook.m4b`: audiolibro AAC con marcadores de capítulo integrados
- Capítulos detectados automáticamente desde los encabezados del guion, o por fragmento si se activa
- Usa un reproductor compatible con archivos M4B AAC y marcadores de capítulo integrados

## Referencia de la API

Usa la URL base que muestre tu lanzador en ejecución. Pinokio elige un puerto libre; ejecutar `python app.py` directamente usa `http://127.0.0.1:4200` por defecto salvo que definas `ALEXANDRIA_PORT`.

- Esquema interactivo de la API: `<BASE>/docs`
- OpenAPI JSON: `<BASE>/openapi.json`
- Si se configura `ALEXANDRIA_AUTH_PASSWORD`, las peticiones requieren autenticación HTTP Basic. El usuario predeterminado es `alexandria`; `ALEXANDRIA_AUTH_USERNAME` permite cambiarlo.
- Los clientes de navegador deben usar un origen permitido. Las peticiones del mismo origen son lo más sencillo; revisa los ajustes de seguridad de red antes de conectar otra aplicación web.
- Comprueba los códigos HTTP antes de continuar. Una respuesta de inicio correcta significa que el trabajo se aceptó, no que haya terminado.

### Configuración y guiones

- `GET /api/config`: configuración actual, con las claves de API censuradas.
- `GET /api/default_prompts`: textos predeterminados de los prompts para generación, revisión y personas.
- `POST /api/config`: guarda la configuración. Incluye `llm`, `tts` y el perfil activo `llm_local` o `llm_remote` que corresponda a `llm_mode`; consulta el esquema para todos los campos.
- `POST /api/upload`: campo multipart `file`; acepta `.txt`, `.md` y `.epub` y selecciona por defecto el archivo subido.
- `POST /api/generate_script`: inicia o reanuda la generación para la fuente seleccionada. El JSON opcional incluye `strip_front_matter`, `first_person_narrator` y `start_over`.
- `GET /api/annotated_script`: obtiene el guion actual.
- `POST /api/review_script`: inicia la revisión del guion.
- `GET /api/scripts`, `POST /api/scripts/save`, `POST /api/scripts/load`: lista, guarda o carga guiones; guardar y cargar aceptan `{"name":"my-novel"}`.

### Voces y renderizado

- `GET /api/voices`: lista los hablantes del guion y su configuración vocal actual.
- `POST /api/save_voice_config?revision=...&book_token=...`: actualiza ajustes por hablante, por ejemplo `{"NARRATOR":{"type":"custom","voice":"Ryan","character_style":"calm"}}`. Obtén `revision` y `book_token` desde `GET /api/voice_config/snapshot`; sin ellos, guardar devuelve `409`.
- `POST /api/generate_personas`: genera personas y referencias vocales; sigue la tarea `persona`.
- `GET /api/chunks`: devuelve la matriz ordenada de fragmentos del editor, incluidos estado y rutas de audio.
- `POST /api/chunks/{index}`: actualiza un fragmento; `POST /api/chunks/{index}/generate`: lo renderiza.
- `POST /api/generate_batch` o `POST /api/generate_batch_fast`: renderiza posiciones basadas en cero seleccionadas, por ejemplo `{"indices":[0,1,2]}`. Son posiciones del arreglo, no ID de fragmentos.
- `GET /api/editor/integrity`: compara el texto del editor con el texto fuente antes de combinar.
- `POST /api/merge`: inicia la combinación a MP3. Un informe no verificado requiere confirmación; faltar la confirmación o enviar una instantánea caducada devuelve HTTP 409. Revisa el informe antes de confirmar explícitamente su `snapshot` como `integrity_confirmation`.
- `GET /api/audiobook`: descarga el MP3 combinado una vez finalizada la combinación.
- `POST /api/export_audacity`: inicia la exportación por hablante; `GET /api/export_audacity`: descarga su ZIP.
- `POST /api/merge_m4b`: inicia la exportación M4B con capítulos mediante opciones JSON; `GET /api/audiobook_m4b`: lo descarga.

### Estado de tareas y flujo de trabajo

`GET /api/status` lista los nombres de tareas registradas. Consulta `GET /api/status/{task_name}` para ver `running`, registros y cualquier resultado específico de la tarea.

| Operación | Nombre de tarea |
| --- | --- |
| Generación de guion | `script` |
| Revisión de guion | `review` |
| Generación de personas | `persona` |
| Renderizado de fragmentos y combinación MP3 | `audio` |
| Exportación Audacity / M4B | `audacity_export` / `m4b_export` |
| Entrenamiento LoRA | `lora_training` |

Los puntos de inicio suelen devolver `{"status":"started"}` en lugar de un ID de tarea. No existe un campo universal `completed` o `error`: `running: false` solo indica que la tarea se detuvo. Inspecciona sus registros y resultado específico antes de usar las salidas.

Para un cliente de extremo a extremo: subir -> generar -> esperar y verificar generación -> revisar opcionalmente y esperar -> configurar voces -> renderizar -> esperar y verificar que todos los fragmentos deseados estén en `done` -> revisar integridad -> combinar -> esperar y verificar registros -> descargar. Las exportaciones a Audacity también exponen `result.status` (`done`, `failed` o `cancelled`).

Consulta `/docs` para los esquemas actuales de Voice Designer, Dataset Builder, entrenamiento, cancelación y peticiones avanzadas.

</details>

## Elegir un LLM

Usa un modelo que siga instrucciones y devuelva la salida estructurada solicitada. Prueba un pasaje corto antes de procesar un libro completo; la calidad, los límites de contexto y las necesidades de memoria varían. En Setup puedes configurar LM Studio, el punto final compatible con OpenAI de Ollama y API alojadas compatibles.

Si el modelo emite razonamiento en lugar de la respuesta pedida, usa los ajustes de modo sin pensamiento que soporte ese proveedor o modelo. Prohibir tokens no es un método universal para desactivar el razonamiento. El modo manual te permite copiar cada petición pendiente a un modelo y pegar su respuesta de vuelta; lleva más trabajo en libros largos.

## Solución de problemas

### Falla la generación de guion
- Comprueba que el servidor LLM esté en ejecución y accesible
- Verifica que el nombre del modelo coincida con el modelo cargado
- Prueba otro modelo: a algunos les cuesta producir JSON válido

### La descarga de modelos falla o es muy lenta
- Los modelos TTS (~3.5 GB por variante) se descargan desde Hugging Face la primera vez que se usan
- Si las descargas son lentas o fallan por restricciones de red (habitual en China continental), configura un espejo de Hugging Face antes de iniciar:
  - Define la variable de entorno `HF_ENDPOINT=https://hf-mirror.com` antes de arrancar la aplicación
  - O en Pinokio, añádela al campo `env` de `start.js`: `env: { HF_ENDPOINT: "https://hf-mirror.com" }`
- Si alcanzas límites de tasa, crea una cuenta gratuita en [Hugging Face](https://huggingface.co/join) y define `HF_TOKEN` con tu token de acceso
- Las descargas se reanudan automáticamente si se interrumpen: basta con reiniciar la aplicación

### Falla la generación TTS
- Revisa la terminal de Pinokio para ver errores de carga del modelo
- Revisa la memoria disponible y reduce los límites de lote si el modelo o el renderizado se quedan sin memoria
- En modo externo, confirma que el servidor Gradio TTS esté en ejecución en la URL configurada
- Verifica que `voice_config.json` tenga ajustes válidos para todos los hablantes
- En voces clonadas, comprueba que el audio de referencia exista y la transcripción sea exacta

### Generación por lotes lenta
- Ejecuta **Auto-configure** en Setup o aumenta **Parallel Workers** (tamaño de lote) si tu VRAM lo permite
- **Compile Codec** actualmente no tiene efecto; activarlo no acelera el renderizado
- **Render Pending** selecciona automáticamente la generación local por lotes
- En AMD, revisa el error completo y la compilación de ROCm/PyTorch instalada; no todas las advertencias de MIOpen tienen la misma causa

### Errores de falta de memoria
- Reduce **Parallel Workers** (tamaño de lote)
- Cierra otras aplicaciones que usen intensivamente la GPU
- Prueba `device: cpu` como respaldo (mucho más lento)

### Archivos MP3 rotos o diminutos (428 bytes)
Si FFmpeg carece del codificador MP3 (`libmp3lame`), la exportación de fragmentos individuales puede retroceder a WAV. El MP3 combinado sigue necesitando codificación MP3 funcional:
- Instala FFmpeg con soporte MP3: `conda install -c conda-forge ffmpeg`
- O elimina el FFmpeg de conda para usar el del sistema: `conda remove ffmpeg`
- Compruébalo con: `ffmpeg -encoders 2>/dev/null | grep mp3`

### Problemas de calidad de audio
- Usa un clip de referencia limpio y una transcripción exacta; los clips importados deben cumplir la duración de 3 a 30 segundos, las pruebas de calidad de audio y la confirmación de derechos
- Evita ruido de fondo en las muestras de referencia
- Prueba distintas semillas en las voces preestablecidas

### Caracteres corruptos (mojibake) en la salida
- Los problemas conocidos de codificación pueden repararse en memoria sin modificar el archivo original; los problemas no resueltos se notifican
- Si el problema continúa, asegúrate de que el texto de entrada esté codificado en UTF-8

## Personalización de prompts

**Setup -> Prompt Settings (Advanced)** tiene preajustes independientes para segmentación (Paso 1), atribución (Paso 2) y notas de interpretación (Paso 3), además de prompts de revisión y personas. Usa **What the model will see** para inspeccionar las solicitudes de atribución.

**Save Configuration** o **Save preset and Setup** guarda las ediciones. **Reset to Defaults** sustituye el contenido del formulario; guarda después para conservar el cambio.

Fuentes de prompts predeterminados:
- [app/default_prompts_segment.txt](app/default_prompts_segment.txt): segmentación
- [app/default_prompts_instruct.txt](app/default_prompts_instruct.txt): notas de interpretación
- [app/attribution_prompt_variants.py](app/attribution_prompt_variants.py): variantes de atribución, con [app/default_prompts_attribute.txt](app/default_prompts_attribute.txt) para la variante de formato estándar
- [review_prompts.txt](review_prompts.txt) y [persona_prompts.txt](persona_prompts.txt): valores predeterminados de revisión y personas

El archivo `default_prompts.txt` de la raíz pertenece al generador heredado de una sola pasada; editarlo por sí solo no personaliza el flujo actual de tres pasos. Para libros que no estén en inglés, revisa los prompts según las convenciones de diálogo de ese idioma y ajusta **TTS Language** en consecuencia.

<details>
<summary>Estructura del proyecto</summary>

## Estructura del proyecto

```
Alexandria/
├── app/
│   ├── app.py                 # Servidor FastAPI y arranque
│   ├── routers/               # Módulos de rutas API
│   ├── core.py                # Configuración compartida, tareas y estado de ejecución
│   ├── tts.py                 # Motor TTS (backends local y externo)
│   ├── train_lora.py          # Subproceso de entrenamiento LoRA
│   ├── generate_script.py     # Anotación heredada de una sola pasada
│   ├── generate_personas.py   # Generación de personas LLM + asignación VoiceDesign
│   ├── review_script.py       # Revisión de guion con LLM (segunda pasada)
│   ├── utils.py               # Utilidades compartidas (escrituras JSON atómicas)
│   ├── default_prompts.py     # Cargadores de prompts de generación
│   ├── review_prompts.py      # Cargador del prompt de revisión (lee review_prompts.txt)
│   ├── project.py             # Gestión de fragmentos y generación por lotes
│   ├── parse_voices.py        # Extracción de voces
│   ├── config.json            # Configuración en ejecución (ignorado por Git)
│   ├── static/index.html      # Interfaz web
│   └── requirements.txt       # Dependencias de Python
├── builtin_lora/              # Catálogo de preajustes y adaptadores LoRA descargados
├── dataset_builder/           # Espacio de trabajo del constructor de conjuntos (ignorado por Git)
├── designed_voices/           # Salidas guardadas de Voice Designer (ignorado por Git)
├── lora_datasets/             # Conjuntos de entrenamiento subidos/generados (ignorado por Git)
├── lora_models/               # Adaptadores LoRA entrenados (ignorado por Git)
├── default_prompts.txt        # Prompts LLM heredados para generación de guion
├── review_prompts.txt         # Prompts LLM para revisión de guion
├── install.js                 # Instalador Pinokio principal ligero
├── install-voice-tools.js     # Instalador opcional de herramientas nativas Voice Lab / Preparer
├── tools/voice_lab/           # Utilidades de procesamiento de voz
├── data/                      # Montajes locales de Docker (ignorado por Git)
├── start.js                   # Lanzador de Pinokio
├── reset.js                   # Script de restablecimiento
├── pinokio.js                 # Configuración de la interfaz de Pinokio
├── pinokio.json               # Metadatos de Pinokio
└── README.md
```

</details>

## Reconocimientos

Side Story se apoya en el trabajo, las ideas, los informes de errores y las pruebas compartidas por muchas personas. Gracias a la comunidad original de Alexandria y a todos los que ayudan a mejorar los forks.

### Aplicación, contribuciones y pruebas

- [Finrandojin](https://github.com/Finrandojin/alexandria-audiobook): la aplicación original Alexandria Audiobook y los [preajustes de voz descargables de Alexandria](https://huggingface.co/Finrandojin/Alexandria).
- [Ayush Naphade](https://github.com/aayushnaphade): generación de personas, resolución de alias de hablantes y revisión contextual de guiones ([PR #42](https://github.com/Finrandojin/alexandria-audiobook/pull/42)). Su proyecto relacionado es [Lily](https://lily.rayoneai.in/).
- [Michii / on22s](https://github.com/on22s): las mejoras de Alexandria Audiobook2 llevadas a Side Story, incluidos el panel de salud del sistema, el ejecutor multiplataforma de subprocesos y el Voice Training Dataset Preparer ([#45](https://github.com/Finrandojin/alexandria-audiobook/pull/45), [#46](https://github.com/Finrandojin/alexandria-audiobook/pull/46), [#47](https://github.com/Finrandojin/alexandria-audiobook/pull/47)).
- [REFLEXGAMING007](https://github.com/REFLEXGAMING007): propuestas detalladas de funciones, casos de reproducción y pruebas repetidas que dieron forma al flujo manual de LLM, instantáneas, personas incrementales, prompts editables y voces según el estado del personaje.
- [Alchemist-Production](https://github.com/Alchemist-Production): el trabajo original de interfaz web, editor de audio y gestión de fragmentos integrado en Alexandria ([integración](https://github.com/Finrandojin/alexandria-audiobook/commit/1667edc237418fbf9e819bfb4294b14209da9c27), [editor](https://github.com/Finrandojin/alexandria-audiobook/commit/717f89161b36ced57c97cea5b729be95b3cba39e)).
- [PierrunoYT](https://github.com/PierrunoYT): el trabajo original de seguridad con escape de HTML incorporado por on22s ([PR #39](https://github.com/Finrandojin/alexandria-audiobook/pull/39)).
- [Robertoge65](https://github.com/Robertoge65): corrección de importación faltante en TTS externo ([PR #19](https://github.com/Finrandojin/alexandria-audiobook/pull/19)); [kishore-1404](https://github.com/kishore-1404) por la corrección de propiedades de VRAM CUDA ([PR #35](https://github.com/Finrandojin/alexandria-audiobook/pull/35)).
- [MNeMoNiCuZ](https://github.com/MNeMoNiCuZ): corrección del empaquetado de prompts de personas en Docker ([contribución y crédito original](https://github.com/Finrandojin/alexandria-audiobook/pull/56#issuecomment-5044676266)).

<details>
<summary>Informes de la comunidad, ideas y pruebas detrás de correcciones heredadas</summary>

- [ElBiggus](https://github.com/ElBiggus): comentarios tempranos de Windows y audio e informes de [descarga](https://github.com/Finrandojin/alexandria-audiobook/pull/5#issuecomment-3870041305) y [carga en CPU](https://github.com/Finrandojin/alexandria-audiobook/issues/4).
- [1BadAshB](https://github.com/1BadAshB): pruebas de renderizado por lotes y cancelación, además del [diagnóstico de caché obsoleta de prompts de clonación](https://github.com/Finrandojin/alexandria-audiobook/issues/17#issuecomment-3940188658) y verificación de su corrección.
- [generallogin](https://github.com/generallogin): informes y pruebas de [carga de caché de modelos](https://github.com/Finrandojin/alexandria-audiobook/issues/22) y [lentitud en NVIDIA](https://github.com/Finrandojin/alexandria-audiobook/issues/23).
- [ryuhda](https://github.com/ryuhda): pruebas de LoRA en coreano que ayudaron a identificar y validar la [corrección de prefill en entrenamiento e inferencia](https://github.com/Finrandojin/alexandria-audiobook/issues/29#issuecomment-4315574687).
- [sdbrown67](https://github.com/sdbrown67): informe de [salida LLM mal formada](https://github.com/Finrandojin/alexandria-audiobook/issues/20#issuecomment-3985423529) que impulsó un filtrado más seguro de entradas.
- [WirelessRoth](https://github.com/WirelessRoth): comentarios sobre [idioma alemán y prompts](https://github.com/Finrandojin/alexandria-audiobook/issues/13) que ayudaron a mejorar los controles de idioma y los prompts de revisión editables.
- [damajor](https://github.com/damajor): informes sobre [arranque en Docker, configuración y limpieza de VRAM](https://github.com/Finrandojin/alexandria-audiobook/issues/62#issuecomment-5044680044).
- [futuregadets](https://github.com/futuregadets): sugerencias de [almacenamiento centrado en Drive](https://github.com/Finrandojin/alexandria-audiobook/issues/59) y [Colab sin ngrok](https://github.com/Finrandojin/alexandria-audiobook/issues/60).
- [Tortoise17](https://github.com/Tortoise17): informe sobre el [idioma en clonación de voz externa](https://github.com/Finrandojin/alexandria-audiobook/issues/69#issuecomment-5062433885).
- [starpause](https://github.com/starpause): discusión sobre [encabezados de capítulo basados en imágenes en EPUB](https://github.com/Finrandojin/alexandria-audiobook/issues/80#issuecomment-5309266456) que inspiró la recuperación de títulos desde la tabla de contenidos.

</details>

### Forks e ideas incorporadas a la aplicación

- [cjdell](https://github.com/cjdell/alexandria-audiobook): corrección de precisión en APU AMD que orientó la ruta de carga en fp32 de Side Story.
- [XinchaoGou](https://github.com/XinchaoGou/alexandria-audiobook): manejo de solicitudes para modelos de razonamiento de OpenAI y claves API por variable de entorno, además de ideas para controles de razonamiento, validación de referencias clonadas, grupos de servidores TTS externos y contexto narrativo continuo.
- [Darkkingwill](https://github.com/Darkkingwill/alexandria-audiobook): hallazgos de tasa de bits MP3 e ideas para combinación cancelable, progreso de exportación, selección de modelos y pestañas recordadas, reimplementadas de forma independiente y llevadas a Side Story.
- [shangyuok](https://github.com/shangyuok/alexandria-audiobook-gg): idea de límites configurables de tokens de generación TTS, implementada junto con sus estimaciones de memoria.
- [dudarenok-maker / Castwright](https://github.com/dudarenok-maker/Castwright): ideas para recordar un reparto entre libros y comprobar la consistencia de voces renderizadas, implementadas de forma independiente en Alexandria.
- [Gaspard Michel, Elena V. Epure, Romain Hennequin y Christophe Cerisara](https://aclanthology.org/2025.naacl-short.62/): investigación de atribución de citas detrás de la familia de prompts `michel`, adaptada a los prompts y manejo de contexto de Alexandria ([implementación](app/attribution_prompt_variants.py)).

<details>
<summary>Influencias de investigación y recursos compartidos</summary>

Side Story también se beneficia de la investigación detrás de Alexandria Audiobook2. Estos créditos abarcan experimentos y recursos de evaluación; no significan que cada experimento, conjunto de datos o modelo esté incluido en el entorno de ejecución de Side Story.

- [Xiao Zhang / buddies](https://github.com/buddies/alexandria-audiobook): vocabulario de instrucciones por línea y experimentos para separar la identidad vocal estable de las indicaciones de interpretación.
- [p0n1](https://github.com/p0n1/epub_to_audiobook): prioridades de puntuación adaptadas para experimentos de segmentación consciente de comillas.
- [zeropointnine](https://github.com/zeropointnine/tts-audiobook-tool): ideas de validación mediante retranscripción y detección de truncamientos.
- [Drew Thomasson / VoxNovel](https://github.com/DrewThomasson/VoxNovel): línea base BookNLP que motivó comparaciones de atribución; [David Bamman y los colaboradores de BookNLP](https://github.com/booknlp/booknlp) por el trabajo base de PLN literario.
- [nazdridoy](https://github.com/nazdridoy/kokoro-tts): ideas exploradas de mezcla ponderada de voces; [WhiskeyCoder](https://github.com/WhiskeyCoder/Qwen3-Audiobook-Converter) por hallazgos independientes de longitud de fragmentos en Qwen3-TTS usados como referencia.
- [Krishnapriya Vishnubhotla, Adam Hammond y Graeme Hirst](https://aclanthology.org/2022.lrec-1.628/) y los anotadores de PDNC; [Sean Papay y Sebastian Padó](https://aclanthology.org/2020.lrec-1.104/) por RiQuA; y la comunidad [DraCor](https://dracor.org/): recursos literarios anotados usados en la investigación de atribución.
- [David K. Elson y Kathleen R. McKeown](https://www.cs.columbia.edu/~delson/pubs/AAAI10-ElsonMcKeown.pdf): categorías de atribución de citas exploradas en experimentos de marcos sintácticos; [Frank Rudzicz y los coautores de BookNLP-OG](https://arxiv.org/abs/2307.03734) para comparaciones de atribución de extremo a extremo.
- El equipo de [CosyVoice](https://github.com/QwenAudio/CosyVoice): ideas de diseño de modelos de voz estudiadas como referencia; CosyVoice no es una dependencia de ejecución de Side Story.
- Lectores de [LibriVox](https://librivox.org/), voluntarios de [Project Gutenberg](https://www.gutenberg.org/) y [Aozora Bunko](https://www.aozora.gr.jp/), y los creadores de [LJSpeech](https://keithito.com/LJ-Speech-Dataset/), [Hi-Fi TTS](https://www.openslr.org/109/), [AISHELL-3](https://www.openslr.org/93/) y [Kokoro Speech Dataset](https://mozilladatacollective.com/datasets/cmmknsho4014wmf087kvq5rc6): lecturas humanas y textos originales empleados en comparaciones de investigación.
- [Jay Myers](https://www.jaymyersvoiceover.com/blog-ideas/how-audiobook-narrators-make-characters-sound-distinct-believable-and-consistent), [Malk Williams](https://www.linkedin.com/pulse/character-voices-audiobooks-7-key-considerations-malk-williams) y la guía de reparto recogida en [Third-Party Notices](THIRD_PARTY_NOTICES.md#research-and-industry-practice-consulted): ideas prácticas sobre voces consistentes de personajes y contraste entre personajes que comparten escena.

Otras fuentes de investigación, qué se adaptó y las salvedades de derechos específicas de cada recurso constan en [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

</details>

### Modelos y herramientas

Gracias a los mantenedores y colaboradores detrás de estos proyectos:

- El equipo **Alibaba Qwen** por [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS), que impulsa la generación local de voz, la clonación y el diseño vocal.
- [PyTorch](https://pytorch.org/), [Hugging Face Transformers](https://github.com/huggingface/transformers) y [PEFT](https://github.com/huggingface/peft) por el entorno de modelos y entrenamiento de adaptadores; [SpeechBrain](https://github.com/speechbrain/speechbrain) por las incrustaciones de hablantes usadas en las comprobaciones vocales.
- [FastAPI](https://github.com/fastapi/fastapi) y el ecosistema de audio de Python, incluidos [pydub](https://github.com/jiaaro/pydub), [SoundFile](https://github.com/bastibe/python-soundfile), [librosa](https://github.com/librosa/librosa) y [FFmpeg](https://ffmpeg.org/), para servir la aplicación y trabajar con audio; [Gradio](https://github.com/gradio-app/gradio) para el cliente TTS externo.
- [Bootstrap](https://github.com/twbs/bootstrap), [Font Awesome](https://github.com/FortAwesome/Font-Awesome), [Marked](https://github.com/markedjs/marked), [DOMPurify](https://github.com/cure53/DOMPurify) y [Pixel Grove](https://github.com/goemon-labs/pixel-grove) de goemon-labs (CC0 1.0) para los recursos de interfaz y pixel art incluidos. Sus fuentes fijadas y licencias se conservan en [app/static/vendor](app/static/vendor).
- [selectolax](https://github.com/rushter/selectolax) (MIT) con [Lexbor](https://github.com/lexbor/lexbor) integrado (Apache License 2.0) para el análisis HTML5 de capítulos EPUB.
- [Pinokio](https://pinokio.computer/) por la plataforma de instalación y lanzamiento.
- Para las **herramientas opcionales Voice Tools**: los equipos de [llama.cpp](https://github.com/ggml-org/llama.cpp), [llama-cpp-python](https://github.com/abetlen/llama-cpp-python), [OpenAI Whisper](https://github.com/openai/whisper), [whisper.cpp](https://github.com/ggml-org/whisper.cpp), [Silero VAD](https://github.com/snakers4/silero-vad) y [pyannote.audio](https://github.com/pyannote/pyannote-audio). Respaldan el servidor LLM local, la transcripción, la detección de voz y la diarización opcional; su instalación y requisitos de modelos son independientes del flujo principal.

Los créditos no implican respaldo. Esta sección complementa la [licencia](LICENSE), los [avisos de terceros](THIRD_PARTY_NOTICES.md) y los términos individuales de cada modelo, conjunto de datos y dependencia; no los sustituye.

## Licencia

[MIT](LICENSE). Los pesos de modelos, conjuntos de datos y servicios externos tienen sus propios términos.

### Licencias de terceros

Consulta [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) para los recursos de ejecución incluidos y sus avisos.

- [qwen_tts](https://github.com/QwenLM/Qwen3-TTS): Apache License 2.0, Copyright Alibaba Qwen Team.
