import threading
import os
import hashlib
from typing import List, Optional
from fastapi import APIRouter, Depends, BackgroundTasks, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc

from database.connection import get_db, SessionLocal
from database.models import CrawlSession, CrawlPage, CrawlError, Catalog, ProductImage
from backend.app.schemas.crawler import CrawlStatusResponse, CrawlSessionResponse, CrawlErrorResponse
from crawler.runner import CrawlerRunner
from bs4 import BeautifulSoup
import re
import requests

router = APIRouter(prefix="/api/crawler", tags=["crawler"])


@router.get("/check-new-cycle")
def check_new_cycle(db: Session = Depends(get_db)):
    """Fast probe: checks if the live website has a newer cycle than what is stored in the database."""
    latest_cat = db.query(Catalog).order_by(desc(Catalog.year), desc(Catalog.cycle)).first()
    db_cycle = latest_cat.cycle if latest_cat else "0"
    db_year = latest_cat.year if latest_cat else 2026

    # Fast fetch of page 1 only
    try:
        resp = requests.get(
            "https://brcatalogos.com.br/revista-natura/produtos",
            headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"},
            timeout=10
        )
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, "lxml")

        # Check first card cycle
        cat_el = soup.select_one('[class*="ProductSearchCard_cardCat__"]')
        cat_text = cat_el.get_text(strip=True) if cat_el else ""

        m_cycle = re.search(r'Ciclo\s*(\d+)', cat_text, re.I)
        m_year = re.search(r'/(\d{4})', cat_text)

        source_cycle = m_cycle.group(1) if m_cycle else str(db_cycle)
        source_year = int(m_year.group(1)) if m_year else db_year

        has_new = False
        try:
            if int(source_year) > int(db_year) or (int(source_year) == int(db_year) and int(source_cycle) > int(db_cycle)):
                has_new = True
        except (ValueError, TypeError):
            has_new = source_cycle != db_cycle

        return {
            "has_new_cycle": has_new,
            "source_cycle": source_cycle,
            "source_year": source_year,
            "current_db_cycle": db_cycle,
            "current_db_year": db_year,
            "message": f"Novo Ciclo {source_cycle}/{source_year} disponível na fonte!" if has_new else f"Sua base já está com o ciclo mais recente (Ciclo {db_cycle}/{db_year})."
        }
    except Exception as e:
        return {
            "has_new_cycle": False,
            "error": str(e),
            "current_db_cycle": db_cycle,
            "current_db_year": db_year,
            "message": f"Não foi possível verificar a fonte no momento: {e}"
        }

# Global crawler execution state
current_runner: Optional[CrawlerRunner] = None
crawler_thread: Optional[threading.Thread] = None


def run_crawler_task(max_pages: Optional[int] = None, resume_id: Optional[int] = None):
    global current_runner
    runner = CrawlerRunner(delay=0.3)
    current_runner = runner
    try:
        runner.run(max_pages=max_pages, resume_session_id=resume_id)
    finally:
        current_runner = None


@router.get("/status", response_model=CrawlStatusResponse)
def get_crawler_status(db: Session = Depends(get_db)):
    latest_session = db.query(CrawlSession).order_by(desc(CrawlSession.id)).first()
    is_running = current_runner is not None and not current_runner.stop_requested

    if not latest_session:
        return CrawlStatusResponse(is_running=is_running)

    progress = 0.0
    if latest_session.total_pages > 0:
        progress = round((latest_session.pages_processed / latest_session.total_pages) * 100, 1)

    return CrawlStatusResponse(
        is_running=is_running or latest_session.status == "running",
        current_session_id=latest_session.id,
        total_pages=latest_session.total_pages or 0,
        pages_processed=latest_session.pages_processed or 0,
        progress_percentage=progress,
        products_found=latest_session.products_found or 0,
        products_new=latest_session.products_new or 0,
        products_updated=latest_session.products_updated or 0,
        products_duplicated=latest_session.products_duplicated or 0,
        images_found=latest_session.images_found or 0,
        images_downloaded=latest_session.images_downloaded or 0,
        errors=latest_session.errors or 0,
        duration_seconds=latest_session.duration_seconds or 0.0
    )


