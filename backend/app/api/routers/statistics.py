from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, desc

from database.connection import get_db
from database.models import (
    Product, Category, Line, Brand, Catalog, CatalogProduct, CrawlSession
)

router = APIRouter(prefix="/api", tags=["statistics"])


@router.get("/statistics")
def get_statistics(db: Session = Depends(get_db)):
    total_products = db.query(func.count(Product.id)).scalar() or 0
    total_kits = db.query(func.count(Product.id)).filter(Product.is_kit == True).scalar() or 0
    total_combos = db.query(func.count(Product.id)).filter(Product.is_combo == True).scalar() or 0
    total_gifts = db.query(func.count(Product.id)).filter(Product.is_gift == True).scalar() or 0
    total_refills = db.query(func.count(Product.id)).filter(Product.is_refill == True).scalar() or 0
    total_promotions = db.query(func.count(Product.id)).filter(Product.is_promotion == True).scalar() or 0
    total_launches = db.query(func.count(Product.id)).filter(Product.is_launch == True).scalar() or 0

    total_categories = db.query(func.count(Category.id)).scalar() or 0
    total_brands = db.query(func.count(Brand.id)).scalar() or 0
    total_lines = db.query(func.count(Line.id)).scalar() or 0
    total_catalogs = db.query(func.count(Catalog.id)).scalar() or 0

    # Data Quality Stats
    avg_quality = db.query(func.avg(Product.data_quality_score)).scalar() or 0.0
    quality_high = db.query(func.count(Product.id)).filter(Product.data_quality_score >= 70).scalar() or 0
    quality_flagged = db.query(func.count(Product.id)).filter(Product.data_quality_score < 70).scalar() or 0

    # Images Stats
    with_image = db.query(func.count(Product.id)).filter(Product.images.any()).scalar() or 0

    # Category Breakdown
    cat_breakdown = db.query(Category.name, func.count(Product.id))\
        .join(Product, Category.id == Product.category_id)\
        .group_by(Category.name)\
        .order_by(desc(func.count(Product.id)))\
        .limit(8)\
        .all()

    # Line Breakdown
    line_breakdown = db.query(Line.name, func.count(Product.id))\
        .join(Product, Line.id == Product.line_id)\
        .group_by(Line.name)\
        .order_by(desc(func.count(Product.id)))\
        .limit(10)\
        .all()

    # Latest Crawl Session
    latest_session = db.query(CrawlSession).order_by(desc(CrawlSession.id)).first()

    return {
        "total_products": total_products,
        "total_kits": total_kits,
        "total_combos": total_combos,
        "total_gifts": total_gifts,
        "total_refills": total_refills,
        "total_promotions": total_promotions,
        "total_launches": total_launches,
        "total_categories": total_categories,
        "total_brands": total_brands,
        "total_lines": total_lines,
        "total_catalogs": total_catalogs,
        "average_quality_score": round(avg_quality, 1),
        "quality_high_count": quality_high,
        "quality_flagged_count": quality_flagged,
        "products_with_images_count": with_image,
        "categories_distribution": [{"name": c[0], "count": c[1]} for c in cat_breakdown],
        "lines_distribution": [{"name": l[0], "count": l[1]} for l in line_breakdown],
        "latest_crawl": {
            "session_id": latest_session.id if latest_session else None,
            "started_at": latest_session.started_at if latest_session else None,
            "finished_at": latest_session.finished_at if latest_session else None,
            "status": latest_session.status if latest_session else None,
            "products_found": latest_session.products_found if latest_session else 0,
            "products_new": latest_session.products_new if latest_session else 0,
            "products_updated": latest_session.products_updated if latest_session else 0,
            "products_duplicated": latest_session.products_duplicated if latest_session else 0,
            "errors": latest_session.errors if latest_session else 0
        } if latest_session else None
    }
