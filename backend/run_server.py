import sys
import os
import multiprocessing

# Necessary for PyInstaller packaged apps on Windows
multiprocessing.freeze_support()

# Ensure base directory is in sys.path
current_dir = os.path.dirname(os.path.abspath(__file__))
root_dir = os.path.abspath(os.path.join(current_dir, ".."))
if root_dir not in sys.path:
    sys.path.insert(0, root_dir)

# Custom data directory handling for Electron / Production
data_dir = os.getenv("CATALOGADOR_DATA_DIR")
if data_dir:
    os.makedirs(data_dir, exist_ok=True)
    db_path = os.path.abspath(os.path.join(data_dir, "catalogador.db"))
    # Format for SQLAlchemy sqlite URI
    os.environ["DATABASE_URL"] = f"sqlite:///{db_path}"
    storage_path = os.path.abspath(os.path.join(data_dir, "storage"))
    os.environ["STORAGE_PATH"] = storage_path
    os.makedirs(storage_path, exist_ok=True)

import uvicorn
from backend.app.main import app
from scripts.init_db import init_database

# Initialize SQLite database schema if not present
try:
    init_database()
except Exception as e:
    print(f"[Warning] init_database check: {e}")

if __name__ == "__main__":
    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", 8000))
    print(f"[*] Servidor Backend iniciado em http://{host}:{port}")
    uvicorn.run(app, host=host, port=port, log_level="info")
