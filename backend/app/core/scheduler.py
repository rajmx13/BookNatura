import asyncio
import logging
from datetime import datetime, timedelta
from typing import Optional

from database.connection import SessionLocal
from database.models import Catalog, Source
from crawler.runner import CrawlerRunner
from bs4 import BeautifulSoup
import re
import requests

logger = logging.getLogger("crawler.scheduler")


class CycleScheduler:
    """Periodic background scheduler to check for new cycles and trigger automated collection."""

    def __init__(self, interval_hours: int = 12, auto_crawl: bool = True):
        self.interval_hours = interval_hours
        self.auto_crawl = auto_crawl
        self.enabled = True
        self.last_check: Optional[datetime] = None
        self.next_check: Optional[datetime] = None
        self._task: Optional[asyncio.Task] = None
        self.last_result: Optional[dict] = None

    async def start(self):
        """Starts the periodic background scheduler loop."""
        if self._task is None or self._task.done():
            self._task = asyncio.create_task(self._loop())
            logger.info("CycleScheduler started.")

    async def stop(self):
        """Stops the scheduler loop."""
        if self._task and not self._task.done():
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            logger.info("CycleScheduler stopped.")

    async def _loop(self):
        # Initial brief wait on startup
        await asyncio.sleep(10)

        while True:
            if self.enabled:
                try:
                    await self.check_now()
                except Exception as e:
                    logger.error(f"Error during scheduled cycle check: {e}")

            self.next_check = datetime.utcnow() + timedelta(hours=self.interval_hours)
            # Sleep in intervals of 60 seconds to allow responsive cancellation
            sleep_seconds = self.interval_hours * 3600
            for _ in range(int(sleep_seconds / 60)):
                await asyncio.sleep(60)

    async def check_now(self) -> dict:
        """Runs immediate cycle check and optionally triggers collection."""
        self.last_check = datetime.utcnow()
        db = SessionLocal()
        try:
            latest_cat = db.query(Catalog).order_by(Catalog.year.desc(), Catalog.cycle.desc()).first()
            db_cycle = latest_cat.cycle if latest_cat else "0"
            db_year = latest_cat.year if latest_cat else 2026

            # Fetch page 1 in a thread pool to avoid blocking asyncio
            loop = asyncio.get_event_loop()
            resp = await loop.run_in_executor(
                None,
                lambda: requests.get(
                    "https://brcatalogos.com.br/revista-natura/produtos",
                    headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"},
                    timeout=10
                )
            )

            soup = BeautifulSoup(resp.text, "lxml")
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

            result = {
                "checked_at": self.last_check.isoformat(),
                "has_new_cycle": has_new,
                "source_cycle": source_cycle,
                "source_year": source_year,
                "current_db_cycle": db_cycle,
                "current_db_year": db_year,
                "auto_crawled": False
            }

            if has_new and self.auto_crawl:
                logger.info(f"New cycle {source_cycle}/{source_year} detected! Starting automated crawl...")
                from backend.app.api.routers.crawler import run_crawler_task
                import threading
                t = threading.Thread(target=run_crawler_task, kwargs={"max_pages": None})
                t.daemon = True
                t.start()
                result["auto_crawled"] = True

            self.last_result = result
            return result
        finally:
            db.close()


scheduler = CycleScheduler(interval_hours=12, auto_crawl=True)
