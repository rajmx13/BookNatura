import os
import sys
import shutil
import subprocess

def build_backend():
    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    dist_dir = os.path.join(root_dir, "dist-backend")
    build_dir = os.path.join(root_dir, "build-backend")
    entrypoint = os.path.join(root_dir, "backend", "run_server.py")
    icon_path = os.path.join(root_dir, "electron", "assets", "icon.ico")

    print("[*] Preparando compilação do Backend com PyInstaller...")
    if os.path.exists(dist_dir):
        shutil.rmtree(dist_dir, ignore_errors=True)
    if os.path.exists(build_dir):
        shutil.rmtree(build_dir, ignore_errors=True)

    pyinstaller_exe = os.path.join(root_dir, "venv", "Scripts", "pyinstaller.exe")
    if not os.path.exists(pyinstaller_exe):
        pyinstaller_exe = "pyinstaller"

    cmd = [
        pyinstaller_exe,
        "--noconfirm",
        "--onedir",
        "--name", "catalogador-api",
        "--distpath", dist_dir,
        "--workpath", build_dir,
        "--icon", icon_path,
        "--hidden-import", "uvicorn",
        "--hidden-import", "uvicorn.logging",
        "--hidden-import", "uvicorn.loops",
        "--hidden-import", "uvicorn.loops.auto",
        "--hidden-import", "uvicorn.protocols",
        "--hidden-import", "uvicorn.protocols.http",
        "--hidden-import", "uvicorn.protocols.http.auto",
        "--hidden-import", "uvicorn.protocols.websockets",
        "--hidden-import", "uvicorn.protocols.websockets.auto",
        "--hidden-import", "uvicorn.lifespan",
        "--hidden-import", "uvicorn.lifespan.on",
        "--hidden-import", "fastapi",
        "--hidden-import", "sqlalchemy",
        "--hidden-import", "sqlalchemy.dialects.sqlite",
        "--hidden-import", "pydantic",
        "--hidden-import", "lxml",
        "--hidden-import", "bs4",
        "--hidden-import", "dotenv",
        "--hidden-import", "aiofiles",
        "--hidden-import", "pandas",
        "--hidden-import", "openpyxl",
        "--collect-all", "fastapi",
        "--collect-all", "uvicorn",
        "--collect-all", "starlette",
        "--paths", root_dir,
        entrypoint
    ]

    print(f"[*] Executando comando: {' '.join(cmd[:6])} ...")
    ret = subprocess.run(cmd, cwd=root_dir)
    if ret.returncode != 0:
        print("[ERRO] Falha ao compilar o backend com PyInstaller.")
        sys.exit(ret.returncode)

    print(f"[OK] Backend compilado com sucesso em: {os.path.join(dist_dir, 'catalogador-api')}")

if __name__ == "__main__":
    build_backend()
