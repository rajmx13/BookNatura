import os
import sys
import time
import argparse
import traceback
from datetime import datetime
from typing import Optional

# Ensure project root is in path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from database.connection import SessionLocal
from database.models import CrawlSession, CrawlPage, CrawlError, Product, Source
from crawler.sources.brcatalogos.natura import NaturaAdapter


class CrawlerRunner:
    """Manages crawl execution, resumption, rate-limiting, error logging, and reporting."""

    def __init__(self, source_id: int = 1, delay: float = 0.5, timeout: int = 30):
        self.source_id = source_id
        self.delay = delay
        self.timeout = timeout
        self.adapter = NaturaAdapter(source_id=source_id, delay=delay, timeout=timeout)
        self.stop_requested = False

    def run(self, max_pages: Optional[int] = None, resume_session_id: Optional[int] = None) -> CrawlSession:
        db = SessionLocal()
        start_time = time.time()

        try:
            source = db.query(Source).filter_by(id=self.source_id).first()
            source_name = source.name if source else "BR Catálogos — Natura"

            if resume_session_id:
                session = db.query(CrawlSession).filter_by(id=resume_session_id).first()
                if not session:
                    raise ValueError(f"Session {resume_session_id} not found.")
                session.status = "running"
                print(f"Resuming crawl session #{session.id}...")
            else:
                session = CrawlSession(
                    source_id=self.source_id,
                    started_at=datetime.utcnow(),
                    status="running"
                )
                db.add(session)
                db.commit()
                print(f"Started new crawl session #{session.id}...")

            # 1. Discover pages
            total_discovered = self.adapter.discover_pages()
            target_pages = min(total_discovered, max_pages) if max_pages else total_discovered
            session.total_pages = target_pages
            db.commit()

            print(f"Discovered {total_discovered} pages. Processing up to {target_pages} pages...")

            # Check existing pages in session to resume
            completed_page_numbers = set(
                p.page_number for p in db.query(CrawlPage.page_number).filter(
                    CrawlPage.session_id == session.id,
                    CrawlPage.status == "completed"
                ).all()
            )

            for page_num in range(1, target_pages + 1):
                if self.stop_requested:
                    print("Crawl stopped by user request.")
                    session.status = "paused"
                    break

                if page_num in completed_page_numbers:
                    print(f"Page {page_num}/{target_pages} already completed. Skipping.")
                    continue

                page_url = f"{self.adapter.PRODUCTS_URL}?page={page_num}" if page_num > 1 else self.adapter.PRODUCTS_URL
                crawl_page = db.query(CrawlPage).filter_by(session_id=session.id, page_number=page_num).first()
                if not crawl_page:
                    crawl_page = CrawlPage(
                        session_id=session.id,
                        url=page_url,
                        page_number=page_num,
                        status="pending",
                        started_at=datetime.utcnow()
                    )
                    db.add(crawl_page)
                    db.commit()

                try:
                    html = self.adapter.fetch_page(page_num)
                    crawl_page.http_status = 200
                    crawl_page.content_hash = self.adapter.compute_hash(html)

                    # Parse products
                    products_data = self.adapter.parse_products(html)
                    crawl_page.products_found = len(products_data)
                    session.products_found += len(products_data)

                    for pdata in products_data:
                        try:
                            prod, is_new, is_updated = self.adapter.save_product(db, pdata)
                            if is_new:
                                session.products_new += 1
                            elif is_updated:
                                session.products_updated += 1
                            else:
                                session.products_duplicated += 1

                            if pdata.get("image_url"):
                                session.images_found += 1
                        except Exception as p_ex:
                            db.rollback()
                            session.errors += 1
                            db.add(CrawlError(
                                session_id=session.id,
                                page_id=crawl_page.id,
                                url=pdata.get("source_url", page_url),
                                error_type="ProductSaveError",
                                message=str(p_ex),
                                stack_trace=traceback.format_exc()
                            ))
                            db.commit()

                    crawl_page.status = "completed"
                    crawl_page.finished_at = datetime.utcnow()
                    session.pages_processed += 1
                    db.commit()
                    print(f"Page {page_num}/{target_pages} processed ({len(products_data)} products).")

                except Exception as page_ex:
                    db.rollback()
                    crawl_page.status = "failed"
                    crawl_page.error_message = str(page_ex)
                    crawl_page.finished_at = datetime.utcnow()
                    session.errors += 1
                    db.add(CrawlError(
                        session_id=session.id,
                        page_id=crawl_page.id,
                        url=page_url,
                        error_type="PageFetchError",
                        message=str(page_ex),
                        stack_trace=traceback.format_exc()
                    ))
                    db.commit()
                    print(f"Error on page {page_num}: {page_ex}")

            if not self.stop_requested and session.pages_processed >= target_pages:
                session.status = "completed"
            session.finished_at = datetime.utcnow()
            session.duration_seconds = round(time.time() - start_time, 2)
            db.commit()

            # Calculate Quality metrics for report
            prods = db.query(Product).filter_by(source_id=self.source_id).all()
            avg_quality = 0.0
            incomplete_count = 0
            if prods:
                scores = [p.data_quality_score or 0 for p in prods]
                avg_quality = round(sum(scores) / len(scores), 1)
                incomplete_count = sum(1 for s in scores if s < 70)

            duration_min = round(session.duration_seconds / 60, 1)

            # Generate formatted collection report as specified in Section 56
            report = f"""
========================================
RELATÓRIO DA COLETA
===================

Fonte:
{source_name}

Páginas encontradas:
{total_discovered}

Páginas processadas:
{session.pages_processed}

Produtos encontrados:
{session.products_found}

Produtos novos:
{session.products_new}

Produtos atualizados:
{session.products_updated}

Duplicados:
{session.products_duplicated}

Produtos incompletos:
{incomplete_count}

Imagens encontradas:
{session.images_found}

Imagens baixadas:
{session.images_downloaded}

Erros:
{session.errors}

Tempo:
{duration_min} min

Qualidade:
{avg_quality}%

========================================
"""
            print(report)

            # Save report to logs/crawler.log
            os.makedirs("logs", exist_ok=True)
            with open("logs/crawler.log", "a", encoding="utf-8") as f:
                f.write(f"\n[{datetime.now().isoformat()}] Session #{session.id}\n")
                f.write(report)

            return session

        finally:
            db.close()


def main():
    parser = argparse.ArgumentParser(description="Catalogador Inteligente Crawler Runner")
    parser.add_argument("--all", action="store_true", help="Crawl all pages")
    parser.add_argument("--limit-pages", type=int, default=None, help="Limit number of pages to crawl")
    parser.add_argument("--resume", type=int, default=None, help="Resume session ID")
    parser.add_argument("--delay", type=float, default=0.5, help="Request delay in seconds")
    args = parser.parse_args()

    max_p = None if args.all else (args.limit_pages or 5)
    runner = CrawlerRunner(delay=args.delay)
    runner.run(max_pages=max_p, resume_session_id=args.resume)


if __name__ == "__main__":
    main()
