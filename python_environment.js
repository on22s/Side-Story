const path = require("path")
const fs = require("fs")
const { execFile } = require("child_process")
const { promisify } = require("util")
const runFile = promisify(execFile)

// torchvision and torchaudio must belong to the version of torch. A mismatch
// installs without an error, and then the packages do not load.
const get_torch = (index, torch, torchvision, torchaudio, options = "") =>
  `uv pip install torch==${torch} torchvision==${torchvision} torchaudio==${torchaudio} ` +
  `--index-url https://download.pytorch.org/whl/${index} --force-reinstall${options}`
const get_cpu_torch = (...versions) => get_torch("cpu", ...versions, " --no-deps")
// The app needs no torchvision on an AMD card, and triton is a package of its own.
const get_rocm_torch = (index, torch, torchaudio, triton) =>
  `uv pip install torch==${torch} torchaudio==${torchaudio} ` +
  `--index-url https://download.pytorch.org/whl/${index} --force-reinstall --no-deps && ` +
  `uv pip install triton-rocm==${triton} --index-url https://download.pytorch.org/whl/${index}`

// The one table for the installer. The first row that fits the computer counts.
// - python, torch: what a new environment gets.
// - older: the PyTorch for an environment with another Python. It comes with
//   OLDER_PYTHON if the first choice does not work: in a new installation, and
//   in one with an unsupported Python (app/python_support.py has the same number).
// - gpu: PyTorch must find a GPU.
// - gigabytes: the download of an update that moves to the new environments.
// It is in this file because Pinokio reloads a file only if that file changed.
const OLDER_PYTHON = "3.12"
const computers = [{
  name: "Linux with an AMD card",
  gpu: true,
  fits: ({ platform, gpu }) => platform === "linux" && gpu === "amd",
  python: "3.14",
  // Tested on an RX 9070 XT (gfx1201) with Python 3.14, 2026-12-22:
  // speech, voice training, llama_cpp and whisper.cpp work.
  torch: get_rocm_torch("rocm7.2", "2.14.1", "2.11.0", "3.8.0"),
  // Measured on the same card, 2026-07-14: speech was 18 to 21% faster than
  // with PyTorch 2.7.0 and ROCm 6.3.
  older: get_rocm_torch("rocm7.0", "2.10.0", "2.10.0", "3.6.0"),
  // With preparer_env, which gets the same PyTorch from uv's cache.
  gigabytes: 8
}, {
  // CUDA 12.6 has no support for these cards, and CUDA 13 only for the GTX 16 and later.
  name: "NVIDIA RTX 50 card",
  gpu: true,
  fits: ({ gpu, gpu_target }) => gpu === "nvidia" && gpu_target === "sm_120",
  python: "3.14",
  torch: get_torch("cu130", "2.14.1", "0.29.1", "2.11.0"),
  older: get_torch("cu128", "2.7.0", "0.22.0", "2.7.0"),
  gigabytes: 5
}, {
  // From the GTX 900 to the RTX 40.
  name: "NVIDIA card",
  gpu: true,
  fits: ({ gpu }) => gpu === "nvidia",
  python: "3.14",
  torch: get_torch("cu126", "2.14.1", "0.29.1", "2.11.0"),
  older: get_torch("cu128", "2.7.0", "0.22.0", "2.7.0"),
  gigabytes: 5
}, {
  // PyTorch for Intel Macs ends at 2.2.2 and Python 3.12.
  name: "Mac with an Intel chip",
  fits: ({ platform, arch }) => platform === "darwin" && arch !== "arm64",
  python: "3.12",
  torch: get_cpu_torch("2.2.2", "0.17.2", "2.2.2"),
  older: get_cpu_torch("2.2.2", "0.17.2", "2.2.2"),
  gigabytes: 1
}, {
  // Also Windows with an AMD card: the app has no GPU support there.
  name: "any other computer",
  fits: () => true,
  python: "3.14",
  torch: get_cpu_torch("2.14.1", "0.29.1", "2.11.0"),
  older: get_cpu_torch("2.7.0", "0.22.0", "2.7.0"),
  gigabytes: 1
}]
const get_computer = kernel => computers.find(computer => computer.fits(kernel))
// A test version, such as "3.14 candidate", is older than 3.14.
const get_minor = version => parseInt(version.split(".")[1])
const is_older = (version, other) => version !== other && get_minor(version) <= get_minor(other)
const is_linux_amd = kernel => Boolean(kernel && kernel.platform === "linux" && kernel.gpu === "amd")
const to_bool = value => value === true || value === "true"

// Windows also takes this form of a path.
const get_relative = (from, folder) => path.relative(from, folder).split(path.sep).join("/")
// install.js and install-voice-tools.js run package steps in the app folder,
// and the user sees paths relative to the repository root.
const app = path.join(__dirname, "app")
const get_venv = folder => get_relative(app, folder)
const get_name = folder => get_relative(__dirname, folder)