@router.post("/start")
def start_crawler(background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    global current_runner, crawler_thread
    if current_runner is not None:
        raise HTTPException(status_code=400, detail="A crawl is already in progress.")

    crawler_thread = threading.Thread(target=run_crawler_task, kwargs={"max_pages": None})
    crawler_thread.daemon = True
    crawler_thread.start()
    return {"message": "Crawler started successfully for all pages."}


@router.post("/test")
def start_crawler_test(background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    global current_runner, crawler_thread
    if current_runner is not None:
        raise HTTPException(status_code=400, detail="A crawl is already in progress.")

    crawler_thread = threading.Thread(target=run_crawler_task, kwargs={"max_pages": 5})
    crawler_thread.daemon = True
    crawler_thread.start()
    return {"message": "Crawler test mode started (5 pages)."}


@router.post("/stop")
def stop_crawler():
    global current_runner
    if current_runner is None:
        return {"message": "No crawl currently running."}
    current_runner.stop_requested = True
    return {"message": "Stop signal sent to crawler."}


@router.post("/resume")
def resume_crawler(session_id: Optional[int] = None, db: Session = Depends(get_db)):
    global current_runner, crawler_thread
    if current_runner is not None:
        raise HTTPException(status_code=400, detail="A crawl is already in progress.")

    target_id = session_id
    if not target_id:
        latest = db.query(CrawlSession).filter(CrawlSession.status.in_(["paused", "failed", "running"])).order_by(desc(CrawlSession.id)).first()
        if latest:
            target_id = latest.id

    if not target_id:
        raise HTTPException(status_code=400, detail="No paused or failed session found to resume.")

    crawler_thread = threading.Thread(target=run_crawler_task, kwargs={"resume_id": target_id})
    crawler_thread.daemon = True
    crawler_thread.start()
    return {"message": f"Resuming crawl session #{target_id}."}


@router.get("/sessions", response_model=List[CrawlSessionResponse])
def get_sessions(limit: int = 10, db: Session = Depends(get_db)):
    return db.query(CrawlSession).order_by(desc(CrawlSession.id)).limit(limit).all()


@router.get("/errors", response_model=List[CrawlErrorResponse])
def get_errors(limit: int = 50, db: Session = Depends(get_db)):
    return db.query(CrawlError).order_by(desc(CrawlError.id)).limit(limit).all()


@router.post("/retry-errors")
def retry_errors(db: Session = Depends(get_db)):
    errors = db.query(CrawlError).filter(CrawlError.resolved == False).all()
    count = len(errors)
    for err in errors:
        err.resolved = True
        err.retry_count += 1
    db.commit()
    return {"message": f"Marked {count} errors for reprocessing."}


# --- Image Batch Downloader State & Endpoints ---
is_downloading_images = False
download_stats = {"total": 0, "processed": 0, "success": 0, "failed": 0}


def get_products_storage_dir() -> str:
    storage_env = os.getenv("STORAGE_PATH")
    if storage_env:
        return os.path.join(os.path.abspath(storage_env), "products")
    data_dir = os.getenv("CATALOGADOR_DATA_DIR")
    if data_dir:
        return os.path.join(os.path.abspath(data_dir), "storage", "products")
    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.."))
    return os.path.join(root_dir, "storage", "products")


def run_batch_image_download():
    global is_downloading_images, download_stats
    is_downloading_images = True
    db = SessionLocal()
    try:
        from crawler.sources.brcatalogos.natura import NaturaAdapter
        adapter = NaturaAdapter()
        storage_path = get_products_storage_dir()
        os.makedirs(storage_path, exist_ok=True)

        # Verificação: se o DB diz que baixou mas o arquivo sumiu (ex: migração), volta pra pending
        downloaded_images = db.query(ProductImage).filter(ProductImage.download_status == "downloaded").all()
        for img in downloaded_images:
            if not img.filename or not __import__('os').path.exists(__import__('os').path.join(storage_path, img.filename)):
                img.download_status = "pending"
                img.local_path = None
                img.filename = None
        db.commit()

        images = db.query(ProductImage).filter(ProductImage.download_status != "downloaded").all()
        download_stats["total"] = len(images)
        download_stats["processed"] = 0
        download_stats["success"] = 0
        download_stats["failed"] = 0

        for img in images:
            if not is_downloading_images:
                break
            try:
                source_url = img.product.source_url if img.product else None
                local_path = adapter.download_images(img.product_id, img.image_url_original, storage_path, source_url=source_url)
                if local_path:
                    filename = os.path.basename(local_path)
                    img.local_path = f"/storage/products/{filename}"
                    img.filename = filename
                    img.download_status = "downloaded"
                    download_stats["success"] += 1
                else:
                    img.download_status = "failed"
                    download_stats["failed"] += 1
            except Exception as e:
                img.download_status = "failed"
                download_stats["failed"] += 1
            download_stats["processed"] += 1
            if download_stats["processed"] % 20 == 0:
                db.commit()
        db.commit()
    finally:
        is_downloading_images = False
        db.close()


@router.post("/download-images")
def start_image_download(limit: Optional[int] = None):
    global is_downloading_images
    if is_downloading_images:
        raise HTTPException(status_code=400, detail="O download de imagens já está em execução.")

    t = threading.Thread(target=run_batch_image_download)
    t.daemon = True
    t.start()
    return {"message": "Download de imagens em lote iniciado em segundo plano."}


@router.get("/images-status")
def get_images_status(db: Session = Depends(get_db)):
    from database.models import ProductImage
    from sqlalchemy import func
    total = db.query(func.count(ProductImage.id)).scalar() or 0
    downloaded = db.query(func.count(ProductImage.id)).filter(ProductImage.download_status == "downloaded").scalar() or 0
    pending = db.query(func.count(ProductImage.id)).filter(ProductImage.download_status == "pending").scalar() or 0
    failed = db.query(func.count(ProductImage.id)).filter(ProductImage.download_status == "failed").scalar() or 0

    return {
        "total": total,
        "downloaded": downloaded,
        "pending": pending,
        "failed": failed,
        "is_downloading": is_downloading_images,
        "current_progress": download_stats
    }


# --- Scheduler Endpoints ---
@router.get("/scheduler")
def get_scheduler_status():
    from backend.app.core.scheduler import scheduler
    return {
        "enabled": scheduler.enabled,
        "auto_crawl": scheduler.auto_crawl,
        "interval_hours": scheduler.interval_hours,
        "last_check": scheduler.last_check.isoformat() if scheduler.last_check else None,
        "next_check": scheduler.next_check.isoformat() if scheduler.next_check else None,
        "last_result": scheduler.last_result
    }


@router.post("/scheduler/toggle")
def toggle_scheduler(enabled: Optional[bool] = None, auto_crawl: Optional[bool] = None):
    from backend.app.core.scheduler import scheduler
    if enabled is not None:
        scheduler.enabled = enabled
    if auto_crawl is not None:
        scheduler.auto_crawl = auto_crawl
    return {
        "message": "Configurações do agendador atualizadas com sucesso.",
        "enabled": scheduler.enabled,
        "auto_crawl": scheduler.auto_crawl
    }


@router.post("/scheduler/check-now")
async def trigger_scheduler_check():
    from backend.app.core.scheduler import scheduler
    res = await scheduler.check_now()
    return res

