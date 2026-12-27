# -*- mode: python ; coding: utf-8 -*-
from pathlib import Path
import sys
from PyInstaller.utils.hooks import collect_submodules

ROOT = Path(SPECPATH).resolve().parent
sys.path.insert(0, str(ROOT / "backend"))

hiddenimports = ['aiosqlite', 'pystray._win32', 'uvicorn.logging', 'uvicorn.loops.asyncio', 'uvicorn.protocols.http.h11_impl', 'uvicorn.lifespan.on']
hiddenimports += collect_submodules('app')
hiddenimports += collect_submodules('sqlalchemy.dialects.sqlite')


a = Analysis(
    [str(ROOT / 'desktop/synapse.py')],
    pathex=[str(ROOT / 'backend')],
    binaries=[],
    datas=[(str(ROOT / 'frontend/dist'), 'frontend/dist'), (str(ROOT / 'backend/app/curriculum/lesson_bank.txt'), 'app/curriculum'), (str(ROOT / 'backend/app/curriculum/mastery_bank.txt'), 'app/curriculum'), (str(ROOT / 'backend/app/curriculum/misconception_bank.txt'), 'app/curriculum'), (str(ROOT / 'backend/app/curriculum/question_bank.txt'), 'app/curriculum')],
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=['webview', 'pythonnet', 'clr', 'orjson', 'PIL.ImageMath', 'PIL._imagingmath'],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='SYNAPSE',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)
coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='SYNAPSE',
)