const WAIT_DAYS = 30
const get_wait_days = ({ wait }) => fs.existsSync(wait)
  ? Math.max(0, Math.ceil(WAIT_DAYS - (Date.now() - fs.statSync(wait).mtimeMs) / 86400000)) : 0
// The Python that failed, and the time. Without this text, or with another time, a
// user made or touched the file, and wants to keep the old Python.
const get_failed = ({ wait }) => {
  try {
    const [python, time] = fs.readFileSync(wait, "utf8").split(" ")
    return Math.abs(fs.statSync(wait).mtimeMs - time) < 5000 ? python : ""
  } catch (_) {
    return ""
  }
}
// The newer set failed, and the older one did not get to its end: a Stop, or a download that broke.
const is_older_left = (place, version) => get_wait_days(place) > 0 && is_older(version, OLDER_PYTHON) &&
  !["", OLDER_PYTHON].includes(get_failed(place))
// A new environment needs a little more room than the one that it replaces.
const get_needed = ({ size }) => size * 1.2
const get_environment = (folder, name, rest) => ({
  folder,
  live: path.join(folder, name),
  next: path.join(folder, `.${name}-next`),
  previous: path.join(folder, `.${name}-previous`),
  // Written when a complete new environment cannot use the GPU or llama_cpp. The
  // same download would fail again, so the next updates wait before they retry.
  // A user can also make this file.
  wait: path.join(folder, `.${name}-wait`),
  ...rest
})
// The app and the Preparer have an environment each, because pyannote.audio must
// not replace a package of the app. Side-Story creates preparer_env on every
// platform when Install Voice Tools (Optional) is run, and adds pyannote.audio
// only on Linux with an AMD card.
// - user: who uses it. The check starts "program" and waits for the text "ready".
// - packages: the main ones that must load (pyannote.audio added on Linux AMD).
// - renewed: what the same update renews as well, and needs disk space for.
// - needsAll: the last try must load every package. The app shows what is missing
//   better than an installation that stops, and the Preparer does not.
// - button, failed: what the user reads if there is no environment after it.
const preparer = get_environment(__dirname, "preparer_env", {
  user: "the Preparer",
  packages: ["torch", "torchaudio", "transformers", "librosa", "soundfile", "mutagen",
    "intervaltree", "ebooklib", "bs4", "selectolax.lexbor"],
  program: [__dirname, "alexandria_preparer_rocm_compatible.py", "--help"],
  ready: "usage:",
  renewed: [],
  needsAll: true,
  button: "Install Voice Tools (Optional)",
  failed: "The app works without the Preparer. ",
  gigabytes: 1
})
const environments = {
  app: get_environment(app, "env", {
    user: "the app",
    packages: ["torch", "torchaudio", "transformers", "qwen_tts", "peft",
      "fastapi", "librosa", "soundfile", "pydub", "speechbrain"],
    program: [app, "app.py"],
    ready: "Uvicorn running on",
    renewed: [preparer.live],
    button: "Install",
    failed: ""
  }),
  preparer
}
const get_packages = (place, kernel) =>
  place === preparer && is_linux_amd(kernel) ? [...place.packages, "pyannote.audio"] : place.packages
const get_checks = (place, kernel) => [...get_packages(place, kernel), place.user, "the GPU", "llama_cpp"]
const capitalize = text => text[0].toUpperCase() + text.slice(1)

// Each probe runs in the environment that it describes. Its answer is the last
// line that starts like one, because a package can print something as well.
// The new environment goes beside the old one, and app/env can be a link to
// another disk. An old uv offers a test version as Python 3.14: it is not one.
// llama_cpp is reported so Side-Story's lean install.js rebuilds llama_cpp
// during a move only when the existing environment already had it.
const environmentProbe = `
import importlib.util, json, os, shutil, sys
beside, *roots = sys.argv[1:]
size = sum(os.lstat(os.path.join(folder, name)).st_size
           for root in roots for folder, _, names in os.walk(root) for name in names)
final = "" if sys.version_info.releaselevel == "final" else " " + sys.version_info.releaselevel
print(json.dumps({"version": "%d.%d" % sys.version_info[:2] + final,
                  "torch": importlib.util.find_spec("torch") is not None,
                  "llama_cpp": importlib.util.find_spec("llama_cpp") is not None,
                  "size": size, "free": shutil.disk_usage(beside).free}))
`

