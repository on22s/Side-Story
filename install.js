// Lean runtime install. Native Voice Lab / Preparer builds are opt-in via
// install-voice-tools.js; if preparer_env already exists (or a previous move
// was interrupted), Update migrates it alongside app/env so both share one
// PyTorch download and stay on the same Python version.
const path = require("path")
const { get_environment_steps } = require("./python_environment.js")

const childInstallers = ["torch.js", "llama_cpp.js"].map(name => path.join(__dirname, name))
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
      method: "shell.run",
      params: {
        message: "uv cache clean"
      }
    },
    ...get_environment_steps("app", { alwaysBuildLlama: false }),
    {
      // An mlx_env built from Pinokio's default Python 3.10 can never install
      // transformers 5.x; rebuild it rather than retrying inside it.
      when: "{{platform === 'darwin' && arch === 'arm64' && exists('mlx_env') && !exists('mlx_env/bin/python3.11')}}",
      method: "fs.rm",
      params: {
        path: "mlx_env"
      }
    },
    {
      // Optional Apple MLX TTS: its own env, because mlx-audio needs its own
      // transformers version (5.21, Python >= 3.11). The models are fetched at
      // their pinned revisions so the first render does not stall on a large download.
      when: "{{platform === 'darwin' && arch === 'arm64'}}",
      method: "shell.run",
      params: {
        venv: "mlx_env",
        venv_python: "3.11",
        // One command: Pinokio runs each entry of a list, even after a failure.
        message: [
          "uv pip install -r requirements-mlx.txt",
          "python -c \"import sys; sys.path.insert(0, 'app'); from model_revisions import download_model_snapshot as s; [s('Qwen/Qwen3-TTS-12Hz-1.7B-' + f) for f in ('CustomVoice', 'Base', 'VoiceDesign')]\""
        ].join(" && ")
      }
    },
    // Migrate an existing preparer_env after app/env and mlx_env are complete.
    // Fresh installs without Voice Tools skip these steps completely.
    ...get_environment_steps("preparer", {
      when: "exists('preparer_env') || exists('.preparer_env-previous')",
      python: "{{local.python}}",
      alwaysBuildLlama: false
    }),
    {
      method: "notify",
      params: {
        html: "Installation Complete! Click 'Start' to launch. Optional Voice Lab / Preparer dependencies are available separately under 'Install Voice Tools (Optional)'."
      }
    }
  ]
}
