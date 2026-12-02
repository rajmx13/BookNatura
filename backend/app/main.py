import os
import subprocess
import threading
import time
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from database.connection import engine, Base
from backend.app.api.routers import products, catalogs, categories, brands, crawler, statistics, export

# Create tables on startup if not already created
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Catalogador Inteligente de Produtos",
    description="API RESTful para coleta, gerenciamento histórico, normalização e exportação de catálogos.",
    version="2.1.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static storage for product images with robust path resolution
def get_storage_dir():
    storage_env = os.getenv("STORAGE_PATH")
    if storage_env:
        os.makedirs(storage_env, exist_ok=True)
        return os.path.abspath(storage_env)
    
    data_dir = os.getenv("CATALOGADOR_DATA_DIR")
    if data_dir:
        candidate = os.path.abspath(os.path.join(data_dir, "storage"))
        os.makedirs(candidate, exist_ok=True)
        return candidate

    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
    root_storage = os.path.join(root_dir, "storage")
    os.makedirs(root_storage, exist_ok=True)
    return root_storage

storage_dir = get_storage_dir()
os.makedirs(os.path.join(storage_dir, "products"), exist_ok=True)
os.makedirs(os.path.join(storage_dir, "catalogs"), exist_ok=True)
app.mount("/storage", StaticFiles(directory=storage_dir), name="storage")


# Include Routers
app.include_router(products.router)
app.include_router(catalogs.router)
app.include_router(categories.router)
app.include_router(brands.router)
app.include_router(crawler.router)
app.include_router(statistics.router)
app.include_router(export.router)


@app.on_event("startup")
async def startup_event():
    from backend.app.core.scheduler import scheduler
    await scheduler.start()


@app.on_event("shutdown")
async def shutdown_event():
    from backend.app.core.scheduler import scheduler
    await scheduler.stop()


FRONTEND_DIST_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../frontend/dist"))
FRONTEND_INDEX_FILE = os.path.join(FRONTEND_DIST_DIR, "index.html")
FRONTEND_ASSETS_DIR = os.path.join(FRONTEND_DIST_DIR, "assets")

if os.path.isdir(FRONTEND_ASSETS_DIR):
    app.mount("/assets", StaticFiles(directory=FRONTEND_ASSETS_DIR), name="frontend-assets")


@app.get("/")
def root():
    if os.path.isfile(FRONTEND_INDEX_FILE):
        return FileResponse(FRONTEND_INDEX_FILE)
    return {
        "app": "Catalogador Inteligente",
        "version": "2.1.0",
        "status": "online",
        "documentation": "/docs"
    }


@app.post("/api/system/shutdown")
def shutdown_system():
    if os.getenv("WEB_MODE", "").lower() in ("1", "true", "yes"):
        raise HTTPException(status_code=403, detail="Shutdown desabilitado em modo web")

    def execute_shutdown():
        # Aguarda 1 segundo para garantir que a resposta HTTP chegue ao cliente
        time.sleep(1.0)
        
        # Mata o Node (Frontend)
        subprocess.run('taskkill /F /IM node.exe /T', shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        
        # Mata a si mesmo imediatamente (Backend)
        os._exit(0)

    threading.Thread(target=execute_shutdown, daemon=True).start()
    return {"status": "ok", "message": "Encerrando servidores e terminais..."}


@app.get("/{full_path:path}")
def serve_frontend_spa(full_path: str):
    if full_path.startswith("api/") or full_path == "api" or full_path.startswith("storage/"):
        raise HTTPException(status_code=404, detail="Not found")

    if os.path.isfile(FRONTEND_INDEX_FILE):
        candidate = os.path.abspath(os.path.join(FRONTEND_DIST_DIR, full_path))
        if os.path.commonpath([FRONTEND_DIST_DIR, candidate]) == FRONTEND_DIST_DIR and os.path.isfile(candidate):
            return FileResponse(candidate)
        return FileResponse(FRONTEND_INDEX_FILE)

    raise HTTPException(status_code=404, detail="Not found")


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    host = os.getenv("HOST", "127.0.0.1")
    uvicorn.run("backend.app.main:app", host=host, port=port, reload=True)