// What an environment can do: which main packages load, whether its program
// starts, and whether PyTorch can calculate on the GPU (null: there is no GPU). PyTorch
// also reports a card that is too old for it, so only a calculation is a proof.
// A package can crash Python, so there is an answer after each step. llama_cpp
// is built for one processor and is the likeliest to crash: it is last.
const get_capability_probe = (place, kernel) => {
  const packages = get_packages(place, kernel)
  const { user, ready } = place
  return `
import importlib, json, os, signal, subprocess, sys, tempfile, threading
found = {}
def check(name, works):
    try:
        found[name] = works()
    except Exception as error:
        print(name, type(error).__name__, error)
        found[name] = False
    print(json.dumps({"version": "%d.%d" % sys.version_info[:2], "works": found}), flush=True)
def loads(name):
    if name == "qwen_tts" and os.path.isfile(os.path.join(sys.argv[1], "qwen_tts_compat.py")):
        # The app loads it through this file, which makes it work with transformers 5.
        sys.path.insert(0, sys.argv[1])
        try:
            compat = importlib.import_module("qwen_tts_compat")
        finally:
            sys.path.remove(sys.argv[1])
        compat.ensure_qwen_tts_compat()
    importlib.import_module(name)
    return True
def program_starts():
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as data:
        extra = {"start_new_session": True} if os.name != "nt" else {}
        server = subprocess.Popen(
            [sys.executable, *sys.argv[2:]], cwd=sys.argv[1], stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            text=True, errors="replace",
            env=dict(os.environ, ALEXANDRIA_DATA_DIR=data, ALEXANDRIA_HOST="127.0.0.1", ALEXANDRIA_PORT="0"),
            **extra)
        def stop_server():
            if os.name != "nt":
                try:
                    os.killpg(server.pid, signal.SIGKILL)
                except OSError:
                    pass
            try:
                server.kill()
            except OSError:
                pass
        def on_term(signum, frame):
            raise SystemExit(128 + signum)
        limit = threading.Timer(180, stop_server)
        prev_term = None
        lines = []
        try:
            prev_term = signal.signal(signal.SIGTERM, on_term)
            limit.start()
            for line in server.stdout:
                lines.append(line)
                if ${JSON.stringify(ready)} in line:
                    return True
        finally:
            limit.cancel()
            stop_server()
            server.wait()
            if prev_term is not None:
                signal.signal(signal.SIGTERM, prev_term)
        print("${user} does not start:", *lines[-15:])
        return False
def gpu_calculates():
    import torch
    device = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else None
    return device and (torch.ones(8, device=device) * 2).sum().item() == 16
check("Python", lambda: True)
for name in ${JSON.stringify(packages)}:
    check(name, lambda: loads(name))
check("${user}", program_starts)
check("the GPU", gpu_calculates)
check("llama_cpp", lambda: loads("llama_cpp"))
`
}

// What the new environment lost against the old one. Without an old one, all
// must work that its user needs. llama_cpp is not needed, and a computer without
// a GPU has none to lose. PyTorch also finds no GPU if the driver is too old for
// it, so a computer of a GPU row has one to lose.
const get_lost = (checks, before, after, hasGpu) => checks.filter(name => !after[name] &&
  (before ? before[name] : name !== "llama_cpp" && (hasGpu || after[name] !== null)))

const get_gigabytes = bytes => Math.ceil(bytes / 1e9)

// Windows ends a process at once and without its children. The app that the check
// started would then stay and keep the folder in use. taskkill finds them only while
// their parent runs, so it does all of it. If it fails, the check ends by itself.
const end_probe = (child, controller) => process.platform === "win32" && child?.pid
  ? execFile("taskkill", ["/pid", String(child.pid), "/T", "/F"], { windowsHide: true }, () => {})
  : controller.abort()

// Stop cannot end a method of this file. Pinokio drops the calling script's
// local object at Stop, and the next run gets another one. Side-Story calls
// this file from both install.js and install-voice-tools.js, so key by caller.
const defaultInstaller = path.join(__dirname, "install.js")
function get_caller_key(req) {
  const parentPath = req && req.parent && req.parent.path
  return parentPath ? path.resolve(parentPath) : defaultInstaller
}
function ensure_run(req, kernel) {
  const key = get_caller_key(req)
  const { local } = kernel.memory
  local[key] = local[key] || {}
  return local[key]
}
const is_over = (req, run, kernel) => Boolean(kernel) && kernel.memory?.local?.[get_caller_key(req)] !== run

