import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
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

# Mount static storage for product images
storage_dir = os.path.abspath("./storage")
os.makedirs(storage_dir, exist_ok=True)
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


@app.get("/")
def root():
    return {
        "app": "Catalogador Inteligente",
        "version": "2.1.0",
        "status": "online",
        "documentation": "/docs"
    }


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    host = os.getenv("HOST", "127.0.0.1")
    uvicorn.run("backend.app.main:app", host=host, port=port, reload=True)
