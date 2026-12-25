<img src="icon.png" alt="Logotipo de Side Story: Small Stories, Big Worlds" width="320" />

# Side Story

*Antes Alexandria Audiobook Nya.*

Convierte un libro en un audiolibro con múltiples voces. Alexandria combina anotación de guiones con IA, Qwen3-TTS local y un editor en el navegador para que asignes voces a cada personaje, escuches, corrijas líneas individuales y exportes el libro terminado.

**[Instalar](#instalación) · [Crea tu primer audiolibro](#inicio-rápido) · [Herramientas de voz opcionales](#dependencias-opcionales-de-voice-lab--preparer) · [Solución de problemas](#solución-de-problemas) · [Guía completa (en inglés)](https://github.com/on22s/Side-Story/wiki)**

[English](README.md) | [中文](README_CN.md) | Español | [日本語](README_JA.md)

## En resumen

- **Trae tu libro:** sube un archivo TXT, Markdown o EPUB y genera un guion editable con hablantes e indicaciones de interpretación.
- **Arma el reparto:** usa voces preestablecidas, clona una voz de referencia, diseña una voz o carga un adaptador LoRA. Reutiliza voces y repartos de serie entre varios libros.
- **Revisa antes de exportar:** escucha fragmentos, edita texto y hablantes, vuelve a generar líneas concretas y ejecuta comprobaciones de integridad del texto y de consistencia vocal.
- **Exporta tu audiolibro:** MP3 combinado, M4B con capítulos, líneas o capítulos sueltos, o pistas separadas por hablante para Audacity.
- **Elige tu configuración:** ejecuta TTS en local o conéctate a un servidor externo Gradio de Qwen3-TTS. La anotación automática usa un LLM local o remoto compatible con la API de OpenAI; también existe un modo manual de copiar y pegar.

Empieza con las cinco pestañas numeradas: **Setup (Configuración) -> Script (Guion) -> Voices (Voces) -> Editor -> Result (Resultado)**. Designer, Dataset, Training, Preparer, Voice Lab y Reports están disponibles cuando los necesites. Esta guía conserva los nombres en inglés de los botones de la interfaz para que resulte fácil localizarlos.

## Instalación

### Pinokio (recomendado)

1. Instala [Pinokio](https://pinokio.computer/).
2. Elige **Download** y pega `https://github.com/on22s/Side-Story`.
3. Haz clic en **Install**, luego en **Start** y en **Open Web UI**.
4. Sigue el [Inicio rápido](#inicio-rápido) para conectar tu LLM y crear un audiolibro corto de prueba.

La instalación normal incluye la aplicación de audiolibros y el entorno de ejecución de Qwen3-TTS. Los pesos de TTS se descargan la primera vez que se usan; los pesos del LLM van por separado. **Install Voice Tools (Optional)** solo hace falta para las fases nativas de Preparer y Voice Lab y para los lanzadores locales de LLM incluidos, no para el flujo básico de audiolibros.

Las instalaciones de Pinokio usan Python 3.14, o 3.12 en un Mac con chip Intel. Python 3.10 y 3.11 ya no se prueban ni reciben soporte. La aplicación sigue arrancando con esas versiones y muestra un aviso. La versión que tienes ahora seguirá funcionando. Solo una versión publicada después del 28 de febrero de 2027 puede requerir Python 3.12 o posterior. Si tu instalación usa una versión anterior de Python, la próxima vez que ejecutes **Update** la migrará:

- El instalador crea un entorno nuevo junto al anterior, lo comprueba y solo entonces intercambia ambos. La comprobación arranca la aplicación y realiza un cálculo en tu GPU. Si la actualización se detiene o la comprobación falla, la aplicación conserva el entorno anterior. Inicia la aplicación como siempre o vuelve a ejecutar **Update**.
- Si instalaste antes **Install Voice Tools (Optional)**, **Update** conserva `llama_cpp` en `app/env` y migra `preparer_env` del mismo modo después de la aplicación. El entorno anterior de Preparer permanece en `.preparer_env-previous` hasta la siguiente actualización. Antes de instalar una versión más antigua de la aplicación, restaura también `.preparer_env-previous` como `preparer_env`.
- La migración descarga hasta 5 GB, o hasta 8 GB en Linux con una tarjeta AMD. Necesita un 20% más de espacio libre en disco del que ocupan juntos `app/env` y `preparer_env`. Sin ese espacio, la actualización conserva tu Python actual e indica cuánto espacio hace falta.
- Tus libros, voces y ajustes no forman parte del entorno, así que la migración no los toca.
- El entorno anterior permanece en `app/.env-previous` hasta la próxima actualización. Para volver a él, detén la aplicación, elimina `app/env` y renombra `app/.env-previous` a `app/env`. Hazlo antes de instalar una versión más antigua, porque las versiones anteriores no pueden instalarse en Python 3.14. La siguiente ejecución de **Update** volverá a migrar la aplicación a la versión más nueva de Python. Para mantener la versión anterior de Python durante 30 días, crea antes un archivo vacío llamado `app/.env-wait`.
- Si el entorno nuevo no puede usar tu GPU o `llama_cpp` y el anterior sí podía, la aplicación conserva el anterior y espera 30 días antes de reintentar. Si el entorno anterior usa Python 3.10 o 3.11, la misma actualización intenta una vez más con Python 3.12 y una versión anterior de PyTorch. Esto puede volver a descargar PyTorch. Una instalación nueva que falla también intenta una vez más con Python 3.12.
- Los paquetes que hayas instalado por tu cuenta en `app/env` no pasan al entorno nuevo. Vuelve a instalarlos después de la migración.
- La nueva versión de Python se guarda en la carpeta `.python` de la aplicación. No elimines esa carpeta.

Consulta los [requisitos de hardware y guía inicial](#requisitos) antes de procesar un libro largo. Si hiciste una instalación manual en Windows sin Pinokio, consulta [los comandos para pasar a Python 3.14](README.md#windows-without-pinokio-move-to-python-314) (en inglés). Después de `git pull`, la aplicación sigue arrancando con Python 3.10 y 3.11, pero ya no cuentan con pruebas ni soporte, y una versión publicada después del 28 de febrero de 2027 puede requerir Python 3.12 o posterior. Tras cada `git pull` futuro, detén la aplicación y ejecuta los comandos de actualización al final de esa misma sección.

## Inicio rápido

**Primer objetivo: una narración corta en inglés, una voz preestablecida Ryan y un MP3 verificado.** Usa esta [muestra original de tres frases](docs/samples/first-audiobook.txt) antes de subir un libro completo. Abre el archivo y elige **Download raw file**, o copia su texto en un archivo UTF-8 llamado `first-audiobook.txt`.

> The rain stopped just before dawn. A small bird landed on the garden gate. By the time the kettle sang, the sky was bright.

Esta muestra es texto original incluido en el repositorio bajo su licencia MIT. No contiene diálogos, así que te permite aprender el flujo usando solo un narrador.

1. **Setup:** conecta un LLM ya en ejecución siguiendo [LLM Setup](https://github.com/on22s/Side-Story/wiki/LLM-Setup). Pulsa **Test Connection** y luego **Save Configuration**; probar la conexión por sí solo no guarda los cambios. Selecciona **TTS Mode -> Local Model (built in)**, **Device -> Auto (best available)** y **TTS Language -> English**. Configura correctamente **Runs on this machine's GPU?** y guarda de nuevo tras cualquier cambio. Punto de control: la prueba de conexión funciona y se confirma el guardado.
2. **Script:** elige la muestra en **Select Book/Novel (Text, Markdown, or EPUB)**; el archivo se sube automáticamente. Deja vacío el campo opcional de narrador y haz clic en **Generate Annotated Script**. Punto de control: la generación termina, se conservan las tres frases y las entradas resultantes son narración. El número de fragmentos puede variar.
3. **Voices:** en la tarjeta del narrador, elige **Custom voice -> Ryan**. Deja vacío el estilo del personaje y espera a que aparezca **saved**. Punto de control: Ryan sigue seleccionado y no hay aviso de cambios sin guardar.
4. **Editor:** pulsa **Gen** en la primera fila y escucha. Si suena bien, haz clic en **Render Pending**. Punto de control: todas las filas de la muestra tienen audio reproducible y ninguna está fallida ni pendiente. **Text integrity** compara el texto guardado con el original, no el audio pronunciado, así que escucha también para detectar palabras omitidas o repetidas.
5. **Editor -> Result:** pulsa **Merge All**. Lee la confirmación de texto fuente; cancela y corrige cualquier diferencia inesperada. En **Result**, reproduce el resultado y pulsa **Download MP3**. Punto de control: el archivo descargado se abre y contiene las tres frases en orden. Una combinación puede crear un archivo aunque omita fragmentos faltantes o dañados; revisa siempre el registro.

![Mapa del flujo en cinco pasos, no es una captura de pantalla de la aplicación](docs/images/first-audiobook-en.svg)

*El diagrama muestra la secuencia y los puntos de control; no es prueba de una generación completada.*

**Si un paso falla, detente ahí.** Si falla la conexión, vuelve a [LLM Setup](https://github.com/on22s/Side-Story/wiki/LLM-Setup). Para descargas iniciales o errores de TTS, revisa la **Terminal** de Pinokio y [Troubleshooting](https://github.com/on22s/Side-Story/wiki/Troubleshooting). La primera síntesis descarga los pesos si aún no existen, por lo que puede tardar más que las siguientes.

Los LLM remotos reciben el texto enviado para anotar; los servidores TTS externos reciben los datos de síntesis. Procesa solo libros y voces para los que tengas permiso. **Save Current no es una copia de seguridad completa:** no conserva ediciones hechas solo en Editor, audios ni exportaciones. Haz una [copia de seguridad del trabajo activo](https://github.com/on22s/Side-Story/wiki/Updates-and-Backups) antes de cambiar de libro.

## Novedades

Estos cambios visibles para el usuario se añadieron en esta actualización:

- **Entornos Python 3.14 y aviso para Python 3.10/3.11.** Las instalaciones y actualizaciones de Pinokio crean un entorno Python 3.14 (3.12 en Mac Intel) junto al anterior, lo comprueban y lo activan sin perder libros, voces ni ajustes. Quienes ya instalaron Voice Tools conservan `llama_cpp` y migran `preparer_env` automáticamente. Python 3.12 pasa a ser la versión mínima con soporte; las instalaciones con Python 3.10 o 3.11 siguen arrancando con un aviso que indica el 28 de febrero de 2027 como último día antes de que una versión futura pueda exigir Python 3.12 o superior. Los lanzadores también se recuperan de forma limpia tras pulsar Stop o sufrir un cierre inesperado, y verifican que la aplicación pueda arrancar antes de ofrecer **Start**.
- **Transformers 5, actualizaciones de seguridad y Docker sin root.** Los entornos con Python 3.11 o superior pasan a Transformers 5.27.1 (con capa de compatibilidad para `qwen-tts`), Pillow 13.0.0, DOMPurify 3.5.2, Marked 18.4.4 y `llama-cpp-python` 0.3.38. Se dejan de instalar `gradio` y `orjson` (`qwen-tts==0.1.1` se instala con `--no-deps`). La imagen de Docker ahora se ejecuta como usuario no root `alexandria`, añade comprobación de salud y preparación inicial de caché de librosa, y acepta el argumento de compilación `ALEXANDRIA_PYTORCH`.
- **Renovación visual Craft.** Incorpora mascotas pixel art animadas y escenas de tareas largas adaptadas a cada tema, siete barras de progreso Hybrid Craft para los ocho temas, microinteracciones táctiles y mejoras de seguridad en el sondeo del navegador y las traducciones.
- **Capítulos EPUB HTML5 y mejores reglas de comillas y locución.** Procesa capítulos EPUB `text/html` irregulares mediante un proceso aislado con `selectolax`, respeta el estilo de comillas propio de cada libro, admite diálogos largos de estilo británico, comillas rectas de cierre en texto CJK y coreano y la opción CJK Skip en la generación de guiones, además de mejorar la lectura de carteles, cambios de escena, decimales, cursivas y rayas.
- **Mejoras en Voice Lab, Preparer, reparto y recuperación.** Ajusta el entrenamiento, las pruebas y las vistas previas de Voice Lab al idioma de cada conjunto de datos, conserva el audio ya generado cuando la revisión del guion unifica grafías de un mismo personaje, hace preguntas breves basadas en pasajes al armar repartos por partes, se recupera ante una entrada de reparto o libro guardado dañado, incluye guías de recuperación de cambio de libro en `docs/guides/`, y refuerza las instantáneas, las URL de TTS externo, el acceso a archivos en Windows y la compilación en Linux AMD.

## Requisitos

- Se recomienda una GPU local para generar TTS a una velocidad práctica. El modo CPU funciona, pero es más lento. El consumo de memoria depende del modelo, del tamaño de lote y de si un LLM comparte la GPU; no existe un tamaño de lote seguro universal.
- Reserva varios GB por cada variante del modelo TTS, más los entornos de Python y PyTorch, pesos opcionales del LLM, libros fuente y audio generado. Las descargas y datos de trabajo pueden crecer bastante.
- La generación automática de guiones requiere un punto final LLM accesible compatible con OpenAI. El modo TTS local no necesita ningún servidor TTS externo.

### Compatibilidad de GPU

Estas son las rutas que aplica el instalador y no constituyen una garantía para todas las GPU ni controladores:

| Plataforma | Ruta de TTS local | Qué comprobar |
| --- | --- | --- |
| NVIDIA en Windows o Linux | PyTorch 2.14.1 / CUDA 12.6 (CUDA 13.0 en RTX 50) | GPU y controlador CUDA compatibles; si falla, reintenta con Python 3.12 / PyTorch 2.7.0 / CUDA 12.8 |
| AMD en Linux | PyTorch 2.14.1 / ROCm 7.2 | Compatibilidad de tu GPU y del ROCm/controlador del sistema; el instalador indica RX 9070 XT / RDNA4 como objetivo probado, no todas las tarjetas AMD |
| AMD en Windows | CPU | Este instalador no ofrece aceleración GPU para AMD en Windows |
| macOS (Apple Silicon) | CPU, o Apple MLX opcional | `auto` usa CPU. Puedes seleccionar MPS manualmente, pero en un M4 resultó más lento y menos preciso. La instalación también prepara un entorno MLX opcional (Python 3.11); elígelo en **TTS Mode** dentro de Setup |
| macOS (Intel) | Respaldo en CPU (Python 3.12 / PyTorch 2.2.2) | El instalador usa Python 3.12 y PyTorch 2.2.2; valida tu entorno con una muestra corta |
| Otros equipos solo con CPU | CPU | Espera generación más lenta; empieza con una muestra corta |

Las versiones exactas están en [python_environment.js](python_environment.js) y la selección en tiempo de ejecución en [app/device_utils.py](app/device_utils.py). La configuración de Docker Compose incluida apunta a GPU NVIDIA y no es una receta de despliegue para AMD.

## Otras instalaciones y herramientas opcionales

### Dependencias opcionales de Voice Lab / Preparer

Para preparar conjuntos de datos desde audiolibros o ejecutar las fases nativas de Voice Lab, detén la aplicación y elige **Install Voice Tools (Optional)** en Pinokio. Este instalador independiente:

- compila `llama-cpp-python` para CUDA, HIP, Metal o CPU según corresponda;
- crea un entorno aislado `preparer_env` en todas las plataformas con sus propias restricciones de PyTorch;
- descarga, verifica y compila la versión fijada de whisper.cpp y su modelo;
- instala la diarización de hablantes solo en Linux AMD, cuya versión fijada de PyTorch cumple el requisito `torch>=2.8` de pyannote 4. No añadas pyannote directamente a `app/env`.

Las compilaciones nativas necesitan CMake, una cadena de herramientas C/C++ funcional y el SDK de CUDA o ROCm correspondiente para GPU. Esto requiere tiempo de descarga y espacio en disco. La diarización también exige un token de Hugging Face y aceptar los [términos del modelo Community-1](https://huggingface.co/pyannote/speaker-diarization-community-1). El flujo básico de audiolibros no necesita esta instalación opcional.

Tras instalar **Install Voice Tools (Optional)**, puedes usar las herramientas CLI desde la raíz del proyecto (`preparer_env/bin/python`, o `preparer_env\Scripts\python.exe` en Windows) para procesamiento por lotes (`alexandria_batch_processor.py`), revisión (`alexandria_compare.py`), diagnóstico (`python env_doctor.py --voice-tools`) y lanzadores locales de LLM (**Start LLM** en Pinokio).

### Google Colab

El cuaderno incluido instala y ejecuta la aplicación en Colab con persistencia en Google Drive y reenvío de puertos integrado, sin cuenta de ngrok:

[![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/on22s/Side-Story/blob/main/alexandria_colab.ipynb)

### Docker (GPU NVIDIA)

```bash
git clone https://github.com/on22s/Side-Story.git
cd Side-Story
docker compose up --build
```

Requiere [Docker](https://docs.docker.com/get-docker/) con [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/install-guide.html). Para una tarjeta GTX 900 o GTX 10, escribe `ALEXANDRIA_PYTORCH=2.14.1-cuda12.6` en un archivo `.env` junto a `docker-compose.yml` antes de compilar. No uses ese ajuste en una RTX 50 porque esa imagen no la admite. El contenedor se ejecuta como usuario no root `alexandria` (UID/GID 1000) con comprobación de salud y preparación inicial de caché de librosa. La interfaz web queda en `http://localhost:4200`. Los modelos TTS se descargan la primera vez y se guardan en un volumen Docker montado en `/alexandria/cache/huggingface`. Los datos de usuario persisten mediante montajes locales en `./data/`. La imagen predeterminada instala el entorno principal y no compila Voice Tools ni crea `preparer_env`.

#### Seguridad de red

Compose expone solo `127.0.0.1:4200`; el contenedor escucha en `0.0.0.0` para el reenvío de Docker. La autenticación está desactivada por defecto. Antes de exponer el puerto, abrir un túnel o usar un proxy inverso, define `ALEXANDRIA_AUTH_PASSWORD` (y opcionalmente `ALEXANDRIA_AUTH_USERNAME`, por defecto `alexandria`), y usa HTTPS fuera de una red local de confianza. Para un dominio, define `ALEXANDRIA_ALLOWED_HOSTS`; para llamadas API desde otro origen web, añade ese origen exacto en `CORS_ORIGINS`.

## Actualizaciones y tus datos

Guarda tu guion y haz copia de seguridad antes de pulsar **Update**. Conserva `app/config.json`, los JSON del proyecto activo, `app/uploads/`, `voicelines/`, los guiones guardados y tus bibliotecas de voces, conjuntos de datos y modelos. `ALEXANDRIA_DATA_DIR` permite mover los datos mutables y `ALEXANDRIA_CONFIG_PATH` indica la ruta de configuración de forma independiente.

**Reset borra el proyecto activo sin pedir confirmación.** Elimina el guion activo, asignaciones de voz, fragmentos, puntos de control de generación y revisión, señales de sonido, archivos de deshacer, líneas generadas, todas las exportaciones terminadas (MP3, M4B, ZIP de Audacity, mezclas, archivos de lectura sincronizada y `chapter_exports/`) y el archivo de configuración. Conserva guiones guardados, archivos subidos, bibliotecas de voces, conjuntos de datos y modelos, lista de pronunciación e historial de tomas. Si una operación de cambio o guardado de libro se interrumpe y el libro no abre, consulta `docs/guides/BOOK_SWITCH_RECOVERY_ES.md`.

## Solución de problemas

- **Falla la generación de guion:** comprueba que el servidor LLM esté activo, accesible y con el nombre de modelo exacto. Si el modelo devuelve razonamiento en lugar del JSON pedido, ajusta las opciones de modo sin razonamiento de tu proveedor.
- **Descarga de modelos lenta o interrumpida:** los modelos TTS se descargan desde Hugging Face la primera vez. Si tu red tiene restricciones, puedes configurar `HF_ENDPOINT` o definir `HF_TOKEN` si alcanzas límites de tasa. Las descargas se reanudan al reiniciar.
- **Falla TTS o falta memoria VRAM:** revisa la terminal de Pinokio, reduce **Parallel Workers** o **Max Items/Batch**, deja **Compile Codec** desactivado y cierra otras aplicaciones que usen la GPU.
- **Archivos MP3 dañados o de 428 bytes:** asegúrate de que FFmpeg incluya `libmp3lame` (`ffmpeg -encoders 2>/dev/null | grep mp3`).
- **Calidad de audio o texto con caracteres corruptos:** usa referencias limpias de 3 a 30 segundos con transcripción exacta, y asegúrate de que los archivos de texto de entrada estén en UTF-8.

Para la referencia detallada de API, estructura de archivos y comandos manuales de Python 3.14 en Windows, consulta el [README en inglés](README.md) y la [guía en la wiki](https://github.com/on22s/Side-Story/wiki).

## Reconocimientos

Side Story se apoya en el trabajo de la comunidad original de Alexandria Audiobook y de quienes han contribuido con ideas, pruebas y mejoras:

- [Finrandojin](https://github.com/Finrandojin/alexandria-audiobook) por la aplicación original Alexandria Audiobook y los [preajustes de voz](https://huggingface.co/Finrandojin/Alexandria).
- [Ayush Naphade](https://github.com/aayushnaphade) por la generación de personas, alias de hablantes y revisión contextual ([PR #42](https://github.com/Finrandojin/alexandria-audiobook/pull/42)).
- [Michii / on22s](https://github.com/on22s) por las mejoras de rendimiento, seguridad, panel de salud y preparador de datos llevadas a Side Story.
- [Alchemist-Production](https://github.com/Alchemist-Production), [PierrunoYT](https://github.com/PierrunoYT), [Robertoge65](https://github.com/Robertoge65), [kishore-1404](https://github.com/kishore-1404), [MNeMoNiCuZ](https://github.com/MNeMoNiCuZ), [REFLEXGAMING007](https://github.com/REFLEXGAMING007) y los mantenedores de forks e investigaciones citados en [README.md](README.md) y [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

### Modelos y herramientas

- El equipo **Alibaba Qwen** por [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS).
- [PyTorch](https://pytorch.org/), [Hugging Face Transformers](https://github.com/huggingface/transformers), [PEFT](https://github.com/huggingface/peft) y [SpeechBrain](https://github.com/speechbrain/speechbrain).
- [FastAPI](https://github.com/fastapi/fastapi), [pydub](https://github.com/jiaaro/pydub), [SoundFile](https://github.com/bastibe/python-soundfile), [librosa](https://github.com/librosa/librosa), [FFmpeg](https://ffmpeg.org/) y [Gradio](https://github.com/gradio-app/gradio) para el cliente TTS externo.
- [selectolax](https://github.com/rushter/selectolax) (MIT) con [Lexbor](https://github.com/lexbor/lexbor) integrado (Apache License 2.0) para el análisis HTML5 de capítulos EPUB.
- [Bootstrap](https://github.com/twbs/bootstrap), [Font Awesome](https://github.com/FortAwesome/Font-Awesome), [Marked](https://github.com/markedjs/marked), [DOMPurify](https://github.com/cure53/DOMPurify) y [Pixel Grove](https://github.com/goemon-labs/pixel-grove) de goemon-labs (CC0 1.0) para los recursos de interfaz incluidos en [app/static/vendor](app/static/vendor).
- [Pinokio](https://pinokio.computer/) y las herramientas opcionales [llama.cpp](https://github.com/ggml-org/llama.cpp), [llama-cpp-python](https://github.com/abetlen/llama-cpp-python), [OpenAI Whisper](https://github.com/openai/whisper), [whisper.cpp](https://github.com/ggml-org/whisper.cpp), [Silero VAD](https://github.com/snakers4/silero-vad) y [pyannote.audio](https://github.com/pyannote/pyannote-audio).

## Licencia

[MIT](LICENSE). Los pesos de modelos, conjuntos de datos y servicios externos tienen sus propias licencias. Consulta [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) para los avisos de los recursos incluidos.

- [qwen_tts](https://github.com/QwenLM/Qwen3-TTS): Apache License 2.0, Copyright Alibaba Qwen Team.