// Returns null for an environment that does not run. The exit code does not
// count: a package can crash Python after the answer.
async function run_probe(folder, probe, args, ondata, req, run, kernel) {
  if (is_over(req, run, kernel)) {
    return null
  }
  const python = path.join(folder, process.platform === "win32" ? "Scripts/python.exe" : "bin/python")
  const controller = new AbortController()
  const answer = runFile(python, ["-c", probe, ...args], {
    cwd: folder, timeout: 600000, maxBuffer: 16 * 1024 * 1024, windowsHide: true, signal: controller.signal
  })
  const watcher = kernel ? setInterval(() => {
    if (is_over(req, run, kernel)) {
      clearInterval(watcher)
      end_probe(answer.child, controller)
    }
  }, 100) : null
  if (watcher && watcher.unref) {
    watcher.unref()
  }
  let result
  try {
    result = await answer.catch(error => error)
  } finally {
    if (watcher) {
      clearInterval(watcher)
    }
  }
  if (is_over(req, run, kernel)) {
    return null
  }
  const lines = (result.stdout || "").trim().split("\n")
  const answers = lines.filter(line => line.startsWith('{"version"'))
  const log = lines.filter(line => line && !answers.includes(line))
  if (ondata && log.length) {
    ondata({ raw: log.join("\r\n") + "\r\n" })
  }
  return answers.length ? JSON.parse(answers.pop()) : null
}

const get_state = ({ folder, renewed }, environment, req, run, kernel) =>
  run_probe(environment, environmentProbe, [folder, environment, ...renewed], null, req, run, kernel)
const get_current = async (place, req, run, kernel) =>
  !is_over(req, run, kernel) && fs.existsSync(place.live) ? get_state(place, place.live, req, run, kernel) : null
const get_capabilities = (place, environment, ondata, req, run, kernel) =>
  run_probe(environment, get_capability_probe(place, kernel), place.program, ondata, req, run, kernel)

async function remove_folder(folder, ondata, req, run, kernel) {
  if (is_over(req, run, kernel)) {
    return false
  }
  if (!fs.existsSync(folder)) {
    return true
  }
  const name = get_name(folder)
  ondata({ raw: `Removing ${name}...\r\n` })
  if (is_over(req, run, kernel)) {
    return false
  }
  try {
    await fs.promises.rm(folder, { recursive: true, force: true, maxRetries: 3 })
    return true
  } catch (error) {
    if (!is_over(req, run, kernel)) {
      ondata({ raw: `Could not remove ${name}: ${error.message}\r\n` })
    }
    return false
  }
}

// On Windows, a virus scanner can hold a file of a new folder for a moment.
async function rename_folder(from, to, req, run, kernel) {
  for (let attempt = 1; ; attempt++) {
    if (is_over(req, run, kernel)) {
      return false
    }
    try {
      await fs.promises.rename(from, to)
      return true
    } catch (error) {
      if (is_over(req, run, kernel)) {
        return false
      }
      if (attempt === 10) {
        throw error
      }
      await new Promise(resolve => setTimeout(resolve, 500))
    }
  }
}

// A Stop between the two renames of a swap leaves no environment, and then the app
// does not start. If there is a newer run, its select() puts the old one back.
async function put_back(live, previous, req, kernel) {
  const key = get_caller_key(req)
  for (let attempt = 1; attempt <= 10; attempt++) {
    if (kernel.memory?.local?.[key] || fs.existsSync(live) || !fs.existsSync(previous)) {
      return
    }
    try {
      return await fs.promises.rename(previous, live)
    } catch (_) {
      if (attempt < 10) {
        await new Promise(resolve => setTimeout(resolve, 500))
      }
    }
  }
}

// Writes to the log, and shows a notice that stays until the user closes it.
function show_result(text, ondata) {
  ondata({ raw: `\r\n${text}\r\n\r\n` })
  ondata({ html: text }, "notify")
}

// Gives an environment the Python of the table. The new one is built beside the
// old one, so an install that stops at any point leaves the app and the Preparer
// as they were. The caller says in "environment" which one of the two it means.
// Each method returns what the installer does next:
// - venv: the folder that it writes to, seen from the app folder.
// - python, torch: what that folder gets.
// - fallback: a failure is not the end, because there is another way.
// - again: it goes back and makes the environment again.
// - llama_cpp: true when the existing environment already had llama_cpp so
//   Side-Story's lean install.js rebuilds it into the new environment.
const get_plan = ({ python: wanted, torch, older }, venv, python, fallback, again = false, llama_cpp = false) =>
  ({ venv, python, torch: python === wanted ? torch : older, fallback: to_bool(fallback), again: to_bool(again), llama_cpp: to_bool(llama_cpp) })

// After an error or a Stop in a child script, Pinokio still counts it as running.
// script.start then skips it without an error until Pinokio starts again.
async function stop_children(kernel, req, run) {
  for (const name of ["torch.js", "llama_cpp.js"]) {
    if (run && is_over(req, run, kernel)) {
      return
    }
    await kernel.api.stop({ params: { uri: path.join(__dirname, name) } })
  }
}

