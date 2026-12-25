# Python 3.12. The default runs every card from the Titan V to the RTX 50, also with
# an older driver. No image of PyTorch 2.14.1 does: CUDA 12.6 has no RTX 50, and 13.0
# has no Titan V and needs driver 580. PyTorch 2.11 and 2.12 refuse the setuptools of
# requirements.txt. A GTX 900 or GTX 10 needs 2.14.1-cuda12.6 (see README.md).
ARG ALEXANDRIA_PYTORCH=2.10.0-cuda12.8
FROM pytorch/pytorch:${ALEXANDRIA_PYTORCH}-cudnn9-runtime

WORKDIR /alexandria

# Audio processing and the shared GPU safety wrappers (flock/setsid/timeout).
# soundfile wheels bundle libsndfile.
RUN apt-get update && \
    apt-get install -y --no-install-recommends ffmpeg util-linux coreutils && \
    rm -rf /var/lib/apt/lists/*

# Create a dedicated non-root user (UID/GID 1000 to match common Linux host
# bind-mount ownership; Ubuntu 24.04 ships a default account at 1000).
RUN existing_user="$(getent passwd 1000 | cut -d: -f1)" && \
    if [ -n "$existing_user" ]; then userdel -r "$existing_user" 2>/dev/null || true; fi && \
    if [ -n "$(getent passwd 1000)" ]; then userdel "$(getent passwd 1000 | cut -d: -f1)"; fi && \
    existing_group="$(getent group 1000 | cut -d: -f1)" && \
    if [ -n "$existing_group" ]; then groupdel "$existing_group"; fi && \
    groupadd --gid 1000 alexandria && \
    useradd --uid 1000 --gid 1000 --create-home --home-dir /var/lib/alexandria --shell /usr/sbin/nologin alexandria

# Preserve the image's CUDA torch stack during transitive dependency installs.
# The image uses Ubuntu's Python, so pip requires PIP_BREAK_SYSTEM_PACKAGES=1.
# requirements.txt has what qwen-tts needs; without --no-deps it pulls gradio
# and downgrades Pillow below 13.
ENV PIP_BREAK_SYSTEM_PACKAGES=1
COPY app/requirements.txt app/constraints-fastapi.txt /alexandria/app/
RUN python -c "import importlib.metadata as m, pathlib; names={'torch','torchvision','torchaudio','triton'}; pathlib.Path('/tmp/torch-constraints.txt').write_text('\n'.join(f'{d.metadata[\"Name\"]}=={d.version}' for d in m.distributions() if d.metadata['Name'].lower() in names)+'\n')" && \
    pip install --no-cache-dir -c /tmp/torch-constraints.txt -r app/requirements.txt && \
    pip install --no-cache-dir -c /tmp/torch-constraints.txt --no-deps qwen-tts==0.1.1

# Runtime application code. Optional native Voice Tools are not built here.
COPY app/ /alexandria/app/
COPY default_prompts*.txt review_prompts.txt persona_prompts.txt pronunciation.json /alexandria/
COPY *.py /alexandria/
COPY gpu_job.sh gpu_pause.sh run_with_restart.sh /alexandria/
COPY run_chains/lib/ /alexandria/run_chains/lib/
COPY tools/voice_lab/ /alexandria/tools/voice_lab/
COPY tools/backfill_adapter_digests.py tools/prepare_librosa_cache.py /alexandria/tools/
COPY builtin_lora/ /alexandria/builtin_lora/
COPY LICENSE THIRD_PARTY_NOTICES.md icon.png /alexandria/

# Create writable runtime data, config, and cache directories for the non-root
# user while keeping older code/integrations and Compose host directories working.
# Application code under /alexandria/app stays root-owned and read-only.
RUN mkdir -p /alexandria/runtime/uploads \
    /alexandria/runtime/scripts \
    /alexandria/runtime/designed_voices \
    /alexandria/runtime/clone_voices \
    /alexandria/runtime/lora_models \
    /alexandria/runtime/lora_datasets \
    /alexandria/runtime/dataset_builder \
    /alexandria/runtime/preparer_output \
    /alexandria/runtime/voicelines \
    /alexandria/runtime/reports \
    /alexandria/runtime/logs/api \
    /alexandria/runtime/run_history \
    /alexandria/runtime/evaluation_reviews \
    /alexandria/config \
    /alexandria/cache/huggingface \
    /alexandria/cache/numba \
    /alexandria/cache/torch && \
    for dir in scripts designed_voices clone_voices lora_models lora_datasets dataset_builder voicelines; do \
        rm -rf "/alexandria/$dir" && \
        ln -s "/alexandria/runtime/$dir" "/alexandria/$dir" || exit 1; \
    done && \
    rm -rf /alexandria/app/uploads && \
    ln -s /alexandria/runtime/uploads /alexandria/app/uploads && \
    chown -R alexandria:alexandria /alexandria/runtime /alexandria/config /alexandria/cache /alexandria/builtin_lora

# Docker needs a non-loopback container bind; Compose publishes only to the
# host loopback. Enable authentication before publishing to another network.
ENV ALEXANDRIA_HOST=0.0.0.0
ENV ALEXANDRIA_DATA_DIR=/alexandria/runtime
ENV ALEXANDRIA_CONFIG_PATH=/alexandria/config/config.json
ENV HF_HOME=/alexandria/cache/huggingface
ENV NUMBA_CACHE_DIR=/alexandria/cache/numba
ENV TORCH_HOME=/alexandria/cache/torch
EXPOSE 4200

# The app runs as alexandria, but the container starts as root. Docker makes the
# host folders of docker-compose.yml as root if they are missing, and older images
# ran as root and wrote books, settings and models as root. alexandria could write
# to neither. So give the mounted folders to alexandria first (a link is not
# followed), then drop root and run CMD. This is not a script file, because a
# checkout on Windows can give one CRLF line ends, and sh cannot run that.
ENTRYPOINT ["sh", "-c", "if [ \"$(id -u)\" = 0 ]; then find /alexandria/runtime /alexandria/config /alexandria/cache ! -user alexandria -exec chown -h alexandria:alexandria {} + || echo 'Some data folders could not be given to the user alexandria (UID 1000).' >&2; export HOME=/var/lib/alexandria; exec setpriv --reuid=alexandria --regid=alexandria --init-groups \"$@\"; fi; exec \"$@\"", "entrypoint"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=120s --retries=3 \
    CMD ["python", "-c", "import base64, os, sys, urllib.request; port = os.environ.get('ALEXANDRIA_PORT') or '4200'; req = urllib.request.Request(f'http://127.0.0.1:{port}/api/status/version'); pw = os.environ.get('ALEXANDRIA_AUTH_PASSWORD', ''); req.add_header('Authorization', 'Basic ' + base64.b64encode((os.environ.get('ALEXANDRIA_AUTH_USERNAME', 'alexandria') + ':' + pw).encode('utf-8')).decode('ascii')) if pw else None; opener = urllib.request.build_opener(urllib.request.ProxyHandler({})); resp = opener.open(req, timeout=4); code = resp.status; resp.close(); sys.exit(0 if code == 200 else 1)"]

# Prepare librosa's numba cache in one process before the app starts.
# Run at container startup rather than during `docker build`, because numba's
# .nbc cache files are CPU-specific. Forward SIGTERM/SIGINT during preparation
# (sending SIGTERM on SIGINT too, since POSIX `&` ignores SIGINT), ignore
# preparation failures, and `exec` the app so Python stays PID 1.
CMD ["sh", "-c", "p=; trap '[ -n \"$p\" ] && kill -TERM \"$p\" 2>/dev/null; [ -n \"$p\" ] && wait \"$p\" 2>/dev/null; exit 143' TERM; trap '[ -n \"$p\" ] && kill -TERM \"$p\" 2>/dev/null; [ -n \"$p\" ] && wait \"$p\" 2>/dev/null; exit 130' INT; python tools/prepare_librosa_cache.py & p=$!; wait \"$p\" || true; trap - TERM INT; exec python app/app.py"]
