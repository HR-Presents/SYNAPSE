"""SYNAPSE unified desktop runtime by HR-Presents."""

import ctypes
import json
import logging
import os
import socket
import sqlite3
import sys
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

ROOT = Path(
    getattr(sys, "_MEIPASS", Path(__file__).resolve().parents[1])
)

DATA = (
    Path(os.environ["LOCALAPPDATA"])
    / "HR-Presents"
    / "SYNAPSE"
)

PORT = 18765
URL = f"http://127.0.0.1:{PORT}"
OLLAMA = "http://127.0.0.1:11434"


def notify(message, error=False):
    ctypes.windll.user32.MessageBoxW(
        None,
        str(message),
        "SYNAPSE",
        0x10 if error else 0x40,
    )


def prepare_storage():
    for name in ("data", "logs", "settings", "backups", "webview"):
        (DATA / name).mkdir(parents=True, exist_ok=True)

    logging.basicConfig(
        filename=DATA / "logs" / "runtime.log",
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
        encoding="utf-8",
    )


def installed_models():
    try:
        opener = urllib.request.build_opener(
            urllib.request.ProxyHandler({})
        )

        with opener.open(
            OLLAMA + "/api/tags", timeout=3
        ) as response:
            payload = json.load(response)

        return {
            item["name"]
            for item in payload.get("models", [])
        }

    except (OSError, ValueError, KeyError):
        return set()


def available_ram():
    class MemoryStatus(ctypes.Structure):
        _fields_ = [
            ("length", ctypes.c_ulong),
            ("load", ctypes.c_ulong),
            ("total", ctypes.c_ulonglong),
            ("available", ctypes.c_ulonglong),
            ("page_total", ctypes.c_ulonglong),
            ("page_available", ctypes.c_ulonglong),
            ("virtual_total", ctypes.c_ulonglong),
            ("virtual_available", ctypes.c_ulonglong),
            ("extended", ctypes.c_ulonglong),
        ]

    status = MemoryStatus()
    status.length = ctypes.sizeof(status)

    if ctypes.windll.kernel32.GlobalMemoryStatusEx(
        ctypes.byref(status)
    ):
        return status.available / 1024**3

    return 0


def configure_intelligence():
    models = installed_models()
    ram = available_ram()

    model = None

    if "qwen3.5:4b" in models and ram >= 10:
        model = "qwen3.5:4b"
    elif "qwen3.5:2b" in models and ram >= 4:
        model = "qwen3.5:2b"

    os.environ["SYNAPSE_PERSONALIZED_TUTOR_ENABLED"] = (
        "true" if model else "false"
    )

    os.environ["SYNAPSE_OLLAMA_MODEL"] = (
        model or "qwen3.5:2b"
    )

    os.environ["SYNAPSE_OLLAMA_URL"] = OLLAMA
    os.environ["SYNAPSE_OLLAMA_TIMEOUT"] = "60"

    logging.info(
        "Available RAM %.2f GB; selected tutor: %s",
        ram,
        model or "curated",
    )


def prepare_database():
    target = DATA / "data" / "synapse.db"

    if not target.exists() and not getattr(sys, "frozen", False):
        source = ROOT / "backend" / "data" / "synapse.db"

        if source.is_file():
            # SQLite backup safely includes committed WAL data.
            with sqlite3.connect(
                source.as_uri() + "?mode=ro",
                uri=True,
            ) as original:
                with sqlite3.connect(target) as destination:
                    original.backup(destination)

            logging.info("Existing development database copied")

    os.environ["SYNAPSE_DATABASE_URL"] = (
        "sqlite+aiosqlite:///" + target.as_posix()
    )


def main():
    prepare_storage()

    mutex = ctypes.windll.kernel32
    mutex.CreateMutexW.restype = ctypes.c_void_p
    mutex.CloseHandle.argtypes = [ctypes.c_void_p]

    handle = mutex.CreateMutexW(
        None, False, "Local\\HRPresents-SYNAPSE"
    )

    error = mutex.GetLastError()

    if not handle:
        raise RuntimeError("Could not acquire application lock")

    if error == 183:
        mutex.CloseHandle(handle)
        webbrowser.open(URL)
        return

    server = None
    worker = None
    listener = None

    try:
        listener = socket.socket(
            socket.AF_INET, socket.SOCK_STREAM
        )

        listener.setsockopt(
            socket.SOL_SOCKET,
            socket.SO_EXCLUSIVEADDRUSE,
            1,
        )

        listener.bind(("127.0.0.1", PORT))
        listener.listen(128)

        os.chdir(DATA)

        os.environ["SYNAPSE_ENVIRONMENT"] = "production"
        os.environ["SYNAPSE_CORS_ORIGINS"] = json.dumps([URL])

        prepare_database()
        configure_intelligence()

        sys.path.insert(0, str(ROOT / "backend"))

        import uvicorn
        import pystray
        from PIL import Image, ImageDraw

        from app.main import create_app

        application = create_app(serve_frontend=True)

        config = uvicorn.Config(
            application,
            host="127.0.0.1",
            port=PORT,
            log_config=None,
            access_log=False,
            loop="asyncio",
            http="h11",
            ws="none",
            lifespan="on",
        )

        server = uvicorn.Server(config)

        worker = threading.Thread(
            target=server.run,
            kwargs={"sockets": [listener]},
            daemon=True,
        )

        worker.start()

        deadline = time.monotonic() + 30

        while not server.started:
            if not worker.is_alive():
                raise RuntimeError("Backend startup failed")

            if time.monotonic() > deadline:
                raise RuntimeError("Backend startup timed out")

            time.sleep(0.1)

        logging.info("Backend ready at %s", URL)

        def open_synapse(icon=None, item=None):
            webbrowser.open(URL)

        def stop_synapse(icon, item):
            icon.stop()

        image = Image.new("RGBA", (64, 64), (17, 24, 39, 255))
        draw = ImageDraw.Draw(image)

        nodes = [
            (32, 12),
            (13, 25),
            (51, 25),
            (19, 49),
            (45, 49),
            (32, 32),
        ]

        for x, y in nodes[:-1]:
            draw.line(
                (32, 32, x, y),
                fill=(110, 231, 183, 255),
                width=3,
            )

        for x, y in nodes:
            draw.ellipse(
                (x - 4, y - 4, x + 4, y + 4),
                fill=(110, 231, 183, 255),
            )

        tray = pystray.Icon(
            "SYNAPSE",
            image,
            "SYNAPSE | HR-Presents",
            menu=pystray.Menu(
                pystray.MenuItem(
                    "Open SYNAPSE",
                    open_synapse,
                    default=True,
                ),
                pystray.MenuItem(
                    "Exit SYNAPSE",
                    stop_synapse,
                ),
            ),
        )

        def monitor_backend():
            worker.join()
            tray.stop()

        threading.Thread(
            target=monitor_backend,
            daemon=True,
        ).start()

        webbrowser.open(URL)
        logging.info("Browser application opened")
        tray.run()

    finally:
        if server is not None:
            server.should_exit = True

        if worker is not None:
            worker.join(timeout=15)

        if listener is not None:
            listener.close()

        mutex.CloseHandle(handle)

        logging.info("SYNAPSE shutdown complete")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        logging.exception("Desktop startup failed")
        notify(
            f"SYNAPSE could not start.\n\n{error}\n\n"
            f"Diagnostic logs: {DATA / 'logs'}",
            error=True,
        )
        raise SystemExit(1)