class PythonEnvironment {
  async select(req, ondata, kernel) {
    const run = ensure_run(req, kernel)
    await stop_children(kernel, req, run)
    if (is_over(req, run, kernel)) {
      return
    }
    const place = environments[req.params.environment]
    const { live, next, previous, wait, user } = place
    const computer = get_computer(kernel)
    // The Preparer gets the Python that the app has now, and so the same PyTorch.
    // An update or Voice Tools install then downloads it once.
    let wanted = req.params.python
    if (!wanted && req.params.environment === "preparer") {
      const appCurrent = await get_current(environments.app, req, run, kernel)
      if (is_over(req, run, kernel)) {
        return
      }
      if (appCurrent && appCurrent.version) {
        wanted = appCurrent.version
      }
    }
    wanted = wanted || computer.python
    let current = await get_current(place, req, run, kernel)
    if (is_over(req, run, kernel)) {
      return
    }
    if (fs.existsSync(previous) && !(current && current.torch)) {
      const removed = await remove_folder(live, ondata, req, run, kernel)
      if (is_over(req, run, kernel)) {
        return
      }
      if (removed) {
        // The last install stopped between its two renames. If the app was started
        // after that, Pinokio made an empty app/env.
        await rename_folder(previous, live, req, run, kernel)
        if (is_over(req, run, kernel)) {
          return
        }
        current = await get_current(place, req, run, kernel)
        if (is_over(req, run, kernel)) {
          return
        }
      }
    }
    const hasLlamaCpp = Boolean(current && current.llama_cpp)
    // An unfinished environment can hold half a package that looks complete.
    const cleared = await remove_folder(next, ondata, req, run, kernel)
    if (is_over(req, run, kernel)) {
      return
    }
    const older = current && current.torch && wanted === computer.python && is_older_left(place, current.version)
    if (older) {
      wanted = OLDER_PYTHON
    }
    const move = get_plan(computer, get_venv(next), wanted, older || wanted === computer.python, false, hasLlamaCpp)
    if (!current) {
      if (!cleared) {
        throw new Error(`Delete the folder ${get_name(next)}, then run ${place.button} again.`)
      }
      return move
    }
    const keep = get_plan(computer, get_venv(live), current.version, false, false, hasLlamaCpp)
    // If the app has an older Python, it is the newest that the Preparer can get.
    if (current.version === wanted || wanted !== computer.python && !is_older(current.version, wanted)) {
      await remove_folder(previous, ondata, req, run, kernel)
      if (is_over(req, run, kernel)) {
        return
      }
      return keep
    }
    const stay = `${capitalize(user)} keeps Python ${current.version} and works as before. `
    // Found here, a folder that cannot go costs no download.
    const stuck = !cleared ? next : !await remove_folder(previous, ondata, req, run, kernel) && previous
    if (is_over(req, run, kernel)) {
      return
    }
    if (stuck) {
      show_result(stay + `To move to Python ${wanted}, delete the folder ${get_name(stuck)} and run Update again.`, ondata)
      return keep
    }
    const days = is_older_left(place, current.version) ? 0 : get_wait_days(place)
    if (days) {
      show_result(stay + `The last move to Python ${wanted} did not work, so the update tries again in ` +
        `${days} days. To try now, delete the file ${get_name(wait)} and run Update again.`, ondata)
      return keep
    }
    const needed = get_needed(current)
    if (current.free < needed) {
      show_result(stay + `Python ${wanted} needs ${get_gigabytes(needed)} GB of free disk space, and ` +
        `${Math.floor(current.free / 1e9)} GB are free. Free some space and run Update again.`, ondata)
      return keep
    }
    const cost = `It downloads up to ${place.gigabytes || computer.gigabytes} GB and needs ${get_gigabytes(needed)} GB of free disk space. `
    ondata({ html: `This update moves ${user} from Python ${current.version} to Python ${wanted}. ${cost}` +
      "It can take 30 minutes or more. The log can stand still for a long time while PyTorch downloads. " +
      "Your books, voices and settings stay as they are." }, "notify")
    ondata({ raw: [
      "",
      `This update moves ${user} from Python ${current.version} to Python ${wanted}.`,
      `- ${cost}${Math.floor(current.free / 1e9)} GB are free.`,
      "- It can take 30 minutes or more. This log can stand still for a long time while PyTorch downloads.",
      `- ${capitalize(user)} keeps its current environment until the new one is complete and checked.`,
      "- If the update stops early, start the app as usual, or run Update again.",
      "- Your books, voices and settings stay as they are.",
      "", ""
    ].join("\r\n") })
    return move
  }

  // Python is a download too. Without the wanted one, there is nothing to build on.
  async confirm(req, ondata, kernel) {
    const run = ensure_run(req, kernel)
    const { environment, venv, python, fallback, llama_cpp } = req.params
    const place = environments[environment]
    const plan = get_plan(get_computer(kernel), venv, python, fallback, false, llama_cpp)
    if (venv === get_venv(place.live)) {
      return plan
    }
    const made = await get_state(place, place.next, req, run, kernel)
    if (is_over(req, run, kernel)) {
      return
    }
    if (made && made.version === python) {
      return plan
    }
    return this.give_up(place, plan, `Python ${python} could not be downloaded or does not run. `,
      "Check the internet connection and the log, then run Update again.", ondata, kernel, false, req, run)
  }

