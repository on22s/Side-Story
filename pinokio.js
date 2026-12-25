const fs = require('fs')
const path = require('path')
const { execFile } = require('child_process')
const { promisify } = require('util')

const runFile = promisify(execFile)
const APP_ENV_READY_TOKEN = "ALEXANDRIA_APP_ENV_OK"
const APP_ENV_PROBE = [
  "import fastapi, importlib.util, sys, uvicorn",
  "required = ('fastapi', 'uvicorn', 'starlette', 'pydantic', 'aiofiles', 'requests', 'openai', 'numpy', 'soundfile', 'pydub', 'rapidfuzz', 'h11', 'httpcore2', 'httpx2')",
  "specs = [importlib.util.find_spec(name) for name in required]",
  "if all(spec is not None and spec.loader is not None and spec.origin not in (None, 'namespace') for spec in specs):",
  `    print(${JSON.stringify(APP_ENV_READY_TOKEN)})`,
  "else:",
  "    sys.exit(1)"
].join("\n")

module.exports = {
  version: "5.0",
  title: "Alexandria",
  description: "A tool that takes a text document containing a book or a novel, ingests it with an LLM to produce an annotated script, and then uses a TTS API to generate the voice lines, finally stitching them together into an audiobook in MP3 format.",
  icon: "icon.png",
  menu: async (kernel, info) => {
    // Check running states
    let running = {
      install: info.running("install.js"),
      voiceTools: info.running("install-voice-tools.js"),
      start: info.running("start.js"),
      start_llm: info.running("start_llm.js"),
      reset: info.running("reset.js"),
      update: info.running("update.js")
    }

    // Check file existence states
    let installed = info.exists("app/env")
    const usableFile = (candidate, executable = false) => {
      if (!info.exists(candidate)) return false
      try {
        const file = path.resolve(__dirname, candidate)
        const stat = fs.statSync(file)
        if (!stat.isFile() || stat.size === 0) return false
        if (executable) fs.accessSync(file, fs.constants.X_OK)
        return true
      } catch (_) { return false }
    }

    // Handle running states first
    if (running.install) {
      return [{
        default: true,
        icon: "fa-solid fa-plug",
        text: "Installing",
        href: "install.js"
      }]
    }

    if (running.voiceTools) {
      return [{
        default: true,
        icon: "fa-solid fa-plug",
        text: "Installing Voice Tools",
        href: "install-voice-tools.js"
      }]
    }

    if (running.start) {
      let local = info.local("start.js")
      let items = []
      if (local && local.url) {
        items.push({
          default: true,
          icon: "fa-solid fa-rocket",
          text: "Open Web UI",
          href: local.url,
        })
        items.push({
          icon: "fa-solid fa-terminal",
          text: "Terminal",
          href: "start.js",
        })
      } else {
        items.push({
          default: true,
          icon: "fa-solid fa-terminal",
          text: "Starting",
          href: "start.js",
        })
      }
      if (running.start_llm) {
        items.push({
          icon: "fa-solid fa-brain",
          text: "LLM Server",
          href: "start_llm.js",
        })
      }
      return items
    }

    if (running.start_llm && !running.start) {
      return [{
        default: true,
        icon: "fa-solid fa-brain",
        text: "LLM Server",
        href: "start_llm.js",
      }, {
        icon: "fa-solid fa-power-off",
        text: "Start App",
        href: "start.js",
      }]
    }

    if (running.reset) {
      return [{
        default: true,
        icon: "fa-solid fa-rotate-left",
        text: "Resetting",
        href: "reset.js"
      }]
    }

    if (running.update) {
      return [{
        default: true,
        icon: "fa-solid fa-arrows-rotate",
        text: "Updating",
        href: "update.js"
      }]
    }

    // STATE: NOT_INSTALLED - auto-run install
    if (!installed) {
      return [{
        default: true,
        icon: "fa-solid fa-plug",
        text: "Install",
        href: "install.js"
      }]
    }

    // STATE: INSTALLED
    // An update that stops while it builds a new environment leaves app/env as it was.
    // After any interrupted install, keep Start default only when app/env can still start the app.
    const canStartApp = async () => {
      if (!usableFile("app/app.py")) {
        return false
      }
      const envPython = process.platform === "win32" ? "app/env/Scripts/python.exe" : "app/env/bin/python"
      if (!usableFile(envPython, true)) {
        return false
      }
      try {
        const { stdout } = await runFile(
          path.resolve(__dirname, envPython),
          ["-I", "-B", "-c", APP_ENV_PROBE],
          { cwd: path.resolve(__dirname, "app"), timeout: 10000, killSignal: "SIGKILL", maxBuffer: 1024 * 1024, windowsHide: true }
        )
        return (stdout || "").split(/\r?\n/).some(line => line.trim() === APP_ENV_READY_TOKEN)
      } catch (error) {
        // A slow disk is not a broken environment: a stopped probe proves nothing, so keep Start.
        return error.killed === true
      }
    }
    const moving = info.exists("app/.env-next")
    const preparing = info.exists(".preparer_env-next")
    const ready = await canStartApp()
    const start = {
      default: ready,
      icon: "fa-solid fa-power-off",
      text: "Start",
      href: "start.js"
    }
    const items = []
    if (ready) {
      items.push(start)
      if (moving) {
        items.push({
          icon: "fa-solid fa-triangle-exclamation",
          text: "Finish the Python update",
          href: "install.js"
        })
      } else if (preparing) {
        items.push({
          icon: "fa-solid fa-triangle-exclamation",
          text: "Finish installing the Preparer",
          href: (info.exists("preparer_env") || info.exists(".preparer_env-previous")) ? "install.js" : "install-voice-tools.js"
        })
      }
    } else {
      items.push({
        default: true,
        icon: "fa-solid fa-triangle-exclamation",
        text: moving ? "Finish the Python update" : "Finish installation",
        href: "install.js"
      }, start)
    }
    return [...items, {
      icon: "fa-solid fa-brain",
      text: "Start LLM: Gemma 4 (Voice Tools)",
      href: "start_llm.js",
      params: { model: "Gemma-4-E4B-Uncensored-HauhauCS-Aggressive-Q8_K_P.gguf" }
    }, {
      icon: "fa-solid fa-brain",
      text: "Start LLM: Qwen 2.5 14B (Voice Tools)",
      href: "start_llm.js",
      params: { model: "Qwen2.5-14B-Instruct-Q6_K.gguf" }
    }, {
      icon: "fa-solid fa-folder-open",
      text: "Open Voicelines",
      href: "voicelines"
    }, {
      icon: "fa-solid fa-arrows-rotate",
      text: "Update",
      href: "update.js"
    }, {
      icon: "fa-solid fa-plug",
      text: "Reinstall",
      href: "install.js"
    }, {
      icon: "fa-solid fa-microphone",
      text: "Install Voice Tools (Optional)",
      href: "install-voice-tools.js"
    }, {
      icon: "fa-solid fa-rotate-left",
      text: "Reset",
      href: "reset.js"
    }]
  }
}
