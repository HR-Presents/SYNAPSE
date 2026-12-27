"""SYNAPSE portable local runtime."""

import argparse
import importlib.util
import json
import os
import platform
import shutil
import socket
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT / "backend"
FRONTEND = ROOT / "frontend"
OLLAMA = "http://127.0.0.1:11434"


def installed_models():
    try:
        with urllib.request.urlopen(
            OLLAMA + "/api/tags", timeout=3
        ) as response:
            data = json.load(response)
        return {
            item["name"]
            for item in data.get("models", [])
        }
    except (OSError, ValueError, KeyError):
        return set()


def memory_gb():
    try:
        if platform.system() == "Windows":
            result = subprocess.check_output(
                [
                    "powershell.exe",
                    "-NoProfile",
                    "-Command",
                    "(Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory",
                ],
                text=True,
                timeout=10,
            )
            return int(result.strip()) / 1024**3

        if platform.system() == "Darwin":
            result = subprocess.check_output(
                ["sysctl", "-n", "hw.memsize"],
                text=True,
                timeout=5,
            )
            return int(result.strip()) / 1024**3

        return (
            os.sysconf("SC_PAGE_SIZE")
            * os.sysconf("SC_PHYS_PAGES")
            / 1024**3
        )
    except (OSError, ValueError, subprocess.SubprocessError):
        return 0


def gpu_memory_mb():
    executable = shutil.which("nvidia-smi")

    if not executable:
        return 0

    try:
        output = subprocess.check_output(
            [
                executable,
                "--query-gpu=memory.total",
                "--format=csv,noheader,nounits",
            ],
            text=True,
            timeout=5,
        )
        return max(
            int(line.strip())
            for line in output.splitlines()
            if line.strip()
        )
    except (OSError, ValueError, subprocess.SubprocessError):
        return 0


def select_mode(requested, models, ram, gpu):
    standard = "qwen3.5:2b"
    performance = "qwen3.5:4b"

    if requested == "lite":
        return "lite", None

    if requested == "standard":
        if standard in models:
            return "standard", standard
        return "lite", None

    if requested == "performance":
        if performance in models:
            return "performance", performance
        return "lite", None

    if performance in models and ram >= 12 and gpu >= 6144:
        return "performance", performance

    if standard in models and ram >= 8:
        return "standard", standard

    return "lite", None


def port_available(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        try:
            sock.bind(("127.0.0.1", port))
            return True
        except OSError:
            return False


def open_when_ready(url, stop):
    for _ in range(120):
        if stop.is_set():
            return

        try:
            with urllib.request.urlopen(
                url + "/api/v1/health", timeout=2
            ) as response:
                health = json.load(response)

            if (
                health.get("status") == "healthy"
                and health.get("service") == "SYNAPSE"
            ):
                webbrowser.open(url)
                return
        except (OSError, ValueError):
            pass

        stop.wait(0.5)


def main():
    parser = argparse.ArgumentParser(
        description="SYNAPSE local application launcher"
    )

    parser.add_argument(
        "--mode",
        choices=["auto", "lite", "standard", "performance"],
        default="auto",
    )
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--no-browser", action="store_true")
    parser.add_argument("--inspect", action="store_true")

    args = parser.parse_args()

    ram = memory_gb()
    gpu = gpu_memory_mb()
    models = installed_models()

    mode, model = select_mode(args.mode, models, ram, gpu)

    print("\n===== SYNAPSE RUNTIME =====")
    print("Operating system:", platform.system())
    print("Architecture:", platform.machine())
    print("Logical CPUs:", os.cpu_count())
    print("RAM:", round(ram, 2), "GB")
    print("Detected NVIDIA VRAM:", gpu, "MB")
    print("Installed AI models:", sorted(models))
    print("Requested mode:", args.mode)
    print("Selected mode:", mode)
    print("Selected model:", model or "Curated tutor")

    if args.mode not in ("auto", "lite") and mode == "lite":
        print("[NOTICE] Requested model unavailable; using curated mode.")

    if args.inspect:
        return 0

    if not 1024 <= args.port <= 65535:
        print("[ERROR] Invalid application port.")
        return 1

    if not (FRONTEND / "dist" / "index.html").is_file():
        print("[ERROR] Production frontend is missing.")
        print("Build it before starting SYNAPSE.")
        return 1

    if importlib.util.find_spec("uvicorn") is None:
        print("[ERROR] Backend dependencies are missing.")
        print("Install the backend dependencies first.")
        return 1

    if not port_available(args.port):
        print("[ERROR] Port already in use:", args.port)
        print("Stop the existing server or select another port.")
        return 1

    os.environ["SYNAPSE_ENVIRONMENT"] = "production"
    os.environ["SYNAPSE_PERSONALIZED_TUTOR_ENABLED"] = (
        "true" if model else "false"
    )
    os.environ["SYNAPSE_OLLAMA_URL"] = OLLAMA
    os.environ["SYNAPSE_OLLAMA_MODEL"] = model or "qwen3.5:2b"
    os.environ["SYNAPSE_OLLAMA_TIMEOUT"] = "60"

    os.environ.setdefault(
        "SYNAPSE_DATABASE_URL",
        "sqlite+aiosqlite:///./data/synapse.db",
    )

    url = f"http://127.0.0.1:{args.port}"

    print("Application URL:", url)
    print("Press Ctrl+C to stop SYNAPSE.")
    print("Learner progress is preserved.")

    stop = threading.Event()

    if not args.no_browser:
        threading.Thread(
            target=open_when_ready,
            args=(url, stop),
            daemon=True,
        ).start()

    os.chdir(BACKEND)
    sys.path.insert(0, str(BACKEND))

    import uvicorn

    try:
        uvicorn.run(
            "app.production:app",
            host="127.0.0.1",
            port=args.port,
        )
    finally:
        stop.set()

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