  // Puts the finished environment in place of the old one.
  async activate(req, ondata, kernel) {
    const run = ensure_run(req, kernel)
    await stop_children(kernel, req, run)
    if (is_over(req, run, kernel)) {
      return
    }
    const { environment, venv, python, fallback, llama_cpp } = req.params
    const place = environments[environment]
    const { live, next, wait, user } = place
    const computer = get_computer(kernel)
    const plan = get_plan(computer, venv, python, fallback, false, llama_cpp)
    if (venv === get_venv(live)) {
      return plan
    }
    ondata({ raw: "Checking the new environment. This can take a few minutes.\r\n" })
    const old = fs.existsSync(live) ? await get_capabilities(place, live, null, req, run, kernel) : null
    if (is_over(req, run, kernel)) {
      return
    }
    const before = old && old.works.torch ? old.works : null
    const after = (await get_capabilities(place, next, ondata, req, run, kernel) || { works: {} }).works
    if (is_over(req, run, kernel)) {
      // The app may run again, or the next installation removes the folder that was checked.
      return
    }
    // The packages are installed only if PyTorch is there.
    const complete = after.torch
    const lost = complete ? get_lost(get_checks(place, kernel), before, after, computer.gpu) : []
    let problem = complete ? "" : "The new environment is not complete. A download that stopped is the usual cause. "
    if (lost.length) {
      problem = `The new environment could not use ${lost.join(", ")}. `
    }
    // If any other package is missing, a download may have stopped, and a new try can work.
    const waits = lost.length > 0 && lost.every(name => name === "the GPU" || name === "llama_cpp")
    if (complete && !before && !plan.fallback && (waits || !place.needsAll)) {
      // This was the last try, and there is nothing better to go back to.
      problem = ""
    }
    if (waits && problem) {
      fs.writeFileSync(wait, `${python} ${Date.now()}`)
    }
    if (!problem) {
      try {
        await this.replace_live(place, ondata, req, run, kernel)
      } catch (error) {
        if (is_over(req, run, kernel)) {
          return
        }
        if (!before || !fs.existsSync(live)) {
          throw error
        }
        problem = `The new environment could not take its place (${error.message}). ` +
          "Close programs that use the app folder. "
      }
      if (is_over(req, run, kernel)) {
        return
      }
    }
    if (problem) {
      return this.give_up(place, plan, problem, "Check the log, then run Update again.", ondata, kernel, waits, req, run)
    }
    if (python !== computer.python && fs.existsSync(wait)) {
      // The older set has done its part. Who goes back to the old Python now wants to stay on it.
      fs.writeFileSync(wait, "")
    }
    if (before) {
      show_result(`${capitalize(user)} now uses Python ${python}. Your books, voices and settings are the same. ` +
        `The old environment stays in ${get_name(place.previous)} until the next update.`, ondata)
    }
    return get_plan(computer, get_venv(live), python, false, false, plan.llama_cpp)
  }

  // The new environment is not good enough. Its user keeps the old one. Without
  // an old one, there is one more try with the older set. On a Mac with an Intel
  // chip that is the same set, and a stopped download can work the second time.
  // "waits" means that this computer cannot use the new set. The older one can
  // still replace a Python that is no longer supported.
  async give_up(place, plan, problem, advice, ondata, kernel, waits = false, req = null, run = ensure_run(req, kernel)) {
    if (is_over(req, run, kernel)) {
      return
    }
    const computer = get_computer(kernel)
    const cleared = await remove_folder(place.next, ondata, req, run, kernel)
    if (is_over(req, run, kernel)) {
      return
    }
    const current = await get_current(place, req, run, kernel)
    if (is_over(req, run, kernel)) {
      return
    }
    const try_older = fallback => {
      show_result(`${problem}The ${current ? "update" : "installer"} tries once more, with Python ${OLDER_PYTHON} for ${place.user}. ` +
        "This can download PyTorch again.", ondata)
      return get_plan(computer, get_venv(place.next), OLDER_PYTHON, fallback, true, plan.llama_cpp)
    }
    if (current && current.torch) {
      const needed = get_needed(current)
      const days = get_wait_days(place)
      if (waits && cleared && plan.python !== OLDER_PYTHON && is_older(current.version, OLDER_PYTHON)) {
        if (current.free >= needed) {
          return try_older(true)
        }
        advice = `Python ${OLDER_PYTHON} may work, but it needs ${get_gigabytes(needed)} GB of free disk space. Free some space and run Update again.`
      } else if (is_older_left(place, current.version)) {
        advice += ` Each update tries Python ${OLDER_PYTHON} again and can download PyTorch again. ` +
          `To keep Python ${current.version} for 30 days, create an empty file named ${get_name(place.wait)}.`
      } else if (days) {
        advice = `Check the log. The update tries again in ${days} days. To try sooner, delete the file ${get_name(place.wait)} and run Update again.`
      }
      show_result(`${capitalize(place.user)} keeps Python ${current.version} and works as before. ${problem}${advice}`, ondata)
      return get_plan(computer, get_venv(place.live), current.version, false, false, Boolean(current.llama_cpp))
    }
    if (!plan.fallback) {
      throw new Error(`${problem}${place.failed}Check the log above, then run ${place.button} again.`)
    }
    return try_older(false)
  }

