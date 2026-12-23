"""Windows local service supervisor. Never look up or kill processes by PID."""

import ctypes
from ctypes import wintypes
import json, msvcrt, os, socket, subprocess, sys, time, webbrowser
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)
LOCAL = ROOT / "local"
LOCAL.mkdir(exist_ok=True)
STOP = LOCAL / "stop.request"
READY = LOCAL / "launcher.ready"
LOG = LOCAL / "launcher.log"
URL = "http://127.0.0.1:8000"


def isolate():
    # All descendants inherit this Windows job. Its last handle belongs to this
    # supervisor. Existing services and the browser stay outside it.
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    kernel.CreateJobObjectW.restype = wintypes.HANDLE
    job = wintypes.HANDLE(kernel.CreateJobObjectW(None, None))
    info = ctypes.create_string_buffer(
        144 if ctypes.sizeof(ctypes.c_void_p) == 8 else 112
    )
    ctypes.c_uint32.from_buffer(info, 16).value = 0x2000
    if (
        not job
        or not kernel.SetInformationJobObject(job, 9, info, len(info))
        or not kernel.AssignProcessToJobObject(job, wintypes.HANDLE(-1))
    ):
        raise ctypes.WinError(ctypes.get_last_error())


def busy(port):
    with socket.socket() as s:
        s.settimeout(0.5)
        return s.connect_ex(("127.0.0.1", port)) == 0


def healthy(port):
    try:
        with urlopen(f"http://127.0.0.1:{port}/mukti-ready", timeout=3) as stream:
            if stream.read(100) != f"mukti-{port}".encode():
                return False
        if port == 18081:
            with urlopen("http://127.0.0.1:18082/health", timeout=3) as stream:
                return json.load(stream)["status"] == "ok"
        return True
    except (OSError, ValueError, KeyError):
        return False


def supervise():
    isolate()
    children = []
    for port, exe, script in [
        (8198, ROOT / "local/vectors/Scripts/python.exe", "embeddings.py"),
        (18081, sys.executable, "inference/server.py"),
        (8000, sys.executable, "start_ai.py"),
    ]:
        if not Path(exe).is_file():
            raise SystemExit(f"Missing environment: {exe}")
        if healthy(port):
            continue
        if busy(port) or port == 18081 and busy(18082):
            raise SystemExit(f"Port conflict near {port}. Existing process left alone.")
        proc = subprocess.Popen(
            [exe, "-X", "utf8", "-u", script],
            stdout=sys.stdout,
            stderr=sys.stderr,
            creationflags=subprocess.CREATE_NO_WINDOW,
        )
        children.append(proc)
        for _ in range(180):
            if STOP.exists():
                return
            if proc.poll() is not None:
                raise SystemExit(f"{script} exited during startup")
            if healthy(port):
                break
            time.sleep(0.5)
        else:
            raise SystemExit(f"{script} readiness timed out")
    READY.touch()
    while not STOP.exists():
        if any(p.poll() is not None for p in children):
            raise SystemExit("A managed service exited")
        time.sleep(0.5)


def lock():
    f = (LOCAL / "supervisor.lock").open("a+b")
    try:
        msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
    except OSError:
        f.close()
        return None
    return f


def main(action):
    held = lock()
    if action == "run":
        if held is None:
            return
        try:
            supervise()
        finally:
            READY.unlink(missing_ok=True)
    elif action == "stop":
        if held is None:
            STOP.touch()
            for _ in range(60):
                time.sleep(0.25)
                if lock():
                    break
            else:
                raise SystemExit("Stop pending. See local/launcher.log")
        print("Launcher stopped. Independently started services remain untouched.")
    else:
        proc = None
        if held:
            STOP.unlink(missing_ok=True)
            READY.unlink(missing_ok=True)
            held.close()
            with LOG.open("ab") as output:
                proc = subprocess.Popen(
                    [sys.executable, "-X", "utf8", "-u", __file__, "run"],
                    stdin=subprocess.DEVNULL,
                    stdout=output,
                    stderr=output,
                    creationflags=subprocess.CREATE_NO_WINDOW,
                )
        print("Checking Mukti services. Log:", LOG)
        for _ in range(600):
            if proc and proc.poll() is not None:
                break
            if READY.exists() and all(healthy(p) for p in (8198, 18081, 8000)):
                print(URL)
                if action != "test":
                    webbrowser.open(URL)
                return
            time.sleep(0.5)
        raise SystemExit(
            "Startup failed. Check environments, model files and ports. See local/launcher.log"
        )


if __name__ == "__main__":
    main(sys.argv[1])
