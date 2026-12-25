// Optional native dependencies for Voice Lab and the isolated Preparer.
// The base audiobook app does not need these builds or the Whisper download.
// Diarization is provisioned only for Linux AMD (pyannote.audio 4), installed
// alongside requirements-preparer.txt in one uv pip install command so pinned
// numpy is preserved.
const path = require("path")
const whisperAssets = require("./whisper_assets.json")
const { get_environment_steps } = require("./python_environment.js")

const childInstallers = ["install.js", "torch.js", "llama_cpp.js"].map(name => path.join(__dirname, name))
const encodedChildren = JSON.stringify(childInstallers).replace(/\{/g, "\\u007b").replace(/\}/g, "\\u007d")

module.exports = {
  requires: {
    bundle: "ai"
  },
  // Stop ends the shells of this script only. Without this, a download in a child
  // script goes on, and it writes to the folder of the next installation. Filter
  // to running children because Pinokio 8.4.1 also runs on.stop on normal completion.
  on: {
    stop: {
      method: "script.stop",
      params: { uri: `{{${encodedChildren}.filter(uri => kernel.running(uri))}}` }
    }
  },
  run: [
    {
      when: "{{!exists('app/env')}}",
      method: "script.start",
      params: {
        uri: "install.js"
      }
    },
    {
      // install.js failed, for example without an internet connection. The next step
      // would make an empty app/env, and the menu would then offer Start.
      when: "{{!exists('app/env')}}",
      method: "notify",
      params: {
        html: "The app could not be installed, so the voice tools were not installed. Check the log, then click Install."
      },
      next: null
    },
    {
      method: "script.start",
      params: {
        uri: "llama_cpp.js",
        params: {
          path: "app",
          venv: "env",
          constraints: "torch-constraints.txt"
        }
      }
    },
    // Build or migrate preparer_env on every platform using app/env's Python so
    // PyTorch is shared through uv's cache. On Linux AMD, requirements-diarization.txt
    // is installed in the same uv pip install command as requirements-preparer.txt.
    ...get_environment_steps("preparer", { alwaysBuildLlama: true }),
    {
      // Finish an interrupted whisper.cpp clone without re-fetching a complete
      // checkout or deleting user changes, and check whether the model needs
      // downloading before calling fs.download.
      method: "shell.run",
      params: {
        venv: "app/env",
        message: "python tools/verify_whisper_assets.py --prepare",
        on: [{ event: "/whisper_model_status: download/" }]
      }
    },
    {
      when: "{{input.event}}",
      method: "fs.download",
      params: {
        url: `https://huggingface.co/${whisperAssets.model_repo}/resolve/${whisperAssets.model_revision}/${whisperAssets.model_filename}`,
        dir: "models/whisper.cpp"
      }
    },
    {
      method: "shell.run",
      params: {
        venv: "app/env",
        message: "python tools/verify_whisper_assets.py"
      }
    },
    {
      // ld from Pinokio's conda does not find the libraries behind the system's
      // ROCm. CMake reads LDFLAGS only for a new build directory, so pass
      // -Wl,--allow-shlib-undefined explicitly on EXE/SHARED/MODULE linker flags.
      when: "{{platform === 'linux' && gpu === 'amd'}}",
      method: "shell.run",
      params: {
        path: "whisper.cpp",
        message: "cmake -S . -B build -DGGML_HIP=ON -DGGML_CUDA=OFF -DGGML_METAL=OFF -DAMDGPU_TARGETS=\"$(rocminfo | awk '/Name: *gfx/{print $2; exit}')\" -DCMAKE_EXE_LINKER_FLAGS=\"$LDFLAGS -Wl,--allow-shlib-undefined\" -DCMAKE_SHARED_LINKER_FLAGS=\"$LDFLAGS -Wl,--allow-shlib-undefined\" -DCMAKE_MODULE_LINKER_FLAGS=\"$LDFLAGS -Wl,--allow-shlib-undefined\""
      }
    },
    {
      when: "{{platform !== 'darwin' && gpu === 'nvidia'}}",
      method: "shell.run",
      params: {
        path: "whisper.cpp",
        message: "cmake -S . -B build -DGGML_HIP=OFF -DGGML_CUDA=ON -DGGML_METAL=OFF"
      }
    },
    {
      when: "{{platform === 'darwin'}}",
      method: "shell.run",
      params: {
        path: "whisper.cpp",
        message: "cmake -S . -B build -DGGML_HIP=OFF -DGGML_CUDA=OFF -DGGML_METAL=ON"
      }
    },
    {
      when: "{{!(platform === 'linux' && gpu === 'amd') && gpu !== 'nvidia' && platform !== 'darwin'}}",
      method: "shell.run",
      params: {
        path: "whisper.cpp",
        message: "cmake -S . -B build -DGGML_HIP=OFF -DGGML_CUDA=OFF -DGGML_METAL=OFF"
      }
    },
    {
      method: "shell.run",
      params: {
        path: "whisper.cpp",
        message: "cmake --build build --config Release -j 4"
      }
    },
    {
      // --allow-shlib-undefined can also let a missing symbol in our own build
      // through; LD_BIND_NOW=1 resolves every symbol at startup so a broken
      // binary fails loudly here.
      when: "{{platform === 'linux' && gpu === 'amd'}}",
      method: "shell.run",
      params: {
        path: "whisper.cpp",
        env: { LD_BIND_NOW: "1" },
        message: "./build/bin/whisper-cli --help"
      }
    },
    {
      method: "notify",
      params: {
        html: "Voice tools installed. Configure your model paths in Voice Lab / Preparer before use. Speaker diarization also requires accepting the Hugging Face model terms."
      }
    }
  ]
}