  async replace_live({ live, next, previous }, ondata, req, run, kernel) {
    if (is_over(req, run, kernel)) {
      return
    }
    if (!fs.existsSync(live)) {
      // A link to a disk that is gone stops the rename.
      try {
        await fs.promises.rm(live, { force: true })
      } catch (error) {
        if (is_over(req, run, kernel)) {
          return
        }
        throw error
      }
      if (is_over(req, run, kernel)) {
        return
      }
      await rename_folder(next, live, req, run, kernel)
      return
    }
    const removed = await remove_folder(previous, ondata, req, run, kernel)
    if (is_over(req, run, kernel)) {
      return
    }
    if (!removed) {
      throw new Error(`${get_name(previous)} is in use`)
    }
    await rename_folder(live, previous, req, run, kernel)
    try {
      await rename_folder(next, live, req, run, kernel)
    } catch (error) {
      await rename_folder(previous, live, req, run, kernel)
      if (!is_over(req, run, kernel)) {
        throw error
      }
    }
    if (is_over(req, run, kernel)) {
      await put_back(live, previous, req, kernel)
    }
  }
}

// Pinokio goes on with the answer of a stopped run if another run has started
// meanwhile. The two would then write to the same folders, so there is no answer.
for (const name of ["select", "confirm", "activate"]) {
  const method = PythonEnvironment.prototype[name]
  PythonEnvironment.prototype[name] = function (req, ondata, kernel) {
    const run = ensure_run(req, kernel)
    return method.call(this, req, ondata, kernel).finally(() => is_over(req, run, kernel) && new Promise(() => {}))
  }
}

// Pin torch/torchaudio/torchvision/triton to exactly what torch.js just
// installed for this machine's GPU. Without a torch, m.version raises, and the
// commands after it do not run.
const get_pin_command = file =>
  "python -c \"import importlib.metadata as m, pathlib; m.version('torch'); wanted={'torch','torchvision','torchaudio','pytorch-triton','pytorch-triton-rocm','triton-rocm'}; rows=[f'{d.metadata[\\\"Name\\\"]}=={d.version}' for d in m.distributions() if d.metadata[\\\"Name\\\"].lower() in wanted]; pathlib.Path('" +
  file + "').write_text('\\n'.join(rows)+'\\n')\""

// An error ends the install only if errorsStop is true. Otherwise "confirm" or
// "activate" decides whether the environment is good enough.
const handle_errors = errorsStop => [
  { event: "/error:/i", break: errorsStop },
  { event: "/errno /i", break: errorsStop }
]

const install_packages_step = (get_constraints, commands, venv, errorsStop, extra = {}) => ({
  ...extra,
  method: "shell.run",
  params: {
    venv,
    path: "app",
    env: {
      UV_CONSTRAINT: get_constraints(venv),
      PIP_CONSTRAINT: get_constraints(venv)
    },
    // One command: Pinokio runs each entry of a list, even after a failure.
    message: [
      get_pin_command(get_constraints(venv)),
      ...commands,
      // librosa saves its compiled functions at their first use, and two processes
      // that do this together can leave files that crash every later voice
      // analysis. So one process does it here, before anything else uses the
      // environment. A rerun checks the files and makes broken ones again.
      // It comes before llama_cpp.js, whose build can stop this script.
      "python ../tools/prepare_librosa_cache.py"
    ].join(" && "),
    on: handle_errors(errorsStop)
  }
})

// Single source of environment install/move steps shared by install.js and
// install-voice-tools.js.
// - name: "app" or "preparer".
// - options.when: optional Pinokio expression guarding every step (e.g.
//   "exists('preparer_env') || exists('.preparer_env-previous')" in install.js).
// - options.python: optional expression passed to select (e.g. "{{local.python}}").
// - options.alwaysBuildLlama: when true (install-voice-tools.js), always run
//   llama_cpp.js; when false (install.js), run it only when moving an existing
//   environment that already had llama_cpp.
function get_environment_steps(name, options = {}) {
  const { when = null, python = null, alwaysBuildLlama = false } = options
  const isApp = name === "app"
  const venv = isApp ? "env" : "../preparer_env"
  const get_constraints = targetVenv => isApp ? "torch-constraints.txt" : `${targetVenv}/torch-constraints.txt`
  const errorsStop = isApp ? "{{!local.fallback}}" : "{{local.venv === '../preparer_env'}}"
  const only_if = (...conditions) => {
    const parts = [...(when ? [when] : []), ...conditions]
    const expr = parts.length === 1 ? parts[0] : parts.map(part => `(${part})`).join(" && ")
    return { when: `{{${expr}}}` }
  }
  const always = when ? only_if() : {}
  const make = `make-${name}-environment`
  const answerKeys = ["venv", "python", "torch", "fallback", "again", "llama_cpp"]
  const ask = (method, params) => [{
    ...always,
    uri: "python_environment.js",
    method,
    params: { environment: name, ...params }
  }, {
    ...always,
    method: "local.set",
    params: Object.fromEntries(answerKeys.map(answer => [answer, `{{input.${answer}}}`]))
  }, {
    ...only_if("local.again"),
    method: "jump",
    params: { id: make }
  }]
  const plan = {
    venv: "{{local.venv}}",
    python: "{{local.python}}",
    fallback: "{{local.fallback}}",
    llama_cpp: "{{local.llama_cpp}}"
  }

  const package_steps = (targetVenv, stopExpr, extraConditions = []) => {
    if (isApp) {
      const guard = extraConditions.length ? only_if(...extraConditions) : always
      return [install_packages_step(get_constraints, [
        // An older version of the app installed gradio, and gradio brought orjson.
        "uv pip uninstall google-genai gradio orjson",
        // A selectolax that is there and does not load stays, unless uv installs it again.
        "uv pip install --reinstall-package selectolax -r requirements.txt",
        // requirements.txt has what it needs. Without --no-deps, it brings gradio
        // back, and gradio brings an older Pillow.
        "uv pip install --no-deps qwen-tts==0.1.1"
      ], targetVenv, stopExpr, guard)]
    }
    // On Linux AMD, install both requirement files in one command so
    // pytorch-metric-learning does not replace the numpy pinned by the first.
    // On other platforms, install requirements-preparer.txt without pyannote.
    return [
      install_packages_step(
        get_constraints,
        ["uv pip install -r ../requirements-preparer.txt -r ../requirements-diarization.txt"],
        targetVenv,
        stopExpr,
        only_if(...extraConditions, "platform === 'linux' && gpu === 'amd'")
      ),
      install_packages_step(
        get_constraints,
        ["uv pip install -r ../requirements-preparer.txt"],
        targetVenv,
        stopExpr,
        only_if(...extraConditions, "!(platform === 'linux' && gpu === 'amd')")
      )
    ]
  }

  const llamaGuard = alwaysBuildLlama
    ? always
    : only_if(`local.venv !== '${venv}'`, "local.llama_cpp")

  return [
    // An environment with an older Python keeps working until its replacement
    // is complete. The steps up to "activate" write to the folder chosen here.
    ...ask("select", python ? { python } : {}),
    // The code is already the new version. The current environment gets the
    // packages for that code first, because the move can stop at any time.
    ...package_steps(venv, false, [`local.venv !== '${venv}'`, `exists('app/${venv}')`]),
    {
      // Keep the Python beside the app. uv's own folder is part of Pinokio's
      // cache, and the reset button for that cache would delete it.
      id: make,
      ...only_if("!exists('app/' + local.venv)"),
      method: "shell.run",
      params: {
        path: "app",
        // Without "only-managed", uv takes a Python of the system instead.
        env: { UV_PYTHON_INSTALL_DIR: "../.python", UV_PYTHON_PREFERENCE: "only-managed" },
        message: "uv venv --python {{local.python}} --relocatable {{local.venv}}",
        on: handle_errors(errorsStop)
      }
    },
    ...ask("confirm", plan),
    {
      // Install the platform-correct torch FIRST so transitive deps below
      // (peft, qwen-tts) see it already satisfied and don't pull a CUDA build.
      ...always,
      method: "script.start",
      params: {
        uri: "torch.js",
        params: {
          path: "app",
          venv: "{{local.venv}}",
          torch: "{{local.torch}}"
        }
      }
    },
    ...package_steps("{{local.venv}}", errorsStop),
    {
      ...llamaGuard,
      method: "script.start",
      params: {
        uri: "llama_cpp.js",
        params: { path: "app", venv: "{{local.venv}}", constraints: get_constraints("{{local.venv}}") }
      }
    },
    ...ask("activate", plan)
  ]
}

module.exports = PythonEnvironment
module.exports.get_computer = get_computer
module.exports.computers = computers
module.exports.OLDER_PYTHON = OLDER_PYTHON
module.exports.get_packages = get_packages
module.exports.get_environment_steps = get_environment_steps
